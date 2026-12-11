import { create } from 'zustand'
import type { CreatePlaylistInput } from '@/schemas/playlist'
import {
  libraryService,
  type AddTrackToPlaylistResult,
  type LibraryResult,
  type RemoveTrackFromPlaylistResult,
} from '@/services/libraryService'
import { useAuthStore } from '@/stores/useAuthStore'
import type { Playlist } from '@/types/music'

const COVER_POOL = [
  '/images/artwork/emerald-session.svg',
  '/images/artwork/midnight-frequency.svg',
  '/images/artwork/obsidian-echo.svg',
  '/images/artwork/solar-drift.svg',
  '/images/artwork/indigo-rain.svg',
]

type LibraryIdCollectionKey =
  | 'likedTrackIds'
  | 'savedAlbumIds'
  | 'followedArtistIds'

interface ActiveAuthContext {
  userId: string
  ownerName: string
}

interface LibraryState {
  likedTrackIds: string[]
  savedAlbumIds: string[]
  followedArtistIds: string[]
  playlists: Playlist[]
  isCreatePlaylistOpen: boolean
  loadedUserId: string | null
  isLoading: boolean
  error: string | null
  loadUserLibrary: (userId: string) => Promise<void>
  resetPersonalLibrary: () => void
  clearError: () => void
  toggleLikeTrack: (trackId: string) => Promise<LibraryResult<true>>
  toggleSaveAlbum: (albumId: string) => Promise<LibraryResult<true>>
  toggleFollowArtist: (artistId: string) => Promise<LibraryResult<true>>
  createPlaylist: (input: CreatePlaylistInput) => Promise<LibraryResult<Playlist>>
  addTrackToPlaylist: (
    playlistId: string,
    trackId: string,
  ) => Promise<LibraryResult<AddTrackToPlaylistResult>>
  removeTrackFromPlaylist: (
    playlistId: string,
    trackId: string,
  ) => Promise<LibraryResult<RemoveTrackFromPlaylistResult>>
  openCreatePlaylist: () => void
  closeCreatePlaylist: () => void
}

let activeLibraryRequestId = 0
let activeLoadPromise: Promise<void> | null = null
let activeLoadUserId: string | null = null

function getActiveAuthContext(): ActiveAuthContext | null {
  const { user, session, profile } = useAuthStore.getState()
  if (!user || !session || user.id !== session.user.id) {
    return null
  }

  const metadataDisplayName =
    typeof user.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name.trim()
      : ''
  const emailPrefix = user.email ? (user.email.split('@')[0]?.trim() ?? '') : ''
  const ownerName =
    profile?.displayName?.trim() ||
    metadataDisplayName ||
    emailPrefix ||
    'SONIC Listener'

  return {
    userId: session.user.id,
    ownerName,
  }
}

function isRequestActive(requestEpoch: number, requestUserId: string): boolean {
  const latestAuth = getActiveAuthContext()
  return (
    requestEpoch === activeLibraryRequestId &&
    latestAuth !== null &&
    latestAuth.userId === requestUserId
  )
}

function createGuestLibrarySnapshot() {
  return {
    likedTrackIds: [] as string[],
    savedAlbumIds: [] as string[],
    followedArtistIds: [] as string[],
    playlists: [] as Playlist[],
    isCreatePlaylistOpen: false,
    loadedUserId: null as string | null,
    isLoading: false,
    error: null as string | null,
  }
}

function applyToggleItem(
  items: string[],
  itemId: string,
  shouldInclude: boolean,
): string[] {
  if (shouldInclude) {
    return items.includes(itemId) ? items : [itemId, ...items]
  }
  return items.filter((id) => id !== itemId)
}

export const useLibraryStore = create<LibraryState>((set, get) => {
  const toggleCollectionItem = async ({
    field,
    entityId,
    unauthenticatedMessage,
    addItem,
    removeItem,
  }: {
    field: LibraryIdCollectionKey
    entityId: string
    unauthenticatedMessage: string
    addItem: (userId: string, id: string) => Promise<LibraryResult<true>>
    removeItem: (userId: string, id: string) => Promise<LibraryResult<true>>
  }): Promise<LibraryResult<true>> => {
    const activeAuth = getActiveAuthContext()
    if (!activeAuth) {
      set({ error: unauthenticatedMessage })
      return {
        data: null,
        error: {
          message: unauthenticatedMessage,
          code: 'unauthenticated',
        },
      }
    }

    const requestUserId = activeAuth.userId
    const requestEpoch = activeLibraryRequestId
    const wasPresent = get()[field].includes(entityId)

    set((state) => ({
      [field]: applyToggleItem(state[field], entityId, !wasPresent),
      error: null,
    }))

    const result = wasPresent
      ? await removeItem(requestUserId, entityId)
      : await addItem(requestUserId, entityId)

    if (!isRequestActive(requestEpoch, requestUserId)) {
      return {
        data: null,
        error: {
          message: 'Session changed while updating library.',
          code: 'stale_session',
        },
      }
    }

    if (result.error) {
      set((state) => ({
        [field]: applyToggleItem(state[field], entityId, wasPresent),
        error: result.error.message,
      }))
      return result
    }

    return result
  }

  return {
    ...createGuestLibrarySnapshot(),

    loadUserLibrary: async (userId) => {
      const trimmedUserId = userId.trim()
      const activeAuth = getActiveAuthContext()

      if (
        !trimmedUserId ||
        !activeAuth ||
        activeAuth.userId !== trimmedUserId
      ) {
        return
      }

      if (get().loadedUserId === trimmedUserId && !get().error) {
        return
      }

      if (activeLoadPromise && activeLoadUserId === trimmedUserId) {
        return activeLoadPromise
      }

      const requestId = ++activeLibraryRequestId
      activeLoadUserId = trimmedUserId

      // Clear any previous user's personal items immediately on account switch
      const switchingUsers =
        get().loadedUserId !== null && get().loadedUserId !== trimmedUserId

      set({
        ...(switchingUsers
          ? {
              likedTrackIds: [],
              savedAlbumIds: [],
              followedArtistIds: [],
              playlists: [],
              isCreatePlaylistOpen: false,
              loadedUserId: null,
            }
          : {}),
        isLoading: true,
        error: null,
      })

      const loadPromise = (async () => {
        try {
          const result = await libraryService.loadUserLibrary(trimmedUserId)

          if (!isRequestActive(requestId, trimmedUserId)) {
            return
          }

          if (result.error) {
            set({
              isLoading: false,
              error: result.error.message,
            })
            return
          }

          set({
            likedTrackIds: result.data.likedTrackIds,
            savedAlbumIds: result.data.savedAlbumIds,
            followedArtistIds: result.data.followedArtistIds,
            playlists: result.data.playlists,
            loadedUserId: trimmedUserId,
            isLoading: false,
            error: null,
          })
        } catch (err) {
          if (!isRequestActive(requestId, trimmedUserId)) {
            return
          }

          set({
            isLoading: false,
            error:
              err instanceof Error && err.message
                ? err.message
                : 'Failed to load personal library.',
          })
        }
      })()

      activeLoadPromise = loadPromise
      try {
        await loadPromise
      } finally {
        if (activeLoadPromise === loadPromise) {
          activeLoadPromise = null
          activeLoadUserId = null
        }
      }
    },

    resetPersonalLibrary: () => {
      activeLibraryRequestId += 1
      activeLoadPromise = null
      activeLoadUserId = null

      const state = get()
      const alreadyReset =
        state.likedTrackIds.length === 0 &&
        state.savedAlbumIds.length === 0 &&
        state.followedArtistIds.length === 0 &&
        state.playlists.length === 0 &&
        !state.isCreatePlaylistOpen &&
        state.loadedUserId === null &&
        !state.isLoading &&
        state.error === null

      if (alreadyReset) return

      set(createGuestLibrarySnapshot())
    },

    clearError: () => set({ error: null }),

    toggleLikeTrack: (trackId) =>
      toggleCollectionItem({
        field: 'likedTrackIds',
        entityId: trackId,
        unauthenticatedMessage: 'Sign in to save liked songs.',
        addItem: libraryService.likeTrack,
        removeItem: libraryService.unlikeTrack,
      }),

    toggleSaveAlbum: (albumId) =>
      toggleCollectionItem({
        field: 'savedAlbumIds',
        entityId: albumId,
        unauthenticatedMessage: 'Sign in to save albums to your library.',
        addItem: libraryService.saveAlbum,
        removeItem: libraryService.unsaveAlbum,
      }),

    toggleFollowArtist: (artistId) =>
      toggleCollectionItem({
        field: 'followedArtistIds',
        entityId: artistId,
        unauthenticatedMessage: 'Sign in to follow artists.',
        addItem: libraryService.followArtist,
        removeItem: libraryService.unfollowArtist,
      }),

    createPlaylist: async (input) => {
      const activeAuth = getActiveAuthContext()
      if (!activeAuth) {
        const message = 'Sign in to create a playlist.'
        set({ error: message })
        return {
          data: null,
          error: { message, code: 'unauthenticated' },
        }
      }

      const requestUserId = activeAuth.userId
      const requestEpoch = activeLibraryRequestId
      const userPlaylistCount = get().playlists.filter(
        (playlist) => playlist.isUserCreated,
      ).length
      const coverUrl = COVER_POOL[userPlaylistCount % COVER_POOL.length]

      set({ error: null })

      const result = await libraryService.createPlaylist({
        userId: requestUserId,
        ownerName: activeAuth.ownerName,
        input,
        coverUrl,
        accentColor: '#FF5A1F',
        isPublic: false,
      })

      if (!isRequestActive(requestEpoch, requestUserId)) {
        return {
          data: null,
          error: {
            message: 'Session changed while creating playlist.',
            code: 'stale_session',
          },
        }
      }

      if (result.error) {
        set({ error: result.error.message })
        return result
      }

      const createdPlaylist = result.data
      set((state) => ({
        playlists: [
          createdPlaylist,
          ...state.playlists.filter((p) => p.id !== createdPlaylist.id),
        ],
        isCreatePlaylistOpen: false,
        error: null,
      }))

      return result
    },

    addTrackToPlaylist: async (playlistId, trackId) => {
      const activeAuth = getActiveAuthContext()
      if (!activeAuth) {
        const message = 'Sign in to add tracks to playlists.'
        set({ error: message })
        return {
          data: null,
          error: { message, code: 'unauthenticated' },
        }
      }

      const targetPlaylist = get().playlists.find(
        (playlist) => playlist.id === playlistId,
      )
      if (!targetPlaylist || !targetPlaylist.isUserCreated) {
        const message = 'You can only add tracks to playlists you created.'
        set({ error: message })
        return {
          data: null,
          error: { message, code: 'forbidden' },
        }
      }

      const existingIndex = targetPlaylist.trackIds.indexOf(trackId)
      if (existingIndex !== -1) {
        return {
          data: {
            playlistId,
            trackId,
            position: existingIndex,
            alreadyExists: true,
          },
          error: null,
        }
      }

      const requestUserId = activeAuth.userId
      const requestEpoch = activeLibraryRequestId

      set({ error: null })

      const result = await libraryService.addTrackToPlaylist(
        requestUserId,
        playlistId,
        trackId,
      )

      if (!isRequestActive(requestEpoch, requestUserId)) {
        return {
          data: null,
          error: {
            message: 'Session changed while updating playlist.',
            code: 'stale_session',
          },
        }
      }

      if (result.error) {
        set({ error: result.error.message })
        return result
      }

      set((state) => ({
        playlists: state.playlists.map((playlist) => {
          if (playlist.id !== playlistId) return playlist
          if (playlist.trackIds.includes(trackId)) return playlist
          return {
            ...playlist,
            trackIds: [...playlist.trackIds, trackId],
          }
        }),
        error: null,
      }))

      return result
    },

    removeTrackFromPlaylist: async (playlistId, trackId) => {
      const activeAuth = getActiveAuthContext()
      if (!activeAuth) {
        const message = 'Sign in to update playlists.'
        set({ error: message })
        return {
          data: null,
          error: { message, code: 'unauthenticated' },
        }
      }

      const targetPlaylist = get().playlists.find(
        (playlist) => playlist.id === playlistId,
      )
      if (!targetPlaylist || !targetPlaylist.isUserCreated) {
        const message = 'You can only remove tracks from playlists you created.'
        set({ error: message })
        return {
          data: null,
          error: { message, code: 'forbidden' },
        }
      }

      const requestUserId = activeAuth.userId
      const requestEpoch = activeLibraryRequestId

      set({ error: null })

      const result = await libraryService.removeTrackFromPlaylist(
        requestUserId,
        playlistId,
        trackId,
      )

      if (!isRequestActive(requestEpoch, requestUserId)) {
        return {
          data: null,
          error: {
            message: 'Session changed while updating playlist.',
            code: 'stale_session',
          },
        }
      }

      if (result.error) {
        set({ error: result.error.message })
        return result
      }

      set((state) => ({
        playlists: state.playlists.map((playlist) => {
          if (playlist.id !== playlistId) return playlist
          return {
            ...playlist,
            trackIds: playlist.trackIds.filter((id) => id !== trackId),
          }
        }),
        error: null,
      }))

      return result
    },

    openCreatePlaylist: () => {
      if (!getActiveAuthContext()) {
        return
      }
      set({ isCreatePlaylistOpen: true })
    },
    closeCreatePlaylist: () => set({ isCreatePlaylistOpen: false }),
  }
})
