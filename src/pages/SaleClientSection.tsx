import { useState } from 'react'
import { X } from 'lucide-react'
import SearchInput from '../components/SearchInput'
import Switch from '../components/Switch'
import TextField from '../components/TextField'
import { useClientSearch } from '../hooks/useClientSearch'
import { useDebounce } from '../hooks/useDebounce'
import {
  CLIENTE_MOSTRADOR,
  SIN_DOMICILIO,
  tieneCliente,
  type ClienteVentaForm,
  type DomicilioForm,
} from '../utils/formularioVenta'

interface SaleClientSectionProps {
  cliente: ClienteVentaForm
  onCliente: (cliente: ClienteVentaForm) => void
  domicilio: DomicilioForm
  onDomicilio: (domicilio: DomicilioForm) => void
  conDomicilios: boolean // La función Domicilios del negocio
}

const enlaceClass = 'cursor-pointer text-sm font-semibold text-primary hover:underline'
const NUEVO_VACIO = { nombre: '', telefono: '', cedula: '' }

// Paso "Cliente" de la venta: mostrador, uno guardado o uno nuevo, y si es domicilio.
function SaleClientSection({ cliente, onCliente, domicilio, onDomicilio, conDomicilios }: SaleClientSectionProps) {
  const [busqueda, setBusqueda] = useState('')
  const buscar = useDebounce(busqueda.trim())
  const { clientes, cargando } = useClientSearch(cliente.modo === 'buscar' ? buscar : '')

  function elegir(nuevo: ClienteVentaForm) {
    onCliente(nuevo)
    if (!tieneCliente(nuevo)) onDomicilio(SIN_DOMICILIO) // Sin cliente no hay a quién llevarle el pedido
    // Un cliente guardado trae su dirección: queda lista por si es domicilio
    if (nuevo.modo === 'elegido') {
      onDomicilio({ ...domicilio, direccion: nuevo.cliente.direccion ?? '', ciudad: nuevo.cliente.ciudad ?? '' })
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {cliente.modo === 'mostrador' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
          <span className="text-sm font-semibold">Cliente de mostrador</span>
          <div className="flex gap-4">
            <button type="button" className={enlaceClass} onClick={() => elegir({ modo: 'buscar' })}>
              Buscar uno guardado
            </button>
            <button type="button" className={enlaceClass} onClick={() => elegir({ modo: 'nuevo', ...NUEVO_VACIO })}>
              Nuevo cliente
            </button>
          </div>
        </div>
      )}

      {cliente.modo === 'buscar' && (
        <div className="flex flex-col gap-2">
          <SearchInput
            placeholder="Buscar por nombre o teléfono..."
            aria-label="Buscar cliente"
            autoFocus
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          {buscar && (
            <ul className={`flex flex-col divide-y divide-line rounded-xl border border-line ${cargando ? 'opacity-60' : ''}`}>
              {clientes.length === 0 ? (
                <li className="px-4 py-3 text-sm text-muted">{cargando ? 'Buscando…' : 'No hay clientes con ese nombre.'}</li>
              ) : (
                clientes.map((opcion) => (
                  <li key={opcion.id}>
                    <button
                      type="button"
                      onClick={() => elegir({ modo: 'elegido', cliente: opcion })}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition hover:bg-surface"
                    >
                      <span className="font-semibold">{opcion.nombre}</span>
                      <span className="text-xs text-subtle">{opcion.telefono}</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
          <div className="flex gap-4">
            <button
              type="button"
              className={enlaceClass}
              onClick={() => elegir({ modo: 'nuevo', ...NUEVO_VACIO, nombre: busqueda.trim() })}
            >
              Nuevo cliente
            </button>
            <button type="button" className={enlaceClass} onClick={() => elegir(CLIENTE_MOSTRADOR)}>
              Usar mostrador
            </button>
          </div>
        </div>
      )}

      {cliente.modo === 'elegido' && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/5 px-4 py-3">
          <div className="flex flex-col">
            <span className="text-sm font-semibold">{cliente.cliente.nombre}</span>
            {cliente.cliente.telefono && <span className="text-xs text-subtle">{cliente.cliente.telefono}</span>}
          </div>
          <button type="button" className={enlaceClass} onClick={() => elegir({ modo: 'buscar' })}>
            Cambiar
          </button>
        </div>
      )}

      {cliente.modo === 'nuevo' && (
        <div className="flex flex-col gap-3 rounded-xl border border-line p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Nuevo cliente</span>
            <button
              type="button"
              aria-label="Usar cliente de mostrador"
              onClick={() => elegir(CLIENTE_MOSTRADOR)}
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-subtle transition hover:bg-tile hover:text-ink"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              id="cliente-nombre"
              label="Nombre *"
              value={cliente.nombre}
              onChange={(e) => onCliente({ ...cliente, nombre: e.target.value })}
            />
            <TextField
              id="cliente-telefono"
              label="Teléfono *"
              type="tel"
              value={cliente.telefono}
              onChange={(e) => onCliente({ ...cliente, telefono: e.target.value })}
            />
            <TextField
              id="cliente-cedula"
              label="Cédula (opcional)"
              value={cliente.cedula}
              onChange={(e) => onCliente({ ...cliente, cedula: e.target.value })}
            />
          </div>
        </div>
      )}

      {conDomicilios && tieneCliente(cliente) && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Switch
              checked={domicilio.activo}
              label="Es domicilio"
              onChange={(activo) => onDomicilio({ ...domicilio, activo })}
            />
            <span className="text-sm font-semibold">Es domicilio</span>
          </div>
          {domicilio.activo && (
            <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
              <TextField
                id="domicilio-direccion"
                label="Dirección *"
                value={domicilio.direccion}
                onChange={(e) => onDomicilio({ ...domicilio, direccion: e.target.value })}
              />
              <TextField
                id="domicilio-ciudad"
                label="Ciudad"
                value={domicilio.ciudad}
                onChange={(e) => onDomicilio({ ...domicilio, ciudad: e.target.value })}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default SaleClientSection
