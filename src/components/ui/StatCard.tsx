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
      <div className="flex items-center gap-3">
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-[0.9rem] border"
          style={{ borderColor: `${accent}40`, background: `${accent}1c`, color: accent }}
        >
          <Icon size={18} aria-hidden="true" />
        </span>
        <p className="text-[0.7rem] font-bold tracking-[0.16em] text-mist uppercase">{label}</p>
      </div>
      <p className="font-display tabular mt-3 text-[1.55rem] leading-[1.05] font-bold tracking-tight break-words text-cream sm:text-[2rem]">
        {value}
      </p>
      {hint ? <p className="mt-2 text-[0.72rem] leading-snug text-mist sm:text-xs">{hint}</p> : null}
    </div>
  )
}
