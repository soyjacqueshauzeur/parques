import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import type { Game } from './types'

export type HeatLevel = 0 | 1 | 2 | 3 | 4

export interface MonthDay {
  date: string
  day: number
  inMonth: boolean
  isToday: boolean
}

export interface HeatmapDay {
  date: string
  count: number
  level: HeatLevel
  isFuture: boolean
}

export interface HeatmapWeek {
  days: HeatmapDay[]
}

export interface HeatmapData {
  weeks: HeatmapWeek[]
  monthLabels: Array<{ weekIndex: number; label: string }>
}

/** Fecha local a YYYY-MM-DD (sin pasar por UTC). */
export function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** YYYY-MM-DD a fecha local al mediodía (evita saltos de horario de verano). */
export function fromISODate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0, 0)
}

export function addDaysISO(isoDate: string, days: number): string {
  const date = fromISODate(isoDate)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

/** Lunes = 0, martes = 1, ..., domingo = 6. */
export function mondayFirstIndex(date: Date): number {
  return (date.getDay() + 6) % 7
}

/**
 * Matriz de 6 semanas (42 días) para un mes, empezando en lunes.
 * Incluye los días de los meses vecinos necesarios para completar la cuadrícula.
 */
export function buildMonthGrid(year: number, monthIndex: number, todayIso: string): MonthDay[] {
  const first = new Date(year, monthIndex, 1, 12)
  const offset = mondayFirstIndex(first)
  const start = new Date(year, monthIndex, 1 - offset, 12)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const iso = toISODate(date)
    return {
      date: iso,
      day: date.getDate(),
      inMonth: date.getMonth() === monthIndex,
      isToday: iso === todayIso,
    }
  })
}

export function countGamesByDay(games: Game[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const game of games) {
    if (game.status !== 'finished') continue
    counts[game.played_on] = (counts[game.played_on] ?? 0) + 1
  }
  return counts
}

/** Intensidad estilo GitHub: 0, 1, 2, 3-4 y 5+ partidas. */
export function heatLevel(count: number): HeatLevel {
  if (count <= 0) return 0
  if (count === 1) return 1
  if (count === 2) return 2
  if (count <= 4) return 3
  return 4
}

function shortMonth(date: Date): string {
  const label = format(date, 'MMM', { locale: es }).replace('.', '')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/**
 * Mapa de calor estilo GitHub: columnas = semanas (lunes a domingo), de la más
 * antigua a la más reciente. La última columna contiene la semana de `todayIso`.
 */
export function buildHeatmap(
  countsByDay: Record<string, number>,
  todayIso: string,
  weeksCount = 53,
): HeatmapData {
  const today = fromISODate(todayIso)
  const end = new Date(today)
  end.setDate(today.getDate() + (6 - mondayFirstIndex(today)))
  const start = new Date(end)
  start.setDate(end.getDate() - (weeksCount * 7 - 1))

  const weeks: HeatmapWeek[] = []
  const monthLabels: Array<{ weekIndex: number; label: string }> = []
  let previousMonth = -1

  for (let weekIndex = 0; weekIndex < weeksCount; weekIndex += 1) {
    const days: HeatmapDay[] = []
    for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
      const date = new Date(start)
      date.setDate(start.getDate() + weekIndex * 7 + dayIndex)
      const iso = toISODate(date)
      const count = countsByDay[iso] ?? 0
      days.push({
        date: iso,
        count,
        level: heatLevel(count),
        isFuture: iso > todayIso,
      })

      if (dayIndex === 0 && date.getMonth() !== previousMonth) {
        previousMonth = date.getMonth()
        monthLabels.push({ weekIndex, label: shortMonth(date) })
      }
    }
    weeks.push({ days })
  }

  return { weeks, monthLabels }
}
