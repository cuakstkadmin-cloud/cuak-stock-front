import { Plus, X } from 'lucide-react'
import MoneyField from '../components/MoneyField'
import SelectField from '../components/SelectField'
import Tabs from '../components/Tabs'
import { sumaPagos, pagaTodoConUno, type LineaPagoForm, type PagoForm } from '../utils/formularioVenta'
import { ESTADOS_PAGO } from '../utils/estadosPago'
import { formatearMoneda } from '../utils/format'

interface PaymentSectionProps {
  pago: PagoForm
  onChange: (pago: PagoForm) => void
  metodosPago: string[]
  total: number
  moneda: string
  textoPendiente?: string // Qué significa no pagar nada
}

// Paso "Pago" de una venta o una compra: todo, nada o una parte, con uno o varios métodos
function PaymentSection({
  pago,
  onChange,
  metodosPago,
  total,
  moneda,
  textoPendiente = 'El cliente queda debiendo el total de la venta.',
}: PaymentSectionProps) {
  const moneyOf = (valor: number) => formatearMoneda(valor, moneda)
  const suma = sumaPagos(pago.lineas)
  const conMontos = !pagaTodoConUno(pago)

  function cambiarLinea(indice: number, cambios: Partial<LineaPagoForm>) {
    onChange({ ...pago, lineas: pago.lineas.map((linea, i) => (i === indice ? { ...linea, ...cambios } : linea)) })
  }

  function agregarLinea() {
    const usados = new Set(pago.lineas.map((linea) => linea.metodo))
    const siguiente = metodosPago.find((metodo) => !usados.has(metodo)) ?? metodosPago[0] ?? ''
    onChange({ ...pago, lineas: [...pago.lineas, { metodo: siguiente, monto: null }] })
  }

  // Nota bajo los métodos: cuánto queda debiendo, o si la suma cuadra con el total
  const nota =
    pago.modo === 'Abono'
      ? { label: 'Queda debiendo', valor: moneyOf(Math.max(total - suma, 0)), clase: 'text-amber-700' }
      : pago.modo === 'Pagada' && conMontos
        ? suma === total
          ? { label: 'Completo', valor: moneyOf(total), clase: 'text-primary' }
          : { label: suma < total ? 'Falta' : 'Sobra', valor: moneyOf(Math.abs(total - suma)), clase: 'text-red-700' }
        : null

  return (
    <div className="flex flex-col gap-3">
      <Tabs
        value={pago.modo}
        onChange={(modo) => onChange({ ...pago, modo })}
        items={ESTADOS_PAGO.map(({ estado, label }) => ({ value: estado, label }))}
      />

      {pago.modo !== 'Pendiente' && (
        <ul className="flex flex-col gap-2">
          {pago.lineas.map((linea, indice) => (
            <li key={indice} className="flex items-end gap-2">
              <div className="flex-1">
                <SelectField
                  id={`pago-metodo-${indice}`}
                  label="Método de pago"
                  hideLabel
                  options={metodosPago.map((metodo) => ({ value: metodo, label: metodo }))}
                  value={linea.metodo}
                  onChange={(e) => cambiarLinea(indice, { metodo: e.target.value })}
                />
              </div>
              {conMontos && (
                <div className="w-40">
                  <MoneyField
                    id={`pago-monto-${indice}`}
                    label={`Monto en ${linea.metodo}`}
                    hideLabel
                    moneda={moneda}
                    value={linea.monto}
                    onChange={(monto) => cambiarLinea(indice, { monto })}
                  />
                </div>
              )}
              {pago.lineas.length > 1 && (
                <button
                  type="button"
                  aria-label={`Quitar ${linea.metodo}`}
                  onClick={() => onChange({ ...pago, lineas: pago.lineas.filter((_, i) => i !== indice) })}
                  className="flex size-12 cursor-pointer items-center justify-center rounded-lg text-subtle transition hover:bg-tile hover:text-ink"
                >
                  <X className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {pago.modo !== 'Pendiente' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {pago.lineas.length < metodosPago.length ? (
            <button
              type="button"
              onClick={agregarLinea}
              className="flex cursor-pointer items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              <Plus className="size-4" />
              Agregar otro método
            </button>
          ) : (
            <span />
          )}
          {nota && (
            <span className="text-sm">
              <span className="text-subtle">{nota.label} </span>
              <strong className={`tabular-nums ${nota.clase}`}>{nota.valor}</strong>
            </span>
          )}
        </div>
      )}

      {pago.modo === 'Pendiente' && <p className="text-[13px] text-subtle">{textoPendiente}</p>}
    </div>
  )
}

export default PaymentSection
