import { Pause, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { usePlayerStore } from '@/stores/usePlayerStore'
import type { Track } from '@/types/music'
import type { PlaybackContext } from '@/types/player'

interface QuickPlayCardProps {
  title: string
  subtitle: string
  coverUrl: string
  to: string
  tracks: Track[]
  playbackContext?: PlaybackContext
}

export function QuickPlayCard({
  title,
  subtitle,
  coverUrl,
  to,
  tracks,
  playbackContext,
}: QuickPlayCardProps) {
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const activePlaybackContext = usePlayerStore((s) => s.playbackContext)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)

  const isCollectionActive =
    currentTrack !== null &&
    playbackContext !== undefined &&
    activePlaybackContext?.type === playbackContext.type &&
    activePlaybackContext?.id === playbackContext.id
  const isCollectionPlaying = isCollectionActive && isPlaying

  const handleQuickPlay = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (isCollectionActive) {
      togglePlay()
      return
    }
    if (tracks.length > 0) {
      playTrack(tracks[0], tracks, playbackContext)
    }
  }

  return (
    <Link
      to={to}
      className="group relative flex items-center gap-3 overflow-hidden rounded-xl border border-border bg-card pr-3 transition-colors hover:border-foreground/15 hover:bg-card-hover"
    >
      <div className="size-14 shrink-0 overflow-hidden bg-secondary sm:size-16">
        <img
          src={coverUrl}
          alt={title}
          className="size-full object-cover"
          loading="lazy"
        />
      </div>

      <div className="min-w-0 flex-1 py-1">
        <p className="truncate text-sm font-semibold text-foreground">
          {title}
        </p>
        <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>

      <button
        type="button"
        onClick={handleQuickPlay}
        aria-label={isCollectionPlaying ? `Pause ${title}` : `Play ${title}`}
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md shadow-black/40 transition-all hover:scale-105 hover:bg-primary-hover',
          isCollectionPlaying
            ? 'opacity-100'
            : 'opacity-90 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100',
        )}
      >
        {isCollectionPlaying ? (
          <Pause className="size-4 fill-current" />
        ) : (
          <Play className="ml-0.5 size-4 fill-current" />
        )}
      </button>
    </Link>
  )
}
