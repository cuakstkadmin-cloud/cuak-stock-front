import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import AdvisorsPage from './pages/AdvisorsPage'
import ProtectedRoute from './components/ProtectedRoute'
import CompaniesPage from './pages/CompaniesPage'
import ContactsPage from './pages/ContactsPage'
import HomePage from './pages/HomePage'
import InventoryPage from './pages/InventoryPage'
import LoginPage from './pages/LoginPage'
import ProductDetailPage from './pages/ProductDetailPage'
import ProductsPage from './pages/ProductsPage'
import ProfilePage from './pages/ProfilePage'
import PurchasesPage from './pages/PurchasesPage'
import SalesPage from './pages/SalesPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import SetPasswordPage from './pages/SetPasswordPage'
import SettingsPage from './pages/SettingsPage'
import UsersPage from './pages/UsersPage'
import { asignarPassword, restablecerPassword, RUTAS_INVITACION } from './services/authService'
import { ROLES_ADMIN_NEGOCIO, ROLES_NEGOCIO, ROLES_PLATAFORMA } from './utils/roles'
import { RUTAS } from './utils/routes'

const TEXTOS_INVITACION = {
  titulo: 'Crea tu contraseña',
  descripcion: 'Es el último paso para empezar a usar tu cuenta.',
  boton: 'Crear contraseña',
  enlaceInservible: 'Pídele a tu administrador que te reenvíe la invitación.',
}

const TEXTOS_RESTABLECER = {
  titulo: 'Crea tu nueva contraseña',
  descripcion: 'Cambiarla no afecta tus productos, ventas ni inventario.',
  boton: 'Guardar contraseña',
  enlaceInservible: 'El enlace dura 2 horas y sirve una sola vez. Pide uno nuevo desde "¿Olvidaste tu contraseña?".',
}

function App() {
  return (
    <Routes>
      <Route path={RUTAS.login} element={<LoginPage />} />
      {RUTAS_INVITACION.map((ruta) => (
        <Route
          key={ruta}
          path={ruta}
          element={
            <SetPasswordPage enviar={(token, password) => asignarPassword(ruta, token, password)} textos={TEXTOS_INVITACION} />
          }
        />
      ))}
      <Route path={RUTAS.recuperar} element={<ForgotPasswordPage />} />
      <Route path={RUTAS.restablecer} element={<SetPasswordPage enviar={restablecerPassword} textos={TEXTOS_RESTABLECER} />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          {/* Todos los roles */}
          <Route path={RUTAS.perfil} element={<ProfilePage />} />

          <Route element={<ProtectedRoute roles={ROLES_PLATAFORMA} />}>
            <Route path={RUTAS.admin} element={<Navigate to={RUTAS.empresas} replace />} />
            <Route path={RUTAS.empresas} element={<CompaniesPage />} />
          </Route>

          {/* Administradores y asesores del negocio */}
          <Route element={<ProtectedRoute roles={ROLES_NEGOCIO} />}>
            <Route path={RUTAS.ventas} element={<SalesPage />} />
            <Route path={RUTAS.contactos} element={<ContactsPage />} />

            {/* Solo el administrador: el Asesor no ve costos, inventario ni compras */}
            <Route element={<ProtectedRoute roles={ROLES_ADMIN_NEGOCIO} />}>
              <Route path={RUTAS.inicio} element={<HomePage />} />
              <Route path={RUTAS.inventario} element={<InventoryPage />} />
              <Route path={RUTAS.detalleProducto} element={<ProductDetailPage />} />
              <Route path={RUTAS.compras} element={<PurchasesPage />} />
              <Route path={RUTAS.asesores} element={<AdvisorsPage />} />
              <Route path={RUTAS.productos} element={<ProductsPage />} />
              <Route path={RUTAS.usuarios} element={<UsersPage />} />
              <Route path={RUTAS.configuracion} element={<SettingsPage />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={RUTAS.login} replace />} />
    </Routes>
  )
}

export default App
