import { motion } from 'framer-motion'
import {
  AlertCircle,
  BadgeCheck,
  Pause,
  Play,
  RotateCw,
  UserCheck,
  UserPlus,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlbumCard } from '@/components/music/AlbumCard'
import { ArtistCard } from '@/components/music/ArtistCard'
import { GridLayoutControl } from '@/components/music/GridLayoutControl'
import { SectionHeader } from '@/components/music/SectionHeader'
import { TrackRow } from '@/components/music/TrackRow'
import { TrackSortControl } from '@/components/music/TrackSortControl'
import { useArtistDetail } from '@/hooks/useCatalog'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatCompactNumber } from '@/lib/formatters'
import { sortTracks, type TrackSortOption } from '@/lib/trackSort'
import { cn } from '@/lib/utils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { usePlayerStore } from '@/stores/usePlayerStore'
import {
  getCardGridClassName,
  usePreferencesStore,
} from '@/stores/usePreferencesStore'
import type { PlaybackContext } from '@/types/player'

export function ArtistDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading, isError, error, refetch } = useArtistDetail(id)

  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const playbackContext = usePlayerStore((s) => s.playbackContext)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)

  const followedArtistIds = useLibraryStore((s) => s.followedArtistIds)
  const toggleFollowArtist = useLibraryStore((s) => s.toggleFollowArtist)
  const { requireAuth } = useRequireAuth()
  const gridDensity = usePreferencesStore((s) => s.gridDensity)
  const cardGridClass = getCardGridClassName(gridDensity)
  const [sortState, setSortState] = useState<{
    artistId: string | undefined
    value: TrackSortOption
  }>({ artistId: id, value: 'default' })

  const sortBy: TrackSortOption =
    sortState.artistId === id ? sortState.value : 'default'
  const sortedTopTracks = useMemo(
    () => sortTracks(data?.topTracks ?? [], sortBy),
    [data?.topTracks, sortBy],
  )

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-3xl bg-card" />
  }

  if (isError) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Unable to load this artist right now.'

    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card px-6 py-14 text-center"
      >
        <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
          <AlertCircle className="size-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          Failed to load artist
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
          Artist not found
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

  const { artist, topTracks, albums, relatedArtists } = data
  const artistPlaybackContext: PlaybackContext = {
    type: 'artist',
    id: artist.id,
  }
  const isFollowed = followedArtistIds.includes(artist.id)
  const isArtistActive =
    currentTrack !== null &&
    playbackContext?.type === 'artist' &&
    playbackContext.id === artist.id
  const isArtistPlaying = isArtistActive && isPlaying

  const handlePlayArtist = () => {
    if (isArtistActive) {
      togglePlay()
      return
    }
    if (sortedTopTracks.length > 0) {
      playTrack(sortedTopTracks[0], sortedTopTracks, artistPlaybackContext)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-9"
    >
      {/* Artist Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-primary/35 to-transparent"
        />

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
          <div className="size-28 shrink-0 overflow-hidden rounded-full border-2 border-primary/50 shadow-2xl shadow-black/50 sm:size-36 lg:size-44">
            <img
              src={artist.imageUrl}
              alt={artist.name}
              className="size-full object-cover"
            />
          </div>

          <div className="min-w-0 space-y-2.5">
            {artist.verified && (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                <BadgeCheck className="size-4" />
                <span>Verified Artist</span>
              </div>
            )}
            <h1 className="text-2xl font-bold tracking-tight break-words text-foreground sm:text-4xl lg:text-5xl">
              {artist.name}
            </h1>
            <p className="text-xs font-medium text-foreground/85 sm:text-sm">
              {formatCompactNumber(artist.monthlyListeners)} monthly listeners ·{' '}
              {artist.genres.join(' · ')}
            </p>
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {artist.bio}
            </p>
          </div>
        </div>
      </section>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handlePlayArtist}
          disabled={topTracks.length === 0}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:scale-[1.02] hover:bg-primary-hover"
        >
          {isArtistPlaying ? (
            <>
              <Pause className="size-4 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="size-4 fill-current" />
              <span>Play Popular</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (!requireAuth()) return
            void toggleFollowArtist(artist.id)
          }}
          aria-pressed={isFollowed}
          className={cn(
            'inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors',
            isFollowed
              ? 'border-primary/50 bg-primary/12 text-primary'
              : 'border-border bg-card text-foreground hover:bg-card-hover',
          )}
        >
          {isFollowed ? (
            <>
              <UserCheck className="size-4" />
              <span>Following</span>
            </>
          ) : (
            <>
              <UserPlus className="size-4" />
              <span>Follow</span>
            </>
          )}
        </button>
      </div>

      {/* Popular Tracks */}
      {sortedTopTracks.length > 0 && (
        <section>
          <SectionHeader
            title="Popular Tracks"
            rightSlot={
              <TrackSortControl
                value={sortBy}
                onChange={(value) => setSortState({ artistId: id, value })}
              />
            }
          />
          <div className="rounded-2xl border border-border bg-card/70 p-2 sm:p-3">
            {sortedTopTracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                contextQueue={sortedTopTracks}
                playbackContext={artistPlaybackContext}
              />
            ))}
          </div>
        </section>
      )}

      {/* Discography */}
      {albums.length > 0 && (
        <section>
          <SectionHeader
            title="Discography"
            rightSlot={<GridLayoutControl />}
          />
          <div className={cardGridClass}>
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      )}

      {/* Fans Also Like */}
      {relatedArtists.length > 0 && (
        <section>
          <SectionHeader
            title="Fans Also Like"
            rightSlot={<GridLayoutControl />}
          />
          <div className={cardGridClass}>
            {relatedArtists.map((related) => (
              <ArtistCard key={related.id} artist={related} />
            ))}
          </div>
        </section>
      )}
    </motion.div>
  )
}
