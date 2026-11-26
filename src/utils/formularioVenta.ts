// Estado y reglas del formulario de venta (cliente y pago), separados de sus componentes
import type { Contacto } from '../services/contactoService'
import type { EstadoPago, PagoNuevo } from '../services/ventaService'
import { formatearMoneda } from './format'
import { telefonoValido } from './validaciones'

// Lo mínimo de un cliente guardado: viene de la búsqueda (Contacto) o de una venta ya registrada
export type ClienteElegido = Pick<Contacto, 'id' | 'nombre' | 'telefono'> & Partial<Pick<Contacto, 'direccion' | 'ciudad'>>

// A quién se le vende
export type ClienteVentaForm =
  | { modo: 'mostrador' }
  | { modo: 'buscar' }
  | { modo: 'elegido'; cliente: ClienteElegido }
  | { modo: 'nuevo'; nombre: string; telefono: string; cedula: string }

export interface DomicilioForm {
  activo: boolean
  direccion: string
  ciudad: string
}

export const CLIENTE_MOSTRADOR: ClienteVentaForm = { modo: 'mostrador' }
export const SIN_DOMICILIO: DomicilioForm = { activo: false, direccion: '', ciudad: '' }

export const tieneCliente = (cliente: ClienteVentaForm) => cliente.modo === 'elegido' || cliente.modo === 'nuevo'

// Lo que falta para poder registrar, o null si está completo
export function errorCliente(cliente: ClienteVentaForm, domicilio: DomicilioForm) {
  if (cliente.modo === 'buscar') return 'Elige un cliente de la lista o usa "Cliente de mostrador".'
  if (cliente.modo === 'nuevo' && (!cliente.nombre.trim() || !telefonoValido(cliente.telefono)))
    return 'Escribe el nombre y un teléfono válido del cliente.'
  if (tieneCliente(cliente) && domicilio.activo && !domicilio.direccion.trim()) return 'Escribe la dirección del domicilio.'
  return null
}

export interface LineaPagoForm {
  metodo: string
  monto: number | null
}

// Cómo se cobra: todo, nada o una parte, y con qué métodos
export interface PagoForm {
  modo: EstadoPago
  lineas: LineaPagoForm[]
}

export function pagoInicial(metodosPago: string[]): PagoForm {
  return { modo: 'Pagada', lineas: [{ metodo: metodosPago[0] ?? '', monto: null }] }
}

export const sumaPagos = (lineas: LineaPagoForm[]) => lineas.reduce((suma, linea) => suma + (linea.monto ?? 0), 0)

// Con un solo método y "Pagado", ese método cubre el total sin escribir el monto
export const pagaTodoConUno = (pago: PagoForm) => pago.modo === 'Pagada' && pago.lineas.length === 1

// Lo que se manda al backend: él deduce el estado de pago a partir de estos montos
// Si se paga todo, el último método va sin monto: el backend lo usa para cubrir el resto, así
// una diferencia de centavos entre la vista previa y su cálculo no deja la venta en abono.
export function pagosAEnviar(pago: PagoForm): PagoNuevo[] {
  if (pago.modo === 'Pendiente') return []
  const conMonto = pago.lineas.filter((linea) => (linea.monto ?? 0) > 0)
  if (pago.modo === 'Abono') return conMonto.map((linea) => ({ metodo: linea.metodo, monto: linea.monto ?? 0 }))
  const ultima = pago.lineas[pago.lineas.length - 1]
  const otras = pagaTodoConUno(pago) ? [] : conMonto.filter((linea) => linea !== ultima)
  return [...otras.map((linea) => ({ metodo: linea.metodo, monto: linea.monto ?? 0 })), { metodo: ultima.metodo }]
}

// Lo que falta para poder registrar, o null si está completo
export function errorPago(pago: PagoForm, total: number, conCliente: boolean, moneda: string) {
  if (pago.modo !== 'Pagada' && !conCliente) return 'Para dejar saldo pendiente, agrega el cliente.'
  const suma = sumaPagos(pago.lineas)
  if (pago.modo === 'Abono' && (suma <= 0 || suma >= total)) return 'El abono debe ser mayor que 0 y menor que el total.'
  if (pago.modo === 'Pagada' && !pagaTodoConUno(pago) && suma !== total)
    return `La suma de los métodos debe ser igual al total (${formatearMoneda(total, moneda)}).`
  return null
}

// Al editar no se tocan los pagos: el total nuevo no puede quedar por debajo de lo ya pagado,
// y si queda saldo hace falta un cliente
export function errorEdicion(total: number, pagado: number, conCliente: boolean, moneda: string) {
  if (total < pagado) return `El nuevo total no puede ser menor que lo ya pagado (${formatearMoneda(pagado, moneda)}).`
  if (total > pagado && !conCliente) return 'Queda saldo pendiente: agrega el cliente.'
  return null
}
