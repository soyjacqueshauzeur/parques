import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CalendarPlus, FilterX, History, Search, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { EditGameModal } from '../components/game/EditGameModal'
import { GameCard } from '../components/game/GameCard'
import { RecordGameModal } from '../components/game/RecordGameModal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { ErrorState } from '../components/ui/States'
import { useAppData } from '../hooks/useAppData'
import { deleteGame } from '../lib/api'
import { formatGameDate, pluralize, todayISO } from '../lib/format'
import { getFinishedGames, isDateInRange, type GameWithPlayers } from '../lib/metrics'
import { APP_DATA_KEY } from '../lib/queryClient'

const PAGE_SIZE = 15

export function HistoryPage() {
  const { data, isPending, error, refetch } = useAppData()
  const queryClient = useQueryClient()

  const [characterFilter, setCharacterFilter] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [recordOpen, setRecordOpen] = useState(false)
  const [editingGame, setEditingGame] = useState<GameWithPlayers | null>(null)
  const [deletingGame, setDeletingGame] = useState<GameWithPlayers | null>(null)

  const deleteMutation = useMutation({
    mutationFn: (gameId: string) => deleteGame(gameId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
      toast.success('Partida eliminada. El ranking ya está actualizado.')
      setDeletingGame(null)
    },
    onError: (mutationError) => {
      toast.error(mutationError instanceof Error ? mutationError.message : 'No se pudo eliminar la partida.')
    },
  })

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [characterFilter, from, to])

  const charactersById = useMemo(
    () => new Map((data?.characters ?? []).map((character) => [character.id, character])),
    [data],
  )

  const allFinished = useMemo(() => (data ? getFinishedGames(data) : []), [data])

  const filteredGames = useMemo(() => {
    const range = { from: from || undefined, to: to || undefined }
    return allFinished.filter((game) => {
      if (!isDateInRange(game.played_on, range)) return false
      if (characterFilter !== 'all' && !game.players.some((player) => player.character_id === characterFilter)) {
        return false
      }
      return true
    })
  }, [allFinished, characterFilter, from, to])

  const hasFilters = characterFilter !== 'all' || Boolean(from) || Boolean(to)

  if (isPending) {
    return (
      <div className="space-y-5">
        <div className="h-28 animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="h-20 animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="h-56 animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="h-56 animate-pulse rounded-3xl bg-white/[0.04]" />
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
  }

  const clearFilters = () => {
    setCharacterFilter('all')
    setFrom('')
    setTo('')
  }

  const visibleGames = filteredGames.slice(0, visibleCount)

  return (
    <>
      <PageHeader
        eyebrow="Historial"
        title="Todas las noches, en orden."
        description="Cada partida finalizada con su fecha, participantes, colores y puestos. Puedes corregir la fecha o los puestos, o eliminar un registro."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setRecordOpen(true)}>
            <CalendarPlus size={17} aria-hidden="true" />
            Agregar partida
          </button>
        }
      />

      <div className="panel-soft mb-5 p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)_minmax(0,0.85fr)]">
            <div>
              <label htmlFor="history-character" className="mb-1.5 flex items-center gap-1.5 text-[0.66rem] font-bold tracking-[0.15em] text-fog uppercase">
                <Search size={12} aria-hidden="true" />
                Personaje
              </label>
              <select
                id="history-character"
                className="field min-h-10 py-2 text-sm"
                value={characterFilter}
                onChange={(event) => setCharacterFilter(event.target.value)}
              >
                <option value="all">Todos los personajes</option>
                {data.characters.map((character) => (
                  <option key={character.id} value={character.id}>
                    {character.name}
                    {character.is_active ? '' : ' (archivado)'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="history-from" className="mb-1.5 block text-[0.66rem] font-bold tracking-[0.15em] text-fog uppercase">
                Desde
              </label>
              <input
                id="history-from"
                type="date"
                className="field min-h-10 py-2 text-sm"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="history-to" className="mb-1.5 block text-[0.66rem] font-bold tracking-[0.15em] text-fog uppercase">
                Hasta
              </label>
              <input
                id="history-to"
                type="date"
                className="field min-h-10 py-2 text-sm"
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 lg:justify-end">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-mist">
              <SlidersHorizontal size={14} className="text-brand-300" aria-hidden="true" />
              {filteredGames.length} {pluralize(filteredGames.length, 'partida', 'partidas')}
              {hasFilters ? ' con los filtros' : ' en total'}
            </span>
            {hasFilters ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                <FilterX size={14} aria-hidden="true" />
                Limpiar
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {allFinished.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={History}
            title="Aún no hay partidas en el historial"
            description="Inicia una partida en la mesa o agrega manualmente una que ya se haya jugado. Aquí quedará todo lo que pase en la casa."
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Link to="/mesa" className="btn btn-primary">
                  Ir a la mesa
                </Link>
                <button type="button" className="btn btn-secondary" onClick={() => setRecordOpen(true)}>
                  <CalendarPlus size={16} aria-hidden="true" />
                  Agregar partida
                </button>
              </div>
            }
          />
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={FilterX}
            title="No hay partidas con estos filtros"
            description="Prueba con otro personaje u otro rango de fechas, o limpia los filtros para ver todo el historial."
            action={
              <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                <FilterX size={16} aria-hidden="true" />
                Limpiar filtros
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {visibleGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                charactersById={charactersById}
                onEdit={(item) => setEditingGame(item)}
                onDelete={(item) => setDeletingGame(item)}
              />
            ))}
          </div>

          {visibleCount < filteredGames.length ? (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                Mostrar más partidas ({filteredGames.length - visibleCount} restantes)
              </button>
            </div>
          ) : null}
        </>
      )}

      <RecordGameModal
        open={recordOpen}
        defaultDate={todayISO()}
        onClose={() => setRecordOpen(false)}
        onCreated={() => {
          clearFilters()
          setVisibleCount(PAGE_SIZE)
        }}
      />

      <EditGameModal
        open={Boolean(editingGame)}
        game={editingGame}
        charactersById={charactersById}
        onClose={() => setEditingGame(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingGame)}
        title="¿Eliminar esta partida?"
        message={
          deletingGame
            ? `Se borrará la partida del ${formatGameDate(deletingGame.played_on, 'long')} con sus ${deletingGame.players.length} participantes y puestos. El ranking y las estadísticas se recalcularán; esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Eliminar partida"
        cancelLabel="Conservar"
        tone="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deletingGame) deleteMutation.mutate(deletingGame.id)
        }}
        onClose={() => setDeletingGame(null)}
      />
    </>
  )
}
