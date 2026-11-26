import { Fragment, useState } from 'react'
import { Plus } from 'lucide-react'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Pagination from '../components/Pagination'
import PeriodTabs from '../components/PeriodTabs'
import SearchInput from '../components/SearchInput'
import StatTile from '../components/StatTile'
import Tabs from '../components/Tabs'
import Toast, { type ToastData } from '../components/Toast'
import { useAppContext } from '../hooks/useAppContext'
import { useDebounce } from '../hooks/useDebounce'
import { useSales } from '../hooks/useSales'
import type { EstadoPago, Venta } from '../services/ventaService'
import { ESTADOS_PAGO, infoPagoVenta } from '../utils/estadosPago'
import {
  agruparPorDia,
  codigoCorto,
  formatearHora,
  formatearMoneda,
  formatearPorcentaje,
  nombreAutor,
  plural,
} from '../utils/format'
import { MONEDA_POR_DEFECTO } from '../utils/monedas'
import { descripcionDe, PERIODO_POR_DEFECTO, rangoDe, type Periodo } from '../utils/periodos'
import { esAsesor, puedeVerCostos } from '../utils/roles'
import { gananciaClass } from '../utils/styles'
import RegisterSaleModal from './RegisterSaleModal'
import EditSaleModal from './EditSaleModal'
import SaleDetailModal from './SaleDetailModal'

type FiltroPago = 'Todas' | EstadoPago

const thClass = 'px-3 py-3 font-medium first:pl-5 last:pr-5'
const tdClass = 'px-3 py-3.5 first:pl-5 last:pr-5'

// "Labial rosa ×2 + 2 más"
function resumenProductos(venta: Venta) {
  const [primera, ...resto] = venta.detalle
  if (!primera) return '—'
  return `${primera.producto?.nombre ?? '—'} ×${primera.cantidad}${resto.length > 0 ? ` + ${resto.length} más` : ''}`
}

function SalesPage() {
  const { negocio, usuario } = useAppContext()
  const moneda = negocio?.moneda ?? MONEDA_POR_DEFECTO
  const moneyOf = (valor: number) => formatearMoneda(valor, moneda)
  const verCostos = puedeVerCostos(usuario.rol)
  const asesor = esAsesor(usuario.rol)

  const [periodo, setPeriodo] = useState<Periodo>(PERIODO_POR_DEFECTO)
  const [filtro, setFiltro] = useState<FiltroPago>('Todas')
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const buscar = useDebounce(busqueda.trim())
  const { ventas, paginacion, resumen, cargando, error, recargar } = useSales({
    ...rangoDe(periodo),
    estadoPago: filtro === 'Todas' ? undefined : filtro,
    buscar: buscar || undefined,
    pagina,
  })

  const [registrando, setRegistrando] = useState(false)
  const [detalle, setDetalle] = useState<Venta | null>(null)
  const [editando, setEditando] = useState<Venta | null>(null)
  const [toast, setToast] = useState<ToastData | null>(null)

  function cambiarPeriodo(nuevo: Periodo) {
    setPeriodo(nuevo)
    setPagina(1)
  }

  function cambiarFiltro(nuevo: FiltroPago) {
    setFiltro(nuevo)
    setPagina(1)
  }

  function cambiarBusqueda(valor: string) {
    setBusqueda(valor)
    setPagina(1)
  }

  // Tras un abono o una anulación: el detalle muestra la venta nueva y la lista se refresca
  function actualizarVenta(venta: Venta, mensaje: string) {
    setDetalle(venta)
    setToast({ mensaje })
    recargar()
  }

  const cargaInicial = cargando && !paginacion
  const columnas = verCostos ? 5 : 4
  const grupos = agruparPorDia(ventas, (venta) => venta.fecha)
  const titulo = asesor ? 'Registrar pedido' : 'Registrar venta'

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-10 lg:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-bold">{asesor ? 'Mis pedidos' : 'Ventas'}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <PeriodTabs value={periodo} onChange={cambiarPeriodo} />
          <Button onClick={() => setRegistrando(true)}>
            <Plus className="size-[18px]" />
            {titulo}
          </Button>
        </div>
      </header>

      <section className="flex flex-wrap gap-x-16 gap-y-4 rounded-2xl border border-line bg-white p-6">
        <StatTile
          label="Vendido"
          value={resumen ? moneyOf(resumen.totalVentas) : '—'}
          caption={resumen && plural(resumen.cantidadVentas, 'venta', 'ventas')}
        />
        {resumen?.porCobrar !== undefined && (
          <StatTile
            label="Por cobrar"
            value={moneyOf(resumen.porCobrar)}
            valueClass={resumen.porCobrar > 0 ? 'text-amber-700' : undefined}
            caption={resumen.cantidadPorCobrar !== undefined ? plural(resumen.cantidadPorCobrar, 'venta', 'ventas') : undefined}
          />
        )}
        {verCostos && resumen?.gananciaBruta !== undefined && (
          <StatTile
            label="Ganancia bruta"
            value={moneyOf(resumen.gananciaBruta)}
            valueClass={gananciaClass(resumen.gananciaBruta)}
            caption={
              resumen.totalVentas > 0 ? `Margen ${formatearPorcentaje(resumen.gananciaBruta / resumen.totalVentas)}` : undefined
            }
          />
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={filtro}
          onChange={cambiarFiltro}
          items={[
            { value: 'Todas', label: 'Todas', count: resumen?.cantidadVentas },
            ...ESTADOS_PAGO.map(({ estado, filtro: label }) => ({ value: estado, label, count: resumen?.cantidad?.[estado] })),
          ]}
        />
        <SearchInput
          className="w-full sm:w-72"
          placeholder={verCostos ? 'Buscar cliente, asesor o código...' : 'Buscar cliente o código...'}
          aria-label="Buscar ventas"
          value={busqueda}
          onChange={(e) => cambiarBusqueda(e.target.value)}
        />
      </div>

      <section className="rounded-2xl border border-line bg-white">
        {error ? (
          <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
            <p className="text-muted">{error}</p>
            <Button variant="secondary" onClick={recargar}>
              Reintentar
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[13px] text-subtle">
                  <th className={thClass}>Cliente</th>
                  <th className={thClass}>Productos</th>
                  {verCostos && <th className={thClass}>Vendido por</th>}
                  <th className={`${thClass} text-right`}>Total</th>
                  <th className={thClass}>Pago</th>
                </tr>
              </thead>
              <tbody className={`transition-opacity ${cargando ? 'opacity-60' : ''}`}>
                {cargaInicial || ventas.length === 0 ? (
                  <tr>
                    <td colSpan={columnas} className="px-5 py-12 text-center text-muted">
                      {cargaInicial
                        ? 'Cargando…'
                        : buscar || filtro !== 'Todas'
                          ? 'No hay ventas con estos filtros.'
                          : `No hay ventas ${descripcionDe(periodo)}.`}
                    </td>
                  </tr>
                ) : (
                  grupos.map((grupo) => (
                    <Fragment key={grupo.clave}>
                      <tr className="border-b border-line bg-surface/60">
                        <th
                          colSpan={columnas}
                          scope="colgroup"
                          className="px-5 py-2 text-xs font-bold tracking-wider text-subtle uppercase"
                        >
                          {grupo.etiqueta}
                        </th>
                      </tr>
                      {grupo.items.map((venta) => {
                        const pago = infoPagoVenta(venta)
                        return (
                          <tr
                            key={venta.id}
                            tabIndex={0}
                            aria-label={`Ver detalle de la venta ${codigoCorto(venta.id)}`}
                            onClick={() => setDetalle(venta)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                setDetalle(venta)
                              }
                            }}
                            className={`cursor-pointer border-b border-line transition last:border-0 hover:bg-surface/60 focus-visible:bg-surface/60 focus-visible:outline-none ${
                              venta.anulada ? 'text-subtle line-through decoration-subtle/60' : ''
                            }`}
                          >
                            <td className={tdClass}>
                              <div className="flex flex-col">
                                <span className="flex items-center gap-2 font-semibold">
                                  {venta.cliente?.nombre ?? 'Cliente de mostrador'}
                                  {venta.domicilio && <Badge variant="destacado">Domicilio</Badge>}
                                </span>
                                <span className="text-xs text-subtle no-underline">
                                  {formatearHora(venta.fecha)} · {codigoCorto(venta.id)}
                                </span>
                              </div>
                            </td>
                            <td className={`${tdClass} max-w-[260px] truncate`}>{resumenProductos(venta)}</td>
                            {verCostos && (
                              <td className={`${tdClass} whitespace-nowrap text-muted`}>{nombreAutor(venta.usuario)}</td>
                            )}
                            <td className={`${tdClass} text-right font-bold tabular-nums`}>{moneyOf(venta.totalVenta)}</td>
                            <td className={tdClass}>
                              <div className="flex flex-col items-start gap-1">
                                <Badge variant={pago.variant} dot>
                                  {pago.label}
                                </Badge>
                                {!venta.anulada && venta.saldo > 0 && (
                                  <span className="text-xs font-semibold text-amber-700 tabular-nums">
                                    Debe {moneyOf(venta.saldo)}
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-line bg-surface/60 px-5 py-3 text-[13px] text-subtle">
          <p>
            {paginacion &&
              `Mostrando ${ventas.length} de ${plural(paginacion.total, 'venta', 'ventas')} ${descripcionDe(periodo)}`}
          </p>
          {paginacion && <Pagination pagina={paginacion.pagina} totalPaginas={paginacion.totalPaginas} onChange={setPagina} />}
        </div>
      </section>

      {registrando && (
        <RegisterSaleModal
          moneda={moneda}
          metodosPago={negocio?.metodosPago ?? []}
          conDomicilios={negocio?.funciones.domicilios ?? false}
          esAsesor={asesor}
          onClose={() => setRegistrando(false)}
          onRegistrada={(venta) => {
            setRegistrando(false)
            const cliente = venta.cliente ? ` a ${venta.cliente.nombre}` : ''
            const encargos = venta.detalle.filter((linea) => linea.porEncargo > 0).length
            setToast({
              mensaje: `${asesor ? 'Pedido registrado' : 'Venta registrada'}${cliente} · ${moneyOf(venta.totalVenta)}${
                encargos > 0 ? ` · ${plural(encargos, 'producto', 'productos')} por encargo` : ''
              }`,
            })
            recargar()
          }}
        />
      )}

      {detalle && (
        <SaleDetailModal
          venta={detalle}
          moneda={moneda}
          metodosPago={negocio?.metodosPago ?? []}
          administra={verCostos}
          onClose={() => setDetalle(null)}
          onEditar={() => {
            setEditando(detalle)
            setDetalle(null)
          }}
          onAbonada={(venta) =>
            actualizarVenta(venta, `Abono registrado. ${venta.saldo > 0 ? `Debe ${moneyOf(venta.saldo)}.` : 'Venta pagada.'}`)
          }
          onAnulada={(venta) => actualizarVenta(venta, 'Venta anulada. Sus productos regresaron al inventario.')}
        />
      )}

      {editando && (
        <EditSaleModal
          venta={editando}
          moneda={moneda}
          metodosPago={negocio?.metodosPago ?? []}
          conDomicilios={negocio?.funciones.domicilios ?? false}
          onClose={() => setEditando(null)}
          onEditada={(venta) => {
            setEditando(null)
            actualizarVenta(
              venta,
              `Venta ${codigoCorto(venta.id)} actualizada.${venta.saldo > 0 ? ` Debe ${moneyOf(venta.saldo)}.` : ''}`,
            )
          }}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  )
}

export default SalesPage
