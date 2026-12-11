import { motion } from 'framer-motion'
import { AlertCircle, RotateCw, Search as SearchIcon, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlbumCard } from '@/components/music/AlbumCard'
import { ArtistCard } from '@/components/music/ArtistCard'
import { GenreCard } from '@/components/music/GenreCard'
import { GridLayoutControl } from '@/components/music/GridLayoutControl'
import { PlaylistCard } from '@/components/music/PlaylistCard'
import { SectionHeader } from '@/components/music/SectionHeader'
import { TrackRow } from '@/components/music/TrackRow'
import { TrackSortControl } from '@/components/music/TrackSortControl'
import { useAllGenres, useSearchCatalog } from '@/hooks/useCatalog'
import { sortTracks, type TrackSortOption } from '@/lib/trackSort'
import { cn } from '@/lib/utils'
import {
  getCardGridClassName,
  usePreferencesStore,
} from '@/stores/usePreferencesStore'

type SearchTab = 'all' | 'tracks' | 'artists' | 'albums' | 'playlists'

const SEARCH_TABS: Array<{ id: SearchTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'tracks', label: 'Songs' },
  { id: 'artists', label: 'Artists' },
  { id: 'albums', label: 'Albums' },
  { id: 'playlists', label: 'Playlists' },
]

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const [activeTab, setActiveTab] = useState<SearchTab>('all')
  const [trackSort, setTrackSort] = useState<TrackSortOption>('default')
  const [debouncedQuery, setDebouncedQuery] = useState(query)
  const gridDensity = usePreferencesStore((s) => s.gridDensity)
  const cardGridClass = getCardGridClassName(gridDensity)

  const trimmed = query.trim()

  useEffect(() => {
    if (!trimmed) return

    const timer = window.setTimeout(() => {
      setDebouncedQuery(query)
    }, 250)

    return () => window.clearTimeout(timer)
  }, [query, trimmed])

  const effectiveQuery = trimmed ? debouncedQuery : ''
  const isDebouncing = Boolean(trimmed && debouncedQuery.trim() !== trimmed)

  const {
    data: genres = [],
    isError: isGenresError,
    error: genresError,
    refetch: refetchGenres,
  } = useAllGenres()
  const {
    data: results,
    isLoading,
    isError: isSearchError,
    error: searchError,
    refetch: refetchSearch,
  } = useSearchCatalog(effectiveQuery)

  const hasResults =
    results &&
    (results.tracks.length > 0 ||
      results.artists.length > 0 ||
      results.albums.length > 0 ||
      results.playlists.length > 0)

  const sortedTracks = useMemo(
    () => sortTracks(results?.tracks ?? [], trackSort),
    [results?.tracks, trackSort],
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-8"
    >
      {/* Search Header */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {trimmed ? `Results for "${trimmed}"` : 'Search & Discover'}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {trimmed
              ? 'Explore matching songs, artists, releases, and playlists.'
              : 'Find your next obsession across genres, artists, and curated mixes.'}
          </p>
        </div>

        {/* Dedicated Mobile Search Input (< sm) */}
        <div className="relative sm:hidden">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const nextValue = e.target.value
              if (nextValue) {
                setSearchParams({ q: nextValue }, { replace: true })
              } else {
                setSearchParams({}, { replace: true })
              }
            }}
            placeholder="Search songs, artists, albums..."
            aria-label="Search music"
            className="h-10 w-full rounded-full border border-border bg-card pr-9 pl-10 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-primary/60 focus:bg-card-hover focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
          {query && (
            <button
              type="button"
              onClick={() => setSearchParams({}, { replace: true })}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        {trimmed && (
          <div className="flex flex-wrap gap-2">
            {SEARCH_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors',
                  activeTab === tab.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:bg-card-hover hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {!trimmed ? (
        <>
          <section>
            <SectionHeader
              title="Browse by Genre"
              subtitle="Pick a mood or sound to explore"
            />
            {isGenresError ? (
              <div
                role="alert"
                className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-10 text-center"
              >
                <AlertCircle className="size-6 text-destructive" />
                <p className="mt-2.5 text-sm font-medium text-foreground">
                  Unable to load genres
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {genresError instanceof Error
                    ? genresError.message
                    : 'Please try again.'}
                </p>
                <button
                  type="button"
                  onClick={() => void refetchGenres()}
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  <RotateCw className="size-3.5" />
                  <span>Try again</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                {genres.map((genre) => (
                  <GenreCard key={genre.id} genre={genre} />
                ))}
              </div>
            )}
          </section>

          {isSearchError ? (
            <section>
              <SectionHeader
                title="Popular Picks"
                subtitle="Top tracks listeners are queuing right now"
              />
              <div
                role="alert"
                className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-10 text-center"
              >
                <AlertCircle className="size-6 text-destructive" />
                <p className="mt-2.5 text-sm font-medium text-foreground">
                  Unable to load popular picks
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {searchError instanceof Error
                    ? searchError.message
                    : 'Please try again.'}
                </p>
                <button
                  type="button"
                  onClick={() => void refetchSearch()}
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  <RotateCw className="size-3.5" />
                  <span>Try again</span>
                </button>
              </div>
            </section>
          ) : (
            results &&
            sortedTracks.length > 0 && (
              <section>
                <SectionHeader
                  title="Popular Picks"
                  subtitle="Top tracks listeners are queuing right now"
                  rightSlot={
                    <TrackSortControl
                      value={trackSort}
                      onChange={setTrackSort}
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
                      playbackContext={{ type: 'search' }}
                    />
                  ))}
                </div>
              </section>
            )
          )}
        </>
      ) : isLoading || isDebouncing ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-card"
            />
          ))}
        </div>
      ) : isSearchError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card px-6 py-16 text-center"
        >
          <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
            <AlertCircle className="size-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            Search failed
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {searchError instanceof Error && searchError.message
              ? searchError.message
              : 'Unable to search the SONIC catalogue right now.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void refetchSearch()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              <RotateCw className="size-3.5" />
              <span>Try again</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="inline-flex h-9 items-center rounded-full border border-border bg-secondary px-5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              Reset search
            </button>
          </div>
        </div>
      ) : !hasResults ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
            <SearchIcon className="size-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            No matches for &ldquo;{trimmed}&rdquo;
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Try searching for an artist like Kaelen Vance, Lyra Nocturne, or a genre like Synthwave.
          </p>
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="mt-5 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            Reset search
          </button>
        </div>
      ) : (
        <div className="space-y-9">
          {(activeTab === 'all' || activeTab === 'tracks') &&
            sortedTracks.length > 0 && (
              <section>
                <SectionHeader
                  title="Songs"
                  rightSlot={
                    <TrackSortControl
                      value={trackSort}
                      onChange={setTrackSort}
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
                      playbackContext={{ type: 'search' }}
                    />
                  ))}
                </div>
              </section>
            )}

          {(activeTab === 'all' || activeTab === 'artists') &&
            results.artists.length > 0 && (
              <section>
                <SectionHeader
                  title="Artists"
                  rightSlot={<GridLayoutControl />}
                />
                <div className={cardGridClass}>
                  {results.artists.map((artist) => (
                    <ArtistCard key={artist.id} artist={artist} />
                  ))}
                </div>
              </section>
            )}

          {(activeTab === 'all' || activeTab === 'albums') &&
            results.albums.length > 0 && (
              <section>
                <SectionHeader
                  title="Albums & EPs"
                  rightSlot={<GridLayoutControl />}
                />
                <div className={cardGridClass}>
                  {results.albums.map((album) => (
                    <AlbumCard key={album.id} album={album} />
                  ))}
                </div>
              </section>
            )}

          {(activeTab === 'all' || activeTab === 'playlists') &&
            results.playlists.length > 0 && (
              <section>
                <SectionHeader
                  title="Playlists"
                  rightSlot={<GridLayoutControl />}
                />
                <div className={cardGridClass}>
                  {results.playlists.map((playlist) => (
                    <PlaylistCard key={playlist.id} playlist={playlist} />
                  ))}
                </div>
              </section>
            )}
        </div>
      )}
    </motion.div>
  )
}
