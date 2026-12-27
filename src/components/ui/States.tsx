import { LoaderCircle, RefreshCw, Settings2, WifiOff } from 'lucide-react'
import { ParquesMark } from './ParquesMark'

export function AppLoading({ label = 'Cargando la mesa…' }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="relative">
        <span aria-hidden="true" className="absolute -inset-5 rounded-full bg-brand-500/25 blur-2xl" />
        <ParquesMark size={52} className="animate-float relative" />
      </div>
      <div className="flex items-center gap-2 text-sm font-medium text-mist">
        <LoaderCircle size={16} className="animate-spin text-brand-300" aria-hidden="true" />
        {label}
      </div>
    </div>
  )
}

export function ErrorState({
  message,
  onRetry,
  title = 'No se pudo cargar la información',
}: {
  message?: string
  onRetry?: () => void
  title?: string
}) {
  return (
    <div className="panel flex flex-col items-center px-6 py-12 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-parques-red/30 bg-parques-red/10 text-parques-red">
        <WifiOff size={24} aria-hidden="true" />
      </span>
      <h2 className="font-display mt-4 text-xl font-semibold text-cream">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-mist">
        {message || 'Revisa tu conexión e inténtalo de nuevo.'}
      </p>
      {onRetry ? (
        <button type="button" className="btn btn-secondary mt-5" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden="true" />
          Reintentar
        </button>
      ) : null}
    </div>
  )
}

export function ConfigMissing() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="panel w-full max-w-lg p-7 sm:p-9">
        <span className="grid h-12 w-12 place-items-center rounded-2xl border border-brand-400/30 bg-brand-500/10 text-brand-300">
          <Settings2 size={22} aria-hidden="true" />
        </span>
        <p className="eyebrow mt-5">Configuración pendiente</p>
        <h1 className="display-title mt-2 text-3xl text-cream">Falta conectar Neon</h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">
          Este entorno no tiene las URLs públicas de Neon Auth y Data API. Configura estas variables y vuelve a
          construir la app:
        </p>
        <pre className="panel-inset thin-scroll mt-4 overflow-x-auto p-4 text-xs leading-relaxed text-brand-200">
          {`VITE_NEON_AUTH_URL=https://…/auth\nVITE_NEON_DATA_API_URL=https://…/rest/v1`}
        </pre>
        <p className="mt-4 text-xs leading-relaxed text-fog">
          En local se leen de <code className="text-mist">.env.local</code>; en GitHub Pages se configuran como
          variables del repositorio. Nunca uses aquí la cadena de conexión de Postgres.
        </p>
      </div>
    </div>
  )
}
