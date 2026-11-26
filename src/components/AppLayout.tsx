import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { Building2, Contact, House, Package, ReceiptText, Settings, ShoppingCart, Tag, UserRound, Users } from 'lucide-react'
import type { AppContext } from '../hooks/useAppContext'
import { obtenerSesion, type Usuario } from '../services/authService'
import type { ConfiguracionNegocio } from '../services/negocioService'
import { esAdminNegocio, esAdminPlataforma } from '../utils/roles'
import { RUTAS } from '../utils/routes'
import { getNegocio, getUsuario, saveNegocio, updateSession } from '../utils/session'
import AppLogo from './AppLogo'
import BusinessBrand from './BusinessBrand'
import Sidebar, { type NavSection } from './Sidebar'

const SECCIONES_PLATAFORMA: NavSection[] = [{ items: [{ to: RUTAS.empresas, label: 'Empresas', icon: Building2 }] }]

const ITEMS_NEGOCIO: NavSection['items'] = [
  { to: RUTAS.inicio, label: 'Inicio', icon: House },
  { to: RUTAS.inventario, label: 'Inventario', icon: Package },
  { to: RUTAS.ventas, label: 'Ventas', icon: ReceiptText },
  { to: RUTAS.compras, label: 'Comprar', icon: ShoppingCart },
]

// Solo si el negocio tiene prendida la función Asesores
const ITEM_ASESORES = { to: RUTAS.asesores, label: 'Asesores', icon: UserRound }

const SECCION_REGISTROS: NavSection = {
  title: 'Registros',
  items: [
    { to: RUTAS.productos, label: 'Productos', icon: Tag },
    { to: RUTAS.contactos, label: 'Clientes y proveedores', icon: Contact },
  ],
}

// El Asesor registra sus pedidos y sus clientes
const SECCIONES_ASESOR: NavSection[] = [
  {
    items: [
      { to: RUTAS.ventas, label: 'Ventas', icon: ReceiptText },
      { to: RUTAS.contactos, label: 'Clientes', icon: Contact },
    ],
  },
]

const SECCION_ADMINISTRACION: NavSection = {
  title: 'Administración',
  items: [
    { to: RUTAS.usuarios, label: 'Usuarios', icon: Users },
    { to: RUTAS.configuracion, label: 'Configuración', icon: Settings },
  ],
}

function seccionesDe(usuario: Usuario, negocio: ConfiguracionNegocio | null): NavSection[] {
  if (esAdminPlataforma(usuario.rol)) return SECCIONES_PLATAFORMA
  if (!esAdminNegocio(usuario.rol)) return SECCIONES_ASESOR
  const negocioItems = negocio?.funciones.asesores ? [...ITEMS_NEGOCIO, ITEM_ASESORES] : ITEMS_NEGOCIO
  return [{ items: negocioItems }, SECCION_REGISTROS, SECCION_ADMINISTRACION]
}

function AppLayout() {
  const [usuario, setUsuario] = useState(getUsuario)
  const [negocio, setNegocio] = useState(getNegocio)

  // Al entrar se refrescan usuario y negocio desde la base (el rol o el nombre pueden haber
  // cambiado desde el login). Si el token venció, request() cierra la sesión.
  useEffect(() => {
    let vigente = true
    obtenerSesion()
      .then((sesion) => {
        if (!vigente || !sesion.usuario) return
        updateSession(sesion.usuario)
        saveNegocio(sesion.negocio)
        setUsuario(sesion.usuario)
        setNegocio(sesion.negocio)
      })
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [])

  if (!usuario) return <Navigate to={RUTAS.login} replace />

  const contexto: AppContext = {
    usuario,
    negocio,
    actualizarUsuario: (nuevo, token) => {
      updateSession(nuevo, token)
      setUsuario(nuevo)
    },
    actualizarNegocio: (nuevo) => {
      saveNegocio(nuevo)
      setNegocio(nuevo)
    },
  }

  const plataforma = esAdminPlataforma(usuario.rol)

  return (
    <div className="flex min-h-screen">
      <Sidebar
        header={
          plataforma || !negocio ? (
            <AppLogo subtitle={plataforma ? 'Administración general' : undefined} />
          ) : (
            <BusinessBrand negocio={negocio} />
          )
        }
        sections={seccionesDe(usuario, negocio)}
        usuario={usuario}
      />
      <main className="min-w-0 flex-1 bg-surface">
        <Outlet context={contexto} />
      </main>
    </div>
  )
}

export default AppLayout
