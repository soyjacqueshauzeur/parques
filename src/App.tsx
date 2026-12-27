import { lazy } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppShell } from './components/layout/AppShell'
import { AppLoading, ConfigMissing } from './components/ui/States'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { queryClient } from './lib/queryClient'
import { LoginPage } from './pages/LoginPage'

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })),
)
const MesaPage = lazy(() => import('./pages/MesaPage').then((module) => ({ default: module.MesaPage })))
const RankingPage = lazy(() =>
  import('./pages/RankingPage').then((module) => ({ default: module.RankingPage })),
)
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((module) => ({ default: module.HistoryPage })),
)
const CharactersPage = lazy(() =>
  import('./pages/CharactersPage').then((module) => ({ default: module.CharactersPage })),
)
const CharacterDetailPage = lazy(() =>
  import('./pages/CharacterDetailPage').then((module) => ({ default: module.CharacterDetailPage })),
)

function AppRoutes() {
  const { status } = useAuth()

  if (status === 'loading') return <AppLoading />
  if (status === 'unconfigured') return <ConfigMissing />
  if (status === 'anonymous') return <LoginPage />

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="mesa" element={<MesaPage />} />
        <Route path="ranking" element={<RankingPage />} />
        <Route path="historial" element={<HistoryPage />} />
        <Route path="personajes" element={<CharactersPage />} />
        <Route path="personajes/:id" element={<CharacterDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="app-atmosphere" aria-hidden="true" />
        <HashRouter>
          <AppRoutes />
        </HashRouter>
        <Toaster
          position="top-center"
          theme="dark"
          closeButton
          toastOptions={{
            style: {
              background: '#111731',
              border: '1px solid rgba(160, 174, 255, 0.2)',
              color: '#f5f1e6',
              borderRadius: '1rem',
              boxShadow: '0 24px 60px -24px rgba(0, 0, 0, 0.9)',
            },
          }}
        />
      </AuthProvider>
    </QueryClientProvider>
  )
}
