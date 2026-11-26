import type { Producto } from '../services/productoService'
import { DESCUENTO_MAXIMO, DESCUENTO_MINIMO, type TipoPrecio } from '../services/ventaService'

export const TIPOS_PRECIO: { tipo: TipoPrecio; label: string }[] = [
  { tipo: 'Normal', label: 'Normal' },
  { tipo: 'Mayorista', label: 'Mayorista' },
  { tipo: 'Descuento', label: 'Descuento' },
]

export const descuentoValido = (pct: number | null) => pct !== null && pct >= DESCUENTO_MINIMO && pct <= DESCUENTO_MAXIMO

// Mismo redondeo que el backend: a 2 decimales en cada paso
export const redondear = (valor: number) => Math.round(valor * 100) / 100

// Precio unitario según la tarifa elegida. Es una vista previa: el backend recalcula con la
// misma regla (el descuento siempre sobre el precio de venta, nunca sobre el mayorista).
export function precioConTarifa(
  producto: Pick<Producto, 'precioVenta' | 'precioMayorista'>,
  tipo: TipoPrecio,
  pct: number | null,
) {
  if (tipo === 'Mayorista') return producto.precioMayorista ?? producto.precioVenta
  if (tipo === 'Descuento' && descuentoValido(pct)) return redondear(producto.precioVenta * (1 - (pct ?? 0) / 100))
  return producto.precioVenta
}

// Texto de la tarifa de una línea ya vendida: "Normal", "Mayorista", "Descuento 10%"
export function etiquetaTarifa(tipo: TipoPrecio, pct: number | null) {
  return tipo === 'Descuento' && pct ? `Descuento ${pct}%` : tipo
}
