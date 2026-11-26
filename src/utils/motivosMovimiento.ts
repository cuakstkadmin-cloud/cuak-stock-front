import type { BadgeVariant } from '../components/Badge'
import type { MotivoMovimiento } from '../services/inventarioService'

const MOTIVOS: Record<MotivoMovimiento, { label: string; variant: BadgeVariant }> = {
  Venta: { label: 'Venta', variant: 'neutral' },
  Compra: { label: 'Entrada · Compra', variant: 'exito' },
  Ajuste: { label: 'Ajuste', variant: 'neutral' },
  Conteo: { label: 'Conteo', variant: 'destacado' },
  InventarioInicial: { label: 'Inventario inicial', variant: 'exito' },
  DevolucionCliente: { label: 'Devolución de cliente', variant: 'exito' },
  Correccion: { label: 'Corrección', variant: 'neutral' },
  Danio: { label: 'Daño', variant: 'peligro' },
  UsoInterno: { label: 'Uso interno', variant: 'aviso' },
  DevolucionProveedor: { label: 'Devolución a proveedor', variant: 'aviso' },
}

export function infoMotivo(motivo: MotivoMovimiento) {
  return MOTIVOS[motivo] ?? { label: motivo, variant: 'neutral' as BadgeVariant }
}

export const etiquetaMotivo = (motivo: MotivoMovimiento) => infoMotivo(motivo).label
