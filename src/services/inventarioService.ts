import { queryString, request, type Pagina } from './api'
import type { UsuarioResumen } from './authService'

export type TipoMovimiento = 'Entrada' | 'Salida' | 'Ajuste'

// Motivos de un movimiento manual, según su tipo. Mismas listas que el backend.
export const MOTIVOS_ENTRADA = ['InventarioInicial', 'DevolucionCliente', 'Correccion'] as const
export const MOTIVOS_SALIDA = ['Danio', 'UsoInterno', 'DevolucionProveedor', 'Correccion'] as const
export type MotivoEntrada = (typeof MOTIVOS_ENTRADA)[number]
export type MotivoSalida = (typeof MOTIVOS_SALIDA)[number]

// Los de compras, ventas y conteos los pone el backend
export type MotivoMovimiento = 'Compra' | 'Venta' | 'Ajuste' | 'Conteo' | MotivoEntrada | MotivoSalida

export interface Movimiento {
  id: string
  tipo: TipoMovimiento
  cantidad: number // Entrada y Salida en positivo (el signo lo da el tipo); Ajuste puede ser negativo
  stockResultante: number
  motivo: MotivoMovimiento
  fecha: string
  referenciaId: string | null
  usuario: UsuarioResumen | null // Quién lo registró
}

export type FiltrosMovimiento = {
  productoId?: string
  tipo?: TipoMovimiento
  motivo?: MotivoMovimiento
  desde?: string
  hasta?: string
  pagina?: number
  porPagina?: number
}

export interface Ajuste {
  productoId: string
  cantidad: number // Positivo suma, negativo resta
}

// Cantidad con su signo real, sin importar el tipo de movimiento.
export function cantidadConSigno(movimiento: Movimiento) {
  return movimiento.tipo === 'Salida' ? -movimiento.cantidad : movimiento.cantidad
}

// Un ajuste suelto. El backend rechaza dejar el stock en negativo.
export function ajustarStock(productoId: string, cantidad: number) {
  return request<Movimiento>('/inventario/ajuste', {
    method: 'POST',
    body: JSON.stringify({ productoId, cantidad }),
  })
}

// Varios ajustes en una sola transacción: o se guardan todos o ninguno.
export function ajustarStockEnLote(ajustes: Ajuste[]) {
  return request<Movimiento[]>('/inventario/ajustes', {
    method: 'POST',
    body: JSON.stringify({ ajustes }),
  })
}

export type NuevoMovimiento =
  | { productoId: string; tipo: 'Entrada'; cantidad: number; motivo: MotivoEntrada }
  | { productoId: string; tipo: 'Salida'; cantidad: number; motivo: MotivoSalida }

// Entrada o salida manual con su motivo. La cantidad va siempre positiva: el signo lo da el tipo.
export function registrarMovimiento(movimiento: NuevoMovimiento) {
  return request<Movimiento>('/inventario/movimiento', { method: 'POST', body: JSON.stringify(movimiento) })
}

export interface ResultadoConteo {
  stockAnterior: number
  stockReal: number
  diferencia: number
  movimiento: Movimiento | null // null si el conteo coincidió con el sistema
}

// Fija el stock a lo que se contó; el backend registra la diferencia como ajuste
export function registrarConteo(productoId: string, stockReal: number) {
  return request<ResultadoConteo>('/inventario/conteo', { method: 'POST', body: JSON.stringify({ productoId, stockReal }) })
}

export function listarMovimientos(filtros: FiltrosMovimiento = {}) {
  return request<Pagina<Movimiento>>(`/inventario/movimientos${queryString(filtros)}`)
}
