import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../components/Alert'
import AuthLayout from '../components/AuthLayout'
import Button from '../components/Button'
import TextField from '../components/TextField'
import { useAsyncAction } from '../hooks/useAsyncAction'
import { recuperarPassword } from '../services/authService'
import { RUTAS } from '../utils/routes'

const linkClass = 'font-semibold text-primary hover:underline'

// "¿Olvidaste tu contraseña?": pide el correo y el backend envía un enlace para crear una nueva.
// La respuesta es la misma exista o no la cuenta, así que la pantalla tampoco lo distingue.
function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [enviadoA, setEnviadoA] = useState<string | null>(null)
  const enviar = useAsyncAction(() => recuperarPassword(email.trim()))

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const resultado = await enviar.ejecutar()
    if (resultado.ok) setEnviadoA(email.trim())
  }

  if (enviadoA) {
    return (
      <AuthLayout title="Revisa tu correo" description="Si hay una cuenta con ese correo, te llegará un enlace.">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">
            Enviamos un enlace a <strong className="text-ink">{enviadoA}</strong>. Ábrelo para crear tu nueva contraseña; dura 2
            horas.
          </p>
          <p className="text-sm text-muted">
            ¿No llegó? Revisa el correo no deseado o{' '}
            <button type="button" className={`cursor-pointer ${linkClass}`} onClick={() => setEnviadoA(null)}>
              envíalo de nuevo
            </button>
            .
          </p>
          <Link to={RUTAS.login} className={linkClass}>
            Volver a iniciar sesión
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="¿Olvidaste tu contraseña?" description="Escribe tu correo y te enviamos un enlace para crear una nueva.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
        <TextField
          id="email"
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {enviar.error && <Alert>{enviar.error}</Alert>}
        <Button type="submit" disabled={enviar.cargando}>
          {enviar.cargando ? 'Enviando…' : 'Enviar enlace'}
        </Button>
        <Link to={RUTAS.login} className={`text-center text-sm ${linkClass}`}>
          Volver a iniciar sesión
        </Link>
      </form>
    </AuthLayout>
  )
}

export default ForgotPasswordPage
