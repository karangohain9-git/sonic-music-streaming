import { supabase } from '@/lib/supabase'
import type {
  Album,
  AlbumType,
  Artist,
  FeaturedBannerData,
  Genre,
  HomeFeedData,
  Playlist,
  Track,
} from '@/types/music'

export interface SearchResults {
  tracks: Track[]
  artists: Artist[]
  albums: Album[]
  playlists: Playlist[]
}

type EmbeddedOne<T> = T | T[] | null | undefined

interface GenreRow {
  id: string
  name: string
  tagline: string
  color_from: string
  color_to: string
  cover_url: string
  sort_order: number
}

interface ArtistGenreJoinRow {
  position: number
  genre: EmbeddedOne<{ name: string }>
}

interface ArtistRow {
  id: string
  name: string
  bio: string
  image_url: string
  verified: boolean
  monthly_listeners: number | string
  accent_color: string
  artist_genres?: ArtistGenreJoinRow[] | null
}

interface AlbumTrackJoinRow {
  id: string
  track_number: number
}

interface AlbumRow {
  id: string
  title: string
  artist_id: string
  cover_url: string
  release_year: number
  album_type: AlbumType
  accent_color: string
  artist?: EmbeddedOne<{ name: string }>
  genre?: EmbeddedOne<{ name: string }>
  tracks?: AlbumTrackJoinRow[] | null
}

interface TrackRow {
  id: string
  title: string
  artist_id: string
  album_id: string
  track_number: number
  cover_url: string
  duration_seconds: number
  plays: number | string
  explicit: boolean
  release_year: number
  vibe_tag: string | null
  audio_url: string | null
  artist?: EmbeddedOne<{ name: string }>
  album?: EmbeddedOne<{ title: string }>
  genre?: EmbeddedOne<{ name: string }>
}

interface PlaylistTrackJoinRow {
  track_id: string
  position: number
}

interface PlaylistRow {
  id: string
  title: string
  description: string
  cover_url: string
  owner_name: string
  is_user_created: boolean
  is_featured: boolean
  category: 'made-for-you' | 'editorial' | 'user'
  accent_color: string
  playlist_tracks?: PlaylistTrackJoinRow[] | null
}

const GENRE_SELECT =
  'id, name, tagline, color_from, color_to, cover_url, sort_order'

const ARTIST_SELECT =
  'id, name, bio, image_url, verified, monthly_listeners, accent_color, artist_genres(position, genre:genres(name))'

const ALBUM_SELECT =
  'id, title, artist_id, cover_url, release_year, album_type, accent_color, artist:artists(name), genre:genres(name), tracks(id, track_number)'

const TRACK_SELECT =
  'id, title, artist_id, album_id, track_number, cover_url, duration_seconds, plays, explicit, release_year, vibe_tag, audio_url, artist:artists(name), album:albums(title), genre:genres(name)'

const PLAYLIST_SELECT =
  'id, title, description, cover_url, owner_name, is_user_created, is_featured, category, accent_color, playlist_tracks(track_id, position)'

const SONIC_PULSE_PLAYLIST_ID = 'playlist-sonic-pulse'
const SONIC_PULSE_PLAYABLE_TRACK_IDS = [
  'track-zion',
  'track-the-instrument',
  'track-fishing',
  'track-happy-ukulele',
  'track-autumn-sunset',
]

function unwrapOne<T>(relation: EmbeddedOne<T>): T | null {
  if (!relation) return null
  if (Array.isArray(relation)) {
    return relation[0] ?? null
  }
  return relation
}

function assertNoSupabaseError(
  error: { message: string; code?: string } | null,
  context: string,
): void {
  if (!error) return
  throw new Error(error.message ? `${context}: ${error.message}` : context)
}

function mapGenreRow(row: GenreRow): Genre {
  return {
    id: row.id,
    name: row.name,
    tagline: row.tagline,
    colorFrom: row.color_from,
    colorTo: row.color_to,
    coverUrl: row.cover_url,
  }
}

function mapArtistRow(row: ArtistRow): Artist {
  const genres = [...(row.artist_genres ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((entry) => unwrapOne(entry.genre)?.name)
    .filter((name): name is string => Boolean(name))

  return {
    id: row.id,
    name: row.name,
    bio: row.bio,
    imageUrl: row.image_url,
    verified: row.verified,
    monthlyListeners: Number(row.monthly_listeners),
    genres,
    accentColor: row.accent_color,
  }
}

function mapAlbumRow(row: AlbumRow): Album {
  const trackIds = [...(row.tracks ?? [])]
    .sort((a, b) => a.track_number - b.track_number)
    .map((track) => track.id)

  return {
    id: row.id,
    title: row.title,
    artistId: row.artist_id,
    artistName: unwrapOne(row.artist)?.name ?? 'Unknown Artist',
    coverUrl: row.cover_url,
    releaseYear: row.release_year,
    albumType: row.album_type,
    genre: unwrapOne(row.genre)?.name ?? '',
    trackIds,
    accentColor: row.accent_color,
  }
}

function mapTrackRow(row: TrackRow): Track {
  return {
    id: row.id,
    title: row.title,
    artistId: row.artist_id,
    artistName: unwrapOne(row.artist)?.name ?? 'Unknown Artist',
    albumId: row.album_id,
    albumTitle: unwrapOne(row.album)?.title ?? 'Unknown Album',
    coverUrl: row.cover_url,
    durationSeconds: row.duration_seconds,
    genre: unwrapOne(row.genre)?.name ?? '',
    plays: Number(row.plays),
    explicit: row.explicit,
    releaseYear: row.release_year,
    vibeTag: row.vibe_tag ?? undefined,
    audioUrl: row.audio_url?.trim() || undefined,
  }
}

function mapPlaylistRow(row: PlaylistRow): Playlist {
  const trackIds =
    row.id === SONIC_PULSE_PLAYLIST_ID && !row.is_user_created
      ? [...SONIC_PULSE_PLAYABLE_TRACK_IDS]
      : [...(row.playlist_tracks ?? [])]
          .sort((a, b) => a.position - b.position)
          .map((item) => item.track_id)

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    coverUrl: row.cover_url,
    ownerName: row.owner_name,
    isUserCreated: row.is_user_created,
    isFeatured: row.is_featured,
    trackIds,
    accentColor: row.accent_color,
    category: row.category,
  }
}

function mergePlaylists(
  userPlaylists: Playlist[],
  publicPlaylists: Playlist[],
): Playlist[] {
  const byId = new Map<string, Playlist>()
  for (const playlist of userPlaylists) {
    if (playlist.isUserCreated) {
      byId.set(playlist.id, playlist)
    }
  }
  for (const playlist of publicPlaylists) {
    if (!byId.has(playlist.id)) {
      byId.set(playlist.id, playlist)
    }
  }
  return Array.from(byId.values())
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

function formatPostgrestQuotedValue(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

function formatPostgrestInList(ids: string[]): string {
  return `(${ids.map(formatPostgrestQuotedValue).join(',')})`
}

function buildFeaturedBanner(
  featuredPlaylist: Playlist | undefined,
): FeaturedBannerData {
  if (!featuredPlaylist) {
    return {
      id: 'banner-sonic-featured',
      eyebrow: 'SONIC ORIGINALS · CURATED EDITION',
      title: 'SONIC Originals',
      subtitle: 'Curated by SONIC',
      description:
        'Precision-curated streams of electronic, synthwave, and modern soul.',
      coverUrl: '/images/artwork/featured-sonic-originals.svg',
      accentColor: '#FF5A1F',
      targetType: 'playlist',
      targetId: '',
      featuredTrackIds: [],
    }
  }

  return {
    id: `banner-${featuredPlaylist.id}`,
    eyebrow: 'SONIC ORIGINALS · CURATED EDITION',
    title: featuredPlaylist.title,
    subtitle: `Curated by ${featuredPlaylist.ownerName} · High-definition editorial stream`,
    description: featuredPlaylist.description,
    coverUrl: featuredPlaylist.coverUrl,
    accentColor: featuredPlaylist.accentColor,
    targetType: 'playlist',
    targetId: featuredPlaylist.id,
    featuredTrackIds: featuredPlaylist.trackIds.slice(0, 5),
  }
}

async function fetchPublicEditorialPlaylists(): Promise<Playlist[]> {
  const { data, error } = await supabase
    .from('playlists')
    .select(PLAYLIST_SELECT)
    .eq('is_public', true)
    .eq('is_user_created', false)
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: true })
    .returns<PlaylistRow[]>()

  assertNoSupabaseError(error, 'Failed to load public playlists')
  return (data ?? []).map(mapPlaylistRow)
}

async function fetchTracksByIds(trackIds: string[]): Promise<Track[]> {
  if (trackIds.length === 0) return []

  const { data, error } = await supabase
    .from('tracks')
    .select(TRACK_SELECT)
    .in('id', trackIds)
    .returns<TrackRow[]>()

  assertNoSupabaseError(error, 'Failed to load tracks')

  const trackById = new Map((data ?? []).map((row) => [row.id, mapTrackRow(row)]))
  return trackIds
    .map((id) => trackById.get(id))
    .filter((track): track is Track => Boolean(track))
}

export const catalogService = {
  async getHomeFeed(): Promise<HomeFeedData> {
    const [publicPlaylists, tracksRes, albumsRes, artistsRes, genres] =
      await Promise.all([
        fetchPublicEditorialPlaylists(),
        supabase
          .from('tracks')
          .select(TRACK_SELECT)
          .order('plays', { ascending: false })
          .limit(6)
          .returns<TrackRow[]>(),
        supabase
          .from('albums')
          .select(ALBUM_SELECT)
          .order('release_year', { ascending: false })
          .order('title', { ascending: true })
          .limit(6)
          .returns<AlbumRow[]>(),
        supabase
          .from('artists')
          .select(ARTIST_SELECT)
          .order('monthly_listeners', { ascending: false })
          .limit(6)
          .returns<ArtistRow[]>(),
        this.getAllGenres(),
      ])

    assertNoSupabaseError(tracksRes.error, 'Failed to load trending tracks')
    assertNoSupabaseError(albumsRes.error, 'Failed to load releases')
    assertNoSupabaseError(artistsRes.error, 'Failed to load artists')

    const trendingTracks = (tracksRes.data ?? []).map(mapTrackRow)
    const newReleases = (albumsRes.data ?? []).map(mapAlbumRow)
    const popularArtists = (artistsRes.data ?? []).map(mapArtistRow)

    const featuredPlaylist =
      publicPlaylists.find((playlist) => playlist.isFeatured) ??
      publicPlaylists[0]

    const recentlyPlayed: HomeFeedData['recentlyPlayed'] = []
    const maxRecentItems = 6
    const loopCount = Math.max(publicPlaylists.length, newReleases.length)
    for (let i = 0; i < loopCount && recentlyPlayed.length < maxRecentItems; i += 1) {
      if (publicPlaylists[i]) {
        recentlyPlayed.push({ type: 'playlist', id: publicPlaylists[i].id })
      }
      if (recentlyPlayed.length >= maxRecentItems) break
      if (newReleases[i]) {
        recentlyPlayed.push({ type: 'album', id: newReleases[i].id })
      }
    }

    return {
      featuredBanner: buildFeaturedBanner(featuredPlaylist),
      recentlyPlayed,
      madeForYou: publicPlaylists.filter(
        (playlist) => playlist.category === 'made-for-you',
      ),
      trendingTracks,
      newReleases,
      popularArtists,
      genres,
    }
  },

  async getAllTracks(): Promise<Track[]> {
    const { data, error } = await supabase
      .from('tracks')
      .select(TRACK_SELECT)
      .order('plays', { ascending: false })
      .returns<TrackRow[]>()

    assertNoSupabaseError(error, 'Failed to load tracks')
    return (data ?? []).map(mapTrackRow)
  },

  async getAllAlbums(): Promise<Album[]> {
    const { data, error } = await supabase
      .from('albums')
      .select(ALBUM_SELECT)
      .order('release_year', { ascending: false })
      .order('title', { ascending: true })
      .returns<AlbumRow[]>()

    assertNoSupabaseError(error, 'Failed to load albums')
    return (data ?? []).map(mapAlbumRow)
  },

  async getAllArtists(): Promise<Artist[]> {
    const { data, error } = await supabase
      .from('artists')
      .select(ARTIST_SELECT)
      .order('monthly_listeners', { ascending: false })
      .returns<ArtistRow[]>()

    assertNoSupabaseError(error, 'Failed to load artists')
    return (data ?? []).map(mapArtistRow)
  },

  async getAllGenres(): Promise<Genre[]> {
    const { data, error } = await supabase
      .from('genres')
      .select(GENRE_SELECT)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true })
      .returns<GenreRow[]>()

    assertNoSupabaseError(error, 'Failed to load genres')
    return (data ?? []).map(mapGenreRow)
  },

  async getPublicPlaylists(): Promise<Playlist[]> {
    return fetchPublicEditorialPlaylists()
  },

  async getAlbumDetail(albumId: string): Promise<{
    album: Album
    artist: Artist | undefined
    tracks: Track[]
  } | null> {
    const [albumRes, tracksRes] = await Promise.all([
      supabase
        .from('albums')
        .select(ALBUM_SELECT)
        .eq('id', albumId)
        .maybeSingle<AlbumRow>(),
      supabase
        .from('tracks')
        .select(TRACK_SELECT)
        .eq('album_id', albumId)
        .order('track_number', { ascending: true })
        .returns<TrackRow[]>(),
    ])

    assertNoSupabaseError(albumRes.error, 'Failed to load album')
    assertNoSupabaseError(tracksRes.error, 'Failed to load album tracks')

    if (!albumRes.data) return null

    const artistRes = await supabase
      .from('artists')
      .select(ARTIST_SELECT)
      .eq('id', albumRes.data.artist_id)
      .maybeSingle<ArtistRow>()

    assertNoSupabaseError(artistRes.error, 'Failed to load album artist')

    const tracks = (tracksRes.data ?? []).map(mapTrackRow)
    const album = {
      ...mapAlbumRow(albumRes.data),
      trackIds: tracks.map((track) => track.id),
    }

    return {
      album,
      artist: artistRes.data ? mapArtistRow(artistRes.data) : undefined,
      tracks,
    }
  },

  async getArtistDetail(artistId: string): Promise<{
    artist: Artist
    topTracks: Track[]
    albums: Album[]
    relatedArtists: Artist[]
  } | null> {
    const [artistRes, tracksRes, albumsRes, relatedRes] = await Promise.all([
      supabase
        .from('artists')
        .select(ARTIST_SELECT)
        .eq('id', artistId)
        .maybeSingle<ArtistRow>(),
      supabase
        .from('tracks')
        .select(TRACK_SELECT)
        .eq('artist_id', artistId)
        .order('plays', { ascending: false })
        .returns<TrackRow[]>(),
      supabase
        .from('albums')
        .select(ALBUM_SELECT)
        .eq('artist_id', artistId)
        .order('release_year', { ascending: false })
        .order('title', { ascending: true })
        .returns<AlbumRow[]>(),
      supabase
        .from('artists')
        .select(ARTIST_SELECT)
        .neq('id', artistId)
        .order('monthly_listeners', { ascending: false })
        .limit(4)
        .returns<ArtistRow[]>(),
    ])

    assertNoSupabaseError(artistRes.error, 'Failed to load artist')
    assertNoSupabaseError(tracksRes.error, 'Failed to load artist tracks')
    assertNoSupabaseError(albumsRes.error, 'Failed to load artist albums')
    assertNoSupabaseError(relatedRes.error, 'Failed to load related artists')

    if (!artistRes.data) return null

    return {
      artist: mapArtistRow(artistRes.data),
      topTracks: (tracksRes.data ?? []).map(mapTrackRow),
      albums: (albumsRes.data ?? []).map(mapAlbumRow),
      relatedArtists: (relatedRes.data ?? []).map(mapArtistRow),
    }
  },

  async getPlaylistDetail(
    playlistId: string,
    userPlaylists: Playlist[] = [],
  ): Promise<{ playlist: Playlist; tracks: Track[] } | null> {
    const localPlaylist = userPlaylists.find(
      (item) => item.id === playlistId && item.isUserCreated,
    )

    if (localPlaylist) {
      const tracks = await fetchTracksByIds(localPlaylist.trackIds)
      return { playlist: localPlaylist, tracks }
    }

    const { data, error } = await supabase
      .from('playlists')
      .select(PLAYLIST_SELECT)
      .eq('id', playlistId)
      .eq('is_public', true)
      .eq('is_user_created', false)
      .maybeSingle<PlaylistRow>()

    assertNoSupabaseError(error, 'Failed to load playlist')

    if (!data) return null

    const playlist = mapPlaylistRow(data)
    const tracks = await fetchTracksByIds(playlist.trackIds)
    return { playlist, tracks }
  },

  async getGenreDetail(genreId: string): Promise<{
    genre: Genre
    tracks: Track[]
    albums: Album[]
  } | null> {
    const [genreRes, tracksRes, albumsRes] = await Promise.all([
      supabase
        .from('genres')
        .select(GENRE_SELECT)
        .eq('id', genreId)
        .maybeSingle<GenreRow>(),
      supabase
        .from('tracks')
        .select(TRACK_SELECT)
        .eq('genre_id', genreId)
        .order('plays', { ascending: false })
        .returns<TrackRow[]>(),
      supabase
        .from('albums')
        .select(ALBUM_SELECT)
        .eq('genre_id', genreId)
        .order('release_year', { ascending: false })
        .order('title', { ascending: true })
        .returns<AlbumRow[]>(),
    ])

    assertNoSupabaseError(genreRes.error, 'Failed to load genre')
    assertNoSupabaseError(tracksRes.error, 'Failed to load genre tracks')
    assertNoSupabaseError(albumsRes.error, 'Failed to load genre albums')

    if (!genreRes.data) return null

    return {
      genre: mapGenreRow(genreRes.data),
      tracks: (tracksRes.data ?? []).map(mapTrackRow),
      albums: (albumsRes.data ?? []).map(mapAlbumRow),
    }
  },

  async searchCatalog(
    query: string,
    extraPlaylists: Playlist[] = [],
  ): Promise<SearchResults> {
    const trimmed = query.trim()

    if (!trimmed) {
      const [tracksRes, artists, albums, publicPlaylists] = await Promise.all([
        supabase
          .from('tracks')
          .select(TRACK_SELECT)
          .order('plays', { ascending: false })
          .limit(8)
          .returns<TrackRow[]>(),
        this.getAllArtists(),
        this.getAllAlbums(),
        fetchPublicEditorialPlaylists(),
      ])

      assertNoSupabaseError(tracksRes.error, 'Failed to load popular tracks')

      return {
        tracks: (tracksRes.data ?? []).map(mapTrackRow),
        artists,
        albums,
        playlists: mergePlaylists(extraPlaylists, publicPlaylists),
      }
    }

    const pattern = `%${escapeLikePattern(trimmed)}%`
    const quotedPattern = formatPostgrestQuotedValue(pattern)

    const [matchingGenresRes, matchingArtistsRes, matchingAlbumsRes] =
      await Promise.all([
        supabase
          .from('genres')
          .select('id')
          .ilike('name', pattern)
          .returns<Array<{ id: string }>>(),
        supabase
          .from('artists')
          .select('id')
          .ilike('name', pattern)
          .returns<Array<{ id: string }>>(),
        supabase
          .from('albums')
          .select('id')
          .ilike('title', pattern)
          .returns<Array<{ id: string }>>(),
      ])

    assertNoSupabaseError(matchingGenresRes.error, 'Failed to search genres')
    assertNoSupabaseError(matchingArtistsRes.error, 'Failed to search artists')
    assertNoSupabaseError(matchingAlbumsRes.error, 'Failed to search albums')

    const genreIds = (matchingGenresRes.data ?? []).map((row) => row.id)
    const artistIds = (matchingArtistsRes.data ?? []).map((row) => row.id)
    const albumIds = (matchingAlbumsRes.data ?? []).map((row) => row.id)

    let genreArtistIds: string[] = []
    if (genreIds.length > 0) {
      const { data: artistGenreRows, error: artistGenreError } = await supabase
        .from('artist_genres')
        .select('artist_id')
        .in('genre_id', genreIds)
        .returns<Array<{ artist_id: string }>>()

      assertNoSupabaseError(
        artistGenreError,
        'Failed to search artist genres',
      )
      genreArtistIds = Array.from(
        new Set((artistGenreRows ?? []).map((row) => row.artist_id)),
      )
    }

    const trackOrClauses = [`title.ilike.${quotedPattern}`]
    if (artistIds.length > 0) {
      trackOrClauses.push(`artist_id.in.${formatPostgrestInList(artistIds)}`)
    }
    if (albumIds.length > 0) {
      trackOrClauses.push(`album_id.in.${formatPostgrestInList(albumIds)}`)
    }
    if (genreIds.length > 0) {
      trackOrClauses.push(`genre_id.in.${formatPostgrestInList(genreIds)}`)
    }

    const artistOrClauses = [`name.ilike.${quotedPattern}`]
    if (genreArtistIds.length > 0) {
      artistOrClauses.push(`id.in.${formatPostgrestInList(genreArtistIds)}`)
    }

    const albumOrClauses = [`title.ilike.${quotedPattern}`]
    if (artistIds.length > 0) {
      albumOrClauses.push(`artist_id.in.${formatPostgrestInList(artistIds)}`)
    }
    if (genreIds.length > 0) {
      albumOrClauses.push(`genre_id.in.${formatPostgrestInList(genreIds)}`)
    }

    const [tracksRes, artistsRes, albumsRes, playlistsRes] = await Promise.all([
      supabase
        .from('tracks')
        .select(TRACK_SELECT)
        .or(trackOrClauses.join(','))
        .order('plays', { ascending: false })
        .returns<TrackRow[]>(),
      supabase
        .from('artists')
        .select(ARTIST_SELECT)
        .or(artistOrClauses.join(','))
        .order('monthly_listeners', { ascending: false })
        .returns<ArtistRow[]>(),
      supabase
        .from('albums')
        .select(ALBUM_SELECT)
        .or(albumOrClauses.join(','))
        .order('release_year', { ascending: false })
        .order('title', { ascending: true })
        .returns<AlbumRow[]>(),
      supabase
        .from('playlists')
        .select(PLAYLIST_SELECT)
        .eq('is_public', true)
        .eq('is_user_created', false)
        .or(`title.ilike.${quotedPattern},description.ilike.${quotedPattern}`)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: true })
        .returns<PlaylistRow[]>(),
    ])

    assertNoSupabaseError(tracksRes.error, 'Failed to search tracks')
    assertNoSupabaseError(artistsRes.error, 'Failed to search artists')
    assertNoSupabaseError(albumsRes.error, 'Failed to search albums')
    assertNoSupabaseError(playlistsRes.error, 'Failed to search playlists')

    const lowerQuery = trimmed.toLowerCase()
    const matchingUserPlaylists = extraPlaylists.filter(
      (playlist) =>
        playlist.isUserCreated &&
        (playlist.title.toLowerCase().includes(lowerQuery) ||
          playlist.description.toLowerCase().includes(lowerQuery)),
    )
    const publicPlaylists = (playlistsRes.data ?? []).map(mapPlaylistRow)

    return {
      tracks: (tracksRes.data ?? []).map(mapTrackRow),
      artists: (artistsRes.data ?? []).map(mapArtistRow),
      albums: (albumsRes.data ?? []).map(mapAlbumRow),
      playlists: mergePlaylists(matchingUserPlaylists, publicPlaylists),
    }
  },
}
