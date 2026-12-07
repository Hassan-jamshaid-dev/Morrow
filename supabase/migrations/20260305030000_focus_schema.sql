-- Morrow Phase 2 — Focus sessions + RPCs (slice 13)

CREATE TABLE public.focus_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  subject_id uuid REFERENCES public.subjects (id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'completed', 'cancelled')),
  planned_seconds integer NOT NULL CHECK (planned_seconds > 0 AND planned_seconds <= 14400),
  started_at timestamptz NOT NULL DEFAULT now(),
  paused_at timestamptz,
  accumulated_pause_seconds integer NOT NULL DEFAULT 0 CHECK (accumulated_pause_seconds >= 0),
  ended_at timestamptz,
  elapsed_seconds integer,
  xp_awarded integer NOT NULL DEFAULT 0,
  coins_awarded integer NOT NULL DEFAULT 0,
  idempotency_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT focus_sessions_idempotency_unique UNIQUE (idempotency_key)
);

CREATE INDEX focus_sessions_user_id_idx ON public.focus_sessions (user_id);
CREATE INDEX focus_sessions_user_status_idx ON public.focus_sessions (user_id, status);
CREATE INDEX focus_sessions_user_started_idx ON public.focus_sessions (user_id, started_at DESC);

CREATE TRIGGER focus_sessions_set_updated_at
  BEFORE UPDATE ON public.focus_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "focus_sessions_select_own"
  ON public.focus_sessions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Mutations via RPCs only (pause/resume still go through RPC helpers below).
REVOKE ALL ON TABLE public.focus_sessions FROM anon, authenticated;
GRANT SELECT ON TABLE public.focus_sessions TO authenticated;

-- Fix level calculation: cumulative XP thresholds
CREATE OR REPLACE FUNCTION public.level_from_total_xp(p_total_xp integer)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_level integer := 1;
  v_cumulative integer := 0;
  v_needed integer;
  v_xp integer := greatest(coalesce(p_total_xp, 0), 0);
BEGIN
  LOOP
    v_needed := 100 + 25 * (v_level - 1);
    IF v_xp < v_cumulative + v_needed THEN
      RETURN v_level;
    END IF;
    v_cumulative := v_cumulative + v_needed;
    v_level := v_level + 1;
    IF v_level >= 500 THEN
      RETURN 500;
    END IF;
  END LOOP;
END;
$$;

-- Focus rewards: 1 XP / min, 1 coin / 2 min, capped at planned duration, partial OK.
CREATE OR REPLACE FUNCTION public.focus_reward_for_elapsed(
  p_elapsed_seconds integer,
  p_planned_seconds integer
)
RETURNS TABLE (xp integer, coins integer)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_effective integer;
  v_minutes integer;
BEGIN
  v_effective := least(
    greatest(coalesce(p_elapsed_seconds, 0), 0),
    greatest(coalesce(p_planned_seconds, 0), 0)
  );
  -- Require at least 60s for any reward (partial credit, no penalty).
  IF v_effective < 60 THEN
    xp := 0;
    coins := 0;
    RETURN NEXT;
    RETURN;
  END IF;

  v_minutes := v_effective / 60;
  xp := least(v_minutes, 120); -- hard cap 120 XP per session
  coins := least(v_minutes / 2, 60);
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION public.focus_elapsed_seconds(p_session public.focus_sessions)
RETURNS integer
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_end timestamptz;
  v_raw integer;
BEGIN
  IF p_session.status = 'paused' AND p_session.paused_at IS NOT NULL THEN
    v_end := p_session.paused_at;
  ELSIF p_session.ended_at IS NOT NULL THEN
    v_end := p_session.ended_at;
  ELSE
    v_end := now();
  END IF;

  v_raw := greatest(
    floor(extract(epoch FROM (v_end - p_session.started_at)))::integer
      - coalesce(p_session.accumulated_pause_seconds, 0),
    0
  );
  RETURN least(v_raw, p_session.planned_seconds);
END;
$$;

CREATE OR REPLACE FUNCTION public.start_focus_session(
  p_planned_seconds integer,
  p_subject_id uuid DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS public.focus_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_active public.focus_sessions%ROWTYPE;
  v_session public.focus_sessions%ROWTYPE;
  v_key text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_planned_seconds IS NULL OR p_planned_seconds < 60 OR p_planned_seconds > 14400 THEN
    RAISE EXCEPTION 'planned_seconds must be between 60 and 14400';
  END IF;

  IF p_subject_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.subjects s
      WHERE s.id = p_subject_id AND s.user_id = v_uid
    ) THEN
      RAISE EXCEPTION 'Subject not found';
    END IF;
  END IF;

  -- Reconcile: return existing active/paused session instead of creating another.
  SELECT * INTO v_active
  FROM public.focus_sessions
  WHERE user_id = v_uid AND status IN ('active', 'paused')
  ORDER BY started_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN v_active;
  END IF;

  v_key := nullif(trim(p_idempotency_key), '');

  IF v_key IS NOT NULL THEN
    SELECT * INTO v_session
    FROM public.focus_sessions
    WHERE idempotency_key = v_key AND user_id = v_uid;

    IF FOUND THEN
      RETURN v_session;
    END IF;
  END IF;

  INSERT INTO public.focus_sessions (
    user_id, subject_id, status, planned_seconds, started_at, idempotency_key
  )
  VALUES (
    v_uid, p_subject_id, 'active', p_planned_seconds, now(), v_key
  )
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;

CREATE OR REPLACE FUNCTION public.pause_focus_session(p_session_id uuid)
RETURNS public.focus_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_session public.focus_sessions%ROWTYPE;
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

  IF v_session.status <> 'active' THEN
    RETURN v_session;
  END IF;

  UPDATE public.focus_sessions
  SET status = 'paused', paused_at = now(), updated_at = now()
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;

CREATE OR REPLACE FUNCTION public.resume_focus_session(p_session_id uuid)
RETURNS public.focus_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_session public.focus_sessions%ROWTYPE;
  v_pause_extra integer := 0;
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

  IF v_session.status <> 'paused' THEN
    RETURN v_session;
  END IF;

  IF v_session.paused_at IS NOT NULL THEN
    v_pause_extra := greatest(
      floor(extract(epoch FROM (now() - v_session.paused_at)))::integer,
      0
    );
  END IF;

  UPDATE public.focus_sessions
  SET
    status = 'active',
    accumulated_pause_seconds = accumulated_pause_seconds + v_pause_extra,
    paused_at = NULL,
    updated_at = now()
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  RETURN v_session;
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

  -- Fold outstanding pause into accumulated, then measure against now().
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
        'planned_seconds', v_session.planned_seconds
      )
    );
  ELSE
    v_reward := jsonb_build_object(
      'duplicate', false,
      'xp_delta', 0,
      'coin_delta', 0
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

  RETURN jsonb_build_object(
    'duplicate', coalesce((v_reward ->> 'duplicate')::boolean, false),
    'session_id', v_session.id,
    'status', v_session.status,
    'elapsed_seconds', v_elapsed,
    'xp_awarded', v_xp,
    'coins_awarded', v_coins,
    'level', v_reward -> 'level',
    'total_xp', v_reward -> 'total_xp',
    'coins', v_reward -> 'coins'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_focus_session(p_session_id uuid)
RETURNS public.focus_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_session public.focus_sessions%ROWTYPE;
  v_elapsed integer;
  v_pause_extra integer := 0;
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
    RETURN v_session;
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

  UPDATE public.focus_sessions
  SET
    status = 'cancelled',
    ended_at = now(),
    elapsed_seconds = v_elapsed,
    accumulated_pause_seconds = v_session.accumulated_pause_seconds,
    paused_at = NULL,
    xp_awarded = 0,
    coins_awarded = 0,
    updated_at = now()
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;

REVOKE ALL ON FUNCTION public.start_focus_session(integer, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.pause_focus_session(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.resume_focus_session(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.finish_focus_session(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_focus_session(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.start_focus_session(integer, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pause_focus_session(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resume_focus_session(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.finish_focus_session(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_focus_session(uuid) TO authenticated;
