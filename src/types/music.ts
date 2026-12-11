export interface Artist {
  id: string
  name: string
  bio: string
  imageUrl: string
  verified: boolean
  monthlyListeners: number
  genres: string[]
  accentColor: string
}

export type AlbumType = 'Album' | 'EP' | 'Single'

export interface Album {
  id: string
  title: string
  artistId: string
  artistName: string
  coverUrl: string
  releaseYear: number
  albumType: AlbumType
  genre: string
  trackIds: string[]
  accentColor: string
}

export interface Track {
  id: string
  title: string
  artistId: string
  artistName: string
  albumId: string
  albumTitle: string
  coverUrl: string
  durationSeconds: number
  genre: string
  plays: number
  explicit?: boolean
  releaseYear: number
  vibeTag?: string
  audioUrl?: string
}

export interface Playlist {
  id: string
  title: string
  description: string
  coverUrl: string
  ownerName: string
  isUserCreated: boolean
  isFeatured?: boolean
  trackIds: string[]
  accentColor: string
  category?: 'made-for-you' | 'editorial' | 'user'
}

export interface Genre {
  id: string
  name: string
  tagline: string
  colorFrom: string
  colorTo: string
  coverUrl: string
}

export interface FeaturedBannerData {
  id: string
  eyebrow: string
  title: string
  subtitle: string
  description: string
  coverUrl: string
  accentColor: string
  targetType: 'playlist' | 'album'
  targetId: string
  featuredTrackIds: string[]
}

export interface HomeFeedData {
  featuredBanner: FeaturedBannerData
  recentlyPlayed: Array<{ type: 'album' | 'playlist'; id: string }>
  madeForYou: Playlist[]
  trendingTracks: Track[]
  newReleases: Album[]
  popularArtists: Artist[]
  genres: Genre[]
}
