-- =============================================================================
-- SONIC — Seed Initial Music Catalogue & Editorial Playlists
-- Phase 3 Migration 2: Idempotent seed derived from src/data/mockCatalog.ts
-- Note: Does NOT seed MOCK_USER or personal library rows (auth-scoped).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Genres (8)
-- -----------------------------------------------------------------------------
INSERT INTO public.genres (id, name, tagline, color_from, color_to, cover_url, sort_order)
VALUES
  ('electronic', 'Electronic', 'Analog synths, crisp percussions & forward pulse', '#0F5132', '#FF5A1F', '/images/artwork/midnight-frequency.svg', 0),
  ('synthwave', 'Synthwave', 'Neon skylines & widescreen retro-future hooks', '#590D22', '#FF4D6D', '/images/artwork/neon-horizon.svg', 1),
  ('alt-rnb', 'Alt R&B', 'Velvet basslines, airy vocals & modern soul', '#4C1D95', '#F72585', '/images/artwork/velvet-static.svg', 2),
  ('lofi-chill', 'Lo-Fi & Chill', 'Tape warmth, soft keys & steady focus rhythms', '#0C4A6E', '#38BDF8', '/images/artwork/obsidian-echo.svg', 3),
  ('indie-alt', 'Indie & Alt', 'Live-room guitars, breakbeats & raw energy', '#14532D', '#4ADE80', '/images/artwork/emerald-session.svg', 4),
  ('deep-house', 'Deep House', 'Hypnotic 4/4 grooves built for afterhours', '#134E4A', '#2DD4BF', '/images/artwork/arctic-pulse.svg', 5),
  ('ambient', 'Ambient', 'Expansive soundscapes & contemplative calm', '#7C2D12', '#F59E0B', '/images/artwork/solar-drift.svg', 6),
  ('nu-jazz', 'Nu-Jazz', 'Brass harmonies, Rhodes chords & rhythmic swing', '#312E81', '#A855F7', '/images/artwork/indigo-rain.svg', 7)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  tagline = EXCLUDED.tagline,
  color_from = EXCLUDED.color_from,
  color_to = EXCLUDED.color_to,
  cover_url = EXCLUDED.cover_url,
  sort_order = EXCLUDED.sort_order;

-- -----------------------------------------------------------------------------
-- 2. Artists (6)
-- -----------------------------------------------------------------------------
INSERT INTO public.artists (id, name, bio, image_url, verified, monthly_listeners, accent_color)
VALUES
  (
    'artist-kaelen',
    'Kaelen Vance',
    'Berlin-born electronic producer blending crisp analog percussion with shimmering sub-bass and nocturnal synth textures.',
    '/images/artwork/artist-kaelen.svg',
    true,
    2840000,
    '#FF5A1F'
  ),
  (
    'artist-lyra',
    'Lyra Nocturne',
    'Dream-pop vocalist and multi-instrumentalist crafting velvet synthwave anthems for late-night drives.',
    '/images/artwork/artist-lyra.svg',
    true,
    4120000,
    '#F72585'
  ),
  (
    'artist-milo',
    'Milo Solis',
    'Coastal producer and guitarist known for warm tape-saturated beats, airy falsettos, and sun-drenched grooves.',
    '/images/artwork/artist-milo.svg',
    true,
    1950000,
    '#38BDF8'
  ),
  (
    'artist-sora',
    'Sora Takahashi',
    'Tokyo-based composer weaving ambient piano, modular arpeggios, and understated acoustic rhythms.',
    '/images/artwork/artist-sora.svg',
    true,
    1430000,
    '#F4A261'
  ),
  (
    'artist-zuri',
    'Zuri Okafor',
    'Alternative R&B and neo-soul visionary pairing elastic basslines with intimate, hypnotic harmonies.',
    '/images/artwork/artist-zuri.svg',
    true,
    3670000,
    '#5E60CE'
  ),
  (
    'artist-noah',
    'Noah Calder',
    'London-based indie electronic artist recording raw live-room sessions driven by crisp breakbeats and guitars.',
    '/images/artwork/artist-noah.svg',
    false,
    890000,
    '#FF5A1F'
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  bio = EXCLUDED.bio,
  image_url = EXCLUDED.image_url,
  verified = EXCLUDED.verified,
  monthly_listeners = EXCLUDED.monthly_listeners,
  accent_color = EXCLUDED.accent_color;

-- -----------------------------------------------------------------------------
-- 3. Artist Genres (12)
-- -----------------------------------------------------------------------------
INSERT INTO public.artist_genres (artist_id, genre_id, position)
VALUES
  ('artist-kaelen', 'electronic', 0),
  ('artist-kaelen', 'deep-house', 1),
  ('artist-lyra', 'synthwave', 0),
  ('artist-lyra', 'indie-alt', 1),
  ('artist-milo', 'lofi-chill', 0),
  ('artist-milo', 'alt-rnb', 1),
  ('artist-sora', 'ambient', 0),
  ('artist-sora', 'nu-jazz', 1),
  ('artist-zuri', 'alt-rnb', 0),
  ('artist-zuri', 'nu-jazz', 1),
  ('artist-noah', 'indie-alt', 0),
  ('artist-noah', 'electronic', 1)
ON CONFLICT (artist_id, genre_id) DO UPDATE SET
  position = EXCLUDED.position;

-- -----------------------------------------------------------------------------
-- 4. Albums (8)
-- -----------------------------------------------------------------------------
INSERT INTO public.albums (id, title, artist_id, genre_id, cover_url, release_year, album_type, accent_color)
VALUES
  ('album-midnight-frequency', 'Midnight Frequency', 'artist-kaelen', 'electronic', '/images/artwork/midnight-frequency.svg', 2026, 'Album', '#FF5A1F'),
  ('album-neon-horizon', 'Neon Horizon', 'artist-lyra', 'synthwave', '/images/artwork/neon-horizon.svg', 2026, 'Album', '#FF6B6B'),
  ('album-velvet-static', 'Velvet Static', 'artist-zuri', 'alt-rnb', '/images/artwork/velvet-static.svg', 2025, 'Album', '#F72585'),
  ('album-obsidian-echo', 'Obsidian Echo', 'artist-milo', 'lofi-chill', '/images/artwork/obsidian-echo.svg', 2026, 'EP', '#64DFDF'),
  ('album-solar-drift', 'Solar Drift', 'artist-sora', 'ambient', '/images/artwork/solar-drift.svg', 2025, 'Album', '#FF9F1C'),
  ('album-emerald-session', 'Emerald Sessions', 'artist-noah', 'indie-alt', '/images/artwork/emerald-session.svg', 2026, 'EP', '#FF5A1F'),
  ('album-arctic-pulse', 'Arctic Pulse', 'artist-kaelen', 'deep-house', '/images/artwork/arctic-pulse.svg', 2025, 'EP', '#72EFDD'),
  ('album-indigo-rain', 'Indigo Rain', 'artist-zuri', 'nu-jazz', '/images/artwork/indigo-rain.svg', 2026, 'Single', '#C77DFF')
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  artist_id = EXCLUDED.artist_id,
  genre_id = EXCLUDED.genre_id,
  cover_url = EXCLUDED.cover_url,
  release_year = EXCLUDED.release_year,
  album_type = EXCLUDED.album_type,
  accent_color = EXCLUDED.accent_color;

-- -----------------------------------------------------------------------------
-- 5. Tracks (24) — track_number follows Album.trackIds order; genre_id per track
-- -----------------------------------------------------------------------------
INSERT INTO public.tracks (
  id,
  title,
  artist_id,
  album_id,
  genre_id,
  track_number,
  cover_url,
  duration_seconds,
  plays,
  explicit,
  release_year,
  vibe_tag
)
VALUES
  ('track-1', 'Electric Meridian', 'artist-kaelen', 'album-midnight-frequency', 'electronic', 1, '/images/artwork/midnight-frequency.svg', 214, 14820400, false, 2026, 'Peak Focus'),
  ('track-2', 'Signal in the Glass', 'artist-kaelen', 'album-midnight-frequency', 'electronic', 2, '/images/artwork/midnight-frequency.svg', 198, 9410200, false, 2026, 'Atmospheric'),
  ('track-3', 'Low Tide Telemetry', 'artist-kaelen', 'album-midnight-frequency', 'deep-house', 3, '/images/artwork/midnight-frequency.svg', 246, 6320110, false, 2026, 'Late Night'),
  ('track-4', 'Starlight Overpass', 'artist-lyra', 'album-neon-horizon', 'synthwave', 1, '/images/artwork/neon-horizon.svg', 229, 22510800, false, 2026, 'Night Drive'),
  ('track-5', 'Chrome Mirage', 'artist-lyra', 'album-neon-horizon', 'synthwave', 2, '/images/artwork/neon-horizon.svg', 187, 11740300, true, 2026, 'High Energy'),
  ('track-6', 'Afterglow Avenue', 'artist-lyra', 'album-neon-horizon', 'indie-alt', 3, '/images/artwork/neon-horizon.svg', 254, 8930000, false, 2026, 'Dreamy'),
  ('track-7', 'Velvet Static', 'artist-zuri', 'album-velvet-static', 'alt-rnb', 1, '/images/artwork/velvet-static.svg', 203, 18400950, true, 2025, 'Smooth'),
  ('track-8', 'Paper Crown', 'artist-zuri', 'album-velvet-static', 'alt-rnb', 2, '/images/artwork/velvet-static.svg', 235, 12100400, false, 2025, 'Soulful'),
  ('track-9', 'Halogen Heartbeat', 'artist-zuri', 'album-velvet-static', 'alt-rnb', 3, '/images/artwork/velvet-static.svg', 191, 7640820, false, 2025, 'Groovy'),
  ('track-10', 'Rain on Concrete', 'artist-milo', 'album-obsidian-echo', 'lofi-chill', 1, '/images/artwork/obsidian-echo.svg', 164, 15920000, false, 2026, 'Deep Work'),
  ('track-11', 'Warm Cassette', 'artist-milo', 'album-obsidian-echo', 'lofi-chill', 2, '/images/artwork/obsidian-echo.svg', 176, 9870450, false, 2026, 'Chill'),
  ('track-12', 'Harbor Mist', 'artist-milo', 'album-obsidian-echo', 'lofi-chill', 3, '/images/artwork/obsidian-echo.svg', 189, 6115200, false, 2026, 'Study'),
  ('track-13', 'Glass Cathedral', 'artist-sora', 'album-solar-drift', 'ambient', 1, '/images/artwork/solar-drift.svg', 278, 7420100, false, 2025, 'Meditative'),
  ('track-14', 'Amber Horizon', 'artist-sora', 'album-solar-drift', 'ambient', 2, '/images/artwork/solar-drift.svg', 242, 5880300, false, 2025, 'Minimal'),
  ('track-15', 'Kyoto Dawn', 'artist-sora', 'album-solar-drift', 'nu-jazz', 3, '/images/artwork/solar-drift.svg', 215, 8190600, false, 2025, 'Morning'),
  ('track-16', 'Green Room Acoustics', 'artist-noah', 'album-emerald-session', 'indie-alt', 1, '/images/artwork/emerald-session.svg', 206, 13450700, false, 2026, 'Live Feel'),
  ('track-17', 'Static Bloom', 'artist-noah', 'album-emerald-session', 'indie-alt', 2, '/images/artwork/emerald-session.svg', 194, 6980210, false, 2026, 'Upbeat'),
  ('track-18', 'Camden Line', 'artist-noah', 'album-emerald-session', 'electronic', 3, '/images/artwork/emerald-session.svg', 221, 4540900, false, 2026, 'Indie Club'),
  ('track-19', 'Subzero Groove', 'artist-kaelen', 'album-arctic-pulse', 'deep-house', 1, '/images/artwork/arctic-pulse.svg', 263, 10620000, false, 2025, 'Club'),
  ('track-20', 'Northbound Rhythm', 'artist-kaelen', 'album-arctic-pulse', 'deep-house', 2, '/images/artwork/arctic-pulse.svg', 238, 7210500, false, 2025, 'Hypnotic'),
  ('track-21', 'Polaris Dub', 'artist-kaelen', 'album-arctic-pulse', 'electronic', 3, '/images/artwork/arctic-pulse.svg', 271, 5190440, false, 2025, 'Minimal'),
  ('track-22', 'Indigo Rain', 'artist-zuri', 'album-indigo-rain', 'nu-jazz', 1, '/images/artwork/indigo-rain.svg', 218, 16250000, false, 2026, 'Velvet'),
  ('track-23', 'Midnight Brass', 'artist-zuri', 'album-indigo-rain', 'nu-jazz', 2, '/images/artwork/indigo-rain.svg', 204, 8470100, false, 2026, 'Warm'),
  ('track-24', 'Violet Interlude', 'artist-zuri', 'album-indigo-rain', 'alt-rnb', 3, '/images/artwork/indigo-rain.svg', 156, 5430800, false, 2026, 'Chill')
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  artist_id = EXCLUDED.artist_id,
  album_id = EXCLUDED.album_id,
  genre_id = EXCLUDED.genre_id,
  track_number = EXCLUDED.track_number,
  cover_url = EXCLUDED.cover_url,
  duration_seconds = EXCLUDED.duration_seconds,
  plays = EXCLUDED.plays,
  explicit = EXCLUDED.explicit,
  release_year = EXCLUDED.release_year,
  vibe_tag = EXCLUDED.vibe_tag;

-- -----------------------------------------------------------------------------
-- 6. Playlists (8) — Public SONIC system / editorial playlists
-- -----------------------------------------------------------------------------
INSERT INTO public.playlists (
  id,
  user_id,
  title,
  description,
  cover_url,
  owner_name,
  is_user_created,
  is_featured,
  is_public,
  category,
  accent_color
)
VALUES
  (
    'playlist-sonic-pulse',
    NULL,
    'Sonic Pulse',
    'High-definition electronic and indie anthems curated for forward momentum.',
    '/images/artwork/featured-sonic-originals.svg',
    'SONIC',
    false,
    true,
    true,
    'made-for-you',
    '#FF5A1F'
  ),
  (
    'playlist-midnight-focus',
    NULL,
    'Midnight Focus',
    'Deep instrumental grooves, ambient piano, and tape-warm beats for uninterrupted flow.',
    '/images/artwork/glass-cathedral.svg',
    'SONIC',
    false,
    false,
    true,
    'made-for-you',
    '#64DFDF'
  ),
  (
    'playlist-afterhours-drift',
    NULL,
    'Afterhours Drift',
    'Synthwave horizons and late-night R&B cuts when the city lights blur.',
    '/images/artwork/crimson-boulevard.svg',
    'SONIC',
    false,
    false,
    true,
    'made-for-you',
    '#FF4D6D'
  ),
  (
    'playlist-golden-groove',
    NULL,
    'Golden Hour Acoustics',
    'Nu-jazz brass, warm analog guitars, and sunset textures.',
    '/images/artwork/golden-hour.svg',
    'SONIC',
    false,
    false,
    true,
    'made-for-you',
    '#F4A261'
  ),
  (
    'playlist-subterranean',
    NULL,
    'Subterranean Club',
    'Deep house rollers and sub-bass workouts straight from Berlin and London.',
    '/images/artwork/subterranean.svg',
    'SONIC',
    false,
    false,
    true,
    'editorial',
    '#38B000'
  ),
  (
    'playlist-late-night-code',
    NULL,
    'Late Night Coding',
    'Zero-distraction beats and synth textures for shipping clean builds.',
    '/images/artwork/analog-dreams.svg',
    'SONIC',
    false,
    false,
    true,
    'editorial',
    '#E07A5F'
  ),
  (
    'playlist-weekend-drive',
    NULL,
    'Weekend Coastal Drive',
    'Windows down, crisp melodies, and upbeat synth-pop energy.',
    '/images/artwork/neon-horizon.svg',
    'SONIC',
    false,
    false,
    true,
    'editorial',
    '#FF6B6B'
  ),
  (
    'playlist-emerald-vault',
    NULL,
    'Green Room Vault',
    'Favorite live-recorded indie & acoustic sessions saved over the year.',
    '/images/artwork/emerald-session.svg',
    'SONIC',
    false,
    false,
    true,
    'editorial',
    '#FF5A1F'
  )
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  cover_url = EXCLUDED.cover_url,
  owner_name = EXCLUDED.owner_name,
  is_user_created = EXCLUDED.is_user_created,
  is_featured = EXCLUDED.is_featured,
  is_public = EXCLUDED.is_public,
  category = EXCLUDED.category,
  accent_color = EXCLUDED.accent_color;

-- -----------------------------------------------------------------------------
-- 7. Playlist Tracks (44)
-- -----------------------------------------------------------------------------
INSERT INTO public.playlist_tracks (playlist_id, track_id, position)
VALUES
  -- playlist-sonic-pulse (6)
  ('playlist-sonic-pulse', 'track-1', 0),
  ('playlist-sonic-pulse', 'track-4', 1),
  ('playlist-sonic-pulse', 'track-16', 2),
  ('playlist-sonic-pulse', 'track-19', 3),
  ('playlist-sonic-pulse', 'track-7', 4),
  ('playlist-sonic-pulse', 'track-22', 5),
  -- playlist-midnight-focus (6)
  ('playlist-midnight-focus', 'track-10', 0),
  ('playlist-midnight-focus', 'track-13', 1),
  ('playlist-midnight-focus', 'track-2', 2),
  ('playlist-midnight-focus', 'track-11', 3),
  ('playlist-midnight-focus', 'track-14', 4),
  ('playlist-midnight-focus', 'track-12', 5),
  -- playlist-afterhours-drift (6)
  ('playlist-afterhours-drift', 'track-4', 0),
  ('playlist-afterhours-drift', 'track-7', 1),
  ('playlist-afterhours-drift', 'track-5', 2),
  ('playlist-afterhours-drift', 'track-22', 3),
  ('playlist-afterhours-drift', 'track-8', 4),
  ('playlist-afterhours-drift', 'track-3', 5),
  -- playlist-golden-groove (6)
  ('playlist-golden-groove', 'track-15', 0),
  ('playlist-golden-groove', 'track-23', 1),
  ('playlist-golden-groove', 'track-16', 2),
  ('playlist-golden-groove', 'track-9', 3),
  ('playlist-golden-groove', 'track-24', 4),
  ('playlist-golden-groove', 'track-6', 5),
  -- playlist-subterranean (6)
  ('playlist-subterranean', 'track-19', 0),
  ('playlist-subterranean', 'track-20', 1),
  ('playlist-subterranean', 'track-1', 2),
  ('playlist-subterranean', 'track-21', 3),
  ('playlist-subterranean', 'track-18', 4),
  ('playlist-subterranean', 'track-3', 5),
  -- playlist-late-night-code (5)
  ('playlist-late-night-code', 'track-10', 0),
  ('playlist-late-night-code', 'track-1', 1),
  ('playlist-late-night-code', 'track-13', 2),
  ('playlist-late-night-code', 'track-11', 3),
  ('playlist-late-night-code', 'track-19', 4),
  -- playlist-weekend-drive (5)
  ('playlist-weekend-drive', 'track-4', 0),
  ('playlist-weekend-drive', 'track-16', 1),
  ('playlist-weekend-drive', 'track-17', 2),
  ('playlist-weekend-drive', 'track-6', 3),
  ('playlist-weekend-drive', 'track-22', 4),
  -- playlist-emerald-vault (4)
  ('playlist-emerald-vault', 'track-16', 0),
  ('playlist-emerald-vault', 'track-17', 1),
  ('playlist-emerald-vault', 'track-7', 2),
  ('playlist-emerald-vault', 'track-15', 3)
ON CONFLICT (playlist_id, track_id) DO UPDATE SET
  position = EXCLUDED.position;
