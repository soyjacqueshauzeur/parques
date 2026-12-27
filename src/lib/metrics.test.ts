import { describe, expect, it } from 'vitest'
import type { AppData, Character, Game, GamePlayer } from './types'
import {
  areValidResults,
  buildEvolution,
  computeCharacterStats,
  getFinishedGames,
  getPeriodRange,
  getRanking,
  getUnranked,
  withRankingPositions,
} from './metrics'

function character(id: string, name: string): Character {
  return {
    id,
    name,
    photo_path: null,
    is_active: true,
    last_played_at: null,
    created_at: '',
    updated_at: '',
  }
}

function game(id: string, playedOn: string, status: Game['status'] = 'finished'): Game {
  return {
    id,
    played_on: playedOn,
    status,
    started_at: `${playedOn}T20:00:00Z`,
    finished_at: status === 'finished' ? `${playedOn}T22:00:00Z` : null,
    created_at: '',
    updated_at: '',
  }
}

function player(
  id: string,
  gameId: string,
  characterId: string,
  position: number | null,
  color: GamePlayer['color'] = 'azul',
): GamePlayer {
  return { id, game_id: gameId, character_id: characterId, color, position, created_at: '' }
}

const ana = character('ana', 'Ana')
const luis = character('luis', 'Luis')
const sol = character('sol', 'Sol')

const data: AppData = {
  characters: [ana, luis, sol],
  games: [
    game('g1', '2026-12-01'),
    game('g2', '2026-12-02'),
    game('g3', '2026-12-03'),
    game('g4', '2025-12-31'),
    game('g5', '2026-12-04', 'in_progress'),
  ],
  gamePlayers: [
    player('p1', 'g1', 'ana', 1, 'azul'),
    player('p2', 'g1', 'luis', 2, 'rojo'),
    player('p3', 'g2', 'ana', 2, 'verde'),
    player('p4', 'g2', 'luis', 1, 'amarillo'),
    player('p5', 'g2', 'sol', 3, 'rosa'),
    player('p6', 'g3', 'ana', 1, 'azul'),
    player('p7', 'g3', 'sol', 2, 'rojo'),
    player('p8', 'g4', 'luis', 1, 'azul'),
    player('p9', 'g4', 'ana', 2, 'rojo'),
    player('p10', 'g5', 'ana', null, 'azul'),
    player('p11', 'g5', 'luis', null, 'rojo'),
  ],
}

describe('métricas de personajes', () => {
  it('solo cuenta partidas finalizadas y calcula partidas, victorias y porcentaje', () => {
    const stats = computeCharacterStats(data)
    const anaStats = stats.find((item) => item.character.id === 'ana')!
    expect(anaStats.games).toBe(4)
    expect(anaStats.overallGames).toBe(4)
    expect(anaStats.wins).toBe(2)
    expect(anaStats.winRate).toBeCloseTo(0.5)
    expect(anaStats.totalPositions).toBe(6)
    expect(anaStats.average).toBeCloseTo(1.5)
    expect(anaStats.bestPosition).toBe(1)
  })

  it('ordena el ranking por más victorias', () => {
    const ranking = getRanking(computeCharacterStats(data))
    // Ana y Luis empatan a 2 victorias; Ana lleva más partidas (4 > 3).
    expect(ranking.map((item) => item.character.id)).toEqual(['ana', 'luis', 'sol'])
    expect(ranking.map((item) => item.wins)).toEqual([2, 2, 0])
  })

  it('desempata por más partidas jugadas en total, no solo las del periodo', () => {
    const base = computeCharacterStats(data)
    // Ana tiene más partidas en el periodo, pero Luis lleva más partidas en total.
    const a = { ...base[0], games: 10, overallGames: 3, wins: 2 }
    const b = { ...base[1], games: 1, overallGames: 5, wins: 2 }
    const c = { ...base[2], games: 3, overallGames: 5, wins: 1 }
    const ranking = getRanking([a, b, c])
    expect(ranking.map((item) => item.character.id)).toEqual(['luis', 'ana', 'sol'])
  })

  it('en un periodo parcial conserva las partidas totales para desempatar', () => {
    const yearStats = computeCharacterStats(data, getPeriodRange('year', new Date(2026, 11, 27)))
    const luisYear = yearStats.find((item) => item.character.id === 'luis')!
    expect(luisYear.games).toBe(2)
    expect(luisYear.overallGames).toBe(3)
  })

  it('nunca repite puestos: asigna 1º, 2º, 3º y 4º aunque haya empate', () => {
    const base = computeCharacterStats(data)
    const withId = (item: (typeof base)[number], id: string, name: string) => ({
      ...item,
      character: { ...item.character, id, name },
    })
    const top = { ...withId(base[0], 'top', 'Top'), games: 4, overallGames: 4, wins: 3 }
    const tiedA = { ...withId(base[0], 'tie-a', 'Ana'), games: 3, overallGames: 3, wins: 1 }
    const tiedB = { ...withId(base[1], 'tie-b', 'Luis'), games: 3, overallGames: 3, wins: 1 }
    const last = { ...withId(base[2], 'last', 'Sol'), games: 2, overallGames: 2, wins: 0 }
    const ranked = withRankingPositions(getRanking([top, tiedA, tiedB, last]))
    // Ana y Luis empatan en victorias y partidas totales; el orden alfabético los separa.
    expect(ranked.map((item) => item.row.character.id)).toEqual(['top', 'tie-a', 'tie-b', 'last'])
    expect(ranked.map((item) => item.rank)).toEqual([1, 2, 3, 4])
  })

  it('calcula rangos de día, semana, mes y año', () => {
    // 27 de diciembre de 2026 es domingo.
    const now = new Date(2026, 11, 27, 12)
    expect(getPeriodRange('day', now)).toEqual({ from: '2026-12-27', to: '2026-12-27' })
    expect(getPeriodRange('week', now)).toEqual({ from: '2026-12-21', to: '2026-12-27' })
    expect(getPeriodRange('month', now)).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(getPeriodRange('year', now)).toEqual({ from: '2026-01-01', to: '2026-12-31' })
  })

  it('filtra por periodo y deja a los personajes sin partidas fuera del ranking', () => {
    const yearStats = computeCharacterStats(data, getPeriodRange('year', new Date(2026, 11, 27)))
    const ranking = getRanking(yearStats)
    // En 2026: Ana 2 victorias, Luis 1 victoria, Sol 0.
    expect(ranking.map((item) => item.character.id)).toEqual(['ana', 'luis', 'sol'])
    expect(ranking.map((item) => item.wins)).toEqual([2, 1, 0])

    const weekStats = computeCharacterStats(data, getPeriodRange('week', new Date(2026, 11, 27)))
    expect(getRanking(weekStats)).toHaveLength(0)

    const unranked = getUnranked(computeCharacterStats({ ...data, games: [], gamePlayers: [] }))
    expect(unranked).toHaveLength(3)
  })

  it('excluye la partida en curso del historial y de las estadísticas', () => {
    const finished = getFinishedGames(data)
    expect(finished.map((item) => item.id)).toEqual(['g1', 'g2', 'g3', 'g4'])
    expect(finished.some((item) => item.id === 'g5')).toBe(false)
  })

  it('construye la evolución de puestos y victorias acumuladas en orden cronológico', () => {
    const anaStats = computeCharacterStats(data).find((item) => item.character.id === 'ana')!
    const evolution = buildEvolution(anaStats.history)
    expect(evolution.map((point) => point.position)).toEqual([2, 1, 2, 1])
    expect(evolution.map((point) => point.cumulative)).toEqual([2, 3, 5, 6])
    expect(evolution.map((point) => point.winsCumulative)).toEqual([0, 1, 1, 2])
  })

  it('valida que los puestos sean únicos y completos', () => {
    expect(areValidResults([{ position: 1 }, { position: 2 }])).toBe(true)
    expect(areValidResults([{ position: 1 }, { position: 1 }])).toBe(false)
    expect(areValidResults([{ position: 1 }, { position: 3 }])).toBe(false)
    expect(areValidResults([{ position: 1 }])).toBe(false)
  })
})
