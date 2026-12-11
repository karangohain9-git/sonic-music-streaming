import { supabase } from '@/lib/supabase'
import {
  createPlaylistSchema,
  type CreatePlaylistInput,
} from '@/schemas/playlist'
import type { Playlist } from '@/types/music'

export interface LibraryServiceError {
  message: string
  code?: string
}

export type LibraryResult<T> =
  | { data: T; error: null }
  | { data: null; error: LibraryServiceError }

export interface PersonalLibraryData {
  likedTrackIds: string[]
  savedAlbumIds: string[]
  followedArtistIds: string[]
  playlists: Playlist[]
}

export interface CreateUserPlaylistParams {
  userId: string
  ownerName: string
  input: CreatePlaylistInput
  coverUrl?: string
  accentColor?: string
  isPublic?: boolean
}

export interface AddTrackToPlaylistResult {
  playlistId: string
  trackId: string
  position: number
  alreadyExists: boolean
}

export interface RemoveTrackFromPlaylistResult {
  playlistId: string
  trackId: string
}

interface LikedTrackRow {
  track_id: string
}

interface SavedAlbumRow {
  album_id: string
}

interface FollowedArtistRow {
  artist_id: string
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
}

interface PlaylistTrackRow {
  playlist_id: string
  track_id: string
  position: number
}

const PLAYLIST_SELECT_COLUMNS =
  'id, title, description, cover_url, owner_name, is_user_created, is_featured, category, accent_color'

function mapPlaylistRow(row: PlaylistRow, trackIds: string[]): Playlist {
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

function normalizePostgrestError(error: {
  message: string
  code?: string
}): LibraryServiceError {
  return {
    message: error.message || 'An unexpected library error occurred.',
    code: error.code,
  }
}

function normalizeUnexpectedError(
  err: unknown,
  fallbackMessage: string,
): LibraryServiceError {
  return {
    message: err instanceof Error && err.message ? err.message : fallbackMessage,
    code: 'unexpected_error',
  }
}

function validateUserAndEntityId(
  userId: string,
  entityId: string,
  entityLabel: string,
): LibraryServiceError | null {
  if (!userId.trim()) {
    return {
      message: 'Authentication required for personal library actions.',
      code: 'unauthenticated',
    }
  }
  if (!entityId.trim()) {
    return {
      message: `Valid ${entityLabel} ID is required.`,
      code: 'validation_error',
    }
  }
  return null
}

export async function loadUserLibrary(
  userId: string,
): Promise<LibraryResult<PersonalLibraryData>> {
  const trimmedUserId = userId.trim()
  if (!trimmedUserId) {
    return {
      data: null,
      error: {
        message: 'Authentication required to load personal library.',
        code: 'unauthenticated',
      },
    }
  }

  try {
    const [likesRes, albumsRes, artistsRes, playlistsRes] = await Promise.all([
      supabase
        .from('liked_tracks')
        .select('track_id')
        .eq('user_id', trimmedUserId)
        .order('liked_at', { ascending: false })
        .returns<LikedTrackRow[]>(),
      supabase
        .from('saved_albums')
        .select('album_id')
        .eq('user_id', trimmedUserId)
        .order('saved_at', { ascending: false })
        .returns<SavedAlbumRow[]>(),
      supabase
        .from('followed_artists')
        .select('artist_id')
        .eq('user_id', trimmedUserId)
        .order('followed_at', { ascending: false })
        .returns<FollowedArtistRow[]>(),
      supabase
        .from('playlists')
        .select(PLAYLIST_SELECT_COLUMNS)
        .eq('user_id', trimmedUserId)
        .eq('is_user_created', true)
        .order('created_at', { ascending: false })
        .returns<PlaylistRow[]>(),
    ])

    const firstError =
      likesRes.error ??
      albumsRes.error ??
      artistsRes.error ??
      playlistsRes.error

    if (firstError) {
      return {
        data: null,
        error: normalizePostgrestError(firstError),
      }
    }

    const playlistRows = playlistsRes.data ?? []
    const trackIdsByPlaylist = new Map<string, string[]>()

    if (playlistRows.length > 0) {
      const playlistIds = playlistRows.map((row) => row.id)
      const playlistTracksRes = await supabase
        .from('playlist_tracks')
        .select('playlist_id, track_id, position')
        .in('playlist_id', playlistIds)
        .order('position', { ascending: true })
        .returns<PlaylistTrackRow[]>()

      if (playlistTracksRes.error) {
        return {
          data: null,
          error: normalizePostgrestError(playlistTracksRes.error),
        }
      }

      for (const row of playlistTracksRes.data ?? []) {
        const existing = trackIdsByPlaylist.get(row.playlist_id)
        if (existing) {
          existing.push(row.track_id)
        } else {
          trackIdsByPlaylist.set(row.playlist_id, [row.track_id])
        }
      }
    }

    const playlists = playlistRows.map((row) =>
      mapPlaylistRow(row, trackIdsByPlaylist.get(row.id) ?? []),
    )

    return {
      data: {
        likedTrackIds: (likesRes.data ?? []).map((row) => row.track_id),
        savedAlbumIds: (albumsRes.data ?? []).map((row) => row.album_id),
        followedArtistIds: (artistsRes.data ?? []).map((row) => row.artist_id),
        playlists,
      },
      error: null,
    }
  } catch (err) {
    return {
      data: null,
      error: normalizeUnexpectedError(err, 'Failed to load personal library.'),
    }
  }
}

export async function likeTrack(
  userId: string,
  trackId: string,
): Promise<LibraryResult<true>> {
  const validationError = validateUserAndEntityId(userId, trackId, 'track')
  if (validationError) {
    return { data: null, error: validationError }
  }

  try {
    const { error } = await supabase.from('liked_tracks').upsert(
      {
        user_id: userId.trim(),
        track_id: trackId.trim(),
      },
      {
        onConflict: 'user_id,track_id',
        ignoreDuplicates: true,
      },
    )

    if (error) {
      return { data: null, error: normalizePostgrestError(error) }
    }

    return { data: true, error: null }
  } catch (err) {
    return {
      data: null,
      error: normalizeUnexpectedError(err, 'Failed to like track.'),
    }
  }
}

export async function unlikeTrack(
  userId: string,
  trackId: string,
): Promise<LibraryResult<true>> {
  const validationError = validateUserAndEntityId(userId, trackId, 'track')
  if (validationError) {
    return { data: null, error: validationError }
  }

  try {
    const { error } = await supabase
      .from('liked_tracks')
      .delete()
      .eq('user_id', userId.trim())
      .eq('track_id', trackId.trim())

    if (error) {
      return { data: null, error: normalizePostgrestError(error) }
    }

    return { data: true, error: null }
  } catch (err) {
    return {
      data: null,
      error: normalizeUnexpectedError(err, 'Failed to unlike track.'),
    }
  }
}

export async function saveAlbum(
  userId: string,
  albumId: string,
): Promise<LibraryResult<true>> {
  const validationError = validateUserAndEntityId(userId, albumId, 'album')
  if (validationError) {
    return { data: null, error: validationError }
  }

  try {
    const { error } = await supabase.from('saved_albums').upsert(
      {
        user_id: userId.trim(),
        album_id: albumId.trim(),
      },
      {
        onConflict: 'user_id,album_id',
        ignoreDuplicates: true,
      },
    )

    if (error) {
      return { data: null, error: normalizePostgrestError(error) }
    }

    return { data: true, error: null }
  } catch (err) {
    return {
      data: null,
      error: normalizeUnexpectedError(err, 'Failed to save album.'),
    }
  }
}

export async function unsaveAlbum(
  userId: string,
  albumId: string,
): Promise<LibraryResult<true>> {
  const validationError = validateUserAndEntityId(userId, albumId, 'album')
  if (validationError) {
    return { data: null, error: validationError }
  }

  try {
    const { error } = await supabase
      .from('saved_albums')
      .delete()
      .eq('user_id', userId.trim())
      .eq('album_id', albumId.trim())

    if (error) {
      return { data: null, error: normalizePostgrestError(error) }
    }

    return { data: true, error: null }
  } catch (err) {
    return {
      data: null,
      error: normalizeUnexpectedError(err, 'Failed to remove saved album.'),
    }
  }
}

export async function followArtist(
  userId: string,
  artistId: string,
): Promise<LibraryResult<true>> {
  const validationError = validateUserAndEntityId(userId, artistId, 'artist')
  if (validationError) {
    return { data: null, error: validationError }
  }

  try {
    const { error } = await supabase.from('followed_artists').upsert(
      {
        user_id: userId.trim(),
        artist_id: artistId.trim(),
      },
      {
        onConflict: 'user_id,artist_id',
        ignoreDuplicates: true,
      },
    )

    if (error) {
      return { data: null, error: normalizePostgrestError(error) }
    }

    return { data: true, error: null }
  } catch (err) {
    return {
      data: null,
      error: normalizeUnexpectedError(err, 'Failed to follow artist.'),
    }
  }
}

export async function unfollowArtist(
  userId: string,
  artistId: string,
): Promise<LibraryResult<true>> {
  const validationError = validateUserAndEntityId(userId, artistId, 'artist')
  if (validationError) {
    return { data: null, error: validationError }
  }

  try {
    const { error } = await supabase
      .from('followed_artists')
      .delete()
      .eq('user_id', userId.trim())
      .eq('artist_id', artistId.trim())

    if (error) {
      return { data: null, error: normalizePostgrestError(error) }
    }

    return { data: true, error: null }
  } catch (err) {
    return {
      data: null,
      error: normalizeUnexpectedError(err, 'Failed to unfollow artist.'),
    }
  }
}

export async function createPlaylist({
  userId,
  ownerName,
  input,
  coverUrl,
  accentColor,
  isPublic = false,
}: CreateUserPlaylistParams): Promise<LibraryResult<Playlist>> {
  const trimmedUserId = userId.trim()
  if (!trimmedUserId) {
    return {
      data: null,
      error: {
        message: 'Authentication required to create a playlist.',
        code: 'unauthenticated',
      },
    }
  }

  const trimmedOwnerName = ownerName.trim()
  if (!trimmedOwnerName) {
    return {
      data: null,
      error: {
        message: 'Display name is required to create a playlist.',
        code: 'validation_error',
      },
    }
  }

  const parsed = createPlaylistSchema.safeParse(input)
  if (!parsed.success) {
    return {
      data: null,
      error: {
        message:
          parsed.error.issues[0]?.message ?? 'Invalid playlist details.',
        code: 'validation_error',
      },
    }
  }

  try {
    const insertPayload: {
      user_id: string
      title: string
      description: string
      owner_name: string
      is_user_created: boolean
      is_featured: boolean
      is_public: boolean
      category: 'user'
      cover_url?: string
      accent_color?: string
    } = {
      user_id: trimmedUserId,
      title: parsed.data.title,
      description: parsed.data.description ?? '',
      owner_name: trimmedOwnerName,
      is_user_created: true,
      is_featured: false,
      is_public: isPublic,
      category: 'user',
    }

    if (coverUrl?.trim()) {
      insertPayload.cover_url = coverUrl.trim()
    }
    if (accentColor?.trim()) {
      insertPayload.accent_color = accentColor.trim()
    }

    const { data, error } = await supabase
      .from('playlists')
      .insert(insertPayload)
      .select(PLAYLIST_SELECT_COLUMNS)
      .single<PlaylistRow>()

    if (error) {
      return { data: null, error: normalizePostgrestError(error) }
    }

    return {
      data: mapPlaylistRow(data, []),
      error: null,
    }
  } catch (err) {
    return {
      data: null,
      error: normalizeUnexpectedError(err, 'Failed to create playlist.'),
    }
  }
}

export async function addTrackToPlaylist(
  userId: string,
  playlistId: string,
  trackId: string,
): Promise<LibraryResult<AddTrackToPlaylistResult>> {
  const trimmedUserId = userId.trim()
  const trimmedPlaylistId = playlistId.trim()
  const trimmedTrackId = trackId.trim()

  if (!trimmedUserId) {
    return {
      data: null,
      error: {
        message: 'Authentication required to update a playlist.',
        code: 'unauthenticated',
      },
    }
  }

  if (!trimmedPlaylistId || !trimmedTrackId) {
    return {
      data: null,
      error: {
        message: 'Valid playlist ID and track ID are required.',
        code: 'validation_error',
      },
    }
  }

  try {
    const { data: ownedPlaylist, error: playlistError } = await supabase
      .from('playlists')
      .select('id')
      .eq('id', trimmedPlaylistId)
      .eq('user_id', trimmedUserId)
      .eq('is_user_created', true)
      .maybeSingle<{ id: string }>()

    if (playlistError) {
      return { data: null, error: normalizePostgrestError(playlistError) }
    }

    if (!ownedPlaylist) {
      return {
        data: null,
        error: {
          message: 'Playlist not found or you do not have permission to edit it.',
          code: 'not_found_or_forbidden',
        },
      }
    }

    const { data: existingRows, error: existingError } = await supabase
      .from('playlist_tracks')
      .select('playlist_id, track_id, position')
      .eq('playlist_id', trimmedPlaylistId)
      .order('position', { ascending: false })
      .returns<PlaylistTrackRow[]>()

    if (existingError) {
      return { data: null, error: normalizePostgrestError(existingError) }
    }

    const rows = existingRows ?? []
    const existingTrack = rows.find((row) => row.track_id === trimmedTrackId)
    if (existingTrack) {
      return {
        data: {
          playlistId: trimmedPlaylistId,
          trackId: trimmedTrackId,
          position: existingTrack.position,
          alreadyExists: true,
        },
        error: null,
      }
    }

    const nextPosition = rows.length > 0 ? rows[0].position + 1 : 0

    const { error: insertError } = await supabase
      .from('playlist_tracks')
      .insert({
        playlist_id: trimmedPlaylistId,
        track_id: trimmedTrackId,
        position: nextPosition,
      })

    if (insertError) {
      // Handle concurrent duplicate insert or position collision safely
      if (insertError.code === '23505') {
        const { data: retryRows, error: retryCheckError } = await supabase
          .from('playlist_tracks')
          .select('playlist_id, track_id, position')
          .eq('playlist_id', trimmedPlaylistId)
          .order('position', { ascending: false })
          .returns<PlaylistTrackRow[]>()

        if (retryCheckError) {
          return { data: null, error: normalizePostgrestError(retryCheckError) }
        }

        const latestRows = retryRows ?? []
        const duplicate = latestRows.find(
          (row) => row.track_id === trimmedTrackId,
        )
        if (duplicate) {
          return {
            data: {
              playlistId: trimmedPlaylistId,
              trackId: trimmedTrackId,
              position: duplicate.position,
              alreadyExists: true,
            },
            error: null,
          }
        }

        const retryPosition =
          latestRows.length > 0 ? latestRows[0].position + 1 : 0
        const { error: retryInsertError } = await supabase
          .from('playlist_tracks')
          .insert({
            playlist_id: trimmedPlaylistId,
            track_id: trimmedTrackId,
            position: retryPosition,
          })

        if (retryInsertError) {
          return {
            data: null,
            error: normalizePostgrestError(retryInsertError),
          }
        }

        return {
          data: {
            playlistId: trimmedPlaylistId,
            trackId: trimmedTrackId,
            position: retryPosition,
            alreadyExists: false,
          },
          error: null,
        }
      }

      return { data: null, error: normalizePostgrestError(insertError) }
    }

    return {
      data: {
        playlistId: trimmedPlaylistId,
        trackId: trimmedTrackId,
        position: nextPosition,
        alreadyExists: false,
      },
      error: null,
    }
  } catch (err) {
    return {
      data: null,
      error: normalizeUnexpectedError(err, 'Failed to add track to playlist.'),
    }
  }
}

export async function removeTrackFromPlaylist(
  userId: string,
  playlistId: string,
  trackId: string,
): Promise<LibraryResult<RemoveTrackFromPlaylistResult>> {
  const trimmedUserId = userId.trim()
  const trimmedPlaylistId = playlistId.trim()
  const trimmedTrackId = trackId.trim()

  if (!trimmedUserId) {
    return {
      data: null,
      error: {
        message: 'Authentication required to update a playlist.',
        code: 'unauthenticated',
      },
    }
  }

  if (!trimmedPlaylistId || !trimmedTrackId) {
    return {
      data: null,
      error: {
        message: 'Valid playlist ID and track ID are required.',
        code: 'validation_error',
      },
    }
  }

  try {
    const { data: ownedPlaylist, error: playlistError } = await supabase
      .from('playlists')
      .select('id')
      .eq('id', trimmedPlaylistId)
      .eq('user_id', trimmedUserId)
      .eq('is_user_created', true)
      .maybeSingle<{ id: string }>()

    if (playlistError) {
      return { data: null, error: normalizePostgrestError(playlistError) }
    }

    if (!ownedPlaylist) {
      return {
        data: null,
        error: {
          message: 'Playlist not found or you do not have permission to edit it.',
          code: 'not_found_or_forbidden',
        },
      }
    }

    const { error: deleteError } = await supabase
      .from('playlist_tracks')
      .delete()
      .eq('playlist_id', trimmedPlaylistId)
      .eq('track_id', trimmedTrackId)

    if (deleteError) {
      return { data: null, error: normalizePostgrestError(deleteError) }
    }

    return {
      data: {
        playlistId: trimmedPlaylistId,
        trackId: trimmedTrackId,
      },
      error: null,
    }
  } catch (err) {
    return {
      data: null,
      error: normalizeUnexpectedError(
        err,
        'Failed to remove track from playlist.',
      ),
    }
  }
}

export const libraryService = {
  loadUserLibrary,
  likeTrack,
  unlikeTrack,
  saveAlbum,
  unsaveAlbum,
  followArtist,
  unfollowArtist,
  createPlaylist,
  addTrackToPlaylist,
  removeTrackFromPlaylist,
}
