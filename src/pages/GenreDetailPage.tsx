import { motion } from 'framer-motion'
import { AlertCircle, Pause, Play, RotateCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlbumCard } from '@/components/music/AlbumCard'
import { GridLayoutControl } from '@/components/music/GridLayoutControl'
import { SectionHeader } from '@/components/music/SectionHeader'
import { TrackRow } from '@/components/music/TrackRow'
import { TrackSortControl } from '@/components/music/TrackSortControl'
import { useGenreDetail } from '@/hooks/useCatalog'
import { sortTracks, type TrackSortOption } from '@/lib/trackSort'
import { usePlayerStore } from '@/stores/usePlayerStore'
import {
  getCardGridClassName,
  usePreferencesStore,
} from '@/stores/usePreferencesStore'
import type { PlaybackContext } from '@/types/player'

export function GenreDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading, isError, error, refetch } = useGenreDetail(id)

  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const playbackContext = usePlayerStore((s) => s.playbackContext)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const gridDensity = usePreferencesStore((s) => s.gridDensity)
  const cardGridClass = getCardGridClassName(gridDensity)
  const [sortState, setSortState] = useState<{
    genreId: string | undefined
    value: TrackSortOption
  }>({ genreId: id, value: 'default' })

  const sortBy: TrackSortOption =
    sortState.genreId === id ? sortState.value : 'default'
  const sortedTracks = useMemo(
    () => sortTracks(data?.tracks ?? [], sortBy),
    [data?.tracks, sortBy],
  )

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-3xl bg-card" />
  }

  if (isError) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Unable to load this genre right now.'

    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card px-6 py-14 text-center"
      >
        <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
          <AlertCircle className="size-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          Failed to load genre
        </h1>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {message}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <RotateCw className="size-3.5" />
            <span>Try again</span>
          </button>
          <Link
            to="/search"
            className="inline-flex h-10 items-center rounded-full border border-border bg-secondary px-5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
          >
            Browse Genres
          </Link>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="rounded-3xl border border-border bg-card p-12 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Genre not found
        </h1>
        <Link
          to="/search"
          className="mt-4 inline-block rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          Browse Genres
        </Link>
      </div>
    )
  }

  const { genre, tracks, albums } = data
  const genrePlaybackContext: PlaybackContext = {
    type: 'genre',
    id: genre.id,
  }
  const isActive =
    currentTrack !== null &&
    playbackContext?.type === 'genre' &&
    playbackContext.id === genre.id
  const isGenrePlaying = isActive && isPlaying

  const handlePlayGenre = () => {
    if (isActive) {
      togglePlay()
      return
    }
    if (sortedTracks.length > 0) {
      playTrack(sortedTracks[0], sortedTracks, genrePlaybackContext)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-8"
    >
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-xl shadow-black/35 sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-primary/40 to-transparent"
        />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-5">
            <img
              src={genre.coverUrl}
              alt={genre.name}
              className="hidden size-24 shrink-0 rounded-2xl border border-border object-cover shadow-lg sm:block"
            />
            <div className="max-w-xl space-y-2">
              <span className="text-xs font-semibold tracking-widest text-primary uppercase">
                SONIC Genre Channel
              </span>
              <h1 className="text-2xl font-bold tracking-tight break-words text-foreground sm:text-4xl lg:text-5xl">
                {genre.name}
              </h1>
              <p className="text-sm text-muted-foreground">{genre.tagline}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePlayGenre}
            disabled={tracks.length === 0}
            className="inline-flex h-11 items-center gap-2 self-start rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:scale-[1.02] hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isGenrePlaying ? (
              <>
                <Pause className="size-4 fill-current" />
                <span>Pause {genre.name}</span>
              </>
            ) : (
              <>
                <Play className="size-4 fill-current" />
                <span>Play {genre.name}</span>
              </>
            )}
          </button>
        </div>
      </section>

      {sortedTracks.length > 0 && (
        <section>
          <SectionHeader
            title={`Top ${genre.name} Tracks`}
            rightSlot={
              <TrackSortControl
                value={sortBy}
                onChange={(value) => setSortState({ genreId: id, value })}
              />
            }
          />
          <div className="rounded-2xl border border-border bg-card/70 p-2 sm:p-3">
            {sortedTracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                contextQueue={sortedTracks}
                playbackContext={genrePlaybackContext}
              />
            ))}
          </div>
        </section>
      )}

      {albums.length > 0 && (
        <section>
          <SectionHeader
            title={`${genre.name} Releases`}
            rightSlot={<GridLayoutControl />}
          />
          <div className={cardGridClass}>
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      )}
    </motion.div>
  )
}
