import { motion } from 'framer-motion'
import { AlertCircle, Clock, RotateCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlbumCard } from '@/components/music/AlbumCard'
import { ArtistCard } from '@/components/music/ArtistCard'
import { FeaturedBanner } from '@/components/music/FeaturedBanner'
import { GenreCard } from '@/components/music/GenreCard'
import { GridLayoutControl } from '@/components/music/GridLayoutControl'
import { PlaylistCard } from '@/components/music/PlaylistCard'
import { QuickPlayCard } from '@/components/music/QuickPlayCard'
import { SectionHeader } from '@/components/music/SectionHeader'
import { TrackRow } from '@/components/music/TrackRow'
import { TrackSortControl } from '@/components/music/TrackSortControl'
import {
  useAllAlbums,
  useAllTracks,
  useHomeFeed,
  usePublicPlaylists,
} from '@/hooks/useCatalog'
import { getTimeGreeting } from '@/lib/formatters'
import { sortTracks, type TrackSortOption } from '@/lib/trackSort'
import { useAuthStore } from '@/stores/useAuthStore'
import {
  getCardGridClassName,
  usePreferencesStore,
} from '@/stores/usePreferencesStore'
import { useRecentlyPlayedStore } from '@/stores/useRecentlyPlayedStore'
import type { Album, Playlist, Track } from '@/types/music'

function HomeSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="h-8 w-56 rounded-lg bg-card" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-16 rounded-xl bg-card" />
        ))}
      </div>
      <div className="h-60 rounded-3xl bg-card" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="aspect-[4/5] rounded-2xl bg-card" />
        ))}
      </div>
    </div>
  )
}

export function HomePage() {
  const { data, isLoading, isError, error, refetch } = useHomeFeed()
  const { data: publicPlaylists = [] } = usePublicPlaylists()
  const { data: allAlbums = [] } = useAllAlbums()
  const { data: allTracks = [] } = useAllTracks()

  const user = useAuthStore((s) => s.user)
  const session = useAuthStore((s) => s.session)
  const profile = useAuthStore((s) => s.profile)
  const isAuthInitialized = useAuthStore((s) => s.isInitialized)
  const [trendingSort, setTrendingSort] = useState<TrackSortOption>('default')
  const gridDensity = usePreferencesStore((s) => s.gridDensity)
  const recentlyPlayedRaw = useRecentlyPlayedStore((s) => s.tracks)
  const clearRecentlyPlayed = useRecentlyPlayedStore(
    (s) => s.clearRecentlyPlayed,
  )
  const cardGridClass = getCardGridClassName(gridDensity)

  const recentlyPlayedTracks = useMemo(() => {
    if (recentlyPlayedRaw.length === 0) return []
    const trackById = new Map(allTracks.map((track) => [track.id, track]))
    return recentlyPlayedRaw.map((track) => trackById.get(track.id) ?? track)
  }, [recentlyPlayedRaw, allTracks])

  const sortedTrendingTracks = useMemo(
    () => sortTracks(data?.trendingTracks ?? [], trendingSort),
    [data?.trendingTracks, trendingSort],
  )

  const recentItems = useMemo(() => {
    if (!data) return []

    const trackById = new Map<string, Track>(
      allTracks.map((track) => [track.id, track]),
    )
    const playlistById = new Map<string, Playlist>(
      [...data.madeForYou, ...publicPlaylists].map((playlist) => [
        playlist.id,
        playlist,
      ]),
    )
    const albumById = new Map<string, Album>(
      [...data.newReleases, ...allAlbums].map((album) => [album.id, album]),
    )

    const resolveTracks = (ids: string[]) =>
      ids
        .map((id) => trackById.get(id))
        .filter((track): track is Track => Boolean(track))

    return data.recentlyPlayed
      .map((entry) => {
        if (entry.type === 'playlist') {
          const playlist = playlistById.get(entry.id)
          if (!playlist) return null
          return {
            key: `playlist-${playlist.id}`,
            title: playlist.title,
            subtitle: `Playlist · ${playlist.ownerName}`,
            coverUrl: playlist.coverUrl,
            to: `/playlist/${playlist.id}`,
            tracks: resolveTracks(playlist.trackIds),
            playbackContext: { type: 'playlist' as const, id: playlist.id },
          }
        }

        const album = albumById.get(entry.id)
        if (!album) return null
        return {
          key: `album-${album.id}`,
          title: album.title,
          subtitle: `${album.albumType} · ${album.artistName}`,
          coverUrl: album.coverUrl,
          to: `/album/${album.id}`,
          tracks: resolveTracks(album.trackIds),
          playbackContext: { type: 'album' as const, id: album.id },
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
  }, [data, allTracks, publicPlaylists, allAlbums])

  if (isLoading) {
    return <HomeSkeleton />
  }

  if (isError) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Unable to load the SONIC catalogue right now.'

    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card px-6 py-14 text-center shadow-xl shadow-black/30"
      >
        <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
          <AlertCircle className="size-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          Failed to load SONIC home feed
        </h1>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {message}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          <RotateCw className="size-3.5" />
          <span>Try again</span>
        </button>
      </div>
    )
  }

  if (!data) {
    return <HomeSkeleton />
  }

  const greeting = getTimeGreeting()
  const isAuthenticated = Boolean(isAuthInitialized && user && session)
  const metadataDisplayName =
    typeof user?.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name.trim()
      : ''
  const emailPrefix = user?.email ? (user.email.split('@')[0]?.trim() ?? '') : ''
  const resolvedDisplayName = isAuthenticated
    ? profile?.displayName?.trim() ||
      metadataDisplayName ||
      emailPrefix ||
      'Listener'
    : 'Listener'
  const firstName = resolvedDisplayName.split(/\s+/)[0] || 'Listener'

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="space-y-10"
    >
      {/* Welcome Section + Quick Access */}
      <section aria-labelledby="welcome-heading">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1
              id="welcome-heading"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              {greeting}, {firstName}
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              Jump into featured playlists or explore tonight&apos;s sound.
            </p>
          </div>
        </div>

        {recentItems.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recentItems.map((item) => (
              <QuickPlayCard
                key={item.key}
                title={item.title}
                subtitle={item.subtitle}
                coverUrl={item.coverUrl}
                to={item.to}
                tracks={item.tracks}
                playbackContext={item.playbackContext}
              />
            ))}
          </div>
        )}
      </section>

      {/* Featured Music Banner */}
      <FeaturedBanner banner={data.featuredBanner} />

      {/* Recently Played Songs */}
      <section aria-labelledby="recently-played-songs-heading">
        <SectionHeader
          title="Recently Played"
          subtitle="Tracks you listened to most recently"
          actionLabel={
            recentlyPlayedTracks.length > 0 ? 'Clear history' : 'Explore songs'
          }
          onActionClick={
            recentlyPlayedTracks.length > 0 ? clearRecentlyPlayed : undefined
          }
          actionTo={recentlyPlayedTracks.length > 0 ? undefined : '/search'}
        />

        {recentlyPlayedTracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-10 text-center">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Clock className="size-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">
              No recently played songs yet
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground sm:text-sm">
              Press play on any song in SONIC to see your recent playback history here.
            </p>
            <Link
              to="/search"
              className="mt-4 inline-flex h-9 items-center rounded-full border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-card-hover"
            >
              Browse tracks
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card/70 p-2 sm:p-3">
            <div className="grid grid-cols-1 gap-1 xl:grid-cols-2 xl:gap-x-4">
              {recentlyPlayedTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  contextQueue={recentlyPlayedTracks}
                  playbackContext={{ type: 'recent' }}
                  showAlbum={false}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* New Releases */}
      {data.newReleases.length > 0 && (
        <section aria-labelledby="new-releases-heading">
          <SectionHeader
            title="New Releases"
            subtitle="Albums & EPs across SONIC"
            actionLabel="View library"
            actionTo="/library"
            rightSlot={<GridLayoutControl />}
          />
          <div className={cardGridClass}>
            {data.newReleases.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      )}

      {/* Made For You */}
      {data.madeForYou.length > 0 && (
        <section aria-labelledby="made-for-you-heading">
          <SectionHeader
            title="Made For You"
            subtitle="Curated mixes tuned across SONIC genres"
            actionLabel="Explore mixes"
            actionTo="/library"
            rightSlot={<GridLayoutControl />}
          />
          <div className={cardGridClass}>
            {data.madeForYou.map((playlist) => (
              <PlaylistCard key={playlist.id} playlist={playlist} />
            ))}
          </div>
        </section>
      )}

      {/* Trending Now */}
      {sortedTrendingTracks.length > 0 && (
        <section aria-labelledby="trending-heading">
          <SectionHeader
            title="Trending Now"
            subtitle="Most played tracks across SONIC today"
            actionLabel="Browse all"
            actionTo="/search"
            rightSlot={
              <TrackSortControl
                value={trendingSort}
                onChange={setTrendingSort}
              />
            }
          />
          <div className="rounded-2xl border border-border bg-card/70 p-2 sm:p-3">
            <div className="grid grid-cols-1 gap-1 xl:grid-cols-2 xl:gap-x-4">
              {sortedTrendingTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  contextQueue={sortedTrendingTracks}
                  showAlbum={false}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Popular Artists */}
      {data.popularArtists.length > 0 && (
        <section aria-labelledby="popular-artists-heading">
          <SectionHeader
            title="Popular Artists"
            subtitle="Independent electronic, synthwave, and soul innovators"
            actionLabel="See artists"
            actionTo="/search"
            rightSlot={<GridLayoutControl />}
          />
          <div className={cardGridClass}>
            {data.popularArtists.map((artist) => (
              <ArtistCard key={artist.id} artist={artist} />
            ))}
          </div>
        </section>
      )}

      {/* Browse by Genre */}
      {data.genres.length > 0 && (
        <section aria-labelledby="browse-genre-heading">
          <SectionHeader
            title="Browse by Genre"
            subtitle="Curated moods, scenes, and sonic textures"
            actionLabel="Search catalog"
            actionTo="/search"
          />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {data.genres.map((genre) => (
              <GenreCard key={genre.id} genre={genre} />
            ))}
          </div>
        </section>
      )}
    </motion.div>
  )
}
