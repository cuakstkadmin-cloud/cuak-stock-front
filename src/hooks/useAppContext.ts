import { useOutletContext } from 'react-router-dom'
import type { Usuario } from '../services/authService'
import type { ConfiguracionNegocio } from '../services/negocioService'

// Lo que AppLayout comparte con las páginas privadas.
export interface AppContext {
  usuario: Usuario
  negocio: ConfiguracionNegocio | null // null para los admins de plataforma, o si aún no llegó
  actualizarUsuario: (usuario: Usuario, token?: string) => void
  actualizarNegocio: (negocio: ConfiguracionNegocio) => void
}

export function useAppContext() {
  return useOutletContext<AppContext>()
}
