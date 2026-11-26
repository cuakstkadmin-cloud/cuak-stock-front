import { useState } from 'react'
import Button from '../components/Button'
import CategoryChips from '../components/CategoryChips'
import Modal from '../components/Modal'
import SearchInput from '../components/SearchInput'
import { useCategories } from '../hooks/useCategories'
import { useDebounce } from '../hooks/useDebounce'
import { useProducts } from '../hooks/useProducts'
import type { Producto } from '../services/productoService'
import { estiloCategoria } from '../utils/coloresCategoria'
import { iniciales, plural } from '../utils/format'

interface ProductPickerModalProps {
  yaAgregados: (productoId: string) => boolean // Los que ya están en la compra no se pueden volver a elegir
  onClose: () => void
  onElegidos: (productos: Producto[]) => void
}

// Cuántos productos muestra la ventana; con más, se busca o se filtra por categoría
const PRODUCTOS_EN_VENTANA = 30

// Ventana para elegir varios productos de una vez, filtrando por nombre o categoría.
function ProductPickerModal({ yaAgregados, onClose, onElegidos }: ProductPickerModalProps) {
  const [busqueda, setBusqueda] = useState('')
  const [categoriaId, setCategoriaId] = useState<string | null>(null)
  const [elegidos, setElegidos] = useState<Map<string, Producto>>(new Map())
  const buscar = useDebounce(busqueda.trim())
  const { categorias } = useCategories()
  const { productos, cargando } = useProducts({
    buscar: buscar || undefined,
    categoriaId: categoriaId ?? undefined,
    activo: 'true',
    porPagina: PRODUCTOS_EN_VENTANA,
  })

  function alternar(producto: Producto) {
    setElegidos((actuales) => {
      const nuevos = new Map(actuales)
      if (nuevos.has(producto.id)) nuevos.delete(producto.id)
      else nuevos.set(producto.id, producto)
      return nuevos
    })
  }

  const cantidad = elegidos.size

  return (
    <Modal
      title="Agregar productos"
      size="lg"
      onClose={onClose}
      footerAside={cantidad > 0 && `${plural(cantidad, 'seleccionado', 'seleccionados')}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={cantidad === 0} onClick={() => onElegidos([...elegidos.values()])}>
            {cantidad > 0 ? `Agregar ${plural(cantidad, 'producto', 'productos')}` : 'Agregar'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <SearchInput
          placeholder="Buscar producto..."
          aria-label="Buscar producto"
          autoFocus
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <CategoryChips categorias={categorias} value={categoriaId} onChange={setCategoriaId} soloActivos />

        {productos.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">{cargando ? 'Cargando…' : 'No hay productos con estos filtros.'}</p>
        ) : (
          <ul className={`grid gap-2 transition-opacity sm:grid-cols-2 ${cargando ? 'opacity-60' : ''}`}>
            {productos.map((producto) => {
              const agregado = yaAgregados(producto.id)
              const elegido = elegidos.has(producto.id)
              return (
                <li key={producto.id}>
                  <button
                    type="button"
                    disabled={agregado}
                    aria-pressed={elegido}
                    onClick={() => alternar(producto)}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      elegido ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-line bg-white hover:border-subtle/50'
                    }`}
                  >
                    <span
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                      style={estiloCategoria(producto.categoria?.color)}
                      aria-hidden="true"
                    >
                      {iniciales(producto.nombre)}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-semibold">{producto.nombre}</span>
                      <span className="text-xs text-subtle">
                        {agregado ? 'Ya está en la compra' : `Stock ${producto.stockActual} · mín. ${producto.stockMinimo}`}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Modal>
  )
}

export default ProductPickerModal
