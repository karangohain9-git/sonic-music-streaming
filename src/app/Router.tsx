import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { HomePage } from '@/pages/HomePage'
import { LoginPage } from '@/pages/LoginPage'
import { SignupPage } from '@/pages/SignupPage'

const SearchPage = lazy(() =>
  import('@/pages/SearchPage').then((m) => ({ default: m.SearchPage })),
)
const LibraryPage = lazy(() =>
  import('@/pages/LibraryPage').then((m) => ({ default: m.LibraryPage })),
)
const LikedSongsPage = lazy(() =>
  import('@/pages/LikedSongsPage').then((m) => ({ default: m.LikedSongsPage })),
)
const PlaylistDetailPage = lazy(() =>
  import('@/pages/PlaylistDetailPage').then((m) => ({
    default: m.PlaylistDetailPage,
  })),
)
const AlbumDetailPage = lazy(() =>
  import('@/pages/AlbumDetailPage').then((m) => ({
    default: m.AlbumDetailPage,
  })),
)
const ArtistDetailPage = lazy(() =>
  import('@/pages/ArtistDetailPage').then((m) => ({
    default: m.ArtistDetailPage,
  })),
)
const GenreDetailPage = lazy(() =>
  import('@/pages/GenreDetailPage').then((m) => ({
    default: m.GenreDetailPage,
  })),
)
const PremiumPage = lazy(() =>
  import('@/pages/PremiumPage').then((m) => ({
    default: m.PremiumPage,
  })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="liked" element={<LikedSongsPage />} />
          <Route path="playlist/:id" element={<PlaylistDetailPage />} />
          <Route path="album/:id" element={<AlbumDetailPage />} />
          <Route path="artist/:id" element={<ArtistDetailPage />} />
          <Route path="genre/:id" element={<GenreDetailPage />} />
          <Route path="premium" element={<PremiumPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
