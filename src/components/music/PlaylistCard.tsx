import { motion } from 'framer-motion'
import { Pause, Play } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAllTracks } from '@/hooks/useCatalog'
import { cn } from '@/lib/utils'
import { usePlayerStore } from '@/stores/usePlayerStore'
import type { Playlist, Track } from '@/types/music'

interface PlaylistCardProps {
  playlist: Playlist
  className?: string
}

export function PlaylistCard({ playlist, className }: PlaylistCardProps) {
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const playbackContext = usePlayerStore((s) => s.playbackContext)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const { data: allTracks = [] } = useAllTracks()

  const playlistTracks = useMemo(() => {
    const trackById = new Map(allTracks.map((track) => [track.id, track]))
    return playlist.trackIds
      .map((id) => trackById.get(id))
      .filter((track): track is Track => Boolean(track))
  }, [allTracks, playlist.trackIds])
  const isPlaylistActive =
    currentTrack !== null &&
    playbackContext?.type === 'playlist' &&
    playbackContext.id === playlist.id
  const isPlaylistPlaying = isPlaylistActive && isPlaying

  const handlePlayPlaylist = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (isPlaylistActive) {
      togglePlay()
      return
    }
    if (playlistTracks.length > 0) {
      playTrack(playlistTracks[0], playlistTracks, {
        type: 'playlist',
        id: playlist.id,
      })
    }
  }

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className={cn(
        'group relative flex flex-col rounded-2xl border border-border bg-card p-2.5 transition-colors hover:border-foreground/15 hover:bg-card-hover sm:p-3.5',
        className,
      )}
    >
      <Link to={`/playlist/${playlist.id}`} className="block">
        <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-secondary shadow-md shadow-black/35">
          <img
            src={playlist.coverUrl}
            alt={playlist.title}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />

          <button
            type="button"
            onClick={handlePlayPlaylist}
            aria-label={
              isPlaylistPlaying
                ? `Pause ${playlist.title}`
                : `Play ${playlist.title}`
            }
            className={cn(
              'absolute right-2.5 bottom-2.5 flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-black/45 transition-all duration-200 hover:scale-105 hover:bg-primary-hover',
              isPlaylistPlaying
                ? 'translate-y-0 opacity-100'
                : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100',
            )}
          >
            {isPlaylistPlaying ? (
              <Pause className="size-5 fill-current" />
            ) : (
              <Play className="ml-0.5 size-5 fill-current" />
            )}
          </button>
        </div>

        <div className="mt-3 min-w-0">
          <h3 className="truncate text-sm font-semibold text-foreground">
            {playlist.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {playlist.description}
          </p>
        </div>
      </Link>
    </motion.div>
  )
}
