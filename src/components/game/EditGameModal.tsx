import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, LoaderCircle, Save } from 'lucide-react'
import { toast } from 'sonner'
import { updateFinishedGame } from '../../lib/api'
import { characterOrFallback } from '../../lib/characters'
import { getColor } from '../../lib/colors'
import { formatGameDate, ordinal } from '../../lib/format'
import type { GameWithPlayers } from '../../lib/metrics'
import { APP_DATA_KEY } from '../../lib/queryClient'
import type { Character } from '../../lib/types'
import { Avatar } from '../ui/Avatar'
import { ColorBadge } from '../ui/Badges'
import { Modal } from '../ui/Modal'

interface EditGameModalProps {
  open: boolean
  game: GameWithPlayers | null
  charactersById: Map<string, Character>
  onClose: () => void
}

export function EditGameModal({ open, game, charactersById, onClose }: EditGameModalProps) {
  const queryClient = useQueryClient()
  const [playedOn, setPlayedOn] = useState('')
  const [positions, setPositions] = useState<Record<string, number>>({})
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !game) return
    setPlayedOn(game.played_on)
    setPositions(Object.fromEntries(game.players.map((player) => [player.id, player.position])))
    setFormError(null)
  }, [open, game])

  const mutation = useMutation({
    mutationFn: async () => {
      if (!game) throw new Error('No hay partida para editar.')
      if (!playedOn) throw new Error('La fecha del juego es obligatoria.')
      const results = game.players.map((player) => ({
        player_id: player.id,
        position: positions[player.id] ?? 0,
      }))
      if (results.some((result) => !result.position)) {
        throw new Error('Todos los participantes deben tener un puesto.')
      }
      return updateFinishedGame(game.id, playedOn, results)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
      toast.success('Partida actualizada.')
      onClose()
    },
    onError: (error) => {
      setFormError(error instanceof Error ? error.message : 'No se pudo actualizar la partida.')
    },
  })

  if (!game) return null

  const players = game.players.slice().sort((a, b) => (positions[a.id] ?? a.position) - (positions[b.id] ?? b.position))
  const count = players.length

  const changePosition = (playerId: string, nextPosition: number) => {
    setPositions((previous) => {
      const previousPosition = previous[playerId]
      const swapped = Object.keys(previous).find(
        (otherId) => otherId !== playerId && previous[otherId] === nextPosition,
      )
      const next = { ...previous, [playerId]: nextPosition }
      if (swapped) next[swapped] = previousPosition
      return next
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Editar partida"
      description={`Corrige la fecha o el orden de llegada del ${formatGameDate(game.played_on, 'long')}.`}
      dismissible={!mutation.isPending}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={mutation.isPending}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !playedOn}
          >
            {mutation.isPending ? (
              <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <Save size={16} aria-hidden="true" />
            )}
            Guardar cambios
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <label htmlFor="edit-played-on" className="label">
            Fecha del juego
          </label>
          <input
            id="edit-played-on"
            type="date"
            className="field"
            value={playedOn}
            onChange={(event) => setPlayedOn(event.target.value)}
            disabled={mutation.isPending}
          />
        </div>

        <div>
          <p className="label mb-2">Orden de llegada</p>
          <div className="space-y-2">
            {players.map((player) => {
              const character = characterOrFallback(player.character_id, charactersById)
              const info = getColor(player.color)
              const position = positions[player.id] ?? player.position
              return (
                <div
                  key={player.id}
                  className="panel-inset flex items-center gap-2.5 px-3 py-2.5"
                >
                  <Avatar character={character} size="xs" colorHex={info.hex} />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-sm font-semibold text-cream">{character.name}</p>
                    <ColorBadge color={player.color} size="sm" className="mt-1" />
                  </div>
                  <label htmlFor={`position-${player.id}`} className="sr-only">
                    Puesto de {character.name}
                  </label>
                  <select
                    id={`position-${player.id}`}
                    className="field min-h-10 w-[7.5rem] shrink-0 py-1.5 pr-8 pl-3 text-sm font-semibold"
                    value={position}
                    onChange={(event) => changePosition(player.id, Number(event.target.value))}
                    disabled={mutation.isPending}
                  >
                    {Array.from({ length: count }, (_, index) => index + 1).map((value) => (
                      <option key={value} value={value}>
                        {ordinal(value)} puesto
                      </option>
                    ))}
                  </select>
                </div>
              )
            })}
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-fog">
            Si eliges un puesto ocupado, los dos personajes intercambian posiciones. Para cambiar quiénes
            jugaron, elimina la partida y vuelve a registrarla.
          </p>
        </div>

        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-parques-red/30 bg-parques-red/10 px-3.5 py-3 text-sm font-medium text-[#ffc2c8]"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}
      </div>
    </Modal>
  )
}
