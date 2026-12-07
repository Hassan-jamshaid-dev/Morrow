-- Morrow Phase 5 — Game world
-- Achievements, worlds/locations/unlocks, challenges, evolution + award side effects

-- ---------------------------------------------------------------------------
-- Achievements
-- ---------------------------------------------------------------------------

CREATE TABLE public.achievements (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'general'
    CHECK (category IN ('habits', 'focus', 'exploration', 'companion', 'shop', 'general')),
  rule_type text NOT NULL
    CHECK (rule_type IN (
      'habit_completions',
      'focus_completions',
      'level_reached',
      'location_unlocked',
      'shop_purchases',
      'challenge_completions'
    )),
  rule_target integer NOT NULL CHECK (rule_target >= 1),
  xp_reward integer NOT NULL DEFAULT 0 CHECK (xp_reward >= 0),
  coin_reward integer NOT NULL DEFAULT 0 CHECK (coin_reward >= 0),
  sort_order integer NOT NULL DEFAULT 0,
  accent_color text NOT NULL DEFAULT '#B8A6D9',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.user_achievements (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  achievement_id text NOT NULL REFERENCES public.achievements (id) ON DELETE CASCADE,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0),
  unlocked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE INDEX user_achievements_user_idx ON public.user_achievements (user_id);

CREATE TRIGGER user_achievements_set_updated_at
  BEFORE UPDATE ON public.user_achievements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "achievements_select_all"
  ON public.achievements FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "user_achievements_select_own"
  ON public.user_achievements FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON TABLE public.achievements FROM anon, authenticated;
REVOKE ALL ON TABLE public.user_achievements FROM anon, authenticated;
GRANT SELECT ON TABLE public.achievements TO authenticated;
GRANT SELECT ON TABLE public.user_achievements TO authenticated;

INSERT INTO public.achievements (
  id, title, description, category, rule_type, rule_target, xp_reward, coin_reward, sort_order, accent_color
) VALUES
  ('first_habit', 'First feather', 'Complete a habit once. Small steps count.', 'habits', 'habit_completions', 1, 15, 10, 10, '#A9B99A'),
  ('habit_five', 'Steady wings', 'Complete 5 habits over time — no streak required.', 'habits', 'habit_completions', 5, 40, 25, 20, '#A9B99A'),
  ('habit_twenty', 'Nest builder', 'Complete 20 habits at your own pace.', 'habits', 'habit_completions', 20, 80, 50, 30, '#A9B99A'),
  ('first_focus', 'Quiet hour', 'Finish a focus session.', 'focus', 'focus_completions', 1, 15, 10, 40, '#8C9FC5'),
  ('focus_five', 'Deep glide', 'Finish 5 focus sessions.', 'focus', 'focus_completions', 5, 40, 25, 50, '#8C9FC5'),
  ('level_five', 'Little explorer', 'Reach player level 5.', 'companion', 'level_reached', 5, 25, 20, 60, '#B8A6D9'),
  ('level_fifteen', 'Night lantern', 'Reach player level 15.', 'companion', 'level_reached', 15, 60, 40, 70, '#B8A6D9'),
  ('level_thirty', 'Wise path', 'Reach player level 30.', 'companion', 'level_reached', 30, 100, 75, 80, '#B8A6D9'),
  ('unlock_meadow', 'Meadow gate', 'Unlock the Soft Meadow location.', 'exploration', 'location_unlocked', 1, 30, 20, 90, '#EAE3D8'),
  ('first_purchase', 'Nest flair', 'Buy one cosmetic from the shop.', 'shop', 'shop_purchases', 1, 20, 15, 100, '#D9A77E')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Worlds + locations
-- ---------------------------------------------------------------------------

CREATE TABLE public.worlds (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  unlock_level integer NOT NULL CHECK (unlock_level >= 1),
  sort_order integer NOT NULL DEFAULT 0,
  accent_color text NOT NULL DEFAULT '#EAE3D8',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.locations (
  id text PRIMARY KEY,
  world_id text NOT NULL REFERENCES public.worlds (id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  unlock_level integer NOT NULL CHECK (unlock_level >= 1),
  sort_order integer NOT NULL DEFAULT 0,
  accent_color text NOT NULL DEFAULT '#F8F5EF',
  environment_key text NOT NULL DEFAULT 'nest',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX locations_world_idx ON public.locations (world_id, sort_order);

CREATE TABLE public.user_world_unlocks (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  world_id text NOT NULL REFERENCES public.worlds (id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, world_id)
);

CREATE TABLE public.user_location_unlocks (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  location_id text NOT NULL REFERENCES public.locations (id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, location_id)
);

CREATE TABLE public.user_world_state (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  current_world_id text NOT NULL REFERENCES public.worlds (id),
  current_location_id text NOT NULL REFERENCES public.locations (id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.home_placements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  location_id text NOT NULL REFERENCES public.locations (id) ON DELETE CASCADE,
  item_id text NOT NULL REFERENCES public.shop_items (id) ON DELETE CASCADE,
  slot text NOT NULL DEFAULT 'decor' CHECK (slot IN ('decor', 'accent', 'floor')),
  position_x real NOT NULL DEFAULT 0.5 CHECK (position_x BETWEEN 0 AND 1),
  position_y real NOT NULL DEFAULT 0.5 CHECK (position_y BETWEEN 0 AND 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, location_id, item_id)
);

CREATE INDEX home_placements_user_location_idx
  ON public.home_placements (user_id, location_id);

ALTER TABLE public.worlds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_world_unlocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_location_unlocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_world_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_placements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "worlds_select_all" ON public.worlds FOR SELECT TO authenticated USING (true);
CREATE POLICY "locations_select_all" ON public.locations FOR SELECT TO authenticated USING (true);

CREATE POLICY "user_world_unlocks_select_own"
  ON public.user_world_unlocks FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "user_location_unlocks_select_own"
  ON public.user_location_unlocks FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "user_world_state_select_own"
  ON public.user_world_state FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "home_placements_select_own"
  ON public.home_placements FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "home_placements_insert_own"
  ON public.home_placements FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "home_placements_update_own"
  ON public.home_placements FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "home_placements_delete_own"
  ON public.home_placements FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON TABLE public.worlds FROM anon, authenticated;
REVOKE ALL ON TABLE public.locations FROM anon, authenticated;
REVOKE ALL ON TABLE public.user_world_unlocks FROM anon, authenticated;
REVOKE ALL ON TABLE public.user_location_unlocks FROM anon, authenticated;
REVOKE ALL ON TABLE public.user_world_state FROM anon, authenticated;
REVOKE ALL ON TABLE public.home_placements FROM anon, authenticated;

GRANT SELECT ON TABLE public.worlds TO authenticated;
GRANT SELECT ON TABLE public.locations TO authenticated;
GRANT SELECT ON TABLE public.user_world_unlocks TO authenticated;
GRANT SELECT ON TABLE public.user_location_unlocks TO authenticated;
GRANT SELECT ON TABLE public.user_world_state TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.home_placements TO authenticated;

INSERT INTO public.worlds (id, name, description, unlock_level, sort_order, accent_color) VALUES
  ('willow_vale', 'Willow Vale', 'A soft starter world of nests, meadows, and lantern paths.', 1, 1, '#EAE3D8'),
  ('starfall_ridge', 'Starfall Ridge', 'A high ridge of calm night skies. Unlocks at level 100.', 100, 2, '#8C9FC5')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.locations (
  id, world_id, name, description, unlock_level, sort_order, accent_color, environment_key
) VALUES
  ('nest_clearing', 'willow_vale', 'Nest Clearing', 'Your first cozy home base.', 1, 1, '#F8F5EF', 'nest'),
  ('soft_meadow', 'willow_vale', 'Soft Meadow', 'Warm grass and gentle breezes.', 5, 2, '#A9B99A', 'meadow'),
  ('lantern_path', 'willow_vale', 'Lantern Path', 'A quiet walk lit by soft lanterns.', 10, 3, '#D9A77E', 'path'),
  ('moon_grove', 'willow_vale', 'Moon Grove', 'Silver leaves under a calm sky.', 15, 4, '#B8A6D9', 'grove'),
  ('owl_lookout', 'willow_vale', 'Owl Lookout', 'A high perch above the vale.', 25, 5, '#8C9FC5', 'lookout'),
  ('starfall_camp', 'starfall_ridge', 'Starfall Camp', 'A quiet camp under the ridge.', 100, 1, '#494454', 'camp'),
  ('aurora_ledge', 'starfall_ridge', 'Aurora Ledge', 'Soft lights along the cliff.', 100, 2, '#B8A6D9', 'aurora')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Challenges
-- ---------------------------------------------------------------------------

CREATE TABLE public.challenges (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  cadence text NOT NULL CHECK (cadence IN ('daily', 'weekly', 'long_term')),
  metric text NOT NULL CHECK (metric IN ('habit_completions', 'focus_completions')),
  target_count integer NOT NULL CHECK (target_count >= 1),
  xp_reward integer NOT NULL DEFAULT 0 CHECK (xp_reward >= 0),
  coin_reward integer NOT NULL DEFAULT 0 CHECK (coin_reward >= 0),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  accent_color text NOT NULL DEFAULT '#D9A77E',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.user_challenge_progress (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  challenge_id text NOT NULL REFERENCES public.challenges (id) ON DELETE CASCADE,
  period_key text NOT NULL,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, challenge_id, period_key)
);

CREATE INDEX user_challenge_progress_user_idx
  ON public.user_challenge_progress (user_id, updated_at DESC);

CREATE TRIGGER user_challenge_progress_set_updated_at
  BEFORE UPDATE ON public.user_challenge_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_challenge_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "challenges_select_active"
  ON public.challenges FOR SELECT TO authenticated
  USING (is_active = true);

CREATE POLICY "user_challenge_progress_select_own"
  ON public.user_challenge_progress FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON TABLE public.challenges FROM anon, authenticated;
REVOKE ALL ON TABLE public.user_challenge_progress FROM anon, authenticated;
GRANT SELECT ON TABLE public.challenges TO authenticated;
GRANT SELECT ON TABLE public.user_challenge_progress TO authenticated;

INSERT INTO public.challenges (
  id, title, description, cadence, metric, target_count, xp_reward, coin_reward, sort_order, accent_color
) VALUES
  ('daily_habit', 'Today’s gentle habit', 'Complete 1 habit today. No streak pressure.', 'daily', 'habit_completions', 1, 20, 10, 10, '#A9B99A'),
  ('daily_focus', 'One quiet focus', 'Finish 1 focus session today.', 'daily', 'focus_completions', 1, 20, 10, 20, '#8C9FC5'),
  ('weekly_habits', 'Week of small steps', 'Complete 3 habits this week — anytime.', 'weekly', 'habit_completions', 3, 60, 30, 30, '#A9B99A'),
  ('weekly_focus', 'Weekly deep work', 'Finish 2 focus sessions this week.', 'weekly', 'focus_completions', 2, 60, 30, 40, '#8C9FC5'),
  ('long_habits', 'Long nest care', 'Complete 20 habits overall.', 'long_term', 'habit_completions', 20, 150, 80, 50, '#B8A6D9'),
  ('long_focus', 'Long sky watch', 'Finish 10 focus sessions overall.', 'long_term', 'focus_completions', 10, 150, 80, 60, '#B8A6D9')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Helpers: evolution, unlocks, achievements, challenges
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.evolution_stage_for_level(p_level integer)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_level >= 30 THEN 'wise companion'
    WHEN p_level >= 15 THEN 'night guardian'
    WHEN p_level >= 5 THEN 'little explorer'
    ELSE 'hatchling'
  END;
$$;

CREATE OR REPLACE FUNCTION public.challenge_period_key(p_cadence text, p_at timestamptz DEFAULT now())
RETURNS text
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_date date := (timezone('utc', p_at))::date;
BEGIN
  IF p_cadence = 'daily' THEN
    RETURN to_char(v_date, 'YYYY-MM-DD');
  ELSIF p_cadence = 'weekly' THEN
    RETURN to_char(v_date, 'IYYY') || '-W' || to_char(v_date, 'IW');
  ELSE
    RETURN 'lifetime';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.ensure_world_bootstrap(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_world_unlocks (user_id, world_id)
  VALUES (p_user_id, 'willow_vale')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.user_location_unlocks (user_id, location_id)
  VALUES (p_user_id, 'nest_clearing')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.user_world_state (user_id, current_world_id, current_location_id)
  VALUES (p_user_id, 'willow_vale', 'nest_clearing')
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;

-- Backfill existing users
SELECT public.ensure_world_bootstrap(id) FROM auth.users;

CREATE OR REPLACE FUNCTION public.apply_level_side_effects(p_user_id uuid, p_level integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_world record;
  v_loc record;
  v_new_worlds text[] := '{}';
  v_new_locations text[] := '{}';
  v_stage text;
BEGIN
  PERFORM public.ensure_world_bootstrap(p_user_id);

  FOR v_world IN
    SELECT * FROM public.worlds WHERE unlock_level <= p_level
  LOOP
    INSERT INTO public.user_world_unlocks (user_id, world_id)
    VALUES (p_user_id, v_world.id)
    ON CONFLICT DO NOTHING;
    IF FOUND THEN
      v_new_worlds := array_append(v_new_worlds, v_world.id);
    END IF;
  END LOOP;

  FOR v_loc IN
    SELECT l.*
    FROM public.locations l
    JOIN public.user_world_unlocks uw
      ON uw.world_id = l.world_id AND uw.user_id = p_user_id
    WHERE l.unlock_level <= p_level
  LOOP
    INSERT INTO public.user_location_unlocks (user_id, location_id)
    VALUES (p_user_id, v_loc.id)
    ON CONFLICT DO NOTHING;
    IF FOUND THEN
      v_new_locations := array_append(v_new_locations, v_loc.id);
    END IF;
  END LOOP;

  v_stage := public.evolution_stage_for_level(p_level);
  UPDATE public.companion_profiles
  SET
    evolution_stage = v_stage,
    companion_level = greatest(companion_level, p_level),
    updated_at = now()
  WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'evolution_stage', v_stage,
    'new_worlds', to_jsonb(v_new_worlds),
    'new_locations', to_jsonb(v_new_locations)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.evaluate_achievements(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ach record;
  v_progress integer;
  v_unlocked text[] := '{}';
  v_habit_count integer;
  v_focus_count integer;
  v_shop_count integer;
  v_location_count integer;
  v_level integer;
  v_row public.user_achievements%ROWTYPE;
  v_reward jsonb;
BEGIN
  SELECT level INTO v_level FROM public.player_progress WHERE user_id = p_user_id;
  SELECT count(*)::integer INTO v_habit_count FROM public.habit_completions WHERE user_id = p_user_id;
  SELECT count(*)::integer INTO v_focus_count
  FROM public.focus_sessions WHERE user_id = p_user_id AND status = 'completed';
  SELECT count(*)::integer INTO v_shop_count
  FROM public.transactions WHERE user_id = p_user_id AND activity_type = 'shop_purchase';
  SELECT count(*)::integer INTO v_location_count
  FROM public.user_location_unlocks
  WHERE user_id = p_user_id AND location_id <> 'nest_clearing';

  FOR v_ach IN SELECT * FROM public.achievements ORDER BY sort_order LOOP
    v_progress := CASE v_ach.rule_type
      WHEN 'habit_completions' THEN v_habit_count
      WHEN 'focus_completions' THEN v_focus_count
      WHEN 'level_reached' THEN v_level
      WHEN 'location_unlocked' THEN least(v_location_count, v_ach.rule_target)
      WHEN 'shop_purchases' THEN v_shop_count
      ELSE 0
    END;

    INSERT INTO public.user_achievements (user_id, achievement_id, progress)
    VALUES (p_user_id, v_ach.id, least(v_progress, v_ach.rule_target))
    ON CONFLICT (user_id, achievement_id) DO UPDATE
      SET
        progress = greatest(public.user_achievements.progress, least(v_progress, v_ach.rule_target)),
        updated_at = now()
    WHERE public.user_achievements.unlocked_at IS NULL
    RETURNING * INTO v_row;

    IF NOT FOUND THEN
      SELECT * INTO v_row
      FROM public.user_achievements
      WHERE user_id = p_user_id AND achievement_id = v_ach.id;
    END IF;

    IF v_row.unlocked_at IS NULL AND v_row.progress >= v_ach.rule_target THEN
      UPDATE public.user_achievements
      SET unlocked_at = now(), progress = v_ach.rule_target, updated_at = now()
      WHERE user_id = p_user_id AND achievement_id = v_ach.id;

      IF v_ach.xp_reward > 0 OR v_ach.coin_reward > 0 THEN
        v_reward := public.award_activity_reward(
          'achievement_unlock',
          v_ach.id,
          v_ach.xp_reward,
          v_ach.coin_reward,
          'achievement:' || p_user_id::text || ':' || v_ach.id,
          jsonb_build_object('achievement_id', v_ach.id, 'skill_type', 'balance', 'skill_xp', v_ach.xp_reward)
        );
      END IF;

      v_unlocked := array_append(v_unlocked, v_ach.id);
    END IF;
  END LOOP;

  RETURN jsonb_build_object('unlocked', to_jsonb(v_unlocked));
END;
$$;

CREATE OR REPLACE FUNCTION public.bump_challenge_progress(
  p_user_id uuid,
  p_metric text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ch record;
  v_period text;
  v_row public.user_challenge_progress%ROWTYPE;
  v_completed text[] := '{}';
  v_reward jsonb;
BEGIN
  FOR v_ch IN
    SELECT * FROM public.challenges
    WHERE is_active AND metric = p_metric
  LOOP
    v_period := public.challenge_period_key(v_ch.cadence);

    INSERT INTO public.user_challenge_progress (
      user_id, challenge_id, period_key, progress
    )
    VALUES (p_user_id, v_ch.id, v_period, 1)
    ON CONFLICT (user_id, challenge_id, period_key) DO UPDATE
      SET
        progress = CASE
          WHEN public.user_challenge_progress.completed_at IS NOT NULL
            THEN public.user_challenge_progress.progress
          ELSE public.user_challenge_progress.progress + 1
        END,
        updated_at = now()
    RETURNING * INTO v_row;

    IF v_row.completed_at IS NULL AND v_row.progress >= v_ch.target_count THEN
      UPDATE public.user_challenge_progress
      SET completed_at = now(), progress = v_ch.target_count, updated_at = now()
      WHERE user_id = p_user_id
        AND challenge_id = v_ch.id
        AND period_key = v_period
        AND completed_at IS NULL
      RETURNING * INTO v_row;

      IF FOUND THEN
        v_reward := public.award_activity_reward(
          'challenge_complete',
          v_ch.id,
          v_ch.xp_reward,
          v_ch.coin_reward,
          'challenge:' || p_user_id::text || ':' || v_ch.id || ':' || v_period,
          jsonb_build_object(
            'challenge_id', v_ch.id,
            'period_key', v_period,
            'skill_type', 'balance',
            'skill_xp', v_ch.xp_reward
          )
        );
        v_completed := array_append(v_completed, v_ch.id);
      END IF;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('completed', to_jsonb(v_completed));
END;
$$;

CREATE OR REPLACE FUNCTION public.set_current_location(p_location_id text)
RETURNS public.user_world_state
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_loc public.locations%ROWTYPE;
  v_state public.user_world_state%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  PERFORM public.ensure_world_bootstrap(v_uid);

  IF NOT EXISTS (
    SELECT 1 FROM public.user_location_unlocks
    WHERE user_id = v_uid AND location_id = p_location_id
  ) THEN
    RAISE EXCEPTION 'Location is locked';
  END IF;

  SELECT * INTO v_loc FROM public.locations WHERE id = p_location_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Location not found';
  END IF;

  INSERT INTO public.user_world_state (user_id, current_world_id, current_location_id, updated_at)
  VALUES (v_uid, v_loc.world_id, p_location_id, now())
  ON CONFLICT (user_id) DO UPDATE
    SET
      current_world_id = excluded.current_world_id,
      current_location_id = excluded.current_location_id,
      updated_at = now()
  RETURNING * INTO v_state;

  RETURN v_state;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_current_world(p_world_id text)
RETURNS public.user_world_state
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_loc_id text;
  v_state public.user_world_state%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  PERFORM public.ensure_world_bootstrap(v_uid);

  IF NOT EXISTS (
    SELECT 1 FROM public.user_world_unlocks
    WHERE user_id = v_uid AND world_id = p_world_id
  ) THEN
    RAISE EXCEPTION 'World is locked';
  END IF;

  SELECT ul.location_id INTO v_loc_id
  FROM public.user_location_unlocks ul
  JOIN public.locations l ON l.id = ul.location_id
  WHERE ul.user_id = v_uid AND l.world_id = p_world_id
  ORDER BY l.sort_order
  LIMIT 1;

  IF v_loc_id IS NULL THEN
    RAISE EXCEPTION 'No unlocked locations in this world';
  END IF;

  RETURN public.set_current_location(v_loc_id);
END;
$$;

-- Harden award path with level side effects + achievements
CREATE OR REPLACE FUNCTION public.award_activity_reward(
  p_activity_type text,
  p_activity_id text,
  p_xp integer,
  p_coins integer,
  p_idempotency_key text,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_existing public.transactions%ROWTYPE;
  v_tx public.transactions%ROWTYPE;
  v_progress public.player_progress%ROWTYPE;
  v_xp integer := greatest(coalesce(p_xp, 0), 0);
  v_coins integer := greatest(coalesce(p_coins, 0), 0);
  v_skill text;
  v_skill_xp integer;
  v_meta jsonb := coalesce(p_metadata, '{}'::jsonb);
  v_side jsonb;
  v_ach jsonb;
  v_prev_level integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_idempotency_key IS NULL OR length(trim(p_idempotency_key)) = 0 THEN
    RAISE EXCEPTION 'Idempotency key required';
  END IF;

  PERFORM public.ensure_user_skills(v_uid);
  PERFORM public.ensure_world_bootstrap(v_uid);

  SELECT * INTO v_progress
  FROM public.player_progress
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player progress not found';
  END IF;

  v_prev_level := v_progress.level;

  SELECT * INTO v_existing
  FROM public.transactions
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'duplicate', true,
      'transaction_id', v_existing.id,
      'xp_delta', v_existing.xp_delta,
      'coin_delta', v_existing.coin_delta,
      'level', v_progress.level,
      'total_xp', v_progress.total_xp,
      'coins', v_progress.coins,
      'skill_type', v_existing.metadata ->> 'skill_type',
      'skill_xp_delta', coalesce((v_existing.metadata ->> 'skill_xp_delta')::integer, 0)
    );
  END IF;

  v_skill := coalesce(
    nullif(v_meta ->> 'skill_type', ''),
    public.skill_type_for_activity(p_activity_type)
  );
  v_skill_xp := greatest(
    coalesce((v_meta ->> 'skill_xp')::integer, v_xp),
    0
  );
  v_meta := v_meta || jsonb_build_object(
    'skill_type', v_skill,
    'skill_xp_delta', v_skill_xp
  );

  INSERT INTO public.transactions (
    user_id, activity_type, activity_id, xp_delta, coin_delta, idempotency_key, metadata
  )
  VALUES (
    v_uid, p_activity_type, p_activity_id, v_xp, v_coins, trim(p_idempotency_key), v_meta
  )
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING * INTO v_tx;

  IF NOT FOUND THEN
    SELECT * INTO v_existing
    FROM public.transactions
    WHERE idempotency_key = trim(p_idempotency_key);

    SELECT * INTO v_progress FROM public.player_progress WHERE user_id = v_uid;

    RETURN jsonb_build_object(
      'duplicate', true,
      'transaction_id', v_existing.id,
      'xp_delta', v_existing.xp_delta,
      'coin_delta', v_existing.coin_delta,
      'level', v_progress.level,
      'total_xp', v_progress.total_xp,
      'coins', v_progress.coins,
      'skill_type', v_existing.metadata ->> 'skill_type',
      'skill_xp_delta', coalesce((v_existing.metadata ->> 'skill_xp_delta')::integer, 0)
    );
  END IF;

  UPDATE public.player_progress
  SET
    total_xp = total_xp + v_xp,
    coins = coins + v_coins,
    level = public.level_from_total_xp(total_xp + v_xp),
    updated_at = now()
  WHERE user_id = v_uid
  RETURNING * INTO v_progress;

  IF v_skill_xp > 0 THEN
    UPDATE public.skills
    SET
      xp = xp + v_skill_xp,
      level = public.level_from_total_xp(xp + v_skill_xp),
      updated_at = now()
    WHERE user_id = v_uid AND skill_type = v_skill;
  END IF;

  -- Avoid recursive achievement reward loops evaluating achievements for achievement rewards
  v_side := public.apply_level_side_effects(v_uid, v_progress.level);

  -- Skip re-entry while paying achievement rewards (prevents recursion).
  IF p_activity_type <> 'achievement_unlock' THEN
    v_ach := public.evaluate_achievements(v_uid);
  ELSE
    v_ach := jsonb_build_object('unlocked', '[]'::jsonb);
  END IF;

  RETURN jsonb_build_object(
    'duplicate', false,
    'transaction_id', v_tx.id,
    'xp_delta', v_xp,
    'coin_delta', v_coins,
    'level', v_progress.level,
    'total_xp', v_progress.total_xp,
    'coins', v_progress.coins,
    'skill_type', v_skill,
    'skill_xp_delta', v_skill_xp,
    'prev_level', v_prev_level,
    'side_effects', v_side,
    'achievements', v_ach
  );
END;
$$;

REVOKE ALL ON FUNCTION public.award_activity_reward(text, text, integer, integer, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.award_activity_reward(text, text, integer, integer, text, jsonb) FROM anon, authenticated;

-- Wire habit / focus completions to challenge bumps (after reward)
CREATE OR REPLACE FUNCTION public.complete_habit(
  p_habit_id uuid,
  p_completion_date date DEFAULT (timezone('utc', now()))::date,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_habit public.habits%ROWTYPE;
  v_existing public.habit_completions%ROWTYPE;
  v_progress public.player_progress%ROWTYPE;
  v_key text;
  v_xp integer;
  v_coins integer;
  v_reward jsonb;
  v_challenges jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_habit
  FROM public.habits
  WHERE id = p_habit_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Habit not found';
  END IF;

  IF v_habit.is_paused OR v_habit.archived THEN
    RAISE EXCEPTION 'Habit is paused or archived';
  END IF;

  IF NOT public.habit_is_scheduled_on(
    v_habit.frequency,
    v_habit.schedule_days,
    p_completion_date
  ) THEN
    RAISE EXCEPTION 'Habit is not scheduled for this date';
  END IF;

  v_key := coalesce(
    nullif(trim(p_idempotency_key), ''),
    'habit:' || p_habit_id::text || ':' || p_completion_date::text
  );

  SELECT * INTO v_existing
  FROM public.habit_completions
  WHERE habit_id = p_habit_id AND completion_date = p_completion_date;

  IF FOUND THEN
    SELECT * INTO v_progress FROM public.player_progress WHERE user_id = v_uid;
    RETURN jsonb_build_object(
      'duplicate', true,
      'completion_id', v_existing.id,
      'xp_awarded', v_existing.xp_awarded,
      'coins_awarded', v_existing.coins_awarded,
      'completion_date', v_existing.completion_date,
      'level', v_progress.level,
      'total_xp', v_progress.total_xp,
      'coins', v_progress.coins
    );
  END IF;

  SELECT hr.xp, hr.coins INTO v_xp, v_coins
  FROM public.habit_reward_for_difficulty(v_habit.difficulty) AS hr;

  v_reward := public.award_activity_reward(
    'habit_complete',
    p_habit_id::text,
    v_xp,
    v_coins,
    v_key,
    jsonb_build_object(
      'habit_id', p_habit_id,
      'completion_date', p_completion_date,
      'difficulty', v_habit.difficulty,
      'skill_type', 'personal_growth',
      'skill_xp', v_xp
    )
  );

  IF coalesce((v_reward ->> 'duplicate')::boolean, false) THEN
    v_xp := coalesce((v_reward ->> 'xp_delta')::integer, v_xp);
    v_coins := coalesce((v_reward ->> 'coin_delta')::integer, v_coins);
  END IF;

  INSERT INTO public.habit_completions (
    habit_id, user_id, completion_date, idempotency_key, xp_awarded, coins_awarded
  )
  VALUES (
    p_habit_id, v_uid, p_completion_date, v_key, v_xp, v_coins
  )
  ON CONFLICT (habit_id, completion_date) DO NOTHING
  RETURNING * INTO v_existing;

  IF NOT FOUND THEN
    SELECT * INTO v_existing
    FROM public.habit_completions
    WHERE habit_id = p_habit_id AND completion_date = p_completion_date;

    SELECT * INTO v_progress FROM public.player_progress WHERE user_id = v_uid;

    RETURN jsonb_build_object(
      'duplicate', true,
      'completion_id', v_existing.id,
      'xp_awarded', v_existing.xp_awarded,
      'coins_awarded', v_existing.coins_awarded,
      'completion_date', v_existing.completion_date,
      'level', v_progress.level,
      'total_xp', v_progress.total_xp,
      'coins', v_progress.coins
    );
  END IF;

  v_challenges := public.bump_challenge_progress(v_uid, 'habit_completions');

  RETURN jsonb_build_object(
    'duplicate', coalesce((v_reward ->> 'duplicate')::boolean, false),
    'completion_id', v_existing.id,
    'xp_awarded', v_xp,
    'coins_awarded', v_coins,
    'completion_date', p_completion_date,
    'level', v_reward -> 'level',
    'total_xp', v_reward -> 'total_xp',
    'coins', v_reward -> 'coins',
    'skill_type', v_reward -> 'skill_type',
    'skill_xp_delta', v_reward -> 'skill_xp_delta',
    'side_effects', v_reward -> 'side_effects',
    'achievements', v_reward -> 'achievements',
    'challenges', v_challenges
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.finish_focus_session(
  p_session_id uuid,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_session public.focus_sessions%ROWTYPE;
  v_elapsed integer;
  v_xp integer;
  v_coins integer;
  v_key text;
  v_reward jsonb;
  v_pause_extra integer := 0;
  v_challenges jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_session
  FROM public.focus_sessions
  WHERE id = p_session_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session not found';
  END IF;

  IF v_session.status IN ('completed', 'cancelled') THEN
    RETURN jsonb_build_object(
      'duplicate', true,
      'session_id', v_session.id,
      'status', v_session.status,
      'elapsed_seconds', v_session.elapsed_seconds,
      'xp_awarded', v_session.xp_awarded,
      'coins_awarded', v_session.coins_awarded
    );
  END IF;

  IF v_session.status = 'paused' AND v_session.paused_at IS NOT NULL THEN
    v_pause_extra := greatest(
      floor(extract(epoch FROM (now() - v_session.paused_at)))::integer,
      0
    );
  END IF;

  v_session.accumulated_pause_seconds :=
    v_session.accumulated_pause_seconds + v_pause_extra;
  v_session.status := 'active';
  v_session.paused_at := NULL;
  v_session.ended_at := now();
  v_elapsed := public.focus_elapsed_seconds(v_session);

  SELECT fr.xp, fr.coins INTO v_xp, v_coins
  FROM public.focus_reward_for_elapsed(v_elapsed, v_session.planned_seconds) AS fr;

  v_key := coalesce(
    nullif(trim(p_idempotency_key), ''),
    'focus_finish:' || p_session_id::text
  );

  IF v_xp > 0 OR v_coins > 0 THEN
    v_reward := public.award_activity_reward(
      'focus_complete',
      p_session_id::text,
      v_xp,
      v_coins,
      v_key,
      jsonb_build_object(
        'session_id', p_session_id,
        'elapsed_seconds', v_elapsed,
        'planned_seconds', v_session.planned_seconds,
        'skill_type', 'focus',
        'skill_xp', v_xp
      )
    );
    IF coalesce((v_reward ->> 'duplicate')::boolean, false) THEN
      v_xp := coalesce((v_reward ->> 'xp_delta')::integer, v_xp);
      v_coins := coalesce((v_reward ->> 'coin_delta')::integer, v_coins);
    END IF;
  ELSE
    v_reward := jsonb_build_object(
      'duplicate', false,
      'xp_delta', 0,
      'coin_delta', 0
    );
    -- Still evaluate achievements/challenges for zero-reward finishes
    PERFORM public.apply_level_side_effects(
      v_uid,
      (SELECT level FROM public.player_progress WHERE user_id = v_uid)
    );
    v_reward := v_reward || jsonb_build_object(
      'achievements', public.evaluate_achievements(v_uid)
    );
  END IF;

  UPDATE public.focus_sessions
  SET
    status = 'completed',
    ended_at = now(),
    elapsed_seconds = v_elapsed,
    accumulated_pause_seconds = v_session.accumulated_pause_seconds,
    paused_at = NULL,
    xp_awarded = v_xp,
    coins_awarded = v_coins,
    idempotency_key = coalesce(idempotency_key, v_key),
    updated_at = now()
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  v_challenges := public.bump_challenge_progress(v_uid, 'focus_completions');

  RETURN jsonb_build_object(
    'duplicate', coalesce((v_reward ->> 'duplicate')::boolean, false),
    'session_id', v_session.id,
    'status', v_session.status,
    'elapsed_seconds', v_elapsed,
    'xp_awarded', v_xp,
    'coins_awarded', v_coins,
    'level', v_reward -> 'level',
    'total_xp', v_reward -> 'total_xp',
    'coins', v_reward -> 'coins',
    'skill_type', v_reward -> 'skill_type',
    'skill_xp_delta', v_reward -> 'skill_xp_delta',
    'side_effects', v_reward -> 'side_effects',
    'achievements', v_reward -> 'achievements',
    'challenges', v_challenges
  );
END;
$$;

-- Also evaluate achievements after shop purchase
CREATE OR REPLACE FUNCTION public.purchase_shop_item(p_item_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_item public.shop_items%ROWTYPE;
  v_progress public.player_progress%ROWTYPE;
  v_key text;
  v_tx_id uuid;
  v_ach jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_item
  FROM public.shop_items
  WHERE id = p_item_id AND is_available = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item not available';
  END IF;

  v_key := 'shop_purchase:' || v_uid::text || ':' || p_item_id;

  SELECT * INTO v_progress
  FROM public.player_progress
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player progress not found';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.inventory WHERE user_id = v_uid AND item_id = p_item_id
  ) THEN
    RETURN jsonb_build_object(
      'duplicate', true,
      'item_id', p_item_id,
      'coins', v_progress.coins,
      'owned', true
    );
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.transactions WHERE idempotency_key = v_key
  ) THEN
    INSERT INTO public.inventory (user_id, item_id)
    VALUES (v_uid, p_item_id)
    ON CONFLICT DO NOTHING;

    SELECT * INTO v_progress FROM public.player_progress WHERE user_id = v_uid;

    RETURN jsonb_build_object(
      'duplicate', true,
      'item_id', p_item_id,
      'coins', v_progress.coins,
      'owned', true
    );
  END IF;

  IF v_progress.coins < v_item.price_coins THEN
    RAISE EXCEPTION 'Insufficient coins';
  END IF;

  UPDATE public.player_progress
  SET
    coins = coins - v_item.price_coins,
    updated_at = now()
  WHERE user_id = v_uid
  RETURNING * INTO v_progress;

  INSERT INTO public.transactions (
    user_id, activity_type, activity_id, xp_delta, coin_delta, idempotency_key, metadata
  )
  VALUES (
    v_uid,
    'shop_purchase',
    p_item_id,
    0,
    -v_item.price_coins,
    v_key,
    jsonb_build_object('item_id', p_item_id, 'price_coins', v_item.price_coins)
  )
  RETURNING id INTO v_tx_id;

  INSERT INTO public.inventory (user_id, item_id)
  VALUES (v_uid, p_item_id);

  v_ach := public.evaluate_achievements(v_uid);

  RETURN jsonb_build_object(
    'duplicate', false,
    'item_id', p_item_id,
    'transaction_id', v_tx_id,
    'coins_spent', v_item.price_coins,
    'coins', v_progress.coins,
    'owned', true,
    'achievements', v_ach
  );
END;
$$;

-- Extend signup trigger for world bootstrap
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

  PERFORM public.ensure_user_skills(NEW.id);
  PERFORM public.ensure_world_bootstrap(NEW.id);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_current_location(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_current_world(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ensure_world_bootstrap(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_level_side_effects(uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.evaluate_achievements(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.bump_challenge_progress(uuid, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.set_current_location(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_current_world(text) TO authenticated;
