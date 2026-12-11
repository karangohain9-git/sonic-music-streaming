import type { Track } from '@/types/music'

export type TrackSortOption =
  | 'default'
  | 'title-asc'
  | 'title-desc'
  | 'artist-asc'
  | 'artist-desc'

export interface TrackSortChoice {
  value: TrackSortOption
  label: string
}

export const TRACK_SORT_OPTIONS: readonly TrackSortChoice[] = [
  { value: 'default', label: 'Default order' },
  { value: 'title-asc', label: 'Title (A–Z)' },
  { value: 'title-desc', label: 'Title (Z–A)' },
  { value: 'artist-asc', label: 'Artist (A–Z)' },
  { value: 'artist-desc', label: 'Artist (Z–A)' },
] as const

const textCollator = new Intl.Collator(undefined, {
  sensitivity: 'base',
  numeric: true,
})

function normalizeSortText(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : ''
}

function compareSortValues(
  rawA: string | null | undefined,
  rawB: string | null | undefined,
  direction: 'asc' | 'desc',
): number {
  const a = normalizeSortText(rawA)
  const b = normalizeSortText(rawB)

  if (!a && !b) return 0
  if (!a) return 1
  if (!b) return -1

  const compared = textCollator.compare(a, b)
  return direction === 'asc' ? compared : -compared
}

export function sortTracks(
  tracks: readonly Track[],
  sortBy: TrackSortOption,
): Track[] {
  if (sortBy === 'default' || tracks.length <= 1) {
    return tracks as Track[]
  }

  return tracks
    .map((track, index) => ({ track, index }))
    .sort((a, b) => {
      let primary = 0
      let secondary = 0

      switch (sortBy) {
        case 'title-asc':
          primary = compareSortValues(a.track.title, b.track.title, 'asc')
          secondary = compareSortValues(
            a.track.artistName,
            b.track.artistName,
            'asc',
          )
          break
        case 'title-desc':
          primary = compareSortValues(a.track.title, b.track.title, 'desc')
          secondary = compareSortValues(
            a.track.artistName,
            b.track.artistName,
            'asc',
          )
          break
        case 'artist-asc':
          primary = compareSortValues(
            a.track.artistName,
            b.track.artistName,
            'asc',
          )
          secondary = compareSortValues(a.track.title, b.track.title, 'asc')
          break
        case 'artist-desc':
          primary = compareSortValues(
            a.track.artistName,
            b.track.artistName,
            'desc',
          )
          secondary = compareSortValues(a.track.title, b.track.title, 'asc')
          break
      }

      if (primary !== 0) return primary
      if (secondary !== 0) return secondary
      return a.index - b.index
    })
    .map((entry) => entry.track)
}
