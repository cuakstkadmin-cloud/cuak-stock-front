import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { RUTAS } from '../utils/routes'

interface FirstStepsProps {
  nombre: string // Nombre de pila de quien entra
  negocio: string
}

const PASOS = [
  {
    titulo: 'Agrega tus productos',
    detalle: 'Nombre, foto, categoría y precio.',
    accion: 'Agregar productos',
    to: RUTAS.productos,
  },
  {
    titulo: 'Carga tu stock',
    detalle: 'Cuántas unidades tienes y el mínimo de cada uno.',
    accion: 'Ir a Inventario',
    to: RUTAS.inventario,
  },
  {
    titulo: 'Registra tu primera venta',
    detalle: 'El inventario y la ganancia se calculan solos.',
    accion: 'Registrar venta',
    to: RUTAS.ventas,
  },
]

// Inicio de un negocio que todavía no tiene productos: los tres pasos para ponerlo en marcha.
function FirstSteps({ nombre, negocio }: FirstStepsProps) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10 lg:px-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-4xl font-bold">Hola, {nombre}</h1>
        <p className="text-muted">Pon en marcha {negocio} en tres pasos.</p>
      </header>

      <ol className="flex flex-col gap-3">
        {PASOS.map((paso, i) => (
          <li key={paso.titulo} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-white p-5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-bold">{paso.titulo}</span>
              <span className="text-sm text-subtle">{paso.detalle}</span>
            </div>
            <Link
              to={paso.to}
              className="flex h-10 items-center gap-1 rounded-lg border border-line px-3.5 text-sm font-semibold transition hover:border-primary hover:text-primary"
            >
              {paso.accion}
              <ChevronRight className="size-4" />
            </Link>
          </li>
        ))}
      </ol>

      <p className="text-sm text-subtle">Aquí verás tus ventas, ganancia bruta y alertas apenas registres tu primera venta.</p>
    </div>
  )
}

export default FirstSteps
