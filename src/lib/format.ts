import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

/** Fecha local de hoy en formato YYYY-MM-DD (sin conversiones UTC). */
export function todayISO(now: Date = new Date()): string {
  return format(now, 'yyyy-MM-dd')
}

/** Las fechas de juego son DATE: se interpretan como fecha local, no como UTC. */
export function parseGameDate(isoDate: string): Date {
  return parseISO(`${isoDate}T00:00:00`)
}

export function formatGameDate(isoDate: string, style: 'long' | 'medium' | 'short' = 'long'): string {
  const date = parseGameDate(isoDate)
  if (Number.isNaN(date.getTime())) return isoDate

  if (style === 'long') {
    return format(date, "EEEE d 'de' MMMM 'de' yyyy", { locale: es })
  }
  if (style === 'medium') {
    return format(date, "d MMM yyyy", { locale: es })
  }
  return format(date, 'dd/MM/yyyy')
}

export function formatDayMonth(isoDate: string): string {
  const date = parseGameDate(isoDate)
  if (Number.isNaN(date.getTime())) return isoDate
  return format(date, "d MMM", { locale: es })
}

export function capitalize(text: string): string {
  if (!text) return text
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** 1 -> 1º, 2 -> 2º, ... */
export function ordinal(position: number): string {
  return `${position}º`
}

export function formatDecimal(value: number, digits = 1): string {
  return new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

export function formatPercent(ratio: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(ratio)
}

export function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural
}

/** "Personaje 1" -> "personaje-1" */
export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}
