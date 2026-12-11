import type { Track } from './music'

export type RepeatMode = 'off' | 'all' | 'one'

export type PlaybackContextType =
  | 'playlist'
  | 'album'
  | 'artist'
  | 'genre'
  | 'banner'
  | 'liked'
  | 'search'
  | 'queue'
  | 'recent'
  | 'track'

export interface PlaybackContext {
  type: PlaybackContextType
  id?: string
}

export interface PlayerState {
  currentTrack: Track | null
  queue: Track[]
  history: Track[]
  playbackContext: PlaybackContext | null
  isPlaying: boolean
  progressSeconds: number
  seekNonce: number
  volume: number
  isMuted: boolean
  isShuffled: boolean
  repeatMode: RepeatMode
  isQueueOpen: boolean
  playTrack: (
    track: Track,
    contextQueue?: Track[],
    context?: PlaybackContext,
  ) => void
  togglePlay: () => void
  setPlaying: (playing: boolean) => void
  nextTrack: () => void
  previousTrack: () => void
  seek: (seconds: number) => void
  syncProgress: (seconds: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
  toggleShuffle: () => void
  cycleRepeatMode: () => void
  toggleQueue: () => void
  setQueueOpen: (open: boolean) => void
  addToQueue: (track: Track) => void
  removeFromQueue: (trackId: string) => void
}
