import Button from '../components/Button'
import Modal from '../components/Modal'
import { useApiQuery } from '../hooks/useApiQuery'
import type { LineaVenta } from '../hooks/useSaleCart'
import { obtenerProducto } from '../services/productoService'
import type { Venta } from '../services/ventaService'
import RegisterSaleModal from './RegisterSaleModal'

interface EditSaleModalProps {
  venta: Venta
  moneda: string
  metodosPago: string[]
  conDomicilios: boolean
  onClose: () => void
  onEditada: (venta: Venta) => void
}

// Productos completos de las líneas (la venta solo trae id y nombre). Al stock se le suma lo que
// esta venta ya había sacado: el backend lo devuelve antes de aplicar las líneas nuevas, así que
// los "por encargo" de la vista previa coinciden con los que va a calcular.
async function cargarLineas({ venta }: { venta: Venta }): Promise<LineaVenta[]> {
  const productos = await Promise.all(venta.detalle.map((linea) => obtenerProducto(linea.productoId)))
  return venta.detalle.map((linea, i) => ({
    producto: { ...productos[i], stockActual: productos[i].stockActual + linea.cantidad - linea.porEncargo },
    cantidad: linea.cantidad,
    tipoPrecio: linea.tipoPrecio,
    descuentoPct: linea.descuentoPct,
  }))
}

// Editar venta: carga sus productos y abre el mismo formulario de registro, sin el paso de pago.
function EditSaleModal({ venta, moneda, metodosPago, conDomicilios, onClose, onEditada }: EditSaleModalProps) {
  const { respuesta: lineas, error, recargar } = useApiQuery(cargarLineas, { venta })

  if (!lineas) {
    return (
      <Modal
        title="Editar venta"
        size="sm"
        onClose={onClose}
        footer={
          error && (
            <Button variant="secondary" onClick={recargar}>
              Reintentar
            </Button>
          )
        }
      >
        <p className="text-sm text-muted">{error ?? 'Cargando productos…'}</p>
      </Modal>
    )
  }

  return (
    <RegisterSaleModal
      moneda={moneda}
      metodosPago={metodosPago}
      conDomicilios={conDomicilios}
      esAsesor={false}
      edicion={{ venta, lineas }}
      onClose={onClose}
      onRegistrada={onEditada}
    />
  )
}

export default EditSaleModal
