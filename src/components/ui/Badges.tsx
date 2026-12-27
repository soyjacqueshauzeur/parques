import { cn } from '../../lib/cn'
import { getColor } from '../../lib/colors'
import { ordinal } from '../../lib/format'
import type { ColorKey } from '../../lib/types'

export function ColorDot({
  color,
  size = 'md',
  className,
}: {
  color: ColorKey
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const info = getColor(color)
  const sizes = { sm: 'h-2.5 w-2.5', md: 'h-3.5 w-3.5', lg: 'h-5 w-5' }
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block shrink-0 rounded-full ring-2 ring-white/10', sizes[size], className)}
      style={{ background: info.hex, boxShadow: `0 0 12px ${info.glow}` }}
    />
  )
}

export function ColorBadge({
  color,
  className,
  size = 'md',
}: {
  color: ColorKey
  className?: string
  size?: 'sm' | 'md'
}) {
  const info = getColor(color)
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-semibold',
        size === 'sm' ? 'px-2 py-0.5 text-[0.68rem]' : 'px-2.5 py-1 text-xs',
        className,
      )}
      style={{ borderColor: `${info.hex}55`, background: info.glow, color: info.ink }}
    >
      <ColorDot color={color} size="sm" />
      {info.label}
    </span>
  )
}

const PODIUM_STYLES: Record<number, string> = {
  1: 'border-parques-yellow/45 bg-parques-yellow/15 text-parques-yellow',
  2: 'border-slate-300/35 bg-slate-300/12 text-slate-200',
  3: 'border-parques-orange/40 bg-parques-orange/12 text-parques-orange',
}

export function PositionBadge({
  position,
  size = 'md',
  className,
}: {
  position: number
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const sizes = {
    sm: 'min-w-7 px-1.5 py-0.5 text-[0.68rem] rounded-lg',
    md: 'min-w-10 px-2.5 py-1 text-sm rounded-xl',
    lg: 'min-w-14 px-3 py-1.5 text-lg rounded-2xl',
  }
  return (
    <span
      className={cn(
        'tabular inline-flex items-center justify-center border font-display font-bold leading-none',
        sizes[size],
        PODIUM_STYLES[position] ?? 'border-white/10 bg-white/[0.055] text-mist',
        className,
      )}
      aria-label={`Puesto ${ordinal(position)}`}
    >
      {ordinal(position)}
    </span>
  )
}

export function LiveBadge({ label = 'En curso' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-parques-green/30 bg-parques-green/10 px-2.5 py-1 text-[0.68rem] font-bold tracking-wide text-parques-green uppercase">
      <span className="animate-soft-pulse block h-1.5 w-1.5 rounded-full bg-parques-green" />
      {label}
    </span>
  )
}
