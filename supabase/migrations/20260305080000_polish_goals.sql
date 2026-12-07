-- Morrow Phase 6 — Polish + goals
-- Notification preference shape (documented), goals schema, account RPCs

-- ---------------------------------------------------------------------------
-- Goals (slices 11–12)
-- ---------------------------------------------------------------------------

CREATE TABLE public.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(trim(title)) > 0 AND char_length(title) <= 160),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  cadence text NOT NULL CHECK (cadence IN ('daily', 'weekly', 'monthly')),
  target_count integer NOT NULL DEFAULT 1 CHECK (target_count >= 1 AND target_count <= 100),
  reminder_enabled boolean NOT NULL DEFAULT false,
  reminder_time time,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX goals_user_active_idx ON public.goals (user_id, archived, cadence);

CREATE TABLE public.goal_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES public.goals (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  period_key text NOT NULL,
  progress integer NOT NULL DEFAULT 1 CHECK (progress >= 0),
  completed boolean NOT NULL DEFAULT false,
  xp_awarded integer NOT NULL DEFAULT 0,
  coins_awarded integer NOT NULL DEFAULT 0,
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (goal_id, period_key),
  UNIQUE (idempotency_key)
);

CREATE INDEX goal_completions_user_period_idx
  ON public.goal_completions (user_id, period_key);

CREATE TRIGGER goals_set_updated_at
  BEFORE UPDATE ON public.goals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER goal_completions_set_updated_at
  BEFORE UPDATE ON public.goal_completions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "goals_select_own" ON public.goals FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "goals_insert_own" ON public.goals FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "goals_update_own" ON public.goals FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "goals_delete_own" ON public.goals FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "goal_completions_select_own"
  ON public.goal_completions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Completions only via RPC
REVOKE ALL ON TABLE public.goals FROM anon, authenticated;
REVOKE ALL ON TABLE public.goal_completions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.goals TO authenticated;
GRANT SELECT ON TABLE public.goal_completions TO authenticated;

CREATE OR REPLACE FUNCTION public.goal_period_key(
  p_cadence text,
  p_at timestamptz DEFAULT now()
)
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
    RETURN to_char(v_date, 'YYYY-MM');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_goal(
  p_goal_id uuid,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_goal public.goals%ROWTYPE;
  v_period text;
  v_key text;
  v_row public.goal_completions%ROWTYPE;
  v_xp integer;
  v_coins integer;
  v_reward jsonb := '{}'::jsonb;
  v_now_complete boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_goal
  FROM public.goals
  WHERE id = p_goal_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Goal not found';
  END IF;

  IF v_goal.archived THEN
    RAISE EXCEPTION 'Goal is archived';
  END IF;

  v_period := public.goal_period_key(v_goal.cadence);
  v_key := coalesce(
    nullif(trim(p_idempotency_key), ''),
    'goal:' || p_goal_id::text || ':' || v_period
  );

  SELECT * INTO v_row
  FROM public.goal_completions
  WHERE goal_id = p_goal_id AND period_key = v_period;

  IF FOUND AND v_row.completed THEN
    RETURN jsonb_build_object(
      'duplicate', true,
      'goal_id', p_goal_id,
      'period_key', v_period,
      'progress', v_row.progress,
      'completed', true,
      'xp_awarded', v_row.xp_awarded,
      'coins_awarded', v_row.coins_awarded
    );
  END IF;

  IF FOUND THEN
    UPDATE public.goal_completions
    SET
      progress = least(progress + 1, v_goal.target_count),
      updated_at = now()
    WHERE id = v_row.id
    RETURNING * INTO v_row;
  ELSE
    INSERT INTO public.goal_completions (
      goal_id, user_id, period_key, progress, completed, idempotency_key
    )
    VALUES (p_goal_id, v_uid, v_period, 1, false, v_key)
    ON CONFLICT (goal_id, period_key) DO UPDATE
      SET progress = least(public.goal_completions.progress + 1, v_goal.target_count),
          updated_at = now()
    RETURNING * INTO v_row;
  END IF;

  IF v_row.progress >= v_goal.target_count AND NOT v_row.completed THEN
    v_xp := CASE v_goal.cadence
      WHEN 'daily' THEN 15
      WHEN 'weekly' THEN 40
      ELSE 70
    END;
    v_coins := CASE v_goal.cadence
      WHEN 'daily' THEN 8
      WHEN 'weekly' THEN 20
      ELSE 35
    END;

    v_reward := public.award_activity_reward(
      'goal_complete',
      p_goal_id::text,
      v_xp,
      v_coins,
      v_key,
      jsonb_build_object(
        'goal_id', p_goal_id,
        'period_key', v_period,
        'cadence', v_goal.cadence,
        'skill_type', 'balance',
        'skill_xp', v_xp
      )
    );

    IF coalesce((v_reward ->> 'duplicate')::boolean, false) THEN
      v_xp := coalesce((v_reward ->> 'xp_delta')::integer, v_xp);
      v_coins := coalesce((v_reward ->> 'coin_delta')::integer, v_coins);
    END IF;

    UPDATE public.goal_completions
    SET
      completed = true,
      xp_awarded = v_xp,
      coins_awarded = v_coins,
      idempotency_key = v_key,
      updated_at = now()
    WHERE id = v_row.id
    RETURNING * INTO v_row;

    v_now_complete := true;
  END IF;

  RETURN jsonb_build_object(
    'duplicate', false,
    'goal_id', p_goal_id,
    'period_key', v_period,
    'progress', v_row.progress,
    'target_count', v_goal.target_count,
    'completed', v_row.completed,
    'just_completed', v_now_complete,
    'xp_awarded', v_row.xp_awarded,
    'coins_awarded', v_row.coins_awarded,
    'level', v_reward -> 'level',
    'total_xp', v_reward -> 'total_xp',
    'coins', v_reward -> 'coins'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.complete_goal(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_goal(uuid, text) TO authenticated;

-- Calendar helper: day status for a user/month
CREATE OR REPLACE FUNCTION public.goal_day_statuses(
  p_month_start date
)
RETURNS TABLE (
  day date,
  status text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_end date;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  v_end := (date_trunc('month', p_month_start) + interval '1 month' - interval '1 day')::date;

  RETURN QUERY
  WITH days AS (
    SELECT generate_series(p_month_start, v_end, '1 day'::interval)::date AS day
  ),
  daily_goals AS (
    SELECT id, target_count
    FROM public.goals
    WHERE user_id = v_uid AND archived = false AND cadence = 'daily'
  ),
  day_prog AS (
    SELECT
      d.day,
      count(dg.id)::integer AS goal_count,
      count(gc.id) FILTER (WHERE gc.completed)::integer AS completed_count,
      coalesce(sum(gc.progress), 0)::integer AS progress_sum,
      coalesce(sum(dg.target_count), 0)::integer AS target_sum
    FROM days d
    LEFT JOIN daily_goals dg ON true
    LEFT JOIN public.goal_completions gc
      ON gc.goal_id = dg.id
     AND gc.user_id = v_uid
     AND gc.period_key = to_char(d.day, 'YYYY-MM-DD')
    GROUP BY d.day
  )
  SELECT
    dp.day,
    CASE
      WHEN dp.goal_count = 0 THEN 'neutral'
      WHEN dp.completed_count = dp.goal_count THEN 'green'
      WHEN dp.progress_sum > 0 THEN 'yellow'
      ELSE 'red'
    END AS status
  FROM day_prog dp
  ORDER BY dp.day;
END;
$$;

REVOKE ALL ON FUNCTION public.goal_day_statuses(date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.goal_day_statuses(date) TO authenticated;

-- ---------------------------------------------------------------------------
-- Account: export snapshot helper + soft delete of owned data
-- Auth user deletion is performed by Edge Function with service role.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.export_own_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT jsonb_build_object(
    'exported_at', now(),
    'profile', (SELECT to_jsonb(p) FROM public.profiles p WHERE p.id = v_uid),
    'player_progress', (SELECT to_jsonb(pp) FROM public.player_progress pp WHERE pp.user_id = v_uid),
    'companion_profile', (SELECT to_jsonb(c) FROM public.companion_profiles c WHERE c.user_id = v_uid),
    'subjects', coalesce((SELECT jsonb_agg(s) FROM public.subjects s WHERE s.user_id = v_uid), '[]'::jsonb),
    'tasks', coalesce((SELECT jsonb_agg(t) FROM public.tasks t WHERE t.user_id = v_uid), '[]'::jsonb),
    'habits', coalesce((SELECT jsonb_agg(h) FROM public.habits h WHERE h.user_id = v_uid), '[]'::jsonb),
    'habit_completions', coalesce((SELECT jsonb_agg(hc) FROM public.habit_completions hc WHERE hc.user_id = v_uid), '[]'::jsonb),
    'focus_sessions', coalesce((SELECT jsonb_agg(f) FROM public.focus_sessions f WHERE f.user_id = v_uid), '[]'::jsonb),
    'goals', coalesce((SELECT jsonb_agg(g) FROM public.goals g WHERE g.user_id = v_uid), '[]'::jsonb),
    'goal_completions', coalesce((SELECT jsonb_agg(gc) FROM public.goal_completions gc WHERE gc.user_id = v_uid), '[]'::jsonb),
    'wellbeing_entries', coalesce((SELECT jsonb_agg(w) FROM public.wellbeing_entries w WHERE w.user_id = v_uid), '[]'::jsonb),
    'journal_entries', coalesce((SELECT jsonb_agg(j) FROM public.journal_entries j WHERE j.user_id = v_uid), '[]'::jsonb),
    'conversations', coalesce((SELECT jsonb_agg(c) FROM public.conversations c WHERE c.user_id = v_uid), '[]'::jsonb),
    'messages', coalesce((SELECT jsonb_agg(m) FROM public.messages m WHERE m.user_id = v_uid), '[]'::jsonb),
    'companion_memories', coalesce((SELECT jsonb_agg(cm) FROM public.companion_memories cm WHERE cm.user_id = v_uid), '[]'::jsonb),
    'inventory', coalesce((SELECT jsonb_agg(i) FROM public.inventory i WHERE i.user_id = v_uid), '[]'::jsonb),
    'transactions', coalesce((SELECT jsonb_agg(tx) FROM public.transactions tx WHERE tx.user_id = v_uid), '[]'::jsonb),
    'user_achievements', coalesce((SELECT jsonb_agg(ua) FROM public.user_achievements ua WHERE ua.user_id = v_uid), '[]'::jsonb),
    'user_challenge_progress', coalesce((SELECT jsonb_agg(uc) FROM public.user_challenge_progress uc WHERE uc.user_id = v_uid), '[]'::jsonb),
    'world_state', (SELECT to_jsonb(ws) FROM public.user_world_state ws WHERE ws.user_id = v_uid)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_own_app_data()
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

  -- Cascades from profiles/auth cover most; explicit cleanup for clarity
  DELETE FROM public.profiles WHERE id = v_uid;
END;
$$;

REVOKE ALL ON FUNCTION public.export_own_data() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_own_app_data() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.export_own_data() TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_own_app_data() TO authenticated;

-- Update notification preference default documentation (merge-friendly)
COMMENT ON COLUMN public.profiles.notification_preferences IS
  'JSON flags: reminders, dailyDigest, companionNudges, assignments, habits, goals, study, eveningReflection, challenges. Neutral copy only; never include journal/mood text.';
