import type { AppData, Character, Game, GamePlayer } from './types'

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 8

export interface GameWithPlayers extends Game {
  players: Array<GamePlayer & { position: number }>
}

export interface CharacterGameEntry {
  game: Game
  player: GamePlayer
  position: number
  playerCount: number
}

export interface CharacterStats {
  character: Character
  games: number
  totalPositions: number
  average: number
  wins: number
  podiums: number
  winRate: number
  bestPosition: number | null
  distribution: Record<number, number>
  history: CharacterGameEntry[]
}

export interface EvolutionPoint {
  index: number
  date: string
  gameId: string
  position: number
  cumulative: number
  playerCount: number
}

export type PeriodPreset = 'all' | 'year' | 'month' | 'custom'

export interface DateRange {
  from?: string
  to?: string
}

export function isDateInRange(isoDate: string, range?: DateRange): boolean {
  if (!range) return true
  if (range.from && isoDate < range.from) return false
  if (range.to && isoDate > range.to) return false
  return true
}

/**
 * Rango inclusivo de fechas ISO (YYYY-MM-DD). "Este año" y "este mes" no
 * ponen límite superior para no ocultar partidas con fecha futura.
 */
export function getPeriodRange(
  preset: PeriodPreset,
  now: Date = new Date(),
  custom: DateRange = {},
): DateRange {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  if (preset === 'year') return { from: `${year}-01-01` }
  if (preset === 'month') return { from: `${year}-${month}-01` }
  if (preset === 'custom') {
    const range: DateRange = {}
    if (custom.from) range.from = custom.from
    if (custom.to) range.to = custom.to
    return range
  }
  return {}
}

export function getFinishedGames(data: AppData, range?: DateRange): GameWithPlayers[] {
  const playersByGame = new Map<string, GamePlayer[]>()
  for (const player of data.gamePlayers) {
    const list = playersByGame.get(player.game_id) ?? []
    list.push(player)
    playersByGame.set(player.game_id, list)
  }

  return data.games
    .filter((game) => game.status === 'finished' && isDateInRange(game.played_on, range))
    .map((game) => {
      const players = (playersByGame.get(game.id) ?? [])
        .filter((player): player is GamePlayer & { position: number } => player.position !== null)
        .sort((a, b) => a.position - b.position)
      return { ...game, players }
    })
    .filter((game) => game.players.length > 0)
}

export function getInProgressGame(data: AppData): GameWithPlayers | null {
  const game = data.games.find((item) => item.status === 'in_progress')
  if (!game) return null
  const players = data.gamePlayers
    .filter((player) => player.game_id === game.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
  return { ...game, players: players as Array<GamePlayer & { position: number }> }
}

function chronological(a: CharacterGameEntry, b: CharacterGameEntry): number {
  return (
    a.game.played_on.localeCompare(b.game.played_on) ||
    a.game.started_at.localeCompare(b.game.started_at) ||
    a.game.id.localeCompare(b.game.id)
  )
}

/**
 * Estadísticas por personaje usando solo partidas finalizadas dentro del rango.
 * La suma de puestos es la métrica principal: menor es mejor.
 */
export function computeCharacterStats(data: AppData, range?: DateRange): CharacterStats[] {
  const finished = getFinishedGames(data, range)
  const charactersById = new Map(data.characters.map((character) => [character.id, character]))
  const entriesByCharacter = new Map<string, CharacterGameEntry[]>()

  for (const game of finished) {
    const playerCount = game.players.length
    for (const player of game.players) {
      const entry: CharacterGameEntry = {
        game,
        player,
        position: player.position,
        playerCount,
      }
      const list = entriesByCharacter.get(player.character_id) ?? []
      list.push(entry)
      entriesByCharacter.set(player.character_id, list)
    }
  }

  return data.characters.map((character) => {
    const history = (entriesByCharacter.get(character.id) ?? []).slice().sort(chronological)
    const distribution: Record<number, number> = {}
    let totalPositions = 0
    let wins = 0
    let podiums = 0
    let bestPosition: number | null = null

    for (const entry of history) {
      totalPositions += entry.position
      distribution[entry.position] = (distribution[entry.position] ?? 0) + 1
      if (entry.position === 1) wins += 1
      if (entry.position <= 3) podiums += 1
      if (bestPosition === null || entry.position < bestPosition) bestPosition = entry.position
    }

    const games = history.length
    return {
      character: charactersById.get(character.id) ?? character,
      games,
      totalPositions,
      average: games > 0 ? totalPositions / games : 0,
      wins,
      podiums,
      winRate: games > 0 ? wins / games : 0,
      bestPosition,
      distribution,
      history,
    }
  })
}

/**
 * Ranking: menor suma de puestos. Desempate: más victorias, menor promedio,
 * más partidas y, por último, nombre. Solo entran personajes con partidas.
 */
export function getRanking(stats: CharacterStats[]): CharacterStats[] {
  return stats
    .filter((item) => item.games > 0)
    .slice()
    .sort(
      (a, b) =>
        a.totalPositions - b.totalPositions ||
        b.wins - a.wins ||
        a.average - b.average ||
        b.games - a.games ||
        a.character.name.localeCompare(b.character.name, 'es'),
    )
}

export function buildEvolution(history: CharacterGameEntry[]): EvolutionPoint[] {
  let cumulative = 0
  return history.map((entry, index) => {
    cumulative += entry.position
    return {
      index: index + 1,
      date: entry.game.played_on,
      gameId: entry.game.id,
      position: entry.position,
      cumulative,
      playerCount: entry.playerCount,
    }
  })
}

/** Conteo de puestos del 1 al máximo de participantes vistas en el historial. */
export function getDistributionRows(stats: CharacterStats): Array<{ position: number; count: number }> {
  const max = Math.max(MAX_PLAYERS, ...stats.history.map((entry) => entry.playerCount))
  const rows: Array<{ position: number; count: number }> = []
  for (let position = 1; position <= max; position += 1) {
    rows.push({ position, count: stats.distribution[position] ?? 0 })
  }
  return rows
}

/** Personajes sin partidas en el periodo consultado. */
export function getUnranked(stats: CharacterStats[]): CharacterStats[] {
  return stats
    .filter((item) => item.games === 0)
    .slice()
    .sort((a, b) => a.character.name.localeCompare(b.character.name, 'es'))
}

/** Validación local previa al RPC: puestos únicos 1..N para N participantes. */
export function areValidResults(results: Array<{ position: number }>): boolean {
  const count = results.length
  if (count < MIN_PLAYERS || count > MAX_PLAYERS) return false
  const positions = new Set(results.map((result) => result.position))
  if (positions.size !== count) return false
  return Array.from({ length: count }, (_, index) => index + 1).every((position) => positions.has(position))
}
