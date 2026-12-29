-- 1. Reuse subscriptions for Dodo Payments (additive)
ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_plan_check;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_plan_check CHECK (plan = ANY (ARRAY[
  'monthly','semiannual','lifetime','explora','profundiza','docente','docente_plus','familia','familia_plus']));
ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_status_check;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_status_check CHECK (status = ANY (ARRAY[
  'active','canceled','expired','past_due','pending','on_hold','paused','failed']));

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS provider text,
  ADD COLUMN IF NOT EXISTS environment text,
  ADD COLUMN IF NOT EXISTS dodo_subscription_id text,
  ADD COLUMN IF NOT EXISTS dodo_customer_id text,
  ADD COLUMN IF NOT EXISTS dodo_product_id text,
  ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS provider_event_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_dodo_subscription_id_key ON public.subscriptions (dodo_subscription_id);
CREATE INDEX IF NOT EXISTS subscriptions_dodo_customer_idx ON public.subscriptions (dodo_customer_id);
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;

-- 2. Webhook idempotency log (server only)
CREATE TABLE public.billing_webhook_events (
  webhook_id text PRIMARY KEY,
  provider text NOT NULL DEFAULT 'dodo',
  event_type text NOT NULL DEFAULT '',
  outcome text NOT NULL DEFAULT '',
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);
GRANT ALL ON public.billing_webhook_events TO service_role;
ALTER TABLE public.billing_webhook_events ENABLE ROW LEVEL SECURITY;

-- 3. Free-tier usage (server-trusted counter)
CREATE TABLE public.feature_usage (
  user_id uuid NOT NULL,
  feature text NOT NULL,
  used integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, feature)
);
GRANT SELECT ON public.feature_usage TO authenticated;
GRANT ALL ON public.feature_usage TO service_role;
ALTER TABLE public.feature_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own feature usage" ON public.feature_usage
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

-- 4. Family Plus: second adult
CREATE TABLE public.family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  invited_email text NOT NULL,
  member_user_id uuid,
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','active','removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX family_members_one_per_owner ON public.family_members (owner_id) WHERE status <> 'removed';
CREATE UNIQUE INDEX family_members_one_per_member ON public.family_members (member_user_id) WHERE status = 'active';
CREATE INDEX family_members_email_idx ON public.family_members (lower(invited_email));
GRANT SELECT, INSERT ON public.family_members TO authenticated;
GRANT ALL ON public.family_members TO service_role;
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family adults read their link" ON public.family_members
  FOR SELECT TO authenticated USING (
    owner_id = (select auth.uid())
    OR member_user_id = (select auth.uid())
    OR (status = 'invited' AND lower(invited_email) = lower(coalesce((select auth.jwt() ->> 'email'), '')))
  );
CREATE POLICY "Owner invites second adult" ON public.family_members
  FOR INSERT TO authenticated WITH CHECK (
    owner_id = (select auth.uid()) AND member_user_id IS NULL AND status = 'invited'
  );

-- 5. Plan helpers (private schema: usable in policies, not exposed on the API)
CREATE OR REPLACE FUNCTION private.plan_keys(_user_id uuid)
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(array_agg(DISTINCT plan), '{}'::text[]) FROM (
    SELECT s.plan FROM public.subscriptions s
    WHERE s.user_id = _user_id AND s.status IN ('active','past_due')
      AND (s.current_period_end IS NULL OR s.current_period_end > now() - interval '3 days')
    UNION
    SELECT s.plan FROM public.family_members f
    JOIN public.subscriptions s ON s.user_id = f.owner_id
    WHERE f.member_user_id = _user_id AND f.status = 'active' AND s.plan = 'familia_plus'
      AND s.status IN ('active','past_due')
      AND (s.current_period_end IS NULL OR s.current_period_end > now() - interval '3 days')
  ) x
$$;
REVOKE EXECUTE ON FUNCTION private.plan_keys(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.plan_keys(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.my_plan_keys()
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT private.plan_keys(auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.my_plan_keys() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_plan_keys() TO authenticated, service_role;

-- Docente access: institutional approval and admins unchanged, plus paid Docente plans
CREATE OR REPLACE FUNCTION private.is_teacher(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.teacher_access WHERE user_id = _user_id AND status = 'approved'
  ) OR EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'admin'
  ) OR private.plan_keys(_user_id) && ARRAY['docente','docente_plus','familia','familia_plus']
$$;

-- Personal map: one connection without a plan that includes map evolution
CREATE OR REPLACE FUNCTION private.can_add_map_connection(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT private.plan_keys(_user_id) && ARRAY['profundiza','familia_plus','monthly','semiannual','lifetime']
    OR EXISTS (SELECT 1 FROM public.teacher_access WHERE user_id = _user_id AND status = 'approved')
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = 'admin')
    OR (SELECT count(*) FROM public.journey_nodes WHERE user_id = _user_id) < 1
$$;
REVOKE EXECUTE ON FUNCTION private.can_add_map_connection(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.can_add_map_connection(uuid) TO authenticated, service_role;
CREATE POLICY "journey_nodes_insert_plan" ON public.journey_nodes AS RESTRICTIVE
  FOR INSERT TO authenticated WITH CHECK (private.can_add_map_connection((select auth.uid())));

-- Free use: one comparison; the limit lives here so callers cannot raise it
CREATE OR REPLACE FUNCTION public.consume_free_use(_feature text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE ok boolean;
BEGIN
  IF auth.uid() IS NULL OR _feature <> 'comparison' THEN RETURN false; END IF;
  INSERT INTO public.feature_usage (user_id, feature, used) VALUES (auth.uid(), _feature, 1)
  ON CONFLICT (user_id, feature) DO UPDATE SET used = public.feature_usage.used + 1, updated_at = now()
    WHERE public.feature_usage.used < 1
  RETURNING true INTO ok;
  RETURN coalesce(ok, false);
END $$;
REVOKE EXECUTE ON FUNCTION public.consume_free_use(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.consume_free_use(text) TO authenticated;

-- Family helpers
CREATE OR REPLACE FUNCTION private.family_ids(_user_id uuid)
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT f.id FROM public.family_members f
  WHERE f.status = 'active' AND (f.owner_id = _user_id OR f.member_user_id = _user_id)
    AND 'familia_plus' = ANY (private.plan_keys(f.owner_id))
$$;
REVOKE EXECUTE ON FUNCTION private.family_ids(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.family_ids(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.accept_family_invite()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE mail text := lower(coalesce(auth.jwt() ->> 'email', '')); hit uuid;
BEGIN
  IF auth.uid() IS NULL OR mail = '' OR coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) THEN RETURN false; END IF;
  UPDATE public.family_members SET member_user_id = auth.uid(), status = 'active', updated_at = now()
  WHERE id = (SELECT id FROM public.family_members
              WHERE status = 'invited' AND lower(invited_email) = mail AND owner_id <> auth.uid()
              ORDER BY created_at LIMIT 1)
  RETURNING id INTO hit;
  RETURN hit IS NOT NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.accept_family_invite() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_family_invite() TO authenticated;

CREATE OR REPLACE FUNCTION public.leave_family()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE hit uuid;
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  UPDATE public.family_members SET status = 'removed', updated_at = now()
  WHERE status <> 'removed' AND (owner_id = auth.uid() OR member_user_id = auth.uid())
  RETURNING id INTO hit;
  RETURN hit IS NOT NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.leave_family() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.leave_family() TO authenticated;

-- 6. Shared family activities (frozen copies; histories stay private)
CREATE TABLE public.family_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
  author_id uuid NOT NULL,
  title text NOT NULL,
  content_md text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX family_activities_family_idx ON public.family_activities (family_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.family_activities TO authenticated;
GRANT ALL ON public.family_activities TO service_role;
ALTER TABLE public.family_activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family adults read shared activities" ON public.family_activities
  FOR SELECT TO authenticated USING (family_id IN (SELECT private.family_ids((select auth.uid()))));
CREATE POLICY "Family adults share own activities" ON public.family_activities
  FOR INSERT TO authenticated WITH CHECK (
    author_id = (select auth.uid()) AND family_id IN (SELECT private.family_ids((select auth.uid())))
  );
CREATE POLICY "Authors delete own shared activities" ON public.family_activities
  FOR DELETE TO authenticated USING (author_id = (select auth.uid()));

-- 7. Atomic, order-safe subscription sync (server only)
CREATE OR REPLACE FUNCTION public.apply_dodo_subscription(
  _user_id uuid, _plan text, _status text, _subscription_id text, _customer_id text, _product_id text,
  _environment text, _period_end timestamptz, _cancel_at_period_end boolean, _event_at timestamptz
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE hit uuid;
BEGIN
  INSERT INTO public.subscriptions (user_id, plan, status, provider, environment, dodo_subscription_id,
    dodo_customer_id, dodo_product_id, current_period_end, cancel_at_period_end, provider_event_at)
  VALUES (_user_id, _plan, _status, 'dodo', _environment, _subscription_id, _customer_id, _product_id,
    _period_end, _cancel_at_period_end, _event_at)
  ON CONFLICT (dodo_subscription_id) DO UPDATE SET
    plan = excluded.plan, status = excluded.status, dodo_customer_id = excluded.dodo_customer_id,
    dodo_product_id = excluded.dodo_product_id, current_period_end = excluded.current_period_end,
    cancel_at_period_end = excluded.cancel_at_period_end, provider_event_at = excluded.provider_event_at,
    updated_at = now()
  WHERE public.subscriptions.user_id = excluded.user_id
    AND (public.subscriptions.provider_event_at IS NULL OR public.subscriptions.provider_event_at <= excluded.provider_event_at)
  RETURNING id INTO hit;
  RETURN hit IS NOT NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.apply_dodo_subscription(uuid, text, text, text, text, text, text, timestamptz, boolean, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_dodo_subscription(uuid, text, text, text, text, text, text, timestamptz, boolean, timestamptz) TO service_role;