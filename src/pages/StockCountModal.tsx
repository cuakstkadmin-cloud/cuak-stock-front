import { useState, type SubmitEvent } from 'react'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Modal from '../components/Modal'
import TextField from '../components/TextField'
import { useAsyncAction } from '../hooks/useAsyncAction'
import { registrarConteo, type ResultadoConteo } from '../services/inventarioService'
import type { Producto } from '../services/productoService'
import { formatearCantidad } from '../utils/format'
import { nombreUnidad } from '../utils/unidades'

interface StockCountModalProps {
  producto: Producto
  onClose: () => void
  onGuardado: (resultado: ResultadoConteo) => void
}

const FORM_ID = 'stock-count-form'

// "¿Cuántas hay?": fija el stock a lo que se contó. La diferencia queda como ajuste por conteo.
function StockCountModal({ producto, onClose, onGuardado }: StockCountModalProps) {
  const [texto, setTexto] = useState(String(producto.stockActual))
  const guardar = useAsyncAction(() => registrarConteo(producto.id, Number(texto)))

  const real = Number(texto)
  const valido = texto !== '' && Number.isInteger(real) && real >= 0
  const diferencia = valido ? real - producto.stockActual : 0

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!valido) return
    const resultado = await guardar.ejecutar()
    if (resultado.ok) onGuardado(resultado.valor)
  }

  const cerrar = () => {
    if (!guardar.cargando) onClose()
  }

  return (
    <Modal
      title="¿Cuántas hay?"
      description={producto.nombre}
      size="sm"
      onClose={cerrar}
      footer={
        <>
          <Button variant="secondary" onClick={cerrar} disabled={guardar.cargando}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} disabled={guardar.cargando || !valido}>
            {guardar.cargando ? 'Guardando…' : 'Guardar'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          id="stock-real"
          label={`Lo que contaste (${nombreUnidad(producto.unidad, 2)})`}
          type="number"
          min={0}
          step={1}
          autoFocus
          onFocus={(e) => e.target.select()}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <p className="text-sm text-muted tabular-nums">
          En el sistema: {producto.stockActual}
          {valido && diferencia !== 0 && (
            <strong className={`ml-2 ${diferencia > 0 ? 'text-primary' : 'text-red-700'}`}>
              {formatearCantidad(diferencia)}
            </strong>
          )}
        </p>
        {!valido && texto !== '' && <Alert>Escribe una cantidad entera de 0 o más.</Alert>}
        {guardar.error && <Alert>{guardar.error}</Alert>}
      </form>
    </Modal>
  )
}

export default StockCountModal
