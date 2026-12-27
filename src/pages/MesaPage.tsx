import { useMemo, useState, type CSSProperties } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArchiveRestore,
  CalendarDays,
  Check,
  CirclePlay,
  Flag,
  LoaderCircle,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { CharacterFormModal } from '../components/characters/CharacterFormModal'
import { GameResultDialog, type ResultRow } from '../components/game/GameResultDialog'
import { Avatar } from '../components/ui/Avatar'
import { LiveBadge, PositionBadge } from '../components/ui/Badges'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { ErrorState } from '../components/ui/States'
import { useAppData } from '../hooks/useAppData'
import { cancelGame, finishGame, startGame, updateCharacter } from '../lib/api'
import { characterOrFallback } from '../lib/characters'
import { cn } from '../lib/cn'
import { PARQUES_COLORS } from '../lib/colors'
import { formatGameDate, formatPercent, todayISO } from '../lib/format'
import {
  computeCharacterStats,
  getInProgressGame,
  getRanking,
  withRankingPositions,
  type CharacterStats,
  type GameWithPlayers,
} from '../lib/metrics'
import { APP_DATA_KEY } from '../lib/queryClient'
import type { Character, SelectedPlayer } from '../lib/types'

function shuffle<T>(array: T[]): T[] {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function SetupRail({
  selectedIds,
  charactersById,
  ranking,
  mode = 'setup',
}: {
  selectedIds: string[]
  charactersById: Map<string, Character>
  ranking: CharacterStats[]
  mode?: 'setup' | 'inProgress'
}) {
  const podium = withRankingPositions(ranking).slice(0, 3)

  return (
    <aside className="hidden space-y-4 xl:block" aria-label="Resumen de la partida">
      <section className="panel overflow-hidden p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display inline-flex items-center gap-2 text-base font-semibold text-cream">
            <UsersRound size={17} className="text-brand-300" aria-hidden="true" />
            En mesa
          </h2>
          <span className="tabular rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[0.68rem] font-bold text-mist">
            {selectedIds.length}/8
          </span>
        </div>

        {selectedIds.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-white/10 px-4 py-6 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl border border-brand-400/20 bg-brand-500/10 text-brand-300">
              <Sparkles size={18} aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-cream">La mesa está vacía</p>
            <p className="mt-1 text-xs leading-relaxed text-fog">
              Elige personajes activos del tablero y aquí verás quiénes van a jugar.
            </p>
          </div>
        ) : (
          <>
            <ul className="mt-4 space-y-1.5">
              {selectedIds.map((characterId) => {
                const character = charactersById.get(characterId)
                if (!character) return null
                return (
                  <li
                    key={characterId}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-2"
                  >
                    <Avatar character={character} size="xs" />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-cream">
                      {character.name}
                    </span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 flex items-start gap-2 text-[0.7rem] leading-relaxed text-fog">
              <Sparkles size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
              {mode === 'inProgress'
                ? 'Selecciona al ganador de la partida.'
                : 'Al iniciar la partida podrás seleccionar quién ganó.'}
            </p>
          </>
        )}
      </section>

      <section className="panel p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display inline-flex items-center gap-2 text-base font-semibold text-cream">
            <Trophy size={17} className="text-parques-yellow" aria-hidden="true" />
            Top 3
          </h2>
          <Link to="/" className="text-[0.7rem] font-semibold text-brand-300 hover:text-brand-200">
            Ver ranking
          </Link>
        </div>

        {podium.length === 0 ? (
          <p className="mt-3 text-xs leading-relaxed text-fog">
            Todavía no hay partidas finalizadas. El ranking se estrena con la primera noche.
          </p>
        ) : (
          <ol className="mt-3 space-y-1.5">
            {podium.map(({ row, rank }) => (
              <li key={row.character.id}>
                <Link
                  to={`/personajes/${row.character.id}`}
                  className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-2 transition hover:border-white/15 hover:bg-white/[0.05]"
                >
                  <PositionBadge position={rank} size="sm" />
                  <Avatar character={row.character} size="xs" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-cream">
                    {row.character.name}
                  </span>
                  <span className="tabular shrink-0 text-sm font-bold text-cream">{row.wins}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-[0.68rem] leading-relaxed text-fog">
          Gana quien tenga más victorias. Empate: queda arriba quien lleve más partidas jugadas en total.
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
  const [formOpen, setFormOpen] = useState(false)
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null)

  const charactersById = useMemo(
    () => new Map((data?.characters ?? []).map((character) => [character.id, character])),
    [data],
  )
  const allStats = useMemo(() => (data ? computeCharacterStats(data) : []), [data])
  const statsById = useMemo(
    () => new Map(allStats.map((item) => [item.character.id, item])),
    [allStats],
  )
  const ranking = useMemo(() => getRanking(allStats), [allStats])
  const inProgress = useMemo(() => (data ? getInProgressGame(data) : null), [data])

  const startMutation = useMutation({
    mutationFn: async () => {
      if (!playedOn) throw new Error('La fecha del juego es obligatoria.')
      if (selected.length < 2) throw new Error('Elige al menos dos personajes.')
      // Los colores se asignan al azar internamente; la app ya no los muestra.
      const colors = shuffle(PARQUES_COLORS.map((color) => color.key))
      return startGame(
        playedOn,
        selected.map((item, index) => ({
          character_id: item.characterId,
          color: colors[index],
        })),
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

      // Puesto 1 para el ganador; del 2º en adelante se reparten al azar.
      const nonWinners = shuffle(inProgress.players.filter((player) => player.id !== winnerId))
      const results = [
        { player_id: winnerId, position: 1 },
        ...nonWinners.map((player, index) => ({ player_id: player.id, position: index + 2 })),
      ]

      await finishGame(inProgress.id, results)
      const rows: ResultRow[] = inProgress.players
        .map((player) => ({
          character: characterOrFallback(player.character_id, charactersById),
          position: player.id === winnerId ? 1 : nonWinners.findIndex((item) => item.id === player.id) + 2,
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
      await cancelGame(inProgress.id)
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

  const activateMutation = useMutation({
    mutationFn: (character: Character) => updateCharacter(character.id, { is_active: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
      toast.success('Personaje activado.')
    },
    onError: (mutationError) => {
      toast.error(mutationError instanceof Error ? mutationError.message : 'No se pudo activar el personaje.')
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

  const openNew = () => {
    setEditingCharacter(null)
    setFormOpen(true)
  }

  const openEdit = (character: Character) => {
    setEditingCharacter(character)
    setFormOpen(true)
  }

  const toggleCharacter = (characterId: string) => {
    setStartError(null)
    if (!charactersById.has(characterId)) return
    if (selected.some((item) => item.characterId === characterId)) {
      setSelected((previous) => previous.filter((item) => item.characterId !== characterId))
      return
    }
    if (selected.length >= 8) {
      toast.info('Máximo 8 personajes por partida.')
      return
    }
    setSelected((previous) => [...previous, { characterId }])
  }

  const clearSelection = () => {
    setSelected([])
    setStartError(null)
  }

  // Los inactivos también se pueden seleccionar; se activan al iniciar la partida.
  const selectedIds = selected
    .map((item) => item.characterId)
    .filter((characterId) => charactersById.has(characterId))
  const activeCount = data.characters.filter((character) => character.is_active).length
  const inactiveCount = data.characters.length - activeCount
  const selectedInactiveCount = selectedIds.filter(
    (characterId) => charactersById.get(characterId)?.is_active === false,
  ).length
  const canStart = selectedIds.length >= 2 && selectedIds.length <= 8 && Boolean(playedOn)

  let setupHint = 'Elige entre 2 y 8 personajes para comenzar.'
  if (selectedIds.length === 1) {
    setupHint = 'Elige al menos un personaje más.'
  } else if (selectedIds.length >= 2) {
    setupHint = `${selectedIds.length} personajes listos para jugar.`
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
              eyebrow="Partida"
              title="¿Quiénes juegan hoy?"
              description="Elige de 2 a 8 personajes. Los inactivos están en gris y también se pueden seleccionar: al iniciar la partida quedan activos."
              actions={
                <button type="button" className="btn btn-secondary" onClick={openNew}>
                  <UserPlus size={17} aria-hidden="true" />
                  Nuevo personaje
                </button>
              }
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

            {data.characters.length === 0 ? (
              <div className="panel">
                <EmptyState
                  icon={UsersRound}
                  title="Todavía no hay personajes"
                  description="Crea el primer personaje de la familia para poder armar la partida."
                  action={
                    <button type="button" className="btn btn-primary" onClick={openNew}>
                      <UserPlus size={16} aria-hidden="true" />
                      Nuevo personaje
                    </button>
                  }
                />
              </div>
            ) : (
              <>
                <section aria-labelledby="mesa-personajes-title">
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2 id="mesa-personajes-title" className="font-display text-xl font-semibold tracking-tight text-cream">
                        Personajes
                      </h2>
                      <p className="mt-0.5 text-xs text-fog">
                        Toca un personaje para sumarlo a la partida. Los inactivos están en gris y se activan al jugar.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[0.68rem] font-semibold">
                      <span className="rounded-full border border-parques-green/25 bg-parques-green/10 px-2.5 py-1 text-parques-green">
                        {activeCount} {activeCount === 1 ? 'activo' : 'activos'}
                      </span>
                      <span className="rounded-full border border-parques-red/25 bg-parques-red/10 px-2.5 py-1 text-parques-red">
                        {inactiveCount} {inactiveCount === 1 ? 'inactivo' : 'inactivos'}
                      </span>
                      <span className="tabular rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-mist">
                        {selectedIds.length}/8 en mesa
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
                    {data.characters.map((character, index) => {
                      const stats = statsById.get(character.id)
                      const games = stats?.games ?? 0
                      const wins = stats?.wins ?? 0
                      const winRate = formatPercent(stats?.winRate ?? 0)
                      const isInactive = !character.is_active
                      const isSelected = selectedIds.includes(character.id)
                      const blocked = !isSelected && selectedIds.length >= 8
                      const isActivating =
                        activateMutation.isPending && activateMutation.variables?.id === character.id

                      return (
                        <div key={character.id} className="relative">
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            aria-label={
                              isSelected
                                ? `${character.name}, en mesa. Toca para quitar.`
                                : isInactive
                                  ? `${character.name}, inactivo. Toca para agregar a la partida.`
                                  : `${character.name}, sin seleccionar. Toca para agregar a la partida.`
                            }
                            disabled={blocked}
                            onClick={() => toggleCharacter(character.id)}
                            className={cn(
                              'character-card animate-rise w-full disabled:opacity-100',
                              blocked && 'disabled:opacity-40',
                              isInactive && 'border-white/[0.07] bg-night-950/35',
                            )}
                            style={
                              {
                                '--chip-color': isSelected ? '#8a8bff' : undefined,
                                animationDelay: `${Math.min(index * 35, 280)}ms`,
                              } as CSSProperties
                            }
                          >
                            <div className="relative aspect-square w-full overflow-hidden">
                              <Avatar
                                character={character}
                                size="xl"
                                colorHex={isInactive ? '#4b5575' : undefined}
                                inactive={isInactive}
                                className="h-full w-full rounded-none border-0 transition duration-500 group-hover:scale-[1.035]"
                              />
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/15 to-night-950/5"
                              />

                              <span
                                className={cn(
                                  'pointer-events-none absolute top-2.5 left-2.5 rounded-full border px-2 py-0.5 text-[0.58rem] font-bold tracking-wide uppercase backdrop-blur-md',
                                  isInactive
                                    ? 'border-parques-red/35 bg-night-950/65 text-parques-red'
                                    : 'border-parques-green/35 bg-night-950/65 text-parques-green',
                                )}
                              >
                                {isInactive ? 'Inactivo' : 'Activo'}
                              </span>

                              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 pr-10">
                                <p className="font-display truncate text-[1.05rem] leading-tight font-semibold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                                  {character.name}
                                </p>
                              </div>
                            </div>

                            <div className="px-2.5 pt-2 pb-2.5 sm:px-3">
                              <dl className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.06] bg-white/[0.03] px-1.5 py-2 text-center">
                                <div>
                                  <dd className="font-display tabular text-sm leading-none font-bold text-cream sm:text-base">
                                    {games}
                                  </dd>
                                  <dt className="mt-1 text-[0.55rem] font-semibold tracking-wide text-fog uppercase" title="Partidas">
                                    <span className="sm:hidden">PJ</span>
                                    <span className="hidden sm:inline">Partidas</span>
                                  </dt>
                                </div>
                                <div>
                                  <dd className="font-display tabular text-sm leading-none font-bold text-cream sm:text-base">
                                    {wins}
                                  </dd>
                                  <dt className="mt-1 text-[0.55rem] font-semibold tracking-wide text-fog uppercase" title="Victorias">
                                    <span className="sm:hidden">V</span>
                                    <span className="hidden sm:inline">Victorias</span>
                                  </dt>
                                </div>
                                <div>
                                  <dd className="font-display tabular text-sm leading-none font-bold text-cream sm:text-base">
                                    {winRate}
                                  </dd>
                                  <dt className="mt-1 text-[0.55rem] font-semibold tracking-wide text-fog uppercase" title="Porcentaje de victorias">
                                    <span className="sm:hidden">%</span>
                                    <span className="hidden sm:inline">% vict.</span>
                                  </dt>
                                </div>
                              </dl>

                              <div className="mt-2 flex h-7 items-center justify-between gap-2 px-0.5">
                                {isSelected ? (
                                  <span className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold text-brand-200">
                                    <Check size={13} strokeWidth={3} aria-hidden="true" />
                                    En mesa
                                  </span>
                                ) : isInactive ? (
                                  <span className="text-[0.68rem] font-semibold text-parques-red/90">Inactivo</span>
                                ) : (
                                  <>
                                    <span className="truncate text-[0.68rem] font-medium text-fog">
                                      {blocked ? 'Máximo 8 en mesa' : 'Toca para elegir'}
                                    </span>
                                    <Plus size={14} className="shrink-0 text-fog" aria-hidden="true" />
                                  </>
                                )}
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            className="icon-button absolute top-2 right-2 z-10 h-8 w-8 border-white/20 bg-night-950/65 text-cream backdrop-blur-md hover:bg-night-950/85"
                            onClick={() => openEdit(character)}
                            aria-label={`Editar ${character.name}`}
                            title="Editar nombre, foto o estado"
                          >
                            <Pencil size={14} aria-hidden="true" />
                          </button>

                          {isInactive && !isSelected && !blocked ? (
                            <button
                              type="button"
                              className="absolute right-2.5 bottom-2.5 z-10 inline-flex h-7 items-center gap-1 rounded-lg border border-white/20 bg-white/[0.07] px-2.5 text-[0.68rem] font-semibold text-cream transition hover:bg-white/[0.13] disabled:opacity-50"
                              onClick={() => activateMutation.mutate(character)}
                              disabled={isActivating}
                              aria-label={`Activar ${character.name}`}
                            >
                              {isActivating ? (
                                <LoaderCircle size={13} className="animate-spin" aria-hidden="true" />
                              ) : (
                                <ArchiveRestore size={13} aria-hidden="true" />
                              )}
                              Activar
                            </button>
                          ) : null}
                        </div>
                      )
                    })}
                  </div>
                </section>

                <div className="sticky bottom-[calc(4.85rem+env(safe-area-inset-bottom))] z-20 mt-6 lg:bottom-4">
                  <div className="panel sheen flex flex-col gap-3 border-brand-400/25 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-cream">{setupHint}</p>
                      {startError ? (
                        <p role="alert" className="mt-1 text-xs font-medium text-parques-red">
                          {startError}
                        </p>
                      ) : selectedInactiveCount > 0 ? (
                        <p className="mt-0.5 text-xs text-parques-yellow">
                          {selectedInactiveCount === 1
                            ? 'El personaje inactivo seleccionado se activará al iniciar la partida.'
                            : 'Los personajes inactivos seleccionados se activarán al iniciar la partida.'}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-xs text-fog">
                          Solo puede haber una partida en curso a la vez.
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {selectedIds.length > 0 ? (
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

          <SetupRail selectedIds={selectedIds} charactersById={charactersById} ranking={ranking} />
        </div>
      )}

      <ConfirmDialog
        open={confirmFinishOpen}
        title="¿Finalizar la partida?"
        message="El ganador y el resto de puestos quedarán guardados en el historial y el ranking se actualizará al instante. Después podrás corregir la fecha o los puestos desde el historial."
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

      <CharacterFormModal
        open={formOpen}
        character={editingCharacter}
        onClose={() => setFormOpen(false)}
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
  const players: Array<{ id: string; character: Character }> = game.players.map((player) => ({
    id: player.id,
    character: characterOrFallback(player.character_id, charactersById),
  }))
  const winnerSelected = Boolean(winnerId) && players.some((player) => player.id === winnerId)

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="min-w-0">
        <PageHeader
          eyebrow="Partida"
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
              const isWinner = winnerId === player.id
              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => onWinnerChange(player.id)}
                  aria-pressed={isWinner}
                  aria-label={`${player.character.name}${isWinner ? ', ganador seleccionado' : ', elegir como ganador'}`}
                  className={cn(
                    'flex flex-col items-center rounded-2xl border px-3 pt-4 pb-3 text-center transition',
                    isWinner
                      ? 'border-parques-yellow/50 bg-parques-yellow/10'
                      : 'border-white/[0.09] bg-night-950/45 hover:border-brand-400/55 hover:bg-white/[0.055]',
                  )}
                >
                  <Avatar character={player.character} size="md" />
                  <p className="font-display mt-2 w-full truncate text-sm font-semibold text-cream">
                    {player.character.name}
                  </p>
                  {isWinner ? (
                    <span className="mt-1 inline-flex items-center gap-1 text-[0.65rem] font-bold tracking-wide text-parques-yellow uppercase">
                      <Trophy size={13} aria-hidden="true" />
                      Ganador
                    </span>
                  ) : (
                    <span className="mt-1 text-[0.65rem] font-medium text-fog">Elegir</span>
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
                {winnerSelected ? 'Ganador seleccionado. Todo listo para guardar.' : 'Selecciona quién ganó la partida.'}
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
              className="btn btn-primary shrink-0"
              onClick={onFinish}
              disabled={!winnerSelected}
            >
              <Flag size={17} aria-hidden="true" />
              Finalizar partida
            </button>
          </div>
        </div>
      </div>

      <SetupRail
        selectedIds={game.players.map((player) => player.character_id)}
        charactersById={charactersById}
        ranking={ranking}
        mode="inProgress"
      />
    </div>
  )
}
