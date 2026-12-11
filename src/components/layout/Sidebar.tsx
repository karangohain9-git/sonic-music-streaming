import {
  AlertCircle,
  Crown,
  Heart,
  Home,
  Library,
  ListPlus,
  Plus,
  RotateCw,
  Search,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { SonicLogo } from '@/components/layout/SonicLogo'
import { usePublicPlaylists } from '@/hooks/useCatalog'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import type { Playlist } from '@/types/music'

interface SidebarProps {
  className?: string
  onNavigate?: () => void
}

const PRIMARY_NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/search', label: 'Search', icon: Search, end: false },
  { to: '/library', label: 'Your Library', icon: Library, end: false },
  { to: '/premium', label: 'Premium', icon: Crown, end: false },
]

function deriveAvatarInitials(displayName: string): string {
  const lettersOnly = displayName.replace(/[^A-Za-z]/g, '')
  const source = lettersOnly.length > 0 ? lettersOnly : displayName.trim()
  return source.slice(0, 2).toUpperCase() || 'SL'
}

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const personalPlaylists = useLibraryStore((s) => s.playlists)
  const likedTrackIds = useLibraryStore((s) => s.likedTrackIds)
  const openCreatePlaylist = useLibraryStore((s) => s.openCreatePlaylist)
  const {
    data: publicPlaylists = [],
    isLoading: isPublicPlaylistsLoading,
    isError: isPublicPlaylistsError,
    error: publicPlaylistsError,
    refetch: refetchPublicPlaylists,
  } = usePublicPlaylists()

  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const isLoading = useAuthStore((s) => s.isLoading)

  const {
    isAuthenticated,
    isInitialized,
    loginTarget,
    signupTarget,
    requireAuth,
  } = useRequireAuth()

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

  const handleCreatePlaylist = () => {
    if (!requireAuth({ onRedirect: onNavigate })) return
    openCreatePlaylist()
    onNavigate?.()
  }

  const metadataDisplayName =
    typeof user?.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name.trim()
      : ''
  const emailPrefix = user?.email ? (user.email.split('@')[0]?.trim() ?? '') : ''
  const displayName =
    profile?.displayName || metadataDisplayName || emailPrefix || 'SONIC Listener'
  const avatarInitials =
    profile?.avatarInitials || deriveAvatarInitials(displayName)
  const tierLabel = profile?.tierLabel ?? 'SONIC Free'

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className={cn(
        'flex h-full w-56 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-3 py-4 lg:w-64 xl:w-72',
        className,
      )}
    >
      {/* Brand Header */}
      <div className="px-2 pb-5">
        <SonicLogo showTagline />
      </div>

      {/* Main Navigation */}
      <nav aria-label="Main navigation" className="space-y-1">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn(
                      'size-5 shrink-0 transition-colors',
                      isActive ? 'text-primary' : 'text-current',
                    )}
                  />
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="ml-auto h-4 w-1 rounded-full bg-primary"
                    />
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Library & Playlists Section */}
      <div className="mt-6 flex min-h-0 flex-1 flex-col border-t border-sidebar-border pt-4">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Playlists
          </span>
          <button
            type="button"
            onClick={handleCreatePlaylist}
            title="Create playlist"
            aria-label="Create playlist"
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/[0.08] hover:text-primary"
          >
            <Plus className="size-4" />
          </button>
        </div>

        {/* Create Playlist & Liked Songs pinned actions */}
        <div className="mb-2 space-y-1">
          <button
            type="button"
            onClick={handleCreatePlaylist}
            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-dashed border-foreground/20 bg-foreground/[0.03] text-foreground">
              <ListPlus className="size-4" />
            </div>
            <span className="truncate">Create Playlist</span>
          </button>

          <NavLink
            to="/liked"
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors',
                isActive
                  ? 'bg-sidebar-accent text-foreground'
                  : 'text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground',
              )
            }
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Heart className="size-4 fill-current" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                Liked Songs
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {likedTrackIds.length}{' '}
                {likedTrackIds.length === 1 ? 'song' : 'songs'}
              </p>
            </div>
          </NavLink>
        </div>

        {/* Scrollable Playlist List */}
        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1">
          {playlists.map((playlist) => (
            <NavLink
              key={playlist.id}
              to={`/playlist/${playlist.id}`}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-foreground'
                    : 'text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground',
                )
              }
            >
              <img
                src={playlist.coverUrl}
                alt={playlist.title}
                className="size-9 shrink-0 rounded-lg object-cover shadow-sm"
                loading="lazy"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground/95">
                  {playlist.title}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {playlist.ownerName} · {playlist.trackIds.length} tracks
                </p>
              </div>
            </NavLink>
          ))}

          {isPublicPlaylistsLoading && (
            <div aria-hidden="true" className="space-y-0.5 pt-0.5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-xl px-2.5 py-2 animate-pulse"
                >
                  <div className="size-9 shrink-0 rounded-lg bg-card/80" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="h-3 w-28 rounded bg-card/80" />
                    <div className="h-2.5 w-20 rounded bg-card/60" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {isPublicPlaylistsError && (
            <div
              role="alert"
              className="mt-1 rounded-xl border border-border bg-card/80 px-3 py-2.5 text-xs"
            >
              <div className="flex items-start gap-2 text-muted-foreground">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                <p className="leading-relaxed">
                  {publicPlaylistsError instanceof Error &&
                  publicPlaylistsError.message
                    ? publicPlaylistsError.message
                    : 'Unable to load editorial playlists.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refetchPublicPlaylists()}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
              >
                <RotateCw className="size-3" />
                <span>Retry</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* User Profile / Guest Sign-in Area */}
      <div className="mt-3 border-t border-sidebar-border pt-3">
        {!isInitialized || (isLoading && !isAuthenticated) ? (
          <div
            aria-hidden="true"
            className="h-13 animate-pulse rounded-xl border border-border bg-card/60"
          />
        ) : isAuthenticated ? (
          <NavLink
            to="/library"
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-foreground/[0.05]"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-foreground/15 bg-card text-xs font-bold text-foreground">
              {avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {tierLabel}
              </p>
            </div>
          </NavLink>
        ) : (
          <div className="rounded-xl border border-border bg-card/80 p-3">
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Sign in to unlock liked songs, saved albums, and personal playlists.
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <Link
                to={loginTarget()}
                onClick={onNavigate}
                className="inline-flex h-8 flex-1 items-center justify-center rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                Sign in
              </Link>
              <Link
                to={signupTarget()}
                onClick={onNavigate}
                className="inline-flex h-8 items-center justify-center rounded-full border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:border-foreground/20 hover:bg-accent"
              >
                Sign up
              </Link>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
