-- Morrow Phase 3 — Game engine
-- skills, hardened award_activity_reward, shop, inventory, purchase/equip

-- ---------------------------------------------------------------------------
-- Skills (separate from player XP)
-- ---------------------------------------------------------------------------

CREATE TABLE public.skills (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  skill_type text NOT NULL
    CHECK (skill_type IN ('knowledge', 'focus', 'balance', 'personal_growth')),
  xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level integer NOT NULL DEFAULT 1 CHECK (level >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, skill_type)
);

CREATE INDEX skills_user_id_idx ON public.skills (user_id);

CREATE TRIGGER skills_set_updated_at
  BEFORE UPDATE ON public.skills
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "skills_select_own"
  ON public.skills FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON TABLE public.skills FROM anon, authenticated;
GRANT SELECT ON TABLE public.skills TO authenticated;

CREATE OR REPLACE FUNCTION public.ensure_user_skills(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.skills (user_id, skill_type)
  VALUES
    (p_user_id, 'knowledge'),
    (p_user_id, 'focus'),
    (p_user_id, 'balance'),
    (p_user_id, 'personal_growth')
  ON CONFLICT (user_id, skill_type) DO NOTHING;
END;
$$;

-- Backfill existing users
INSERT INTO public.skills (user_id, skill_type)
SELECT u.id, s.skill_type
FROM auth.users u
CROSS JOIN (
  VALUES
    ('knowledge'),
    ('focus'),
    ('balance'),
    ('personal_growth')
) AS s(skill_type)
ON CONFLICT (user_id, skill_type) DO NOTHING;

-- Extend signup trigger to seed skills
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

  RETURN NEW;
END;
$$;

-- Canonical level-from-XP (cumulative thresholds)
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

CREATE OR REPLACE FUNCTION public.skill_type_for_activity(p_activity_type text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_activity_type
    WHEN 'habit_complete' THEN 'personal_growth'
    WHEN 'focus_complete' THEN 'focus'
    WHEN 'task_complete' THEN 'knowledge'
    ELSE 'balance'
  END;
$$;

-- Hardened award: row lock + unique conflict returns original result; updates skill XP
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
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_idempotency_key IS NULL OR length(trim(p_idempotency_key)) = 0 THEN
    RAISE EXCEPTION 'Idempotency key required';
  END IF;

  PERFORM public.ensure_user_skills(v_uid);

  -- Serialize per-user reward writes
  SELECT * INTO v_progress
  FROM public.player_progress
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player progress not found';
  END IF;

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

  RETURN jsonb_build_object(
    'duplicate', false,
    'transaction_id', v_tx.id,
    'xp_delta', v_xp,
    'coin_delta', v_coins,
    'level', v_progress.level,
    'total_xp', v_progress.total_xp,
    'coins', v_progress.coins,
    'skill_type', v_skill,
    'skill_xp_delta', v_skill_xp
  );
END;
$$;

-- Hardened complete_habit: duplicate returns original awards from completion row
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

  -- If award was a duplicate (race), use original deltas from the ledger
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
    'skill_xp_delta', v_reward -> 'skill_xp_delta'
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- Shop + inventory
-- ---------------------------------------------------------------------------

CREATE TABLE public.shop_items (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL
    CHECK (category IN ('featured', 'outfit', 'accessory', 'environment')),
  equip_slot text NOT NULL
    CHECK (equip_slot IN ('outfit', 'accessory', 'background')),
  price_coins integer NOT NULL CHECK (price_coins >= 0),
  is_available boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  accent_color text NOT NULL DEFAULT '#B8A6D9',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.inventory (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  item_id text NOT NULL REFERENCES public.shop_items (id) ON DELETE CASCADE,
  acquired_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);

CREATE INDEX inventory_user_id_idx ON public.inventory (user_id);

ALTER TABLE public.shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "shop_items_select_available"
  ON public.shop_items FOR SELECT TO authenticated
  USING (is_available = true);

CREATE POLICY "inventory_select_own"
  ON public.inventory FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE ALL ON TABLE public.shop_items FROM anon, authenticated;
GRANT SELECT ON TABLE public.shop_items TO authenticated;

REVOKE ALL ON TABLE public.inventory FROM anon, authenticated;
GRANT SELECT ON TABLE public.inventory TO authenticated;

INSERT INTO public.shop_items (
  id, name, description, category, equip_slot, price_coins, sort_order, accent_color
) VALUES
  ('basic_hat', 'Basic Hat', 'A soft felt hat for hatchling adventures.', 'accessory', 'accessory', 100, 10, '#D9A77E'),
  ('scarf', 'Cozy Scarf', 'Dream-lavender wrap for chilly study nights.', 'accessory', 'accessory', 150, 20, '#B8A6D9'),
  ('glasses', 'Scholar Glasses', 'Clear lenses for focused reading.', 'accessory', 'accessory', 200, 30, '#8C9FC5'),
  ('special_outfit', 'Special Outfit', 'A starry cloak for your owl companion.', 'outfit', 'outfit', 300, 40, '#B8A6D9'),
  ('room_background', 'Room Background', 'Warm ivory nest with soft sand shelves.', 'environment', 'background', 400, 50, '#EAE3D8'),
  ('special_environment', 'Special Environment', 'Floating island vista behind your owl.', 'environment', 'background', 700, 60, '#A9B99A'),
  ('featured_starter_bundle_note', 'Featured: Star Cloak', 'Highlighted outfit — same as Special Outfit.', 'featured', 'outfit', 300, 1, '#B8A6D9')
ON CONFLICT (id) DO NOTHING;

-- Map featured note to same equip as special_outfit via purchase of featured item id
-- Actually featured_starter_bundle_note is a separate item that equips outfit slot - OK as its own inventory item.
-- Better: featured is special_outfit itself also listed as featured. Replace featured row:
DELETE FROM public.shop_items WHERE id = 'featured_starter_bundle_note';

UPDATE public.shop_items
SET category = 'featured', sort_order = 1
WHERE id = 'special_outfit';

-- Keep special_outfit also browsable under outfits — use a view-friendly approach:
-- Re-insert special_outfit under outfit category by having category 'featured' only for home featured,
-- and add category multi isn't supported. App filters: featured = category featured OR sort_order low;
-- Simpler seed: special_outfit is category 'outfit', and app Featured section shows lowest sort_order items.
UPDATE public.shop_items SET category = 'outfit', sort_order = 5 WHERE id = 'special_outfit';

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
    -- Purchase already paid; ensure inventory row exists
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

  RETURN jsonb_build_object(
    'duplicate', false,
    'item_id', p_item_id,
    'transaction_id', v_tx_id,
    'coins_spent', v_item.price_coins,
    'coins', v_progress.coins,
    'owned', true
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.equip_item(p_item_id text)
RETURNS public.companion_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_item public.shop_items%ROWTYPE;
  v_companion public.companion_profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.inventory WHERE user_id = v_uid AND item_id = p_item_id
  ) THEN
    RAISE EXCEPTION 'Item not owned';
  END IF;

  SELECT * INTO v_item FROM public.shop_items WHERE id = p_item_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item not found';
  END IF;

  IF v_item.equip_slot = 'background' THEN
    UPDATE public.companion_profiles
    SET equipped_background_id = p_item_id, updated_at = now()
    WHERE user_id = v_uid
    RETURNING * INTO v_companion;
  ELSE
    -- outfit + accessory share outfit slot for Phase 3 simplicity
    UPDATE public.companion_profiles
    SET equipped_outfit_id = p_item_id, updated_at = now()
    WHERE user_id = v_uid
    RETURNING * INTO v_companion;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Companion profile not found';
  END IF;

  RETURN v_companion;
END;
$$;

CREATE OR REPLACE FUNCTION public.unequip_slot(p_slot text)
RETURNS public.companion_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_companion public.companion_profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_slot = 'background' THEN
    UPDATE public.companion_profiles
    SET equipped_background_id = NULL, updated_at = now()
    WHERE user_id = v_uid
    RETURNING * INTO v_companion;
  ELSE
    UPDATE public.companion_profiles
    SET equipped_outfit_id = NULL, updated_at = now()
    WHERE user_id = v_uid
    RETURNING * INTO v_companion;
  END IF;

  RETURN v_companion;
END;
$$;

-- Clients must not mint XP/coins directly — only via habit/focus (and later goal) RPCs.
REVOKE ALL ON FUNCTION public.award_activity_reward(text, text, integer, integer, text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.award_activity_reward(text, text, integer, integer, text, jsonb) FROM anon, authenticated;

REVOKE ALL ON FUNCTION public.purchase_shop_item(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.equip_item(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.unequip_slot(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ensure_user_skills(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.purchase_shop_item(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.equip_item(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unequip_slot(text) TO authenticated;

-- Focus finish: award focus skill XP; duplicates return original session awards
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
    'coins', v_reward -> 'coins',
    'skill_type', v_reward -> 'skill_type',
    'skill_xp_delta', v_reward -> 'skill_xp_delta'
  );
END;
$$;
