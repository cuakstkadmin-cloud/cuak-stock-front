import type { Rol } from '../services/authService'
import type { RolNegocio } from '../services/usuarioService'
import { RUTAS } from './routes'

export const ROLES_PLATAFORMA: readonly Rol[] = ['AdminGeneral', 'AdminGeneralSustituto']
export const ROLES_NEGOCIO: readonly Rol[] = ['AdminEmpresa', 'Asesor', 'Usuario']
export const ROLES_ADMIN_NEGOCIO: readonly Rol[] = ['AdminEmpresa']
export const ROLES_ASESOR: readonly Rol[] = ['Asesor', 'Usuario'] // 'Usuario': nombre viejo

const NOMBRES_ROL: Record<Rol, string> = {
  AdminGeneral: 'Administrador general',
  AdminGeneralSustituto: 'Administrador sustituto',
  AdminEmpresa: 'Administrador',
  Asesor: 'Asesor',
  Usuario: 'Asesor', // Nombre viejo del mismo rol
}

// Roles que se asignan dentro de un negocio, con sus textos para la pantalla de Usuarios.
// `descripcion` va en el formulario; `alcance`, en la leyenda debajo de la tabla.
export const ROLES_ASIGNABLES: { rol: RolNegocio; label: string; descripcion: string; alcance: string }[] = [
  {
    rol: 'Asesor',
    label: 'Asesor',
    descripcion: 'Solo registra sus pedidos.',
    alcance: 'Solo registra sus pedidos. No ve costos ni ganancias.',
  },
  {
    rol: 'AdminEmpresa',
    label: 'Administrador',
    descripcion: 'Ve y usa todo.',
    alcance: 'Ve y usa todo: ventas, ganancias, inventario, compras, usuarios y configuración.',
  },
]

export const ROL_NEGOCIO_POR_DEFECTO: RolNegocio = 'Asesor'

// Un rol viejo ('Usuario') cae en el primero de la lista, que es Asesor
export function infoRolNegocio(rol: Rol) {
  return ROLES_ASIGNABLES.find((r) => r.rol === rol) ?? ROLES_ASIGNABLES[0]
}

export function esAdminPlataforma(rol: Rol) {
  return ROLES_PLATAFORMA.includes(rol)
}

export function esAdminNegocio(rol: Rol) {
  return ROLES_ADMIN_NEGOCIO.includes(rol)
}

// El Asesor solo registra y ve sus ventas: el backend le oculta costos y ganancias
export function esAsesor(rol: Rol) {
  return ROLES_ASESOR.includes(rol)
}

export const puedeVerCostos = esAdminNegocio

export function rutaInicio(rol: Rol) {
  if (esAdminPlataforma(rol)) return RUTAS.empresas
  return esAsesor(rol) ? RUTAS.ventas : RUTAS.inicio
}

export function nombreRol(rol: Rol) {
  return NOMBRES_ROL[rol]
}
