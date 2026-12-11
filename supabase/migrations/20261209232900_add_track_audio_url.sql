-- =============================================================================
-- SONIC — Add Nullable audio_url Column to public.tracks
-- Connects catalogue tracks to audio files stored in the `sonic-audio`
-- Supabase Storage bucket while keeping existing NULL rows valid.
-- =============================================================================

ALTER TABLE public.tracks
  ADD COLUMN IF NOT EXISTS audio_url text NULL;
