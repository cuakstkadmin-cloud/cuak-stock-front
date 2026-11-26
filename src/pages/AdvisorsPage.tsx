import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Card from '../components/Card'
import PeriodTabs from '../components/PeriodTabs'
import StatTile from '../components/StatTile'
import Trend from '../components/Trend'
import { useApiQuery } from '../hooks/useApiQuery'
import { useAppContext } from '../hooks/useAppContext'
import { useSales } from '../hooks/useSales'
import { obtenerResumenAsesores, obtenerSerieAsesor, type ResumenAsesor } from '../services/asesorService'
import { coloresDeSerie } from '../utils/colors'
import { infoPagoVenta } from '../utils/estadosPago'
import {
  codigoCorto,
  formatearDia,
  formatearMoneda,
  formatearMonedaCompacta,
  formatearPorcentaje,
  iniciales,
  plural,
} from '../utils/format'
import { MONEDA_POR_DEFECTO } from '../utils/monedas'
import { descripcionDe, etiquetaTramo, rangoDe, ZONA_HORARIA, type Periodo } from '../utils/periodos'
import { RUTAS } from '../utils/routes'

const BarChart = lazy(() => import('../components/BarChart'))

// Meses del gráfico de crecimiento
const MESES_CRECIMIENTO = 6
// Ventas recientes que se muestran del asesor elegido
const VENTAS_RECIENTES = 5
const PERIODO_ASESORES: Periodo = { tipo: '30dias' }

const consultarResumen = (rango: { desde: string; hasta: string }) => obtenerResumenAsesores(rango)

// Variación entre los dos últimos meses de la serie, o null si el anterior fue 0
function crecimiento(serie: { vendido: number }[]) {
  const [anterior, actual] = serie.slice(-2)
  if (!anterior || !actual || anterior.vendido === 0) return null
  return (actual.vendido - anterior.vendido) / anterior.vendido
}

function AdvisorsPage() {
  const { negocio } = useAppContext()
  const moneda = negocio?.moneda ?? MONEDA_POR_DEFECTO
  const moneyOf = (valor: number) => formatearMoneda(valor, moneda)
  const [periodo, setPeriodo] = useState<Periodo>(PERIODO_ASESORES)
  const rango = rangoDe(periodo)
  const resumen = useApiQuery(consultarResumen, rango)
  const asesores = [...(resumen.respuesta?.asesores ?? [])].sort((a, b) => b.vendido - a.vendido)
  const [elegidoId, setElegidoId] = useState<string | null>(null)
  const elegido = asesores.find((a) => a.usuario.id === elegidoId) ?? asesores[0] ?? null

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-10 lg:px-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-4xl font-bold">Asesores</h1>
          <p className="text-sm text-muted">Elige un asesor para ver sus ventas {descripcionDe(periodo)} y cómo ha crecido.</p>
        </div>
        <PeriodTabs value={periodo} onChange={setPeriodo} />
      </header>

      {resumen.error ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-5 py-12 text-center">
          <p className="text-muted">{resumen.error}</p>
          <Button variant="secondary" onClick={resumen.recargar}>
            Reintentar
          </Button>
        </div>
      ) : asesores.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-white px-5 py-16 text-center text-muted">
          {resumen.cargando ? (
            'Cargando…'
          ) : (
            <>
              Todavía no tienes asesores.{' '}
              <Link to={RUTAS.usuarios} className="font-semibold text-primary hover:underline">
                Regístralos en Usuarios
              </Link>
              .
            </>
          )}
        </p>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <ul className={`flex flex-col gap-2 transition-opacity ${resumen.cargando ? 'opacity-60' : ''}`} aria-label="Asesores">
            {asesores.map((asesor) => {
              const activo = asesor.usuario.id === elegido?.usuario.id
              const conVentas = asesor.pedidos > 0
              return (
                <li key={asesor.usuario.id}>
                  <button
                    type="button"
                    aria-pressed={activo}
                    onClick={() => setElegidoId(asesor.usuario.id)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border bg-white px-3.5 py-3 text-left transition ${
                      activo ? 'border-primary ring-1 ring-primary' : 'border-line hover:border-subtle/50'
                    }`}
                  >
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${conVentas ? 'bg-primary/10 text-primary' : 'bg-tile text-subtle'}`}
                    >
                      {iniciales(asesor.usuario.nombre)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-semibold">{asesor.usuario.nombre}</span>
                      <span className="text-xs text-subtle">
                        {conVentas ? plural(asesor.pedidos, 'pedido', 'pedidos') : estadoDe(asesor)}
                      </span>
                    </span>
                    <span className="text-sm font-bold tabular-nums">{conVentas ? moneyOf(asesor.vendido) : '—'}</span>
                  </button>
                </li>
              )
            })}
            {resumen.respuesta && (
              <li className="flex items-center justify-between px-3.5 pt-1 text-[13px] text-subtle">
                <span>Equipo · {plural(resumen.respuesta.equipo.cantidadAsesores, 'asesor', 'asesores')}</span>
                <strong className="text-ink tabular-nums">{moneyOf(resumen.respuesta.equipo.vendido)}</strong>
              </li>
            )}
          </ul>

          {elegido && <AdvisorDetail key={elegido.usuario.id} asesor={elegido} rango={rango} moneyOf={moneyOf} moneda={moneda} />}
        </div>
      )}
    </div>
  )
}

function estadoDe(asesor: ResumenAsesor) {
  if (asesor.usuario.estado === 'InvitacionPendiente') return 'Invitación pendiente'
  if (asesor.usuario.estado === 'Inactivo') return 'Inactivo'
  return 'Sin ventas en el periodo'
}

interface AdvisorDetailProps {
  asesor: ResumenAsesor
  rango: { desde: string; hasta: string }
  moneyOf: (valor: number) => string
  moneda: string
}

// Cifras, crecimiento mensual frente al equipo y últimas ventas del asesor elegido
function AdvisorDetail({ asesor, rango, moneyOf, moneda }: AdvisorDetailProps) {
  const [colores] = useState(coloresDeSerie)
  const serie = useApiQuery(obtenerSerieAsesor, { id: asesor.usuario.id, meses: MESES_CRECIMIENTO, zonaHoraria: ZONA_HORARIA })
  const ventas = useSales({ ...rango, usuarioId: asesor.usuario.id, porPagina: VENTAS_RECIENTES })
  const puntos = serie.respuesta?.serie ?? []
  const cambio = crecimiento(puntos)
  const nombre = asesor.usuario.nombre.split(' ')[0]

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-bold">{asesor.usuario.nombre}</h2>
          {asesor.usuario.estado && asesor.usuario.estado !== 'Activo' && <Badge variant="inactivo">{estadoDe(asesor)}</Badge>}
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="Vendido"
            value={moneyOf(asesor.vendido)}
            caption={
              cambio !== null && <Trend sube={cambio >= 0} texto={`${formatearPorcentaje(Math.abs(cambio))} vs. mes anterior`} />
            }
          />
          <StatTile label="Pedidos" value={asesor.pedidos} />
          <StatTile label="Venta promedio" value={asesor.pedidos > 0 ? moneyOf(asesor.promedio) : '—'} />
          <StatTile
            label="Por cobrar"
            value={asesor.porCobrar > 0 ? moneyOf(asesor.porCobrar) : '—'}
            valueClass={asesor.porCobrar > 0 ? 'text-amber-700' : undefined}
          />
        </div>
      </section>

      <Card
        title={`Crecimiento · últimos ${MESES_CRECIMIENTO} meses`}
        aside={
          <div className="flex items-center gap-4">
            {[
              { label: nombre, color: colores.oscuro },
              { label: 'Promedio del equipo', color: colores.claro },
            ].map((s) => (
              <span key={s.label} className="flex items-center gap-1.5 text-[13px] text-muted">
                <span className="size-2.5 rounded-sm" style={{ backgroundColor: s.color }} aria-hidden="true" />
                {s.label}
              </span>
            ))}
          </div>
        }
      >
        {serie.error ? (
          <p className="py-10 text-center text-sm text-muted">{serie.error}</p>
        ) : puntos.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">{serie.cargando ? 'Cargando…' : 'Todavía no tiene ventas.'}</p>
        ) : (
          <Suspense fallback={<div className="h-64" />}>
            <BarChart
              labels={puntos.map((punto, i) => etiquetaTramo(punto.inicio, 'mes', i))}
              series={[
                { label: nombre, data: puntos.map((punto) => punto.vendido), color: colores.oscuro },
                { label: 'Promedio del equipo', data: puntos.map((punto) => punto.promedioEquipo), color: colores.claro },
              ]}
              formatValue={moneyOf}
              formatTick={(valor) => formatearMonedaCompacta(valor, moneda)}
              ariaLabel={`Ventas mensuales de ${asesor.usuario.nombre} comparadas con el promedio del equipo`}
            />
          </Suspense>
        )}
      </Card>

      <Card
        title="Últimas ventas"
        aside={
          <Link to={RUTAS.ventas} className="font-semibold text-primary hover:underline">
            Ver todas en Ventas
          </Link>
        }
      >
        {ventas.ventas.length === 0 ? (
          <p className="text-sm text-muted">{ventas.cargando ? 'Cargando…' : 'Sin ventas en el periodo.'}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {ventas.ventas.map((venta) => {
              const pago = infoPagoVenta(venta)
              return (
                <li key={venta.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold">{venta.cliente?.nombre ?? 'Cliente de mostrador'}</span>
                    <span className="text-xs text-subtle">
                      {formatearDia(venta.fecha)} · {codigoCorto(venta.id)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-semibold tabular-nums">{moneyOf(venta.totalVenta)}</span>
                    <Badge variant={pago.variant}>
                      {venta.saldo > 0 && !venta.anulada ? `Debe ${moneyOf(venta.saldo)}` : pago.label}
                    </Badge>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}

export default AdvisorsPage
