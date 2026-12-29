DROP POLICY IF EXISTS "Family adults read their link" ON public.family_members;
CREATE POLICY "Family adults read their link" ON public.family_members
  FOR SELECT TO authenticated USING (
    owner_id = (select auth.uid())
    OR member_user_id = (select auth.uid())
    OR (status = 'invited' AND lower(invited_email) = lower(coalesce((select auth.jwt()) ->> 'email', '')))
  );