export type TonoDisponibilidad = 'ok' | 'aviso' | 'peligro'

interface ProductPickCardProps {
  nombre: string
  precio: string // Ya formateado en la moneda del negocio
  cantidad: number // Cuántas unidades ya están en la venta
  disponibilidad: string // "12 disponibles", "Disponible", "Agotado · por encargo"
  tono: TonoDisponibilidad
  onClick: () => void
}

const TONOS: Record<TonoDisponibilidad, string> = {
  ok: 'text-primary',
  aviso: 'text-amber-700',
  peligro: 'text-red-700',
}

// Tarjeta de la grilla de productos: tocarla agrega una unidad. Sin stock también se puede
// vender: queda por encargo.
function ProductPickCard({ nombre, precio, cantidad, disponibilidad, tono, onClick }: ProductPickCardProps) {
  const elegido = cantidad > 0

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Agregar ${nombre}`}
      className={`relative flex min-h-[72px] cursor-pointer flex-col items-start justify-center rounded-xl border bg-white px-3.5 py-2.5 text-left transition ${
        elegido ? 'border-primary ring-1 ring-primary' : 'border-line hover:border-subtle/50'
      } ${tono === 'peligro' ? 'border-dashed' : ''}`}
    >
      <span className="pr-6 text-sm font-semibold">{nombre}</span>
      <span className="text-[13px] text-subtle tabular-nums">{precio}</span>
      <span className={`text-[11px] font-semibold ${TONOS[tono]}`}>{disponibilidad}</span>
      {elegido && (
        <span className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
          {cantidad}
        </span>
      )}
    </button>
  )
}

export default ProductPickCard
