import { queryString, request, type Pagina } from './api'
import type { Agrupacion } from '../utils/periodos'
import type { UsuarioResumen } from './authService'

export type TipoPrecio = 'Normal' | 'Mayorista' | 'Descuento'

// Lo calcula el backend comparando lo pagado con el total
export type EstadoPago = 'Pagada' | 'Pendiente' | 'Abono'

export const DESCUENTO_MINIMO = 1
export const DESCUENTO_MAXIMO = 90

export interface DetalleVenta {
  id: string
  productoId: string
  producto: { id: string; nombre: string }
  cantidad: number
  tipoPrecio: TipoPrecio
  descuentoPct: number | null // Solo con tipoPrecio "Descuento"
  precioUnitario: number // El que se cobró, ya con la tarifa aplicada
  costoUnitario?: number // Costos y ganancias no llegan para el Asesor
  subtotal: number
  ganancia?: number
  porEncargo: number // Unidades vendidas sin stock: se entregan cuando se compren
}

export interface PagoVenta {
  id: string
  ventaId: string
  monto: number
  metodo: string
  fecha: string
  usuarioId: string | null
  usuario: UsuarioResumen | null // Quién lo recibió
}

export interface ClienteVenta {
  id: string
  nombre: string
  telefono: string | null
}

export interface Venta {
  id: string
  fecha: string
  totalVenta: number
  costoTotal?: number // No llegan para el Asesor
  gananciaBruta?: number
  clienteId: string | null // null = cliente de mostrador
  cliente: ClienteVenta | null
  domicilio: boolean
  direccion: string | null
  ciudad: string | null
  pagado: number
  saldo: number // totalVenta - pagado, nunca negativo
  estadoPago: EstadoPago
  anulada: boolean // Sigue en el historial pero no cuenta en los totales
  fechaAnulacion: string | null
  pagos: PagoVenta[] // En orden cronológico
  detalle: DetalleVenta[]
  usuarioId: string | null
  usuario: UsuarioResumen | null // Quién la registró (el vendedor)
}

export interface ResumenVentas {
  cantidadVentas: number
  unidades: number
  totalVentas: number
  costoTotal?: number // No llegan para el Asesor
  gananciaBruta?: number
  porCobrar?: number
  cantidadPorCobrar?: number
  cantidad?: Record<EstadoPago, number> // Para las pestañas; no cuenta las anuladas
}

export interface PaginaVentas extends Pagina<Venta> {
  resumen?: ResumenVentas
}

export type FiltrosVenta = {
  desde?: string // ISO con hora y zona
  hasta?: string
  estadoPago?: EstadoPago
  buscar?: string // Cliente, vendedor o id de la venta
  clienteId?: string
  usuarioId?: string // Vendedor; solo lo usa el administrador (al Asesor el backend ya lo filtra)
  incluirAnuladas?: 'true' | 'false' // Por defecto el backend las incluye
  pagina?: number
  porPagina?: number
}

export interface LineaNuevaVenta {
  productoId: string
  cantidad: number
  tipoPrecio: TipoPrecio
  descuentoPct?: number // Obligatorio con "Descuento" y prohibido con los otros
}

export interface PagoNuevo {
  metodo: string
  monto?: number // Sin monto = cubre el saldo que quede (solo uno de los pagos puede omitirlo)
}

// Precio, costo, subtotales y estado de pago los calcula el backend
export interface NuevaVenta {
  clienteId: string | null
  domicilio?: boolean
  direccion?: string | null
  ciudad?: string | null
  pagos: PagoNuevo[] // Vacío = pendiente; suman el total = pagada; menos = abono
  detalle: LineaNuevaVenta[]
}

export type RangoFechas = { desde: string; hasta: string } // ISO con hora y zona

export interface PuntoSerie {
  inicio: string // Comienzo del tramo (hora, día, semana o mes), ISO
  totalVentas: number
  gananciaBruta: number
}

export type FiltrosSerie = RangoFechas & {
  agrupacion: Agrupacion
  zonaHoraria: string // IANA, p. ej. "America/Bogota"
}

export type OrdenTop = 'unidades' | 'ganancia'

export interface ProductoTop {
  producto: { id: string; nombre: string }
  unidades: number
  totalVentas: number
  gananciaBruta: number
  unidadesAnterior: number // Mismo producto en el periodo anterior de igual largo
}

export type FiltrosTop = RangoFechas & { orden: OrdenTop; limite: number }

// Totales del periodo, sin traer las ventas
export function obtenerResumenVentas(rango: RangoFechas) {
  return request<ResumenVentas>(`/venta/resumen${queryString(rango)}`)
}

// Ventas y ganancia agrupadas por tramo, para el gráfico de Inicio
export function obtenerSerieVentas(filtros: FiltrosSerie) {
  return request<PuntoSerie[]>(`/venta/serie${queryString(filtros)}`)
}

export function obtenerTopProductos(filtros: FiltrosTop) {
  return request<ProductoTop[]>(`/venta/top-productos${queryString(filtros)}`)
}

export function listarVentas(filtros: FiltrosVenta = {}) {
  return request<PaginaVentas>(`/venta${queryString(filtros)}`)
}

// Registra la venta y descuenta el stock en una sola transacción. Lo que no hay en stock queda por encargo.
export function registrarVenta(venta: NuevaVenta) {
  return request<Venta>('/venta', { method: 'POST', body: JSON.stringify(venta) })
}

export type CambiosVenta = Partial<Pick<NuevaVenta, 'clienteId' | 'domicilio' | 'direccion' | 'ciudad' | 'detalle'>>

// Edita cliente, domicilio o productos (reajusta el stock). Los pagos no cambian: si el total sube, queda saldo.
export function editarVenta(id: string, cambios: CambiosVenta) {
  return request<Venta>(`/venta/${id}`, { method: 'PUT', body: JSON.stringify(cambios) })
}

// Suma un pago a una venta con saldo
export function registrarAbono(id: string, pago: PagoNuevo) {
  return request<Venta>(`/venta/${id}/abono`, { method: 'POST', body: JSON.stringify(pago) })
}

// Anula la venta: devuelve el stock y deja de contar en los totales, pero sigue en el historial.
export function anularVenta(id: string) {
  return request<Venta>(`/venta/${id}`, { method: 'DELETE' })
}

// Productos activos que menos se vendieron en el periodo (incluye los que vendieron 0)
export function obtenerMenosVendidos(filtros: RangoFechas & { limite: number }) {
  return request<Omit<ProductoTop, 'unidadesAnterior'>[]>(`/venta/menos-vendidos${queryString(filtros)}`)
}
