import { useMemo, useState } from 'react'
import { ArrowRight, CalendarRange, ChevronRight, CirclePlay, Crown, Info, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '../components/ui/Avatar'
import { PositionBadge } from '../components/ui/Badges'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { ErrorState } from '../components/ui/States'
import { useAppData } from '../hooks/useAppData'
import { cn } from '../lib/cn'
import { formatDecimal, formatPercent, pluralize } from '../lib/format'
import {
  computeCharacterStats,
  getPeriodRange,
  getRanking,
  getUnranked,
  type PeriodPreset,
} from '../lib/metrics'

const PERIOD_OPTIONS: Array<{ value: PeriodPreset; label: string }> = [
  { value: 'all', label: 'Todo' },
  { value: 'year', label: 'Este año' },
  { value: 'month', label: 'Este mes' },
  { value: 'custom', label: 'Rango' },
]

const PERIOD_LABEL: Record<PeriodPreset, string> = {
  all: 'Todo el tiempo',
  year: 'Este año',
  month: 'Este mes',
  custom: 'Rango personalizado',
}

export function RankingPage() {
  const { data, isPending, error, refetch } = useAppData()
  const [preset, setPreset] = useState<PeriodPreset>('all')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [now] = useState(() => new Date())

  const stats = useMemo(() => {
    if (!data) return []
    const range = getPeriodRange(preset, now, {
      from: customFrom || undefined,
      to: customTo || undefined,
    })
    return computeCharacterStats(data, range)
  }, [data, preset, customFrom, customTo, now])

  const ranking = useMemo(() => getRanking(stats), [stats])
  const unranked = useMemo(() => getUnranked(stats), [stats])

  if (isPending) {
    return (
      <div className="space-y-5">
        <div className="h-28 animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="h-14 animate-pulse rounded-2xl bg-white/[0.04]" />
        <div className="h-56 animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="h-72 animate-pulse rounded-3xl bg-white/[0.04]" />
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
  }

  const leader = ranking[0]

  return (
    <>
      <PageHeader
        eyebrow="Ranking"
        title="La tabla de la casa."
        description="Gana quien acumule la menor suma de puestos. Si hay empate, se desempata por victorias y luego por promedio."
        actions={
          <Link to="/mesa" className="btn btn-primary">
            <CirclePlay size={18} aria-hidden="true" />
            Nueva partida
          </Link>
        }
      />

      <div className="panel-soft mb-5 flex flex-col gap-3 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1.5 text-[0.68rem] font-bold tracking-[0.16em] text-fog uppercase">
            <CalendarRange size={14} aria-hidden="true" />
            Periodo
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar ranking por periodo">
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={preset === option.value}
                onClick={() => setPreset(option.value)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                  preset === option.value
                    ? 'border-brand-300/60 bg-brand-500/25 text-white shadow-[0_10px_24px_-14px_rgba(108,105,255,.9)]'
                    : 'border-white/10 bg-white/[0.035] text-mist hover:border-white/20 hover:text-cream',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {preset === 'custom' ? (
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor="ranking-from" className="mb-1 block text-[0.65rem] font-semibold text-fog">
                Desde
              </label>
              <input
                id="ranking-from"
                type="date"
                className="field min-h-9 w-[9.4rem] py-1.5 text-xs"
                value={customFrom}
                onChange={(event) => setCustomFrom(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="ranking-to" className="mb-1 block text-[0.65rem] font-semibold text-fog">
                Hasta
              </label>
              <input
                id="ranking-to"
                type="date"
                className="field min-h-9 w-[9.4rem] py-1.5 text-xs"
                value={customTo}
                onChange={(event) => setCustomTo(event.target.value)}
              />
            </div>
          </div>
        ) : (
          <p className="text-xs text-fog">
            Mostrando: <span className="font-semibold text-mist">{PERIOD_LABEL[preset]}</span>
          </p>
        )}
      </div>

      {ranking.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={Trophy}
            title="Todavía no hay ranking en este periodo"
            description={
              preset === 'all'
                ? 'Cuando finalicen la primera partida, aquí aparecerá la tabla con la suma de puestos de cada personaje.'
                : 'No hay partidas finalizadas en el periodo elegido. Prueba con “Todo” o registra una partida.'
            }
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Link to="/mesa" className="btn btn-primary">
                  <CirclePlay size={17} aria-hidden="true" />
                  Iniciar una partida
                </Link>
                <button type="button" className="btn btn-secondary" onClick={() => setPreset('all')}>
                  Ver todo el tiempo
                </button>
              </div>
            }
          />
        </div>
      ) : (
        <>
          {/* Líder del periodo */}
          <section className="panel sheen animate-rise relative mb-5 overflow-hidden p-5 sm:p-7" aria-labelledby="leader-title">
            <div aria-hidden="true" className="absolute -top-24 -left-16 h-64 w-64 rounded-full bg-parques-yellow/15 blur-3xl" />
            <div aria-hidden="true" className="absolute -right-20 -bottom-24 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 flex-col items-start gap-5 sm:flex-row sm:items-center">
                <div className="relative shrink-0">
                  <Avatar character={leader.character} size="xl" colorHex="#f6c453" className="ring-4 ring-parques-yellow/20" />
                  <span className="absolute -right-2 -bottom-2 grid h-10 w-10 place-items-center rounded-2xl border border-parques-yellow/40 bg-[#1d1a2e] text-parques-yellow shadow-[0_12px_26px_-12px_rgba(0,0,0,.9)]">
                    <Crown size={18} aria-hidden="true" />
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="eyebrow inline-flex items-center gap-2">
                    <Trophy size={13} aria-hidden="true" />
                    Líder · {PERIOD_LABEL[preset]}
                  </p>
                  <h2 id="leader-title" className="display-title mt-2 truncate text-4xl text-cream sm:text-5xl">
                    {leader.character.name}
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-mist">
                    La suma más baja de la casa: {leader.totalPositions}{' '}
                    {pluralize(leader.totalPositions, 'punto', 'puntos')} en {leader.games}{' '}
                    {pluralize(leader.games, 'partida', 'partidas')}.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-full border border-parques-yellow/30 bg-parques-yellow/10 px-3 py-1 text-xs font-semibold text-parques-yellow">
                      {leader.wins} {pluralize(leader.wins, 'victoria', 'victorias')}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-mist">
                      {leader.podiums} {pluralize(leader.podiums, 'podio', 'podios')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid shrink-0 grid-cols-3 gap-2.5 sm:gap-3">
                <div className="rounded-2xl border border-parques-yellow/25 bg-parques-yellow/[0.07] px-3 py-3.5 text-center sm:px-5">
                  <p className="text-[0.62rem] font-bold tracking-[0.14em] text-parques-yellow/80 uppercase">Suma</p>
                  <p className="font-display tabular mt-1 text-3xl font-bold text-cream sm:text-4xl">{leader.totalPositions}</p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] px-3 py-3.5 text-center sm:px-5">
                  <p className="text-[0.62rem] font-bold tracking-[0.14em] text-fog uppercase">Partidas</p>
                  <p className="font-display tabular mt-1 text-3xl font-bold text-cream sm:text-4xl">{leader.games}</p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] px-3 py-3.5 text-center sm:px-5">
                  <p className="text-[0.62rem] font-bold tracking-[0.14em] text-fog uppercase">Promedio</p>
                  <p className="font-display tabular mt-1 text-3xl font-bold text-cream sm:text-4xl">
                    {formatDecimal(leader.average, 1)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Tabla en escritorio */}
          <section className="panel animate-rise hidden overflow-hidden md:block" aria-labelledby="ranking-table-title" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
              <h2 id="ranking-table-title" className="font-display text-lg font-semibold text-cream">
                Clasificación completa
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs text-fog">
                <Info size={13} aria-hidden="true" />
                Podio: puestos 1º a 3º
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="text-[0.64rem] font-bold tracking-[0.14em] text-fog uppercase">
                    <th scope="col" className="px-5 py-3 font-bold">#</th>
                    <th scope="col" className="px-3 py-3 font-bold">Personaje</th>
                    <th scope="col" className="px-3 py-3 text-right font-bold">Suma</th>
                    <th scope="col" className="px-3 py-3 text-right font-bold">Partidas</th>
                    <th scope="col" className="px-3 py-3 text-right font-bold">Promedio</th>
                    <th scope="col" className="px-3 py-3 text-right font-bold">Victorias</th>
                    <th scope="col" className="px-3 py-3 text-right font-bold">Podios</th>
                    <th scope="col" className="px-3 py-3 text-right font-bold">% victorias</th>
                    <th scope="col" className="px-5 py-3 text-right font-bold">
                      <span className="sr-only">Ver ficha</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ranking.map((row, index) => (
                    <tr
                      key={row.character.id}
                      className={cn(
                        'border-t border-white/[0.055] transition hover:bg-white/[0.035]',
                        index === 0 && 'bg-parques-yellow/[0.035]',
                      )}
                    >
                      <td className="px-5 py-3.5 align-middle">
                        <PositionBadge position={index + 1} size="sm" />
                      </td>
                      <td className="px-3 py-3.5 align-middle">
                        <Link
                          to={`/personajes/${row.character.id}`}
                          className="inline-flex min-w-0 items-center gap-3 rounded-xl transition hover:text-white"
                        >
                          <Avatar character={row.character} size="sm" />
                          <span className="max-w-[13rem] truncate font-semibold text-cream">{row.character.name}</span>
                          {!row.character.is_active ? (
                            <span className="rounded-full border border-white/10 px-2 py-0.5 text-[0.6rem] font-semibold text-fog">
                              Archivado
                            </span>
                          ) : null}
                        </Link>
                      </td>
                      <td className="font-display tabular px-3 py-3.5 text-right text-xl font-bold text-cream">
                        {row.totalPositions}
                      </td>
                      <td className="tabular px-3 py-3.5 text-right text-mist">{row.games}</td>
                      <td className="tabular px-3 py-3.5 text-right text-mist">{formatDecimal(row.average, 2)}</td>
                      <td className="tabular px-3 py-3.5 text-right font-semibold text-cream">{row.wins}</td>
                      <td className="tabular px-3 py-3.5 text-right text-mist">{row.podiums}</td>
                      <td className="tabular px-3 py-3.5 text-right text-mist">{formatPercent(row.winRate)}</td>
                      <td className="px-5 py-3.5 text-right align-middle">
                        <Link
                          to={`/personajes/${row.character.id}`}
                          className="icon-button ml-auto h-8 w-8 rounded-[0.7rem]"
                          aria-label={`Ver ficha de ${row.character.name}`}
                        >
                          <ChevronRight size={16} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] px-5 py-3.5 text-xs text-fog">
              <span>Desempate: 1) más victorias, 2) menor promedio, 3) más partidas.</span>
              <span>Menor suma de puestos = mejor posición.</span>
            </div>
          </section>

          {/* Tarjetas en móvil */}
          <section className="animate-rise space-y-2.5 md:hidden" aria-label="Clasificación completa">
            {ranking.map((row, index) => (
              <Link
                key={row.character.id}
                to={`/personajes/${row.character.id}`}
                className={cn(
                  'panel-inset flex flex-col gap-3 p-3.5 transition hover:border-white/20',
                  index === 0 && 'border-parques-yellow/25 bg-parques-yellow/[0.045]',
                )}
              >
                <div className="flex items-center gap-3">
                  <PositionBadge position={index + 1} size="md" />
                  <Avatar character={row.character} size="sm" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate font-display text-base font-semibold text-cream">{row.character.name}</p>
                    <p className="mt-0.5 text-[0.68rem] text-fog">
                      {row.games} {pluralize(row.games, 'partida', 'partidas')} · promedio {formatDecimal(row.average, 2)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display tabular text-2xl leading-none font-bold text-cream">{row.totalPositions}</p>
                    <p className="mt-1 text-[0.6rem] font-bold tracking-[0.14em] text-fog uppercase">Suma</p>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  {[
                    ['Victorias', String(row.wins)],
                    ['Podios', String(row.podiums)],
                    ['% victorias', formatPercent(row.winRate)],
                    ['Mejor puesto', row.bestPosition ? `${row.bestPosition}º` : '—'],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-white/[0.055] bg-white/[0.025] px-1 py-2">
                      <p className="tabular text-sm font-bold text-cream">{value}</p>
                      <p className="mt-0.5 text-[0.58rem] font-semibold text-fog">{label}</p>
                    </div>
                  ))}
                </div>
              </Link>
            ))}
          </section>

          {unranked.length > 0 ? (
            <div className="panel-soft mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 px-4 py-3 text-xs text-fog">
              <span className="font-semibold text-mist">Sin partidas en este periodo:</span>
              {unranked.map((row) => (
                <Link
                  key={row.character.id}
                  to={`/personajes/${row.character.id}`}
                  className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-0.5 font-medium text-mist transition hover:border-white/20 hover:text-cream"
                >
                  {row.character.name}
                </Link>
              ))}
            </div>
          ) : null}
        </>
      )}

      {ranking.length === 0 && unranked.length > 0 ? (
        <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-fog">
          <ArrowRight size={13} aria-hidden="true" />
          Los personajes sin partidas aparecen cuando suman su primera noche.
        </p>
      ) : null}
    </>
  )
}
