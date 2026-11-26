import { listarCategorias } from '../services/categoriaService'
import { useApiQuery } from './useApiQuery'

// Cuántas categorías se traen de una vez. Es el máximo de una página en el backend;
// si un negocio llega a tener más, el select pasa a ser un buscador.
export const CATEGORIAS_EN_SELECT = 100

const consultar = () => listarCategorias({ porPagina: CATEGORIAS_EN_SELECT }).then((pagina) => pagina.datos)

// Categorías del negocio, ordenadas por nombre, para elegir, filtrar y administrar.
export function useCategories(recargarCon?: number) {
  const { respuesta, cargando, error, recargar } = useApiQuery(consultar, {}, recargarCon)
  return { categorias: respuesta ?? [], cargando, error, recargar }
}
