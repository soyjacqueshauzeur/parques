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
  Pencil,
  Target,
  Trophy,
} from 'lucide-react'
import { CharacterFormModal } from '../components/characters/CharacterFormModal'
import { Avatar } from '../components/ui/Avatar'
import { PositionBadge } from '../components/ui/Badges'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/States'
import { StatCard } from '../components/ui/StatCard'
import { useAppData } from '../hooks/useAppData'
import { cn } from '../lib/cn'
import { capitalize, formatGameDate, formatPercent, pluralize } from '../lib/format'
import {
  buildEvolution,
  computeCharacterStats,
  getDistributionRows,
  getRanking,
  withRankingPositions,
} from '../lib/metrics'

const HISTORY_PAGE = 8

export function CharacterDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isPending, error, refetch } = useAppData()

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
  const ranking = useMemo(() => withRankingPositions(getRanking(stats)), [stats])
  const rankPosition = ranking.find((item) => item.row.character.id === id)?.rank ?? null
  const evolution = useMemo(
    () => (characterStats ? buildEvolution(characterStats.history) : []),
    [characterStats],
  )

  if (isPending) {
    return (
      <div className="space-y-5">
        <div className="h-5 w-32 animate-pulse rounded-full bg-white/[0.05]" />
        <div className="h-56 animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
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
          description="Puede que se haya eliminado o que el enlace no sea correcto. Vuelve a Partida para elegir otra ficha."
          action={
            <Link to="/mesa" className="btn btn-primary">
              <ArrowLeft size={16} aria-hidden="true" />
              Volver a Partida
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
  const distinctDays = new Set(history.map((entry) => entry.game.played_on)).size
  const firstGame = history[0]
  const lastGame = history[history.length - 1]

  return (
    <>
      <Link
        to="/mesa"
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-mist transition hover:text-cream"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Volver a Partida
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
              inactive={!character.is_active}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow">Ficha del personaje</p>
                <span
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 text-[0.62rem] font-bold tracking-wide uppercase',
                    character.is_active
                      ? 'border-parques-green/30 bg-parques-green/10 text-parques-green'
                      : 'border-parques-red/30 bg-parques-red/10 text-parques-red',
                  )}
                >
                  {character.is_active ? 'Activo' : 'Inactivo'}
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
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          icon={Dices}
          label="Partidas"
          value={String(characterStats.games)}
          hint={`${distinctDays} ${pluralize(distinctDays, 'día', 'días')} de juego`}
          accent="#8a8bff"
        />
        <StatCard
          icon={Trophy}
          label="Victorias"
          value={String(characterStats.wins)}
          hint="Partidas ganadas"
          accent="#f6c453"
          delay={60}
        />
        <StatCard
          icon={Target}
          label="% victorias"
          value={formatPercent(characterStats.winRate)}
          hint={hasGames ? 'Sobre partidas jugadas' : 'Sin partidas aún'}
          accent="#3fcb8e"
          delay={120}
        />
      </div>

      {!hasGames ? (
        <div className="panel mt-5">
          <EmptyState
            icon={Dices}
            title={`${character.name} todavía no tiene partidas`}
            description="Cuando juegue la primera, aquí aparecerán sus victorias y el detalle de cada noche."
            action={
              <Link to="/mesa" className="btn btn-primary">
                <CirclePlay size={17} aria-hidden="true" />
                Ir a Partida
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {/* Evolución de victorias */}
          <section className="panel animate-rise mt-5 p-4 sm:p-6" aria-labelledby="evolution-title">
            <div>
              <h2 id="evolution-title" className="font-display text-xl font-semibold tracking-tight text-cream">
                Evolución de victorias
              </h2>
              <p className="mt-1 text-sm text-mist">
                Victorias acumuladas partida a partida. Solo las victorias hacen subir la línea.
              </p>
            </div>

            <div className="mt-5 h-64 w-full sm:h-72" aria-label="Gráfica de victorias acumuladas del personaje" role="img">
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
                    domain={[0, 'auto']}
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
                    formatter={(value, _name, item) => {
                      const point = item?.payload as { playerCount?: number } | undefined
                      return [`${value} victorias`, `de ${point?.playerCount ?? 0} jugadores`]
                    }}
                    labelFormatter={(_label, payload) => {
                      const point = payload?.[0]?.payload as { date?: string } | undefined
                      return point?.date ? capitalize(formatGameDate(point.date, 'medium')) : ''
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="winsCumulative"
                    name="Victorias acumuladas"
                    stroke="#f6c453"
                    strokeWidth={3}
                    dot={{ r: 4.5, fill: '#f6c453', stroke: '#0a0f25', strokeWidth: 2 }}
                    activeDot={{ r: 6.5, fill: '#f6c453', stroke: '#0a0f25', strokeWidth: 2.5 }}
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
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-mist">Días distintos jugados</dt>
                  <dd className="tabular font-semibold text-cream">{distinctDays}</dd>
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
              {recentHistory.slice(0, visibleHistory).map((entry) => (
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
                    {entry.position === 1 ? (
                      <span className="rounded-full border border-parques-yellow/30 bg-parques-yellow/10 px-2 py-0.5 text-[0.62rem] font-bold tracking-wide text-parques-yellow uppercase">
                        Ganó
                      </span>
                    ) : (
                      <PositionBadge position={entry.position} size="sm" />
                    )}
                  </span>
                </li>
              ))}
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
