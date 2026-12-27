import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center sm:py-16', className)}>
      <span className="relative grid h-16 w-16 place-items-center rounded-[1.4rem] border border-brand-400/25 bg-brand-500/10 text-brand-300">
        <span aria-hidden="true" className="absolute inset-0 rounded-[1.4rem] bg-brand-500/20 blur-xl" />
        <Icon size={28} className="relative" aria-hidden="true" />
      </span>
      <h3 className="font-display mt-5 text-xl font-semibold tracking-tight text-cream">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-mist">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  )
}
