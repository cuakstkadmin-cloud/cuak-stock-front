import { useState } from 'react'
import { useAsyncAction } from '../hooks/useAsyncAction'
import { useCategories } from '../hooks/useCategories'
import { crearCategoria, type CategoriaBase } from '../services/categoriaService'
import Button from './Button'
import SelectField from './SelectField'
import TextField from './TextField'

interface CategorySelectProps {
  id: string
  label: string
  value: string | null // id de la categoría
  actual?: CategoriaBase | null // Por si la elegida no viene en la lista
  onChange: (categoriaId: string | null) => void
}

const SIN_CATEGORIA = ''
const NUEVA = '__nueva__'

// Elige una categoría del negocio o crea una nueva ahí mismo.
function CategorySelect({ id, label, value, actual, onChange }: CategorySelectProps) {
  const { categorias, cargando, recargar } = useCategories()
  const [creando, setCreando] = useState(false)
  const [nombre, setNombre] = useState('')

  const crear = useAsyncAction(() => crearCategoria({ nombre: nombre.trim() }))

  async function confirmar() {
    if (!nombre.trim()) return
    const resultado = await crear.ejecutar()
    if (!resultado.ok) return
    recargar()
    onChange(resultado.valor.id)
    setCreando(false)
    setNombre('')
  }

  const opciones = [
    { value: SIN_CATEGORIA, label: cargando ? 'Cargando categorías…' : 'Sin categoría' },
    ...categorias.map((categoria) => ({ value: categoria.id, label: categoria.nombre })),
  ]
  // Conserva la elegida aunque no esté en la lista, para no perderla al guardar
  if (value && !categorias.some((categoria) => categoria.id === value)) {
    opciones.push({ value, label: actual?.nombre ?? 'Categoría actual' })
  }
  opciones.push({ value: NUEVA, label: '+ Nueva categoría' })

  return (
    <div className="flex flex-col gap-2">
      <SelectField
        id={id}
        label={label}
        options={opciones}
        value={creando ? NUEVA : (value ?? SIN_CATEGORIA)}
        onChange={(e) => {
          const elegido = e.target.value
          setCreando(elegido === NUEVA)
          crear.limpiarError()
          if (elegido !== NUEVA) onChange(elegido === SIN_CATEGORIA ? null : elegido)
        }}
      />
      {creando && (
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <TextField
              id={`${id}-nueva`}
              label="Nombre de la nueva categoría"
              hideLabel
              placeholder="Nombre de la nueva categoría"
              autoFocus
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              onKeyDown={(e) => {
                // Enter crea la categoría sin enviar el formulario del producto
                if (e.key === 'Enter') {
                  e.preventDefault()
                  confirmar()
                }
              }}
            />
          </div>
          <Button type="button" onClick={confirmar} disabled={!nombre.trim() || crear.cargando}>
            {crear.cargando ? 'Creando…' : 'Crear'}
          </Button>
        </div>
      )}
      {crear.error && <span className="text-xs text-red-700">{crear.error}</span>}
    </div>
  )
}

export default CategorySelect
