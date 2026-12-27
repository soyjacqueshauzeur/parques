import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  ImageOff,
  Pencil,
  Trash2,
  UserPlus,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { CharacterFormModal } from '../components/characters/CharacterFormModal'
import { Avatar } from '../components/ui/Avatar'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { ErrorState } from '../components/ui/States'
import { useAppData } from '../hooks/useAppData'
import { deleteCharacter, updateCharacter } from '../lib/api'
import { cn } from '../lib/cn'
import { pluralize } from '../lib/format'
import { computeCharacterStats } from '../lib/metrics'
import { APP_DATA_KEY } from '../lib/queryClient'
import type { Character } from '../lib/types'

export function CharactersPage() {
  const { data, isPending, error, refetch } = useAppData()
  const queryClient = useQueryClient()

  const [formOpen, setFormOpen] = useState(false)
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null)
  const [deletingCharacter, setDeletingCharacter] = useState<Character | null>(null)

  const statsById = useMemo(() => {
    if (!data) return new Map()
    return new Map(computeCharacterStats(data).map((item) => [item.character.id, item]))
  }, [data])

  const referencedIds = useMemo(
    () => new Set((data?.gamePlayers ?? []).map((player) => player.character_id)),
    [data],
  )

  const archiveMutation = useMutation({
    mutationFn: (character: Character) =>
      updateCharacter(character.id, { is_active: !character.is_active }),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
      toast.success(updated.is_active ? 'Personaje activado.' : 'Personaje inactivo. Su historial se conserva.')
    },
    onError: (mutationError) => {
      toast.error(mutationError instanceof Error ? mutationError.message : 'No se pudo actualizar el personaje.')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (characterId: string) => deleteCharacter(characterId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
      toast.success('Personaje eliminado.')
      setDeletingCharacter(null)
    },
    onError: (mutationError) => {
      toast.error(mutationError instanceof Error ? mutationError.message : 'No se pudo eliminar el personaje.')
    },
  })

  if (isPending) {
    return (
      <div className="space-y-5">
        <div className="h-28 animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-52 animate-pulse rounded-3xl bg-white/[0.045]" />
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

  const activeCount = data.characters.filter((character) => character.is_active).length
  const archivedCount = data.characters.length - activeCount
  const withPhoto = data.characters.filter((character) => Boolean(character.photo_path)).length

  return (
    <>
      <PageHeader
        eyebrow="Personajes"
        title="La familia en el tablero."
        description="Cada ficha es un personaje y jugador a la vez. Cambia nombres, asigna fotos del repositorio o archiva fichas sin perder su historial."
        actions={
          <button type="button" className="btn btn-primary" onClick={openNew}>
            <UserPlus size={17} aria-hidden="true" />
            Nuevo personaje
          </button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className="rounded-full border border-parques-green/25 bg-parques-green/10 px-3 py-1.5 text-parques-green">
          {activeCount} {pluralize(activeCount, 'activo', 'activos')}
        </span>
        <span className="rounded-full border border-parques-red/25 bg-parques-red/10 px-3 py-1.5 text-parques-red">
          {archivedCount} {pluralize(archivedCount, 'inactivo', 'inactivos')}
        </span>
        <span className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-mist">
          {withPhoto} con foto · {data.characters.length - withPhoto} con avatar
        </span>
      </div>

      {data.characters.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={UsersRound}
            title="Todavía no hay personajes"
            description="Crea la primera ficha de la familia para poder seleccionar personajes en la mesa."
            action={
              <button type="button" className="btn btn-primary" onClick={openNew}>
                <UserPlus size={16} aria-hidden="true" />
                Nuevo personaje
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {data.characters.map((character, index) => {
            const stats = statsById.get(character.id)
            const games = stats?.games ?? 0
            const hasHistory = referencedIds.has(character.id)
            const isArchiving = archiveMutation.isPending && archiveMutation.variables?.id === character.id

            return (
              <article
                key={character.id}
                className={cn(
                  'panel-soft animate-rise group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:border-white/[0.2]',
                  !character.is_active && 'bg-night-950/35',
                )}
                style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
              >
                {/* Foto grande del personaje */}
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-night-950/60 sm:aspect-square">
                  <Link
                    to={`/personajes/${character.id}`}
                    className="block h-full w-full"
                    aria-label={`Ver ficha de ${character.name}`}
                  >
                    <Avatar
                      character={character}
                      size="xl"
                      colorHex={character.is_active ? '#6c69ff' : '#4b5575'}
                      className={cn(
                        'h-full w-full rounded-none border-0 transition duration-500 group-hover:scale-[1.035]',
                        !character.is_active && 'opacity-60 grayscale-[75%]',
                      )}
                    />
                  </Link>

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/20 to-night-950/10"
                  />

                  <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-[0.62rem] font-bold tracking-wide uppercase backdrop-blur-md',
                        character.is_active
                          ? 'border-parques-green/35 bg-night-950/65 text-parques-green'
                          : 'border-parques-red/35 bg-night-950/65 text-parques-red',
                      )}
                    >
                      {character.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-night-950/60 px-2.5 py-1 text-[0.62rem] font-semibold text-cream/85 backdrop-blur-md">
                      {character.photo_path ? (
                        'Con foto'
                      ) : (
                        <>
                          <ImageOff size={11} aria-hidden="true" /> Avatar
                        </>
                      )}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="icon-button absolute top-3 right-3 h-9 w-9 border-white/20 bg-night-950/65 text-cream backdrop-blur-md hover:bg-night-950/85"
                    onClick={() => openEdit(character)}
                    aria-label={`Editar ${character.name}`}
                    title="Editar nombre, foto o estado"
                  >
                    <Pencil size={15} aria-hidden="true" />
                  </button>

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4">
                    <h2 className="font-display truncate text-[1.65rem] leading-none font-bold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                      {character.name}
                    </h2>
                  </div>
                </div>

                {/* Estadísticas y acciones */}
                <div className="flex flex-1 flex-col p-3 sm:p-4">
                  <dl className="flex items-center justify-around gap-1 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-2 py-2.5 sm:grid sm:grid-cols-3 sm:gap-2 sm:text-center">
                    <div className="flex flex-col items-center sm:block">
                      <dd className="font-display tabular text-lg leading-none font-bold text-cream sm:text-xl">{games}</dd>
                      <dt className="mt-1 text-[0.55rem] font-semibold tracking-wide text-fog uppercase sm:text-[0.62rem]">
                        {pluralize(games, 'Partida', 'Partidas')}
                      </dt>
                    </div>
                    <div className="flex flex-col items-center sm:block">
                      <dd className="font-display tabular text-lg leading-none font-bold text-cream sm:text-xl">
                        {stats?.totalPositions ?? 0}
                      </dd>
                      <dt className="mt-1 text-[0.55rem] font-semibold tracking-wide text-fog uppercase sm:text-[0.62rem]">Suma</dt>
                    </div>
                    <div className="flex flex-col items-center sm:block">
                      <dd className="font-display tabular text-lg leading-none font-bold text-cream sm:text-xl">
                        {stats?.wins ?? 0}
                      </dd>
                      <dt className="mt-1 text-[0.55rem] font-semibold tracking-wide text-fog uppercase sm:text-[0.62rem]">
                        {pluralize(stats?.wins ?? 0, 'Victoria', 'Victorias')}
                      </dt>
                    </div>
                  </dl>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5">
                    <Link
                      to={`/personajes/${character.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-300 transition hover:text-brand-200"
                    >
                      Ver ficha
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <div className="flex items-center gap-1.5">
                      {!hasHistory ? (
                        <button
                          type="button"
                          className="icon-button h-8 w-8 rounded-[0.7rem] hover:border-parques-red/40 hover:bg-parques-red/10 hover:text-parques-red"
                          onClick={() => setDeletingCharacter(character)}
                          aria-label={`Eliminar ${character.name}`}
                          title="Eliminar personaje (sin partidas)"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm px-2.5 text-[0.72rem]"
                        onClick={() => archiveMutation.mutate(character)}
                        disabled={isArchiving}
                        aria-label={
                          character.is_active ? `Desactivar ${character.name}` : `Activar ${character.name}`
                        }
                        title={
                          character.is_active
                            ? 'Desactivar: no aparece en la mesa, conserva su historial'
                            : 'Activar para jugar'
                        }
                      >
                        {character.is_active ? (
                          <>
                            <Archive size={14} aria-hidden="true" />
                            Desactivar
                          </>
                        ) : (
                          <>
                            <ArchiveRestore size={14} aria-hidden="true" />
                            Activar
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <p className="mt-5 text-center text-xs leading-relaxed text-fog">
        Las fotos viven en <code className="text-mist">public/characters</code>. Cuando agregues una imagen y
        ejecutes <code className="text-mist">pnpm photos:manifest</code>, estará disponible en el selector de cada
        personaje.
      </p>

      <CharacterFormModal open={formOpen} character={editingCharacter} onClose={() => setFormOpen(false)} />

      <ConfirmDialog
        open={Boolean(deletingCharacter)}
        title="¿Eliminar este personaje?"
        message={
          deletingCharacter
            ? `Se borrará la ficha de ${deletingCharacter.name}. Solo es posible porque todavía no tiene partidas registradas; si ya jugó, desactívalo para conservar su historial.`
            : ''
        }
        confirmLabel="Eliminar personaje"
        cancelLabel="Conservar"
        tone="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deletingCharacter) deleteMutation.mutate(deletingCharacter.id)
        }}
        onClose={() => setDeletingCharacter(null)}
      />
    </>
  )
}
