import { Suspense, useState } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  CalendarDays,
  CirclePlay,
  History,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  ShieldCheck,
  Trophy,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { cn } from '../../lib/cn'
import { capitalize } from '../../lib/format'
import { ParquesMark, ParquesTileStrip } from '../ui/ParquesMark'

interface NavEntry {
  to: string
  label: string
  shortLabel: string
  icon: LucideIcon
  end?: boolean
}

const NAV_ENTRIES: NavEntry[] = [
  { to: '/', label: 'Inicio', shortLabel: 'Inicio', icon: LayoutDashboard, end: true },
  { to: '/mesa', label: 'Mesa de juego', shortLabel: 'Mesa', icon: CirclePlay },
  { to: '/ranking', label: 'Ranking', shortLabel: 'Ranking', icon: Trophy },
  { to: '/historial', label: 'Historial', shortLabel: 'Historial', icon: History },
  { to: '/personajes', label: 'Personajes', shortLabel: 'Personajes', icon: UsersRound },
]

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <ParquesMark size={compact ? 34 : 40} />
      <div className="leading-tight">
        <p className={cn('font-display font-bold tracking-tight text-cream', compact ? 'text-base' : 'text-lg')}>
          Parqués Familiar
        </p>
        <p className="text-[0.64rem] font-semibold tracking-[0.2em] text-fog uppercase">Casa Hauzeur</p>
      </div>
    </div>
  )
}

export function AppShell() {
  const { user, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [todayLabel] = useState(() => format(new Date(), "EEEE d 'de' MMMM", { locale: es }))

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="relative min-h-dvh">
      {/* Sidebar de escritorio */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[16.75rem] flex-col border-r border-white/[0.06] bg-night-950/60 px-5 py-6 backdrop-blur-2xl lg:flex">
        <div className="px-1">
          <Brand />
        </div>

        <p className="mt-9 mb-2 px-3 text-[0.62rem] font-bold tracking-[0.22em] text-fog uppercase">La casa</p>
        <nav aria-label="Navegación principal" className="flex flex-col gap-1.5">
          {NAV_ENTRIES.map((entry) => (
            <NavLink
              key={entry.to}
              to={entry.to}
              end={entry.end}
              className={({ isActive }) => cn('nav-item', isActive && 'nav-item-active')}
            >
              <entry.icon size={19} strokeWidth={2} aria-hidden="true" />
              <span>{entry.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-3 pt-6">
          <div className="panel-soft relative overflow-hidden p-4">
            <div aria-hidden="true" className="absolute -top-10 -right-8 h-24 w-24 rounded-full bg-parques-yellow/15 blur-2xl" />
            <div className="flex items-center gap-2 text-parques-yellow">
              <Trophy size={15} aria-hidden="true" />
              <p className="text-[0.62rem] font-bold tracking-[0.18em] uppercase">Regla de oro</p>
            </div>
            <p className="font-display mt-2 text-[0.95rem] leading-snug font-semibold text-cream">
              Gana quien tenga la menor suma de puestos.
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-mist">Empates: más victorias y mejor promedio.</p>
            <ParquesTileStrip className="mt-3" tiles={10} />
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-2.5">
            <span className="font-display grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-base font-bold text-white shadow-[0_10px_24px_-10px_rgba(108,105,255,.9)]">
              {(user?.name || 'h').slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-semibold text-cream">{user?.name || 'hauzuer'}</p>
              <p className="flex items-center gap-1 text-[0.68rem] text-fog">
                <ShieldCheck size={11} aria-hidden="true" /> Sesión familiar
              </p>
            </div>
            <button
              type="button"
              className="icon-button h-9 w-9 rounded-xl"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Barra superior móvil */}
      <header className="safe-bottom sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.06] bg-night-950/78 px-4 backdrop-blur-2xl lg:hidden">
        <Brand compact />
        <button
          type="button"
          className="icon-button"
          onClick={handleSignOut}
          disabled={signingOut}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <LogOut size={17} aria-hidden="true" />
        </button>
      </header>

      {/* Contenido */}
      <div className="lg:pl-[16.75rem]">
        <div className="mx-auto w-full max-w-[94rem] px-4 pt-5 pb-32 sm:px-6 lg:px-8 lg:pt-7 lg:pb-12 xl:px-10">
          <div className="mb-6 hidden items-center justify-between text-xs text-fog lg:flex">
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={14} aria-hidden="true" />
              <span>{capitalize(todayLabel)}</span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 font-medium text-mist">
              <span className="h-1.5 w-1.5 rounded-full bg-parques-green" />
              {user?.name || 'hauzuer'} en la mesa
            </span>
          </div>
          <Suspense
            fallback={
              <div className="flex min-h-[45vh] items-center justify-center gap-2.5 text-sm font-medium text-mist">
                <LoaderCircle size={18} className="animate-spin text-brand-300" aria-hidden="true" />
                Cargando…
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </div>
      </div>

      {/* Navegación inferior móvil */}
      <nav
        aria-label="Navegación principal"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-night-950/92 backdrop-blur-2xl lg:hidden"
      >
        <div className="mx-auto grid h-[4.35rem] max-w-lg grid-cols-5 items-stretch px-1.5">
          {NAV_ENTRIES.map((entry) => (
            <NavLink
              key={entry.to}
              to={entry.to}
              end={entry.end}
              className="group flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1.5 text-[0.64rem] font-semibold text-fog transition aria-[current=page]:text-cream"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'grid h-8 w-11 place-items-center rounded-xl transition',
                      isActive
                        ? 'bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-[0_10px_22px_-10px_rgba(108,105,255,.95)]'
                        : 'text-mist group-hover:bg-white/5 group-hover:text-cream',
                    )}
                  >
                    <entry.icon size={18} aria-hidden="true" />
                  </span>
                  <span className="max-w-full truncate">{entry.shortLabel}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
