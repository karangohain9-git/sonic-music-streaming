import { motion } from 'framer-motion'
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { SonicLogo } from '@/components/layout/SonicLogo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { loginSchema } from '@/schemas/auth'
import { useAuthStore } from '@/stores/useAuthStore'

interface LoginFieldErrors {
  email?: string
  password?: string
}

function resolveSafeRedirect(
  state: unknown,
  searchParams: URLSearchParams,
): string {
  const stateFrom =
    state && typeof state === 'object' && 'from' in state
      ? (state as { from?: unknown }).from
      : undefined
  const queryRedirect =
    searchParams.get('redirect') ?? searchParams.get('from') ?? undefined

  const candidate =
    typeof stateFrom === 'string'
      ? stateFrom
      : typeof queryRedirect === 'string'
        ? queryRedirect
        : '/'

  // Prevent open redirects to external URLs or protocol-relative paths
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

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const user = useAuthStore((s) => s.user)
  const session = useAuthStore((s) => s.session)
  const isLoading = useAuthStore((s) => s.isLoading)
  const authError = useAuthStore((s) => s.error)
  const signIn = useAuthStore((s) => s.signIn)
  const clearError = useAuthStore((s) => s.clearError)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({})

  const redirectTo = resolveSafeRedirect(location.state, searchParams)

  useEffect(() => {
    clearError()
    return () => {
      clearError()
    }
  }, [clearError])

  if (user && session) {
    return <Navigate to={redirectTo} replace />
  }

  const handleEmailChange = (value: string) => {
    setEmail(value)
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }))
    }
    if (authError) clearError()
  }

  const handlePasswordChange = (value: string) => {
    setPassword(value)
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }))
    }
    if (authError) clearError()
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isLoading) return

    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) {
      const nextErrors: LoginFieldErrors = {}
      for (const issue of parsed.error.issues) {
        const field = issue.path[0]
        if (field === 'email' && !nextErrors.email) {
          nextErrors.email = issue.message
        } else if (field === 'password' && !nextErrors.password) {
          nextErrors.password = issue.message
        }
      }
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    const result = await signIn(parsed.data)
    if (!result.error) {
      navigate(redirectTo, { replace: true })
    }
  }

  const signupTarget =
    redirectTo !== '/'
      ? `/signup?redirect=${encodeURIComponent(redirectTo)}`
      : '/signup'

  return (
    <div className="relative flex min-h-dvh flex-col justify-between bg-background px-4 py-6 text-foreground sm:px-6 sm:py-10">
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
        <SonicLogo showTagline />
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:bg-card-hover hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to browsing</span>
        </Link>
      </div>

      {/* Centered Auth Card */}
      <main className="mx-auto my-8 w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-2xl shadow-black/50 sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-primary/40 to-transparent"
          />

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold tracking-widest text-primary uppercase">
              SONIC Account
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Sign in to SONIC
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Access your liked tracks, saved albums, followed artists, and custom playlists.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {authError && (
              <div
                role="alert"
                className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                {authError}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-foreground/90"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  disabled={isLoading}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? 'login-email-error' : undefined
                  }
                  className="h-11 bg-secondary pl-9"
                  autoFocus
                />
              </div>
              {fieldErrors.email && (
                <p
                  id="login-email-error"
                  className="text-xs font-medium text-destructive"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-foreground/90"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  disabled={isLoading}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password ? 'login-password-error' : undefined
                  }
                  className="h-11 bg-secondary pr-10 pl-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  disabled={isLoading}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p
                  id="login-password-error"
                  className="text-xs font-medium text-destructive"
                >
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="mt-2 h-11 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-md transition-colors hover:bg-primary-hover"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign in</span>
              )}
            </Button>
          </form>

          <div className="mt-6 space-y-3 border-t border-border pt-5 text-center text-xs text-muted-foreground">
            <p>
              Don&apos;t have a SONIC account?{' '}
              <Link
                to={signupTarget}
                className="font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
              >
                Create one
              </Link>
            </p>
            <p>
              <Link
                to="/"
                className="inline-flex items-center gap-1 font-medium text-foreground/80 transition-colors hover:text-foreground hover:underline"
              >
                Continue browsing &amp; listening without signing in
              </Link>
            </p>
          </div>
        </motion.div>
      </main>

      {/* Subtle Footer */}
      <footer className="mx-auto w-full max-w-5xl text-center text-[11px] text-muted-foreground">
        SONIC · Your Music. Your Vibe.
      </footer>
    </div>
  )
}
