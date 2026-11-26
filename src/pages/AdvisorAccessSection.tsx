import { useState } from 'react'
import Badge from '../components/Badge'
import Button from '../components/Button'
import type { ToastData } from '../components/Toast'
import { useUsers } from '../hooks/useUsers'
import { mensajeDeError } from '../services/api'
import { activarUsuario, desactivarUsuario, reenviarInvitacionUsuario, type UsuarioNegocio } from '../services/usuarioService'
import { infoEstadoUsuario } from '../utils/estadosUsuario'
import { iniciales } from '../utils/format'
import { esAsesor } from '../utils/roles'

interface AdvisorAccessSectionProps {
  version: number // Sube cuando se registra un asesor desde el botón de la página
  onAviso: (aviso: ToastData) => void
}

// Todas las personas del negocio caben en una página: un negocio tiene pocos usuarios
const USUARIOS_EN_LISTA = 100

const thClass = 'px-3 py-3 font-medium first:pl-5 last:pr-5'
const tdClass = 'px-3 py-3 first:pl-5 last:pr-5'

// Pestaña Asesores de Clientes y proveedores: quién puede registrar pedidos, y darle o quitarle el acceso.
function AdvisorAccessSection({ version, onAviso }: AdvisorAccessSectionProps) {
  const { usuarios, cargando, error, recargar } = useUsers({ porPagina: USUARIOS_EN_LISTA }, version)
  const asesores = usuarios.filter((usuario) => esAsesor(usuario.rol))
  const [ocupadoId, setOcupadoId] = useState<string | null>(null)

  async function ejecutar(usuario: UsuarioNegocio, accion: () => Promise<unknown>, mensaje: string) {
    setOcupadoId(usuario.id)
    try {
      await accion()
      onAviso({ mensaje })
      recargar()
    } catch (e) {
      onAviso({ mensaje: mensajeDeError(e), tipo: 'error' })
    } finally {
      setOcupadoId(null)
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-white">
      {error ? (
        <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
          <p className="text-muted">{error}</p>
          <Button variant="secondary" onClick={recargar}>
            Reintentar
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-[13px] text-subtle">
                <th className={thClass}>Asesor</th>
                <th className={thClass}>Estado</th>
                <th className={`${thClass} text-right`}>Acceso</th>
              </tr>
            </thead>
            <tbody className={`transition-opacity ${cargando ? 'opacity-60' : ''}`}>
              {asesores.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-12 text-center text-muted">
                    {cargando ? 'Cargando…' : 'Todavía no hay asesores. Regístralos con "Registrar asesor".'}
                  </td>
                </tr>
              ) : (
                asesores.map((usuario) => {
                  const estado = infoEstadoUsuario(usuario.estado)
                  const ocupado = ocupadoId === usuario.id
                  return (
                    <tr key={usuario.id} className="border-b border-line last:border-0">
                      <td className={tdClass}>
                        <div className="flex items-center gap-3">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-tile text-xs font-bold">
                            {iniciales(usuario.nombre)}
                          </span>
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate font-semibold">{usuario.nombre}</span>
                            <span className="truncate text-xs text-subtle">{usuario.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className={tdClass}>
                        <Badge variant={estado.variant} dot>
                          {estado.label}
                        </Badge>
                      </td>
                      <td className={tdClass}>
                        <div className="flex justify-end gap-2">
                          {usuario.estado === 'InvitacionPendiente' && (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={ocupado}
                              onClick={() =>
                                ejecutar(
                                  usuario,
                                  () => reenviarInvitacionUsuario(usuario.id),
                                  `Invitación reenviada a ${usuario.email}.`,
                                )
                              }
                            >
                              Reenviar invitación
                            </Button>
                          )}
                          {usuario.activo ? (
                            <Button
                              size="sm"
                              variant="dangerOutline"
                              disabled={ocupado}
                              onClick={() =>
                                ejecutar(
                                  usuario,
                                  () => desactivarUsuario(usuario.id),
                                  `${usuario.nombre} ya no puede entrar. Su historial se conserva.`,
                                )
                              }
                            >
                              Quitar acceso
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={ocupado}
                              onClick={() =>
                                ejecutar(usuario, () => activarUsuario(usuario.id), `${usuario.nombre} vuelve a tener acceso.`)
                              }
                            >
                              Dar acceso
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default AdvisorAccessSection
