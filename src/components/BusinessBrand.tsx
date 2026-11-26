import type { ConfiguracionNegocio } from '../services/negocioService'
import { urlImagen } from '../utils/imagenes'

interface BusinessBrandProps {
  negocio: ConfiguracionNegocio
}

// Cabecera del sidebar para los usuarios de una empresa: su logo (o su inicial) y su nombre.
function BusinessBrand({ negocio }: BusinessBrandProps) {
  const logo = urlImagen(negocio.logoUrl)

  return (
    <div className="flex items-center gap-2.5">
      {logo ? (
        <img src={logo} alt="" className="size-[38px] shrink-0 rounded-[11px] border border-line bg-white object-contain" />
      ) : (
        <div className="flex size-[38px] shrink-0 items-center justify-center rounded-[11px] bg-primary text-base font-bold text-white">
          {negocio.nombre.trim()[0]?.toUpperCase()}
        </div>
      )}
      <span className="min-w-0 truncate text-base leading-tight font-bold">{negocio.nombre}</span>
    </div>
  )
}

export default BusinessBrand
