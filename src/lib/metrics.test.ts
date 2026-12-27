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
} from './metrics'

function character(id: string, name: string): Character {
  return { id, name, photo_path: null, is_active: true, created_at: '', updated_at: '' }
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
  it('solo cuenta partidas finalizadas y calcula suma, promedio y victorias', () => {
    const stats = computeCharacterStats(data)
    const anaStats = stats.find((item) => item.character.id === 'ana')!
    expect(anaStats.games).toBe(4)
    expect(anaStats.totalPositions).toBe(6)
    expect(anaStats.wins).toBe(2)
    expect(anaStats.podiums).toBe(4)
    expect(anaStats.average).toBeCloseTo(1.5)
    expect(anaStats.winRate).toBeCloseTo(0.5)
    expect(anaStats.bestPosition).toBe(1)
    expect(anaStats.distribution[1]).toBe(2)
    expect(anaStats.distribution[2]).toBe(2)
  })

  it('ordena por menor suma de puestos', () => {
    const ranking = getRanking(computeCharacterStats(data))
    expect(ranking.map((item) => item.character.id)).toEqual(['luis', 'sol', 'ana'])
    expect(ranking.map((item) => item.totalPositions)).toEqual([4, 5, 6])
  })

  it('desempata por victorias y luego por promedio', () => {
    const base = computeCharacterStats(data)
    const a = { ...base[0], games: 2, totalPositions: 4, wins: 1, average: 2 }
    const b = { ...base[1], games: 2, totalPositions: 4, wins: 2, average: 2 }
    const c = { ...base[2], games: 2, totalPositions: 4, wins: 1, average: 1.5 }
    const ranking = getRanking([a, b, c])
    expect(ranking.map((item) => item.character.id)).toEqual(['luis', 'sol', 'ana'])
  })

  it('filtra por periodo y deja a los personajes sin partidas fuera del ranking', () => {
    const stats = computeCharacterStats(data, getPeriodRange('year', new Date(2026, 11, 27)))
    expect(stats.find((item) => item.character.id === 'luis')!.games).toBe(2)
    const ranking = getRanking(stats)
    expect(ranking.map((item) => item.character.id)).toEqual(['luis', 'ana', 'sol'])
    const unranked = getUnranked(computeCharacterStats({ ...data, games: [], gamePlayers: [] }))
    expect(unranked).toHaveLength(3)
  })

  it('excluye la partida en curso del historial y de las estadísticas', () => {
    const finished = getFinishedGames(data)
    expect(finished.map((item) => item.id)).toEqual(['g1', 'g2', 'g3', 'g4'])
    expect(finished.some((item) => item.id === 'g5')).toBe(false)
  })

  it('construye la evolución acumulada en orden cronológico', () => {
    const anaStats = computeCharacterStats(data).find((item) => item.character.id === 'ana')!
    const evolution = buildEvolution(anaStats.history)
    expect(evolution.map((point) => point.position)).toEqual([2, 1, 2, 1])
    expect(evolution.map((point) => point.cumulative)).toEqual([2, 3, 5, 6])
  })

  it('valida que los puestos sean únicos y completos', () => {
    expect(areValidResults([{ position: 1 }, { position: 2 }])).toBe(true)
    expect(areValidResults([{ position: 1 }, { position: 1 }])).toBe(false)
    expect(areValidResults([{ position: 1 }, { position: 3 }])).toBe(false)
    expect(areValidResults([{ position: 1 }])).toBe(false)
  })
})
