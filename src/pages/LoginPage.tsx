import { useState, type CSSProperties } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck, Sparkles, Trophy, UserRound } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAuth } from '../hooks/useAuth'
import { cn } from '../lib/cn'
import { ParquesMark, ParquesTileStrip } from '../components/ui/ParquesMark'

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Escribe tu usuario.'),
  password: z.string().min(1, 'Escribe tu contraseña.'),
})

type LoginValues = z.infer<typeof loginSchema>

const RING_COLORS = ['#f6c453', '#4f8ff7', '#f05d6c', '#3fcb8e', '#f59e57', '#a47bfa', '#f27bb5', '#3dd6e8']

function BoardArt() {
  const cells = []
  let ringIndex = 0
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      let style: CSSProperties | undefined
      let className = 'rounded-[0.42rem]'

      const topLeft = row <= 1 && col <= 1
      const topRight = row <= 1 && col >= 7
      const bottomLeft = row >= 7 && col <= 1
      const bottomRight = row >= 7 && col >= 7
      const onRing = row === 0 || row === 8 || col === 0 || col === 8

      if (topLeft) {
        style = { background: 'linear-gradient(145deg, rgba(246,196,83,.95), rgba(246,196,83,.45))' }
        className += ' shadow-[0_0_18px_rgba(246,196,83,.25)]'
      } else if (topRight) {
        style = { background: 'linear-gradient(145deg, rgba(79,143,247,.95), rgba(79,143,247,.45))' }
        className += ' shadow-[0_0_18px_rgba(79,143,247,.25)]'
      } else if (bottomLeft) {
        style = { background: 'linear-gradient(145deg, rgba(240,93,108,.95), rgba(240,93,108,.45))' }
        className += ' shadow-[0_0_18px_rgba(240,93,108,.25)]'
      } else if (bottomRight) {
        style = { background: 'linear-gradient(145deg, rgba(63,203,142,.95), rgba(63,203,142,.45))' }
        className += ' shadow-[0_0_18px_rgba(63,203,142,.25)]'
      } else if (onRing) {
        style = { background: RING_COLORS[ringIndex % RING_COLORS.length], opacity: 0.72 }
        ringIndex += 1
      }

      cells.push(
        <span
          key={`${row}-${col}`}
          aria-hidden="true"
          className={className}
          style={style}
        />,
      )
    }
  }

  return (
    <div className="relative mx-auto w-full max-w-[22rem]">
      <div
        aria-hidden="true"
        className="absolute inset-6 rounded-full bg-brand-500/30 blur-3xl"
      />
      <div className="panel sheen relative aspect-square p-5 sm:p-6">
        <div className="grid h-full w-full grid-cols-9 grid-rows-9 gap-1.5 sm:gap-2">{cells}</div>

        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="flex h-[31%] w-[31%] flex-col items-center justify-center rounded-full border border-white/15 bg-night-950/90 shadow-[0_18px_40px_-12px_rgba(0,0,0,.9),inset_0_1px_0_rgba(255,255,255,.12)] backdrop-blur-md">
            <ParquesMark size={34} />
            <span className="font-display mt-1.5 text-[0.6rem] font-bold tracking-[0.2em] text-cream/80 uppercase">
              Parqués
            </span>
          </div>
        </div>
      </div>

      <div className="animate-float absolute -top-5 -right-3 sm:-right-7" style={{ '--tilt': '4deg' } as CSSProperties}>
        <div className="flex items-center gap-2.5 rounded-2xl border border-parques-yellow/35 bg-[#171728]/90 px-3.5 py-2.5 shadow-[0_18px_40px_-16px_rgba(0,0,0,.9)] backdrop-blur-xl">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-parques-yellow/20 text-parques-yellow">
            <Trophy size={16} aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <p className="text-[0.62rem] font-bold tracking-[0.16em] text-mist uppercase">Puesto</p>
            <p className="font-display text-lg font-bold text-cream">1º</p>
          </div>
        </div>
      </div>

      <div
        className="animate-float absolute -bottom-6 -left-3 sm:-left-8"
        style={{ animationDelay: '-2.2s', '--tilt': '-3deg' } as CSSProperties}
      >
        <div className="rounded-2xl border border-brand-400/30 bg-[#11152f]/92 px-4 py-3 shadow-[0_18px_40px_-16px_rgba(0,0,0,.9)] backdrop-blur-xl">
          <p className="text-[0.62rem] font-bold tracking-[0.16em] text-brand-300 uppercase">Regla de la casa</p>
          <p className="font-display mt-0.5 text-sm font-semibold text-cream">Menor suma de puestos gana</p>
          <ParquesTileStrip className="mt-2" tiles={9} />
        </div>
      </div>
    </div>
  )
}

export function LoginPage() {
  const { signIn } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [errorNonce, setErrorNonce] = useState(0)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: 'hauzuer', password: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      await signIn(values.username, values.password)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'No se pudo iniciar sesión.')
      setErrorNonce((value) => value + 1)
    }
  })

  const fieldWithError = (hasError: boolean) => cn('field pl-11', hasError && 'border-parques-red/60')

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden="true" className="orb top-[-8rem] left-[-6rem] h-80 w-80 bg-brand-500/45" />
      <div aria-hidden="true" className="orb right-[-7rem] bottom-[-6rem] h-96 w-96 bg-parques-cyan/15" />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-6 sm:px-8 lg:px-10">
        <header className="animate-rise flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ParquesMark size={38} />
            <div className="leading-tight">
              <p className="font-display text-lg font-bold tracking-tight text-cream">Parqués Familiar</p>
              <p className="text-[0.68rem] font-semibold tracking-[0.18em] text-fog uppercase">Casa Hauzeur</p>
            </div>
          </div>
          <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-mist sm:inline-flex">
            <ShieldCheck size={14} className="text-parques-green" aria-hidden="true" />
            Acceso privado
          </span>
        </header>

        <div className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:py-14">
          <section className="animate-rise mx-auto w-full max-w-xl text-center lg:mx-0 lg:text-left" style={{ animationDelay: '80ms' }}>
            <p className="eyebrow inline-flex items-center gap-2">
              <Sparkles size={13} aria-hidden="true" />
              El marcador de la familia
            </p>
            <h1 className="display-title mt-4 text-[2.9rem] text-cream sm:text-6xl xl:text-[4.6rem]">
              La noche es de{' '}
              <span className="relative inline-block">
                <span className="bg-gradient-to-r from-parques-yellow via-parques-orange to-parques-pink bg-clip-text text-transparent">
                  Parqués.
                </span>
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-md text-[0.98rem] leading-relaxed text-mist sm:text-lg lg:mx-0">
              Elijan sus personajes, repartan los colores y que la mesa hable. Aquí quedan los puestos, las
              victorias y la gloria de cada noche.
            </p>

            <div className="mt-8 hidden justify-center lg:flex lg:justify-start">
              <BoardArt />
            </div>

            <div className="mt-10 hidden flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-fog lg:flex">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-parques-yellow" /> 2 a 8 personajes
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-parques-blue" /> Color distinto por partida
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-parques-green" /> Historial y ranking siempre listos
              </span>
            </div>
          </section>

          <section className="animate-rise mx-auto w-full max-w-md" style={{ animationDelay: '160ms' }}>
            <div className="panel sheen p-6 sm:p-8">
              <div className="mb-7">
                <p className="eyebrow">Mesa privada</p>
                <h2 className="font-display mt-2 text-[1.8rem] leading-tight font-bold tracking-tight text-cream sm:text-[2rem]">
                  Entrar a la mesa
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-mist">
                  Ingresa con el usuario de la familia. No hay registro ni recuperación de contraseña.
                </p>
              </div>

              <form onSubmit={onSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="username" className="label">
                    Usuario
                  </label>
                  <div className="relative">
                    <UserRound
                      size={18}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fog"
                    />
                    <input
                      id="username"
                      type="text"
                      inputMode="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="hauzuer"
                      className={fieldWithError(Boolean(errors.username))}
                      aria-invalid={errors.username ? 'true' : undefined}
                      aria-describedby={errors.username ? 'username-error' : undefined}
                      {...register('username')}
                    />
                  </div>
                  {errors.username ? (
                    <p id="username-error" className="mt-1.5 text-xs font-medium text-parques-red">
                      {errors.username.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="password" className="label">
                    Contraseña
                  </label>
                  <div className="relative">
                    <LockKeyhole
                      size={18}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fog"
                    />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className={cn(fieldWithError(Boolean(errors.password)), 'pr-12')}
                      aria-invalid={errors.password ? 'true' : undefined}
                      aria-describedby={errors.password ? 'password-error' : undefined}
                      {...register('password')}
                    />
                    <button
                      type="button"
                      className="absolute top-1/2 right-2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-fog transition hover:bg-white/5 hover:text-cream"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                  </div>
                  {errors.password ? (
                    <p id="password-error" className="mt-1.5 text-xs font-medium text-parques-red">
                      {errors.password.message}
                    </p>
                  ) : null}
                </div>

                {formError ? (
                  <div
                    key={errorNonce}
                    role="alert"
                    className="animate-shake flex items-start gap-2.5 rounded-2xl border border-parques-red/30 bg-parques-red/10 px-3.5 py-3 text-sm font-medium text-[#ffc2c8]"
                  >
                    <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                ) : null}

                <button type="submit" className="btn btn-primary btn-lg mt-2 w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                      />
                      Entrando…
                    </>
                  ) : (
                    <>
                      Entrar
                      <ArrowRight size={18} aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 flex items-start gap-2.5 border-t border-white/[0.07] pt-5 text-xs leading-relaxed text-fog">
                <LockKeyhole size={14} className="mt-0.5 shrink-0 text-brand-300" aria-hidden="true" />
                <p>
                  Sesión protegida por Neon Auth. La contraseña se envía cifrada a Neon y nunca se guarda en este
                  dispositivo.
                </p>
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-fog lg:hidden">
              <ParquesTileStrip className="mb-3 justify-center" tiles={8} />
              Hecho para las noches de juego de la familia Hauzeur.
            </p>
          </section>
        </div>
      </div>
    </main>
  )
}
