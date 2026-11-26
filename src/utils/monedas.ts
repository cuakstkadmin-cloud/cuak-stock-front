// Misma lista cerrada que acepta el backend
export const MONEDAS = [
  { value: 'COP', label: 'COP ($)' },
  { value: 'USD', label: 'USD (US$)' },
] as const

export type Moneda = (typeof MONEDAS)[number]['value']

export const MONEDA_POR_DEFECTO: Moneda = 'COP'
