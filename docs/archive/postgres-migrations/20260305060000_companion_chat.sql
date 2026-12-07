-- Morrow Phase 4 — Companion chat + approved memories (slice 27)

CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Chat with owl' CHECK (char_length(title) <= 120),
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX conversations_user_updated_idx
  ON public.conversations (user_id, updated_at DESC);

CREATE TRIGGER conversations_set_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(content) > 0 AND char_length(content) <= 4000),
  safety_flagged boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX messages_conversation_created_idx
  ON public.messages (conversation_id, created_at ASC);
CREATE INDEX messages_user_created_idx
  ON public.messages (user_id, created_at DESC);

CREATE TABLE public.companion_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) > 0 AND char_length(content) <= 500),
  user_approved boolean NOT NULL DEFAULT false,
  source_message_id uuid REFERENCES public.messages (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX companion_memories_user_approved_idx
  ON public.companion_memories (user_id, user_approved, created_at DESC);

CREATE TRIGGER companion_memories_set_updated_at
  BEFORE UPDATE ON public.companion_memories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Rate-limit helper table (Edge Function inserts via service role)
CREATE TABLE public.companion_chat_rate_limits (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0)
);

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companion_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companion_chat_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "conversations_select_own"
  ON public.conversations FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "conversations_insert_own"
  ON public.conversations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "conversations_update_own"
  ON public.conversations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "conversations_delete_own"
  ON public.conversations FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "messages_select_own"
  ON public.messages FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Clients do not insert messages directly — Edge Function (service role) writes both turns.
-- No INSERT/UPDATE/DELETE policies for authenticated on messages.

CREATE POLICY "memories_select_own"
  ON public.companion_memories FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "memories_update_own"
  ON public.companion_memories FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "memories_delete_own"
  ON public.companion_memories FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- No client INSERT on memories (Edge Function proposes; user approves via UPDATE).
-- No client access to rate limits.
REVOKE ALL ON TABLE public.conversations FROM anon, authenticated;
REVOKE ALL ON TABLE public.messages FROM anon, authenticated;
REVOKE ALL ON TABLE public.companion_memories FROM anon, authenticated;
REVOKE ALL ON TABLE public.companion_chat_rate_limits FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.conversations TO authenticated;
GRANT SELECT ON TABLE public.messages TO authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.companion_memories TO authenticated;

CREATE OR REPLACE FUNCTION public.create_companion_memory(p_content text)
RETURNS public.companion_memories
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.companion_memories%ROWTYPE;
  v_content text := trim(coalesce(p_content, ''));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF length(v_content) = 0 OR length(v_content) > 500 THEN
    RAISE EXCEPTION 'Memory must be 1–500 characters';
  END IF;

  INSERT INTO public.companion_memories (user_id, content, user_approved)
  VALUES (v_uid, v_content, true)
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_companion_memory(p_memory_id uuid)
RETURNS public.companion_memories
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.companion_memories%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  UPDATE public.companion_memories
  SET user_approved = true, updated_at = now()
  WHERE id = p_memory_id AND user_id = v_uid
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Memory not found';
  END IF;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_companion_memory(p_memory_id uuid)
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

  DELETE FROM public.companion_memories
  WHERE id = p_memory_id AND user_id = v_uid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Memory not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.create_companion_memory(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.approve_companion_memory(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_companion_memory(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_companion_memory(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_companion_memory(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_companion_memory(uuid) TO authenticated;
