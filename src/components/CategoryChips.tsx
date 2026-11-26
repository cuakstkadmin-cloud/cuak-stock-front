import type { Categoria } from '../services/categoriaService'

interface CategoryChipsProps {
  categorias: Categoria[]
  value: string | null // id elegido; null = todas
  onChange: (categoriaId: string | null) => void
  total?: number // Lo que se muestra junto a "Todas"
  soloActivos?: boolean // Contar solo los productos activos (en Inventario)
}

const chipClass =
  'flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition'
const activoClass = 'border-ink bg-ink text-white'
const inactivoClass = 'border-line bg-white text-ink hover:bg-surface'

// Filtro por categoría: "Todas" y una píldora por categoría, con su color y cantidad de productos.
function CategoryChips({ categorias, value, onChange, total, soloActivos = false }: CategoryChipsProps) {
  if (categorias.length === 0) return null

  return (
    <div role="radiogroup" aria-label="Filtrar por categoría" className="flex gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        role="radio"
        aria-checked={value === null}
        onClick={() => onChange(null)}
        className={`${chipClass} ${value === null ? activoClass : inactivoClass}`}
      >
        Todas
        {total !== undefined && <span className="text-xs opacity-70 tabular-nums">{total}</span>}
      </button>
      {categorias.map((categoria) => {
        const activo = categoria.id === value
        return (
          <button
            key={categoria.id}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => onChange(activo ? null : categoria.id)}
            className={`${chipClass} ${activo ? activoClass : inactivoClass}`}
          >
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: categoria.color }} aria-hidden="true" />
            {categoria.nombre}
            <span className="text-xs opacity-70 tabular-nums">
              {soloActivos ? categoria.cantidadActivos : categoria.cantidadProductos}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default CategoryChips
