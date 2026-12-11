import { motion } from 'framer-motion'
import {
  AlertCircle,
  ExternalLink,
  Heart,
  Pause,
  Play,
  RotateCw,
  Scale,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { TrackRow } from '@/components/music/TrackRow'
import { Badge } from '@/components/ui/badge'
import { useAlbumDetail } from '@/hooks/useCatalog'
import { useRequireAuth } from '@/hooks/useRequireAuth'
import { formatTotalDuration } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { usePlayerStore } from '@/stores/usePlayerStore'
import type { Album, Track } from '@/types/music'
import type { PlaybackContext } from '@/types/player'

interface ReleaseCreditsInfo {
  badgeLabel: string
  trackTitle: string
  artistName: string
  artistUrl: string
  sourceName: string
  sourceUrl?: string
  originalAlbum?: string
  licenseLabel: string
  licenseUrl: string
  attributionStatement?: string
  disclaimer: string
}

const ZION_CREDITS: ReleaseCreditsInfo = {
  badgeLabel: 'CC BY-NC-SA 4.0',
  trackTitle: 'Zion',
  artistName: 'SalmonLikeTheFish',
  artistUrl: 'https://freemusicarchive.org/index.php/music/SalmonLikeTheFish/',
  sourceName: 'Free Music Archive',
  sourceUrl:
    'https://freemusicarchive.org/music/SalmonLikeTheFish/Music_for_the_Sleepy_Traveler',
  originalAlbum: 'Music for the Sleepy Traveler',
  licenseLabel:
    'Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)',
  licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  disclaimer:
    'Used under a Creative Commons licence. No endorsement by the artist is implied.',
}

const BAKERS_AT_DAWN_CREDITS: ReleaseCreditsInfo = {
  badgeLabel: 'CC BY-NC-ND 3.0',
  trackTitle: 'The Instrument',
  artistName: 'Bakers At Dawn',
  artistUrl: 'https://freemusicarchive.org/music/Bakers_At_Dawn/contact',
  sourceName: 'Free Music Archive',
  originalAlbum: 'You Must Hide Your Love Forever',
  licenseLabel:
    'Attribution-NonCommercial-NoDerivatives 3.0 International (CC BY-NC-ND 3.0)',
  licenseUrl: 'https://creativecommons.org/licenses/by-nc-nd/3.0/',
  attributionStatement:
    'The Instrument by Bakers At Dawn is licensed under a Creative Commons Attribution-NonCommercial-NoDerivatives 3.0 International License.',
  disclaimer:
    'Used under a Creative Commons licence. No endorsement by the artist is implied.',
}

const FISHING_CREDITS: ReleaseCreditsInfo = {
  badgeLabel: 'CC BY-NC 4.0',
  trackTitle: 'Fishing',
  artistName: 'Crowander',
  artistUrl: 'https://freemusicarchive.org/music/crowander/contact',
  sourceName: 'Free Music Archive',
  sourceUrl:
    'https://freemusicarchive.org/music/crowander/acoustic-miniband-acoustic-minimals/fishing/',
  licenseLabel:
    'Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)',
  licenseUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
  attributionStatement:
    '"Fishing" by Crowander is licensed under a Creative Commons Attribution-NonCommercial 4.0 International License.',
  disclaimer:
    'Used under a Creative Commons licence. No endorsement by the artist is implied.',
}

const HAPPY_UKULELE_CREDITS: ReleaseCreditsInfo = {
  badgeLabel: 'CC BY-NC-SA 4.0',
  trackTitle: 'Happy Ukulele',
  artistName: 'Greg Kirkelie',
  artistUrl: 'https://freemusicarchive.org/music/greg-kirkelie/',
  sourceName: 'Free Music Archive',
  sourceUrl:
    'https://freemusicarchive.org/music/greg-kirkelie/acoustic-guitar/happy-ukulele-1/',
  licenseLabel:
    'Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)',
  licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  attributionStatement:
    '"Happy Ukulele" by Greg Kirkelie is licensed under a Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License.',
  disclaimer:
    'Used under a Creative Commons licence. No endorsement by the artist is implied.',
}

const JASON_SHAW_CREDITS: ReleaseCreditsInfo = {
  badgeLabel: 'CC BY 3.0 US',
  trackTitle: 'AUTUMN SUNSET',
  artistName: 'Jason Shaw',
  artistUrl: 'https://freemusicarchive.org/music/Jason_Shaw/contact',
  sourceName: 'Free Music Archive',
  sourceUrl:
    'https://freemusicarchive.org/music/Jason_Shaw/Audionautix_Acoustic/AUTUMN_SUNSET_________________1-36/',
  originalAlbum: 'Audionautix: Acoustic',
  licenseLabel: 'Attribution 3.0 United States (CC BY 3.0 US)',
  licenseUrl: 'https://creativecommons.org/licenses/by/3.0/us/',
  attributionStatement:
    '"AUTUMN SUNSET" by Jason Shaw is licensed under a Creative Commons Attribution 3.0 United States License.',
  disclaimer:
    'Used under a Creative Commons licence. No endorsement by the artist is implied.',
}

const CREDITS_BY_ALBUM_ID: Record<string, ReleaseCreditsInfo> = {
  'album-you-must-hide-your-love-forever': BAKERS_AT_DAWN_CREDITS,
  'album-fishing': FISHING_CREDITS,
  'album-happy-ukulele': HAPPY_UKULELE_CREDITS,
  'album-autumn-sunset': JASON_SHAW_CREDITS,
}

function getReleaseCredits(
  album: Album,
  tracks: Track[],
): ReleaseCreditsInfo | null {
  const isZionRelease =
    album.id.toLowerCase().includes('zion') ||
    album.title.trim().toLowerCase() === 'zion' ||
    (album.artistName.trim().toLowerCase() === 'salmonlikethefish' &&
      tracks.some((track) => track.title.trim().toLowerCase() === 'zion'))

  if (isZionRelease) {
    return ZION_CREDITS
  }

  const byId = CREDITS_BY_ALBUM_ID[album.id]
  if (byId) {
    return byId
  }

  const isBakersAtDawnRelease =
    album.title.trim().toLowerCase() === 'you must hide your love forever' &&
    album.artistName.trim().toLowerCase() === 'bakers at dawn'

  if (isBakersAtDawnRelease) {
    return BAKERS_AT_DAWN_CREDITS
  }

  return null
}

function ReleaseCreditsCard({ credits }: { credits: ReleaseCreditsInfo }) {
  return (
    <section
      aria-labelledby="credits-license-heading"
      className="rounded-2xl border border-border bg-card/70 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
        <div className="flex items-center gap-2">
          <Scale className="size-4 text-primary" />
          <h2
            id="credits-license-heading"
            className="text-sm font-semibold tracking-tight text-foreground sm:text-base"
          >
            Credits &amp; License
          </h2>
        </div>
        <Badge variant="accent">{credits.badgeLabel}</Badge>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            Track
          </dt>
          <dd className="mt-0.5 font-medium text-foreground">
            {credits.trackTitle}
          </dd>
        </div>

        <div>
          <dt className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            Artist
          </dt>
          <dd className="mt-0.5">
            <a
              href={credits.artistUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-primary hover:underline"
            >
              <span>{credits.artistName}</span>
              <ExternalLink className="size-3 shrink-0 text-muted-foreground" />
            </a>
          </dd>
        </div>

        <div>
          <dt className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            Source
          </dt>
          <dd className="mt-0.5">
            {credits.sourceUrl ? (
              <a
                href={credits.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-primary hover:underline"
              >
                <span>{credits.sourceName}</span>
                <ExternalLink className="size-3 shrink-0 text-muted-foreground" />
              </a>
            ) : (
              <span className="font-medium text-foreground">
                {credits.sourceName}
              </span>
            )}
          </dd>
        </div>

        {credits.originalAlbum && (
          <div>
            <dt className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              Original album
            </dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {credits.originalAlbum}
            </dd>
          </div>
        )}

        <div className="sm:col-span-2">
          <dt className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            Licence
          </dt>
          <dd className="mt-0.5">
            <a
              href={credits.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full flex-wrap items-center gap-1 font-medium break-words text-primary transition-colors hover:underline"
            >
              <span className="break-words">{credits.licenseLabel}</span>
              <ExternalLink className="size-3 shrink-0" />
            </a>
          </dd>
        </div>
      </dl>

      <div className="mt-4 space-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
        {credits.attributionStatement && (
          <p className="text-foreground/85">{credits.attributionStatement}</p>
        )}
        <p>{credits.disclaimer}</p>
      </div>
    </section>
  )
}

export function AlbumDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading, isError, error, refetch } = useAlbumDetail(id)

  const currentTrack = usePlayerStore((s) => s.currentTrack)
  const playbackContext = usePlayerStore((s) => s.playbackContext)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)

  const savedAlbumIds = useLibraryStore((s) => s.savedAlbumIds)
  const toggleSaveAlbum = useLibraryStore((s) => s.toggleSaveAlbum)
  const { requireAuth } = useRequireAuth()

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-3xl bg-card" />
  }

  if (isError) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Unable to load this album right now.'

    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card px-6 py-14 text-center"
      >
        <div className="flex size-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
          <AlertCircle className="size-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          Failed to load album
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
          Album not found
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

  const { album, artist, tracks } = data
  const releaseCredits = getReleaseCredits(album, tracks)
  const albumPlaybackContext: PlaybackContext = {
    type: 'album',
    id: album.id,
  }
  const totalSeconds = tracks.reduce((sum, t) => sum + t.durationSeconds, 0)
  const isSaved = savedAlbumIds.includes(album.id)
  const isActive =
    currentTrack !== null &&
    playbackContext?.type === 'album' &&
    playbackContext.id === album.id
  const isAlbumPlaying = isActive && isPlaying

  const handlePlayAlbum = () => {
    if (isActive) {
      togglePlay()
      return
    }
    if (tracks.length > 0) {
      playTrack(tracks[0], tracks, albumPlaybackContext)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-6"
    >
      {/* Album Header */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary via-primary/35 to-transparent"
        />

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-6">
          <div className="size-36 shrink-0 overflow-hidden rounded-2xl border border-border shadow-2xl shadow-black/50 sm:size-44 lg:size-48">
            <img
              src={album.coverUrl}
              alt={album.title}
              className="size-full object-cover"
            />
          </div>

          <div className="min-w-0 space-y-2.5">
            <Badge>{album.albumType}</Badge>
            <h1 className="text-2xl font-bold tracking-tight break-words text-foreground sm:text-4xl lg:text-5xl">
              {album.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:text-sm">
              {artist && (
                <img
                  src={artist.imageUrl}
                  alt={artist.name}
                  className="size-5 rounded-full object-cover"
                />
              )}
              <Link
                to={`/artist/${album.artistId}`}
                className="font-semibold text-foreground hover:text-primary hover:underline"
              >
                {album.artistName}
              </Link>
              <span>·</span>
              <span>{album.releaseYear}</span>
              <span>·</span>
              <span>
                {tracks.length} {tracks.length === 1 ? 'song' : 'songs'},{' '}
                {formatTotalDuration(totalSeconds)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handlePlayAlbum}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:scale-[1.02] hover:bg-primary-hover"
        >
          {isAlbumPlaying ? (
            <>
              <Pause className="size-4 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="size-4 fill-current" />
              <span>Play</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (!requireAuth()) return
            void toggleSaveAlbum(album.id)
          }}
          aria-pressed={isSaved}
          className={cn(
            'inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors',
            isSaved
              ? 'border-primary/50 bg-primary/12 text-primary'
              : 'border-border bg-card text-foreground hover:bg-card-hover',
          )}
        >
          <Heart className={cn('size-4', isSaved && 'fill-primary')} />
          <span>{isSaved ? 'Saved' : 'Save Album'}</span>
        </button>
      </div>

      {/* Tracklist */}
      <div className="rounded-2xl border border-border bg-card/70 p-2 sm:p-3">
        {tracks.map((track, idx) => (
          <TrackRow
            key={track.id}
            track={track}
            index={idx}
            contextQueue={tracks}
            playbackContext={albumPlaybackContext}
            showAlbum={false}
          />
        ))}
      </div>

      {/* Track-Specific Creative Commons Attribution */}
      {releaseCredits && <ReleaseCreditsCard credits={releaseCredits} />}
    </motion.div>
  )
}
