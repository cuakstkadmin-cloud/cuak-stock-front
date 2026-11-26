import type { TipoDocumento } from '../utils/documentos'
import { queryString, request, type Pagina } from './api'
import type { Compra } from './compraService'
import type { PagoNuevo, Venta } from './ventaService'

export type TipoContacto = 'Cliente' | 'Proveedor'

export interface Contacto {
  id: string
  tipo: TipoContacto
  nombre: string // Persona o razón social
  tipoDocumento: TipoDocumento | null
  numeroDocumento: string | null
  telefono: string | null
  email: string | null
  direccion: string | null // Para domicilios
  ciudad: string | null
  personaContacto: string | null // Proveedores: con quién se habla
  notas: string | null
  fechaCreacion: string
  fechaActualizacion: string
}

// Números de la ficha; vienen en el listado y en GET /contacto/:id (no al crear o editar).
// El que no aplica al tipo llega en 0 o null.
export interface NumerosContacto {
  totalComprado: number // Cliente: lo que nos compró. Proveedor: lo que le compramos
  debe: number // Cliente: lo que nos debe
  cantidadProductos: number // Proveedor: cuántos productos nos surte
  leDebemos: number // Proveedor: lo que le debemos
  ultimaCompra: string | null
}

export type ContactoConNumeros = Contacto & Partial<NumerosContacto>

// Lo que un proveedor nos surte y a cuánto se le compró la última vez
export interface ProductoProveedor {
  productoId: string
  nombre: string
  codigo: string | null
  stockActual: number
  costoUnitario: number
  ultimoCosto: number | null // null si nunca se le compró
  ultimaCompra: string | null
}

export type HistorialContacto = (Pagina<Venta> & { tipo: 'Cliente' }) | (Pagina<Compra> & { tipo: 'Proveedor' })

// Conteo para las pestañas; ignora el filtro `tipo`
export interface ResumenContactos {
  Cliente: number
  Proveedor: number
}

export interface PaginaContactos extends Pagina<ContactoConNumeros> {
  resumen?: ResumenContactos
}

export type FiltrosContacto = {
  tipo?: TipoContacto
  buscar?: string // Nombre, documento, teléfono o correo
  pagina?: number
  porPagina?: number
}

export type DatosContacto = Omit<Contacto, 'id' | 'fechaCreacion' | 'fechaActualizacion'>

export function listarContactos(filtros: FiltrosContacto = {}) {
  return request<PaginaContactos>(`/contacto${queryString(filtros)}`)
}

export function crearContacto(datos: DatosContacto) {
  return request<Contacto>('/contacto', { method: 'POST', body: JSON.stringify(datos) })
}

// El tipo no se cambia: un cliente no pasa a ser proveedor
export function actualizarContacto(id: string, cambios: Partial<Omit<DatosContacto, 'tipo'>>) {
  return request<Contacto>(`/contacto/${id}`, { method: 'PUT', body: JSON.stringify(cambios) })
}

// Cliente: sus ventas (incluidas las anuladas). Proveedor: las compras que le hicimos.
export function listarHistorialContacto(id: string, filtros: { pagina?: number; porPagina?: number } = {}) {
  return request<HistorialContacto>(`/contacto/${id}/historial${queryString(filtros)}`)
}

// Solo proveedores y solo el administrador (muestra costos)
export function listarProductosProveedor(id: string, filtros: { pagina?: number; porPagina?: number } = {}) {
  return request<Pagina<ProductoProveedor>>(`/contacto/${id}/productos${queryString(filtros)}`)
}

export interface ResultadoAbonoContacto {
  contacto: ContactoConNumeros // Con debe / leDebemos ya recalculados
  aplicado: number // Total repartido
  pagos: { ventaId: string | null; compraId: string | null; monto: number; saldoRestante: number }[]
}

// Abono "a la cuenta": se reparte de la venta (o compra) más vieja a la más nueva. Sin monto, paga todo.
export function registrarAbonoContacto(id: string, pago: PagoNuevo) {
  return request<ResultadoAbonoContacto>(`/contacto/${id}/abono`, { method: 'POST', body: JSON.stringify(pago) })
}

// Si es un proveedor, los productos y compras que lo usan quedan sin proveedor.
export function eliminarContacto(id: string) {
  return request<unknown>(`/contacto/${id}`, { method: 'DELETE' })
}
