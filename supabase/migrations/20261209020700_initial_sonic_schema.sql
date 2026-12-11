-- =============================================================================
-- SONIC — Initial Normalized PostgreSQL Schema & RLS Policies
-- Phase 3 Migration 1: Schema, Constraints, Indexes, Triggers & Security
-- Note: Seed data for the initial catalog & editorial playlists is handled in
--       a subsequent dedicated seed migration.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Extensions & Shared Utility Functions
-- -----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. Public Music Catalogue Tables
-- -----------------------------------------------------------------------------
CREATE TABLE public.genres (
  id          text PRIMARY KEY CHECK (char_length(trim(id)) > 0),
  name        text NOT NULL UNIQUE CHECK (char_length(trim(name)) > 0),
  tagline     text NOT NULL CHECK (char_length(trim(tagline)) > 0),
  color_from  text NOT NULL DEFAULT '#17181B',
  color_to    text NOT NULL DEFAULT '#FF5A1F',
  cover_url   text NOT NULL CHECK (char_length(trim(cover_url)) > 0),
  sort_order  integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.artists (
  id                 text PRIMARY KEY CHECK (char_length(trim(id)) > 0),
  name               text NOT NULL CHECK (char_length(trim(name)) > 0),
  bio                text NOT NULL DEFAULT '',
  image_url          text NOT NULL CHECK (char_length(trim(image_url)) > 0),
  verified           boolean NOT NULL DEFAULT false,
  monthly_listeners  bigint NOT NULL DEFAULT 0 CHECK (monthly_listeners >= 0),
  accent_color       text NOT NULL DEFAULT '#FF5A1F',
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.artist_genres (
  artist_id  text NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  genre_id   text NOT NULL REFERENCES public.genres(id) ON DELETE CASCADE,
  position   integer NOT NULL DEFAULT 0 CHECK (position >= 0),
  PRIMARY KEY (artist_id, genre_id)
);

CREATE TABLE public.albums (
  id            text PRIMARY KEY CHECK (char_length(trim(id)) > 0),
  title         text NOT NULL CHECK (char_length(trim(title)) > 0),
  artist_id     text NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  genre_id      text NULL REFERENCES public.genres(id) ON DELETE SET NULL,
  cover_url     text NOT NULL CHECK (char_length(trim(cover_url)) > 0),
  release_year  integer NOT NULL CHECK (release_year BETWEEN 1900 AND 2100),
  album_type    text NOT NULL CHECK (album_type IN ('Album', 'EP', 'Single')),
  accent_color  text NOT NULL DEFAULT '#FF5A1F',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tracks (
  id                text PRIMARY KEY CHECK (char_length(trim(id)) > 0),
  title             text NOT NULL CHECK (char_length(trim(title)) > 0),
  artist_id         text NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  album_id          text NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  genre_id          text NULL REFERENCES public.genres(id) ON DELETE SET NULL,
  track_number      integer NOT NULL DEFAULT 1 CHECK (track_number > 0),
  cover_url         text NOT NULL CHECK (char_length(trim(cover_url)) > 0),
  duration_seconds  integer NOT NULL CHECK (duration_seconds > 0),
  plays             bigint NOT NULL DEFAULT 0 CHECK (plays >= 0),
  explicit          boolean NOT NULL DEFAULT false,
  release_year      integer NOT NULL CHECK (release_year BETWEEN 1900 AND 2100),
  vibe_tag          text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tracks_album_track_number_unique UNIQUE (album_id, track_number)
);

-- -----------------------------------------------------------------------------
-- 3. User Profiles Linked to Supabase Auth
-- -----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id               uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name     text NOT NULL CHECK (char_length(trim(display_name)) > 0),
  handle           text NOT NULL UNIQUE CHECK (handle ~ '^@[a-z0-9_]{2,30}$'),
  email            text NOT NULL DEFAULT '',
  avatar_initials  text NOT NULL CHECK (char_length(trim(avatar_initials)) BETWEEN 1 AND 4),
  tier_label       text NOT NULL DEFAULT 'SONIC Free' CHECK (char_length(trim(tier_label)) > 0),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 4. Playlists & Personal Library Tables
-- -----------------------------------------------------------------------------
CREATE TABLE public.playlists (
  id               text PRIMARY KEY DEFAULT gen_random_uuid()::text CHECK (char_length(trim(id)) > 0),
  user_id          uuid NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title            text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 50),
  description      text NOT NULL DEFAULT '' CHECK (char_length(description) <= 160),
  cover_url        text NOT NULL DEFAULT '/images/artwork/emerald-session.svg' CHECK (char_length(trim(cover_url)) > 0),
  owner_name       text NOT NULL CHECK (char_length(trim(owner_name)) > 0),
  is_user_created  boolean NOT NULL DEFAULT true,
  is_featured      boolean NOT NULL DEFAULT false,
  is_public        boolean NOT NULL DEFAULT false,
  category         text NOT NULL DEFAULT 'user' CHECK (category IN ('made-for-you', 'editorial', 'user')),
  accent_color     text NOT NULL DEFAULT '#FF5A1F',
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT playlists_ownership_consistency CHECK (
    (is_user_created = false AND user_id IS NULL AND category IN ('made-for-you', 'editorial'))
    OR
    (is_user_created = true AND user_id IS NOT NULL AND category = 'user' AND is_featured = false)
  )
);

CREATE TABLE public.playlist_tracks (
  playlist_id  text NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  track_id     text NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  position     integer NOT NULL DEFAULT 0 CHECK (position >= 0),
  added_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (playlist_id, track_id),
  CONSTRAINT playlist_tracks_position_unique UNIQUE (playlist_id, position) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE public.liked_tracks (
  user_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  track_id  text NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  liked_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, track_id)
);

CREATE TABLE public.saved_albums (
  user_id   uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  album_id  text NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  saved_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, album_id)
);

CREATE TABLE public.followed_artists (
  user_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_id    text NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  followed_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, artist_id)
);

-- -----------------------------------------------------------------------------
-- 5. Updated-At & Supabase Auth Profile Provisioning Triggers
-- -----------------------------------------------------------------------------
CREATE TRIGGER trg_artists_updated_at
  BEFORE UPDATE ON public.artists
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_albums_updated_at
  BEFORE UPDATE ON public.albums
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_tracks_updated_at
  BEFORE UPDATE ON public.tracks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_playlists_updated_at
  BEFORE UPDATE ON public.playlists
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_display_name text;
  v_raw_handle   text;
  v_handle       text;
  v_initials     text;
BEGIN
  v_display_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(trim(split_part(COALESCE(NEW.email, ''), '@', 1)), ''),
    'SONIC Listener'
  );

  v_raw_handle := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'handle'), ''),
    NULLIF(trim(split_part(COALESCE(NEW.email, ''), '@', 1)), ''),
    v_display_name
  );
  v_raw_handle := regexp_replace(lower(v_raw_handle), '[^a-z0-9_]+', '', 'g');
  IF char_length(v_raw_handle) < 2 THEN
    v_raw_handle := 'sonic';
  END IF;
  v_handle := '@' || substr(v_raw_handle, 1, 22) || '_' || substr(replace(NEW.id::text, '-', ''), 1, 6);

  v_initials := upper(
    COALESCE(
      NULLIF(regexp_replace(v_display_name, '[^a-zA-Z]+', '', 'g'), ''),
      'SL'
    )
  );
  v_initials := substr(v_initials, 1, 2);

  INSERT INTO public.profiles (
    id,
    display_name,
    handle,
    email,
    avatar_initials
  )
  VALUES (
    NEW.id,
    v_display_name,
    v_handle,
    COALESCE(NEW.email, ''),
    v_initials
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_user_email_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.profiles
    SET email = COALESCE(NEW.email, '')
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_email_updated
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW
  WHEN (OLD.email IS DISTINCT FROM NEW.email)
  EXECUTE FUNCTION public.handle_user_email_update();

-- -----------------------------------------------------------------------------
-- 6. Indexes for Catalogue Lookups, Library Ordering & Trigram Search
-- -----------------------------------------------------------------------------
-- Foreign keys & relational ordering
CREATE INDEX idx_genres_sort_order ON public.genres (sort_order, name);
CREATE INDEX idx_artist_genres_genre_id ON public.artist_genres (genre_id);
CREATE INDEX idx_albums_artist_id ON public.albums (artist_id);
CREATE INDEX idx_albums_genre_id ON public.albums (genre_id);
CREATE INDEX idx_tracks_artist_id ON public.tracks (artist_id);
CREATE INDEX idx_tracks_album_track_number ON public.tracks (album_id, track_number);
CREATE INDEX idx_tracks_genre_id ON public.tracks (genre_id);
CREATE INDEX idx_tracks_plays_desc ON public.tracks (plays DESC);
CREATE INDEX idx_playlists_user_id ON public.playlists (user_id);
CREATE INDEX idx_playlists_public_category ON public.playlists (is_public, category);
CREATE INDEX idx_playlist_tracks_position ON public.playlist_tracks (playlist_id, position);
CREATE INDEX idx_playlist_tracks_track_id ON public.playlist_tracks (track_id);

-- Personal library chronological lookups
CREATE INDEX idx_liked_tracks_user_recent ON public.liked_tracks (user_id, liked_at DESC);
CREATE INDEX idx_saved_albums_user_recent ON public.saved_albums (user_id, saved_at DESC);
CREATE INDEX idx_followed_artists_user_recent ON public.followed_artists (user_id, followed_at DESC);

-- Catalogue substring search (pg_trgm) resolved dynamically from installed schema
DO $$
DECLARE
  v_trgm_schema text;
BEGIN
  SELECT n.nspname
  INTO v_trgm_schema
  FROM pg_extension e
  JOIN pg_namespace n ON n.oid = e.extnamespace
  WHERE e.extname = 'pg_trgm';

  IF v_trgm_schema IS NULL THEN
    RAISE EXCEPTION 'pg_trgm extension is not installed';
  END IF;

  EXECUTE format(
    'CREATE INDEX idx_tracks_title_trgm ON public.tracks USING gin (title %I.gin_trgm_ops)',
    v_trgm_schema
  );
  EXECUTE format(
    'CREATE INDEX idx_artists_name_trgm ON public.artists USING gin (name %I.gin_trgm_ops)',
    v_trgm_schema
  );
  EXECUTE format(
    'CREATE INDEX idx_albums_title_trgm ON public.albums USING gin (title %I.gin_trgm_ops)',
    v_trgm_schema
  );
  EXECUTE format(
    'CREATE INDEX idx_playlists_title_trgm ON public.playlists USING gin (title %I.gin_trgm_ops)',
    v_trgm_schema
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 7. Explicit Table Privileges & Row Level Security (RLS)
-- -----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
REVOKE CREATE ON SCHEMA public FROM PUBLIC, anon, authenticated;

-- Public catalogue: read-only for anon & authenticated
REVOKE ALL ON TABLE
  public.genres,
  public.artists,
  public.artist_genres,
  public.albums,
  public.tracks
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.genres,
  public.artists,
  public.artist_genres,
  public.albums,
  public.tracks
TO anon, authenticated;

-- User profiles: authenticated owner SELECT + column-restricted UPDATE
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (display_name, handle, avatar_initials) ON TABLE public.profiles TO authenticated;

-- Playlists & playlist tracks: public read, authenticated owner DML
REVOKE ALL ON TABLE public.playlists, public.playlist_tracks FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.playlists, public.playlist_tracks TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.playlists, public.playlist_tracks TO authenticated;

-- Personal library: authenticated owner SELECT / INSERT / DELETE only
REVOKE ALL ON TABLE
  public.liked_tracks,
  public.saved_albums,
  public.followed_artists
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, DELETE ON TABLE
  public.liked_tracks,
  public.saved_albums,
  public.followed_artists
TO authenticated;

-- Preserve full backend privileges for service_role
GRANT ALL ON TABLE
  public.genres,
  public.artists,
  public.artist_genres,
  public.albums,
  public.tracks,
  public.profiles,
  public.playlists,
  public.playlist_tracks,
  public.liked_tracks,
  public.saved_albums,
  public.followed_artists
TO service_role;

ALTER TABLE public.genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artist_genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playlist_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liked_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followed_artists ENABLE ROW LEVEL SECURITY;

-- Public Music Catalogue: readable by anonymous and authenticated users;
-- write operations are restricted to service_role / migrations.
CREATE POLICY "Public catalogue read: genres"
  ON public.genres FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public catalogue read: artists"
  ON public.artists FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public catalogue read: artist_genres"
  ON public.artist_genres FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public catalogue read: albums"
  ON public.albums FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public catalogue read: tracks"
  ON public.tracks FOR SELECT
  TO anon, authenticated
  USING (true);

-- User Profiles: authenticated owners only
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Playlists: public playlists readable without login; private & mutations owner-only;
-- users cannot create or convert playlists into editorial/system/featured playlists.
CREATE POLICY "Public and owner read: playlists"
  ON public.playlists FOR SELECT
  TO anon, authenticated
  USING (
    is_public = true
    OR (auth.uid() IS NOT NULL AND auth.uid() = user_id)
  );

CREATE POLICY "Users can create own playlists"
  ON public.playlists FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND is_user_created = true
    AND category = 'user'
    AND is_featured = false
  );

CREATE POLICY "Users can update own playlists"
  ON public.playlists FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND is_user_created = true
  )
  WITH CHECK (
    auth.uid() = user_id
    AND is_user_created = true
    AND category = 'user'
    AND is_featured = false
  );

CREATE POLICY "Users can delete own playlists"
  ON public.playlists FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND is_user_created = true
  );

-- Playlist Tracks: readable when parent playlist is visible; mutable only by playlist owner
CREATE POLICY "Public and owner read: playlist_tracks"
  ON public.playlist_tracks FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.playlists p
      WHERE p.id = playlist_id
        AND (
          p.is_public = true
          OR (auth.uid() IS NOT NULL AND p.user_id = auth.uid())
        )
    )
  );

CREATE POLICY "Users can add tracks to own playlists"
  ON public.playlist_tracks FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.playlists p
      WHERE p.id = playlist_id
        AND p.user_id = auth.uid()
        AND p.is_user_created = true
    )
  );

CREATE POLICY "Users can reorder tracks in own playlists"
  ON public.playlist_tracks FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.playlists p
      WHERE p.id = playlist_id
        AND p.user_id = auth.uid()
        AND p.is_user_created = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.playlists p
      WHERE p.id = playlist_id
        AND p.user_id = auth.uid()
        AND p.is_user_created = true
    )
  );

CREATE POLICY "Users can remove tracks from own playlists"
  ON public.playlist_tracks FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.playlists p
      WHERE p.id = playlist_id
        AND p.user_id = auth.uid()
        AND p.is_user_created = true
    )
  );

-- Personal Library: strictly authenticated owner access
CREATE POLICY "Users can read own liked_tracks"
  ON public.liked_tracks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own liked_tracks"
  ON public.liked_tracks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own liked_tracks"
  ON public.liked_tracks FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can read own saved_albums"
  ON public.saved_albums FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own saved_albums"
  ON public.saved_albums FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own saved_albums"
  ON public.saved_albums FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can read own followed_artists"
  ON public.followed_artists FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own followed_artists"
  ON public.followed_artists FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own followed_artists"
  ON public.followed_artists FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
