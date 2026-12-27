import { CheckCircle2, Plus, RotateCcw, Undo2 } from 'lucide-react'
import { cn } from '../../lib/cn'
import { getColor } from '../../lib/colors'
import { ordinal } from '../../lib/format'
import type { Character, ColorKey } from '../../lib/types'
import { Avatar } from '../ui/Avatar'
import { PositionBadge } from '../ui/Badges'

export interface AssignablePlayer {
  id: string
  character: Character
  color: ColorKey
}

interface PositionAssignerProps {
  players: AssignablePlayer[]
  order: string[]
  onOrderChange: (order: string[]) => void
  compact?: boolean
}

/**
 * Asigna puestos tocando a los personajes en orden de llegada a la meta.
 * `order[0]` es el 1º, `order[1]` el 2º, etc. Se puede deshacer o reiniciar.
 */
export function PositionAssigner({ players, order, onOrderChange, compact = false }: PositionAssignerProps) {
  const validOrder = order.filter((id) => players.some((player) => player.id === id))
  const allAssigned = players.length > 0 && validOrder.length === players.length

  const assign = (playerId: string) => {
    if (validOrder.includes(playerId) || validOrder.length >= players.length) return
    onOrderChange([...validOrder, playerId])
  }

  const undo = () => onOrderChange(validOrder.slice(0, -1))
  const reset = () => onOrderChange([])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className={cn(
            'inline-flex items-center gap-2 text-xs font-medium',
            allAssigned ? 'text-parques-green' : 'text-mist',
          )}
          aria-live="polite"
        >
          {allAssigned ? (
            <>
              <CheckCircle2 size={15} aria-hidden="true" />
              Orden completo: {validOrder.length} de {players.length} puestos.
            </>
          ) : (
            <>
              Toca a los personajes en el orden en que llegaron a la meta.
              <span className="tabular text-fog">
                ({validOrder.length}/{players.length})
              </span>
            </>
          )}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={undo}
            disabled={validOrder.length === 0}
          >
            <Undo2 size={14} aria-hidden="true" />
            Deshacer
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={reset}
            disabled={validOrder.length === 0}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reiniciar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {players.map((player) => {
          const index = validOrder.indexOf(player.id)
          const assigned = index >= 0
          const position = assigned ? index + 1 : null
          const info = getColor(player.color)

          return (
            <button
              key={player.id}
              type="button"
              disabled={assigned}
              onClick={() => assign(player.id)}
              aria-label={
                assigned
                  ? `${player.character.name}: puesto ${ordinal(position ?? 0)}`
                  : `${player.character.name}: sin puesto. Toca para asignar el puesto ${validOrder.length + 1}º.`
              }
              className={cn(
                'relative flex flex-col items-center rounded-2xl border px-3 pt-4 pb-3 text-center transition',
                assigned
                  ? 'cursor-default border-white/10 bg-white/[0.055]'
                  : 'border-white/[0.09] bg-night-950/45 hover:-translate-y-0.5 hover:border-brand-400/55 hover:bg-white/[0.055] active:translate-y-0',
              )}
              style={
                assigned
                  ? { borderColor: `${info.hex}77`, boxShadow: `inset 0 0 36px -24px ${info.hex}` }
                  : undefined
              }
            >
              {position ? (
                <PositionBadge position={position} size={compact ? 'sm' : 'md'} className="absolute top-2 right-2" />
              ) : (
                <span className="absolute top-2.5 right-2.5 grid h-6 w-6 place-items-center rounded-full border border-dashed border-white/20 text-fog">
                  <Plus size={12} aria-hidden="true" />
                </span>
              )}
              <Avatar
                character={player.character}
                size={compact ? 'sm' : 'md'}
                colorHex={info.hex}
                className={assigned ? 'ring-2 ring-white/15' : undefined}
              />
              <p className="font-display mt-2 w-full truncate text-sm font-semibold text-cream">
                {player.character.name}
              </p>
              <p className="mt-0.5 text-[0.65rem] font-semibold" style={{ color: info.ink }}>
                {position ? `Puesto ${ordinal(position)}` : info.label}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}
