import { create } from 'zustand'

export type ToastVariant = 'success' | 'info' | 'error'

export interface ToastItem {
  id: string
  message: string
  variant: ToastVariant
}

interface ToastState {
  toasts: ToastItem[]
  showToast: (message: string, variant?: ToastVariant, durationMs?: number) => void
  dismissToast: (id: string) => void
}

const MAX_VISIBLE_TOASTS = 3
const DEFAULT_DURATION_MS = 3200
const activeTimers = new Map<string, number>()

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],

  showToast: (message, variant = 'success', durationMs = DEFAULT_DURATION_MS) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const nextToast: ToastItem = { id, message, variant }

    set((state) => {
      const trimmed = state.toasts.slice(-(MAX_VISIBLE_TOASTS - 1))
      const dropped = state.toasts.slice(0, Math.max(0, state.toasts.length - (MAX_VISIBLE_TOASTS - 1)))
      for (const item of dropped) {
        const timer = activeTimers.get(item.id)
        if (timer !== undefined) {
          window.clearTimeout(timer)
          activeTimers.delete(item.id)
        }
      }
      return { toasts: [...trimmed, nextToast] }
    })

    if (durationMs > 0) {
      const timer = window.setTimeout(() => {
        activeTimers.delete(id)
        get().dismissToast(id)
      }, durationMs)
      activeTimers.set(id, timer)
    }
  },

  dismissToast: (id) => {
    const timer = activeTimers.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      activeTimers.delete(id)
    }
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    }))
  },
}))
