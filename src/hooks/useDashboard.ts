import { listarReposicion } from '../services/compraService'
import { listarProductos } from '../services/productoService'
import { obtenerMenosVendidos, obtenerResumenVentas, obtenerSerieVentas, obtenerTopProductos } from '../services/ventaService'
import { agrupacionDe, rangoAnterior, rangoDe, ZONA_HORARIA, type Periodo } from '../utils/periodos'
import { useApiQuery } from './useApiQuery'

// Cuántos productos muestran los rankings de Inicio
export const TOP_PRODUCTOS = 3

// Solo interesa el resumen de stock, no los productos
const consultarStock = () => listarProductos({ activo: 'true', porPagina: 1 }).then((pagina) => pagina.resumen)

// Solo interesa cuántos productos se vendieron por encargo y faltan comprar
const consultarEncargos = () => listarReposicion({ porPagina: 1 }).then((pagina) => pagina.resumen?.Encargo ?? 0)

// Todo lo que muestra Inicio para un periodo. Cada consulta va por separado,
// así una que falle no deja la pantalla entera vacía.
export function useDashboard(periodo: Periodo) {
  const rango = rangoDe(periodo)

  const actual = useApiQuery(obtenerResumenVentas, rango)
  const anterior = useApiQuery(obtenerResumenVentas, rangoAnterior(periodo))
  const serie = useApiQuery(obtenerSerieVentas, { ...rango, agrupacion: agrupacionDe(periodo), zonaHoraria: ZONA_HORARIA })
  const masVendidos = useApiQuery(obtenerTopProductos, { ...rango, orden: 'unidades', limite: TOP_PRODUCTOS })
  const masGanancia = useApiQuery(obtenerTopProductos, { ...rango, orden: 'ganancia', limite: TOP_PRODUCTOS })
  const menosVendidos = useApiQuery(obtenerMenosVendidos, { ...rango, limite: TOP_PRODUCTOS })
  const stock = useApiQuery(consultarStock, {})
  const encargos = useApiQuery(consultarEncargos, {})

  return {
    resumen: actual.respuesta,
    resumenAnterior: anterior.respuesta,
    serie: serie.respuesta ?? [],
    cargandoSerie: serie.cargando,
    errorSerie: serie.error,
    masVendidos: masVendidos.respuesta ?? [],
    masGanancia: masGanancia.respuesta ?? [],
    menosVendidos: menosVendidos.respuesta ?? [],
    stock: stock.respuesta,
    encargos: encargos.respuesta ?? 0,
  }
}
