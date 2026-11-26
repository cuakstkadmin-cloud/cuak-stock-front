import type { BadgeVariant } from '../components/Badge'
import type { EstadoPago, Venta } from '../services/ventaService'

// Pestañas y etiquetas del estado de pago. `filtro` es el texto de la pestaña.
export const ESTADOS_PAGO: { estado: EstadoPago; label: string; filtro: string; variant: BadgeVariant }[] = [
  { estado: 'Pagada', label: 'Pagado', filtro: 'Pagadas', variant: 'exito' },
  { estado: 'Pendiente', label: 'Pendiente', filtro: 'Pendientes', variant: 'peligro' },
  { estado: 'Abono', label: 'Abono', filtro: 'Con abono', variant: 'aviso' },
]

const ANULADA = { label: 'Anulada', variant: 'inactivo' as BadgeVariant }

// Badge de una venta: la anulación manda sobre el estado de pago
export function infoPagoVenta(venta: Pick<Venta, 'estadoPago' | 'anulada'>) {
  if (venta.anulada) return ANULADA
  return (
    ESTADOS_PAGO.find((e) => e.estado === venta.estadoPago) ?? { label: venta.estadoPago, variant: 'neutral' as BadgeVariant }
  )
}
