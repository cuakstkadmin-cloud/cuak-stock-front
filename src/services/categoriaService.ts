import { queryString, request, type Pagina } from './api'

// Lo que viaja dentro de un producto
export interface CategoriaBase {
  id: string
  nombre: string
  color: string // Hex de 6 dígitos en minúsculas, p. ej. "#c2416b"
}

export interface Categoria extends CategoriaBase {
  cantidadProductos: number // Activos e inactivos: son los que impiden borrarla
  cantidadActivos: number // Los que aparecen en Inventario
  fechaCreacion: string
  fechaActualizacion: string
}

export type FiltrosCategoria = {
  buscar?: string
  pagina?: number
  porPagina?: number
}

export interface DatosCategoria {
  nombre: string
  color?: string
}

export function listarCategorias(filtros: FiltrosCategoria = {}) {
  return request<Pagina<Categoria>>(`/categoria${queryString(filtros)}`)
}

export function crearCategoria(datos: DatosCategoria) {
  return request<Categoria>('/categoria', { method: 'POST', body: JSON.stringify(datos) })
}

export function actualizarCategoria(id: string, cambios: Partial<DatosCategoria>) {
  return request<Categoria>(`/categoria/${id}`, { method: 'PUT', body: JSON.stringify(cambios) })
}

// Si tiene productos, el backend responde 409 CATEGORIA_CON_PRODUCTOS
export function eliminarCategoria(id: string) {
  return request<unknown>(`/categoria/${id}`, { method: 'DELETE' })
}
