import {
  Check,
  Heart,
  ListMusic,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatDuration } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { usePlayerStore } from '@/stores/usePlayerStore'
import { useToastStore } from '@/stores/useToastStore'
import type { Playlist, Track } from '@/types/music'
import type { PlaybackContext } from '@/types/player'

interface TrackRowProps {
  track: Track
  index: number
  contextQueue?: Track[]
  playbackContext?: PlaybackContext
  showAlbum?: boolean
  showIndex?: boolean
  className?: string
  removeFromPlaylistLabel?: string
  onRemoveFromPlaylist?: (track: Track) => Promise<void> | void
}

interface MenuPosition {
  top?: number
  bottom?: number
  right: number
}

export function TrackRow({
  track,
  index,
  contextQueue,
  playbackContext,
  showAlbum = true,
  showIndex = true,
  className,
  removeFromPlaylistLabel = 'Remove from playlist',
  onRemoveFromPlaylist,
}: TrackRowProps) {
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const addToQueue = usePlayerStore((s) => s.addToQueue)

  const likedTrackIds = useLibraryStore((s) => s.likedTrackIds)
  const playlists = useLibraryStore((s) => s.playlists)
  const loadedUserId = useLibraryStore((s) => s.loadedUserId)
  const isLibraryLoading = useLibraryStore((s) => s.isLoading)
  const toggleLikeTrack = useLibraryStore((s) => s.toggleLikeTrack)
  const addTrackToPlaylist = useLibraryStore((s) => s.addTrackToPlaylist)
  const showToast = useToastStore((s) => s.showToast)
  const { user, isAuthenticated, requireAuth } = useRequireAuth()

  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null)
  const [mutatingPlaylistId, setMutatingPlaylistId] = useState<string | null>(
    null,
  )
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const currentUserId = user?.id ?? null
  const currentMenuKey = isAuthenticated
    ? `auth:${currentUserId ?? ''}`
    : 'guest'
  const menuOpen = openMenuKey === currentMenuKey
  const closeMenu = () => setOpenMenuKey(null)
  const isCurrent = currentTrack?.id === track.id
  const isTrackPlaying = isCurrent && isPlaying
  const isLiked = isAuthenticated && likedTrackIds.includes(track.id)

  const hasCurrentUserLibrary = Boolean(
    isAuthenticated && currentUserId && loadedUserId === currentUserId,
  )
  const userPlaylists = hasCurrentUserLibrary
    ? playlists.filter((playlist) => playlist.isUserCreated)
    : []
  const currentViewingPlaylistId =
    playbackContext?.type === 'playlist' ? playbackContext.id ?? null : null
  const addablePlaylists = userPlaylists.filter(
    (playlist) => playlist.id !== currentViewingPlaylistId,
  )

  useEffect(() => {
    if (!menuOpen) return

    const updatePosition = () => {
      const trigger = triggerRef.current
      if (!trigger) return
      const rect = trigger.getBoundingClientRect()
      const right = Math.max(12, window.innerWidth - rect.right)
      const spaceBelow = window.innerHeight - rect.bottom
      const openUpward = spaceBelow < 300 && rect.top > spaceBelow

      setMenuPosition(
        openUpward
          ? { bottom: window.innerHeight - rect.top + 6, right }
          : { top: rect.bottom + 6, right },
      )
    }

    updatePosition()

    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return
      }
      setOpenMenuKey(null)
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuKey(null)
        triggerRef.current?.focus()
      }
    }

    const handleScrollOrResize = () => {
      setOpenMenuKey(null)
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    window.addEventListener('resize', handleScrollOrResize)
    window.addEventListener('scroll', handleScrollOrResize, true)

    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
      window.removeEventListener('resize', handleScrollOrResize)
      window.removeEventListener('scroll', handleScrollOrResize, true)
    }
  }, [menuOpen])

  const handlePlayToggle = () => {
    if (isCurrent) {
      togglePlay()
    } else {
      playTrack(
        track,
        contextQueue,
        playbackContext ?? { type: 'track', id: track.id },
      )
    }
  }

  const handleAddToPlaylist = async (targetPlaylist: Playlist) => {
    closeMenu()
    if (!requireAuth() || !hasCurrentUserLibrary) return
    if (mutatingPlaylistId === targetPlaylist.id) return

    if (targetPlaylist.trackIds.includes(track.id)) {
      showToast(
        `"${track.title}" is already in ${targetPlaylist.title}`,
        'info',
      )
      return
    }

    setMutatingPlaylistId(targetPlaylist.id)
    try {
      const result = await addTrackToPlaylist(targetPlaylist.id, track.id)
      if (result.error) {
        showToast(result.error.message, 'error')
        return
      }
      if (result.data.alreadyExists) {
        showToast(
          `"${track.title}" is already in ${targetPlaylist.title}`,
          'info',
        )
      } else {
        showToast(
          `Added "${track.title}" to ${targetPlaylist.title}`,
          'success',
        )
      }
    } finally {
      setMutatingPlaylistId(null)
    }
  }

  const handleAddToQueue = () => {
    closeMenu()
    addToQueue(track)
    showToast(`Added "${track.title}" to queue`, 'info')
  }

  const handleToggleLike = () => {
    closeMenu()
    if (!requireAuth()) return
    void toggleLikeTrack(track.id)
  }

  const handleRemoveFromPlaylist = () => {
    closeMenu()
    if (!onRemoveFromPlaylist) return
    void onRemoveFromPlaylist(track)
  }

  return (
    <div
      role="row"
      className={cn(
        'group grid items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-foreground/[0.05] sm:gap-3 sm:px-3',
        showAlbum
          ? showIndex
            ? 'grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[32px_minmax(0,1fr)_auto] md:grid-cols-[32px_minmax(0,2fr)_minmax(0,1.2fr)_auto]'
            : 'grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_auto]'
          : showIndex
            ? 'grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[32px_minmax(0,1fr)_auto]'
            : 'grid-cols-[minmax(0,1fr)_auto]',
        isCurrent && 'bg-foreground/[0.07]',
        className,
      )}
    >
      {/* Index / Equalizer / Play Button */}
      {showIndex && (
        <div className="hidden w-8 items-center justify-center sm:flex">
          {isTrackPlaying ? (
            <>
              <div className="flex h-3.5 items-end gap-[2.5px] group-hover:hidden">
                <span className="animate-eq-1 h-full w-[3px] rounded-full bg-primary" />
                <span className="animate-eq-2 h-full w-[3px] rounded-full bg-primary" />
                <span className="animate-eq-3 h-full w-[3px] rounded-full bg-primary" />
              </div>
              <button
                type="button"
                onClick={handlePlayToggle}
                aria-label={`Pause ${track.title}`}
                className="hidden items-center justify-center text-primary group-hover:flex"
              >
                <Pause className="size-4 fill-current" />
              </button>
            </>
          ) : (
            <>
              <span
                className={cn(
                  'text-xs font-medium tabular-nums group-hover:hidden',
                  isCurrent ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                {index + 1}
              </span>
              <button
                type="button"
                onClick={handlePlayToggle}
                aria-label={`Play ${track.title}`}
                className="hidden items-center justify-center text-foreground transition-transform hover:scale-110 group-hover:flex"
              >
                <Play className="size-4 fill-current" />
              </button>
            </>
          )}
        </div>
      )}

      {/* Artwork + Title & Artist */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={handlePlayToggle}
          aria-label={
            isTrackPlaying ? `Pause ${track.title}` : `Play ${track.title}`
          }
          className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-secondary shadow-sm sm:size-11"
        >
          <img
            src={track.coverUrl}
            alt={track.albumTitle}
            className="size-full object-cover"
            loading="lazy"
          />
          <div
            className={cn(
              'absolute inset-0 flex items-center justify-center bg-black/55 transition-opacity sm:hidden',
              isTrackPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
            )}
          >
            {isTrackPlaying ? (
              <Pause className="size-4 fill-primary text-primary" />
            ) : (
              <Play className="size-4 fill-foreground text-foreground" />
            )}
          </div>
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePlayToggle}
              className={cn(
                'truncate text-left text-sm font-medium transition-colors hover:underline',
                isCurrent ? 'text-primary' : 'text-foreground',
              )}
            >
              {track.title}
            </button>
            {track.explicit && (
              <span
                title="Explicit"
                className="inline-flex size-4 shrink-0 items-center justify-center rounded-[3px] bg-foreground/15 text-[9px] font-bold text-muted-foreground"
              >
                E
              </span>
            )}
          </div>

          <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <Link
              to={`/artist/${track.artistId}`}
              className="truncate transition-colors hover:text-foreground hover:underline"
            >
              {track.artistName}
            </Link>
            {track.vibeTag && (
              <>
                <span className="hidden text-foreground/25 sm:inline">•</span>
                <span className="hidden rounded bg-foreground/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
                  {track.vibeTag}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Album Link */}
      {showAlbum && (
        <div className="hidden min-w-0 md:block">
          <Link
            to={`/album/${track.albumId}`}
            className="block truncate text-xs text-muted-foreground transition-colors hover:text-foreground hover:underline"
          >
            {track.albumTitle}
          </Link>
        </div>
      )}

      {/* Actions & Duration */}
      <div className="flex items-center justify-end gap-1.5 sm:gap-2.5">
        <button
          type="button"
          onClick={() => {
            addToQueue(track)
            showToast(`Added "${track.title}" to queue`, 'info')
          }}
          title="Add to queue"
          aria-label={`Add ${track.title} to queue`}
          className="hidden rounded-full p-1.5 text-muted-foreground opacity-0 transition-all hover:bg-foreground/10 hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100 sm:inline-flex"
        >
          <ListPlus className="size-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            if (!requireAuth()) return
            void toggleLikeTrack(track.id)
          }}
          aria-label={
            isLiked ? `Unlike ${track.title}` : `Like ${track.title}`
          }
          aria-pressed={isLiked}
          className={cn(
            'rounded-full p-1.5 transition-all hover:scale-110',
            isLiked
              ? 'text-primary opacity-100'
              : 'text-muted-foreground opacity-70 hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100',
          )}
        >
          <Heart className={cn('size-4', isLiked && 'fill-primary')} />
        </button>

        <span className="w-10 text-right text-xs font-medium text-muted-foreground tabular-nums">
          {formatDuration(track.durationSeconds)}
        </span>

        <button
          ref={triggerRef}
          type="button"
          onClick={() =>
            setOpenMenuKey((prev) =>
              prev === currentMenuKey ? null : currentMenuKey,
            )
          }
          title="More options"
          aria-label={`More options for ${track.title}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          className={cn(
            'rounded-full p-1.5 transition-all hover:bg-foreground/10 hover:text-foreground focus-visible:opacity-100',
            menuOpen
              ? 'bg-foreground/10 text-foreground opacity-100'
              : 'text-muted-foreground opacity-80 sm:opacity-60 sm:group-hover:opacity-100',
          )}
        >
          <MoreHorizontal className="size-4" />
        </button>
      </div>

      {typeof document !== 'undefined' &&
        menuOpen &&
        menuPosition &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`Actions for ${track.title}`}
            style={{
              top: menuPosition.top,
              bottom: menuPosition.bottom,
              right: menuPosition.right,
            }}
            className="fixed z-50 max-h-[min(70dvh,24rem)] w-64 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl border border-border bg-popover p-1.5 shadow-2xl shadow-black/65"
          >
            <button
              type="button"
              role="menuitem"
              onClick={handleAddToQueue}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-foreground/95 transition-colors hover:bg-foreground/[0.06]"
            >
              <ListPlus className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">Add to queue</span>
            </button>

            {isAuthenticated && (
              <>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleToggleLike}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-foreground/95 transition-colors hover:bg-foreground/[0.06]"
                >
                  <Heart
                    className={cn(
                      'size-4 shrink-0',
                      isLiked
                        ? 'fill-primary text-primary'
                        : 'text-muted-foreground',
                    )}
                  />
                  <span className="truncate">
                    {isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                  </span>
                </button>

                {isLibraryLoading && !hasCurrentUserLibrary ? (
                  <p className="px-3 py-2 text-xs text-muted-foreground">
                    Loading your playlists...
                  </p>
                ) : addablePlaylists.length === 1 ? (
                  (() => {
                    const targetPlaylist = addablePlaylists[0]
                    const isAdded = targetPlaylist.trackIds.includes(track.id)
                    return (
                      <button
                        type="button"
                        role="menuitem"
                        disabled={mutatingPlaylistId === targetPlaylist.id}
                        onClick={() => void handleAddToPlaylist(targetPlaylist)}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-foreground/95 transition-colors hover:bg-foreground/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isAdded ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : (
                          <ListMusic className="size-4 shrink-0 text-primary" />
                        )}
                        <span className="truncate">
                          {isAdded
                            ? `In ${targetPlaylist.title}`
                            : `Add to ${targetPlaylist.title}`}
                        </span>
                      </button>
                    )
                  })()
                ) : (
                  addablePlaylists.length > 1 && (
                    <>
                      <div className="my-1 border-t border-border" />
                      <p className="px-3 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Add to playlist
                      </p>
                      <div className="max-h-44 space-y-0.5 overflow-y-auto pr-0.5">
                        {addablePlaylists.map((playlist) => {
                          const isAdded = playlist.trackIds.includes(track.id)
                          return (
                            <button
                              key={playlist.id}
                              type="button"
                              role="menuitem"
                              disabled={mutatingPlaylistId === playlist.id}
                              onClick={() => void handleAddToPlaylist(playlist)}
                              className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm text-foreground/95 transition-colors hover:bg-foreground/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                {isAdded ? (
                                  <Check className="size-4 shrink-0 text-primary" />
                                ) : (
                                  <ListMusic className="size-4 shrink-0 text-muted-foreground" />
                                )}
                                <span className="truncate">
                                  {playlist.title}
                                </span>
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </>
                  )
                )}

                {onRemoveFromPlaylist && (
                  <>
                    <div className="my-1 border-t border-border" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleRemoveFromPlaylist}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-destructive transition-colors hover:bg-destructive/10"
                    >
                      <Trash2 className="size-4 shrink-0" />
                      <span className="truncate">{removeFromPlaylistLabel}</span>
                    </button>
                  </>
                )}
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  )
}
