import type { CSSProperties } from 'react'
import { Check, Plus } from 'lucide-react'
import { cn } from '../../lib/cn'
import { getColor } from '../../lib/colors'
import type { Character, SelectedPlayer } from '../../lib/types'
import { Avatar } from '../ui/Avatar'
import { ColorBadge } from '../ui/Badges'

interface PlayerPickerProps {
  characters: Character[]
  selected: SelectedPlayer[]
  onToggle: (characterId: string) => void
  max?: number
  variant?: 'grid' | 'compact'
}

/**
 * Selector de personajes. En variante "grid" son tarjetas grandes con foto;
 * en "compact" son filas pequeñas para modales.
 */
export function PlayerPicker({ characters, selected, onToggle, max = 8, variant = 'grid' }: PlayerPickerProps) {
  const selectedById = new Map(selected.map((item) => [item.characterId, item.color]))

  if (variant === 'compact') {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {characters.map((character) => {
          const colorKey = selectedById.get(character.id)
          const info = colorKey ? getColor(colorKey) : null
          return (
            <button
              key={character.id}
              type="button"
              aria-pressed={Boolean(colorKey)}
              disabled={!colorKey && selected.length >= max}
              onClick={() => onToggle(character.id)}
              className={cn(
                'flex min-w-0 items-center gap-2.5 rounded-2xl border px-2.5 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-35',
                colorKey
                  ? 'bg-white/[0.065]'
                  : 'border-white/[0.08] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]',
              )}
              style={
                colorKey && info
                  ? { borderColor: `${info.hex}aa`, boxShadow: `inset 0 0 24px -16px ${info.hex}` }
                  : undefined
              }
            >
              <Avatar character={character} size="sm" colorHex={info?.hex} />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-sm font-semibold text-cream">{character.name}</span>
                <span
                  className="block text-[0.65rem] font-semibold"
                  style={info ? { color: info.ink } : undefined}
                >
                  {info ? info.label : 'Elegir'}
                </span>
              </span>
              {colorKey && info ? (
                <Check size={15} className="shrink-0" style={{ color: info.ink }} aria-hidden="true" />
              ) : (
                <Plus size={15} className="shrink-0 text-fog" aria-hidden="true" />
              )}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
      {characters.map((character, index) => {
        const colorKey = selectedById.get(character.id)
        const info = colorKey ? getColor(colorKey) : null
        const blocked = !colorKey && selected.length >= max
        return (
          <button
            key={character.id}
            type="button"
            aria-pressed={Boolean(colorKey)}
            aria-label={
              colorKey
                ? `${character.name}, seleccionado con color ${info?.label}. Toca para quitar.`
                : `${character.name}, sin seleccionar. Toca para agregar a la partida.`
            }
            disabled={blocked}
            onClick={() => onToggle(character.id)}
            className="character-card animate-rise group"
            style={
              {
                '--chip-color': info?.hex,
                animationDelay: `${Math.min(index * 45, 360)}ms`,
              } as CSSProperties
            }
          >
            <div className="relative aspect-[5/6] w-full overflow-hidden">
              <Avatar
                character={character}
                size="xl"
                colorHex={info?.hex}
                className="h-full w-full rounded-none border-0 transition duration-500 group-hover:scale-[1.035]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/25 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 px-3 pb-2.5">
                <p className="font-display truncate text-[0.95rem] leading-tight font-semibold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
                  {character.name}
                </p>
              </div>
              {colorKey && info ? (
                <span
                  className="absolute top-2.5 right-2.5 grid h-7 w-7 place-items-center rounded-full border border-white/25 shadow-[0_8px_18px_-6px_rgba(0,0,0,0.8)]"
                  style={{ background: info.hex }}
                >
                  <Check size={15} strokeWidth={3.2} className="text-night-950" aria-hidden="true" />
                </span>
              ) : (
                <span className="absolute top-2.5 right-2.5 grid h-7 w-7 place-items-center rounded-full border border-white/15 bg-night-950/55 text-cream opacity-0 backdrop-blur-md transition group-hover:opacity-100">
                  <Plus size={15} aria-hidden="true" />
                </span>
              )}
            </div>
            <div className="flex h-10 items-center justify-between gap-2 px-3">
              {colorKey ? (
                <ColorBadge color={colorKey} size="sm" />
              ) : (
                <span className="text-[0.68rem] font-medium text-fog">
                  {blocked ? 'Máximo 8 en mesa' : 'Toca para elegir'}
                </span>
              )}
            </div>
          </button>
        )
      })}
    </div>
  )
}
