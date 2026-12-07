-- Morrow Phase 4 — Private wellbeing + journal (slice 25)
-- Strict owner-only. No mental-health scores. Mood never awards XP/coins.

CREATE TABLE public.wellbeing_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  mood text NOT NULL
    CHECK (mood IN (
      'great',
      'good',
      'okay',
      'overwhelmed',
      'not_doing_well'
    )),
  reflection text,
  skipped boolean NOT NULL DEFAULT false,
  entry_date date NOT NULL DEFAULT (timezone('utc', now()))::date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX wellbeing_entries_user_created_idx
  ON public.wellbeing_entries (user_id, created_at DESC);
CREATE INDEX wellbeing_entries_user_date_idx
  ON public.wellbeing_entries (user_id, entry_date DESC);

CREATE TABLE public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 200),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 20000),
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX journal_entries_user_updated_idx
  ON public.journal_entries (user_id, updated_at DESC);
CREATE INDEX journal_entries_tags_gin
  ON public.journal_entries USING gin (tags);

CREATE TRIGGER journal_entries_set_updated_at
  BEFORE UPDATE ON public.journal_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.wellbeing_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "wellbeing_select_own"
  ON public.wellbeing_entries FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "wellbeing_insert_own"
  ON public.wellbeing_entries FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "wellbeing_update_own"
  ON public.wellbeing_entries FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "wellbeing_delete_own"
  ON public.wellbeing_entries FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "journal_select_own"
  ON public.journal_entries FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "journal_insert_own"
  ON public.journal_entries FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "journal_update_own"
  ON public.journal_entries FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "journal_delete_own"
  ON public.journal_entries FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Explicit grants: authenticated only, no anon
REVOKE ALL ON TABLE public.wellbeing_entries FROM anon, authenticated;
REVOKE ALL ON TABLE public.journal_entries FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.wellbeing_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.journal_entries TO authenticated;
