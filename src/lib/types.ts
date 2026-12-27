export type ColorKey =
  | 'amarillo'
  | 'azul'
  | 'rojo'
  | 'verde'
  | 'naranja'
  | 'morado'
  | 'rosa'
  | 'cian'

export type GameStatus = 'in_progress' | 'finished'

export interface Character {
  id: string
  name: string
  photo_path: string | null
  is_active: boolean
  last_played_at: string | null
  created_at: string
  updated_at: string
}

export interface Game {
  id: string
  played_on: string
  status: GameStatus
  started_at: string
  finished_at: string | null
  created_at: string
  updated_at: string
}

export interface GamePlayer {
  id: string
  game_id: string
  character_id: string
  color: ColorKey
  position: number | null
  created_at: string
}

export interface AppData {
  characters: Character[]
  games: Game[]
  gamePlayers: GamePlayer[]
}

export interface SelectedPlayer {
  characterId: string
}

export interface PlayerResultInput {
  player_id: string
  position: number
}

export interface StartPlayerInput {
  character_id: string
  color: ColorKey
}
