import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'framer-motion'
import { useEffect, type ReactNode } from 'react'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useRecentlyPlayedStore } from '@/stores/useRecentlyPlayedStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
    },
  },
})

interface ProvidersProps {
  children: ReactNode
}

export function Providers({ children }: ProvidersProps) {
  const initialize = useAuthStore((s) => s.initialize)
  const subscribeToAuthChanges = useAuthStore((s) => s.subscribeToAuthChanges)
  const isInitialized = useAuthStore((s) => s.isInitialized)
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const sessionUserId = useAuthStore((s) => s.session?.user?.id ?? null)

  const loadUserLibrary = useLibraryStore((s) => s.loadUserLibrary)
  const resetPersonalLibrary = useLibraryStore((s) => s.resetPersonalLibrary)
  const syncRecentlyPlayedScope = useRecentlyPlayedStore((s) => s.syncAuthScope)

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges()
    void initialize()
    return unsubscribe
  }, [initialize, subscribeToAuthChanges])

  useEffect(() => {
    const authenticatedUserId =
      isInitialized && userId && sessionUserId && userId === sessionUserId
        ? sessionUserId
        : null

    syncRecentlyPlayedScope(authenticatedUserId, isInitialized)

    if (!isInitialized) return

    if (authenticatedUserId) {
      void loadUserLibrary(authenticatedUserId)
    } else {
      resetPersonalLibrary()
    }
  }, [
    isInitialized,
    userId,
    sessionUserId,
    loadUserLibrary,
    resetPersonalLibrary,
    syncRecentlyPlayedScope,
  ])

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </QueryClientProvider>
  )
}
