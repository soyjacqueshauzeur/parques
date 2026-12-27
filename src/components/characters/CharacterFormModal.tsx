import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Check, ImageOff, LoaderCircle, Save, Search } from 'lucide-react'
import { toast } from 'sonner'
import { CHARACTER_PHOTOS } from '../../generated/characterPhotos'
import { useAppData } from '../../hooks/useAppData'
import { createCharacter, updateCharacter } from '../../lib/api'
import { cn } from '../../lib/cn'
import { photoUrl } from '../../lib/photos'
import { APP_DATA_KEY } from '../../lib/queryClient'
import type { Character } from '../../lib/types'
import { Avatar } from '../ui/Avatar'
import { Modal } from '../ui/Modal'

interface CharacterFormModalProps {
  open: boolean
  character: Character | null
  onClose: () => void
}

export function CharacterFormModal({ open, character, onClose }: CharacterFormModalProps) {
  const queryClient = useQueryClient()
  const { data } = useAppData()

  const [name, setName] = useState('')
  const [photoPath, setPhotoPath] = useState<string | null>(null)
  const [isActive, setIsActive] = useState(true)
  const [photoQuery, setPhotoQuery] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName(character?.name ?? '')
    setPhotoPath(character?.photo_path ?? null)
    setIsActive(character?.is_active ?? true)
    setPhotoQuery('')
    setFormError(null)
  }, [open, character])

  const filteredPhotos = useMemo(() => {
    const query = photoQuery.trim().toLowerCase()
    if (!query) return CHARACTER_PHOTOS
    return CHARACTER_PHOTOS.filter(
      (photo) => photo.name.toLowerCase().includes(query) || photo.file.toLowerCase().includes(query),
    )
  }, [photoQuery])

  const isEditing = Boolean(character)
  const trimmedName = name.trim()

  const nameError = useMemo(() => {
    if (!trimmedName) return 'El nombre es obligatorio.'
    if (trimmedName.length > 40) return 'Usa 40 caracteres como máximo.'
    const duplicate = (data?.characters ?? []).some(
      (item) =>
        item.id !== character?.id && item.name.trim().toLocaleLowerCase('es') === trimmedName.toLocaleLowerCase('es'),
    )
    if (duplicate) return 'Ya existe un personaje con ese nombre.'
    return null
  }, [trimmedName, data, character])

  const mutation = useMutation({
    mutationFn: async () => {
      if (nameError) throw new Error(nameError)
      if (character) {
        return updateCharacter(character.id, {
          name: trimmedName,
          photo_path: photoPath,
          is_active: isActive,
        })
      }
      return createCharacter({ name: trimmedName, photo_path: photoPath })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
      toast.success(isEditing ? 'Personaje actualizado.' : 'Personaje creado.')
      onClose()
    },
    onError: (error) => {
      setFormError(error instanceof Error ? error.message : 'No se pudo guardar el personaje.')
    },
  })

  const previewCharacter: Pick<Character, 'name' | 'photo_path'> = {
    name: trimmedName || 'Nuevo',
    photo_path: photoPath,
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar personaje' : 'Nuevo personaje'}
      description={
        isEditing
          ? 'Cambia el nombre, la foto o el estado del personaje. Su historial y acumulados se conservan.'
          : 'Agrega una ficha nueva a la familia. Podrás asignarle una foto del repositorio.'
      }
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
            disabled={Boolean(nameError) || mutation.isPending}
            onClick={() => {
              setFormError(null)
              mutation.mutate()
            }}
          >
            {mutation.isPending ? (
              <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <Save size={16} aria-hidden="true" />
            )}
            {isEditing ? 'Guardar cambios' : 'Crear personaje'}
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex shrink-0 flex-col items-center gap-2">
            <Avatar character={previewCharacter} size="lg" />
            <span className="text-[0.65rem] font-semibold text-fog">Vista previa</span>
          </div>

          <div className="min-w-0 flex-1 space-y-4">
            <div>
              <label htmlFor="character-name" className="label">
                Nombre
              </label>
              <input
                id="character-name"
                type="text"
                className="field"
                placeholder="Ej.: Mamá, Tío Luis, Ana…"
                maxLength={40}
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={nameError && name.length > 0 ? 'true' : undefined}
                aria-describedby="character-name-help"
                disabled={mutation.isPending}
                autoComplete="off"
              />
              <p
                id="character-name-help"
                className={cn('mt-1.5 text-xs', nameError && name.length > 0 ? 'text-parques-red' : 'text-fog')}
              >
                {nameError && name.length > 0
                  ? nameError
                  : `${trimmedName.length}/40 caracteres. Debe ser único entre los personajes.`}
              </p>
            </div>

            {isEditing ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3">
                <div>
                  <p className="text-sm font-semibold text-cream">Disponible para jugar</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-fog">
                    Si lo desactivas, se archiva: no aparece en la mesa pero conserva su ficha e historial.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isActive}
                  aria-label="Disponible para jugar"
                  onClick={() => setIsActive((value) => !value)}
                  disabled={mutation.isPending}
                  className={cn(
                    'relative h-7 w-12 shrink-0 rounded-full border transition',
                    isActive ? 'border-parques-green/50 bg-parques-green/70' : 'border-white/15 bg-white/10',
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
                      isActive ? 'left-[1.55rem]' : 'left-0.5',
                    )}
                  />
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <section>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-cream">Foto del personaje</h3>
              <p className="mt-0.5 text-xs text-fog">
                Elige una imagen de <code className="text-mist">public/characters</code> o deja el avatar con inicial.
              </p>
            </div>
            {CHARACTER_PHOTOS.length > 6 ? (
              <div className="relative">
                <Search
                  size={14}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fog"
                />
                <input
                  type="search"
                  className="field min-h-9 w-44 py-1.5 pl-8 text-xs"
                  placeholder="Buscar foto…"
                  value={photoQuery}
                  onChange={(event) => setPhotoQuery(event.target.value)}
                  aria-label="Buscar foto"
                />
              </div>
            ) : null}
          </div>

          {CHARACTER_PHOTOS.length === 0 ? (
            <div className="panel-inset flex items-start gap-3 px-4 py-4 text-sm text-mist">
              <ImageOff size={18} className="mt-0.5 shrink-0 text-fog" aria-hidden="true" />
              <div>
                <p className="font-semibold text-cream">Todavía no hay fotos en el repositorio</p>
                <p className="mt-1 text-xs leading-relaxed text-fog">
                  Cuando envíes las fotos, se optimizarán en <code className="text-mist">public/characters</code> y
                  aparecerán aquí para asignarlas. Mientras tanto se usa el avatar con la inicial.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                aria-pressed={photoPath === null}
                onClick={() => setPhotoPath(null)}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-2xl border p-2.5 text-center transition',
                  photoPath === null
                    ? 'border-brand-300/70 bg-brand-500/15'
                    : 'border-white/[0.08] bg-white/[0.025] hover:border-white/20',
                )}
              >
                <span className="grid h-20 w-full place-items-center rounded-xl border border-dashed border-white/15 bg-night-950/45 text-fog">
                  <ImageOff size={20} aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-cream">Sin foto</span>
              </button>

              {filteredPhotos.map((photo) => {
                const selected = photoPath === photo.path
                const src = photoUrl(photo.path)
                return (
                  <button
                    key={photo.file}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPhotoPath(photo.path)}
                    className={cn(
                      'group relative flex flex-col items-center gap-2 overflow-hidden rounded-2xl border p-2.5 text-center transition',
                      selected
                        ? 'border-brand-300/70 bg-brand-500/15'
                        : 'border-white/[0.08] bg-white/[0.025] hover:border-white/20',
                    )}
                  >
                    <span className="relative block h-20 w-full overflow-hidden rounded-xl bg-night-950/45">
                      <img
                        src={src ?? undefined}
                        alt={photo.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      {selected ? (
                        <span className="absolute top-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-brand-500 text-white shadow">
                          <Check size={13} strokeWidth={3} aria-hidden="true" />
                        </span>
                      ) : null}
                    </span>
                    <span className="w-full truncate text-xs font-semibold text-cream">{photo.name}</span>
                  </button>
                )
              })}
            </div>
          )}

          {CHARACTER_PHOTOS.length > 0 && filteredPhotos.length === 0 ? (
            <p className="mt-3 text-xs text-fog">No hay fotos que coincidan con “{photoQuery}”.</p>
          ) : null}
        </section>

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
