import { UNIDADES, type Unidad } from '../services/productoService'

// Singular y plural de cada unidad de medida, para mostrar cantidades ("3 cajas")
const NOMBRES: Record<Unidad, { singular: string; plural: string }> = {
  unidad: { singular: 'unidad', plural: 'unidades' },
  caja: { singular: 'caja', plural: 'cajas' },
  paquete: { singular: 'paquete', plural: 'paquetes' },
  metro: { singular: 'metro', plural: 'metros' },
  litro: { singular: 'litro', plural: 'litros' },
}

export const UNIDAD_POR_DEFECTO: Unidad = 'unidad'

const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

export const OPCIONES_UNIDAD = UNIDADES.map((unidad) => ({ value: unidad, label: capitalizar(NOMBRES[unidad].singular) }))

// "unidad" / "unidades" según la cantidad; si llega una unidad desconocida, se muestra tal cual
export function nombreUnidad(unidad: Unidad, cantidad: number) {
  const nombre = NOMBRES[unidad]
  if (!nombre) return unidad
  return Math.abs(cantidad) === 1 ? nombre.singular : nombre.plural
}
