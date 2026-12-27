import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight,
  CalendarDays,
  CirclePlay,
  Flag,
  ListOrdered,
  LoaderCircle,
  Sparkles,
  Trash2,
  Trophy,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ColorAssignments } from '../components/game/ColorAssignments'
import { GameResultDialog, type ResultRow } from '../components/game/GameResultDialog'
import { PlayerPicker } from '../components/game/PlayerPicker'
import { ColorBadge, LiveBadge, PositionBadge } from '../components/ui/Badges'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { ErrorState } from '../components/ui/States'
import { Avatar } from '../components/ui/Avatar'
import { useAppData } from '../hooks/useAppData'
import { deleteGame, finishGame, startGame } from '../lib/api'
import { characterOrFallback } from '../lib/characters'
import { cn } from '../lib/cn'
import { firstAvailableColor, getColor } from '../lib/colors'
import { formatGameDate, todayISO } from '../lib/format'
import {
  computeCharacterStats,
  getInProgressGame,
  getRanking,
  type CharacterStats,
  type GameWithPlayers,
} from '../lib/metrics'
import { APP_DATA_KEY } from '../lib/queryClient'
import type { Character, ColorKey, SelectedPlayer } from '../lib/types'

function shuffle<T>(array: T[]): T[] {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function SetupRail({
  selected,
  charactersById,
  ranking,
  mode = 'setup',
}: {
  selected: SelectedPlayer[]
  charactersById: Map<string, Character>
  ranking: CharacterStats[]
  mode?: 'setup' | 'inProgress'
}) {
  const podium = ranking.slice(0, 3)

  return (
    <aside className="hidden space-y-4 xl:block" aria-label="Resumen de la mesa">
      <section className="panel overflow-hidden p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display inline-flex items-center gap-2 text-base font-semibold text-cream">
            <UsersRound size={17} className="text-brand-300" aria-hidden="true" />
            En mesa
          </h2>
          <span className="tabular rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[0.68rem] font-bold text-mist">
            {selected.length}/8
          </span>
        </div>

        {selected.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-white/10 px-4 py-6 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl border border-brand-400/20 bg-brand-500/10 text-brand-300">
              <Sparkles size={18} aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-cream">La mesa está vacía</p>
            <p className="mt-1 text-xs leading-relaxed text-fog">
              Elige personajes del tablero y aquí verás quiénes juegan y con qué color.
            </p>
          </div>
        ) : (
          <>
            <ul className="mt-4 space-y-1.5">
              {selected.map((item) => {
                const character = charactersById.get(item.characterId)
                if (!character) return null
                const info = getColor(item.color)
                return (
                  <li
                    key={item.characterId}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-2"
                  >
                    <Avatar character={character} size="xs" colorHex={info.hex} />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-cream">
                      {character.name}
                    </span>
                    <ColorBadge color={item.color} size="sm" />
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 flex items-start gap-2 text-[0.7rem] leading-relaxed text-fog">
              <ListOrdered size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
              {mode === 'inProgress'
                ? 'Toca a cada personaje en orden de llegada para asignar su puesto.'
                : 'Al iniciar la partida podrás marcar el orden de llegada de cada personaje.'}
            </p>
          </>
        )}
      </section>

      <section className="panel p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display inline-flex items-center gap-2 text-base font-semibold text-cream">
            <Trophy size={17} className="text-parques-yellow" aria-hidden="true" />
            Podio actual
          </h2>
          <Link to="/ranking" className="text-[0.7rem] font-semibold text-brand-300 hover:text-brand-200">
            Ver todo
          </Link>
        </div>

        {podium.length === 0 ? (
          <p className="mt-3 text-xs leading-relaxed text-fog">
            Todavía no hay partidas finalizadas. El primer podio se arma cuando terminen la primera noche.
          </p>
        ) : (
          <ol className="mt-3 space-y-1.5">
            {podium.map((row, index) => {
              const info = getColor(row.history[row.history.length - 1]?.player.color ?? 'azul')
              return (
                <li key={row.character.id}>
                  <Link
                    to={`/personajes/${row.character.id}`}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-2 transition hover:border-white/15 hover:bg-white/[0.05]"
                  >
                    <PositionBadge position={index + 1} size="sm" />
                    <Avatar character={row.character} size="xs" colorHex={info.hex} />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-cream">
                      {row.character.name}
                    </span>
                    <span className="tabular shrink-0 text-sm font-bold text-cream">{row.totalPositions}</span>
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
        <p className="mt-3 text-[0.68rem] leading-relaxed text-fog">
          La suma de puestos más baja lidera. Desempata victorias y luego promedio.
        </p>
      </section>
    </aside>
  )
}

export function MesaPage() {
  const { data, isPending, error, refetch } = useAppData()
  const queryClient = useQueryClient()

  const [selected, setSelected] = useState<SelectedPlayer[]>([])
  const [playedOn, setPlayedOn] = useState(todayISO())
  const [winnerId, setWinnerId] = useState<string | null>(null)
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [result, setResult] = useState<{ playedOn: string; rows: ResultRow[] } | null>(null)
  const [finishError, setFinishError] = useState<string | null>(null)
  const [startError, setStartError] = useState<string | null>(null)

  const charactersById = useMemo(
    () => new Map((data?.characters ?? []).map((character) => [character.id, character])),
    [data],
  )
  const activeCharacters = useMemo(
    () => (data?.characters ?? []).filter((character) => character.is_active),
    [data],
  )
  const inProgress = useMemo(() => (data ? getInProgressGame(data) : null), [data])
  const ranking = useMemo(() => (data ? getRanking(computeCharacterStats(data)) : []), [data])

  const startMutation = useMutation({
    mutationFn: async () => {
      if (!playedOn) throw new Error('La fecha del juego es obligatoria.')
      if (selected.length < 2) throw new Error('Elige al menos dos personajes.')
      return startGame(
        playedOn,
        selected.map((item) => ({ character_id: item.characterId, color: item.color })),
      )
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
      setSelected([])
      setWinnerId(null)
      setFinishError(null)
      toast.success('Partida iniciada. ¡Que gane el mejor!')
    },
    onError: (mutationError) => {
      setStartError(mutationError instanceof Error ? mutationError.message : 'No se pudo iniciar la partida.')
    },
  })

  const finishMutation = useMutation({
    mutationFn: async () => {
      if (!inProgress) throw new Error('No hay una partida en curso.')
      if (!winnerId) throw new Error('Selecciona quién ganó la partida.')
      
      // Asignar puesto 1 al ganador, 2-N aleatorios al resto
      const nonWinners = shuffle(inProgress.players.filter((p) => p.id !== winnerId))
      const results = [
        { player_id: winnerId, position: 1 },
        ...nonWinners.map((player, idx) => ({ player_id: player.id, position: idx + 2 })),
      ]
      
      await finishGame(inProgress.id, results)
      const rows: ResultRow[] = inProgress.players
        .map((player) => ({
          character: characterOrFallback(player.character_id, charactersById),
          color: player.color,
          position: player.id === winnerId ? 1 : nonWinners.findIndex((p) => p.id === player.id) + 2,
        }))
        .sort((a, b) => a.position - b.position)
      return { playedOn: inProgress.played_on, rows }
    },
    onSuccess: async (saved) => {
      setConfirmFinishOpen(false)
      setWinnerId(null)
      setFinishError(null)
      setResult(saved)
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
    },
    onError: (mutationError) => {
      setConfirmFinishOpen(false)
      setFinishError(mutationError instanceof Error ? mutationError.message : 'No se pudo finalizar la partida.')
    },
  })

  const cancelMutation = useMutation({
    mutationFn: async () => {
      if (!inProgress) throw new Error('No hay una partida en curso.')
      await deleteGame(inProgress.id)
    },
    onSuccess: async () => {
      setCancelOpen(false)
      setWinnerId(null)
      setFinishError(null)
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
      toast.success('Partida cancelada.')
    },
    onError: (mutationError) => {
      toast.error(mutationError instanceof Error ? mutationError.message : 'No se pudo cancelar la partida.')
    },
  })

  if (isPending) {
    return (
      <div className="space-y-5">
        <div className="h-28 animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="aspect-[4/5] animate-pulse rounded-[1.35rem] bg-white/[0.045]" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
  }

  const toggleCharacter = (characterId: string) => {
    setStartError(null)
    if (selected.some((item) => item.characterId === characterId)) {
      setSelected((previous) => previous.filter((item) => item.characterId !== characterId))
      if (winnerId === characterId) setWinnerId(null)
      return
    }
    if (selected.length >= 8) {
      toast.info('Máximo 8 personajes por partida.')
      return
    }
    const color = firstAvailableColor(selected.map((item) => item.color))
    if (!color) return
    setSelected((previous) => [...previous, { characterId, color }])
  }

  const changeColor = (characterId: string, color: ColorKey) => {
    if (selected.some((item) => item.color === color && item.characterId !== characterId)) return
    setSelected((previous) =>
      previous.map((item) => (item.characterId === characterId ? { ...item, color } : item)),
    )
  }

  const clearSelection = () => {
    setSelected([])
    setStartError(null)
  }

  const selectedPlayers = selected.flatMap((item) => {
    const character = charactersById.get(item.characterId)
    return character ? [{ characterId: item.characterId, character, color: item.color }] : []
  })
  const colorsValid = new Set(selected.map((item) => item.color)).size === selected.length
  const canStart = selected.length >= 2 && selected.length <= 8 && colorsValid && Boolean(playedOn)

  let setupHint = 'Elige entre 2 y 8 personajes para comenzar.'
  if (selected.length === 1) setupHint = 'Elige al menos un personaje más.'
  else if (selected.length >= 2 && !colorsValid) setupHint = 'Cada personaje necesita un color distinto.'
  else if (selected.length >= 2 && colorsValid) {
    setupHint = `${selected.length} personajes listos para jugar.`
  }

  return (
    <>
      {inProgress ? (
        <InProgressView
          game={inProgress}
          charactersById={charactersById}
          ranking={ranking}
          winnerId={winnerId}
          onWinnerChange={setWinnerId}
          onFinish={() => {
            setFinishError(null)
            setConfirmFinishOpen(true)
          }}
          onCancel={() => setCancelOpen(true)}
          finishError={finishError}
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="min-w-0">
            <PageHeader
              eyebrow="Mesa de juego"
              title="¿Quiénes juegan hoy?"
              description="Elige de 2 a 8 personajes. Cada uno recibe un color distinto y juntos inician la partida."
            />

            <div className="panel-soft mb-5 flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-brand-400/25 bg-brand-500/10 text-brand-300">
                  <CalendarDays size={18} aria-hidden="true" />
                </span>
                <div>
                  <label htmlFor="mesa-played-on" className="mb-0.5 block text-[0.66rem] font-bold tracking-[0.16em] text-fog uppercase">
                    Fecha del juego
                  </label>
                  <input
                    id="mesa-played-on"
                    type="date"
                    className="field min-h-0 w-auto border-0 bg-transparent p-0 text-sm font-semibold focus:shadow-none"
                    value={playedOn}
                    onChange={(event) => setPlayedOn(event.target.value)}
                  />
                </div>
              </div>
              <p className="inline-flex items-center gap-2 text-xs font-medium text-mist">
                <Sparkles size={14} className="text-brand-300" aria-hidden="true" />
                Una partida nueva por cada selección
              </p>
            </div>

            {activeCharacters.length === 0 ? (
              <div className="panel">
                <EmptyState
                  icon={UsersRound}
                  title="No hay personajes activos"
                  description="Crea un personaje o reactiva uno archivado para poder armar la mesa."
                  action={
                    <Link to="/personajes" className="btn btn-primary">
                      Ir a Personajes
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  }
                />
              </div>
            ) : (
              <>
                <section aria-labelledby="mesa-personajes-title">
                  <div className="mb-3 flex items-end justify-between gap-3">
                    <div>
                      <h2 id="mesa-personajes-title" className="font-display text-xl font-semibold tracking-tight text-cream">
                        Personajes
                      </h2>
                      <p className="mt-0.5 text-xs text-fog">Toca una tarjeta para sumarla a la mesa o quitarla.</p>
                    </div>
                    <span className="tabular rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-bold text-mist">
                      {selected.length}/8 en mesa
                    </span>
                  </div>
                  <PlayerPicker
                    characters={activeCharacters}
                    selected={selected}
                    onToggle={toggleCharacter}
                    max={8}
                  />
                </section>

                <section aria-labelledby="mesa-colores-title" className="mt-6">
                  <div className="mb-3">
                    <h2 id="mesa-colores-title" className="font-display text-xl font-semibold tracking-tight text-cream">
                      Reparte los colores
                    </h2>
                    <p className="mt-0.5 text-xs text-fog">
                      El color se elige en cada partida y no puede repetirse entre los personajes en mesa.
                    </p>
                  </div>
                  <ColorAssignments
                    selected={selected}
                    characters={activeCharacters}
                    onChange={changeColor}
                  />
                </section>

                <div className="sticky bottom-[calc(4.85rem+env(safe-area-inset-bottom))] z-20 mt-6 lg:bottom-4">
                  <div className="panel sheen flex flex-col gap-3 border-brand-400/25 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-cream">{setupHint}</p>
                      {startError ? (
                        <p role="alert" className="mt-1 text-xs font-medium text-parques-red">
                          {startError}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-xs text-fog">
                          Solo puede haber una partida en curso a la vez.
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {selected.length > 0 ? (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={clearSelection}
                          disabled={startMutation.isPending}
                        >
                          Limpiar
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="btn btn-primary flex-1 sm:flex-none"
                        onClick={() => {
                          setStartError(null)
                          startMutation.mutate()
                        }}
                        disabled={!canStart || startMutation.isPending}
                      >
                        {startMutation.isPending ? (
                          <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <CirclePlay size={19} aria-hidden="true" />
                        )}
                        Partida iniciada
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <SetupRail selected={selectedPlayers} charactersById={charactersById} ranking={ranking} />
        </div>
      )}

      <ConfirmDialog
        open={confirmFinishOpen}
        title="¿Finalizar la partida?"
        message="Los puestos quedarán guardados en el historial y el ranking se actualizará al instante. Después podrás corregir la fecha o los puestos desde el historial."
        confirmLabel="Sí, finalizar"
        cancelLabel="Volver"
        tone="primary"
        loading={finishMutation.isPending}
        onConfirm={() => finishMutation.mutate()}
        onClose={() => setConfirmFinishOpen(false)}
      />

      <ConfirmDialog
        open={cancelOpen}
        title="¿Cancelar la partida en curso?"
        message="Se descartarán los personajes seleccionados y esta partida no quedará en el historial ni en las estadísticas."
        confirmLabel="Cancelar partida"
        cancelLabel="Seguir jugando"
        tone="danger"
        loading={cancelMutation.isPending}
        onConfirm={() => cancelMutation.mutate()}
        onClose={() => setCancelOpen(false)}
      />

      <GameResultDialog
        open={Boolean(result)}
        playedOn={result?.playedOn ?? todayISO()}
        results={result?.rows ?? []}
        onClose={() => setResult(null)}
      />
    </>
  )
}

function InProgressView({
  game,
  charactersById,
  ranking,
  winnerId,
  onWinnerChange,
  onFinish,
  onCancel,
  finishError,
}: {
  game: GameWithPlayers
  charactersById: Map<string, Character>
  ranking: CharacterStats[]
  winnerId: string | null
  onWinnerChange: (winnerId: string) => void
  onFinish: () => void
  onCancel: () => void
  finishError: string | null
}) {
  const players: Array<{ id: string; character: Character; color: ColorKey }> = game.players.map((player) => ({
    id: player.id,
    character: characterOrFallback(player.character_id, charactersById),
    color: player.color,
  }))
  const allAssigned = Boolean(winnerId) && players.some((player) => player.id === winnerId)

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="min-w-0">
        <PageHeader
          eyebrow="Mesa de juego"
          title="Partida en curso"
          description={`${formatGameDate(game.played_on, 'long')} · ${players.length} ${players.length === 1 ? 'personaje' : 'personajes'} en la mesa.`}
          actions={<LiveBadge />}
        />

        <div className="panel-soft mb-5 flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-parques-green/25 bg-parques-green/10 text-parques-green">
              <Flag size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-cream">Selecciona al ganador</p>
              <p className="mt-0.5 text-xs text-fog">
                La partida queda guardada como en curso: si cierras sesión, la retomas aquí mismo.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm shrink-0 text-mist hover:text-parques-red"
            onClick={onCancel}
          >
            <Trash2 size={14} aria-hidden="true" />
            Cancelar partida
          </button>
        </div>

        <div className="panel p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {players.map((player) => {
              const info = getColor(player.color)
              const isWinner = winnerId === player.id
              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => onWinnerChange(player.id)}
                  className={cn(
                    'flex flex-col items-center rounded-2xl border px-3 pt-4 pb-3 text-center transition',
                    isWinner
                      ? 'border-parques-yellow/50 bg-parques-yellow/10'
                      : 'border-white/[0.09] bg-night-950/45 hover:border-brand-400/55 hover:bg-white/[0.055]',
                  )}
                >
                  <Avatar character={player.character} size="md" colorHex={info.hex} />
                  <p className="font-display mt-2 w-full truncate text-sm font-semibold text-cream">
                    {player.character.name}
                  </p>
                  {isWinner && (
                    <Trophy size={16} className="mt-1 text-parques-yellow" aria-hidden="true" />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="sticky bottom-[calc(4.85rem+env(safe-area-inset-bottom))] z-20 mt-6 lg:bottom-4">
          <div className="panel sheen flex flex-col gap-3 border-brand-400/25 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold text-cream">
                {allAssigned
                  ? 'Ganador seleccionado. Todo listo para guardar.'
                  : 'Selecciona quién ganó la partida.'}
              </p>
              {finishError ? (
                <p role="alert" className="mt-1 text-xs font-medium text-parques-red">
                  {finishError}
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-fog">Los puestos 2º en adelante se asignan aleatoriamente.</p>
              )}
            </div>
            <button
              type="button"
              className={cn('btn btn-primary shrink-0')}
              onClick={onFinish}
              disabled={!allAssigned}
            >
              <Flag size={17} aria-hidden="true" />
              Finalizar partida
            </button>
          </div>
        </div>
      </div>

      <SetupRail
        selected={game.players.map((player) => ({ characterId: player.character_id, color: player.color }))}
        charactersById={charactersById}
        ranking={ranking}
        mode="inProgress"
      />
    </div>
  )
}
