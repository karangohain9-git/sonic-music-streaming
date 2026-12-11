-- =============================================================================
-- SONIC Premium MVP — Phase 1: Database Foundation
-- Adds subscription plans, user subscriptions, payment transactions,
-- Razorpay webhook idempotency tracking, student verification (plus private
-- document storage), and server-synced profile tier integration.
-- Safe & non-destructive for existing SONIC data.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Profile Tier Integration (Non-Destructive Guard + Allowed Values Check)
-- -----------------------------------------------------------------------------
UPDATE public.profiles
SET tier_label = 'SONIC Free'
WHERE tier_label NOT IN (
  'SONIC Free',
  'SONIC Student',
  'SONIC Standard',
  'SONIC Platinum'
);

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_tier_label_allowed;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_tier_label_allowed
  CHECK (
    tier_label IN (
      'SONIC Free',
      'SONIC Student',
      'SONIC Standard',
      'SONIC Platinum'
    )
  );

-- -----------------------------------------------------------------------------
-- 2. Subscription Plans (Public Read-Only Reference Table)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id                            text PRIMARY KEY CHECK (id IN ('student', 'standard', 'platinum')),
  name                          text NOT NULL CHECK (char_length(trim(name)) > 0),
  tier_label                    text NOT NULL UNIQUE CHECK (
                                  tier_label IN (
                                    'SONIC Student',
                                    'SONIC Standard',
                                    'SONIC Platinum'
                                  )
                                ),
  price_inr                     integer NOT NULL CHECK (price_inr > 0),
  price_paise                   integer NOT NULL CHECK (price_paise = price_inr * 100),
  currency                      text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  billing_interval              text NOT NULL DEFAULT 'monthly' CHECK (billing_interval = 'monthly'),
  billing_cycle_count           integer NOT NULL DEFAULT 1 CHECK (billing_cycle_count = 1),
  max_simultaneous_accounts     integer NOT NULL DEFAULT 1 CHECK (max_simultaneous_accounts = 1),
  requires_student_verification boolean NOT NULL DEFAULT false,
  full_track_playback           boolean NOT NULL DEFAULT true,
  auto_next_queue               boolean NOT NULL DEFAULT true,
  is_ad_free                    boolean NOT NULL DEFAULT true,
  unlimited_playlists           boolean NOT NULL DEFAULT true,
  high_quality_audio            boolean NOT NULL DEFAULT true,
  exclusive_offers              boolean NOT NULL DEFAULT true,
  razorpay_plan_id              text NULL CHECK (
                                  razorpay_plan_id IS NULL
                                  OR char_length(trim(razorpay_plan_id)) > 0
                                ),
  features                      jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order                    integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_active                     boolean NOT NULL DEFAULT true,
  created_at                    timestamptz NOT NULL DEFAULT now(),
  updated_at                    timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.subscription_plans (
  id,
  name,
  tier_label,
  price_inr,
  price_paise,
  currency,
  billing_interval,
  billing_cycle_count,
  max_simultaneous_accounts,
  requires_student_verification,
  full_track_playback,
  auto_next_queue,
  is_ad_free,
  unlimited_playlists,
  high_quality_audio,
  exclusive_offers,
  razorpay_plan_id,
  features,
  sort_order,
  is_active
)
VALUES
  (
    'student',
    'SONIC Student',
    'SONIC Student',
    69,
    6900,
    'INR',
    'monthly',
    1,
    1,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    NULL,
    '["Full-track playback (no 30s limit)", "Auto Next + Queue", "Ad-free listening", "Unlimited playlists", "High-quality audio", "Exclusive student offers", "1 account · Requires college email & ID verification"]'::jsonb,
    1,
    true
  ),
  (
    'standard',
    'SONIC Standard',
    'SONIC Standard',
    139,
    13900,
    'INR',
    'monthly',
    1,
    1,
    false,
    true,
    true,
    true,
    true,
    true,
    true,
    NULL,
    '["Full-track playback (no 30s limit)", "Auto Next + Queue", "Ad-free listening", "Unlimited playlists", "High-quality audio", "Exclusive member offers", "1 account"]'::jsonb,
    2,
    true
  ),
  (
    'platinum',
    'SONIC Platinum',
    'SONIC Platinum',
    299,
    29900,
    'INR',
    'monthly',
    1,
    1,
    false,
    true,
    true,
    true,
    true,
    true,
    true,
    NULL,
    '["Full-track playback (no 30s limit)", "Auto Next + Queue", "Ad-free listening", "Unlimited playlists", "High-quality audio", "Exclusive priority offers", "1 account"]'::jsonb,
    3,
    true
  )
ON CONFLICT (id) DO UPDATE SET
  name                          = EXCLUDED.name,
  tier_label                    = EXCLUDED.tier_label,
  price_inr                     = EXCLUDED.price_inr,
  price_paise                   = EXCLUDED.price_paise,
  currency                      = EXCLUDED.currency,
  billing_interval              = EXCLUDED.billing_interval,
  billing_cycle_count           = EXCLUDED.billing_cycle_count,
  max_simultaneous_accounts     = EXCLUDED.max_simultaneous_accounts,
  requires_student_verification = EXCLUDED.requires_student_verification,
  full_track_playback           = EXCLUDED.full_track_playback,
  auto_next_queue               = EXCLUDED.auto_next_queue,
  is_ad_free                    = EXCLUDED.is_ad_free,
  unlimited_playlists           = EXCLUDED.unlimited_playlists,
  high_quality_audio            = EXCLUDED.high_quality_audio,
  exclusive_offers              = EXCLUDED.exclusive_offers,
  razorpay_plan_id              = COALESCE(public.subscription_plans.razorpay_plan_id, EXCLUDED.razorpay_plan_id),
  features                      = EXCLUDED.features,
  sort_order                    = EXCLUDED.sort_order,
  is_active                     = EXCLUDED.is_active;

-- -----------------------------------------------------------------------------
-- 3. Student Verifications (Client Submit & Owner Read Only; Server Approval)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_verifications (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  college_email            text NOT NULL CHECK (
                             char_length(trim(college_email)) BETWEEN 5 AND 254
                             AND position('@' IN trim(college_email)) > 1
                           ),
  college_email_verified   boolean NOT NULL DEFAULT false,
  college_name             text NOT NULL CHECK (char_length(trim(college_name)) BETWEEN 2 AND 120),
  college_id_number        text NOT NULL CHECK (char_length(trim(college_id_number)) BETWEEN 2 AND 64),
  document_path            text NULL CHECK (
                             document_path IS NULL
                             OR char_length(trim(document_path)) > 0
                           ),
  status                   text NOT NULL DEFAULT 'pending' CHECK (
                             status IN ('pending', 'verified', 'rejected')
                           ),
  rejection_reason         text NULL,
  reviewed_at              timestamptz NULL,
  verified_at              timestamptz NULL,
  expires_at               timestamptz NULL,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT student_verifications_status_consistency CHECK (
    (status = 'verified' AND college_email_verified = true AND verified_at IS NOT NULL)
    OR
    (status <> 'verified' AND verified_at IS NULL)
  )
);

-- At most one open (pending or verified) student verification per user;
-- rejected attempts allow a fresh submission without overwriting audit history.
CREATE UNIQUE INDEX IF NOT EXISTS idx_student_verifications_one_open_per_user
  ON public.student_verifications (user_id)
  WHERE status IN ('pending', 'verified');

CREATE INDEX IF NOT EXISTS idx_student_verifications_user_recent
  ON public.student_verifications (user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 4. User Subscriptions (Server-Managed; Authenticated Owner SELECT Only)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id                  text NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  status                   text NOT NULL DEFAULT 'created' CHECK (
                             status IN (
                               'created',
                               'authenticated',
                               'active',
                               'pending',
                               'halted',
                               'paused',
                               'cancelled',
                               'completed',
                               'expired'
                             )
                           ),
  razorpay_subscription_id text NULL UNIQUE CHECK (
                             razorpay_subscription_id IS NULL
                             OR char_length(trim(razorpay_subscription_id)) > 0
                           ),
  razorpay_customer_id     text NULL CHECK (
                             razorpay_customer_id IS NULL
                             OR char_length(trim(razorpay_customer_id)) > 0
                           ),
  latest_payment_id        text NULL CHECK (
                             latest_payment_id IS NULL
                             OR char_length(trim(latest_payment_id)) > 0
                           ),
  current_period_start     timestamptz NULL,
  current_period_end       timestamptz NULL,
  cancel_at_period_end     boolean NOT NULL DEFAULT false,
  cancelled_at             timestamptz NULL,
  ended_at                 timestamptz NULL,
  metadata                 jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now()
);

-- Enforce single unfinished subscription per account (MVP 1-account limit)
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_subscriptions_one_active_per_user
  ON public.user_subscriptions (user_id)
  WHERE status IN ('created', 'authenticated', 'active', 'pending', 'halted', 'paused');

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_recent
  ON public.user_subscriptions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_status
  ON public.user_subscriptions (status);

-- -----------------------------------------------------------------------------
-- 5. Payment Transactions (Server-Managed; Authenticated Owner SELECT Only)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subscription_id          uuid NULL REFERENCES public.user_subscriptions(id) ON DELETE SET NULL,
  plan_id                  text NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  amount_paise             integer NOT NULL CHECK (amount_paise > 0),
  currency                 text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  status                   text NOT NULL CHECK (
                             status IN (
                               'created',
                               'authorized',
                               'captured',
                               'failed',
                               'refunded'
                             )
                           ),
  razorpay_payment_id      text NULL UNIQUE CHECK (
                             razorpay_payment_id IS NULL
                             OR char_length(trim(razorpay_payment_id)) > 0
                           ),
  razorpay_subscription_id text NULL,
  razorpay_order_id        text NULL,
  payment_method           text NULL,
  failure_reason           text NULL,
  paid_at                  timestamptz NULL,
  metadata                 jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_recent
  ON public.payment_transactions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_subscription_id
  ON public.payment_transactions (subscription_id);

-- -----------------------------------------------------------------------------
-- 6. Razorpay Webhook Event Idempotency Log (Service Role Only)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.razorpay_webhook_events (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key                text NOT NULL UNIQUE CHECK (char_length(trim(event_key)) > 0),
  event_type               text NOT NULL CHECK (char_length(trim(event_type)) > 0),
  razorpay_subscription_id text NULL,
  razorpay_payment_id      text NULL,
  processing_status        text NOT NULL DEFAULT 'processing' CHECK (
                             processing_status IN (
                               'processing',
                               'processed',
                               'ignored',
                               'failed'
                             )
                           ),
  payload                  jsonb NOT NULL,
  error_message            text NULL,
  received_at              timestamptz NOT NULL DEFAULT now(),
  processed_at             timestamptz NULL
);

CREATE INDEX IF NOT EXISTS idx_razorpay_webhook_events_type_recent
  ON public.razorpay_webhook_events (event_type, received_at DESC);

-- -----------------------------------------------------------------------------
-- 7. Updated-At Triggers & Server-Side Profile Tier Synchronization
-- -----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_subscription_plans_updated_at ON public.subscription_plans;
CREATE TRIGGER trg_subscription_plans_updated_at
  BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_verifications_updated_at ON public.student_verifications;
CREATE TRIGGER trg_student_verifications_updated_at
  BEFORE UPDATE ON public.student_verifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_subscriptions_updated_at ON public.user_subscriptions;
CREATE TRIGGER trg_user_subscriptions_updated_at
  BEFORE UPDATE ON public.user_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_payment_transactions_updated_at ON public.payment_transactions;
CREATE TRIGGER trg_payment_transactions_updated_at
  BEFORE UPDATE ON public.payment_transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.recompute_profile_tier_label(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  v_next_tier text;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT sp.tier_label
  INTO v_next_tier
  FROM public.user_subscriptions us
  JOIN public.subscription_plans sp ON sp.id = us.plan_id
  WHERE us.user_id = p_user_id
    AND (
      (
        us.status = 'active'
        AND us.current_period_end IS NOT NULL
        AND us.current_period_end > now()
      )
      OR (
        us.status = 'cancelled'
        AND us.cancel_at_period_end = true
        AND us.current_period_end IS NOT NULL
        AND us.current_period_end > now()
      )
    )
  ORDER BY
    CASE WHEN us.status = 'active' THEN 0 ELSE 1 END ASC,
    us.updated_at DESC,
    us.created_at DESC,
    us.id DESC
  LIMIT 1;

  v_next_tier := COALESCE(v_next_tier, 'SONIC Free');

  UPDATE public.profiles
  SET tier_label = v_next_tier
  WHERE id = p_user_id
    AND tier_label IS DISTINCT FROM v_next_tier;
END;
$$;

REVOKE ALL ON FUNCTION public.recompute_profile_tier_label(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recompute_profile_tier_label(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.sync_profile_tier_label()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recompute_profile_tier_label(OLD.user_id);
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.user_id IS DISTINCT FROM NEW.user_id THEN
    PERFORM public.recompute_profile_tier_label(OLD.user_id);
  END IF;

  PERFORM public.recompute_profile_tier_label(NEW.user_id);
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_profile_tier_label() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_profile_tier_label() TO service_role;

DROP TRIGGER IF EXISTS trg_user_subscriptions_sync_tier ON public.user_subscriptions;
CREATE TRIGGER trg_user_subscriptions_sync_tier
  AFTER INSERT OR UPDATE OR DELETE ON public.user_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_tier_label();

-- -----------------------------------------------------------------------------
-- 8. Explicit Table Privileges & Row Level Security (RLS)
-- -----------------------------------------------------------------------------
-- subscription_plans: public read-only
REVOKE ALL ON TABLE public.subscription_plans FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.subscription_plans TO anon, authenticated;
GRANT ALL ON TABLE public.subscription_plans TO service_role;

-- student_verifications: authenticated owner SELECT & pending INSERT only
REVOKE ALL ON TABLE public.student_verifications FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.student_verifications TO authenticated;
GRANT ALL ON TABLE public.student_verifications TO service_role;

-- user_subscriptions & payment_transactions: authenticated owner SELECT only
REVOKE ALL ON TABLE
  public.user_subscriptions,
  public.payment_transactions
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.user_subscriptions,
  public.payment_transactions
TO authenticated;

GRANT ALL ON TABLE
  public.user_subscriptions,
  public.payment_transactions
TO service_role;

-- razorpay_webhook_events: service_role only (zero client access)
REVOKE ALL ON TABLE public.razorpay_webhook_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.razorpay_webhook_events TO service_role;

-- Preserve existing profiles column-level security explicitly
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (display_name, handle, avatar_initials) ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.razorpay_webhook_events ENABLE ROW LEVEL SECURITY;

-- Plans: publicly readable
DROP POLICY IF EXISTS "Public read: subscription_plans" ON public.subscription_plans;
CREATE POLICY "Public read: subscription_plans"
  ON public.subscription_plans FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- Student verifications: owner read + pending-only submission (cannot self-approve)
DROP POLICY IF EXISTS "Users can read own student_verifications" ON public.student_verifications;
CREATE POLICY "Users can read own student_verifications"
  ON public.student_verifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can submit pending student_verifications" ON public.student_verifications;
CREATE POLICY "Users can submit pending student_verifications"
  ON public.student_verifications FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
    AND college_email_verified = false
    AND rejection_reason IS NULL
    AND reviewed_at IS NULL
    AND verified_at IS NULL
    AND expires_at IS NULL
  );

-- User subscriptions: owner read only
DROP POLICY IF EXISTS "Users can read own subscriptions" ON public.user_subscriptions;
CREATE POLICY "Users can read own subscriptions"
  ON public.user_subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Payment transactions: owner read only
DROP POLICY IF EXISTS "Users can read own payment_transactions" ON public.payment_transactions;
CREATE POLICY "Users can read own payment_transactions"
  ON public.payment_transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 9. Private Storage Bucket for Student Verification Documents (`student-ids`)
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'student-ids',
  'student-ids',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public             = false,
  file_size_limit    = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Authenticated users upload own student ID" ON storage.objects;
CREATE POLICY "Authenticated users upload own student ID"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'student-ids'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated users read own student ID" ON storage.objects;
CREATE POLICY "Authenticated users read own student ID"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'student-ids'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
