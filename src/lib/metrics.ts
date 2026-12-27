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
  /** Partidas jugadas dentro del periodo consultado. */
  games: number
  /** Partidas jugadas en total (todas las fechas); se usa para desempatar. */
  overallGames: number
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
  winsCumulative: number
  playerCount: number
}

export type PeriodPreset = 'day' | 'week' | 'month' | 'year'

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

function localISO(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Rango inclusivo de fechas ISO (YYYY-MM-DD) para día, semana (lunes a domingo),
 * mes o año, calculado con la fecha local del dispositivo.
 */
export function getPeriodRange(preset: PeriodPreset, now: Date = new Date()): DateRange {
  const year = now.getFullYear()
  const month = now.getMonth()
  const day = now.getDate()

  if (preset === 'day') {
    const iso = localISO(now)
    return { from: iso, to: iso }
  }

  if (preset === 'week') {
    const mondayOffset = (now.getDay() + 6) % 7
    const monday = new Date(year, month, day - mondayOffset, 12)
    const sunday = new Date(year, month, day - mondayOffset + 6, 12)
    return { from: localISO(monday), to: localISO(sunday) }
  }

  if (preset === 'month') {
    return {
      from: localISO(new Date(year, month, 1, 12)),
      to: localISO(new Date(year, month + 1, 0, 12)),
    }
  }

  return {
    from: localISO(new Date(year, 0, 1, 12)),
    to: localISO(new Date(year, 11, 31, 12)),
  }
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
 * El ranking se decide por victorias; el % de victorias y las partidas desempatan.
 */
export function computeCharacterStats(data: AppData, range?: DateRange): CharacterStats[] {
  const finished = getFinishedGames(data, range)
  const charactersById = new Map(data.characters.map((character) => [character.id, character]))
  const entriesByCharacter = new Map<string, CharacterGameEntry[]>()

  // Partidas totales de todos los tiempos por personaje (para desempatar).
  const overallGamesByCharacter = new Map<string, number>()
  const allFinished = range ? getFinishedGames(data) : finished
  for (const game of allFinished) {
    for (const player of game.players) {
      overallGamesByCharacter.set(
        player.character_id,
        (overallGamesByCharacter.get(player.character_id) ?? 0) + 1,
      )
    }
  }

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
      overallGames: overallGamesByCharacter.get(character.id) ?? 0,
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

export interface RankedStat {
  row: CharacterStats
  /** Puesto único y consecutivo: 1, 2, 3… */
  rank: number
}

/**
 * Ranking: más victorias en el periodo. Si hay empate, se favorece a quien
 * lleve más partidas jugadas en total (todas las fechas); si persiste,
 * orden alfabético. Solo entran personajes con partidas en el periodo.
 * Los puestos nunca se repiten.
 */
export function getRanking(stats: CharacterStats[]): CharacterStats[] {
  return stats
    .filter((item) => item.games > 0)
    .slice()
    .sort(
      (a, b) =>
        b.wins - a.wins ||
        b.overallGames - a.overallGames ||
        a.character.name.localeCompare(b.character.name, 'es'),
    )
}

/** Asigna puestos únicos y consecutivos (1º, 2º, 3º…) sin empates repetidos. */
export function withRankingPositions(ranking: CharacterStats[]): RankedStat[] {
  return ranking.map((row, index) => ({ row, rank: index + 1 }))
}

export function buildEvolution(history: CharacterGameEntry[]): EvolutionPoint[] {
  let cumulative = 0
  let winsCumulative = 0
  return history.map((entry, index) => {
    cumulative += entry.position
    if (entry.position === 1) winsCumulative += 1
    return {
      index: index + 1,
      date: entry.game.played_on,
      gameId: entry.game.id,
      position: entry.position,
      cumulative,
      winsCumulative,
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
