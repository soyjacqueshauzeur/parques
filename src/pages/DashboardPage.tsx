import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  Dices,
  Sparkles,
  Trophy,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { EditGameModal } from '../components/game/EditGameModal'
import { GameCard } from '../components/game/GameCard'
import { RecordGameModal } from '../components/game/RecordGameModal'
import { Avatar } from '../components/ui/Avatar'
import { PositionBadge } from '../components/ui/Badges'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { ErrorState } from '../components/ui/States'
import { useAppData } from '../hooks/useAppData'
import { deleteGame } from '../lib/api'
import { photoUrl } from '../lib/photos'
import {
  buildHeatmap,
  buildMonthGrid,
  countGamesByDay,
  fromISODate,
  type HeatmapDay,
} from '../lib/calendar'
import { cn } from '../lib/cn'
import { capitalize, formatGameDate, formatPercent, pluralize, todayISO } from '../lib/format'
import {
  computeCharacterStats,
  getFinishedGames,
  getPeriodRange,
  getRanking,
  withRankingPositions,
  type GameWithPlayers,
  type PeriodPreset,
} from '../lib/metrics'
import { APP_DATA_KEY } from '../lib/queryClient'

const WEEKDAY_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const HEAT_STEP = 15 // 0.75rem de celda + 3px de separación
const HEATMAP_WEEKS = 53

const PERIOD_OPTIONS: Array<{ value: PeriodPreset; label: string }> = [
  { value: 'day', label: 'Día' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: 'year', label: 'Año' },
]

const PERIOD_LABEL: Record<PeriodPreset, string> = {
  day: 'hoy',
  week: 'esta semana',
  month: 'este mes',
  year: 'este año',
}

function shiftMonth(year: number, month: number, delta: number) {
  const date = new Date(year, month + delta, 1, 12)
  return { year: date.getFullYear(), month: date.getMonth() }
}

function monthTitle(year: number, month: number): string {
  return capitalize(format(new Date(year, month, 1, 12), "MMMM 'de' yyyy", { locale: es }))
}

function Heatmap({
  countsByDay,
  today,
  selectedDay,
  onSelectDay,
}: {
  countsByDay: Record<string, number>
  today: string
  selectedDay: string
  onSelectDay: (iso: string) => void
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const heatmap = useMemo(() => buildHeatmap(countsByDay, today, HEATMAP_WEEKS), [countsByDay, today])
  const totalYearGames = useMemo(
    () => heatmap.weeks.flatMap((week) => week.days).reduce((sum, day) => sum + day.count, 0),
    [heatmap],
  )

  useEffect(() => {
    const element = scrollRef.current
    if (!element) return
    // Mostrar siempre las semanas más recientes, también al girar el móvil.
    const scrollToLatest = () => {
      element.scrollLeft = element.scrollWidth
    }
    scrollToLatest()
    const observer = new ResizeObserver(scrollToLatest)
    observer.observe(element)
    return () => observer.disconnect()
  }, [heatmap.weeks.length])

  const describeDay = (day: HeatmapDay) => {
    const dateLabel = formatGameDate(day.date, 'long')
    if (day.isFuture) return `${capitalize(dateLabel)}: día futuro`
    if (day.count === 0) return `${capitalize(dateLabel)}: sin partidas`
    return `${capitalize(dateLabel)}: ${day.count} ${pluralize(day.count, 'partida', 'partidas')}`
  }

  return (
    <section className="panel animate-rise p-4 sm:p-6" aria-labelledby="heatmap-title" style={{ animationDelay: '120ms' }}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="heatmap-title" className="font-display text-xl font-semibold tracking-tight text-cream">
            Mapa de juego
          </h2>
          <p className="mt-1 text-sm text-mist">
            Cada cuadrito es un día. Más brillante, más partidas. Toca uno para ver esa fecha en el calendario.
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
          <span className="rounded-full border border-parques-green/25 bg-parques-green/10 px-3 py-1 text-xs font-semibold text-[#9df5c4]">
            {totalYearGames} {pluralize(totalYearGames, 'partida', 'partidas')} en el último año
          </span>
          <div className="flex items-center gap-1.5 text-[0.65rem] font-semibold text-fog">
            <span>Menos</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <span key={level} className={`heat-cell heat-${level} !h-2.5 !w-2.5 !rounded-[0.2rem]`} />
            ))}
            <span>Más</span>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="thin-scroll mt-5 overflow-x-auto pb-2">
        <div className="min-w-max">
          <div className="flex gap-[3px]">
            <div className="w-7 shrink-0" aria-hidden="true" />
            <div className="relative h-5" style={{ width: heatmap.weeks.length * HEAT_STEP }}>
              {heatmap.monthLabels.map((item) => (
                <span
                  key={`${item.weekIndex}-${item.label}`}
                  className="absolute top-0 text-[0.65rem] leading-none font-semibold text-fog"
                  style={{ left: item.weekIndex * HEAT_STEP }}
                >
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          <div className="flex gap-[3px]">
            <div className="grid w-7 shrink-0 gap-[3px]" aria-hidden="true">
              {['Lun', '', 'Mié', '', 'Vie', '', 'Dom'].map((label, index) => (
                <span key={index} className="flex h-3 items-center text-[0.6rem] leading-none text-fog">
                  {label}
                </span>
              ))}
            </div>

            {heatmap.weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="grid gap-[3px]">
                {week.days.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    className={cn(
                      'heat-cell',
                      `heat-${day.level}`,
                      day.isFuture && 'heat-cell-future',
                      selectedDay === day.date && 'heat-cell-selected',
                    )}
                    title={describeDay(day)}
                    aria-label={describeDay(day)}
                    aria-pressed={selectedDay === day.date}
                    onClick={() => onSelectDay(day.date)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export function DashboardPage() {
  const { data, isPending, error, refetch } = useAppData()
  const queryClient = useQueryClient()
  const [now] = useState(() => new Date())
  const today = todayISO(now)
  const [period, setPeriod] = useState<PeriodPreset>('week')

  const [selectedDay, setSelectedDay] = useState(today)
  const [calendarMonth, setCalendarMonth] = useState(() => ({ year: now.getFullYear(), month: now.getMonth() }))
  const [recordOpen, setRecordOpen] = useState(false)
  const [recordDate, setRecordDate] = useState(today)
  const [editingGame, setEditingGame] = useState<GameWithPlayers | null>(null)
  const [deletingGame, setDeletingGame] = useState<GameWithPlayers | null>(null)

  const deleteMutation = useMutation({
    mutationFn: (gameId: string) => deleteGame(gameId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: APP_DATA_KEY })
      toast.success('Partida eliminada. El ranking ya está actualizado.')
      setDeletingGame(null)
    },
    onError: (mutationError) => {
      toast.error(mutationError instanceof Error ? mutationError.message : 'No se pudo eliminar la partida.')
    },
  })

  const charactersById = useMemo(
    () => new Map((data?.characters ?? []).map((character) => [character.id, character])),
    [data],
  )
  const finishedGames = useMemo(() => (data ? getFinishedGames(data) : []), [data])
  const countsByDay = useMemo(() => (data ? countGamesByDay(data.games) : {}), [data])
  const periodRanking = useMemo(
    () => (data ? getRanking(computeCharacterStats(data, getPeriodRange(period, now))) : []),
    [data, period, now],
  )
  const leader = periodRanking[0]
  const rankedRows = withRankingPositions(periodRanking)
  const activeCharacters = (data?.characters ?? []).filter((character) => character.is_active).length
  const totalDays = Object.keys(countsByDay).length

  const monthGrid = useMemo(
    () => buildMonthGrid(calendarMonth.year, calendarMonth.month, today),
    [calendarMonth, today],
  )
  const gamesForDay = useMemo(
    () => finishedGames.filter((game) => game.played_on === selectedDay),
    [finishedGames, selectedDay],
  )
  const monthGameCount = useMemo(
    () =>
      finishedGames.filter((game) => {
        const date = fromISODate(game.played_on)
        return date.getFullYear() === calendarMonth.year && date.getMonth() === calendarMonth.month
      }).length,
    [finishedGames, calendarMonth],
  )

  if (isPending) {
    return (
      <div className="space-y-5">
        <div className="h-28 animate-pulse rounded-3xl bg-white/[0.04]" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-32 animate-pulse rounded-3xl bg-white/[0.045]" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-3xl bg-white/[0.04]" />
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
  }

  const openRecord = (date: string) => {
    setRecordDate(date)
    setRecordOpen(true)
  }

  const focusDay = (iso: string) => {
    setSelectedDay(iso)
    const date = fromISODate(iso)
    setCalendarMonth({ year: date.getFullYear(), month: date.getMonth() })
  }

  const handleCreated = (iso: string) => {
    focusDay(iso)
  }

  const selectedDateLabel = capitalize(formatGameDate(selectedDay, 'long'))

  return (
    <>
      <PageHeader
        eyebrow="Puntaje"
        title="Así va la casa."
        description="Mira de un vistazo qué días se ha jugado, quién lidera y registra las partidas de cualquier fecha."
        actions={
          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:flex-nowrap">
            <button
              type="button"
              className="btn btn-secondary shrink-0"
              onClick={() => openRecord(selectedDay)}
            >
              <CalendarPlus size={17} aria-hidden="true" />
              Agregar partida
            </button>
            <Link to="/mesa" className="btn btn-primary flex-1 sm:flex-none">
              <CirclePlay size={18} aria-hidden="true" />
              Nueva partida
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard
          icon={Dices}
          label="Partidas"
          value={String(finishedGames.length)}
          hint={
            finishedGames.length === 0
              ? 'La primera noche está pendiente'
              : `Repartidas en ${totalDays} ${pluralize(totalDays, 'día', 'días')} de juego`
          }
          accent="#8a8bff"
        />
        <StatCard
          icon={CalendarDays}
          label="Días jugados"
          value={String(totalDays)}
          hint={
            finishedGames.length === 0
              ? 'Sin partidas finalizadas'
              : `Última: ${formatGameDate(finishedGames[0].played_on, 'medium')}`
          }
          accent="#3fcb8e"
          delay={60}
        />
        <StatCard
          icon={UsersRound}
          label="Personajes activos"
          value={String(activeCharacters)}
          hint="Disponibles para elegir en la mesa"
          accent="#f27bb5"
          delay={120}
        />
        {leader ? (
          <Link
            to={`/personajes/${leader.character.id}`}
            className="panel animate-rise relative overflow-hidden"
            style={{ animationDelay: '180ms' }}
          >
            {leader.character.photo_path ? (
              <>
                <img
                  src={photoUrl(leader.character.photo_path) ?? undefined}
                  alt={leader.character.name}
                  className="absolute inset-0 h-full w-full object-cover transition duration-500 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/70 to-night-950/20" />
              </>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-brand-500/20 to-night-950" />
            )}

            <div className="absolute top-3 left-3">
              <span className="inline-flex items-center gap-1 rounded-full border border-parques-yellow/40 bg-night-950/80 px-2.5 py-1 text-[0.6rem] font-bold tracking-wide text-parques-yellow uppercase backdrop-blur-md">
                <Trophy size={10} aria-hidden="true" />
                Líder
              </span>
            </div>

            <div className="relative flex h-full min-h-[14rem] flex-col justify-end p-4">
              <p className="font-display truncate text-xl leading-none font-bold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                {leader.character.name}
              </p>
              <p className="mt-1.5 text-[0.7rem] font-semibold text-cream/90">
                {leader.wins} {pluralize(leader.wins, 'victoria', 'victorias')} · {formatPercent(leader.winRate)}
              </p>
            </div>
          </Link>
        ) : (
          <StatCard
            icon={Trophy}
            label="Líder"
            value="—"
            hint={`Sin partidas ${PERIOD_LABEL[period]}`}
            accent="#f6c453"
            delay={180}
          />
        )}
      </div>

      {/* Ranking del periodo: del 2º al último */}
      <section
        className="panel animate-rise mt-5 overflow-hidden lg:mt-6"
        aria-labelledby="home-ranking-title"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <p className="eyebrow">Ranking</p>
            <h2 id="home-ranking-title" className="font-display mt-1 text-xl font-semibold tracking-tight text-cream">
              Tabla de posiciones
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-fog">
              Del 1º al último con partidas {PERIOD_LABEL[period]}; si empatan en partidas y victorias comparten
              puesto. Gana quien tenga más victorias.
            </p>
          </div>
          <div
            role="group"
            aria-label="Periodo del ranking"
            className="flex shrink-0 flex-wrap gap-1.5"
          >
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={period === option.value}
                onClick={() => setPeriod(option.value)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                  period === option.value
                    ? 'border-brand-300/60 bg-brand-500/25 text-white shadow-[0_10px_24px_-14px_rgba(108,105,255,.9)]'
                    : 'border-white/10 bg-white/[0.035] text-mist hover:border-white/20 hover:text-cream',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {rankedRows.length === 0 ? (
          <div className="px-4 py-7 text-center text-sm text-mist sm:px-5">
            No hay partidas finalizadas {PERIOD_LABEL[period]}. Elige otro periodo para ver el ranking.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed border-collapse text-left">
              <colgroup>
                <col className="w-8 sm:w-12" />
                <col />
                <col className="w-9 sm:w-24" />
                <col className="w-8 sm:w-24" />
                <col className="w-10 sm:w-24" />
              </colgroup>
              <thead>
                <tr className="text-[0.58rem] font-bold tracking-[0.1em] text-fog uppercase sm:text-[0.64rem] sm:tracking-[0.14em]">
                  <th scope="col" className="py-2.5 pr-1 pl-3 font-bold sm:pr-3 sm:pl-5">
                    #
                  </th>
                  <th scope="col" className="px-1 py-2.5 font-bold sm:px-3">
                    Personaje
                  </th>
                  <th scope="col" className="px-1 py-2.5 text-right font-bold sm:px-3">
                    <span className="sm:hidden">PJ</span>
                    <span className="hidden sm:inline">Partidas</span>
                  </th>
                  <th scope="col" className="px-1 py-2.5 text-right font-bold sm:px-3">
                    <span className="sm:hidden">V</span>
                    <span className="hidden sm:inline">Victorias</span>
                  </th>
                  <th scope="col" className="py-2.5 pr-3 pl-1 text-right font-bold sm:pr-5 sm:pl-3">
                    <span className="sm:hidden">%</span>
                    <span className="hidden sm:inline">% victorias</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rankedRows.map(({ row, rank, tied }) => (
                  <tr
                    key={row.character.id}
                    className={cn(
                      'border-t border-white/[0.055] transition hover:bg-white/[0.035]',
                      rank === 1 && 'bg-parques-yellow/[0.035]',
                    )}
                  >
                    <td className="py-2.5 pr-1 pl-3 align-middle sm:pr-3 sm:pl-5">
                      <span className="inline-flex items-center gap-1">
                        <PositionBadge position={rank} size="sm" />
                        {tied ? <span className="sr-only">(empatado)</span> : null}
                      </span>
                    </td>
                    <td className="min-w-0 px-1 py-2.5 align-middle sm:px-3">
                      <Link
                        to={`/personajes/${row.character.id}`}
                        className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-lg transition hover:text-white sm:gap-2.5"
                        aria-label={`Ver ficha de ${row.character.name}${tied ? ', empatado' : ''}`}
                      >
                        <Avatar character={row.character} size="xxs" className="sm:hidden" />
                        <Avatar character={row.character} size="xs" className="hidden sm:inline-flex" />
                        <span className="truncate text-xs font-semibold text-cream sm:text-sm">
                          {row.character.name}
                        </span>
                      </Link>
                    </td>
                    <td className="tabular px-1 py-2.5 text-right text-xs text-mist sm:px-3 sm:text-sm">
                      {row.games}
                    </td>
                    <td className="tabular px-1 py-2.5 text-right text-xs font-bold text-cream sm:px-3 sm:text-sm">
                      {row.wins}
                    </td>
                    <td className="tabular py-2.5 pr-3 pl-1 text-right text-xs text-mist sm:pr-5 sm:pl-3 sm:text-sm">
                      {formatPercent(row.winRate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="mt-5 lg:mt-6">
        <Heatmap countsByDay={countsByDay} today={today} selectedDay={selectedDay} onSelectDay={focusDay} />
      </div>

      <div className="mt-5 grid gap-5 lg:mt-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        {/* Calendario mensual */}
        <section className="panel animate-rise p-4 sm:p-5" aria-labelledby="calendar-title" style={{ animationDelay: '180ms' }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="calendar-title" className="font-display text-xl font-semibold tracking-tight text-cream">
                {monthTitle(calendarMonth.year, calendarMonth.month)}
              </h2>
              <p className="mt-0.5 text-xs text-fog">
                {monthGameCount === 0
                  ? 'Sin partidas registradas este mes'
                  : `${monthGameCount} ${pluralize(monthGameCount, 'partida', 'partidas')} este mes`}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="icon-button h-9 w-9 rounded-xl"
                onClick={() => setCalendarMonth((current) => shiftMonth(current.year, current.month, -1))}
                aria-label="Mes anterior"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const now = new Date()
                  setCalendarMonth({ year: now.getFullYear(), month: now.getMonth() })
                  setSelectedDay(today)
                }}
              >
                Hoy
              </button>
              <button
                type="button"
                className="icon-button h-9 w-9 rounded-xl"
                onClick={() => setCalendarMonth((current) => shiftMonth(current.year, current.month, 1))}
                aria-label="Mes siguiente"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-1.5" role="grid" aria-label="Calendario de partidas">
            {WEEKDAY_LABELS.map((label) => (
              <div
                key={label}
                role="columnheader"
                className="pb-1 text-center text-[0.62rem] font-bold tracking-[0.14em] text-fog uppercase"
              >
                {label}
              </div>
            ))}

            {monthGrid.map((day) => {
              const count = countsByDay[day.date] ?? 0
              const isSelected = selectedDay === day.date
              const label = `${formatGameDate(day.date, 'long')}: ${
                count === 0 ? 'sin partidas' : `${count} ${pluralize(count, 'partida', 'partidas')}`
              }`
              return (
                <button
                  key={day.date}
                  type="button"
                  role="gridcell"
                  onClick={() => {
                    setSelectedDay(day.date)
                    if (!day.inMonth) {
                      const date = fromISODate(day.date)
                      setCalendarMonth({ year: date.getFullYear(), month: date.getMonth() })
                    }
                  }}
                  aria-label={label}
                  aria-pressed={isSelected}
                  aria-current={day.isToday ? 'date' : undefined}
                  className={cn(
                    'group relative flex min-h-[3rem] flex-col justify-between rounded-xl border p-1 text-left transition sm:min-h-[4rem] sm:p-2',
                    day.inMonth ? 'bg-white/[0.025]' : 'bg-transparent opacity-35 hover:opacity-70',
                    count > 0
                      ? count >= 3
                        ? 'border-parques-green/35 bg-parques-green/[0.16] hover:border-parques-green/55'
                        : count === 2
                          ? 'border-parques-green/30 bg-parques-green/[0.11] hover:border-parques-green/50'
                          : 'border-parques-green/25 bg-parques-green/[0.07] hover:border-parques-green/45'
                      : 'border-white/[0.065] hover:border-white/20 hover:bg-white/[0.05]',
                    day.isToday && !isSelected && 'border-parques-yellow/55',
                    isSelected &&
                      'border-brand-300 bg-brand-500/20 ring-2 ring-brand-400/45 ring-offset-2 ring-offset-[#0b1029] hover:border-brand-300',
                  )}
                >
                  <span
                    className={cn(
                      'font-display tabular inline-flex h-6 min-w-6 items-center justify-center rounded-lg px-1 text-[0.78rem] font-bold leading-none sm:text-sm',
                      day.isToday ? 'bg-parques-yellow text-night-950' : 'text-cream/90',
                    )}
                  >
                    {day.day}
                  </span>

                  {count > 0 ? (
                    <span className="inline-flex w-fit items-center gap-1 rounded-full border border-parques-green/30 bg-night-950/45 px-1.5 py-0.5 text-[0.62rem] leading-none font-bold text-[#9df5c4]">
                      <span className="h-1.5 w-1.5 rounded-full bg-parques-green" aria-hidden="true" />
                      {count}
                    </span>
                  ) : (
                    <span className="hidden text-[0.6rem] font-medium text-fog group-hover:inline sm:inline">
                      {day.isToday ? 'Hoy' : ''}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.06] pt-3.5 text-[0.7rem] text-fog">
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-md border border-parques-green/40 bg-parques-green/25" />
              Día con partidas
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-md bg-parques-yellow" />
              Hoy
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-md border border-brand-300 bg-brand-500/30" />
              Día seleccionado
            </span>
          </div>
        </section>

        {/* Detalle del día seleccionado */}
        <section className="panel animate-rise flex min-w-0 flex-col p-4 sm:p-5" aria-labelledby="selected-day-title" style={{ animationDelay: '240ms' }}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow">Día seleccionado</p>
              <h2 id="selected-day-title" className="font-display mt-1.5 text-xl leading-tight font-semibold tracking-tight text-cream">
                {selectedDateLabel}
              </h2>
              <p className="mt-1 text-xs text-fog">
                {gamesForDay.length === 0
                  ? 'Sin partidas registradas'
                  : `${gamesForDay.length} ${pluralize(gamesForDay.length, 'partida', 'partidas')} en este día`}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm shrink-0"
              onClick={() => openRecord(selectedDay)}
            >
              <CalendarPlus size={15} aria-hidden="true" />
              Agregar partida
            </button>
          </div>

          <div className="mt-4 flex-1">
            {gamesForDay.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-night-950/25 px-4 py-8 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-brand-400/25 bg-brand-500/10 text-brand-300">
                  <CalendarPlus size={20} aria-hidden="true" />
                </span>
                <h3 className="font-display mt-3 text-base font-semibold text-cream">Este día no tiene partidas</h3>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-mist">
                  ¿Jugaron y faltó anotarlo? Elige quiénes jugaron y quién ganó esa noche.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm mt-4"
                  onClick={() => openRecord(selectedDay)}
                >
                  <CalendarPlus size={15} aria-hidden="true" />
                  Agregar partida de este día
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {gamesForDay.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    charactersById={charactersById}
                    hideDate
                    onEdit={(item) => setEditingGame(item)}
                    onDelete={(item) => setDeletingGame(item)}
                  />
                ))}
                <p className="flex items-start gap-2 px-1 pt-1 text-[0.7rem] leading-relaxed text-fog">
                  <Sparkles size={13} className="mt-0.5 shrink-0 text-brand-300" aria-hidden="true" />
                  Puedes editar la fecha y los puestos, o eliminar una partida. El ranking se recalcula al
                  instante.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      <RecordGameModal
        open={recordOpen}
        defaultDate={recordDate}
        onClose={() => setRecordOpen(false)}
        onCreated={handleCreated}
      />

      <EditGameModal
        open={Boolean(editingGame)}
        game={editingGame}
        charactersById={charactersById}
        onClose={() => setEditingGame(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingGame)}
        title="¿Eliminar esta partida?"
        message={
          deletingGame
            ? `Se borrará la partida del ${formatGameDate(deletingGame.played_on, 'long')} con sus ${deletingGame.players.length} participantes y puestos. El ranking y las estadísticas se recalcularán; esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Eliminar partida"
        cancelLabel="Conservar"
        tone="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deletingGame) deleteMutation.mutate(deletingGame.id)
        }}
        onClose={() => setDeletingGame(null)}
      />
    </>
  )
}
