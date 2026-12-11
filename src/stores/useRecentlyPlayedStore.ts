import { create } from 'zustand'
import type { Track } from '@/types/music'

const MAX_RECENTLY_PLAYED_TRACKS = 12
const STORAGE_KEY_PREFIX = 'sonic:recently-played'

function buildScopeKey(userId: string | null): string {
  return userId ? `user:${userId}` : 'guest'
}

function getStorageKey(scopeKey: string): string {
  return `${STORAGE_KEY_PREFIX}:${scopeKey}`
}

function isValidStoredTrack(item: unknown): item is Track {
  if (!item || typeof item !== 'object') return false
  const record = item as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    record.id.trim().length > 0 &&
    typeof record.title === 'string' &&
    record.title.trim().length > 0 &&
    typeof record.artistId === 'string' &&
    typeof record.artistName === 'string' &&
    typeof record.albumId === 'string' &&
    typeof record.albumTitle === 'string' &&
    typeof record.coverUrl === 'string' &&
    typeof record.durationSeconds === 'number' &&
    Number.isFinite(record.durationSeconds)
  )
}

function readStoredTracks(scopeKey: string): Track[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(getStorageKey(scopeKey))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    const seen = new Set<string>()
    const valid: Track[] = []
    for (const item of parsed) {
      if (!isValidStoredTrack(item) || seen.has(item.id)) continue
      seen.add(item.id)
      valid.push(item)
      if (valid.length >= MAX_RECENTLY_PLAYED_TRACKS) break
    }
    return valid
  } catch {
    return []
  }
}

function writeStoredTracks(scopeKey: string, tracks: Track[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(getStorageKey(scopeKey), JSON.stringify(tracks))
  } catch {
    // Ignore storage write errors in restricted browsing modes
  }
}

function removeStoredTracks(scopeKey: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(getStorageKey(scopeKey))
  } catch {
    // Ignore storage remove errors in restricted browsing modes
  }
}

interface RecentlyPlayedState {
  activeScopeKey: string | null
  tracks: Track[]
  syncAuthScope: (userId: string | null, isInitialized: boolean) => void
  recordTrackPlay: (track: Track) => void
  clearRecentlyPlayed: () => void
}

export const useRecentlyPlayedStore = create<RecentlyPlayedState>(
  (set, get) => ({
    activeScopeKey: null,
    tracks: [],

    syncAuthScope: (userId, isInitialized) => {
      if (!isInitialized) {
        if (get().activeScopeKey !== null || get().tracks.length > 0) {
          set({ activeScopeKey: null, tracks: [] })
        }
        return
      }

      const nextScopeKey = buildScopeKey(userId?.trim() || null)
      if (get().activeScopeKey === nextScopeKey) return

      set({
        activeScopeKey: nextScopeKey,
        tracks: readStoredTracks(nextScopeKey),
      })
    },

    recordTrackPlay: (track) => {
      if (!track?.id?.trim() || !track.audioUrl?.trim()) return

      const currentScope = get().activeScopeKey
      const nextTracks = [
        track,
        ...get().tracks.filter((existing) => existing.id !== track.id),
      ].slice(0, MAX_RECENTLY_PLAYED_TRACKS)

      set({ tracks: nextTracks })

      if (currentScope) {
        writeStoredTracks(currentScope, nextTracks)
      }
    },

    clearRecentlyPlayed: () => {
      const currentScope = get().activeScopeKey
      set({ tracks: [] })
      if (currentScope) {
        removeStoredTracks(currentScope)
      }
    },
  }),
)
