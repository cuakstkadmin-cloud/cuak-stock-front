import { queryString, request } from './api'
import type { Usuario } from './authService'
import type { RangoFechas } from './ventaService'

// Cifras de un asesor (o del equipo) en un periodo. Solo cuentan las ventas no anuladas.
export interface CifrasAsesor {
  vendido: number
  pedidos: number
  promedio: number // vendido / pedidos; 0 si no vendió
  porCobrar: number
}

export interface ResumenAsesor extends CifrasAsesor {
  usuario: Usuario // Trae `estado`: "InvitacionPendiente" si aún no entró
}

export interface ResumenAsesores {
  asesores: ResumenAsesor[] // Activos e inactivos, por nombre; los que no vendieron vienen en 0
  equipo: CifrasAsesor & { cantidadAsesores: number }
}

export interface PuntoSerieAsesor {
  inicio: string // Comienzo del mes local, en UTC
  vendido: number
  pedidos: number
  promedioEquipo: number // Lo que vendió el asesor promedio ese mes
}

export interface SerieAsesor {
  usuario: Usuario
  meses: number
  serie: PuntoSerieAsesor[] // Todos los meses de la ventana, también los que no tuvieron ventas
}

export type FiltrosSerieAsesor = { id: string; meses: number; zonaHoraria: string }

// Las ventas que registra el administrador no cuentan acá: su rol no es Asesor
export function obtenerResumenAsesores(rango: RangoFechas) {
  return request<ResumenAsesores>(`/asesor/resumen${queryString(rango)}`)
}

export function obtenerSerieAsesor({ id, ...filtros }: FiltrosSerieAsesor) {
  return request<SerieAsesor>(`/asesor/${id}/serie${queryString(filtros)}`)
}
