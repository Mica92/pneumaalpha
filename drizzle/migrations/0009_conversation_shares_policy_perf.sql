ALTER POLICY "Owners read their shares" ON public.conversation_shares USING ((select auth.uid()) = user_id);
ALTER POLICY "Owners create shares" ON public.conversation_shares WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Owners revoke shares" ON public.conversation_shares USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);