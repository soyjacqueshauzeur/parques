import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'

interface StatCardProps {
  icon: LucideIcon
  label: string
  value: string
  hint?: string
  accent?: string
  className?: string
  delay?: number
}

export function StatCard({ icon: Icon, label, value, hint, accent = '#8a8bff', className, delay = 0 }: StatCardProps) {
  return (
    <div
      className={cn('panel animate-rise overflow-hidden p-4 sm:p-5', className)}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-10 h-28 w-28 rounded-full opacity-30 blur-2xl"
        style={{ background: accent }}
      />
      <div className="flex items-center gap-2 sm:gap-3">
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border sm:h-10 sm:w-10 sm:rounded-[0.9rem]"
          style={{ borderColor: `${accent}40`, background: `${accent}1c`, color: accent }}
        >
          <Icon size={16} aria-hidden="true" className="sm:hidden" />
          <Icon size={18} aria-hidden="true" className="hidden sm:block" />
        </span>
        <p className="text-[0.62rem] leading-tight font-bold tracking-[0.1em] text-mist uppercase sm:text-[0.7rem] sm:tracking-[0.16em]">
          {label}
        </p>
      </div>
      <p className="font-display tabular mt-3 text-[1.55rem] leading-[1.05] font-bold tracking-tight break-words text-cream sm:text-[2rem]">
        {value}
      </p>
      {hint ? <p className="mt-2 text-[0.72rem] leading-snug text-mist sm:text-xs">{hint}</p> : null}
    </div>
  )
}
