import type { Usuario } from '../services/authService'
import type { ConfiguracionNegocio } from '../services/negocioService'

const TOKEN_KEY = 'token'
const USUARIO_KEY = 'usuario'
const NEGOCIO_KEY = 'negocio'

function leer<T>(clave: string): T | null {
  const valor = localStorage.getItem(clave)
  if (!valor) return null
  try {
    return JSON.parse(valor) as T
  } catch {
    return null
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function getUsuario() {
  return leer<Usuario>(USUARIO_KEY)
}

// Copia local de la configuración del negocio: la pantalla la muestra mientras /auth/yo responde
export function getNegocio() {
  return leer<ConfiguracionNegocio>(NEGOCIO_KEY)
}

export function saveSession(token: string, usuario: Usuario, negocio: ConfiguracionNegocio | null) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USUARIO_KEY, JSON.stringify(usuario))
  saveNegocio(negocio)
}

// Tras editar el perfil: guarda el usuario nuevo y, si el backend emitió otro token, también.
export function updateSession(usuario: Usuario, token?: string) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USUARIO_KEY, JSON.stringify(usuario))
}

export function saveNegocio(negocio: ConfiguracionNegocio | null) {
  if (negocio) localStorage.setItem(NEGOCIO_KEY, JSON.stringify(negocio))
  else localStorage.removeItem(NEGOCIO_KEY)
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USUARIO_KEY)
  localStorage.removeItem(NEGOCIO_KEY)
}
