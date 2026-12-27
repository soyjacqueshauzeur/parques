import { Check, UsersRound } from 'lucide-react'
import { cn } from '../../lib/cn'
import { getColor, PARQUES_COLORS } from '../../lib/colors'
import type { Character, ColorKey, SelectedPlayer } from '../../lib/types'
import { Avatar } from '../ui/Avatar'

interface ColorAssignmentsProps {
  selected: SelectedPlayer[]
  characters: Character[]
  onChange: (characterId: string, color: ColorKey) => void
  compact?: boolean
}

/**
 * Asigna un color de la paleta de Parqués a cada personaje seleccionado.
 * Un color ocupado por otro personaje de la misma partida queda deshabilitado.
 */
export function ColorAssignments({ selected, characters, onChange, compact = false }: ColorAssignmentsProps) {
  const characterById = new Map(characters.map((character) => [character.id, character]))

  if (selected.length === 0) {
    return (
      <div className="panel-inset flex items-center gap-3 px-4 py-4 text-sm text-mist">
        <UsersRound size={18} className="shrink-0 text-fog" aria-hidden="true" />
        Elige al menos dos personajes para repartir los colores.
      </div>
    )
  }

  return (
    <div className={cn('space-y-2', compact && 'space-y-1.5')}>
      {selected.map(({ characterId, color }) => {
        const character = characterById.get(characterId)
        if (!character) return null
        const current = getColor(color)

        return (
          <div
            key={characterId}
            className={cn(
              'panel-inset flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between',
              compact ? 'px-3 py-2.5' : 'px-3 py-2.5',
            )}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar character={character} size="xs" colorHex={current.hex} />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-semibold text-cream">{character.name}</p>
                <p className="text-[0.68rem] font-semibold" style={{ color: current.ink }}>
                  {current.label}
                </p>
              </div>
            </div>

            <div
              role="radiogroup"
              aria-label={`Color de ${character.name}`}
              className="flex flex-wrap items-center gap-1.5 sm:justify-end"
            >
              {PARQUES_COLORS.map((option) => {
                const takenBy = selected.find(
                  (item) => item.color === option.key && item.characterId !== characterId,
                )
                const takenByName = takenBy ? characterById.get(takenBy.characterId)?.name : null
                const checked = option.key === color
                const disabled = Boolean(takenBy)

                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    aria-label={
                      disabled
                        ? `${option.label}, ocupado por ${takenByName ?? 'otro personaje'}`
                        : option.label
                    }
                    title={disabled ? `${option.label} · ocupado por ${takenByName ?? 'otro personaje'}` : option.label}
                    disabled={disabled}
                    onClick={() => onChange(characterId, option.key)}
                    className={cn(
                      'grid h-8 w-8 place-items-center rounded-full border transition',
                      disabled && 'cursor-not-allowed opacity-20 saturate-50',
                      checked
                        ? 'scale-105 border-white/90 ring-2 ring-white/35 ring-offset-2 ring-offset-[#080c20]'
                        : 'border-white/15 hover:scale-110 hover:border-white/50',
                    )}
                    style={{ background: option.hex }}
                  >
                    {checked ? (
                      <Check size={15} strokeWidth={3.2} className="text-night-950" aria-hidden="true" />
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
