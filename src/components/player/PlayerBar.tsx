import {
  Heart,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Slider } from '@/components/ui/slider'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatDuration } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import {
  MAX_TRACK_PLAYBACK_SECONDS,
  usePlayerStore,
} from '@/stores/usePlayerStore'
import { useRecentlyPlayedStore } from '@/stores/useRecentlyPlayedStore'

export function PlayerBar() {
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const progressSeconds = usePlayerStore((s) => s.progressSeconds)
  const seekNonce = usePlayerStore((s) => s.seekNonce)
  const volume = usePlayerStore((s) => s.volume)
  const isMuted = usePlayerStore((s) => s.isMuted)
  const isShuffled = usePlayerStore((s) => s.isShuffled)
  const repeatMode = usePlayerStore((s) => s.repeatMode)
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen)

  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const nextTrack = usePlayerStore((s) => s.nextTrack)
  const previousTrack = usePlayerStore((s) => s.previousTrack)
  const seek = usePlayerStore((s) => s.seek)
  const setVolume = usePlayerStore((s) => s.setVolume)
  const toggleMute = usePlayerStore((s) => s.toggleMute)
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle)
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode)
  const toggleQueue = usePlayerStore((s) => s.toggleQueue)

  const likedTrackIds = useLibraryStore((s) => s.likedTrackIds)
  const toggleLikeTrack = useLibraryStore((s) => s.toggleLikeTrack)
  const { requireAuth } = useRequireAuth()

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const loadedTrackIdRef = useRef<string | null>(null)
  const loadedSrcRef = useRef<string>('')

  const [audioErrorState, setAudioErrorState] = useState<{
    trackId: string
    message: string
  } | null>(null)

  // Single HTMLAudioElement engine synced to Zustand playback state
  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'metadata'
    audioRef.current = audio

    const replayCurrentTrack = (trackId: string) => {
      const state = usePlayerStore.getState()
      const track = state.currentTrack
      if (!track || track.id !== trackId || loadedTrackIdRef.current !== trackId) {
        return
      }
      if (!track.audioUrl?.trim()) {
        audio.pause()
        state.setPlaying(false)
        return
      }

      audio.currentTime = 0
      state.syncProgress(0)

      if (audio.paused) {
        const replayPromise = audio.play()
        if (replayPromise !== undefined) {
          void replayPromise.catch((err: unknown) => {
            if (err instanceof DOMException && err.name === 'AbortError') {
              return
            }
            usePlayerStore.getState().setPlaying(false)
            setAudioErrorState({
              trackId: track.id,
              message: 'Playback could not start.',
            })
          })
        }
      }
    }

    const handleTimeUpdate = () => {
      if (audio.seeking) return

      const state = usePlayerStore.getState()
      const track = state.currentTrack
      if (!track || loadedTrackIdRef.current !== track.id) return

      const effectiveMax = Math.min(
        track.durationSeconds,
        MAX_TRACK_PLAYBACK_SECONDS,
      )

      if (audio.currentTime >= effectiveMax) {
        if (state.repeatMode === 'one' && state.isPlaying) {
          replayCurrentTrack(track.id)
          return
        }

        audio.pause()
        audio.currentTime = effectiveMax
        state.syncProgress(effectiveMax)
        if (state.isPlaying) {
          state.setPlaying(false)
        }
        return
      }

      state.syncProgress(Math.floor(audio.currentTime))
    }

    const handlePlaying = () => {
      setAudioErrorState(null)
      const activeTrack = usePlayerStore.getState().currentTrack
      if (activeTrack && loadedTrackIdRef.current === activeTrack.id) {
        useRecentlyPlayedStore.getState().recordTrackPlay(activeTrack)
      }
    }

    const handleEnded = () => {
      const state = usePlayerStore.getState()
      const track = state.currentTrack
      if (!track || loadedTrackIdRef.current !== track.id) return

      if (state.repeatMode === 'one' && state.isPlaying) {
        replayCurrentTrack(track.id)
        return
      }

      const effectiveMax = Math.min(
        track.durationSeconds,
        MAX_TRACK_PLAYBACK_SECONDS,
      )
      const stoppedAt = Math.min(Math.round(audio.currentTime), effectiveMax)

      audio.pause()
      state.syncProgress(stoppedAt)
      if (state.isPlaying) {
        state.setPlaying(false)
      }
    }

    const handleError = () => {
      const state = usePlayerStore.getState()
      if (!audio.getAttribute('src')) return
      state.setPlaying(false)
      if (state.currentTrack) {
        setAudioErrorState({
          trackId: state.currentTrack.id,
          message: 'Audio failed to load.',
        })
      }
    }

    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('playing', handlePlaying)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('error', handleError)

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('playing', handlePlaying)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('error', handleError)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audioRef.current = null
      loadedTrackIdRef.current = null
      loadedSrcRef.current = ''
    }
  }, [])

  // Sync track source and play/pause transitions
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    if (!currentTrack) {
      audio.pause()
      if (loadedSrcRef.current) {
        audio.removeAttribute('src')
        audio.load()
        loadedSrcRef.current = ''
      }
      loadedTrackIdRef.current = null
      return
    }

    const nextSrc = currentTrack.audioUrl?.trim() ?? ''
    const trackChanged = loadedTrackIdRef.current !== currentTrack.id
    const srcChanged = loadedSrcRef.current !== nextSrc

    if (trackChanged || srcChanged) {
      loadedTrackIdRef.current = currentTrack.id
      loadedSrcRef.current = nextSrc
      audio.pause()

      if (!nextSrc) {
        audio.removeAttribute('src')
        audio.load()
        if (usePlayerStore.getState().isPlaying) {
          usePlayerStore.getState().setPlaying(false)
        }
        return
      }

      audio.src = nextSrc
      audio.currentTime = 0
      audio.load()
    }

    if (!nextSrc) {
      if (isPlaying) {
        usePlayerStore.getState().setPlaying(false)
      }
      return
    }

    if (isPlaying) {
      const effectiveMax = Math.min(
        currentTrack.durationSeconds,
        MAX_TRACK_PLAYBACK_SECONDS,
      )
      if (audio.currentTime >= effectiveMax) {
        audio.currentTime = 0
        usePlayerStore.getState().syncProgress(0)
      }

      const playPromise = audio.play()
      if (playPromise !== undefined) {
        void playPromise.catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return
          }
          usePlayerStore.getState().setPlaying(false)
          setAudioErrorState({
            trackId: currentTrack.id,
            message: 'Playback was blocked or unavailable.',
          })
        })
      }
    } else {
      audio.pause()
    }
  }, [currentTrack, isPlaying])

  // Sync volume and mute state
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = isMuted ? 0 : Math.max(0, Math.min(1, volume / 100))
    audio.muted = isMuted
  }, [volume, isMuted])

  // Sync user-initiated seeks without reacting to timeupdate ticks
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || seekNonce === 0) return

    const state = usePlayerStore.getState()
    const track = state.currentTrack
    if (!track?.audioUrl?.trim()) return
    if (loadedTrackIdRef.current !== track.id) return

    const effectiveMax = Math.min(
      track.durationSeconds,
      MAX_TRACK_PLAYBACK_SECONDS,
    )
    const targetTime = Math.max(0, Math.min(state.progressSeconds, effectiveMax))
    audio.currentTime = targetTime
  }, [seekNonce])

  if (!currentTrack) return null

  const hasAudio = Boolean(currentTrack.audioUrl?.trim())
  const audioError =
    audioErrorState?.trackId === currentTrack.id ? audioErrorState.message : null
  const isLiked = likedTrackIds.includes(currentTrack.id)
  const effectiveVolume = isMuted ? 0 : volume
  const maxPlaybackSeconds = Math.min(
    currentTrack.durationSeconds,
    MAX_TRACK_PLAYBACK_SECONDS,
  )
  const clampedProgress = Math.min(progressSeconds, maxPlaybackSeconds)

  return (
    <footer
      aria-label="Music player"
      className="fixed inset-x-0 bottom-[60px] z-30 border-t border-border bg-sidebar/95 backdrop-blur-2xl md:bottom-0"
    >
      {/* Mobile Compact Player (< md) */}
      <div className="mx-auto flex flex-col px-3 pt-2 pb-2 md:hidden">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Link
              to={`/album/${currentTrack.albumId}`}
              className="group relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary shadow-md"
            >
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.albumTitle}
                className="size-full object-cover"
              />
            </Link>

            <div className="min-w-0 flex-1">
              <Link
                to={`/album/${currentTrack.albumId}`}
                className="block truncate text-sm font-semibold text-foreground transition-colors hover:text-primary hover:underline"
              >
                {currentTrack.title}
              </Link>
              <div className="flex min-w-0 items-center gap-1.5">
                <Link
                  to={`/artist/${currentTrack.artistId}`}
                  className="truncate text-xs text-muted-foreground transition-colors hover:text-foreground hover:underline"
                >
                  {currentTrack.artistName}
                </Link>
                {!hasAudio ? (
                  <span
                    role="status"
                    className="shrink-0 rounded bg-foreground/[0.07] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                  >
                    Audio unavailable
                  </span>
                ) : (
                  audioError && (
                    <span
                      role="alert"
                      title={audioError}
                      className="truncate text-[10px] font-medium text-destructive"
                    >
                      {audioError}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (!requireAuth()) return
                void toggleLikeTrack(currentTrack.id)
              }}
              aria-label={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
              aria-pressed={isLiked}
              className={cn(
                'flex size-8 items-center justify-center rounded-full transition-colors',
                isLiked ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Heart className={cn('size-4', isLiked && 'fill-primary')} />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              disabled={!hasAudio}
              title={!hasAudio ? 'Audio unavailable for this track' : undefined}
              aria-label={
                !hasAudio
                  ? 'Audio unavailable'
                  : isPlaying
                    ? 'Pause'
                    : 'Play'
              }
              className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:bg-primary-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isPlaying && hasAudio ? (
                <Pause className="size-4 fill-current" />
              ) : (
                <Play className="ml-0.5 size-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={nextTrack}
              aria-label="Next track"
              className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
            >
              <SkipForward className="size-4 fill-current" />
            </button>
          </div>
        </div>

        {/* Mobile Scrubber & Secondary Controls */}
        <div className="mt-1.5 flex items-center gap-2">
          <span className="w-7 text-right text-[10px] font-medium text-muted-foreground tabular-nums">
            {formatDuration(clampedProgress)}
          </span>
          <Slider
            value={clampedProgress}
            max={maxPlaybackSeconds}
            onChange={seek}
            ariaLabel="Seek track position"
            className="flex-1"
          />
          <span className="w-7 text-[10px] font-medium text-muted-foreground tabular-nums">
            {formatDuration(maxPlaybackSeconds)}
          </span>

          <button
            type="button"
            onClick={previousTrack}
            aria-label="Previous track"
            className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
          >
            <SkipBack className="size-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={cycleRepeatMode}
            title={repeatMode === 'one' ? 'Repeat One: On' : 'Repeat: Off'}
            aria-label={
              repeatMode === 'one'
                ? 'Disable repeat one'
                : 'Enable repeat one'
            }
            aria-pressed={repeatMode === 'one'}
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-full transition-colors',
              repeatMode === 'one'
                ? 'bg-primary/15 text-primary'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="size-3.5" />
            ) : (
              <Repeat className="size-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleQueue}
            aria-label="Toggle queue"
            aria-pressed={isQueueOpen}
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-full transition-colors',
              isQueueOpen
                ? 'bg-primary/15 text-primary'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <ListMusic className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Tablet & Desktop Full Player (md+) */}
      <div className="mx-auto hidden h-20 max-w-screen-2xl items-center justify-between gap-4 px-5 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Left: Track Artwork & Meta */}
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to={`/album/${currentTrack.albumId}`}
            className="group relative size-13 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary shadow-md"
          >
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.albumTitle}
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </Link>

          <div className="min-w-0">
            <Link
              to={`/album/${currentTrack.albumId}`}
              className="block truncate text-sm font-semibold text-foreground transition-colors hover:text-primary hover:underline"
            >
              {currentTrack.title}
            </Link>
            <div className="flex min-w-0 items-center gap-2">
              <Link
                to={`/artist/${currentTrack.artistId}`}
                className="block truncate text-xs text-muted-foreground transition-colors hover:text-foreground hover:underline"
              >
                {currentTrack.artistName}
              </Link>
              {!hasAudio ? (
                <span
                  role="status"
                  className="shrink-0 rounded bg-foreground/[0.07] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  Audio unavailable
                </span>
              ) : (
                audioError && (
                  <span
                    role="alert"
                    title={audioError}
                    className="truncate text-[10px] font-medium text-destructive"
                  >
                    {audioError}
                  </span>
                )
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!requireAuth()) return
              void toggleLikeTrack(currentTrack.id)
            }}
            aria-label={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
            aria-pressed={isLiked}
            className={cn(
              'ml-1 inline-flex shrink-0 rounded-full p-1.5 transition-transform hover:scale-110',
              isLiked
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Heart className={cn('size-4', isLiked && 'fill-primary')} />
          </button>
        </div>

        {/* Center: Playback Controls & Progress Bar */}
        <div className="flex flex-col items-center justify-center gap-1.5">
          <div className="flex items-center gap-3 lg:gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label={isShuffled ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={isShuffled}
              className={cn(
                'inline-flex rounded-full p-1.5 transition-colors',
                isShuffled
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Shuffle className="size-4" />
            </button>

            <button
              type="button"
              onClick={previousTrack}
              aria-label="Previous track"
              className="inline-flex rounded-full p-1.5 text-muted-foreground transition-colors hover:text-foreground"
            >
              <SkipBack className="size-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              disabled={!hasAudio}
              title={!hasAudio ? 'Audio unavailable for this track' : undefined}
              aria-label={
                !hasAudio
                  ? 'Audio unavailable'
                  : isPlaying
                    ? 'Pause'
                    : 'Play'
              }
              className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105 hover:bg-primary-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100"
            >
              {isPlaying && hasAudio ? (
                <Pause className="size-4 fill-current" />
              ) : (
                <Play className="ml-0.5 size-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={nextTrack}
              aria-label="Next track"
              className="rounded-full p-1.5 text-muted-foreground transition-colors hover:text-foreground"
            >
              <SkipForward className="size-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeatMode}
              title={repeatMode === 'one' ? 'Repeat One: On' : 'Repeat: Off'}
              aria-label={
                repeatMode === 'one'
                  ? 'Disable repeat one'
                  : 'Enable repeat one'
              }
              aria-pressed={repeatMode === 'one'}
              className={cn(
                'inline-flex rounded-full p-1.5 transition-colors',
                repeatMode === 'one'
                  ? 'bg-primary/15 text-primary'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="size-4" />
              ) : (
                <Repeat className="size-4" />
              )}
            </button>
          </div>

          <div className="flex w-full max-w-lg items-center gap-2.5">
            <span className="w-9 text-right text-[11px] font-medium text-muted-foreground tabular-nums">
              {formatDuration(clampedProgress)}
            </span>
            <Slider
              value={clampedProgress}
              max={maxPlaybackSeconds}
              onChange={seek}
              ariaLabel="Seek track position"
              className="flex-1"
            />
            <span className="w-9 text-right text-[11px] font-medium text-muted-foreground tabular-nums">
              {formatDuration(maxPlaybackSeconds)}
            </span>
          </div>
        </div>

        {/* Right: Queue & Volume */}
        <div className="flex items-center justify-end gap-2 lg:gap-3">
          <button
            type="button"
            onClick={toggleQueue}
            aria-label="Toggle queue"
            aria-pressed={isQueueOpen}
            className={cn(
              'rounded-lg p-2 transition-colors',
              isQueueOpen
                ? 'bg-primary/15 text-primary'
                : 'text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground',
            )}
          >
            <ListMusic className="size-4" />
          </button>

          <div className="flex w-24 items-center gap-2 lg:w-32">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-foreground"
            >
              {effectiveVolume === 0 ? (
                <VolumeX className="size-4" />
              ) : effectiveVolume < 50 ? (
                <Volume1 className="size-4" />
              ) : (
                <Volume2 className="size-4" />
              )}
            </button>

            <Slider
              value={effectiveVolume}
              max={100}
              onChange={setVolume}
              ariaLabel="Volume"
              className="flex-1"
            />
          </div>
        </div>
      </div>
    </footer>
  )
}
