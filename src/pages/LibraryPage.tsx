import { motion } from 'framer-motion'
import { AlertCircle, Heart, LogIn, Plus, RotateCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlbumCard } from '@/components/music/AlbumCard'
import { ArtistCard } from '@/components/music/ArtistCard'
import { GridLayoutControl } from '@/components/music/GridLayoutControl'
import { PlaylistCard } from '@/components/music/PlaylistCard'
import { SectionHeader } from '@/components/music/SectionHeader'
import {
  useAllAlbums,
  useAllArtists,
  usePublicPlaylists,
} from '@/hooks/useCatalog'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { cn } from '@/lib/utils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import {
  getCardGridClassName,
  usePreferencesStore,
} from '@/stores/usePreferencesStore'
import type { Playlist } from '@/types/music'

type LibraryFilter = 'all' | 'playlists' | 'albums' | 'artists'

interface SectionErrorCardProps {
  title: string
  message: string
  onRetry: () => void
}

function SectionErrorCard({ title, message, onRetry }: SectionErrorCardProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-10 text-center"
    >
      <AlertCircle className="size-6 text-destructive" />
      <p className="mt-2.5 text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
      >
        <RotateCw className="size-3.5" />
        <span>Try again</span>
      </button>
    </div>
  )
}

function CollectionSkeletonGrid({
  count = 4,
  gridClass,
}: {
  count?: number
  gridClass: string
}) {
  return (
    <div aria-hidden="true" className={gridClass}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="aspect-[4/5] animate-pulse rounded-2xl border border-border bg-card/60"
        />
      ))}
    </div>
  )
}

export function LibraryPage() {
  const [filter, setFilter] = useState<LibraryFilter>('all')
  const gridDensity = usePreferencesStore((s) => s.gridDensity)
  const cardGridClass = getCardGridClassName(gridDensity)
  const personalPlaylists = useLibraryStore((s) => s.playlists)
  const likedTrackIds = useLibraryStore((s) => s.likedTrackIds)
  const savedAlbumIds = useLibraryStore((s) => s.savedAlbumIds)
  const followedArtistIds = useLibraryStore((s) => s.followedArtistIds)
  const openCreatePlaylist = useLibraryStore((s) => s.openCreatePlaylist)
  const isLibraryLoading = useLibraryStore((s) => s.isLoading)
  const loadedUserId = useLibraryStore((s) => s.loadedUserId)
  const libraryError = useLibraryStore((s) => s.error)
  const loadUserLibrary = useLibraryStore((s) => s.loadUserLibrary)

  const {
    user,
    isAuthenticated,
    isInitialized,
    loginTarget,
    signupTarget,
    requireAuth,
  } = useRequireAuth()

  const {
    data: publicPlaylists = [],
    isLoading: isPublicPlaylistsLoading,
    isError: isPublicPlaylistsError,
    error: publicPlaylistsError,
    refetch: refetchPublicPlaylists,
  } = usePublicPlaylists()
  const {
    data: allAlbums = [],
    isLoading: isAlbumsLoading,
    isError: isAlbumsError,
    error: albumsError,
    refetch: refetchAlbums,
  } = useAllAlbums()
  const {
    data: allArtists = [],
    isLoading: isArtistsLoading,
    isError: isArtistsError,
    error: artistsError,
    refetch: refetchArtists,
  } = useAllArtists()

  const playlists = useMemo(() => {
    const byId = new Map<string, Playlist>()
    if (isAuthenticated) {
      for (const playlist of personalPlaylists) {
        byId.set(playlist.id, playlist)
      }
    }
    for (const playlist of publicPlaylists) {
      if (!byId.has(playlist.id)) {
        byId.set(playlist.id, playlist)
      }
    }
    return Array.from(byId.values())
  }, [personalPlaylists, publicPlaylists, isAuthenticated])

  const handleNewPlaylist = () => {
    if (!requireAuth({ redirectTo: '/library' })) return
    openCreatePlaylist()
  }

  const savedAlbums = allAlbums.filter((a) => savedAlbumIds.includes(a.id))
  const followedArtists = allArtists.filter((a) =>
    followedArtistIds.includes(a.id),
  )

  const isWaitingForPersonalLibrary =
    isAuthenticated &&
    (isLibraryLoading ||
      (Boolean(user?.id) && loadedUserId !== user?.id && !libraryError))

  const isPlaylistsPending =
    !isInitialized || isPublicPlaylistsLoading || isWaitingForPersonalLibrary
  const isAlbumsPending =
    !isInitialized ||
    (isAuthenticated &&
      (isAlbumsLoading || isWaitingForPersonalLibrary) &&
      !isAlbumsError &&
      !libraryError)
  const isArtistsPending =
    !isInitialized ||
    (isAuthenticated &&
      (isArtistsLoading || isWaitingForPersonalLibrary) &&
      !isArtistsError &&
      !libraryError)

  const filters: Array<{ id: LibraryFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'playlists', label: 'Playlists' },
    { id: 'albums', label: 'Albums' },
    { id: 'artists', label: 'Artists' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Your Library
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Your saved playlists, albums, liked tracks, and followed artists.
          </p>
        </div>

        <button
          type="button"
          onClick={handleNewPlaylist}
          className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-md transition-colors hover:bg-primary-hover"
        >
          <Plus className="size-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {!isInitialized ? (
        <div
          aria-hidden="true"
          className="h-24 animate-pulse rounded-2xl border border-border bg-card/60"
        />
      ) : (
        !isAuthenticated && (
          <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-card p-5 shadow-lg shadow-black/25 sm:p-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-primary/40 to-transparent"
            />
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                  Guest listening mode
                </p>
                <h2 className="text-base font-semibold text-foreground sm:text-lg">
                  Sign in to build your personal SONIC library
                </h2>
                <p className="max-w-xl text-xs text-muted-foreground sm:text-sm">
                  Browse and play editorial playlists anytime. Sign in to save liked songs, bookmark albums, follow artists, and create custom playlists.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <Link
                  to={loginTarget('/library')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  <LogIn className="size-3.5" />
                  <span>Sign in</span>
                </Link>
                <Link
                  to={signupTarget('/library')}
                  className="inline-flex h-9 items-center justify-center rounded-full border border-border bg-secondary px-4 text-xs font-medium text-foreground transition-colors hover:border-foreground/20 hover:bg-accent"
                >
                  Sign up
                </Link>
              </div>
            </div>
          </div>
        )
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                'rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors',
                filter === item.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:bg-card-hover hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <GridLayoutControl />
      </div>

      {/* Playlists */}
      {(filter === 'all' || filter === 'playlists') && (
        <section className="space-y-4">
          <SectionHeader
            title="Playlists"
            subtitle={
              isPlaylistsPending
                ? 'Loading playlists...'
                : `${playlists.length} playlists + Liked Songs`
            }
          />
          {isPublicPlaylistsError && (
            <SectionErrorCard
              title="Unable to load editorial playlists"
              message={
                publicPlaylistsError instanceof Error &&
                publicPlaylistsError.message
                  ? publicPlaylistsError.message
                  : 'Something went wrong while loading public playlists.'
              }
              onRetry={() => void refetchPublicPlaylists()}
            />
          )}
          <div className={cardGridClass}>
            {/* Pinned Liked Songs Card */}
            <Link
              to="/liked"
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-primary/30 bg-card p-4 transition-colors hover:border-primary/60 hover:bg-card-hover"
            >
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-black/30">
                <Heart className="size-6 fill-current" />
              </div>
              <div className="mt-8">
                <h3 className="text-base font-bold text-foreground">
                  Liked Songs
                </h3>
                <p className="mt-1 text-xs text-primary">
                  {likedTrackIds.length}{' '}
                  {likedTrackIds.length === 1 ? 'liked track' : 'liked tracks'}
                </p>
              </div>
            </Link>

            {isPlaylistsPending && playlists.length === 0
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    aria-hidden="true"
                    className="aspect-[4/5] animate-pulse rounded-2xl border border-border bg-card/60"
                  />
                ))
              : playlists.map((playlist) => (
                  <PlaylistCard key={playlist.id} playlist={playlist} />
                ))}
          </div>
        </section>
      )}

      {/* Saved Albums */}
      {(filter === 'all' || filter === 'albums') && (
        <section>
          <SectionHeader
            title="Saved Albums"
            subtitle="Releases bookmarked to your collection"
          />
          {isAlbumsPending ? (
            <CollectionSkeletonGrid gridClass={cardGridClass} />
          ) : isAuthenticated &&
            (isAlbumsError || (libraryError && savedAlbums.length === 0)) ? (
            <SectionErrorCard
              title="Unable to load saved albums"
              message={
                isAlbumsError && albumsError instanceof Error
                  ? albumsError.message
                  : libraryError || 'Something went wrong while loading albums.'
              }
              onRetry={() => {
                if (isAlbumsError) void refetchAlbums()
                if (libraryError && user?.id) void loadUserLibrary(user.id)
              }}
            />
          ) : savedAlbums.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              {isAuthenticated
                ? "You haven't saved any albums yet. Explore Home to save releases."
                : 'Sign in to save albums to your personal collection.'}
            </div>
          ) : (
            <div className={cardGridClass}>
              {savedAlbums.map((album) => (
                <AlbumCard key={album.id} album={album} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Followed Artists */}
      {(filter === 'all' || filter === 'artists') && (
        <section>
          <SectionHeader
            title="Followed Artists"
            subtitle="Creators you keep in rotation"
          />
          {isArtistsPending ? (
            <CollectionSkeletonGrid gridClass={cardGridClass} />
          ) : isAuthenticated &&
            (isArtistsError ||
              (libraryError && followedArtists.length === 0)) ? (
            <SectionErrorCard
              title="Unable to load followed artists"
              message={
                isArtistsError && artistsError instanceof Error
                  ? artistsError.message
                  : libraryError || 'Something went wrong while loading artists.'
              }
              onRetry={() => {
                if (isArtistsError) void refetchArtists()
                if (libraryError && user?.id) void loadUserLibrary(user.id)
              }}
            />
          ) : followedArtists.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              {isAuthenticated
                ? 'Follow an artist from their profile to see them here.'
                : 'Sign in to follow artists and keep them in your rotation.'}
            </div>
          ) : (
            <div className={cardGridClass}>
              {followedArtists.map((artist) => (
                <ArtistCard key={artist.id} artist={artist} />
              ))}
            </div>
          )}
        </section>
      )}
    </motion.div>
  )
}
