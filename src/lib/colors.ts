import type { ColorKey } from './types'

export interface ParquesColor {
  key: ColorKey
  label: string
  hex: string
  /** Versión suave para fondos y halos. */
  glow: string
  /** Color de texto legible sobre fondo oscuro. */
  ink: string
}

export const PARQUES_COLORS: readonly ParquesColor[] = [
  { key: 'amarillo', label: 'Amarillo', hex: '#f6c453', glow: 'rgba(246, 196, 83, 0.22)', ink: '#ffe6a3' },
  { key: 'azul', label: 'Azul', hex: '#4f8ff7', glow: 'rgba(79, 143, 247, 0.24)', ink: '#b9d4ff' },
  { key: 'rojo', label: 'Rojo', hex: '#f05d6c', glow: 'rgba(240, 93, 108, 0.24)', ink: '#ffc0c6' },
  { key: 'verde', label: 'Verde', hex: '#3fcb8e', glow: 'rgba(63, 203, 142, 0.22)', ink: '#b5f5da' },
  { key: 'naranja', label: 'Naranja', hex: '#f59e57', glow: 'rgba(245, 158, 87, 0.24)', ink: '#ffd5b3' },
  { key: 'morado', label: 'Morado', hex: '#a47bfa', glow: 'rgba(164, 123, 250, 0.26)', ink: '#d9c8ff' },
  { key: 'rosa', label: 'Rosa', hex: '#f27bb5', glow: 'rgba(242, 123, 181, 0.24)', ink: '#ffd0e7' },
  { key: 'cian', label: 'Cian', hex: '#3dd6e8', glow: 'rgba(61, 214, 232, 0.22)', ink: '#bdf4fb' },
] as const

export const COLOR_KEYS = PARQUES_COLORS.map((color) => color.key)

const COLOR_BY_KEY = Object.fromEntries(PARQUES_COLORS.map((color) => [color.key, color])) as Record<
  ColorKey,
  ParquesColor
>

export function getColor(key: ColorKey): ParquesColor {
  return COLOR_BY_KEY[key] ?? PARQUES_COLORS[1]
}

export function firstAvailableColor(used: Iterable<ColorKey>): ColorKey | null {
  const taken = new Set(used)
  return PARQUES_COLORS.find((color) => !taken.has(color.key))?.key ?? null
}

/** Valida que los colores sean parte de la paleta y no estén repetidos. */
export function hasDuplicateColors(colors: ColorKey[]): boolean {
  return new Set(colors).size !== colors.length
}
