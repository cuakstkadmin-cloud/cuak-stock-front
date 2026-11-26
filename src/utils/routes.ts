// Única fuente de las rutas del front. Para cambiar una URL, se cambia acá.
export const RUTAS = {
  login: '/login',
  recuperar: '/recuperar',
  restablecer: '/restablecer', // El enlace del correo de recuperación: /restablecer?token=...
  perfil: '/perfil',
  admin: '/admin',
  empresas: '/admin/empresas',
  inicio: '/inicio',
  inventario: '/inventario',
  detalleProducto: '/inventario/:id',
  productos: '/productos',
  contactos: '/clientes-proveedores',
  ventas: '/ventas',
  compras: '/compras',
  asesores: '/asesores',
  usuarios: '/usuarios',
  configuracion: '/configuracion',
} as const

// Login con un aviso, p. ej. cuando el negocio fue suspendido
export const PARAMETRO_MOTIVO_LOGIN = 'motivo'
export const MOTIVO_SUSPENDIDO = 'suspendido'

// Rutas con parámetros, armadas a partir de las de arriba
export const rutaProducto = (id: string) => RUTAS.detalleProducto.replace(':id', id)
