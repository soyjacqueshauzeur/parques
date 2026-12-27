import { Link } from 'react-router-dom'
import { ArrowRight, History } from 'lucide-react'
import { cn } from '../../lib/cn'
import { getColor } from '../../lib/colors'
import { formatGameDate, ordinal } from '../../lib/format'
import type { Character, ColorKey } from '../../lib/types'
import { Avatar } from '../ui/Avatar'
import { ColorBadge, PositionBadge } from '../ui/Badges'
import { Modal } from '../ui/Modal'

export interface ResultRow {
  character: Character
  color: ColorKey
  position: number
}

interface GameResultDialogProps {
  open: boolean
  playedOn: string
  results: ResultRow[]
  onClose: () => void
  onNewGame?: () => void
}

export function GameResultDialog({ open, playedOn, results, onClose, onNewGame }: GameResultDialogProps) {
  const sorted = results.slice().sort((a, b) => a.position - b.position)
  const podium = sorted.filter((row) => row.position <= 3)
  const rest = sorted.filter((row) => row.position > 3)
  const first = podium.find((row) => row.position === 1)
  const second = podium.find((row) => row.position === 2)
  const third = podium.find((row) => row.position === 3)

  const podiumOrder = [second, first, third].filter((row): row is ResultRow => Boolean(row))

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="¡Partida guardada!"
      description={`Resultados del ${formatGameDate(playedOn, 'long')}.`}
      footer={
        <>
          <Link to="/historial" className="btn btn-secondary" onClick={onClose}>
            <History size={16} aria-hidden="true" />
            Ver historial
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onClose()
              onNewGame?.()
            }}
          >
            Nueva partida
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </>
      }
    >
      <div className="rounded-3xl border border-white/[0.07] bg-night-950/35 p-4 sm:p-5">
        <div className="flex items-end justify-center gap-2.5 sm:gap-4">
          {podiumOrder.map((row) => {
            const info = getColor(row.color)
            const isFirst = row.position === 1
            return (
              <div
                key={row.position}
                className={cn(
                  'relative flex min-w-0 flex-1 flex-col items-center rounded-2xl border px-2 pt-4 pb-3 text-center sm:px-3',
                  isFirst
                    ? 'border-parques-yellow/40 bg-gradient-to-b from-parques-yellow/15 to-transparent pb-5'
                    : 'border-white/[0.08] bg-white/[0.035]',
                  row.position === 2 && 'mr-1',
                  row.position === 3 && 'ml-1',
                )}
                style={isFirst ? { order: 2 } : row.position === 2 ? { order: 1 } : { order: 3 }}
              >
                <PositionBadge position={row.position} size={isFirst ? 'md' : 'sm'} className="absolute -top-3 left-1/2 -translate-x-1/2" />
                <Avatar character={row.character} size={isFirst ? 'md' : 'sm'} colorHex={info.hex} />
                <p className="font-display mt-2 w-full truncate text-sm font-semibold text-cream sm:text-base">
                  {row.character.name}
                </p>
                <p className="mt-0.5 text-[0.65rem] font-semibold" style={{ color: info.ink }}>
                  {isFirst ? 'Campeón de la mesa' : `${ordinal(row.position)} puesto`}
                </p>
                <ColorBadge color={row.color} size="sm" className="mt-2 hidden sm:inline-flex" />
              </div>
            )
          })}
        </div>

        {rest.length > 0 ? (
          <div className="mt-5 space-y-1.5 border-t border-white/[0.07] pt-4">
            {rest.map((row) => {
              const info = getColor(row.color)
              return (
                <div
                  key={row.position}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2"
                >
                  <PositionBadge position={row.position} size="sm" />
                  <Avatar character={row.character} size="xs" colorHex={info.hex} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-cream">{row.character.name}</span>
                  <ColorBadge color={row.color} size="sm" />
                </div>
              )
            })}
          </div>
        ) : null}
      </div>

      <p className="mt-4 text-center text-xs text-fog">
        El ranking y las estadísticas ya incluyen esta partida. Si necesitas corregir algo, puedes editarla desde
        el historial.
      </p>
    </Modal>
  )
}
