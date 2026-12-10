CREATE TABLE public.conversation_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  philosopher text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('conversation','synthesis')),
  title text NOT NULL CHECK (char_length(title) <= 200),
  content_md text NOT NULL CHECK (char_length(content_md) <= 200000),
  language text NOT NULL DEFAULT 'es' CHECK (language IN ('es','en')),
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX conversation_shares_user_idx ON public.conversation_shares (user_id, created_at DESC);
ALTER TABLE public.conversation_shares ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.conversation_shares TO authenticated;
CREATE POLICY "Owners read their shares" ON public.conversation_shares FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owners create shares" ON public.conversation_shares FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owners revoke shares" ON public.conversation_shares FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.get_shared_conversation(_token text)
RETURNS TABLE (philosopher text, kind text, title text, content_md text, language text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.philosopher, s.kind, s.title, s.content_md, s.language, s.created_at
  FROM public.conversation_shares s
  WHERE s.token = _token AND char_length(_token) >= 32
    AND s.revoked_at IS NULL
    AND (s.expires_at IS NULL OR s.expires_at > now());
$$;
REVOKE ALL ON FUNCTION public.get_shared_conversation(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shared_conversation(text) TO anon, authenticated;