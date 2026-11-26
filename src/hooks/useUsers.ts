import { listarUsuarios, type FiltrosUsuario } from '../services/usuarioService'
import { useApiQuery } from './useApiQuery'

export function useUsers(filtros: FiltrosUsuario, recargarCon?: number) {
  const { respuesta, ...estado } = useApiQuery(listarUsuarios, filtros, recargarCon)

  return {
    usuarios: respuesta?.datos ?? [],
    paginacion: respuesta?.paginacion,
    ...estado,
  }
}
