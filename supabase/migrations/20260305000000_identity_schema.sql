-- Morrow Phase 1 identity schema
-- profiles, player_progress, companion_profiles + signup trigger + RLS
-- CRITICAL: clients may SELECT player_progress but cannot UPDATE level/total_xp/coins

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text,
  avatar_id text,
  timezone text,
  onboarding_completed boolean NOT NULL DEFAULT false,
  academic_goals text[] NOT NULL DEFAULT '{}',
  wellbeing_goals text[] NOT NULL DEFAULT '{}',
  preferred_routine text,
  notification_preferences jsonb NOT NULL DEFAULT '{
    "reminders": true,
    "dailyDigest": false,
    "companionNudges": true
  }'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.player_progress (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  level integer NOT NULL DEFAULT 1 CHECK (level >= 1),
  total_xp integer NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  coins integer NOT NULL DEFAULT 0 CHECK (coins >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.companion_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  companion_id text NOT NULL DEFAULT 'owl',
  companion_level integer NOT NULL DEFAULT 1 CHECK (companion_level >= 1),
  evolution_stage text NOT NULL DEFAULT 'hatchling',
  equipped_outfit_id text,
  equipped_background_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT companion_profiles_evolution_stage_check
    CHECK (evolution_stage IN (
      'hatchling',
      'little explorer',
      'night guardian',
      'wise companion'
    ))
);

CREATE INDEX profiles_onboarding_completed_idx
  ON public.profiles (onboarding_completed);

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER player_progress_set_updated_at
  BEFORE UPDATE ON public.player_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER companion_profiles_set_updated_at
  BEFORE UPDATE ON public.companion_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Signup trigger: create profile + progress + companion for each new user
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id);

  INSERT INTO public.player_progress (user_id)
  VALUES (NEW.id);

  INSERT INTO public.companion_profiles (user_id, companion_id, evolution_stage)
  VALUES (NEW.id, 'owl', 'hatchling');

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companion_profiles ENABLE ROW LEVEL SECURITY;

-- profiles: owner read/update (insert via signup trigger only)
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- player_progress: SELECT only for clients.
-- level, total_xp, and coins must never be writable from the app.
-- Future reward RPCs use SECURITY DEFINER (service context) to mutate rows.
CREATE POLICY "player_progress_select_own"
  ON public.player_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- companion_profiles: owner read/update cosmetic fields
CREATE POLICY "companion_profiles_select_own"
  ON public.companion_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "companion_profiles_update_own"
  ON public.companion_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Explicit grants: deny client writes to player_progress balances.
-- No INSERT/UPDATE/DELETE policies exist for this table, so RLS also denies writes.
-- Future award_* RPCs must use SECURITY DEFINER to mutate level / total_xp / coins.
REVOKE ALL ON TABLE public.player_progress FROM anon, authenticated;
GRANT SELECT ON TABLE public.player_progress TO authenticated;

GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.companion_profiles TO authenticated;

-- ---------------------------------------------------------------------------
-- complete_onboarding RPC
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.complete_onboarding(
  p_display_name text,
  p_academic_goals text[] DEFAULT '{}',
  p_wellbeing_goals text[] DEFAULT '{}',
  p_preferred_routine text DEFAULT 'flexible',
  p_notification_preferences jsonb DEFAULT '{
    "reminders": true,
    "dailyDigest": false,
    "companionNudges": true
  }'::jsonb,
  p_timezone text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_display_name IS NULL OR length(trim(p_display_name)) = 0 THEN
    RAISE EXCEPTION 'Display name is required';
  END IF;

  UPDATE public.profiles
  SET
    display_name = trim(p_display_name),
    academic_goals = coalesce(p_academic_goals, '{}'),
    wellbeing_goals = coalesce(p_wellbeing_goals, '{}'),
    preferred_routine = coalesce(p_preferred_routine, 'flexible'),
    notification_preferences = coalesce(
      p_notification_preferences,
      '{
        "reminders": true,
        "dailyDigest": false,
        "companionNudges": true
      }'::jsonb
    ),
    timezone = coalesce(p_timezone, timezone),
    onboarding_completed = true,
    updated_at = now()
  WHERE id = v_uid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_onboarding(
  text, text[], text[], text, jsonb, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.complete_onboarding(
  text, text[], text[], text, jsonb, text
) TO authenticated;
