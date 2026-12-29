ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_plan_check;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_plan_check CHECK (plan = ANY (ARRAY[
  'monthly','semiannual','lifetime','explora','profundiza','integral','docente','docente_plus','familia','familia_plus']));

CREATE OR REPLACE FUNCTION private.can_add_map_connection(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT private.plan_keys(_user_id) && ARRAY['profundiza','integral','familia_plus','monthly','semiannual','lifetime']
    OR EXISTS (SELECT 1 FROM public.teacher_access WHERE user_id = _user_id AND status = 'approved')
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'admin')
    OR (SELECT count(*) FROM public.journey_nodes WHERE user_id = _user_id) < 1
$$;