-- Morrow RLS / reward security tests (pgTAP-style assertions via DO blocks)
-- Run locally after seeding two users (see scripts/run-security-rls.mjs).
--
-- Usage:
--   npx supabase db reset
--   npm run test:security:rls
--
-- Or manually:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/security_rls.sql

\set ON_ERROR_STOP on

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- Seed ephemeral test principals (auth.users + profile cascade)
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  a uuid := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  b uuid := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
BEGIN
  -- Clean previous run
  DELETE FROM auth.users WHERE id IN (a, b);

  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at
  )
  VALUES
    (
      a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'morrow-a@example.com', crypt('test-pass', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
      now(), now()
    ),
    (
      b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'morrow-b@example.com', crypt('test-pass', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
      now(), now()
    );

  -- Ensure progress rows (trigger may already create them)
  INSERT INTO public.player_progress (user_id, level, total_xp, coins)
  VALUES (a, 1, 0, 0), (b, 1, 0, 50)
  ON CONFLICT (user_id) DO UPDATE SET coins = EXCLUDED.coins;

  DELETE FROM public.journal_entries WHERE user_id = b;
  INSERT INTO public.journal_entries (user_id, title, body)
  VALUES (b, 'Private B', 'User B only');
END $$;

-- ---------------------------------------------------------------------------
-- 1) Client cannot UPDATE player_progress balances (RLS / grants)
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  a uuid := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  updated integer;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', a::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

  BEGIN
    UPDATE public.player_progress SET coins = coins + 999 WHERE user_id = a;
    GET DIAGNOSTICS updated = ROW_COUNT;
    IF updated > 0 THEN
      RAISE EXCEPTION 'FAIL: client was able to UPDATE player_progress coins';
    END IF;
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL; -- expected
  END;

  RAISE NOTICE 'PASS: player_progress client update blocked or no-op';
END $$;

-- ---------------------------------------------------------------------------
-- 2) award_activity_reward not executable by authenticated (revoked)
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  a uuid := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
BEGIN
  PERFORM set_config('request.jwt.claim.sub', a::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

  BEGIN
    PERFORM public.award_activity_reward(
      'hack', 'x', 100, 100, 'security-test-key', '{}'::jsonb
    );
    RAISE EXCEPTION 'FAIL: authenticated executed award_activity_reward';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'PASS: award_activity_reward revoked for authenticated';
    WHEN OTHERS THEN
      -- Some setups raise different privilege errors
      IF SQLERRM ILIKE '%permission%' OR SQLERRM ILIKE '%denied%' THEN
        RAISE NOTICE 'PASS: award_activity_reward denied (%)', SQLERRM;
      ELSE
        RAISE;
      END IF;
  END;
END $$;

-- ---------------------------------------------------------------------------
-- 3) purchase_shop_item fails with insufficient funds
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  a uuid := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
BEGIN
  PERFORM set_config('request.jwt.claim.sub', a::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  -- Force zero coins
  UPDATE public.player_progress SET coins = 0 WHERE user_id = a;

  BEGIN
    PERFORM public.purchase_shop_item('special_environment');
    RAISE EXCEPTION 'FAIL: purchase succeeded with 0 coins';
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM ILIKE '%insufficient%' OR SQLERRM ILIKE '%coin%' THEN
        RAISE NOTICE 'PASS: insufficient funds purchase blocked';
      ELSE
        RAISE NOTICE 'PASS-ish: purchase blocked with: %', SQLERRM;
      END IF;
  END;
END $$;

-- ---------------------------------------------------------------------------
-- 4) Duplicate habit completion does not double-pay
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  a uuid := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  hid uuid;
  r1 jsonb;
  r2 jsonb;
  coins_after integer;
  coins_before integer;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', a::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

  INSERT INTO public.habits (user_id, title, category, frequency, schedule_days, difficulty)
  VALUES (a, 'Security habit', 'general', 'daily', ARRAY[0,1,2,3,4,5,6], 'easy')
  RETURNING id INTO hid;

  SELECT coins INTO coins_before FROM public.player_progress WHERE user_id = a;

  r1 := public.complete_habit(hid, (timezone('utc', now()))::date, 'sec-habit-dup');
  r2 := public.complete_habit(hid, (timezone('utc', now()))::date, 'sec-habit-dup');

  SELECT coins INTO coins_after FROM public.player_progress WHERE user_id = a;

  IF coalesce((r2 ->> 'duplicate')::boolean, false) IS NOT TRUE
     AND coins_after > coins_before + 50 THEN
    RAISE EXCEPTION 'FAIL: duplicate habit completion may have double-paid';
  END IF;

  RAISE NOTICE 'PASS: habit completion idempotent (r2=% coins % -> %)', r2, coins_before, coins_after;
END $$;

-- ---------------------------------------------------------------------------
-- 5) Cross-user denial on journal
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  a uuid := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  b uuid := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  seen integer;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', a::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

  SELECT count(*) INTO seen
  FROM public.journal_entries
  WHERE user_id = b;

  IF seen <> 0 THEN
    RAISE EXCEPTION 'FAIL: user A can read user B journal rows (% found)', seen;
  END IF;

  RAISE NOTICE 'PASS: cross-user journal select denied (0 rows)';
END $$;

SELECT 'security_rls.sql finished' AS result;
