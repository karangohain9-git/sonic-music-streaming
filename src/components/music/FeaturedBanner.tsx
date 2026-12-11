import { motion } from 'framer-motion'
import { ArrowUpRight, Pause, Play, Sparkles } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { useAllTracks } from '@/hooks/useCatalog'
import { usePlayerStore } from '@/stores/usePlayerStore'
import type { FeaturedBannerData, Track } from '@/types/music'

interface FeaturedBannerProps {
  banner: FeaturedBannerData
}

export function FeaturedBanner({ banner }: FeaturedBannerProps) {
  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const playbackContext = usePlayerStore((s) => s.playbackContext)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const { data: allTracks = [] } = useAllTracks()

  const featuredTracks = useMemo(() => {
    const trackById = new Map(allTracks.map((track) => [track.id, track]))
    return banner.featuredTrackIds
      .map((id) => trackById.get(id))
      .filter((track): track is Track => Boolean(track))
  }, [allTracks, banner.featuredTrackIds])
  const isBannerActive =
    currentTrack !== null &&
    playbackContext?.type === 'banner' &&
    playbackContext.id === banner.id
  const isBannerPlaying = isBannerActive && isPlaying

  const handlePlayBanner = () => {
    if (isBannerActive) {
      togglePlay()
      return
    }
    if (featuredTracks.length > 0) {
      playTrack(featuredTracks[0], featuredTracks, {
        type: 'banner',
        id: banner.id,
      })
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-xl shadow-black/35 sm:p-7 lg:p-8"
    >
      {/* Subtle architectural accent rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-primary/40 to-transparent"
      />

      <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl space-y-3.5">
          <Badge
            variant="accent"
            className="max-w-full flex-wrap gap-1.5 px-3 py-1 whitespace-normal"
          >
            <Sparkles className="size-3 shrink-0" />
            <span>{banner.eyebrow}</span>
          </Badge>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.5rem] lg:leading-[1.1]">
              {banner.title}
            </h1>
            <p className="mt-1.5 text-sm font-medium text-foreground/80 sm:text-base">
              {banner.subtitle}
            </p>
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {banner.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handlePlayBanner}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:scale-[1.02] hover:bg-primary-hover active:scale-[0.98]"
            >
              {isBannerPlaying ? (
                <>
                  <Pause className="size-4 fill-current" />
                  <span>Pause Mix</span>
                </>
              ) : (
                <>
                  <Play className="size-4 fill-current" />
                  <span>Play Mix</span>
                </>
              )}
            </button>

            <Link
              to={`/playlist/${banner.targetId}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-secondary px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground/20 hover:bg-accent"
            >
              <span>Open Playlist</span>
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>

        <Link
          to={`/playlist/${banner.targetId}`}
          className="group relative mx-auto hidden shrink-0 sm:block md:mx-0"
        >
          <div className="relative size-44 overflow-hidden rounded-2xl border border-border shadow-2xl shadow-black/50 transition-transform duration-300 group-hover:scale-[1.03] lg:size-52">
            <img
              src={banner.coverUrl}
              alt={banner.title}
              className="size-full object-cover"
            />
          </div>
        </Link>
      </div>
    </motion.section>
  )
}
