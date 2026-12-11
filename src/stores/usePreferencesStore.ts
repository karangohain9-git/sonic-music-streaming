import { create } from 'zustand'

export type GridDensity = 'compact' | 'comfortable' | 'spacious'

export interface GridLayoutChoice {
  value: GridDensity
  label: string
}

export const GRID_LAYOUT_OPTIONS: readonly GridLayoutChoice[] = [
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'spacious', label: 'Spacious' },
] as const

const GRID_STORAGE_KEY = 'sonic:grid-layout'

function isValidGridDensity(value: unknown): value is GridDensity {
  return (
    value === 'compact' || value === 'comfortable' || value === 'spacious'
  )
}

function readStoredGridDensity(): GridDensity {
  if (typeof window === 'undefined') return 'comfortable'
  try {
    const raw = window.localStorage.getItem(GRID_STORAGE_KEY)
    return isValidGridDensity(raw) ? raw : 'comfortable'
  } catch {
    return 'comfortable'
  }
}

function writeStoredGridDensity(value: GridDensity): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(GRID_STORAGE_KEY, value)
  } catch {
    // Ignore storage write errors in restricted browsing modes
  }
}

export function getCardGridClassName(density: GridDensity): string {
  switch (density) {
    case 'compact':
      return 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-5 xl:grid-cols-6'
    case 'spacious':
      return 'grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4'
    case 'comfortable':
    default:
      return 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5'
  }
}

interface PreferencesState {
  gridDensity: GridDensity
  setGridDensity: (density: GridDensity) => void
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  gridDensity: readStoredGridDensity(),
  setGridDensity: (density) => {
    writeStoredGridDensity(density)
    set({ gridDensity: density })
  },
}))
