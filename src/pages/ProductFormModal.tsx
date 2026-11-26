import { useState, type SubmitEvent } from 'react'
import Alert from '../components/Alert'
import Button from '../components/Button'
import CategorySelect from '../components/CategorySelect'
import ImagePicker, { type CambioImagen } from '../components/ImagePicker'
import Modal from '../components/Modal'
import MoneyField from '../components/MoneyField'
import SelectField from '../components/SelectField'
import SupplierSelect from '../components/SupplierSelect'
import Switch from '../components/Switch'
import TextAreaField from '../components/TextAreaField'
import TextField from '../components/TextField'
import type { ToastData } from '../components/Toast'
import { useAsyncAction } from '../hooks/useAsyncAction'
import { registrarMovimiento } from '../services/inventarioService'
import { mensajeDeError } from '../services/api'
import {
  actualizarProducto,
  crearProducto,
  eliminarImagenProducto,
  subirImagenProducto,
  type DatosCatalogo,
  type Producto,
  type Unidad,
} from '../services/productoService'
import { OPCIONES_UNIDAD, UNIDAD_POR_DEFECTO } from '../utils/unidades'
import { LARGO_MAXIMO_DESCRIPCION } from '../utils/validaciones'

interface ProductFormModalProps {
  producto?: Producto // Si viene, el modal edita; si no, crea
  moneda: string
  onClose: () => void
  onGuardado: (aviso: ToastData, producto: Producto) => void
  conStockInicial?: boolean // Desde Inventario: pide cuántas hay y las registra como inventario inicial
}

const FORM_ID = 'product-form'

// Campo de texto opcional vacío = null
const textoOpcional = (valor: string) => valor.trim() || null

function SectionTitle({ children }: { children: string }) {
  return <h3 className="text-xs font-bold tracking-wider text-subtle uppercase sm:col-span-2">{children}</h3>
}

// Ficha del producto en el catálogo: qué es, cómo es y cuánto cuesta.
// Las cantidades no van acá: el stock se maneja en Inventario.
function ProductFormModal({ producto, moneda, onClose, onGuardado, conStockInicial = false }: ProductFormModalProps) {
  const [nombre, setNombre] = useState(producto?.nombre ?? '')
  const [codigo, setCodigo] = useState(producto?.codigo ?? '')
  const [categoriaId, setCategoriaId] = useState<string | null>(producto?.categoriaId ?? null)
  const [marca, setMarca] = useState(producto?.marca ?? '')
  const [presentacion, setPresentacion] = useState(producto?.presentacion ?? '')
  const [variante, setVariante] = useState(producto?.variante ?? '')
  const [unidad, setUnidad] = useState<Unidad>(producto?.unidad ?? UNIDAD_POR_DEFECTO)
  const [proveedorId, setProveedorId] = useState<string | null>(producto?.proveedorId ?? null)
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? '')
  const [costo, setCosto] = useState<number | null>(producto?.costoUnitario ?? null)
  const [precio, setPrecio] = useState<number | null>(producto?.precioVenta ?? null)
  const [precioMayorista, setPrecioMayorista] = useState<number | null>(producto?.precioMayorista ?? null)
  const [activo, setActivo] = useState(producto?.activo ?? true)
  const [imagen, setImagen] = useState<CambioImagen>({ tipo: 'conservar' })
  const [stockInicial, setStockInicial] = useState('')
  const pideStock = conStockInicial && !producto

  const guardar = useAsyncAction(async (): Promise<{ aviso: ToastData; producto: Producto }> => {
    const datos: DatosCatalogo = {
      nombre: nombre.trim(),
      codigo: textoOpcional(codigo),
      categoriaId,
      marca: textoOpcional(marca),
      presentacion: textoOpcional(presentacion),
      variante: textoOpcional(variante),
      unidad,
      proveedorId,
      descripcion: textoOpcional(descripcion),
      costoUnitario: costo ?? 0,
      precioVenta: precio ?? 0,
      precioMayorista: precioMayorista || null, // Vacío o 0 = no se vende al por mayor
      activo,
    }

    const guardado = producto ? await actualizarProducto(producto.id, datos) : await crearProducto(datos)
    const cantidadInicial = pideStock ? Number(stockInicial) || 0 : 0
    const mensaje = producto
      ? 'Cambios guardados.'
      : cantidadInicial > 0
        ? `${datos.nombre} se agregó con ${cantidadInicial} en stock.`
        : `${datos.nombre} se agregó al catálogo.${activo ? ' Dale stock desde Inventario o con una compra.' : ''}`

    // Las unidades que ya hay entran como movimiento "Inventario inicial", para que quede en el historial
    if (cantidadInicial > 0) {
      try {
        await registrarMovimiento({
          productoId: guardado.id,
          tipo: 'Entrada',
          cantidad: cantidadInicial,
          motivo: 'InventarioInicial',
        })
      } catch (e) {
        return {
          aviso: { mensaje: `${datos.nombre} se creó, pero el stock inicial no se guardó: ${mensajeDeError(e)}`, tipo: 'aviso' },
          producto: guardado,
        }
      }
    }

    // La imagen va aparte (es un archivo). Si falla, el producto ya quedó guardado: se avisa sin perderlo.
    try {
      if (imagen.tipo === 'nueva') await subirImagenProducto(guardado.id, imagen.archivo)
      if (imagen.tipo === 'quitar') await eliminarImagenProducto(guardado.id)
    } catch (e) {
      return {
        aviso: { mensaje: `${mensaje} La imagen no se pudo guardar: ${mensajeDeError(e)}`, tipo: 'aviso' },
        producto: guardado,
      }
    }
    return { aviso: { mensaje }, producto: guardado }
  })

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const resultado = await guardar.ejecutar()
    if (resultado.ok) onGuardado(resultado.valor.aviso, resultado.valor.producto)
  }

  // El precio al por mayor es una rebaja: no puede superar al de venta
  const mayoristaInvalido = !!precioMayorista && precio !== null && precioMayorista > precio

  const cerrar = () => {
    if (!guardar.cargando) onClose()
  }

  return (
    <Modal
      title={producto ? 'Editar producto' : 'Nuevo producto'}
      size="lg"
      onClose={cerrar}
      footer={
        <>
          <Button variant="secondary" onClick={cerrar} disabled={guardar.cargando}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} disabled={guardar.cargando || mayoristaInvalido}>
            {guardar.cargando ? 'Guardando…' : producto ? 'Guardar cambios' : 'Crear producto'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-[200px_1fr]">
        {/* Imagen y si el producto se usa en la operación */}
        <div className="flex flex-col gap-4">
          <ImagePicker
            label="Imagen"
            imagenActual={producto?.imagenUrl ?? null}
            cambio={imagen}
            onCambio={setImagen}
            sugerencia="Fondo claro, producto centrado."
          />
          <div className="mt-auto flex items-start gap-3 rounded-xl bg-surface p-3">
            <Switch checked={activo} onChange={setActivo} label="Activo para inventario" />
            <div className="flex flex-col">
              <span className="text-sm font-semibold">Activo para inventario</span>
              <span className="text-xs text-subtle">Aparece en Inventario, Ventas y Comprar.</span>
            </div>
          </div>
        </div>

        <div className="grid content-start gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <TextField
              id="nombre"
              label="Nombre *"
              placeholder="Ej.: Labial rosa mate"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          </div>
          <TextField
            id="codigo"
            label="Código (SKU)"
            placeholder="Ej.: LAB-001"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          />
          <CategorySelect
            id="categoria"
            label="Categoría"
            value={categoriaId}
            actual={producto?.categoria}
            onChange={setCategoriaId}
          />

          <SectionTitle>Características</SectionTitle>
          <TextField
            id="marca"
            label="Marca"
            placeholder="Ej.: Bella Rosa"
            value={marca}
            onChange={(e) => setMarca(e.target.value)}
          />
          <TextField
            id="presentacion"
            label="Presentación"
            placeholder="Ej.: 3,5 g · 50 ml"
            value={presentacion}
            onChange={(e) => setPresentacion(e.target.value)}
          />
          <TextField
            id="variante"
            label="Tono o variante"
            placeholder="Ej.: Rosa mate"
            value={variante}
            onChange={(e) => setVariante(e.target.value)}
          />
          <SelectField
            id="unidad"
            label="Se cuenta por"
            options={OPCIONES_UNIDAD}
            value={unidad}
            onChange={(e) => setUnidad(e.target.value as Unidad)}
          />
          <SupplierSelect
            id="proveedor"
            label="Proveedor"
            value={proveedorId}
            nombreActual={producto?.proveedor}
            onChange={setProveedorId}
          />
          <div className="sm:col-span-2">
            <TextAreaField
              id="descripcion"
              label="Descripción"
              placeholder="Opcional: acabado, uso, ingredientes destacados…"
              maxLength={LARGO_MAXIMO_DESCRIPCION}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </div>

          <SectionTitle>Precios</SectionTitle>
          <MoneyField id="costo" label="Costo unitario *" moneda={moneda} required value={costo} onChange={setCosto} />
          <MoneyField id="precio" label="Precio de venta *" moneda={moneda} required value={precio} onChange={setPrecio} />
          <MoneyField
            id="precioMayorista"
            label="Precio mayorista (opcional)"
            moneda={moneda}
            value={precioMayorista}
            onChange={setPrecioMayorista}
          />
          {pideStock && (
            <>
              <SectionTitle>Stock</SectionTitle>
              <TextField
                id="stockInicial"
                label="¿Cuántas tienes?"
                type="number"
                min={0}
                step={1}
                placeholder="0"
                value={stockInicial}
                onChange={(e) => setStockInicial(e.target.value)}
              />
            </>
          )}

          {mayoristaInvalido && (
            <p className="text-xs text-red-700 sm:col-span-2">El precio mayorista no puede ser mayor que el precio de venta.</p>
          )}

          {guardar.error && (
            <div className="sm:col-span-2">
              <Alert>{guardar.error}</Alert>
            </div>
          )}
        </div>
      </form>
    </Modal>
  )
}

export default ProductFormModal
