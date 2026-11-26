import { useState } from 'react'
import { MessageCircle, Pencil } from 'lucide-react'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Modal from '../components/Modal'
import { useApiQuery } from '../hooks/useApiQuery'
import {
  listarHistorialContacto,
  listarProductosProveedor,
  type ContactoConNumeros,
  registrarAbonoContacto,
  type HistorialContacto,
  type ResultadoAbonoContacto,
} from '../services/contactoService'
import { enlaceWhatsApp } from '../utils/contactos'
import { textoDocumento } from '../utils/documentos'
import { infoPagoVenta } from '../utils/estadosPago'
import { useAppContext } from '../hooks/useAppContext'
import PaymentModal from './PaymentModal'
import { codigoCorto, formatearFecha, formatearMoneda, iniciales } from '../utils/format'

interface ContactDetailModalProps {
  contacto: ContactoConNumeros
  moneda: string
  administra: boolean // Lo que surte un proveedor muestra costos: solo el administrador
  onClose: () => void
  onEditar: () => void
  onNuevaVenta?: () => void // Solo para clientes
  onAbonado: (resultado: ResultadoAbonoContacto) => void
}

// Cuántos movimientos recientes muestra la ficha
const HISTORIAL_EN_FICHA = 5

const consultarHistorial = ({ id }: { id: string }) => listarHistorialContacto(id, { porPagina: HISTORIAL_EN_FICHA })
const consultarSurtido = ({ id, activo }: { id: string; activo: boolean }) =>
  activo ? listarProductosProveedor(id).then((pagina) => pagina.datos) : Promise.resolve([])

const seccionClass = 'text-xs font-bold tracking-wider text-subtle uppercase'

// Filas del historial: ventas al cliente o compras al proveedor, con la misma forma en pantalla
function filasHistorial(historial: HistorialContacto) {
  if (historial.tipo === 'Cliente') {
    return historial.datos.map((venta) => ({
      id: venta.id,
      titulo: `${codigoCorto(venta.id)} · ${formatearFecha(venta.fecha)}`,
      detalle: venta.detalle.map((linea) => `${linea.producto?.nombre ?? '—'} ×${linea.cantidad}`).join(', '),
      total: venta.totalVenta,
      pago: infoPagoVenta(venta),
      saldo: venta.anulada ? 0 : venta.saldo,
    }))
  }
  return historial.datos.map((compra) => ({
    id: compra.id,
    titulo: formatearFecha(compra.fecha),
    detalle: compra.detalle.map((linea) => `${linea.producto?.nombre ?? '—'} ×${linea.cantidad}`).join(', '),
    total: compra.costoTotal,
    pago: infoPagoVenta({ estadoPago: compra.estadoPago, anulada: false }),
    saldo: compra.saldo,
  }))
}

// Ficha de un cliente o proveedor: sus números, sus datos y lo último que se le vendió o compró.
function ContactDetailModal({
  contacto,
  moneda,
  administra,
  onClose,
  onEditar,
  onNuevaVenta,
  onAbonado,
}: ContactDetailModalProps) {
  const moneyOf = (valor: number) => formatearMoneda(valor, moneda)
  const esProveedor = contacto.tipo === 'Proveedor'
  const historial = useApiQuery(consultarHistorial, { id: contacto.id })
  const surtido = useApiQuery(consultarSurtido, { id: contacto.id, activo: esProveedor && administra })

  const saldo = esProveedor ? (contacto.leDebemos ?? 0) : (contacto.debe ?? 0)
  const whatsapp = enlaceWhatsApp(contacto.telefono)
  const datos = [
    { k: esProveedor ? 'NIT' : 'Documento', v: textoDocumento(contacto.tipoDocumento, contacto.numeroDocumento) },
    { k: 'Dirección', v: [contacto.direccion, contacto.ciudad].filter(Boolean).join(', ') || null },
    { k: 'Correo', v: contacto.email },
    ...(esProveedor ? [{ k: 'Persona de contacto', v: contacto.personaContacto }] : []),
  ]
  const filas = historial.respuesta ? filasHistorial(historial.respuesta) : []
  const [abonando, setAbonando] = useState(false)
  const metodosPago = useAppContext().negocio?.metodosPago ?? []

  if (abonando) {
    return (
      <PaymentModal
        titulo={esProveedor ? 'Registrar pago' : 'Registrar abono'}
        descripcion={`${contacto.nombre} · ${esProveedor ? 'le debemos' : 'debe'} ${moneyOf(saldo)}`}
        saldo={saldo}
        moneda={moneda}
        metodosPago={metodosPago}
        registrar={async (pago) => onAbonado(await registrarAbonoContacto(contacto.id, pago))}
        onClose={() => setAbonando(false)}
        onRegistrado={() => setAbonando(false)}
      />
    )
  }

  return (
    <Modal
      title={contacto.nombre}
      description={[contacto.telefono, contacto.personaContacto].filter(Boolean).join(' · ') || undefined}
      onClose={onClose}
      footerAside={
        whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noreferrer"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold transition hover:bg-surface"
          >
            <MessageCircle className="size-4" />
            WhatsApp
          </a>
        )
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
          {administra && saldo > 0 && (
            <Button variant="secondary" onClick={() => setAbonando(true)}>
              {esProveedor ? 'Registrar pago' : 'Registrar abono'}
            </Button>
          )}
          {onNuevaVenta && !esProveedor && (
            <Button variant="secondary" onClick={onNuevaVenta}>
              Nueva venta
            </Button>
          )}
          <Button onClick={onEditar}>
            <Pencil className="size-4" />
            Editar
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-tile font-bold">
            {iniciales(contacto.nombre)}
          </span>
          <dl className="grid flex-1 grid-cols-2 gap-3">
            <div className="flex flex-col rounded-xl bg-surface px-4 py-3">
              <dt className="text-[13px] text-subtle">{esProveedor ? 'Total comprado a él' : 'Total comprado'}</dt>
              <dd className="text-lg font-bold tabular-nums">{moneyOf(contacto.totalComprado ?? 0)}</dd>
            </div>
            <div
              className={`flex flex-col rounded-xl px-4 py-3 ${saldo > 0 ? (esProveedor ? 'bg-red-50' : 'bg-amber-50') : 'bg-primary/5'}`}
            >
              <dt className="text-[13px] text-subtle">{esProveedor ? 'Le debemos' : 'Debe'}</dt>
              <dd
                className={`text-lg font-bold tabular-nums ${saldo > 0 ? (esProveedor ? 'text-red-700' : 'text-amber-700') : 'text-primary'}`}
              >
                {moneyOf(saldo)}
              </dd>
            </div>
          </dl>
        </div>

        <section className="flex flex-col gap-2">
          <h3 className={seccionClass}>Datos</h3>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {datos.map(({ k, v }) => (
              <div key={k} className="flex flex-col">
                <dt className="text-[13px] text-subtle">{k}</dt>
                <dd className="font-semibold">{v ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </section>

        {esProveedor && administra && (
          <section className="flex flex-col gap-2">
            <h3 className={seccionClass}>Qué nos surte · último costo</h3>
            {(surtido.respuesta ?? []).length === 0 ? (
              <p className="text-sm text-muted">
                {surtido.cargando ? 'Cargando…' : (surtido.error ?? 'Todavía no le hemos comprado nada.')}
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {surtido.respuesta?.map((producto) => (
                  <li key={producto.productoId} className="flex items-center justify-between py-2 text-sm">
                    <span className="font-semibold">{producto.nombre}</span>
                    <span className="text-muted tabular-nums">{moneyOf(producto.ultimoCosto ?? producto.costoUnitario)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="flex flex-col gap-2">
          <h3 className={seccionClass}>{esProveedor ? 'Compras que le hicimos' : 'Compras recientes'}</h3>
          {filas.length === 0 ? (
            <p className="text-sm text-muted">
              {historial.cargando ? 'Cargando…' : (historial.error ?? 'Todavía no hay movimientos.')}
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {filas.map((fila) => (
                <li key={fila.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 flex-col">
                    <span className="text-[13px] text-subtle">{fila.titulo}</span>
                    <span className="truncate">{fila.detalle}</span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="font-semibold tabular-nums">{moneyOf(fila.total)}</span>
                    <Badge variant={fila.pago.variant}>{fila.saldo > 0 ? `Debe ${moneyOf(fila.saldo)}` : fila.pago.label}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  )
}

export default ContactDetailModal
