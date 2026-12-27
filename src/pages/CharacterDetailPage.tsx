import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CirclePlay,
  Dices,
  Hash,
  Medal,
  Pencil,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { CharacterFormModal } from '../components/characters/CharacterFormModal'
import { Avatar } from '../components/ui/Avatar'
import { ColorBadge, PositionBadge } from '../components/ui/Badges'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/States'
import { StatCard } from '../components/ui/StatCard'
import { useAppData } from '../hooks/useAppData'
import { cn } from '../lib/cn'
import { getColor } from '../lib/colors'
import {
  capitalize,
  formatDecimal,
  formatGameDate,
  formatPercent,
  ordinal,
  pluralize,
} from '../lib/format'
import {
  buildEvolution,
  computeCharacterStats,
  getDistributionRows,
  getRanking,
} from '../lib/metrics'

const HISTORY_PAGE = 8

export function CharacterDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isPending, error, refetch } = useAppData()

  const [chartMode, setChartMode] = useState<'position' | 'cumulative'>('position')
  const [visibleHistory, setVisibleHistory] = useState(HISTORY_PAGE)
  const [editOpen, setEditOpen] = useState(false)

  const charactersById = useMemo(
    () => new Map((data?.characters ?? []).map((character) => [character.id, character])),
    [data],
  )
  const stats = useMemo(() => (data ? computeCharacterStats(data) : []), [data])
  const characterStats = useMemo(
    () => stats.find((item) => item.character.id === id) ?? null,
    [stats, id],
  )
  const character = id ? charactersById.get(id) ?? characterStats?.character ?? null : null
  const ranking = useMemo(() => getRanking(stats), [stats])
  const rankPosition = ranking.findIndex((row) => row.character.id === id) + 1 || null
  const evolution = useMemo(
    () => (characterStats ? buildEvolution(characterStats.history) : []),
    [characterStats],
  )

  if (isPending) {
    return (
      <div className="space-y-5">
        <div className="h-5 w-32 animate-pulse rounded-full bg-white/[0.05]" />
        <div className="h-56 animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-32 animate-pulse rounded-3xl bg-white/[0.045]" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-3xl bg-white/[0.04]" />
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
  }

  if (!character || !characterStats) {
    return (
      <div className="panel">
        <EmptyState
          icon={Dices}
          title="Personaje no encontrado"
          description="Puede que se haya eliminado o que el enlace no sea correcto. Vuelve a la lista de personajes para elegir otra ficha."
          action={
            <Link to="/personajes" className="btn btn-primary">
              <ArrowLeft size={16} aria-hidden="true" />
              Ver personajes
            </Link>
          }
        />
      </div>
    )
  }

  const history = characterStats.history
  const recentHistory = history.slice().reverse()
  const hasGames = characterStats.games > 0
  const maxPositionSeen = Math.max(2, ...history.map((entry) => entry.playerCount))
  const distribution = getDistributionRows(characterStats).filter((row) => row.position <= maxPositionSeen)
  const maxDistribution = Math.max(1, ...distribution.map((row) => row.count))

  const colorUsage = new Map<string, { color: (typeof history)[number]['player']['color']; count: number }>()
  for (const entry of history) {
    const current = colorUsage.get(entry.player.color)
    colorUsage.set(entry.player.color, {
      color: entry.player.color,
      count: (current?.count ?? 0) + 1,
    })
  }
  const topColors = Array.from(colorUsage.values()).sort((a, b) => b.count - a.count)
  const distinctDays = new Set(history.map((entry) => entry.game.played_on)).size
  const firstGame = history[0]
  const lastGame = history[history.length - 1]
  const maxPlayersForChart = Math.max(2, ...evolution.map((point) => point.playerCount))

  const chartColor = chartMode === 'position' ? '#3dd6e8' : '#f6c453'

  return (
    <>
      <Link
        to="/personajes"
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-mist transition hover:text-cream"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Todos los personajes
      </Link>

      {/* Ficha principal */}
      <section className="panel sheen animate-rise relative overflow-hidden p-5 sm:p-7">
        <div aria-hidden="true" className="absolute -top-24 -right-16 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col items-start gap-5 sm:flex-row sm:items-center">
            <Avatar
              character={character}
              size="xl"
              colorHex={character.is_active ? '#6c69ff' : '#4b5575'}
              className={cn(!character.is_active && 'opacity-80 grayscale-[25%]')}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow">Ficha del personaje</p>
                <span
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 text-[0.62rem] font-bold tracking-wide uppercase',
                    character.is_active
                      ? 'border-parques-green/30 bg-parques-green/10 text-parques-green'
                      : 'border-white/12 bg-white/[0.04] text-fog',
                  )}
                >
                  {character.is_active ? 'Activo' : 'Archivado'}
                </span>
              </div>
              <h1 className="display-title mt-2 text-4xl text-cream sm:text-5xl xl:text-[3.6rem]">
                {character.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {rankPosition ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-parques-yellow/30 bg-parques-yellow/10 px-3 py-1 text-xs font-semibold text-parques-yellow">
                    <Trophy size={13} aria-hidden="true" />
                    #{rankPosition} del ranking general
                  </span>
                ) : (
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-mist">
                    Aún sin puesto en el ranking
                  </span>
                )}
                {characterStats.bestPosition ? (
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-mist">
                    Mejor puesto: {ordinal(characterStats.bestPosition)}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2.5">
            <button type="button" className="btn btn-secondary" onClick={() => setEditOpen(true)}>
              <Pencil size={16} aria-hidden="true" />
              Editar personaje
            </button>
            <Link to="/mesa" className="btn btn-primary">
              <CirclePlay size={17} aria-hidden="true" />
              Jugar
            </Link>
          </div>
        </div>
      </section>

      {/* Estadísticas principales */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard
          icon={Hash}
          label="Suma de puestos"
          value={String(characterStats.totalPositions)}
          hint="Menor es mejor"
          accent="#f6c453"
        />
        <StatCard
          icon={Dices}
          label="Partidas"
          value={String(characterStats.games)}
          hint={`${distinctDays} ${pluralize(distinctDays, 'día', 'días')} de juego`}
          accent="#8a8bff"
          delay={50}
        />
        <StatCard
          icon={TrendingUp}
          label="Promedio"
          value={formatDecimal(characterStats.average, 2)}
          hint="Puestos por partida"
          accent="#3dd6e8"
          delay={100}
        />
        <StatCard
          icon={Trophy}
          label="Victorias"
          value={String(characterStats.wins)}
          hint="Puestos 1º"
          accent="#f6c453"
          delay={150}
        />
        <StatCard
          icon={Medal}
          label="Podios"
          value={String(characterStats.podiums)}
          hint="Puestos 1º a 3º"
          accent="#f59e57"
          delay={200}
        />
        <StatCard
          icon={Target}
          label="% victorias"
          value={formatPercent(characterStats.winRate)}
          hint={hasGames ? 'Sobre partidas jugadas' : 'Sin partidas aún'}
          accent="#3fcb8e"
          delay={250}
        />
      </div>

      {!hasGames ? (
        <div className="panel mt-5">
          <EmptyState
            icon={Dices}
            title={`${character.name} todavía no tiene partidas`}
            description="Cuando juegue la primera, aquí aparecerán su evolución, la distribución de puestos y el detalle de cada noche."
            action={
              <Link to="/mesa" className="btn btn-primary">
                <CirclePlay size={17} aria-hidden="true" />
                Iniciar una partida
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {/* Evolución */}
          <section className="panel animate-rise mt-5 p-4 sm:p-6" aria-labelledby="evolution-title">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 id="evolution-title" className="font-display text-xl font-semibold tracking-tight text-cream">
                  Evolución
                </h2>
                <p className="mt-1 text-sm text-mist">
                  {chartMode === 'position'
                    ? 'Puesto obtenido en cada partida. Arriba está el 1º lugar: mientras más alta la línea, mejor.'
                    : 'Suma acumulada de puestos a lo largo del tiempo. Cada tramo añade el puesto de una partida.'}
                </p>
              </div>
              <div className="flex shrink-0 gap-1 rounded-2xl border border-white/[0.08] bg-night-950/45 p-1" role="group" aria-label="Tipo de gráfica">
                <button
                  type="button"
                  aria-pressed={chartMode === 'position'}
                  onClick={() => setChartMode('position')}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-semibold transition',
                    chartMode === 'position' ? 'bg-brand-500 text-white shadow' : 'text-mist hover:text-cream',
                  )}
                >
                  Puesto por partida
                </button>
                <button
                  type="button"
                  aria-pressed={chartMode === 'cumulative'}
                  onClick={() => setChartMode('cumulative')}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-semibold transition',
                    chartMode === 'cumulative' ? 'bg-brand-500 text-white shadow' : 'text-mist hover:text-cream',
                  )}
                >
                  Suma acumulada
                </button>
              </div>
            </div>

            <div className="mt-5 h-64 w-full sm:h-72" aria-label="Gráfica de evolución del personaje" role="img">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={evolution} margin={{ top: 10, right: 16, left: -18, bottom: 4 }}>
                  <CartesianGrid stroke="rgba(160,174,255,0.09)" vertical={false} />
                  <XAxis
                    dataKey="index"
                    tickFormatter={(value) => `#${value}`}
                    tick={{ fill: '#98a3c7', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                    minTickGap={16}
                  />
                  <YAxis
                    reversed={chartMode === 'position'}
                    domain={chartMode === 'position' ? [1, maxPlayersForChart] : [0, 'auto']}
                    ticks={
                      chartMode === 'position'
                        ? Array.from({ length: maxPlayersForChart }, (_, index) => index + 1)
                        : undefined
                    }
                    allowDecimals={false}
                    tick={{ fill: '#98a3c7', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={42}
                  />
                  <Tooltip
                    cursor={{ stroke: 'rgba(160,174,255,0.25)', strokeWidth: 1 }}
                    contentStyle={{
                      background: '#0d1228',
                      border: '1px solid rgba(160,174,255,0.2)',
                      borderRadius: '1rem',
                      fontSize: '12px',
                      color: '#f5f1e6',
                      boxShadow: '0 20px 40px -20px rgba(0,0,0,.9)',
                    }}
                    labelStyle={{ color: '#adaeff', fontWeight: 700, marginBottom: 4 }}
                    itemStyle={{ color: '#f5f1e6' }}
                    labelFormatter={(_label, payload) => {
                      const point = payload?.[0]?.payload as { date?: string; playerCount?: number } | undefined
                      if (!point?.date) return ''
                      return `${capitalize(formatGameDate(point.date, 'medium'))} · ${point.playerCount} jugadores`
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey={chartMode === 'position' ? 'position' : 'cumulative'}
                    name={chartMode === 'position' ? 'Puesto' : 'Suma acumulada'}
                    stroke={chartColor}
                    strokeWidth={3}
                    dot={{ r: 4.5, fill: chartColor, stroke: '#0a0f25', strokeWidth: 2 }}
                    activeDot={{ r: 6.5, fill: chartColor, stroke: '#0a0f25', strokeWidth: 2.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Distribución y resumen */}
          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <section className="panel p-4 sm:p-5" aria-labelledby="distribution-title">
              <h2 id="distribution-title" className="font-display text-xl font-semibold tracking-tight text-cream">
                Distribución de puestos
              </h2>
              <p className="mt-1 text-sm text-mist">Cuántas veces terminó en cada posición.</p>

              <div className="mt-5 space-y-3">
                {distribution.map((row) => {
                  const barColor =
                    row.position === 1
                      ? '#f6c453'
                      : row.position === 2
                        ? '#cbd5e1'
                        : row.position === 3
                          ? '#f59e57'
                          : '#8a8bff'
                  return (
                    <div key={row.position} className="flex items-center gap-3">
                      <PositionBadge position={row.position} size="sm" className="w-10 shrink-0" />
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full transition-[width] duration-500"
                          style={{
                            width: `${row.count === 0 ? 0 : Math.max(6, (row.count / maxDistribution) * 100)}%`,
                            background: barColor,
                            boxShadow: row.count > 0 ? `0 0 14px ${barColor}55` : undefined,
                          }}
                        />
                      </div>
                      <span className="tabular w-7 shrink-0 text-right text-sm font-bold text-cream">{row.count}</span>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="panel p-4 sm:p-5" aria-labelledby="quick-facts-title">
              <h2 id="quick-facts-title" className="font-display text-xl font-semibold tracking-tight text-cream">
                Datos rápidos
              </h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-3">
                  <dt className="flex items-center gap-2 text-mist">
                    <CalendarDays size={15} className="text-brand-300" aria-hidden="true" />
                    Primera partida
                  </dt>
                  <dd className="text-right font-semibold text-cream">
                    {firstGame ? capitalize(formatGameDate(firstGame.game.played_on, 'medium')) : '—'}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-3">
                  <dt className="flex items-center gap-2 text-mist">
                    <CalendarDays size={15} className="text-brand-300" aria-hidden="true" />
                    Última partida
                  </dt>
                  <dd className="text-right font-semibold text-cream">
                    {lastGame ? capitalize(formatGameDate(lastGame.game.played_on, 'medium')) : '—'}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-3">
                  <dt className="text-mist">Mejor puesto</dt>
                  <dd>
                    {characterStats.bestPosition ? (
                      <PositionBadge position={characterStats.bestPosition} size="sm" />
                    ) : (
                      <span className="text-fog">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-mist">Colores con los que ha jugado</dt>
                  <dd className="mt-2 flex flex-wrap gap-1.5">
                    {topColors.map((item) => (
                      <span
                        key={item.color}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5"
                      >
                        <ColorBadge color={item.color} size="sm" />
                        <span className="tabular pr-1 text-[0.66rem] font-bold text-mist">×{item.count}</span>
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Partidas del personaje */}
          <section className="panel mt-5 p-4 sm:p-5" aria-labelledby="character-games-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="character-games-title" className="font-display text-xl font-semibold tracking-tight text-cream">
                  Partidas de {character.name}
                </h2>
                <p className="mt-1 text-sm text-mist">De la más reciente a la más antigua.</p>
              </div>
              <Link to="/historial" className="btn btn-secondary btn-sm">
                Ver historial completo
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <ol className="mt-4 space-y-2">
              {recentHistory.slice(0, visibleHistory).map((entry) => {
                const info = getColor(entry.player.color)
                return (
                  <li
                    key={entry.player.id}
                    className={cn(
                      'flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border px-3 py-2.5 sm:px-4',
                      entry.position === 1
                        ? 'border-parques-yellow/25 bg-parques-yellow/[0.05]'
                        : 'border-white/[0.06] bg-white/[0.025]',
                    )}
                  >
                    <span className="inline-flex min-w-0 flex-1 items-center gap-2.5">
                      <CalendarDays size={15} className="shrink-0 text-brand-300" aria-hidden="true" />
                      <span className="truncate text-sm font-semibold text-cream">
                        {capitalize(formatGameDate(entry.game.played_on, 'long'))}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs text-fog">
                        {entry.position}º de {entry.playerCount}
                      </span>
                      <PositionBadge position={entry.position} size="sm" />
                      <ColorBadge color={entry.player.color} size="sm" />
                      <span className="sr-only">{info.label}</span>
                    </span>
                  </li>
                )
              })}
            </ol>

            {visibleHistory < recentHistory.length ? (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setVisibleHistory((count) => count + HISTORY_PAGE)}
                >
                  Mostrar más ({recentHistory.length - visibleHistory} restantes)
                </button>
              </div>
            ) : null}
          </section>
        </>
      )}

      <CharacterFormModal open={editOpen} character={character} onClose={() => setEditOpen(false)} />
    </>
  )
}
