import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Modal from '../components/Modal'
import TextField from '../components/TextField'
import { useCategories } from '../hooks/useCategories'
import { mensajeDeError } from '../services/api'
import {
  actualizarCategoria,
  crearCategoria,
  eliminarCategoria,
  type Categoria,
  type DatosCategoria,
} from '../services/categoriaService'
import { COLORES_CATEGORIA } from '../utils/coloresCategoria'
import { plural } from '../utils/format'

interface CategoriesModalProps {
  onClose: () => void
  onCambio: () => void // Algo cambió: quien abrió el modal recarga sus productos
}

const iconButtonClass =
  'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-subtle transition hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-subtle'

const NUEVA = 'nueva' // Clave de la paleta abierta para la categoría que se está creando

interface SwatchProps {
  color: string
  label: string
  abierta: boolean
  onClick: () => void
}

// Muestra del color; al tocarla se abre la paleta debajo
function Swatch({ color, label, abierta, onClick }: SwatchProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={abierta}
      onClick={onClick}
      className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg transition hover:bg-tile"
    >
      <span className="block size-6 rounded-full border border-black/10" style={{ backgroundColor: color }} />
    </button>
  )
}

interface PaletteProps {
  color: string
  onChange: (color: string) => void
}

function Palette({ color, onChange }: PaletteProps) {
  return (
    <div className="flex flex-wrap gap-2 px-2 pb-2">
      {COLORES_CATEGORIA.map((opcion) => (
        <button
          key={opcion}
          type="button"
          aria-label={`Color ${opcion}`}
          aria-pressed={opcion === color}
          onClick={() => onChange(opcion)}
          className={`size-7 cursor-pointer rounded-full border border-black/10 ${opcion === color ? 'ring-2 ring-ink ring-offset-2' : ''}`}
          style={{ backgroundColor: opcion }}
        />
      ))}
    </div>
  )
}

// Administra las categorías: renombrar, cambiar color, agregar y eliminar las que no tienen productos.
function CategoriesModal({ onClose, onCambio }: CategoriesModalProps) {
  const { categorias, cargando, error: errorLista, recargar } = useCategories()
  const [nombres, setNombres] = useState<Record<string, string>>({}) // Lo escrito y aún sin guardar
  const [nueva, setNueva] = useState('')
  const [nuevaColor, setNuevaColor] = useState<string>(COLORES_CATEGORIA[0])
  const [paleta, setPaleta] = useState<string | null>(null) // id de la categoría con la paleta abierta, o NUEVA
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function ejecutar(accion: () => Promise<unknown>) {
    setOcupado(true)
    setError(null)
    try {
      await accion()
      recargar()
      onCambio()
      return true
    } catch (e) {
      setError(mensajeDeError(e))
      return false
    } finally {
      setOcupado(false)
    }
  }

  function guardar(categoria: Categoria, cambios: Partial<DatosCategoria>) {
    return ejecutar(() => actualizarCategoria(categoria.id, cambios))
  }

  async function guardarNombre(categoria: Categoria) {
    const nombre = nombres[categoria.id]?.trim()
    if (nombre === undefined) return
    const quitarBorrador = () =>
      setNombres((actuales) => {
        const resto = { ...actuales }
        delete resto[categoria.id]
        return resto
      })
    if (!nombre || nombre === categoria.nombre) return quitarBorrador()
    if (await guardar(categoria, { nombre })) quitarBorrador()
  }

  async function agregar() {
    const nombre = nueva.trim()
    if (!nombre) return setError('Escribe el nombre de la categoría.')
    if (await ejecutar(() => crearCategoria({ nombre, color: nuevaColor }))) setNueva('')
  }

  return (
    <Modal
      title="Categorías"
      description="Toca el color para cambiarlo y escribe para renombrar."
      onClose={onClose}
      footer={<Button onClick={onClose}>Listo</Button>}
    >
      <div className="flex flex-col gap-4">
        {errorLista ? (
          <Alert>{errorLista}</Alert>
        ) : categorias.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
            {cargando ? 'Cargando…' : 'Todavía no hay categorías. Crea la primera abajo.'}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
            {categorias.map((categoria) => (
              <li key={categoria.id} className="flex flex-col">
                <div className="flex items-center gap-2 px-2 py-1.5">
                  <Swatch
                    color={categoria.color}
                    label={`Color de ${categoria.nombre}`}
                    abierta={paleta === categoria.id}
                    onClick={() => setPaleta(paleta === categoria.id ? null : categoria.id)}
                  />
                  <input
                    aria-label={`Nombre de ${categoria.nombre}`}
                    value={nombres[categoria.id] ?? categoria.nombre}
                    onChange={(e) => setNombres((actuales) => ({ ...actuales, [categoria.id]: e.target.value }))}
                    onBlur={() => guardarNombre(categoria)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-transparent px-2 text-sm font-semibold outline-none hover:border-line focus:border-primary"
                  />
                  <span className="shrink-0 text-xs text-subtle tabular-nums">
                    {plural(categoria.cantidadProductos, 'producto', 'productos')}
                  </span>
                  <button
                    type="button"
                    aria-label={`Eliminar ${categoria.nombre}`}
                    title={
                      categoria.cantidadProductos > 0
                        ? 'Tiene productos: muévelos a otra categoría para poder eliminarla'
                        : undefined
                    }
                    disabled={ocupado || categoria.cantidadProductos > 0}
                    onClick={() => ejecutar(() => eliminarCategoria(categoria.id))}
                    className={iconButtonClass}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                {paleta === categoria.id && (
                  <Palette
                    color={categoria.color}
                    onChange={(color) => {
                      setPaleta(null)
                      if (color !== categoria.color) guardar(categoria, { color })
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-2">
          <div className="flex items-end gap-2">
            <Swatch
              color={nuevaColor}
              label="Color de la nueva categoría"
              abierta={paleta === NUEVA}
              onClick={() => setPaleta(paleta === NUEVA ? null : NUEVA)}
            />
            <div className="flex-1">
              <TextField
                id="nueva-categoria"
                label="Nueva categoría"
                hideLabel
                placeholder="Nueva categoría"
                value={nueva}
                onChange={(e) => {
                  setNueva(e.target.value)
                  setError(null)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') agregar()
                }}
              />
            </div>
            <Button variant="secondary" onClick={agregar} disabled={ocupado}>
              Agregar
            </Button>
          </div>
          {paleta === NUEVA && (
            <Palette
              color={nuevaColor}
              onChange={(color) => {
                setNuevaColor(color)
                setPaleta(null)
              }}
            />
          )}
        </div>

        {error && <Alert>{error}</Alert>}
        <p className="text-xs text-subtle">
          Una categoría con productos no se puede eliminar: primero cambia esos productos a otra categoría.
        </p>
      </div>
    </Modal>
  )
}

export default CategoriesModal
