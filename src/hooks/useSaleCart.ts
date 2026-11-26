import { useState } from 'react'
import type { Producto } from '../services/productoService'
import type { TipoPrecio } from '../services/ventaService'
import { descuentoValido, precioConTarifa, redondear } from '../utils/precios'

export interface LineaVenta {
  producto: Producto
  cantidad: number
  tipoPrecio: TipoPrecio
  descuentoPct: number | null // Solo con "Descuento"; null mientras está vacío
}

// Límite de unidades por línea, para que un dedo de más no venda 10.000
export const CANTIDAD_MAXIMA_LINEA = 9999

// Descuento que se propone al elegir la tarifa "Descuento"
const DESCUENTO_SUGERIDO = 10

// Productos de la venta que se está armando. Se puede vender más que el stock: lo que falta
// queda por encargo. Los totales son una vista previa: el backend los recalcula.
// `iniciales`: las líneas de una venta que se está editando
export function useSaleCart(iniciales: LineaVenta[] = []) {
  const [lineas, setLineas] = useState<LineaVenta[]>(iniciales)

  function cambiar(productoId: string, cambios: Partial<Omit<LineaVenta, 'producto'>>) {
    setLineas((actuales) => actuales.map((linea) => (linea.producto.id === productoId ? { ...linea, ...cambios } : linea)))
  }

  function agregar(producto: Producto) {
    setLineas((actuales) =>
      actuales.some((linea) => linea.producto.id === producto.id)
        ? actuales.map((linea) =>
            linea.producto.id === producto.id
              ? { ...linea, cantidad: Math.min(linea.cantidad + 1, CANTIDAD_MAXIMA_LINEA) }
              : linea,
          )
        : [...actuales, { producto, cantidad: 1, tipoPrecio: 'Normal', descuentoPct: null }],
    )
  }

  const precioDe = (linea: LineaVenta) => precioConTarifa(linea.producto, linea.tipoPrecio, linea.descuentoPct)
  const porEncargoDe = (linea: LineaVenta) => Math.max(linea.cantidad - Math.max(linea.producto.stockActual, 0), 0)
  const lineaValida = (linea: LineaVenta) =>
    linea.cantidad > 0 &&
    (linea.tipoPrecio !== 'Mayorista' || linea.producto.precioMayorista !== null) &&
    (linea.tipoPrecio !== 'Descuento' || descuentoValido(linea.descuentoPct))

  const cantidadDe = (productoId: string) => lineas.find((linea) => linea.producto.id === productoId)?.cantidad ?? 0
  const unidades = lineas.reduce((suma, { cantidad }) => suma + cantidad, 0)
  const total = redondear(lineas.reduce((suma, linea) => suma + redondear(precioDe(linea) * linea.cantidad), 0))
  const costo = lineas.reduce((suma, { producto, cantidad }) => suma + (producto.costoUnitario ?? 0) * cantidad, 0)

  return {
    lineas,
    cantidadDe,
    agregar,
    fijarCantidad: (productoId: string, cantidad: number) =>
      cambiar(productoId, { cantidad: Math.min(Math.max(cantidad, 1), CANTIDAD_MAXIMA_LINEA) }),
    fijarTarifa: (productoId: string, tipoPrecio: TipoPrecio) =>
      cambiar(productoId, { tipoPrecio, descuentoPct: tipoPrecio === 'Descuento' ? DESCUENTO_SUGERIDO : null }),
    fijarDescuento: (productoId: string, descuentoPct: number | null) => cambiar(productoId, { descuentoPct }),
    quitar: (productoId: string) => setLineas((actuales) => actuales.filter((linea) => linea.producto.id !== productoId)),
    precioDe,
    porEncargoDe,
    lineaValida,
    validas: lineas.length > 0 && lineas.every(lineaValida),
    encargos: lineas.filter((linea) => porEncargoDe(linea) > 0).length,
    unidades,
    total,
    costo,
    ganancia: total - costo,
  }
}
