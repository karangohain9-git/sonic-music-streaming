import { useQuery } from '@tanstack/react-query'
import { catalogService } from '@/services/catalogService'
import { useLibraryStore } from '@/stores/useLibraryStore'

export function useHomeFeed() {
  return useQuery({
    queryKey: ['home-feed'],
    queryFn: () => catalogService.getHomeFeed(),
  })
}

export function useAllTracks() {
  return useQuery({
    queryKey: ['tracks'],
    queryFn: () => catalogService.getAllTracks(),
  })
}

export function useAllAlbums() {
  return useQuery({
    queryKey: ['albums'],
    queryFn: () => catalogService.getAllAlbums(),
  })
}

export function useAllArtists() {
  return useQuery({
    queryKey: ['artists'],
    queryFn: () => catalogService.getAllArtists(),
  })
}

export function useAllGenres() {
  return useQuery({
    queryKey: ['genres'],
    queryFn: () => catalogService.getAllGenres(),
  })
}

export function usePublicPlaylists() {
  return useQuery({
    queryKey: ['public-playlists'],
    queryFn: () => catalogService.getPublicPlaylists(),
  })
}

export function useAlbumDetail(albumId: string | undefined) {
  return useQuery({
    queryKey: ['album', albumId],
    queryFn: () => (albumId ? catalogService.getAlbumDetail(albumId) : null),
    enabled: Boolean(albumId),
  })
}

export function useArtistDetail(artistId: string | undefined) {
  return useQuery({
    queryKey: ['artist', artistId],
    queryFn: () => (artistId ? catalogService.getArtistDetail(artistId) : null),
    enabled: Boolean(artistId),
  })
}

export function usePlaylistDetail(playlistId: string | undefined) {
  const playlists = useLibraryStore((s) => s.playlists)
  const targetUserPlaylist = playlistId
    ? playlists.find((p) => p.id === playlistId && p.isUserCreated) ?? null
    : null

  return useQuery({
    queryKey: ['playlist', playlistId, targetUserPlaylist],
    queryFn: () =>
      playlistId
        ? catalogService.getPlaylistDetail(
            playlistId,
            targetUserPlaylist ? [targetUserPlaylist] : [],
          )
        : null,
    placeholderData: (previousData) =>
      previousData?.playlist.id === playlistId ? previousData : undefined,
    enabled: Boolean(playlistId),
  })
}

export function useGenreDetail(genreId: string | undefined) {
  return useQuery({
    queryKey: ['genre', genreId],
    queryFn: () => (genreId ? catalogService.getGenreDetail(genreId) : null),
    enabled: Boolean(genreId),
  })
}

export function useSearchCatalog(query: string) {
  const playlists = useLibraryStore((s) => s.playlists)
  const userPlaylists = playlists.filter((p) => p.isUserCreated)
  const userPlaylistKey = userPlaylists
    .map((p) => `${p.id}:${p.title}:${p.description}:${p.trackIds.length}`)
    .join('|')

  return useQuery({
    queryKey: ['search', query.trim(), userPlaylistKey],
    queryFn: () => catalogService.searchCatalog(query, userPlaylists),
  })
}
