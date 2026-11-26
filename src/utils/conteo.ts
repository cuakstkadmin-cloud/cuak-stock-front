import type { ResultadoConteo } from '../services/inventarioService'
import { formatearCantidad } from './format'

// Aviso tras guardar un conteo: "Stock de Labial rosa en 22 (−2)" o "El conteo coincide"
export function avisoConteo(nombre: string, resultado: ResultadoConteo) {
  return resultado.diferencia === 0
    ? `El conteo de ${nombre} coincide con el sistema.`
    : `Stock de ${nombre} en ${resultado.stockReal} (${formatearCantidad(resultado.diferencia)}).`
}
