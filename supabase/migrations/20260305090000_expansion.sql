-- Morrow Phase 7 — Expansion
-- Companions catalogue, seasonal events, study groups, study-plan approve,
-- extra cosmetics. Rewards stay server-authoritative via award_activity_reward.

-- ---------------------------------------------------------------------------
-- Companion characters
-- ---------------------------------------------------------------------------

CREATE TABLE public.companion_characters (
  id text PRIMARY KEY,
  name text NOT NULL,
  tagline text NOT NULL DEFAULT '',
  accent_color text NOT NULL DEFAULT '#B8A6D9',
  emoji text NOT NULL DEFAULT '🦉',
  unlock_level integer NOT NULL DEFAULT 1 CHECK (unlock_level >= 1),
  sort_order integer NOT NULL DEFAULT 0,
  is_available boolean NOT NULL DEFAULT true
);

ALTER TABLE public.companion_characters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "companion_characters_select"
  ON public.companion_characters FOR SELECT TO authenticated
  USING (is_available = true);
REVOKE ALL ON TABLE public.companion_characters FROM anon, authenticated;
GRANT SELECT ON TABLE public.companion_characters TO authenticated;

INSERT INTO public.companion_characters (id, name, tagline, accent_color, emoji, unlock_level, sort_order)
VALUES
  ('owl', 'Morrow Owl', 'Warm, calm, and always nearby.', '#B8A6D9', '🦉', 1, 1),
  ('fox', 'Lantern Fox', 'Quiet curiosity for late study hours.', '#D9A77E', '🦊', 8, 2),
  ('moth', 'Moon Moth', 'Soft glow for gentle nights.', '#8C9FC5', '🦋', 15, 3)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.list_unlocked_companions()
RETURNS SETOF public.companion_characters
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_level integer := 1;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  SELECT level INTO v_level FROM public.player_progress WHERE user_id = v_uid;
  RETURN QUERY
  SELECT c.*
  FROM public.companion_characters c
  WHERE c.is_available AND c.unlock_level <= coalesce(v_level, 1)
  ORDER BY c.sort_order;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_active_companion(p_companion_id text)
RETURNS public.companion_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_level integer := 1;
  v_char public.companion_characters%ROWTYPE;
  v_row public.companion_profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_char
  FROM public.companion_characters
  WHERE id = p_companion_id AND is_available;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Companion not found';
  END IF;

  SELECT level INTO v_level FROM public.player_progress WHERE user_id = v_uid;
  IF coalesce(v_level, 1) < v_char.unlock_level THEN
    RAISE EXCEPTION 'Companion locked until level %', v_char.unlock_level;
  END IF;

  UPDATE public.companion_profiles
  SET companion_id = p_companion_id, updated_at = now()
  WHERE user_id = v_uid
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.list_unlocked_companions() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_active_companion(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_unlocked_companions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_active_companion(text) TO authenticated;

-- ---------------------------------------------------------------------------
-- Seasonal events
-- ---------------------------------------------------------------------------

CREATE TABLE public.seasonal_events (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  banner_copy text NOT NULL DEFAULT '',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  accent_color text NOT NULL DEFAULT '#A9B99A',
  is_active boolean NOT NULL DEFAULT true,
  CHECK (ends_at > starts_at)
);

CREATE TABLE public.event_challenges (
  id text PRIMARY KEY,
  event_id text NOT NULL REFERENCES public.seasonal_events (id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  target_count integer NOT NULL DEFAULT 1 CHECK (target_count >= 1),
  xp_reward integer NOT NULL DEFAULT 20 CHECK (xp_reward >= 0),
  coin_reward integer NOT NULL DEFAULT 10 CHECK (coin_reward >= 0),
  cosmetic_item_id text REFERENCES public.shop_items (id),
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE public.user_event_progress (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  challenge_id text NOT NULL REFERENCES public.event_challenges (id) ON DELETE CASCADE,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0),
  completed_at timestamptz,
  reward_claimed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, challenge_id)
);

ALTER TABLE public.seasonal_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_event_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "seasonal_events_select"
  ON public.seasonal_events FOR SELECT TO authenticated USING (true);
CREATE POLICY "event_challenges_select"
  ON public.event_challenges FOR SELECT TO authenticated USING (true);
CREATE POLICY "user_event_progress_select_own"
  ON public.user_event_progress FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON TABLE public.seasonal_events FROM anon, authenticated;
REVOKE ALL ON TABLE public.event_challenges FROM anon, authenticated;
REVOKE ALL ON TABLE public.user_event_progress FROM anon, authenticated;
GRANT SELECT ON TABLE public.seasonal_events TO authenticated;
GRANT SELECT ON TABLE public.event_challenges TO authenticated;
GRANT SELECT ON TABLE public.user_event_progress TO authenticated;

-- Extra cosmetics (some event-gated via is_available + event purchase path)
ALTER TABLE public.shop_items
  ADD COLUMN IF NOT EXISTS event_id text REFERENCES public.seasonal_events (id);

INSERT INTO public.seasonal_events (
  id, name, description, banner_copy, starts_at, ends_at, accent_color, is_active
) VALUES (
  'lantern_week_demo',
  'Lantern Week',
  'A soft seasonal stretch for calm study nights.',
  'Lantern Week is lit — gentle challenges, no streak guilt.',
  now() - interval '1 day',
  now() + interval '30 days',
  '#D9A77E',
  true
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.shop_items (
  id, name, description, category, equip_slot, price_coins, sort_order, accent_color, event_id
) VALUES
  ('star_beanie', 'Star Beanie', 'Knit hat with a tiny stitched star.', 'accessory', 'accessory', 180, 25, '#B8A6D9', NULL),
  ('aurora_cape', 'Aurora Cape', 'Soft teal cape for night study.', 'outfit', 'outfit', 420, 35, '#8C9FC5', NULL),
  ('meadow_backdrop', 'Meadow Backdrop', 'Sage meadow behind your nest.', 'environment', 'background', 350, 55, '#A9B99A', NULL),
  ('lantern_pendant', 'Lantern Pendant', 'Event cosmetic from Lantern Week.', 'accessory', 'accessory', 0, 15, '#D9A77E', 'lantern_week_demo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.event_challenges (
  id, event_id, title, description, target_count, xp_reward, coin_reward, cosmetic_item_id, sort_order
) VALUES
  (
    'lantern_focus_3',
    'lantern_week_demo',
    'Three quiet focus sessions',
    'Finish any three focus sessions during Lantern Week. No shame if life gets busy.',
    3, 30, 15, 'lantern_pendant', 1
  ),
  (
    'lantern_habit_5',
    'lantern_week_demo',
    'Five gentle habit check-ins',
    'Complete habits five times. Progress at your pace.',
    5, 25, 12, NULL, 2
  )
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.complete_event_challenge(
  p_challenge_id text,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ch public.event_challenges%ROWTYPE;
  v_ev public.seasonal_events%ROWTYPE;
  v_row public.user_event_progress%ROWTYPE;
  v_key text;
  v_reward jsonb := '{}'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_ch FROM public.event_challenges WHERE id = p_challenge_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Challenge not found';
  END IF;

  SELECT * INTO v_ev FROM public.seasonal_events WHERE id = v_ch.event_id;
  IF NOT FOUND OR NOT v_ev.is_active OR now() < v_ev.starts_at OR now() > v_ev.ends_at THEN
    RAISE EXCEPTION 'Event is not active';
  END IF;

  v_key := coalesce(nullif(trim(p_idempotency_key), ''), 'event:' || p_challenge_id || ':' || v_uid::text);

  INSERT INTO public.user_event_progress (user_id, challenge_id, progress)
  VALUES (v_uid, p_challenge_id, 1)
  ON CONFLICT (user_id, challenge_id) DO UPDATE
    SET progress = least(
          public.user_event_progress.progress + 1,
          v_ch.target_count
        ),
        updated_at = now()
  RETURNING * INTO v_row;

  IF v_row.completed_at IS NOT NULL OR v_row.reward_claimed THEN
    RETURN jsonb_build_object(
      'duplicate', true,
      'challenge_id', p_challenge_id,
      'progress', v_row.progress,
      'completed', true
    );
  END IF;

  IF v_row.progress >= v_ch.target_count THEN
    v_reward := public.award_activity_reward(
      'event_challenge',
      p_challenge_id,
      v_ch.xp_reward,
      v_ch.coin_reward,
      v_key,
      jsonb_build_object(
        'event_id', v_ch.event_id,
        'challenge_id', p_challenge_id,
        'skill_type', 'balance',
        'skill_xp', v_ch.xp_reward
      )
    );

    IF v_ch.cosmetic_item_id IS NOT NULL THEN
      INSERT INTO public.inventory (user_id, item_id)
      VALUES (v_uid, v_ch.cosmetic_item_id)
      ON CONFLICT DO NOTHING;
    END IF;

    UPDATE public.user_event_progress
    SET completed_at = now(), reward_claimed = true, updated_at = now()
    WHERE user_id = v_uid AND challenge_id = p_challenge_id
    RETURNING * INTO v_row;
  END IF;

  RETURN jsonb_build_object(
    'duplicate', false,
    'challenge_id', p_challenge_id,
    'progress', v_row.progress,
    'target_count', v_ch.target_count,
    'completed', v_row.completed_at IS NOT NULL,
    'reward', v_reward
  );
END;
$$;

REVOKE ALL ON FUNCTION public.complete_event_challenge(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_event_challenge(text, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- Private study groups (titles + due dates only)
-- ---------------------------------------------------------------------------

CREATE TABLE public.study_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) > 0 AND char_length(name) <= 80),
  invite_code text NOT NULL UNIQUE,
  created_by uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.study_group_members (
  group_id uuid NOT NULL REFERENCES public.study_groups (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Member',
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE public.study_group_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.study_groups (id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(trim(title)) > 0 AND char_length(title) <= 160),
  due_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX study_group_members_user_idx ON public.study_group_members (user_id);
CREATE INDEX study_group_tasks_group_idx ON public.study_group_tasks (group_id, due_at);

CREATE OR REPLACE FUNCTION public.is_study_group_member(p_group_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.study_group_members
    WHERE group_id = p_group_id AND user_id = auth.uid()
  );
$$;

ALTER TABLE public.study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_group_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "study_groups_select_member"
  ON public.study_groups FOR SELECT TO authenticated
  USING (public.is_study_group_member(id));

CREATE POLICY "study_group_members_select"
  ON public.study_group_members FOR SELECT TO authenticated
  USING (public.is_study_group_member(group_id));

CREATE POLICY "study_group_tasks_select"
  ON public.study_group_tasks FOR SELECT TO authenticated
  USING (public.is_study_group_member(group_id));

CREATE POLICY "study_group_tasks_insert"
  ON public.study_group_tasks FOR INSERT TO authenticated
  WITH CHECK (
    public.is_study_group_member(group_id) AND created_by = auth.uid()
  );

CREATE POLICY "study_group_tasks_update_own"
  ON public.study_group_tasks FOR UPDATE TO authenticated
  USING (created_by = auth.uid() AND public.is_study_group_member(group_id))
  WITH CHECK (created_by = auth.uid() AND public.is_study_group_member(group_id));

CREATE POLICY "study_group_tasks_delete_own"
  ON public.study_group_tasks FOR DELETE TO authenticated
  USING (created_by = auth.uid() AND public.is_study_group_member(group_id));

REVOKE ALL ON TABLE public.study_groups FROM anon, authenticated;
REVOKE ALL ON TABLE public.study_group_members FROM anon, authenticated;
REVOKE ALL ON TABLE public.study_group_tasks FROM anon, authenticated;
GRANT SELECT ON TABLE public.study_groups TO authenticated;
GRANT SELECT ON TABLE public.study_group_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.study_group_tasks TO authenticated;

CREATE OR REPLACE FUNCTION public.create_study_group(p_name text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text;
  v_group public.study_groups%ROWTYPE;
  v_display text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF length(trim(p_name)) < 1 THEN
    RAISE EXCEPTION 'Name required';
  END IF;

  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  SELECT coalesce(nullif(trim(display_name), ''), 'Member')
    INTO v_display FROM public.profiles WHERE id = v_uid;

  INSERT INTO public.study_groups (name, invite_code, created_by)
  VALUES (trim(p_name), v_code, v_uid)
  RETURNING * INTO v_group;

  INSERT INTO public.study_group_members (group_id, user_id, display_name, role)
  VALUES (v_group.id, v_uid, v_display, 'owner');

  RETURN jsonb_build_object(
    'group', to_jsonb(v_group),
    'invite_code', v_code
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.join_study_group(p_invite_code text)
RETURNS public.study_groups
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_group public.study_groups%ROWTYPE;
  v_display text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_group
  FROM public.study_groups
  WHERE invite_code = upper(trim(p_invite_code));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  SELECT coalesce(nullif(trim(display_name), ''), 'Member')
    INTO v_display FROM public.profiles WHERE id = v_uid;

  INSERT INTO public.study_group_members (group_id, user_id, display_name, role)
  VALUES (v_group.id, v_uid, v_display, 'member')
  ON CONFLICT DO NOTHING;

  RETURN v_group;
END;
$$;

CREATE OR REPLACE FUNCTION public.list_my_study_groups()
RETURNS SETOF public.study_groups
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT g.*
  FROM public.study_groups g
  INNER JOIN public.study_group_members m ON m.group_id = g.id
  WHERE m.user_id = auth.uid()
  ORDER BY g.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.create_study_group(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.join_study_group(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_my_study_groups() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_study_group_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_study_group(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_study_group(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_study_groups() TO authenticated;

-- ---------------------------------------------------------------------------
-- Approve study plan → create personal tasks (never auto without approval)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.approve_study_plan(p_draft jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_task jsonb;
  v_title text;
  v_notes text;
  v_minutes integer;
  v_due timestamptz;
  v_day_offset integer := 0;
  v_created uuid[] := '{}';
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_draft IS NULL OR jsonb_typeof(p_draft -> 'tasks') <> 'array' THEN
    RAISE EXCEPTION 'Invalid draft';
  END IF;

  FOR v_task IN SELECT * FROM jsonb_array_elements(p_draft -> 'tasks')
  LOOP
    v_title := left(trim(coalesce(v_task ->> 'title', 'Study block')), 160);
    IF length(v_title) < 1 THEN
      CONTINUE;
    END IF;
    v_minutes := least(greatest(coalesce((v_task ->> 'estimated_minutes')::integer, 25), 5), 180);
    v_notes := left(coalesce(v_task ->> 'notes', '') ||
      CASE WHEN v_minutes > 0 THEN E'\n(~' || v_minutes || ' min)' ELSE '' END, 2000);
    v_due := (timezone('utc', now())::date + v_day_offset)::timestamp + interval '17 hours';
    v_day_offset := v_day_offset + 1;

    INSERT INTO public.tasks (user_id, title, notes, due_at, priority, status)
    VALUES (v_uid, v_title, nullif(trim(v_notes), ''), v_due, 'medium', 'open')
    RETURNING id INTO v_id;

    v_created := array_append(v_created, v_id);
  END LOOP;

  RETURN jsonb_build_object(
    'created_count', coalesce(array_length(v_created, 1), 0),
    'task_ids', to_jsonb(v_created),
    'plan_title', left(coalesce(p_draft ->> 'title', 'Study plan'), 120)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.approve_study_plan(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_study_plan(jsonb) TO authenticated;

COMMENT ON TABLE public.study_group_tasks IS
  'Shared titles and due dates only. Never store journal, mood, AI chat, or wellbeing here.';
