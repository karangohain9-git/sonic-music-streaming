import { motion } from 'framer-motion'
import { AlertCircle, ListMusic, Pause, Play, Plus, RotateCw, Shuffle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { TrackRow } from '@/components/music/TrackRow'
import { TrackSortControl } from '@/components/music/TrackSortControl'
import { Badge } from '@/components/ui/badge'
import { useAllTracks, usePlaylistDetail } from '@/hooks/useCatalog'
import { formatTotalDuration } from '@/lib/formatters'
import { sortTracks, type TrackSortOption } from '@/lib/trackSort'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { usePlayerStore } from '@/stores/usePlayerStore'
import { useToastStore } from '@/stores/useToastStore'
import type { Track } from '@/types/music'
import type { PlaybackContext } from '@/types/player'

export function PlaylistDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading, isError, error, refetch } = usePlaylistDetail(id)
  const { data: allTracks = [], isLoading: isTracksLoading } = useAllTracks()
  const [isSeeding, setIsSeeding] = useState(false)
  const [seedErrorState, setSeedErrorState] = useState<{
    playlistId: string | undefined
    message: string
  } | null>(null)
  const [sortState, setSortState] = useState<{
    playlistId: string | undefined
    value: TrackSortOption
  }>({ playlistId: id, value: 'default' })

  const sortBy: TrackSortOption =
    sortState.playlistId === id ? sortState.value : 'default'
  const sortedTracks = useMemo(
    () => sortTracks(data?.tracks ?? [], sortBy),
    [data?.tracks, sortBy],
  )

  const user = useAuthStore((s) => s.user)
  const session = useAuthStore((s) => s.session)
  const isAuthInitialized = useAuthStore((s) => s.isInitialized)
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const playbackContext = usePlayerStore((s) => s.playbackContext)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const addTrackToPlaylist = useLibraryStore((s) => s.addTrackToPlaylist)
  const removeTrackFromPlaylist = useLibraryStore(
    (s) => s.removeTrackFromPlaylist,
  )
  const isLibraryLoading = useLibraryStore((s) => s.isLoading)
  const loadedUserId = useLibraryStore((s) => s.loadedUserId)
  const libraryError = useLibraryStore((s) => s.error)
  const loadUserLibrary = useLibraryStore((s) => s.loadUserLibrary)
  const showToast = useToastStore((s) => s.showToast)

  const seedError =
    seedErrorState && seedErrorState.playlistId === id
      ? seedErrorState.message
      : null

  const isAuthenticated = Boolean(user && session)
  const isWaitingForPersonalLibrary =
    !isAuthInitialized ||
    (isAuthenticated &&
      (isLibraryLoading ||
        (Boolean(user?.id) && loadedUserId !== user?.id && !libraryError)))

  if (isLoading || (!data && !isError && isWaitingForPersonalLibrary)) {
    return <div className="h-64 animate-pulse rounded-3xl bg-card" />
  }

  if (isError || (!data && isAuthenticated && libraryError)) {
    const message =
      isError && error instanceof Error && error.message
        ? error.message
        : libraryError || 'Unable to load this playlist right now.'

    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card px-6 py-14 text-center"
      >
        <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
          <AlertCircle className="size-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          Failed to load playlist
        </h1>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {message}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (isError) void refetch()
              if (libraryError && user?.id) void loadUserLibrary(user.id)
            }}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <RotateCw className="size-3.5" />
            <span>Try again</span>
          </button>
          <Link
            to="/"
            className="inline-flex h-10 items-center rounded-full border border-border bg-secondary px-5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
          >
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="rounded-3xl border border-border bg-card p-12 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Playlist not found
        </h1>
        <Link
          to="/"
          className="mt-4 inline-block rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          Back to Home
        </Link>
      </div>
    )
  }

  const { playlist, tracks } = data
  const canEditPlaylist = Boolean(playlist.isUserCreated && isAuthenticated)
  const existingTrackIds = new Set(playlist.trackIds)
  const recommendedTracks = allTracks
    .filter((track) => !existingTrackIds.has(track.id))
    .slice(0, 4)
  const playlistPlaybackContext: PlaybackContext = {
    type: 'playlist',
    id: playlist.id,
  }
  const totalSeconds = tracks.reduce((sum, t) => sum + t.durationSeconds, 0)
  const isActive =
    currentTrack !== null &&
    playbackContext?.type === 'playlist' &&
    playbackContext.id === playlist.id
  const isPlaylistPlaying = isActive && isPlaying

  const handlePlayAll = () => {
    if (isActive) {
      togglePlay()
      return
    }
    if (sortedTracks.length > 0) {
      playTrack(sortedTracks[0], sortedTracks, playlistPlaybackContext)
    }
  }

  const handleShufflePlay = () => {
    if (tracks.length === 0) return
    const shuffled = [...tracks].sort(() => Math.random() - 0.5)
    playTrack(shuffled[0], shuffled, playlistPlaybackContext)
  }

  const handleSeedRecommended = async () => {
    if (
      isSeeding ||
      isTracksLoading ||
      !canEditPlaylist ||
      recommendedTracks.length === 0
    ) {
      return
    }
    setIsSeeding(true)
    setSeedErrorState(null)

    try {
      for (const track of recommendedTracks) {
        const result = await addTrackToPlaylist(playlist.id, track.id)
        if (result.error) {
          setSeedErrorState({
            playlistId: id,
            message: result.error.message,
          })
          return
        }
      }
    } catch (err) {
      setSeedErrorState({
        playlistId: id,
        message:
          err instanceof Error && err.message
            ? err.message
            : 'Failed to add recommended tracks.',
      })
    } finally {
      setIsSeeding(false)
    }
  }

  const handleRemoveTrack = async (track: Track) => {
    if (!canEditPlaylist) return
    const result = await removeTrackFromPlaylist(playlist.id, track.id)
    if (result.error) {
      showToast(result.error.message, 'error')
      return
    }
    showToast(`Removed "${track.title}" from ${playlist.title}`, 'info')
  }

  const removeLabel = `Remove from ${playlist.title}`

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-6"
    >
      {/* Editorial Header */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-primary/35 to-transparent"
        />

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-6">
          <div className="size-36 shrink-0 overflow-hidden rounded-2xl border border-border shadow-2xl shadow-black/50 sm:size-44 lg:size-48">
            <img
              src={playlist.coverUrl}
              alt={playlist.title}
              className="size-full object-cover"
            />
          </div>

          <div className="min-w-0 space-y-2.5">
            <Badge variant="accent">
              {playlist.isUserCreated ? 'Your Playlist' : 'Curated Mix'}
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight break-words text-foreground sm:text-4xl lg:text-5xl">
              {playlist.title}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {playlist.description}
            </p>
            <p className="text-xs text-muted-foreground sm:text-sm">
              <span className="font-semibold text-foreground">
                {playlist.ownerName}
              </span>{' '}
              · {tracks.length} {tracks.length === 1 ? 'song' : 'songs'}
              {totalSeconds > 0 && ` · ${formatTotalDuration(totalSeconds)}`}
            </p>
          </div>
        </div>
      </section>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handlePlayAll}
          disabled={tracks.length === 0}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:scale-[1.02] hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPlaylistPlaying ? (
            <>
              <Pause className="size-4 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="size-4 fill-current" />
              <span>Play</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleShufflePlay}
          disabled={tracks.length === 0}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-card-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Shuffle className="size-4" />
          <span>Shuffle</span>
        </button>

        {tracks.length > 0 && (
          <TrackSortControl
            value={sortBy}
            onChange={(value) => setSortState({ playlistId: id, value })}
            className="sm:ml-auto"
          />
        )}
      </div>

      {seedError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive"
        >
          {seedError}
        </div>
      )}

      {/* Track List */}
      {tracks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
          <ListMusic className="size-10 text-muted-foreground" />
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            This playlist is waiting for tracks
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {canEditPlaylist
              ? 'Kickstart your mix with a few curated SONIC favorites or browse search.'
              : 'Browse the catalog to discover tracks across SONIC.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {canEditPlaylist && (
              <button
                type="button"
                onClick={handleSeedRecommended}
                disabled={
                  isSeeding || isTracksLoading || recommendedTracks.length === 0
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus className="size-4" />
                <span>
                  {isSeeding
                    ? 'Adding tracks...'
                    : isTracksLoading
                      ? 'Loading catalog...'
                      : 'Add 4 Recommended Tracks'}
                </span>
              </button>
            )}
            <Link
              to="/search"
              className="rounded-full border border-border bg-card px-5 py-2 text-xs font-medium text-foreground hover:bg-card-hover"
            >
              Explore Catalog
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card/70 p-2 sm:p-3">
          {sortedTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              contextQueue={sortedTracks}
              playbackContext={playlistPlaybackContext}
              removeFromPlaylistLabel={removeLabel}
              onRemoveFromPlaylist={
                canEditPlaylist ? handleRemoveTrack : undefined
              }
            />
          ))}
        </div>
      )}
    </motion.div>
  )
}
