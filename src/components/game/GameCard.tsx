import { CalendarDays, Pencil, Trash2, UsersRound } from 'lucide-react'
import { cn } from '../../lib/cn'
import { characterOrFallback } from '../../lib/characters'
import { getColor } from '../../lib/colors'
import { capitalize, formatGameDate, pluralize } from '../../lib/format'
import type { Character } from '../../lib/types'
import type { GameWithPlayers } from '../../lib/metrics'
import { Avatar } from '../ui/Avatar'
import { ColorBadge, PositionBadge } from '../ui/Badges'

interface GameCardProps {
  game: GameWithPlayers
  charactersById: Map<string, Character>
  onEdit?: (game: GameWithPlayers) => void
  onDelete?: (game: GameWithPlayers) => void
  hideDate?: boolean
  className?: string
}

export function GameCard({ game, charactersById, onEdit, onDelete, hideDate = false, className }: GameCardProps) {
  const players = game.players.slice().sort((a, b) => a.position - b.position)

  return (
    <article className={cn('panel-inset overflow-hidden', className)}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-3.5 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          {!hideDate ? (
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-cream">
              <CalendarDays size={15} className="shrink-0 text-brand-300" aria-hidden="true" />
              <span className="truncate">{capitalize(formatGameDate(game.played_on, 'long'))}</span>
            </span>
          ) : (
            <span className="text-sm font-semibold text-cream">Resultados</span>
          )}
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.035] px-2.5 py-1 text-[0.68rem] font-semibold text-mist">
            <UsersRound size={12} aria-hidden="true" />
            {players.length} {pluralize(players.length, 'jugador', 'jugadores')}
          </span>
        </div>

        {onEdit || onDelete ? (
          <div className="flex items-center gap-1.5">
            {onEdit ? (
              <button
                type="button"
                className="icon-button h-8 w-8 rounded-[0.7rem]"
                onClick={() => onEdit(game)}
                aria-label={`Editar partida del ${formatGameDate(game.played_on, 'short')}`}
                title="Editar fecha y puestos"
              >
                <Pencil size={14} aria-hidden="true" />
              </button>
            ) : null}
            {onDelete ? (
              <button
                type="button"
                className="icon-button h-8 w-8 rounded-[0.7rem] hover:border-parques-red/40 hover:bg-parques-red/10 hover:text-parques-red"
                onClick={() => onDelete(game)}
                aria-label={`Eliminar partida del ${formatGameDate(game.played_on, 'short')}`}
                title="Eliminar partida"
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </header>

      <ol className="space-y-1.5 p-3 sm:p-3.5">
        {players.map((player) => {
          const character = characterOrFallback(player.character_id, charactersById)
          const info = getColor(player.color)
          const winner = player.position === 1
          return (
            <li
              key={player.id}
              className={cn(
                'flex items-center gap-2.5 rounded-xl border px-2.5 py-2',
                winner
                  ? 'border-parques-yellow/25 bg-parques-yellow/[0.055]'
                  : 'border-white/[0.055] bg-white/[0.025]',
              )}
            >
              <PositionBadge position={player.position} size="sm" />
              <Avatar character={character} size="xs" colorHex={info.hex} />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-cream">{character.name}</span>
              {winner ? (
                <span className="hidden shrink-0 rounded-full border border-parques-yellow/30 bg-parques-yellow/10 px-2 py-0.5 text-[0.62rem] font-bold tracking-wide text-parques-yellow uppercase sm:inline">
                  Ganó
                </span>
              ) : null}
              <ColorBadge color={player.color} size="sm" className="shrink-0" />
            </li>
          )
        })}
      </ol>
    </article>
  )
}
