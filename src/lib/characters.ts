import type { Character } from './types'

/** Devuelve el personaje o una ficha mínima si ya no existe (datos históricos). */
export function characterOrFallback(id: string, charactersById: Map<string, Character>): Character {
  return (
    charactersById.get(id) ?? {
      id,
      name: 'Personaje',
      photo_path: null,
      is_active: false,
      last_played_at: null,
      created_at: '',
      updated_at: '',
    }
  )
}
