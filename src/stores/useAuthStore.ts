import type { Session, Subscription, User } from '@supabase/supabase-js'
import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import type { LoginInput, SignupInput } from '@/schemas/auth'
import {
  authService,
  type AuthResult,
  type AuthSessionPayload,
} from '@/services/authService'
import type { UserProfile } from '@/types/user'

export interface AuthState {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  isInitialized: boolean
  isLoading: boolean
  error: string | null
  initialize: () => Promise<void>
  signIn: (input: LoginInput) => Promise<AuthResult<AuthSessionPayload>>
  signUp: (input: SignupInput) => Promise<AuthResult<AuthSessionPayload>>
  signOut: () => Promise<AuthResult<true>>
  setSession: (session: Session | null, profile?: UserProfile | null) => void
  clearError: () => void
  subscribeToAuthChanges: () => () => void
}

let activeProfileRequestId = 0
let initializePromise: Promise<void> | null = null
let activeSubscription: Subscription | null = null
let subscriberCount = 0
let pendingProfileTimer: number | null = null

function clearPendingProfileTimer() {
  if (pendingProfileTimer !== null) {
    window.clearTimeout(pendingProfileTimer)
    pendingProfileTimer = null
  }
}

function getUnexpectedErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback
}

export const useAuthStore = create<AuthState>((set, get) => {
  const loadProfileForUser = async (userId: string) => {
    const requestId = ++activeProfileRequestId
    try {
      const profileResult = await authService.getProfile(userId)

      // Discard stale responses if user signed out or switched accounts mid-flight
      if (requestId !== activeProfileRequestId || get().user?.id !== userId) {
        return
      }

      if (profileResult.error) {
        set({ profile: null })
        return
      }

      set({ profile: profileResult.data })
    } catch {
      if (requestId !== activeProfileRequestId || get().user?.id !== userId) {
        return
      }
      set({ profile: null })
    }
  }

  return {
    user: null,
    session: null,
    profile: null,
    isInitialized: false,
    isLoading: false,
    error: null,

    initialize: async () => {
      if (get().isInitialized) return
      if (initializePromise) return initializePromise

      initializePromise = (async () => {
        set({ isLoading: true, error: null })
        const initRequestId = ++activeProfileRequestId

        try {
          const sessionResult = await authService.getSession()
          if (initRequestId !== activeProfileRequestId) {
            set({ isInitialized: true, isLoading: false })
            return
          }

          if (sessionResult.error) {
            set({
              user: null,
              session: null,
              profile: null,
              isInitialized: true,
              isLoading: false,
              error: sessionResult.error.message,
            })
            return
          }

          const currentSession = sessionResult.data
          if (!currentSession) {
            // Anonymous browsing is valid; keep state null without setting an error
            set({
              user: null,
              session: null,
              profile: null,
              isInitialized: true,
              isLoading: false,
              error: null,
            })
            return
          }

          const profileResult = await authService.getProfile(currentSession.user.id)

          // Check if auth state changed while profile was loading
          if (initRequestId !== activeProfileRequestId) {
            set({ isInitialized: true, isLoading: false })
            return
          }

          set({
            user: currentSession.user,
            session: currentSession,
            profile: profileResult.error ? null : profileResult.data,
            isInitialized: true,
            isLoading: false,
            error: null,
          })
        } catch (err) {
          if (initRequestId !== activeProfileRequestId) {
            set({ isInitialized: true, isLoading: false })
            return
          }

          set({
            user: null,
            session: null,
            profile: null,
            isInitialized: true,
            isLoading: false,
            error: getUnexpectedErrorMessage(
              err,
              'Failed to initialize authentication.',
            ),
          })
        }
      })()

      try {
        await initializePromise
      } finally {
        initializePromise = null
      }
    },

    signIn: async (input) => {
      set({ isLoading: true, error: null })

      try {
        const result = await authService.signIn(input)

        if (result.error) {
          set({
            isLoading: false,
            error: result.error.message,
          })
          return result
        }

        clearPendingProfileTimer()
        activeProfileRequestId += 1
        set({
          user: result.data.user,
          session: result.data.session,
          profile: result.data.profile,
          isInitialized: true,
          isLoading: false,
          error: null,
        })
        return result
      } catch (err) {
        const message = getUnexpectedErrorMessage(
          err,
          'An unexpected error occurred during sign in.',
        )
        set({
          isLoading: false,
          error: message,
        })
        return {
          data: null,
          error: {
            message,
            code: 'unexpected_error',
          },
        }
      }
    },

    signUp: async (input) => {
      set({ isLoading: true, error: null })

      try {
        const result = await authService.signUp(input)

        if (result.error) {
          set({
            isLoading: false,
            error: result.error.message,
          })
          return result
        }

        clearPendingProfileTimer()
        activeProfileRequestId += 1

        if (result.data.session) {
          set({
            user: result.data.user,
            session: result.data.session,
            profile: result.data.profile,
            isInitialized: true,
            isLoading: false,
            error: null,
          })
        } else {
          // Email confirmation required; no active authenticated session yet
          set({
            user: null,
            session: null,
            profile: null,
            isInitialized: true,
            isLoading: false,
            error: null,
          })
        }

        return result
      } catch (err) {
        const message = getUnexpectedErrorMessage(
          err,
          'An unexpected error occurred during sign up.',
        )
        set({
          isLoading: false,
          error: message,
        })
        return {
          data: null,
          error: {
            message,
            code: 'unexpected_error',
          },
        }
      }
    },

    signOut: async () => {
      set({ isLoading: true, error: null })

      try {
        const result = await authService.signOut()

        if (result.error) {
          set({
            isLoading: false,
            error: result.error.message,
          })
          return result
        }

        clearPendingProfileTimer()
        activeProfileRequestId += 1
        set({
          user: null,
          session: null,
          profile: null,
          isInitialized: true,
          isLoading: false,
          error: null,
        })
        return result
      } catch (err) {
        const message = getUnexpectedErrorMessage(
          err,
          'An unexpected error occurred during sign out.',
        )
        set({
          isLoading: false,
          error: message,
        })
        return {
          data: null,
          error: {
            message,
            code: 'unexpected_error',
          },
        }
      }
    },

    setSession: (session, profile) => {
      clearPendingProfileTimer()
      activeProfileRequestId += 1

      if (!session) {
        set({
          user: null,
          session: null,
          profile: null,
        })
        return
      }

      const nextUser = session.user
      const sameUser = get().user?.id === nextUser.id

      if (profile !== undefined) {
        set({
          user: nextUser,
          session,
          profile,
        })
        return
      }

      set({
        user: nextUser,
        session,
        profile: sameUser ? get().profile : null,
      })

      if (!sameUser || get().profile === null) {
        pendingProfileTimer = window.setTimeout(() => {
          pendingProfileTimer = null
          void loadProfileForUser(nextUser.id)
        }, 0)
      }
    },

    clearError: () => set({ error: null }),

    subscribeToAuthChanges: () => {
      if (!activeSubscription) {
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          // Synchronize state immediately without awaiting Supabase inside this callback
          get().setSession(nextSession)
          if (!get().isInitialized) {
            set({ isInitialized: true })
          }
        })
        activeSubscription = subscription
      }

      subscriberCount += 1
      let unsubscribed = false

      return () => {
        if (unsubscribed) return
        unsubscribed = true
        subscriberCount = Math.max(0, subscriberCount - 1)

        if (subscriberCount === 0) {
          clearPendingProfileTimer()
          if (activeSubscription) {
            activeSubscription.unsubscribe()
            activeSubscription = null
          }
        }
      }
    },
  }
})
