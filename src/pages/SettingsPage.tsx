import { useRef, useState, type SubmitEvent } from 'react'
import { Truck, Upload, UserRound, X, type LucideIcon } from 'lucide-react'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Card from '../components/Card'
import SelectField from '../components/SelectField'
import Switch from '../components/Switch'
import TextField from '../components/TextField'
import Toast, { type ToastData } from '../components/Toast'
import { useApiQuery } from '../hooks/useApiQuery'
import { useAppContext } from '../hooks/useAppContext'
import { useAsyncAction } from '../hooks/useAsyncAction'
import {
  actualizarConfiguracion,
  eliminarLogo,
  obtenerConfiguracion,
  subirLogo,
  type ConfiguracionNegocio,
  type FuncionesNegocio,
} from '../services/negocioService'
import { urlImagen } from '../utils/imagenes'
import { MONEDAS, type Moneda } from '../utils/monedas'
import { IMAGEN_TIPOS, LARGO_MAXIMO_METODO_PAGO, MAXIMO_METODOS_PAGO, validarImagen } from '../utils/validaciones'

const FORM_ID = 'configuracion-form'

const FUNCIONES: { clave: keyof FuncionesNegocio; nombre: string; descripcion: string; icon: LucideIcon }[] = [
  { clave: 'domicilios', nombre: 'Domicilios', descripcion: 'Pide dirección y ciudad al registrar una venta.', icon: Truck },
  {
    clave: 'asesores',
    nombre: 'Asesores',
    descripcion: 'Muestra el módulo Asesores y permite dar acceso para registrar pedidos.',
    icon: UserRound,
  },
]

// Lo que se editó y aún no se guarda; lo demás se lee de la configuración
type Borrador = Partial<Pick<ConfiguracionNegocio, 'nombre' | 'moneda' | 'metodosPago' | 'funciones'>>

const consultar = () => obtenerConfiguracion()

const mismoTexto = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase()

function SettingsPage() {
  const { actualizarNegocio } = useAppContext()
  const { respuesta: guardada, error: errorCarga, recargar } = useApiQuery(consultar, {})
  const [configuracion, setConfiguracion] = useState<ConfiguracionNegocio | null>(null)
  const [borrador, setBorrador] = useState<Borrador>({})
  const [nuevoMetodo, setNuevoMetodo] = useState('')
  const [errorMetodo, setErrorMetodo] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastData | null>(null)

  // La última versión conocida: la del servidor o la que devolvió el último guardado
  const actual = configuracion ?? guardada ?? null

  function aplicar(nueva: ConfiguracionNegocio) {
    setConfiguracion(nueva)
    actualizarNegocio(nueva) // El sidebar y las demás pantallas ven el cambio al instante
  }

  const guardar = useAsyncAction(() => actualizarConfiguracion(borrador))
  const logo = useAsyncAction((cambio: File | null) => (cambio ? subirLogo(cambio) : eliminarLogo()))
  const inputLogo = useRef<HTMLInputElement>(null)

  if (!actual) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 px-6 py-16 text-center">
        <p className="text-muted">{errorCarga ?? 'Cargando…'}</p>
        {errorCarga && (
          <Button variant="secondary" onClick={recargar}>
            Reintentar
          </Button>
        )}
      </div>
    )
  }

  const nombre = borrador.nombre ?? actual.nombre
  const moneda = borrador.moneda ?? actual.moneda
  const metodosPago = borrador.metodosPago ?? actual.metodosPago
  const funciones = borrador.funciones ?? actual.funciones
  const hayCambios = Object.keys(borrador).length > 0
  const urlLogo = urlImagen(actual.logoUrl)

  function cambiar<K extends keyof Borrador>(campo: K, valor: Borrador[K]) {
    setBorrador((anterior) => ({ ...anterior, [campo]: valor }))
  }

  function agregarMetodo() {
    const metodo = nuevoMetodo.trim()
    if (!metodo) return setErrorMetodo('Escribe el nombre del método de pago.')
    if (metodo.includes(',')) return setErrorMetodo('El nombre no puede tener comas.')
    if (metodosPago.some((m) => mismoTexto(m, metodo))) return setErrorMetodo('Ese método ya está en la lista.')
    if (metodosPago.length >= MAXIMO_METODOS_PAGO)
      return setErrorMetodo(`Puedes tener hasta ${MAXIMO_METODOS_PAGO} métodos de pago.`)
    cambiar('metodosPago', [...metodosPago, metodo])
    setNuevoMetodo('')
    setErrorMetodo(null)
  }

  function quitarMetodo(metodo: string) {
    if (metodosPago.length <= 1) return setErrorMetodo('Debe quedar al menos un método de pago.')
    cambiar(
      'metodosPago',
      metodosPago.filter((m) => m !== metodo),
    )
    setErrorMetodo(null)
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!nombre.trim()) return
    const resultado = await guardar.ejecutar()
    if (!resultado.ok) return
    aplicar(resultado.valor)
    setBorrador({})
    setToast({ mensaje: 'Configuración guardada.' })
  }

  async function cambiarLogo(archivo: File | null) {
    if (archivo) {
      const invalida = validarImagen(archivo)
      if (invalida) return setToast({ mensaje: invalida, tipo: 'error' })
    }
    const resultado = await logo.ejecutar(archivo)
    if (resultado.ok) aplicar(resultado.valor)
    else setToast({ mensaje: resultado.error, tipo: 'error' })
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-6 py-10 lg:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-bold">Configuración</h1>
        <Button type="submit" form={FORM_ID} disabled={guardar.cargando || !hayCambios || !nombre.trim()}>
          {guardar.cargando ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </header>

      {guardar.error && <Alert>{guardar.error}</Alert>}

      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Card title="Datos del negocio">
          <div className="flex flex-wrap items-center gap-4">
            {urlLogo ? (
              <img
                src={urlLogo}
                alt="Logo del negocio"
                className="size-16 rounded-2xl border border-line bg-white object-contain"
              />
            ) : (
              <span className="flex size-16 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-white">
                {nombre.trim()[0]?.toUpperCase() ?? '?'}
              </span>
            )}
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Logo</span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={logo.cargando}
                  onClick={() => inputLogo.current?.click()}
                >
                  <Upload className="size-4" />
                  {logo.cargando ? 'Subiendo…' : urlLogo ? 'Cambiar' : 'Subir logo'}
                </Button>
                {urlLogo && (
                  <Button
                    type="button"
                    variant="dangerOutline"
                    size="sm"
                    disabled={logo.cargando}
                    onClick={() => cambiarLogo(null)}
                  >
                    Quitar
                  </Button>
                )}
              </div>
            </div>
            <input
              ref={inputLogo}
              type="file"
              accept={IMAGEN_TIPOS.join(',')}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const archivo = e.target.files?.[0]
                e.target.value = '' // Permite volver a elegir el mismo archivo
                if (archivo) cambiarLogo(archivo)
              }}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
            <TextField
              id="nombreNegocio"
              label="Nombre del negocio"
              required
              value={nombre}
              onChange={(e) => cambiar('nombre', e.target.value)}
            />
            <SelectField
              id="moneda"
              label="Moneda"
              options={MONEDAS}
              value={moneda}
              onChange={(e) => cambiar('moneda', e.target.value as Moneda)}
            />
          </div>
        </Card>

        <Card title="Métodos de pago" aside="Aparecen al registrar una venta o un abono.">
          <ul className="flex flex-wrap gap-2">
            {metodosPago.map((metodo) => (
              <li
                key={metodo}
                className="flex h-9 items-center gap-1 rounded-full border border-line bg-surface pr-1 pl-3.5 text-sm font-medium"
              >
                {metodo}
                <button
                  type="button"
                  aria-label={`Quitar ${metodo}`}
                  onClick={() => quitarMetodo(metodo)}
                  className="flex size-7 cursor-pointer items-center justify-center rounded-full text-subtle transition hover:bg-tile hover:text-ink"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <TextField
                id="nuevoMetodo"
                label="Nuevo método de pago"
                hideLabel
                placeholder="Ej.: Nequi"
                maxLength={LARGO_MAXIMO_METODO_PAGO}
                value={nuevoMetodo}
                onChange={(e) => {
                  setNuevoMetodo(e.target.value)
                  setErrorMetodo(null)
                }}
                onKeyDown={(e) => {
                  // Enter agrega el método sin enviar el formulario
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    agregarMetodo()
                  }
                }}
              />
            </div>
            <Button type="button" variant="secondary" onClick={agregarMetodo}>
              Agregar
            </Button>
          </div>
          {errorMetodo && <span className="text-xs text-red-700">{errorMetodo}</span>}
        </Card>

        <Card title="Funciones">
          <ul className="flex flex-col divide-y divide-line">
            {FUNCIONES.map(({ clave, nombre: titulo, descripcion, icon: Icon }) => {
              const encendida = funciones[clave]
              return (
                <li key={clave} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] ${encendida ? 'bg-primary/10 text-primary' : 'bg-tile text-subtle'}`}
                  >
                    <Icon className="size-[18px]" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold">{titulo}</span>
                    <span className="text-[13px] text-subtle">{descripcion}</span>
                  </div>
                  <Switch
                    checked={encendida}
                    label={titulo}
                    onChange={(valor) => cambiar('funciones', { ...funciones, [clave]: valor })}
                  />
                </li>
              )
            })}
          </ul>
        </Card>
      </form>

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  )
}

export default SettingsPage
