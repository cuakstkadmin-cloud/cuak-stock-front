import { useState, type ReactNode } from 'react'
import { Package, X } from 'lucide-react'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Modal from '../components/Modal'
import ProductPickCard, { type TonoDisponibilidad } from '../components/ProductPickCard'
import QuantityInput from '../components/QuantityInput'
import SearchInput from '../components/SearchInput'
import { useAsyncAction } from '../hooks/useAsyncAction'
import { useDebounce } from '../hooks/useDebounce'
import { CANTIDAD_MAXIMA_LINEA, useSaleCart, type LineaVenta } from '../hooks/useSaleCart'
import { useSaleProducts } from '../hooks/useSaleProducts'
import { crearContacto } from '../services/contactoService'
import type { Producto } from '../services/productoService'
import { DESCUENTO_MAXIMO, editarVenta, registrarVenta, type Venta } from '../services/ventaService'
import { formatearMoneda, plural } from '../utils/format'
import { TIPOS_PRECIO } from '../utils/precios'
import { gananciaClass } from '../utils/styles'
import SaleClientSection from './SaleClientSection'
import PaymentSection from './PaymentSection'
import {
  CLIENTE_MOSTRADOR,
  errorCliente,
  errorEdicion,
  errorPago,
  pagoInicial,
  pagosAEnviar,
  SIN_DOMICILIO,
  tieneCliente,
  type ClienteElegido,
  type ClienteVentaForm,
  type DomicilioForm,
  type PagoForm,
} from '../utils/formularioVenta'

interface RegisterSaleModalProps {
  moneda: string
  metodosPago: string[] // Los configurados en el negocio, en su orden
  conDomicilios: boolean // La función Domicilios del negocio
  esAsesor: boolean // El Asesor registra "pedidos", ve "Disponible" en vez del stock y no ve costos
  onClose: () => void
  onRegistrada: (venta: Venta) => void
  edicion?: { venta: Venta; lineas: LineaVenta[] }
  clienteInicial?: ClienteElegido // Desde la ficha de un cliente: la venta ya viene a su nombre // Si viene, edita esa venta en vez de crear una
}

const segmentoClass =
  'h-8 cursor-pointer rounded-md px-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40'

function Paso({ numero, titulo, children }: { numero: number; titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-base font-bold">
        <span className="flex size-6 items-center justify-center rounded-full bg-ink text-xs text-white">{numero}</span>
        {titulo}
      </h3>
      {children}
    </section>
  )
}

// Cómo se ve la disponibilidad de un producto en la grilla
function disponibilidadDe(producto: Producto, esAsesor: boolean): { texto: string; tono: TonoDisponibilidad } {
  if (producto.stockActual <= 0) return { texto: 'Agotado · por encargo', tono: 'peligro' }
  const tono = producto.estado === 'StockBajo' ? 'aviso' : 'ok'
  return { texto: esAsesor ? 'Disponible' : plural(producto.stockActual, 'disponible', 'disponibles'), tono }
}

interface LineaProps {
  linea: LineaVenta
  carrito: ReturnType<typeof useSaleCart>
  esAsesor: boolean
  moneyOf: (valor: number) => string
}

// Una línea de la venta: cantidad, tarifa (normal, mayorista o descuento) y avisos
function Linea({ linea, carrito, esAsesor, moneyOf }: LineaProps) {
  const { producto, cantidad, tipoPrecio, descuentoPct } = linea
  const precio = carrito.precioDe(linea)
  const porEncargo = carrito.porEncargoDe(linea)
  const bajoCosto = !esAsesor && producto.costoUnitario !== undefined && precio < producto.costoUnitario

  return (
    <li className={`flex flex-col gap-2 py-3 ${porEncargo > 0 ? 'border-l-2 border-l-red-600 pl-3' : ''}`}>
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">{producto.nombre}</span>
          <span className="text-xs text-subtle tabular-nums">{moneyOf(precio)} c/u</span>
        </div>
        <QuantityInput
          label={producto.nombre}
          value={cantidad}
          max={CANTIDAD_MAXIMA_LINEA}
          onChange={(valor) => carrito.fijarCantidad(producto.id, valor)}
        />
        <span className="w-24 text-right text-sm font-bold tabular-nums">{moneyOf(precio * cantidad)}</span>
        <button
          type="button"
          aria-label={`Quitar ${producto.nombre}`}
          onClick={() => carrito.quitar(producto.id)}
          className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-subtle transition hover:bg-tile hover:text-ink"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label={`Tarifa de ${producto.nombre}`} className="inline-flex rounded-lg bg-tile p-0.5">
          {TIPOS_PRECIO.map(({ tipo, label }) => (
            <button
              key={tipo}
              type="button"
              role="radio"
              aria-checked={tipoPrecio === tipo}
              disabled={tipo === 'Mayorista' && producto.precioMayorista === null}
              title={
                tipo === 'Mayorista' && producto.precioMayorista === null ? 'Este producto no tiene precio mayorista' : undefined
              }
              onClick={() => carrito.fijarTarifa(producto.id, tipo)}
              className={`${segmentoClass} ${tipoPrecio === tipo ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
        </div>
        {tipoPrecio === 'Descuento' && (
          <label className="flex items-center gap-1 text-xs text-subtle">
            <input
              aria-label={`Descuento de ${producto.nombre} en porcentaje`}
              inputMode="numeric"
              value={descuentoPct ?? ''}
              onChange={(e) => {
                const digitos = e.target.value.replace(/\D/g, '').slice(0, 2)
                carrito.fijarDescuento(producto.id, digitos ? Math.min(Number(digitos), DESCUENTO_MAXIMO) : null)
              }}
              className="h-8 w-12 rounded-md border border-line bg-white px-2 text-right text-sm text-ink outline-none focus:border-primary"
            />
            %
          </label>
        )}
        {bajoCosto && <span className="text-xs font-semibold text-red-700">Por debajo del costo</span>}
        {porEncargo > 0 && <span className="text-xs font-semibold text-red-700">Por encargo · faltan {porEncargo}</span>}
      </div>
    </li>
  )
}

function RegisterSaleModal({
  moneda,
  metodosPago,
  conDomicilios,
  esAsesor,
  onClose,
  onRegistrada,
  edicion,
  clienteInicial,
}: RegisterSaleModalProps) {
  const [busqueda, setBusqueda] = useState('')
  const nombre = useDebounce(busqueda.trim())
  const grilla = useSaleProducts(nombre)
  const carrito = useSaleCart(edicion?.lineas)
  const venta = edicion?.venta
  const [cliente, setCliente] = useState<ClienteVentaForm>(() =>
    (venta?.cliente ?? clienteInicial) ? { modo: 'elegido', cliente: (venta?.cliente ?? clienteInicial)! } : CLIENTE_MOSTRADOR,
  )
  const [domicilio, setDomicilio] = useState<DomicilioForm>(() =>
    venta?.domicilio ? { activo: true, direccion: venta.direccion ?? '', ciudad: venta.ciudad ?? '' } : SIN_DOMICILIO,
  )
  const [pago, setPago] = useState<PagoForm>(() => pagoInicial(metodosPago))
  const [intentado, setIntentado] = useState(false) // Los avisos de lo que falta salen tras el primer intento

  const moneyOf = (valor: number) => formatearMoneda(valor, moneda)
  const titulo = venta ? 'Editar venta' : esAsesor ? 'Registrar pedido' : 'Registrar venta'
  const vacia = carrito.lineas.length === 0

  const faltante =
    (vacia && 'Agrega al menos un producto.') ||
    (!carrito.validas && 'Revisa los productos: cada uno necesita una cantidad y una tarifa válida.') ||
    errorCliente(cliente, domicilio) ||
    (venta
      ? errorEdicion(carrito.total, venta.pagado, tieneCliente(cliente), moneda)
      : errorPago(pago, carrito.total, tieneCliente(cliente), moneda))

  const guardar = useAsyncAction(async () => {
    let clienteId = cliente.modo === 'elegido' ? cliente.cliente.id : null
    // El cliente nuevo se guarda primero; si la venta falla, queda elegido para no duplicarlo al reintentar
    if (cliente.modo === 'nuevo') {
      const cedula = cliente.cedula.trim()
      const creado = await crearContacto({
        tipo: 'Cliente',
        nombre: cliente.nombre.trim(),
        telefono: cliente.telefono.trim(),
        tipoDocumento: cedula ? 'CC' : null,
        numeroDocumento: cedula || null,
        email: null,
        direccion: domicilio.activo ? domicilio.direccion.trim() || null : null,
        ciudad: domicilio.activo ? domicilio.ciudad.trim() || null : null,
        personaContacto: null,
        notas: null,
      })
      setCliente({ modo: 'elegido', cliente: creado })
      clienteId = creado.id
    }

    const detalle = carrito.lineas.map(({ producto, cantidad, tipoPrecio, descuentoPct }) => ({
      productoId: producto.id,
      cantidad,
      tipoPrecio,
      ...(tipoPrecio === 'Descuento' && descuentoPct !== null ? { descuentoPct } : {}),
    }))
    const datosDomicilio = {
      domicilio: domicilio.activo,
      direccion: domicilio.activo ? domicilio.direccion.trim() : null,
      ciudad: domicilio.activo ? domicilio.ciudad.trim() || null : null,
    }
    if (venta) return editarVenta(venta.id, { clienteId, ...datosDomicilio, detalle })

    return registrarVenta({ clienteId, ...datosDomicilio, pagos: pagosAEnviar(pago), detalle })
  })

  async function confirmar() {
    setIntentado(true)
    if (faltante) return
    const resultado = await guardar.ejecutar()
    if (resultado.ok) onRegistrada(resultado.valor)
  }

  const cerrar = () => {
    if (!guardar.cargando) onClose()
  }

  return (
    <Modal
      title={titulo}
      size="lg"
      flush
      onClose={cerrar}
      footerAside={
        !vacia && (
          <span className="flex items-center gap-2">
            <Package className="size-4 shrink-0" />
            {carrito.encargos > 0
              ? `${plural(carrito.encargos, 'producto queda', 'productos quedan')} por encargo`
              : 'El inventario se actualizará automáticamente'}
          </span>
        )
      }
      footer={
        <>
          <Button variant="secondary" onClick={cerrar} disabled={guardar.cargando}>
            Cancelar
          </Button>
          <Button onClick={confirmar} disabled={guardar.cargando || (intentado && !!faltante)}>
            {guardar.cargando
              ? 'Guardando…'
              : venta
                ? 'Guardar cambios'
                : vacia
                  ? titulo
                  : `${titulo} · ${moneyOf(carrito.total)}`}
          </Button>
        </>
      }
    >
      <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,330px)_1fr]">
        {/* Productos para elegir */}
        <section className="flex flex-col gap-3 border-line bg-surface/60 p-5 md:border-r">
          <SearchInput
            placeholder="Buscar producto..."
            aria-label="Buscar producto"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <p className="text-[13px] text-subtle">Toca un producto para agregarlo</p>

          {grilla.error ? (
            <p className="text-sm text-muted">{grilla.error}</p>
          ) : grilla.productos.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              {grilla.cargando ? 'Cargando…' : nombre ? 'No hay productos con ese nombre.' : 'Todavía no hay productos.'}
            </p>
          ) : (
            <div className={`grid grid-cols-2 gap-2.5 transition-opacity ${grilla.cargando ? 'opacity-60' : ''}`}>
              {grilla.productos.map((producto) => {
                const { texto, tono } = disponibilidadDe(producto, esAsesor)
                return (
                  <ProductPickCard
                    key={producto.id}
                    nombre={producto.nombre}
                    precio={moneyOf(producto.precioVenta)}
                    cantidad={carrito.cantidadDe(producto.id)}
                    disponibilidad={texto}
                    tono={tono}
                    onClick={() => carrito.agregar(producto)}
                  />
                )
              })}
            </div>
          )}

          <p className="mt-auto text-xs text-subtle">
            {nombre ? `Resultados para “${nombre}”` : 'Se muestran tus productos más vendidos'}
          </p>
        </section>

        {/* La venta que se está armando */}
        <div className="flex flex-col gap-6 p-5">
          <Paso numero={1} titulo="Productos">
            {vacia ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
                Aún no has agregado productos.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {carrito.lineas.map((linea) => (
                  <Linea key={linea.producto.id} linea={linea} carrito={carrito} esAsesor={esAsesor} moneyOf={moneyOf} />
                ))}
              </ul>
            )}
          </Paso>

          <Paso numero={2} titulo="Cliente">
            <SaleClientSection
              cliente={cliente}
              onCliente={setCliente}
              domicilio={domicilio}
              onDomicilio={setDomicilio}
              conDomicilios={conDomicilios}
            />
          </Paso>

          {venta ? (
            <p className="rounded-xl bg-surface px-4 py-3 text-[13px] text-muted">
              Los pagos no cambian: ya se recibieron {moneyOf(venta.pagado)}. Si el total sube, la diferencia queda como saldo
              pendiente. Para cobrarla, registra un abono desde el detalle de la venta.
            </p>
          ) : (
            <Paso numero={3} titulo="Pago">
              <PaymentSection pago={pago} onChange={setPago} metodosPago={metodosPago} total={carrito.total} moneda={moneda} />
            </Paso>
          )}

          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4">
            <div className="flex flex-col">
              <span className="text-[13px] text-subtle">Total</span>
              <span className="text-[32px] leading-tight font-bold tabular-nums">{moneyOf(carrito.total)}</span>
            </div>
            {!esAsesor && (
              <span className="text-[13px] text-muted">
                Ganancia bruta{' '}
                <strong className={`tabular-nums ${gananciaClass(carrito.ganancia)}`}>{moneyOf(carrito.ganancia)}</strong>
              </span>
            )}
          </div>

          {intentado && faltante && <Alert>{faltante}</Alert>}
          {guardar.error && <Alert>{guardar.error}</Alert>}
        </div>
      </div>
    </Modal>
  )
}

export default RegisterSaleModal
