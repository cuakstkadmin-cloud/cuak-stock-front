import { useState } from 'react'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import Modal from '../components/Modal'
import { useAsyncAction } from '../hooks/useAsyncAction'
import { anularVenta, registrarAbono, type Venta } from '../services/ventaService'
import { infoPagoVenta } from '../utils/estadosPago'
import {
  codigoCorto,
  formatearFechaHora,
  formatearFechaLarga,
  formatearHora,
  formatearMoneda,
  formatearPorcentaje,
  nombreAutor,
} from '../utils/format'
import { etiquetaTarifa } from '../utils/precios'
import { gananciaClass } from '../utils/styles'
import PaymentModal from './PaymentModal'

interface SaleDetailModalProps {
  venta: Venta
  moneda: string
  metodosPago: string[]
  administra: boolean // Solo el administrador registra abonos y anula
  onClose: () => void
  onAbonada: (venta: Venta) => void
  onEditar: () => void
  onAnulada: (venta: Venta) => void
}

const thClass = 'pb-2 text-[13px] font-medium text-subtle'
const seccionClass = 'text-xs font-bold tracking-wider text-subtle uppercase'

// Lo que se vendió, a quién y cómo se ha pagado. Una fila del historial agrupa todos sus productos.
function SaleDetailModal({
  venta,
  moneda,
  metodosPago,
  administra,
  onClose,
  onAbonada,
  onEditar,
  onAnulada,
}: SaleDetailModalProps) {
  const [vista, setVista] = useState<'detalle' | 'anular' | 'abono'>('detalle')
  const anular = useAsyncAction(() => anularVenta(venta.id))
  const moneyOf = (valor: number) => formatearMoneda(valor, moneda)
  const pago = infoPagoVenta(venta)
  const cliente = venta.cliente?.nombre ?? 'Cliente de mostrador'
  const devueltas = venta.detalle.reduce((suma, linea) => suma + linea.cantidad - linea.porEncargo, 0)

  async function confirmarAnulacion() {
    const resultado = await anular.ejecutar()
    if (resultado.ok) {
      setVista('detalle')
      onAnulada(resultado.valor)
    }
  }

  if (vista === 'anular') {
    return (
      <ConfirmDialog
        title={`¿Anular la venta ${codigoCorto(venta.id)}?`}
        message={`${devueltas > 0 ? `Se devolverán ${devueltas} unidades al inventario y la` : 'La'} venta dejará de contar en tus totales. Seguirá en el historial como anulada. No se puede deshacer.`}
        confirmLabel="Anular venta"
        danger
        cargando={anular.cargando}
        error={anular.error}
        onConfirm={confirmarAnulacion}
        onClose={() => setVista('detalle')}
      />
    )
  }

  if (vista === 'abono') {
    return (
      <PaymentModal
        titulo="Registrar abono"
        descripcion={`${codigoCorto(venta.id)} · ${cliente}`}
        saldo={venta.saldo}
        moneda={moneda}
        metodosPago={metodosPago}
        registrar={async (nuevo) => {
          const actualizada = await registrarAbono(venta.id, nuevo)
          onAbonada(actualizada)
        }}
        onClose={() => setVista('detalle')}
        onRegistrado={() => setVista('detalle')}
      />
    )
  }

  const puedeAbonar = administra && !venta.anulada && venta.saldo > 0

  return (
    <Modal
      title={`Venta ${codigoCorto(venta.id)}`}
      description={`${formatearFechaLarga(venta.fecha)} · ${formatearHora(venta.fecha)}`}
      onClose={onClose}
      footerAside={
        administra &&
        !venta.anulada && (
          <Button variant="dangerOutline" size="sm" onClick={() => setVista('anular')}>
            Anular venta
          </Button>
        )
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
          {administra && !venta.anulada && (
            <Button variant="secondary" onClick={onEditar}>
              Editar venta
            </Button>
          )}
          {puedeAbonar && <Button onClick={() => setVista('abono')}>Registrar abono</Button>}
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <span className="text-[28px] leading-tight font-bold tabular-nums">{moneyOf(venta.totalVenta)}</span>
          <Badge variant={pago.variant} dot>
            {pago.label}
          </Badge>
        </div>

        {venta.anulada && <Alert>Venta anulada. Sus productos regresaron al inventario y no cuenta en tus totales.</Alert>}

        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div className="flex flex-col gap-0.5">
            <dt className="text-[13px] text-subtle">Cliente</dt>
            <dd className="font-semibold">{cliente}</dd>
            {venta.cliente?.telefono && <dd className="text-xs text-subtle">{venta.cliente.telefono}</dd>}
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-[13px] text-subtle">Vendido por</dt>
            <dd className="font-semibold">{nombreAutor(venta.usuario)}</dd>
          </div>
          {venta.domicilio && (
            <div className="flex flex-col gap-0.5 sm:col-span-2">
              <dt className="text-[13px] text-subtle">Domicilio</dt>
              <dd className="font-semibold">{[venta.direccion, venta.ciudad].filter(Boolean).join(', ') || '—'}</dd>
            </div>
          )}
        </dl>

        <section className="flex flex-col gap-2">
          <h3 className={seccionClass}>Productos</h3>
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className={thClass}>Producto</th>
                <th className={`${thClass} text-right`}>Cant.</th>
                <th className={`${thClass} text-right`}>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {venta.detalle.map((linea) => (
                <tr key={linea.id} className="border-t border-line align-top">
                  <td className="py-2.5">
                    <div className="flex flex-col">
                      <span className="font-semibold">{linea.producto?.nombre ?? '—'}</span>
                      <span className="text-xs text-subtle">
                        {moneyOf(linea.precioUnitario)} c/u · {etiquetaTarifa(linea.tipoPrecio, linea.descuentoPct)}
                      </span>
                      {linea.porEncargo > 0 && (
                        <span className="text-xs font-semibold text-red-700">Por encargo · {linea.porEncargo}</span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{linea.cantidad}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">{moneyOf(linea.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Costo y ganancia no llegan para el Asesor */}
          {venta.gananciaBruta !== undefined && (
            <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-3 text-sm">
              <span className="text-muted">Ganancia bruta</span>
              <span className={`font-bold tabular-nums ${gananciaClass(venta.gananciaBruta)}`}>
                {moneyOf(venta.gananciaBruta)}
                {venta.totalVenta > 0 && (
                  <span className="ml-1.5 text-xs font-medium text-subtle">
                    ({formatearPorcentaje(venta.gananciaBruta / venta.totalVenta)})
                  </span>
                )}
              </span>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <h3 className={seccionClass}>Pagos</h3>
          {venta.pagos.length === 0 ? (
            <p className="text-sm text-muted">Aún no hay pagos.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {venta.pagos.map((pagoVenta) => (
                <li key={pagoVenta.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-muted">
                    {formatearFechaHora(pagoVenta.fecha)} · {pagoVenta.metodo}
                  </span>
                  <span className="font-semibold tabular-nums">{moneyOf(pagoVenta.monto)}</span>
                </li>
              ))}
            </ul>
          )}
          {!venta.anulada && venta.saldo > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3 text-sm">
              <span className="font-semibold text-amber-800">Saldo pendiente</span>
              <strong className="text-amber-800 tabular-nums">{moneyOf(venta.saldo)}</strong>
            </div>
          )}
        </section>
      </div>
    </Modal>
  )
}

export default SaleDetailModal
