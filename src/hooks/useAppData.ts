import { useQuery } from '@tanstack/react-query'
import { fetchAppData } from '../lib/api'
import { APP_DATA_KEY } from '../lib/queryClient'
import { useAuth } from './useAuth'

export function useAppData() {
  const { status } = useAuth()
  return useQuery({
    queryKey: APP_DATA_KEY,
    queryFn: fetchAppData,
    enabled: status === 'authenticated',
  })
}
