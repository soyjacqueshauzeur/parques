import { cn } from '../../lib/cn'
import { ordinal } from '../../lib/format'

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
