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
      toast.success(updated.is_active ? 'Personaje reactivado.' : 'Personaje archivado. Su historial se conserva.')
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
        <span className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-mist">
          {archivedCount} {pluralize(archivedCount, 'archivado', 'archivados')}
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
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {data.characters.map((character, index) => {
            const stats = statsById.get(character.id)
            const games = stats?.games ?? 0
            const hasHistory = referencedIds.has(character.id)
            const isArchiving = archiveMutation.isPending && archiveMutation.variables?.id === character.id

            return (
              <article
                key={character.id}
                className={cn(
                  'panel-soft animate-rise flex flex-col p-4 transition hover:border-white/[0.16]',
                  !character.is_active && 'bg-night-950/35',
                )}
                style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
              >
                <div className="flex items-start gap-3">
                  <Link
                    to={`/personajes/${character.id}`}
                    className="shrink-0 rounded-[1.2rem] transition hover:brightness-110"
                    aria-label={`Ver ficha de ${character.name}`}
                  >
                    <Avatar
                      character={character}
                      size="md"
                      colorHex={character.is_active ? '#6c69ff' : '#4b5575'}
                      className={cn(!character.is_active && 'opacity-80 grayscale-[25%]')}
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/personajes/${character.id}`}
                      className="font-display block truncate text-lg leading-tight font-semibold tracking-tight text-cream transition hover:text-white"
                    >
                      {character.name}
                    </Link>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <span
                        className={cn(
                          'rounded-full border px-2 py-0.5 text-[0.6rem] font-bold tracking-wide uppercase',
                          character.is_active
                            ? 'border-parques-green/25 bg-parques-green/10 text-parques-green'
                            : 'border-white/10 bg-white/[0.04] text-fog',
                        )}
                      >
                        {character.is_active ? 'Activo' : 'Archivado'}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[0.6rem] font-semibold text-fog">
                        {character.photo_path ? (
                          'Con foto'
                        ) : (
                          <>
                            <ImageOff size={10} aria-hidden="true" /> Avatar
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="icon-button h-8 w-8 rounded-[0.7rem]"
                    onClick={() => openEdit(character)}
                    aria-label={`Editar ${character.name}`}
                    title="Editar nombre, foto o estado"
                  >
                    <Pencil size={14} aria-hidden="true" />
                  </button>
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-xl border border-white/[0.055] bg-white/[0.025] px-1 py-2">
                    <dd className="font-display tabular text-lg leading-none font-bold text-cream">{games}</dd>
                    <dt className="mt-1 text-[0.6rem] font-semibold text-fog">
                      {pluralize(games, 'Partida', 'Partidas')}
                    </dt>
                  </div>
                  <div className="rounded-xl border border-white/[0.055] bg-white/[0.025] px-1 py-2">
                    <dd className="font-display tabular text-lg leading-none font-bold text-cream">
                      {stats?.totalPositions ?? 0}
                    </dd>
                    <dt className="mt-1 text-[0.6rem] font-semibold text-fog">Suma</dt>
                  </div>
                  <div className="rounded-xl border border-white/[0.055] bg-white/[0.025] px-1 py-2">
                    <dd className="font-display tabular text-lg leading-none font-bold text-cream">
                      {stats?.wins ?? 0}
                    </dd>
                    <dt className="mt-1 text-[0.6rem] font-semibold text-fog">
                      {pluralize(stats?.wins ?? 0, 'Victoria', 'Victorias')}
                    </dt>
                  </div>
                </dl>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                  <Link
                    to={`/personajes/${character.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-300 transition hover:text-brand-200"
                  >
                    Ver ficha
                    <ArrowRight size={13} aria-hidden="true" />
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
                      className="btn btn-ghost btn-sm px-2.5 text-[0.7rem]"
                      onClick={() => archiveMutation.mutate(character)}
                      disabled={isArchiving}
                      aria-label={character.is_active ? `Archivar ${character.name}` : `Reactivar ${character.name}`}
                      title={
                        character.is_active
                          ? 'Archivar: no aparece en la mesa, conserva su historial'
                          : 'Reactivar para jugar'
                      }
                    >
                      {character.is_active ? (
                        <>
                          <Archive size={14} aria-hidden="true" />
                          Archivar
                        </>
                      ) : (
                        <>
                          <ArchiveRestore size={14} aria-hidden="true" />
                          Reactivar
                        </>
                      )}
                    </button>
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
            ? `Se borrará la ficha de ${deletingCharacter.name}. Solo es posible porque todavía no tiene partidas registradas; si ya jugó, archívalo para conservar su historial.`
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
