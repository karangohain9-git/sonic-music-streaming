import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/useAuthStore'

export interface RequireAuthOptions {
  redirectTo?: string
  onRedirect?: () => void
}

function sanitizeRedirectPath(candidate: string | undefined): string {
  if (!candidate) return '/'
  if (
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.startsWith('/login') ||
    candidate.startsWith('/signup')
  ) {
    return '/'
  }
  return candidate
}

function buildAuthTarget(
  authRoute: '/login' | '/signup',
  redirectPath: string,
): string {
  const safePath = sanitizeRedirectPath(redirectPath)
  if (safePath === '/') {
    return authRoute
  }
  return `${authRoute}?redirect=${encodeURIComponent(safePath)}`
}

export function useRequireAuth() {
  const navigate = useNavigate()
  const location = useLocation()

  const user = useAuthStore((s) => s.user)
  const session = useAuthStore((s) => s.session)
  const isInitialized = useAuthStore((s) => s.isInitialized)

  const isAuthenticated = Boolean(user && session)
  const currentPath = `${location.pathname}${location.search}${location.hash}`

  const loginTarget = useCallback(
    (redirectTo?: string) =>
      buildAuthTarget('/login', redirectTo ?? currentPath),
    [currentPath],
  )

  const signupTarget = useCallback(
    (redirectTo?: string) =>
      buildAuthTarget('/signup', redirectTo ?? currentPath),
    [currentPath],
  )

  const requireAuth = useCallback(
    (options?: RequireAuthOptions): boolean => {
      if (isAuthenticated) {
        return true
      }

      // Avoid redirecting while initial auth session is still restoring
      if (!isInitialized) {
        return false
      }

      options?.onRedirect?.()
      navigate(loginTarget(options?.redirectTo))
      return false
    },
    [isAuthenticated, isInitialized, loginTarget, navigate],
  )

  return {
    user,
    session,
    isInitialized,
    isAuthenticated,
    loginTarget,
    signupTarget,
    requireAuth,
  }
}
