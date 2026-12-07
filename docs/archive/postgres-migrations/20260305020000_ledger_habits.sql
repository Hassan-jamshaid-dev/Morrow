-- Morrow Phase 2 — Minimal ledger + habits (slices 9 + reward of 15)
-- award_activity_reward is the only client-callable path that mutates XP/coins.

-- ---------------------------------------------------------------------------
-- Ledger
-- ---------------------------------------------------------------------------

CREATE TABLE public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  activity_id text,
  xp_delta integer NOT NULL DEFAULT 0,
  coin_delta integer NOT NULL DEFAULT 0,
  idempotency_key text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT transactions_idempotency_key_unique UNIQUE (idempotency_key)
);

CREATE INDEX transactions_user_id_idx ON public.transactions (user_id);
CREATE INDEX transactions_user_created_idx ON public.transactions (user_id, created_at DESC);

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "transactions_select_own"
  ON public.transactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- No INSERT/UPDATE/DELETE policies for clients — writes only via SECURITY DEFINER RPCs.
REVOKE ALL ON TABLE public.transactions FROM anon, authenticated;
GRANT SELECT ON TABLE public.transactions TO authenticated;

-- Level curve: XP needed to advance from level L is (100 + 25 * (L - 1))
CREATE OR REPLACE FUNCTION public.xp_to_reach_level(p_level integer)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_level <= 1 THEN 0
    ELSE (
      SELECT coalesce(sum(100 + 25 * (lvl - 1)), 0)::integer
      FROM generate_series(1, p_level - 1) AS lvl
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.level_from_total_xp(p_total_xp integer)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_level integer := 1;
  v_needed integer;
BEGIN
  LOOP
    v_needed := 100 + 25 * (v_level - 1);
    IF p_total_xp < public.xp_to_reach_level(v_level + 1) THEN
      RETURN v_level;
    END IF;
    v_level := v_level + 1;
    IF v_level > 500 THEN
      RETURN v_level;
    END IF;
  END LOOP;
END;
$$;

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
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_idempotency_key IS NULL OR length(trim(p_idempotency_key)) = 0 THEN
    RAISE EXCEPTION 'Idempotency key required';
  END IF;

  SELECT * INTO v_existing
  FROM public.transactions
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    SELECT * INTO v_progress FROM public.player_progress WHERE user_id = v_uid;
    RETURN jsonb_build_object(
      'duplicate', true,
      'transaction_id', v_existing.id,
      'xp_delta', v_existing.xp_delta,
      'coin_delta', v_existing.coin_delta,
      'level', v_progress.level,
      'total_xp', v_progress.total_xp,
      'coins', v_progress.coins
    );
  END IF;

  INSERT INTO public.transactions (
    user_id, activity_type, activity_id, xp_delta, coin_delta, idempotency_key, metadata
  )
  VALUES (
    v_uid, p_activity_type, p_activity_id, v_xp, v_coins, p_idempotency_key, coalesce(p_metadata, '{}'::jsonb)
  )
  RETURNING * INTO v_tx;

  UPDATE public.player_progress
  SET
    total_xp = total_xp + v_xp,
    coins = coins + v_coins,
    level = public.level_from_total_xp(total_xp + v_xp),
    updated_at = now()
  WHERE user_id = v_uid
  RETURNING * INTO v_progress;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player progress not found';
  END IF;

  RETURN jsonb_build_object(
    'duplicate', false,
    'transaction_id', v_tx.id,
    'xp_delta', v_xp,
    'coin_delta', v_coins,
    'level', v_progress.level,
    'total_xp', v_progress.total_xp,
    'coins', v_progress.coins
  );
END;
$$;

REVOKE ALL ON FUNCTION public.award_activity_reward(text, text, integer, integer, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.award_activity_reward(text, text, integer, integer, text, jsonb) TO authenticated;

-- ---------------------------------------------------------------------------
-- Habits
-- ---------------------------------------------------------------------------

CREATE TABLE public.habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(trim(title)) > 0),
  category text NOT NULL DEFAULT 'general',
  frequency text NOT NULL DEFAULT 'daily'
    CHECK (frequency IN ('daily', 'weekdays', 'weekly', 'custom')),
  -- For weekly/custom: 0=Sun .. 6=Sat
  schedule_days integer[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}',
  difficulty text NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard')),
  reminder_time time,
  is_paused boolean NOT NULL DEFAULT false,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.habit_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id uuid NOT NULL REFERENCES public.habits (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  completion_date date NOT NULL,
  idempotency_key text NOT NULL,
  xp_awarded integer NOT NULL DEFAULT 0,
  coins_awarded integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT habit_completions_unique_day UNIQUE (habit_id, completion_date),
  CONSTRAINT habit_completions_idempotency_unique UNIQUE (idempotency_key)
);

CREATE INDEX habits_user_id_idx ON public.habits (user_id);
CREATE INDEX habit_completions_user_id_idx ON public.habit_completions (user_id);
CREATE INDEX habit_completions_habit_date_idx ON public.habit_completions (habit_id, completion_date DESC);

CREATE TRIGGER habits_set_updated_at
  BEFORE UPDATE ON public.habits
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "habits_select_own"
  ON public.habits FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "habits_insert_own"
  ON public.habits FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "habits_update_own"
  ON public.habits FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "habits_delete_own"
  ON public.habits FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Completions: SELECT only for clients. Inserts via complete_habit RPC only.
CREATE POLICY "habit_completions_select_own"
  ON public.habit_completions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON TABLE public.habit_completions FROM anon, authenticated;
GRANT SELECT ON TABLE public.habit_completions TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.habits TO authenticated;

CREATE OR REPLACE FUNCTION public.habit_reward_for_difficulty(p_difficulty text)
RETURNS TABLE (xp integer, coins integer)
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_difficulty
    WHEN 'easy' THEN 10
    WHEN 'hard' THEN 35
    ELSE 20
  END,
  CASE p_difficulty
    WHEN 'easy' THEN 5
    WHEN 'hard' THEN 15
    ELSE 10
  END;
$$;

CREATE OR REPLACE FUNCTION public.habit_is_scheduled_on(
  p_frequency text,
  p_schedule_days integer[],
  p_date date
)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_dow integer := extract(dow FROM p_date)::integer;
BEGIN
  IF p_frequency = 'daily' THEN
    RETURN true;
  END IF;
  IF p_frequency = 'weekdays' THEN
    RETURN v_dow BETWEEN 1 AND 5;
  END IF;
  -- weekly / custom
  RETURN v_dow = ANY (coalesce(p_schedule_days, '{}'));
END;
$$;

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
  v_key text;
  v_xp integer;
  v_coins integer;
  v_reward jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_habit
  FROM public.habits
  WHERE id = p_habit_id AND user_id = v_uid;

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

  -- Serialize completions per habit to avoid double awards under concurrency.
  PERFORM 1 FROM public.habits WHERE id = p_habit_id FOR UPDATE;

  SELECT * INTO v_existing
  FROM public.habit_completions
  WHERE habit_id = p_habit_id AND completion_date = p_completion_date;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'duplicate', true,
      'completion_id', v_existing.id,
      'xp_awarded', v_existing.xp_awarded,
      'coins_awarded', v_existing.coins_awarded,
      'completion_date', v_existing.completion_date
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
      'difficulty', v_habit.difficulty
    )
  );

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
  END IF;

  RETURN jsonb_build_object(
    'duplicate', coalesce((v_reward ->> 'duplicate')::boolean, false),
    'completion_id', v_existing.id,
    'xp_awarded', v_xp,
    'coins_awarded', v_coins,
    'completion_date', p_completion_date,
    'level', v_reward -> 'level',
    'total_xp', v_reward -> 'total_xp',
    'coins', v_reward -> 'coins'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.complete_habit(uuid, date, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_habit(uuid, date, text) TO authenticated;
