import { cn } from '../../lib/cn'

interface ParquesMarkProps {
  className?: string
  /** Tamaño total del isotipo en píxeles. */
  size?: number
}

/** Isotipo de cuatro fichas de Parqués alrededor de un punto central. */
export function ParquesMark({ className, size = 40 }: ParquesMarkProps) {
  const tile = Math.round(size * 0.4)
  const radius = Math.max(5, Math.round(size * 0.17))
  const gap = Math.round(size * 0.08)
  const center = Math.round(size * 0.16)

  return (
    <span
      aria-hidden="true"
      className={cn('relative inline-grid shrink-0 place-items-center', className)}
      style={{ width: size, height: size, gridTemplateColumns: `${tile}px ${tile}px`, gap }}
    >
      <span
        className="block"
        style={{ width: tile, height: tile, borderRadius: radius, background: 'linear-gradient(145deg,#ffd873,#f6b93b)' }}
      />
      <span
        className="block"
        style={{ width: tile, height: tile, borderRadius: radius, background: 'linear-gradient(145deg,#75adff,#3d7bf0)' }}
      />
      <span
        className="block"
        style={{ width: tile, height: tile, borderRadius: radius, background: 'linear-gradient(145deg,#ff8a95,#ea4f60)' }}
      />
      <span
        className="block"
        style={{ width: tile, height: tile, borderRadius: radius, background: 'linear-gradient(145deg,#6de3b1,#2fb97d)' }}
      />
      <span
        className="absolute rounded-full bg-cream shadow-[0_0_16px_rgba(245,241,230,0.55)]"
        style={{ width: center, height: center }}
      />
    </span>
  )
}

/** Tira decorativa de fichas de colores, usada como motivo de "camino de Parqués". */
export function ParquesTileStrip({ className, tiles = 12 }: { className?: string; tiles?: number }) {
  const palette = ['#f6c453', '#4f8ff7', '#f05d6c', '#3fcb8e', '#f59e57', '#a47bfa', '#f27bb5', '#3dd6e8']
  return (
    <span aria-hidden="true" className={cn('inline-flex items-center gap-1.5', className)}>
      {Array.from({ length: tiles }, (_, index) => (
        <span
          key={index}
          className="block h-2.5 w-2.5 rounded-[0.3rem]"
          style={{ background: palette[index % palette.length], opacity: 0.9 - (index % 3) * 0.18 }}
        />
      ))}
    </span>
  )
}
