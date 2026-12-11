import { motion } from 'framer-motion'
import { BadgeCheck, Pause, Play } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAllTracks } from '@/hooks/useCatalog'
import { formatCompactNumber } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { usePlayerStore } from '@/stores/usePlayerStore'
import type { Artist } from '@/types/music'

interface ArtistCardProps {
  artist: Artist
  className?: string
}

export function ArtistCard({ artist, className }: ArtistCardProps) {
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const playbackContext = usePlayerStore((s) => s.playbackContext)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const { data: allTracks = [] } = useAllTracks()

  const artistTracks = useMemo(
    () =>
      allTracks
        .filter((track) => track.artistId === artist.id)
        .sort((a, b) => b.plays - a.plays),
    [allTracks, artist.id],
  )
  const isArtistActive =
    currentTrack !== null &&
    playbackContext?.type === 'artist' &&
    playbackContext.id === artist.id
  const isArtistPlaying = isArtistActive && isPlaying

  const handlePlayArtist = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (isArtistActive) {
      togglePlay()
      return
    }
    if (artistTracks.length > 0) {
      playTrack(artistTracks[0], artistTracks, {
        type: 'artist',
        id: artist.id,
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
      <Link to={`/artist/${artist.id}`} className="block">
        <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-full border border-border bg-secondary shadow-md shadow-black/35 transition-colors group-hover:border-primary/50">
          <img
            src={artist.imageUrl}
            alt={artist.name}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />

          <button
            type="button"
            onClick={handlePlayArtist}
            aria-label={
              isArtistPlaying ? `Pause ${artist.name}` : `Play ${artist.name}`
            }
            className={cn(
              'absolute right-2 bottom-2 flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-black/45 transition-all duration-200 hover:scale-105 hover:bg-primary-hover',
              isArtistPlaying
                ? 'translate-y-0 opacity-100'
                : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100',
            )}
          >
            {isArtistPlaying ? (
              <Pause className="size-5 fill-current" />
            ) : (
              <Play className="ml-0.5 size-5 fill-current" />
            )}
          </button>
        </div>

        <div className="mt-3.5 min-w-0 text-center">
          <div className="flex items-center justify-center gap-1">
            <h3 className="truncate text-sm font-semibold text-foreground">
              {artist.name}
            </h3>
            {artist.verified && (
              <BadgeCheck
                className="size-4 shrink-0 text-primary"
                aria-label="Verified Artist"
              />
            )}
          </div>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {formatCompactNumber(artist.monthlyListeners)} monthly listeners
          </p>
        </div>
      </Link>
    </motion.div>
  )
}
