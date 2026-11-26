import { queryString, request, type Pagina } from './api'
import type { ResultadoInvitacion } from './authService'
import type { Moneda } from '../utils/monedas'

export type TipoNegocio = 'Empresa' | 'Persona'
export type EstadoNegocio = 'Activa' | 'InvitacionPendiente' | 'Inactiva'

export interface NegocioBase {
  id: string
  nombre: string
  tipo: TipoNegocio
  moneda: Moneda
  activo: boolean
  fechaCreacion: string
  fechaActualizacion: string
}

export interface AdministradorNegocio {
  id: string
  nombre: string
  email: string
  invitacionPendiente: boolean
}

export interface Negocio extends NegocioBase {
  administrador: AdministradorNegocio | null
  totalUsuarios: number
  estado: EstadoNegocio
}

export interface ResumenNegocios {
  total: number
  Empresa: number
  Persona: number
}

export interface PaginaNegocios extends Pagina<Negocio> {
  resumen?: ResumenNegocios
}

export type FiltrosNegocio = {
  buscar?: string
  tipo?: TipoNegocio
  pagina?: number
  porPagina?: number
}

export interface NuevoNegocio {
  nombre: string
  tipo: TipoNegocio
  moneda: Moneda
  nombreAdmin: string
  emailAdmin: string
}

export type CambiosNegocio = Partial<Pick<NegocioBase, 'nombre' | 'tipo' | 'moneda' | 'activo'>>

export function listarNegocios(filtros: FiltrosNegocio = {}) {
  return request<PaginaNegocios>(`/negocio${queryString(filtros)}`)
}

export function obtenerNegocio(id: string) {
  return request<Negocio>(`/negocio/${id}`)
}

export function crearNegocio(negocio: NuevoNegocio) {
  return request<ResultadoInvitacion>('/negocio', { method: 'POST', body: JSON.stringify(negocio) })
}

export function actualizarNegocio(id: string, cambios: CambiosNegocio) {
  return request<Negocio>(`/negocio/${id}`, { method: 'PUT', body: JSON.stringify(cambios) })
}

// Activa o suspende el negocio. Suspendido, sus usuarios no pueden entrar y sus sesiones abiertas se cierran.
export function cambiarEstadoNegocio(id: string, activo: boolean) {
  return request<Negocio>(`/negocio/${id}/estado`, { method: 'PATCH', body: JSON.stringify({ activo }) })
}

export function desactivarNegocio(id: string) {
  return request<Negocio>(`/negocio/${id}/desactivar`, { method: 'PATCH' })
}

export function reenviarInvitacionNegocio(id: string) {
  return request<ResultadoInvitacion>(`/negocio/${id}/reenviar-invitacion`, { method: 'POST' })
}

// Solo se puede si no tiene datos operativos; si los tiene, el backend responde 409 y no borra nada.
export function eliminarNegocio(id: string) {
  return request<unknown>(`/negocio/${id}`, { method: 'DELETE' })
}

// ── Configuración del negocio (la edita su AdminEmpresa; el negocio sale del token) ──

// Funciones que el negocio puede prender o apagar
export interface FuncionesNegocio {
  domicilios: boolean // Pide dirección y ciudad al registrar una venta
  asesores: boolean // Muestra el módulo Asesores y deja dar acceso para registrar pedidos
}

export interface ConfiguracionNegocio {
  id: string
  nombre: string
  moneda: Moneda
  logoUrl: string | null // Relativa a la API; ver utils/imagenes. Se cambia con subirLogo/eliminarLogo
  metodosPago: string[] // En el orden en que se muestran al cobrar
  funciones: FuncionesNegocio
}

export type CambiosConfiguracion = Partial<Omit<ConfiguracionNegocio, 'id' | 'logoUrl'>>

export function obtenerConfiguracion() {
  return request<ConfiguracionNegocio>('/negocio/configuracion')
}

export function actualizarConfiguracion(cambios: CambiosConfiguracion) {
  return request<ConfiguracionNegocio>('/negocio/configuracion', { method: 'PUT', body: JSON.stringify(cambios) })
}

export function subirLogo(archivo: File) {
  const datos = new FormData()
  datos.append('logo', archivo)
  return request<ConfiguracionNegocio>('/negocio/logo', { method: 'POST', body: datos })
}

export function eliminarLogo() {
  return request<ConfiguracionNegocio>('/negocio/logo', { method: 'DELETE' })
}
