import { useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { photoUrl } from '../../lib/photos'
import type { Character } from '../../lib/types'

type AvatarSize = 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xxs: 'h-6 w-6 rounded-lg text-[0.6rem]',
  xs: 'h-8 w-8 rounded-[0.65rem] text-[0.7rem]',
  sm: 'h-11 w-11 rounded-[0.95rem] text-sm',
  md: 'h-16 w-16 rounded-[1.2rem] text-xl',
  lg: 'h-24 w-24 rounded-[1.6rem] text-3xl',
  xl: 'h-32 w-32 rounded-[2rem] text-5xl',
}

interface AvatarProps {
  character: Pick<Character, 'name' | 'photo_path'>
  size?: AvatarSize
  /** Color de la ficha en la partida; si no se pasa, usa el degradado de marca. */
  colorHex?: string | null
  className?: string
  /** Texto alternativo; por defecto vacío porque el nombre va al lado. */
  alt?: string
  /** Si es true, aplica filtro grayscale a la imagen (para personajes inactivos). */
  inactive?: boolean
}

function initialOf(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '?'
  const first = Array.from(trimmed)[0] ?? '?'
  return first.toLocaleUpperCase('es')
}

export function Avatar({ character, size = 'md', colorHex, className, alt = '', inactive = false }: AvatarProps) {
  const src = photoUrl(character.photo_path)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  const showImage = Boolean(src) && !failed
  const startColor = colorHex || '#6c69ff'

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]',
        SIZE_CLASSES[size],
        className,
      )}
      style={{
        background: `radial-gradient(circle at 28% 18%, rgba(255,255,255,0.24), transparent 46%), linear-gradient(150deg, ${startColor} 0%, #121838 118%)`,
      }}
    >
      {showImage ? (
        <img
          src={src ?? undefined}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={cn('h-full w-full object-cover', inactive && 'grayscale-[75%] opacity-60')}
          onError={() => setFailed(true)}
        />
      ) : (
        <>
          <span
            aria-hidden="true"
            className="absolute -right-2 -bottom-3 h-1/2 w-1/2 rounded-full border border-white/15 bg-white/10"
          />
          <span
            aria-hidden="true"
            className="absolute -top-3 -left-2 h-1/3 w-1/3 rounded-full bg-white/10 blur-[1px]"
          />
          <span className="font-display relative font-bold leading-none text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
            {initialOf(character.name)}
          </span>
        </>
      )}
    </span>
  )
}
