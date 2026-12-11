import { create } from 'zustand'
import { MOCK_TRACKS } from '@/data/mockCatalog'
import type { Track } from '@/types/music'
import type { PlaybackContext, PlayerState } from '@/types/player'

export const MAX_TRACK_PLAYBACK_SECONDS = 30

const DEFAULT_TRACK = MOCK_TRACKS[0]
const DEFAULT_QUEUE = MOCK_TRACKS.slice(1, 7)

function hasPlayableAudio(track: Track | null): boolean {
  return Boolean(track?.audioUrl?.trim())
}

function getEffectiveTrackDuration(track: Track | null): number {
  if (!track) return 0
  return Math.max(0, Math.min(track.durationSeconds, MAX_TRACK_PLAYBACK_SECONDS))
}

function pickRandomTrack(queue: Track[], currentId: string | undefined): Track | null {
  const candidates = queue.filter((t) => t.id !== currentId)
  if (candidates.length === 0) return queue[0] ?? null
  return candidates[Math.floor(Math.random() * candidates.length)] ?? null
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: DEFAULT_TRACK,
  queue: DEFAULT_QUEUE,
  history: [],
  playbackContext: null,
  isPlaying: false,
  progressSeconds: 0,
  seekNonce: 0,
  volume: 76,
  isMuted: false,
  isShuffled: false,
  repeatMode: 'off',
  isQueueOpen: false,

  playTrack: (track, contextQueue, context?: PlaybackContext) => {
    const state = get()
    const nextHistory =
      state.currentTrack && state.currentTrack.id !== track.id
        ? [state.currentTrack, ...state.history].slice(0, 20)
        : state.history

    const nextQueue = contextQueue
      ? contextQueue.filter((t) => t.id !== track.id)
      : state.queue.some((t) => t.id === track.id)
        ? state.queue
        : [track, ...state.queue.filter((t) => t.id !== track.id)]

    set({
      currentTrack: track,
      queue: nextQueue,
      history: nextHistory,
      playbackContext: context ?? null,
      isPlaying: hasPlayableAudio(track),
      progressSeconds: 0,
      seekNonce: state.seekNonce + 1,
    })
  },

  togglePlay: () =>
    set((state) => {
      if (!hasPlayableAudio(state.currentTrack)) {
        return { isPlaying: false }
      }

      const nextPlaying = !state.isPlaying
      if (
        nextPlaying &&
        state.progressSeconds >= getEffectiveTrackDuration(state.currentTrack)
      ) {
        return {
          isPlaying: true,
          progressSeconds: 0,
          seekNonce: state.seekNonce + 1,
        }
      }

      return { isPlaying: nextPlaying }
    }),

  setPlaying: (playing) =>
    set((state) => {
      if (!playing) {
        return { isPlaying: false }
      }
      if (!hasPlayableAudio(state.currentTrack)) {
        return { isPlaying: false }
      }
      if (
        state.progressSeconds >= getEffectiveTrackDuration(state.currentTrack)
      ) {
        return {
          isPlaying: true,
          progressSeconds: 0,
          seekNonce: state.seekNonce + 1,
        }
      }
      return { isPlaying: true }
    }),

  nextTrack: () => {
    const state = get()
    if (!state.currentTrack) return

    if (state.queue.length === 0) {
      set({
        progressSeconds: 0,
        seekNonce: state.seekNonce + 1,
        isPlaying: false,
      })
      return
    }

    const next = state.isShuffled
      ? pickRandomTrack(state.queue, state.currentTrack.id)
      : state.queue[0]

    if (!next) return

    const remaining = state.queue.filter((t) => t.id !== next.id)
    const updatedQueue =
      state.repeatMode === 'all' ? [...remaining, state.currentTrack] : remaining

    set({
      currentTrack: next,
      queue: updatedQueue,
      history: [state.currentTrack, ...state.history].slice(0, 20),
      progressSeconds: 0,
      seekNonce: state.seekNonce + 1,
      isPlaying: hasPlayableAudio(next),
    })
  },

  previousTrack: () => {
    const state = get()
    if (!state.currentTrack) return

    if (state.progressSeconds > 4 || state.history.length === 0) {
      set({
        progressSeconds: 0,
        seekNonce: state.seekNonce + 1,
      })
      return
    }

    const [prev, ...restHistory] = state.history
    set({
      currentTrack: prev,
      queue: [state.currentTrack, ...state.queue.filter((t) => t.id !== prev.id)],
      history: restHistory,
      progressSeconds: 0,
      seekNonce: state.seekNonce + 1,
      isPlaying: hasPlayableAudio(prev),
    })
  },

  seek: (seconds) => {
    const state = get()
    if (!hasPlayableAudio(state.currentTrack)) return
    const maxDuration = getEffectiveTrackDuration(state.currentTrack)
    const clamped = Math.max(0, Math.min(seconds, maxDuration))
    set({
      progressSeconds: clamped,
      seekNonce: state.seekNonce + 1,
    })
  },

  syncProgress: (seconds) => {
    const state = get()
    const maxDuration = getEffectiveTrackDuration(state.currentTrack)
    const clamped = Math.max(0, Math.min(seconds, maxDuration))
    if (state.progressSeconds === clamped) return
    set({ progressSeconds: clamped })
  },

  setVolume: (volume) =>
    set({
      volume: Math.max(0, Math.min(100, volume)),
      isMuted: volume <= 0,
    }),

  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),

  toggleShuffle: () => set((state) => ({ isShuffled: !state.isShuffled })),

  cycleRepeatMode: () =>
    set((state) => ({
      repeatMode: state.repeatMode === 'one' ? 'off' : 'one',
    })),

  toggleQueue: () => set((state) => ({ isQueueOpen: !state.isQueueOpen })),

  setQueueOpen: (open) => set({ isQueueOpen: open }),

  addToQueue: (track) =>
    set((state) => {
      if (state.queue.some((t) => t.id === track.id)) return state
      return { queue: [...state.queue, track] }
    }),

  removeFromQueue: (trackId) =>
    set((state) => ({
      queue: state.queue.filter((t) => t.id !== trackId),
    })),
}))
