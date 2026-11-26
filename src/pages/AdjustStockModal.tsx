import { useState, type SubmitEvent } from 'react'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Modal from '../components/Modal'
import TextField from '../components/TextField'
import { useAsyncAction } from '../hooks/useAsyncAction'
import {
  MOTIVOS_ENTRADA,
  MOTIVOS_SALIDA,
  registrarMovimiento,
  type MotivoEntrada,
  type MotivoSalida,
  type NuevoMovimiento,
} from '../services/inventarioService'
import type { Producto } from '../services/productoService'
import { etiquetaMotivo } from '../utils/motivosMovimiento'
import { nombreUnidad } from '../utils/unidades'

export type TipoAjuste = 'entrada' | 'salida'

interface AdjustStockModalProps {
  producto: Producto
  tipo: TipoAjuste
  onClose: () => void
  onGuardado: () => void
}

const FORM_ID = 'adjust-stock-form'

const TEXTOS: Record<TipoAjuste, { titulo: string; signo: 1 | -1; motivos: readonly (MotivoEntrada | MotivoSalida)[] }> = {
  entrada: { titulo: 'Registrar entrada', signo: 1, motivos: MOTIVOS_ENTRADA },
  salida: { titulo: 'Registrar salida', signo: -1, motivos: MOTIVOS_SALIDA },
}

// Entrada o salida manual con su motivo. Las ventas y compras mueven el stock solas.
function AdjustStockModal({ producto, tipo, onClose, onGuardado }: AdjustStockModalProps) {
  const [texto, setTexto] = useState('')
  const [motivo, setMotivo] = useState<MotivoEntrada | MotivoSalida | null>(null)
  const guardar = useAsyncAction(registrarMovimiento)
  const { titulo, signo, motivos } = TEXTOS[tipo]

  const cantidad = Number(texto)
  const resultante = producto.stockActual + signo * cantidad
  const error =
    texto === ''
      ? null
      : !Number.isInteger(cantidad) || cantidad <= 0
        ? 'Escribe una cantidad entera mayor que 0.'
        : resultante < 0
          ? `Solo hay ${producto.stockActual} ${nombreUnidad(producto.unidad, producto.stockActual)} disponibles.`
          : null
  const listo = texto !== '' && !error && motivo !== null

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!listo) return
    const movimiento = (
      tipo === 'entrada'
        ? { productoId: producto.id, tipo: 'Entrada', cantidad, motivo }
        : { productoId: producto.id, tipo: 'Salida', cantidad, motivo }
    ) as NuevoMovimiento
    const resultado = await guardar.ejecutar(movimiento)
    if (resultado.ok) onGuardado()
  }

  const cerrar = () => {
    if (!guardar.cargando) onClose()
  }

  return (
    <Modal
      title={titulo}
      description={producto.nombre}
      size="sm"
      onClose={cerrar}
      footer={
        <>
          <Button variant="secondary" onClick={cerrar} disabled={guardar.cargando}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} disabled={guardar.cargando || !listo}>
            {guardar.cargando ? 'Guardando…' : titulo}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          id="cantidad"
          label={`Cantidad (${nombreUnidad(producto.unidad, 2)})`}
          type="number"
          min={1}
          step={1}
          autoFocus
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <p className="text-sm text-muted tabular-nums">
          Stock: {producto.stockActual} → <strong className="text-ink">{error || texto === '' ? '—' : resultante}</strong>
        </p>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[13px] font-semibold">Motivo</legend>
          <div className="flex flex-wrap gap-2">
            {motivos.map((opcion) => (
              <button
                key={opcion}
                type="button"
                aria-pressed={motivo === opcion}
                onClick={() => setMotivo(opcion)}
                className={`h-9 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition ${
                  motivo === opcion ? 'border-primary bg-primary/10 text-primary' : 'border-line bg-white hover:bg-surface'
                }`}
              >
                {etiquetaMotivo(opcion)}
              </button>
            ))}
          </div>
        </fieldset>

        <p className="text-xs text-subtle">
          Las ventas se descuentan solas desde Ventas y las compras se suman desde Comprar. Usa esto para lo demás.
        </p>
        {(error ?? guardar.error) && <Alert>{error ?? guardar.error}</Alert>}
      </form>
    </Modal>
  )
}

export default AdjustStockModal
