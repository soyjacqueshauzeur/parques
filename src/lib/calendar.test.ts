import { describe, expect, it } from 'vitest'
import { addDaysISO, buildHeatmap, buildMonthGrid, countGamesByDay, heatLevel } from './calendar'
import type { Game } from './types'

describe('calendario y mapa de calor', () => {
  it('construye una cuadrícula de 6 semanas que empieza en lunes', () => {
    // Diciembre de 2026 empieza en martes.
    const grid = buildMonthGrid(2026, 11, '2026-12-27')
    expect(grid).toHaveLength(42)
    expect(grid[0].date).toBe('2026-11-30')
    expect(grid[0].inMonth).toBe(false)
    expect(grid[1].date).toBe('2026-12-01')
    expect(grid[1].inMonth).toBe(true)
    const today = grid.find((day) => day.date === '2026-12-27')
    expect(today?.isToday).toBe(true)
  })

  it('suma y resta días sin desfases de zona horaria', () => {
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysISO('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('asigna niveles de intensidad 0 a 4', () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(heatLevel)).toEqual([0, 1, 2, 3, 3, 4, 4])
  })

  it('construye 53 columnas y la última contiene la fecha de hoy', () => {
    const heatmap = buildHeatmap({ '2026-12-20': 2, '2026-12-24': 5 }, '2026-12-27')
    expect(heatmap.weeks).toHaveLength(53)
    for (const week of heatmap.weeks) expect(week.days).toHaveLength(7)
    const lastWeek = heatmap.weeks[heatmap.weeks.length - 1]
    expect(lastWeek.days[6].date).toBe('2026-12-27')
    const played = heatmap.weeks.flatMap((week) => week.days).find((day) => day.date === '2026-12-24')
    expect(played?.count).toBe(5)
    expect(played?.level).toBe(4)
    expect(heatmap.monthLabels.length).toBeGreaterThanOrEqual(12)
  })

  it('cuenta solo partidas finalizadas por día', () => {
    const base: Omit<Game, 'id' | 'played_on' | 'status'> = {
      started_at: '',
      finished_at: '2026-12-20T22:00:00Z',
      created_at: '',
      updated_at: '',
    }
    const counts = countGamesByDay([
      { ...base, id: '1', played_on: '2026-12-20', status: 'finished' },
      { ...base, id: '2', played_on: '2026-12-20', status: 'finished' },
      { ...base, id: '3', played_on: '2026-12-21', status: 'in_progress', finished_at: null },
    ])
    expect(counts).toEqual({ '2026-12-20': 2 })
  })
})
