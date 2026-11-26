import type { CSSProperties } from 'react'

// Color que el backend le da a una categoría si no se elige otro
export const COLOR_CATEGORIA_POR_DEFECTO = '#6b7280'

// Colores para elegir al crear o editar una categoría (el backend acepta cualquier hex)
export const COLORES_CATEGORIA = [
  '#c2416b', // rosa
  '#b7791f', // ámbar
  '#4c51bf', // índigo
  '#6b46c1', // violeta
  '#1f6b4f', // verde
  '#0e7490', // azul petróleo
  '#c05621', // naranja
  COLOR_CATEGORIA_POR_DEFECTO,
] as const

// Fondo suave y texto del color de la categoría, p. ej. para la portada de un producto sin imagen
// o una etiqueta. Sin categoría o inactivo, se usan los grises del tema.
export function estiloCategoria(color: string | null | undefined, activo = true): CSSProperties {
  if (!activo || !color) return { backgroundColor: 'var(--color-tile)', color: 'var(--color-subtle)' }
  return { backgroundColor: `color-mix(in oklab, ${color} 14%, white)`, color }
}
