import { useState } from 'react'
import Alert from '../components/Alert'
import Button from '../components/Button'
import ChipGroup from '../components/ChipGroup'
import Modal from '../components/Modal'
import MoneyField from '../components/MoneyField'
import { useAsyncAction } from '../hooks/useAsyncAction'
import type { PagoNuevo } from '../services/ventaService'
import { formatearMoneda } from '../utils/format'

interface PaymentModalProps {
  titulo: string // "Registrar abono"
  descripcion: string // "#K2F9A · Ana María Pérez"
  saldo: number
  moneda: string
  metodosPago: string[]
  registrar: (pago: PagoNuevo) => Promise<unknown> // Ventas hoy; compras y contactos después
  onClose: () => void
  onRegistrado: () => void
}

// Abono a un saldo pendiente: cuánto pagó y con qué método.
function PaymentModal({ titulo, descripcion, saldo, moneda, metodosPago, registrar, onClose, onRegistrado }: PaymentModalProps) {
  const [monto, setMonto] = useState<number | null>(null)
  const [metodo, setMetodo] = useState<string | null>(metodosPago[0] ?? null)
  // Pagar todo va sin monto: el backend cubre el saldo exacto, centavos incluidos
  const guardar = useAsyncAction(() =>
    registrar(monto === saldo ? { metodo: metodo ?? '' } : { monto: monto ?? 0, metodo: metodo ?? '' }),
  )
  const moneyOf = (valor: number) => formatearMoneda(valor, moneda)

  const valor = monto ?? 0
  const error =
    valor > saldo
      ? `El abono no puede ser mayor que lo que debe (${moneyOf(saldo)}).`
      : !metodo
        ? 'Elige el método de pago.'
        : null
  const listo = valor > 0 && !error

  async function confirmar() {
    if (!listo) return
    const resultado = await guardar.ejecutar()
    if (resultado.ok) onRegistrado()
  }

  const cerrar = () => {
    if (!guardar.cargando) onClose()
  }

  return (
    <Modal
      title={titulo}
      description={descripcion}
      size="sm"
      onClose={cerrar}
      footer={
        <>
          <Button variant="secondary" onClick={cerrar} disabled={guardar.cargando}>
            Cancelar
          </Button>
          <Button onClick={confirmar} disabled={!listo || guardar.cargando}>
            {guardar.cargando ? 'Registrando…' : titulo}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <MoneyField id="abono-monto" label="¿Cuánto pagó?" moneda={moneda} autoFocus value={monto} onChange={setMonto} />
          <button
            type="button"
            onClick={() => setMonto(saldo)}
            className="cursor-pointer self-start text-xs font-semibold text-primary hover:underline"
          >
            Debe {moneyOf(saldo)} · pagar todo
          </button>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold">Método de pago</span>
          <ChipGroup label="Método de pago" options={metodosPago} value={metodo} onChange={setMetodo} />
        </div>
        <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-3 text-sm">
          <span className="text-muted">Queda debiendo</span>
          <strong className="tabular-nums">{moneyOf(Math.max(saldo - valor, 0))}</strong>
        </div>
        {error && valor > 0 && <Alert>{error}</Alert>}
        {guardar.error && <Alert>{guardar.error}</Alert>}
      </div>
    </Modal>
  )
}

export default PaymentModal
