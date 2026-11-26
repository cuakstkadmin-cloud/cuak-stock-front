import { listarContactos } from '../services/contactoService'
import { useApiQuery } from './useApiQuery'

// Cuántos clientes muestra el buscador de la venta
export const CLIENTES_EN_BUSQUEDA = 5

const consultar = ({ buscar }: { buscar: string }) =>
  buscar
    ? listarContactos({ tipo: 'Cliente', buscar, porPagina: CLIENTES_EN_BUSQUEDA }).then((pagina) => pagina.datos)
    : Promise.resolve([])

// Clientes guardados que coinciden con lo escrito (nombre, documento o teléfono)
export function useClientSearch(buscar: string) {
  const { respuesta, cargando } = useApiQuery(consultar, { buscar })
  return { clientes: respuesta ?? [], cargando }
}
