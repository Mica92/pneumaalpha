CREATE TABLE public.argument_maps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 300),
  question text NOT NULL DEFAULT '' CHECK (char_length(question) <= 2000),
  doc jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX argument_maps_user_idx ON public.argument_maps (user_id, updated_at DESC);
ALTER TABLE public.argument_maps ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.argument_maps TO authenticated;
CREATE POLICY "Owners read maps" ON public.argument_maps FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners create maps" ON public.argument_maps FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update maps" ON public.argument_maps FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete maps" ON public.argument_maps FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);