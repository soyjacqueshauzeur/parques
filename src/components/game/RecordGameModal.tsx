import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CalendarPlus, CheckCircle2, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useAppData } from '../../hooks/useAppData'
import { recordFinishedGame } from '../../lib/api'
import { firstAvailableColor } from '../../lib/colors'
import { MAX_PLAYERS, MIN_PLAYERS } from '../../lib/metrics'
import { APP_DATA_KEY } from '../../lib/queryClient'
import type { ColorKey, SelectedPlayer } from '../../lib/types'
import { ColorAssignments } from './ColorAssignments'
import { PlayerPicker } from './PlayerPicker'
import { PositionAssigner, type AssignablePlayer } from './PositionAssigner'
import { Modal } from '../ui/Modal'

interface RecordGameModalProps {
  open: boolean
  defaultDate: string
  onClose: () => void
  onCreated?: (playedOn: string) => void
}

export function RecordGameModal({ open, defaultDate, onClose, onCreated }: RecordGameModalProps) {
  const queryClient = useQueryClient()
  const { data } = useAppData()
  const activeCharacters = useMemo(
    () => (data?.characters ?? []).filter((character) => character.is_active),
    [data],
  )
  const characterById = useMemo(
    () => new Map(activeCharacters.map((character) => [character.id, character])),
    [activeCharacters],
  )

  const [playedOn, setPlayedOn] = useState(defaultDate)
  const [selected, setSelected] = useState<SelectedPlayer[]>([])
  const [order, setOrder] = useState<string[]>([])
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setPlayedOn(defaultDate)
    setSelected([])
    setOrder([])
    setFormError(null)
  }, [open, defaultDate])

  const toggleCharacter = (characterId: string) => {
    if (selected.some((item) => item.characterId === characterId)) {
      setSelected((previous) => previous.filter((item) => item.characterId !== characterId))
      setOrder((currentOrder) => currentOrder.filter((id) => id !== characterId))
      return
    }
    if (selected.length >= MAX_PLAYERS) return
    const color = firstAvailableColor(selected.map((item) => item.color))
    if (!color) return
    setSelected((previous) => [...previous, { characterId, color }])
  }

  const changeColor = (characterId: string, color: ColorKey) => {
    setSelected((previous) =>
      previous.map((item) => (item.characterId === characterId ? { ...item, color } : item)),
    )
  }

  const assignablePlayers: AssignablePlayer[] = selected.flatMap((item) => {
    const character = characterById.get(item.characterId)
    return character ? [{ id: item.characterId, character, color: item.color }] : []
  })

  const colorsValid = new Set(selected.map((item) => item.color)).size === selected.length
  const countValid = selected.length >= MIN_PLAYERS && selected.length <= MAX_PLAYERS
  const orderValid = order.length === selected.length && selected.length > 0
  const canSubmit = Boolean(playedOn) && countValid && colorsValid && orderValid

  let statusHint = 'Elige entre 2 y 8 personajes y asígnales un puesto a todos.'
  if (selected.length > 0 && !countValid) {
    statusHint = `Elige al menos ${MIN_PLAYERS} personajes para jugar.`
  } else if (countValid && !orderValid) {
    const missing = selected.length - order.length
    statusHint = `Faltan ${missing} ${missing === 1 ? 'puesto por asignar' : 'puestos por asignar'}: toca a los personajes en orden de llegada.`
  } else if (canSubmit) {
    statusHint = 'Todo listo: la partida quedará guardada como finalizada.'
  }

  const mutation = useMutation({
    mutationFn: async () => {
      if (!playedOn) throw new Error('La fecha del juego es obligatoria.')
      if (!countValid) throw new Error(`Elige entre ${MIN_PLAYERS} y ${MAX_PLAYERS} personajes.`)
      if (!colorsValid) throw new Error('Cada personaje debe tener un color distinto.')
      if (!orderValid) throw new Error('Asigna un puesto único a cada participante.')
      const players = selected.map((item) => ({
        character_id: item.characterId,
        color: item.color,
        position: order.indexOf(item.characterId) + 1,
      }))
      return recordFinishedGame(playedOn, players)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
      toast.success('Partida agregada al historial.')
      onCreated?.(playedOn)
      onClose()
    },
    onError: (error) => {
      setFormError(error instanceof Error ? error.message : 'No se pudo registrar la partida.')
    },
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Agregar partida manual"
      description="Registra una partida que ya se jugó en otra fecha. Después podrás editarla o eliminarla desde el historial."
      size="lg"
      dismissible={!mutation.isPending}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={mutation.isPending}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setFormError(null)
              mutation.mutate()
            }}
            disabled={!canSubmit || mutation.isPending}
          >
            {mutation.isPending ? (
              <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <CalendarPlus size={16} aria-hidden="true" />
            )}
            Guardar partida
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <div>
          <label htmlFor="record-played-on" className="label">
            Fecha del juego
          </label>
          <input
            id="record-played-on"
            type="date"
            className="field max-w-xs"
            value={playedOn}
            onChange={(event) => setPlayedOn(event.target.value)}
            disabled={mutation.isPending}
          />
        </div>

        <section>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-cream">Personajes que jugaron</h3>
            <span className="tabular text-xs font-semibold text-fog">
              {selected.length}/{MAX_PLAYERS}
            </span>
          </div>
          {activeCharacters.length === 0 ? (
            <p className="panel-inset px-4 py-4 text-sm text-mist">
              No hay personajes activos. Crea o reactiva personajes en la sección Personajes.
            </p>
          ) : (
            <PlayerPicker
              characters={activeCharacters}
              selected={selected}
              onToggle={toggleCharacter}
              max={MAX_PLAYERS}
              variant="compact"
            />
          )}
        </section>

        {selected.length > 0 ? (
          <>
            <section>
              <h3 className="font-display mb-2.5 text-base font-semibold text-cream">Colores</h3>
              <ColorAssignments
                selected={selected}
                characters={activeCharacters}
                onChange={changeColor}
                compact
              />
            </section>

            <section>
              <h3 className="font-display mb-2.5 text-base font-semibold text-cream">Puestos</h3>
              <PositionAssigner players={assignablePlayers} order={order} onOrderChange={setOrder} compact />
            </section>
          </>
        ) : null}

        <div
          role="status"
          className={
            canSubmit
              ? 'flex items-start gap-2.5 rounded-2xl border border-parques-green/25 bg-parques-green/10 px-3.5 py-3 text-sm font-medium text-[#b5f5da]'
              : 'flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3 text-sm text-mist'
          }
        >
          {canSubmit ? (
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <CalendarPlus size={17} className="mt-0.5 shrink-0 text-fog" aria-hidden="true" />
          )}
          <span>{statusHint}</span>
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
