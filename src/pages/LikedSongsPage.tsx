import { motion } from 'framer-motion'
import { AlertCircle, Heart, LogIn, Pause, Play, RotateCw, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { TrackRow } from '@/components/music/TrackRow'
import { TrackSortControl } from '@/components/music/TrackSortControl'
import { useAllTracks } from '@/hooks/useCatalog'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatTotalDuration } from '@/lib/formatters'
import { sortTracks, type TrackSortOption } from '@/lib/trackSort'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { usePlayerStore } from '@/stores/usePlayerStore'
import type { Track } from '@/types/music'
import type { PlaybackContext } from '@/types/player'

const LIKED_PLAYBACK_CONTEXT: PlaybackContext = { type: 'liked' }

export function LikedSongsPage() {
  const likedTrackIds = useLibraryStore((s) => s.likedTrackIds)
  const isLibraryLoading = useLibraryStore((s) => s.isLoading)
  const libraryError = useLibraryStore((s) => s.error)
  const loadedUserId = useLibraryStore((s) => s.loadedUserId)
  const loadUserLibrary = useLibraryStore((s) => s.loadUserLibrary)

  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const playbackContext = usePlayerStore((s) => s.playbackContext)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const profile = useAuthStore((s) => s.profile)
  const { user, isInitialized, isAuthenticated, loginTarget, signupTarget } =
    useRequireAuth()

  const {
    data: allTracks = [],
    isLoading: isTracksLoading,
    isError: isTracksError,
    error: tracksError,
    refetch,
  } = useAllTracks()

  const [filterText, setFilterText] = useState('')
  const [sortBy, setSortBy] = useState<TrackSortOption>('default')

  const metadataDisplayName =
    typeof user?.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name.trim()
      : ''
  const emailPrefix = user?.email ? (user.email.split('@')[0]?.trim() ?? '') : ''
  const ownerDisplayName = !isInitialized
    ? 'SONIC Collection'
    : isAuthenticated
      ? profile?.displayName ||
        metadataDisplayName ||
        emailPrefix ||
        'SONIC Listener'
      : 'Guest'

  const likedTracks = useMemo(() => {
    if (likedTrackIds.length === 0 || allTracks.length === 0) return []
    const trackById = new Map(allTracks.map((track) => [track.id, track]))
    return likedTrackIds
      .map((id) => trackById.get(id))
      .filter((track): track is Track => Boolean(track))
  }, [likedTrackIds, allTracks])

  const isWaitingForLibrary =
    !isTracksError &&
    isAuthenticated &&
    (isLibraryLoading ||
      isTracksLoading ||
      (Boolean(user?.id) && loadedUserId !== user?.id && !libraryError))

  const filteredTracks = useMemo(
    () =>
      filterText.trim()
        ? likedTracks.filter(
            (t) =>
              t.title.toLowerCase().includes(filterText.toLowerCase()) ||
              t.artistName.toLowerCase().includes(filterText.toLowerCase()),
          )
        : likedTracks,
    [likedTracks, filterText],
  )

  const sortedTracks = useMemo(
    () => sortTracks(filteredTracks, sortBy),
    [filteredTracks, sortBy],
  )

  const totalDuration = likedTracks.reduce(
    (sum, track) => sum + track.durationSeconds,
    0,
  )

  const isCollectionActive =
    currentTrack !== null && playbackContext?.type === 'liked'
  const isCollectionPlaying = isCollectionActive && isPlaying

  const handlePlayAll = () => {
    if (isCollectionActive) {
      togglePlay()
      return
    }
    const queue = sortedTracks.length > 0 ? sortedTracks : likedTracks
    if (queue.length > 0) {
      playTrack(queue[0], queue, LIKED_PLAYBACK_CONTEXT)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-6"
    >
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-primary/40 to-transparent"
        />

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-6">
          <div className="flex size-28 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xl shadow-black/40 sm:size-36 lg:size-44">
            <Heart className="size-14 fill-current sm:size-16 lg:size-20" />
          </div>

          <div className="min-w-0 space-y-2.5">
            <span className="text-xs font-semibold tracking-widest text-primary uppercase">
              Collection
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Liked Songs
            </h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              <span className="font-semibold text-foreground">
                {ownerDisplayName}
              </span>{' '}
              · {likedTracks.length}{' '}
              {likedTracks.length === 1 ? 'song' : 'songs'}
              {totalDuration > 0 && ` · ${formatTotalDuration(totalDuration)}`}
            </p>
          </div>
        </div>
      </section>

      {/* Action Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <button
          type="button"
          onClick={handlePlayAll}
          disabled={likedTracks.length === 0}
          className="inline-flex h-11 items-center gap-2 self-start rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:scale-[1.02] hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isCollectionPlaying ? (
            <>
              <Pause className="size-4 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="size-4 fill-current" />
              <span>Play Liked</span>
            </>
          )}
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {likedTracks.length > 0 && (
            <TrackSortControl value={sortBy} onChange={setSortBy} />
          )}

          <div className="relative w-full sm:w-56 lg:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter liked songs..."
              aria-label="Filter liked songs"
              className="h-9 w-full rounded-full border border-border bg-card pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Track List */}
      {!isInitialized || isWaitingForLibrary ? (
        <div
          aria-hidden="true"
          className="h-48 animate-pulse rounded-3xl border border-border bg-card/60"
        />
      ) : !isAuthenticated ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <Heart className="size-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            Sign in to view your Liked Songs
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Keep your favorite tracks synced to your SONIC account. You can still browse and play music as a guest.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={loginTarget('/liked')}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              <LogIn className="size-3.5" />
              <span>Sign in</span>
            </Link>
            <Link
              to={signupTarget('/liked')}
              className="rounded-full border border-border bg-card px-5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-card-hover"
            >
              Sign up
            </Link>
            <Link
              to="/"
              className="rounded-full px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Browse music
            </Link>
          </div>
        </div>
      ) : isTracksError || (libraryError && likedTracks.length === 0) ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card px-6 py-14 text-center"
        >
          <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
            <AlertCircle className="size-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            Unable to load your Liked Songs
          </h2>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {isTracksError && tracksError instanceof Error
              ? tracksError.message
              : libraryError || 'Something went wrong while loading tracks.'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (isTracksError) {
                void refetch()
              }
              if (libraryError && user?.id) {
                void loadUserLibrary(user.id)
              }
            }}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <RotateCw className="size-3.5" />
            <span>Try again</span>
          </button>
        </div>
      ) : likedTracks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <Heart className="size-10 text-muted-foreground" />
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            Songs you like appear here
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Tap the heart icon on any track to save it to your Liked Songs.
          </p>
          <Link
            to="/"
            className="mt-5 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Discover tracks
          </Link>
        </div>
      ) : filteredTracks.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card/60 p-8 text-center text-sm text-muted-foreground">
          No liked songs match &ldquo;{filterText}&rdquo;.
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card/70 p-2 sm:p-3">
          {sortedTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              contextQueue={sortedTracks}
              playbackContext={LIKED_PLAYBACK_CONTEXT}
            />
          ))}
        </div>
      )}
    </motion.div>
  )
}
