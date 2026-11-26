import { queryString, request, type Pagina } from './api'
import type { UsuarioResumen } from './authService'
import type { EstadoPago, PagoNuevo, PagoVenta } from './ventaService'
import type { Producto } from './productoService'

export type EstadoCompra = 'Pendiente' | 'Recibida'

// Encargo: se vendió sin stock y hay que comprarlo para entregar. Van primero.
export type MotivoReposicion = 'Encargo' | 'StockBajo'

export interface ItemReposicion {
  producto: Producto
  motivo: MotivoReposicion
  faltante: number // Unidades vendidas por encargo que aún no hay
  ventasPeriodo: number // Unidades vendidas en los últimos `dias`
  compraSugerida: number // Unidades a comprar, calculadas por el backend
}

export interface ResumenReposicion {
  total: number
  Encargo: number
  StockBajo: number
}

export interface PaginaReposicion extends Pagina<ItemReposicion> {
  resumen?: ResumenReposicion
}

export type FiltrosReposicion = {
  dias?: number
  pagina?: number
  porPagina?: number
}

export interface LineaCompra {
  productoId: string
  cantidad: number
  costoUnitario: number
}

// Subtotales y costoTotal los calcula el backend
export interface NuevaCompra {
  proveedorId: string | null
  estado: EstadoCompra // Si la mercancía ya entró
  pagos: PagoNuevo[] // Vacío = se le debe todo; sin monto = cubre el resto
  detalle: LineaCompra[]
}

// Mismo pago que el de una venta, pero de una compra
export type PagoCompra = Omit<PagoVenta, 'ventaId'> & { compraId: string }

export interface DetalleCompra {
  id: string
  productoId: string
  producto: { id: string; nombre: string }
  cantidad: number
  costoUnitario: number
  subtotal: number
}

export interface Compra {
  id: string
  fecha: string
  costoTotal: number
  estado: EstadoCompra // Si la mercancía entró
  estadoPago: EstadoPago // Si se le pagó al proveedor; es independiente del estado
  pagado: number
  saldo: number // Lo que le debemos
  pagos: PagoCompra[]
  proveedorId: string | null // Contacto de tipo Proveedor
  proveedor: string | null // Su nombre, para mostrar
  detalle: DetalleCompra[]
  usuario: UsuarioResumen | null // Quién la registró
}

export interface ResumenCompras {
  cantidadCompras: number
  unidades?: number
  costoTotal: number
  porPagar?: number // Lo que le debemos a los proveedores
  cantidadPorPagar?: number
  cantidad?: Record<EstadoPago, number>
}

export interface PaginaCompras extends Pagina<Compra> {
  resumen?: ResumenCompras
}

export type FiltrosCompra = {
  desde?: string // ISO con hora y zona
  hasta?: string
  estado?: EstadoCompra
  estadoPago?: EstadoPago
  proveedorId?: string
  pagina?: number
  porPagina?: number
}

// Productos que necesitan reposición, del más urgente al menos urgente.
export function listarReposicion(filtros: FiltrosReposicion = {}) {
  return request<PaginaReposicion>(`/inventario/reposicion${queryString(filtros)}`)
}

export function listarCompras(filtros: FiltrosCompra = {}) {
  return request<PaginaCompras>(`/compra${queryString(filtros)}`)
}

// Registra la compra; si está Recibida, suma el stock en la misma transacción.
export function registrarCompra(compra: NuevaCompra) {
  return request<Compra>('/inventario/compra', { method: 'POST', body: JSON.stringify(compra) })
}

// Pasa una compra Pendiente a Recibida y suma su stock.
export function recibirCompra(id: string) {
  return request<Compra>(`/inventario/compra/${id}/recibir`, { method: 'POST' })
}

// Suma un pago al proveedor; sin monto paga todo el saldo
export function registrarAbonoCompra(id: string, pago: PagoNuevo) {
  return request<Compra>(`/compra/${id}/abono`, { method: 'POST', body: JSON.stringify(pago) })
}

// Anula la compra; si estaba recibida, resta el stock que había sumado.
export function anularCompra(id: string) {
  return request<unknown>(`/inventario/compra/${id}`, { method: 'DELETE' })
}
