import type { AuthError, Session, User } from '@supabase/supabase-js'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import {
  loginSchema,
  signupSchema,
  type LoginInput,
  type SignupInput,
} from '@/schemas/auth'
import type { UserProfile } from '@/types/user'

export interface AuthServiceError {
  message: string
  code?: string
  status?: number
}

export type AuthResult<T> =
  | { data: T; error: null }
  | { data: null; error: AuthServiceError }

export interface AuthSessionPayload {
  user: User
  session: Session | null
  profile: UserProfile | null
  needsEmailConfirmation: boolean
}

export interface UpdateProfileInput {
  displayName?: string
  handle?: string
  avatarInitials?: string
}

interface ProfileRow {
  id: string
  display_name: string
  handle: string
  email: string
  avatar_initials: string
  tier_label: string
}

const PROFILE_SELECT_COLUMNS =
  'id, display_name, handle, email, avatar_initials, tier_label'

const updateProfileSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, 'Display name is required')
      .max(60, 'Display name must be 60 characters or less')
      .optional(),
    handle: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^@[a-z0-9_]{2,30}$/,
        'Handle must start with @ and contain 2-30 lowercase letters, numbers, or underscores',
      )
      .optional(),
    avatarInitials: z
      .string()
      .trim()
      .min(1, 'Avatar initials must be at least 1 character')
      .max(4, 'Avatar initials must be 4 characters or less')
      .transform((value) => value.toUpperCase())
      .optional(),
  })
  .refine(
    (data) =>
      data.displayName !== undefined ||
      data.handle !== undefined ||
      data.avatarInitials !== undefined,
    'Provide at least one profile field to update',
  )

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    displayName: row.display_name,
    handle: row.handle,
    email: row.email,
    avatarInitials: row.avatar_initials,
    tierLabel: row.tier_label,
  }
}

function normalizeAuthError(error: AuthError | { message: string; code?: string; status?: number }): AuthServiceError {
  return {
    message: error.message || 'An unexpected authentication error occurred.',
    code: 'code' in error && typeof error.code === 'string' ? error.code : undefined,
    status: 'status' in error && typeof error.status === 'number' ? error.status : undefined,
  }
}

async function resolveAuthenticatedUserId(userId?: string): Promise<string | null> {
  if (userId) return userId
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) return null
  return data.user.id
}

export async function signUp(
  input: SignupInput,
): Promise<AuthResult<AuthSessionPayload>> {
  const parsed = signupSchema.safeParse(input)
  if (!parsed.success) {
    return {
      data: null,
      error: {
        message: parsed.error.issues[0]?.message ?? 'Invalid signup details.',
        code: 'validation_error',
      },
    }
  }

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        display_name: parsed.data.displayName,
      },
    },
  })

  if (error) {
    return { data: null, error: normalizeAuthError(error) }
  }

  if (!data.user) {
    return {
      data: null,
      error: {
        message: 'Signup succeeded without returning a user record.',
        code: 'missing_user',
      },
    }
  }

  // Only query public.profiles when an active authenticated session exists;
  // profiles RLS requires an authenticated user.
  let profile: UserProfile | null = null
  if (data.session) {
    const profileResult = await getProfile(data.user.id)
    profile = profileResult.data
  }

  return {
    data: {
      user: data.user,
      session: data.session,
      profile,
      needsEmailConfirmation: Boolean(data.user && !data.session),
    },
    error: null,
  }
}

export async function signIn(
  input: LoginInput,
): Promise<AuthResult<AuthSessionPayload>> {
  const parsed = loginSchema.safeParse(input)
  if (!parsed.success) {
    return {
      data: null,
      error: {
        message: parsed.error.issues[0]?.message ?? 'Invalid login credentials.',
        code: 'validation_error',
      },
    }
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error) {
    return { data: null, error: normalizeAuthError(error) }
  }

  if (!data.user) {
    return {
      data: null,
      error: {
        message: 'Authentication succeeded without returning a user record.',
        code: 'missing_user',
      },
    }
  }

  const profileResult = await getProfile(data.user.id)

  return {
    data: {
      user: data.user,
      session: data.session,
      profile: profileResult.data,
      needsEmailConfirmation: false,
    },
    error: null,
  }
}

export async function signOut(): Promise<AuthResult<true>> {
  const { error } = await supabase.auth.signOut()
  if (error) {
    return { data: null, error: normalizeAuthError(error) }
  }
  return { data: true, error: null }
}

export async function getSession(): Promise<AuthResult<Session | null>> {
  const { data, error } = await supabase.auth.getSession()
  if (error) {
    return { data: null, error: normalizeAuthError(error) }
  }
  return { data: data.session, error: null }
}

export async function getProfile(
  userId?: string,
): Promise<AuthResult<UserProfile | null>> {
  const targetUserId = await resolveAuthenticatedUserId(userId)
  if (!targetUserId) {
    return {
      data: null,
      error: {
        message: 'Authentication required to access profile.',
        code: 'unauthenticated',
      },
    }
  }

  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_SELECT_COLUMNS)
    .eq('id', targetUserId)
    .maybeSingle<ProfileRow>()

  if (error) {
    return {
      data: null,
      error: {
        message: error.message,
        code: error.code,
      },
    }
  }

  return {
    data: data ? mapProfileRow(data) : null,
    error: null,
  }
}

export async function updateProfile(
  input: UpdateProfileInput,
  userId?: string,
): Promise<AuthResult<UserProfile>> {
  const parsed = updateProfileSchema.safeParse(input)
  if (!parsed.success) {
    return {
      data: null,
      error: {
        message: parsed.error.issues[0]?.message ?? 'Invalid profile update.',
        code: 'validation_error',
      },
    }
  }

  const targetUserId = await resolveAuthenticatedUserId(userId)
  if (!targetUserId) {
    return {
      data: null,
      error: {
        message: 'Authentication required to update profile.',
        code: 'unauthenticated',
      },
    }
  }

  // Only include columns granted for client UPDATE on public.profiles
  const payload: Partial<Pick<ProfileRow, 'display_name' | 'handle' | 'avatar_initials'>> = {}
  if (parsed.data.displayName !== undefined) {
    payload.display_name = parsed.data.displayName
  }
  if (parsed.data.handle !== undefined) {
    payload.handle = parsed.data.handle
  }
  if (parsed.data.avatarInitials !== undefined) {
    payload.avatar_initials = parsed.data.avatarInitials
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', targetUserId)
    .select(PROFILE_SELECT_COLUMNS)
    .single<ProfileRow>()

  if (error) {
    return {
      data: null,
      error: {
        message: error.message,
        code: error.code,
      },
    }
  }

  return {
    data: mapProfileRow(data),
    error: null,
  }
}

export const authService = {
  signUp,
  signIn,
  signOut,
  getSession,
  getProfile,
  updateProfile,
}
