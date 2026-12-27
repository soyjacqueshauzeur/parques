import { AuthRequiredError } from '@neon/neon-js'
import { isNeonConfigured, neon } from './neon'
import type {
  AppData,
  Character,
  Game,
  GamePlayer,
  PlayerResultInput,
  StartPlayerInput,
} from './types'

interface ApiErrorShape {
  message?: string
  code?: string
  details?: string
  hint?: string
}

interface ApiResult<T> {
  data: T | null
  error: ApiErrorShape | null
}

export const UNAUTHORIZED_EVENT = 'parques:unauthorized'

function notifyUnauthorized() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
}

function isAuthFailure(error: unknown): boolean {
  return (
    error instanceof AuthRequiredError ||
    (typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      (error as { name?: string }).name === 'AuthRequiredError')
  )
}

function toError(error: ApiErrorShape | null, fallback: string): Error {
  if (!error) return new Error(fallback)
  if (['PGRST301', 'PGRST302', 'PGRST303'].includes(error.code ?? '')) {
    notifyUnauthorized()
    return new Error('Tu sesión expiró. Vuelve a iniciar sesión.')
  }
  if (error.code === '23505') {
    if ((error.message ?? '').includes('characters_name_unique')) {
      return new Error('Ya existe un personaje con ese nombre. Elige otro.')
    }
    return new Error('Ya existe un registro con esos datos.')
  }
  if (error.code === '23503') {
    return new Error('No se puede eliminar porque tiene partidas asociadas. Archívalo en su lugar.')
  }
  return new Error(error.message || fallback)
}

async function run<T>(operation: () => Promise<ApiResult<T>>, fallback: string): Promise<T> {
  if (!isNeonConfigured) throw new Error('Neon no está configurado en este entorno.')
  try {
    const { data, error } = await operation()
    if (error) throw toError(error, fallback)
    if (data === null || data === undefined) throw new Error(fallback)
    return data
  } catch (error) {
    if (isAuthFailure(error)) {
      notifyUnauthorized()
      throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.')
    }
    throw error instanceof Error ? error : new Error(fallback)
  }
}

/** La operación no devuelve filas (DELETE/UPDATE sin select). */
async function runVoid(operation: () => Promise<ApiResult<unknown>>, fallback: string): Promise<void> {
  if (!isNeonConfigured) throw new Error('Neon no está configurado en este entorno.')
  try {
    const { error } = await operation()
    if (error) throw toError(error, fallback)
  } catch (error) {
    if (isAuthFailure(error)) {
      notifyUnauthorized()
      throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.')
    }
    throw error instanceof Error ? error : new Error(fallback)
  }
}

export async function fetchAppData(): Promise<AppData> {
  // Marcar como inactivos los personajes que no juegan en 7 días
  await runVoid(
    () => neon.rpc('deactivate_stale_characters') as never,
    'No se pudieron actualizar los personajes inactivos.',
  ).catch(() => {
    // Silenciar errores si la función no existe aún
  })

  const [characters, games, gamePlayers] = await Promise.all([
    run<Character[]>(
      () =>
        neon
          .from('characters')
          .select('*')
          .order('is_active', { ascending: false })
          .order('last_played_at', { ascending: false, nullsFirst: false })
          .order('created_at', { ascending: true }) as never,
      'No se pudieron cargar los personajes.',
    ),
    run<Game[]>(
      () =>
        neon
          .from('games')
          .select('*')
          .order('played_on', { ascending: false })
          .order('started_at', { ascending: false }) as never,
      'No se pudieron cargar las partidas.',
    ),
    run<GamePlayer[]>(
      () => neon.from('game_players').select('*') as never,
      'No se pudieron cargar los participantes.',
    ),
  ])

  return {
    // Activos primero (el que jugó más recientemente va arriba) y luego los
    // inactivos; dentro de cada grupo se conserva el orden de creación.
    characters: characters.slice().sort(
      (a, b) =>
        Number(b.is_active) - Number(a.is_active) ||
        (b.last_played_at ?? '').localeCompare(a.last_played_at ?? '') ||
        a.created_at.localeCompare(b.created_at) ||
        a.name.localeCompare(b.name, 'es', { numeric: true }),
    ),
    games,
    gamePlayers,
  }
}

export async function startGame(playedOn: string, players: StartPlayerInput[]): Promise<string> {
  return run<string>(
    () => neon.rpc('start_game', { p_played_on: playedOn, p_players: players }) as never,
    'No se pudo iniciar la partida.',
  )
}

export async function finishGame(gameId: string, results: PlayerResultInput[]): Promise<string> {
  return run<string>(
    () => neon.rpc('finish_game', { p_game_id: gameId, p_results: results }) as never,
    'No se pudo finalizar la partida.',
  )
}

export async function updateFinishedGame(
  gameId: string,
  playedOn: string,
  results: PlayerResultInput[],
): Promise<string> {
  return run<string>(
    () =>
      neon.rpc('update_finished_game', {
        p_game_id: gameId,
        p_played_on: playedOn,
        p_results: results,
      }) as never,
    'No se pudo actualizar la partida.',
  )
}

export async function recordFinishedGame(
  playedOn: string,
  players: Array<StartPlayerInput & { position: number }>,
): Promise<string> {
  return run<string>(
    () => neon.rpc('record_finished_game', { p_played_on: playedOn, p_players: players }) as never,
    'No se pudo registrar la partida.',
  )
}

export async function deleteGame(gameId: string): Promise<void> {
  await runVoid(
    () => neon.from('games').delete().eq('id', gameId) as never,
    'No se pudo eliminar la partida.',
  )
}

export async function cancelGame(gameId: string): Promise<void> {
  await runVoid(
    () => neon.rpc('cancel_game', { p_game_id: gameId }) as never,
    'No se pudo cancelar la partida.',
  )
}

export async function createCharacter(input: { name: string; photo_path: string | null }): Promise<Character> {
  return run<Character>(
    () =>
      neon
        .from('characters')
        .insert({ name: input.name.trim(), photo_path: input.photo_path })
        .select('*')
        .single() as never,
    'No se pudo crear el personaje.',
  )
}

export async function updateCharacter(
  id: string,
  patch: Partial<Pick<Character, 'name' | 'photo_path' | 'is_active'>>,
): Promise<Character> {
  const cleanPatch: Partial<Pick<Character, 'name' | 'photo_path' | 'is_active' | 'last_played_at'>> =
    { ...patch }
  if (typeof cleanPatch.name === 'string') cleanPatch.name = cleanPatch.name.trim()
  // Al reactivar manualmente un personaje se renueva su fecha para que la
  // regla de inactividad de 7 días no lo desactive de inmediato.
  if (cleanPatch.is_active === true) cleanPatch.last_played_at = new Date().toISOString()
  return run<Character>(
    () =>
      neon.from('characters').update(cleanPatch).eq('id', id).select('*').single() as never,
    'No se pudo actualizar el personaje.',
  )
}

export async function deleteCharacter(id: string): Promise<void> {
  await runVoid(
    () => neon.from('characters').delete().eq('id', id) as never,
    'No se pudo eliminar el personaje.',
  )
}
