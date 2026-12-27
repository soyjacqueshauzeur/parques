import { Check, Plus } from 'lucide-react'
import { cn } from '../../lib/cn'
import type { Character, SelectedPlayer } from '../../lib/types'
import { Avatar } from '../ui/Avatar'

interface PlayerPickerProps {
  characters: Character[]
  selected: SelectedPlayer[]
  onToggle: (characterId: string) => void
  max?: number
}

/**
 * Selector compacto de personajes para el modal de partida manual.
 * Los inactivos aparecen en gris pero también se pueden seleccionar.
 * En la mesa principal se usa el roster completo con estadísticas.
 */
export function PlayerPicker({ characters, selected, onToggle, max = 8 }: PlayerPickerProps) {
  const selectedIds = new Set(selected.map((item) => item.characterId))

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {characters.map((character) => {
        const isSelected = selectedIds.has(character.id)
        const isInactive = !character.is_active
        return (
          <button
            key={character.id}
            type="button"
            aria-pressed={isSelected}
            disabled={!isSelected && selected.length >= max}
            onClick={() => onToggle(character.id)}
            className={cn(
              'flex min-w-0 items-center gap-2.5 rounded-2xl border px-2.5 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-35',
              isSelected
                ? 'border-brand-400/60 bg-brand-500/15'
                : isInactive
                  ? 'border-white/[0.06] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]'
                  : 'border-white/[0.08] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]',
            )}
          >
            <Avatar character={character} size="sm" inactive={isInactive && !isSelected} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold text-cream">{character.name}</span>
              <span
                className={cn(
                  'block text-[0.65rem] font-semibold',
                  isSelected ? 'text-brand-200' : isInactive ? 'text-parques-red/90' : 'text-fog',
                )}
              >
                {isSelected ? 'En la partida' : isInactive ? 'Inactivo' : 'Elegir'}
              </span>
            </span>
            {isSelected ? (
              <Check size={15} className="shrink-0 text-brand-200" aria-hidden="true" />
            ) : (
              <Plus size={15} className="shrink-0 text-fog" aria-hidden="true" />
            )}
          </button>
        )
      })}
    </div>
  )
}
