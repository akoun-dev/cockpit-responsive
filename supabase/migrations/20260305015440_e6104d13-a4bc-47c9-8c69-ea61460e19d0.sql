
-- Create p2p_timeline table
CREATE TABLE public.p2p_timeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL,
  supplier_name text NOT NULL,
  description text,
  amount bigint DEFAULT 0,
  current_step text,
  step_dates jsonb DEFAULT '{}'::jsonb,
  sla_targets jsonb DEFAULT '{}'::jsonb,
  actual_days jsonb DEFAULT '{}'::jsonb,
  status text DEFAULT 'on_track',
  sla_compliance integer DEFAULT 100,
  start_date date,
  expected_end_date date,
  actual_end_date date,
  responsible_direction text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.p2p_timeline ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read" ON public.p2p_timeline FOR SELECT TO authenticated USING (true);
CREATE POLICY "pmo_admin_write" ON public.p2p_timeline FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_update" ON public.p2p_timeline FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_delete" ON public.p2p_timeline FOR DELETE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));

-- Create sla_alerts table
CREATE TABLE public.sla_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  title text NOT NULL,
  message text,
  days_overdue integer DEFAULT 0,
  sla_target integer,
  actual_duration integer,
  status text DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sla_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read" ON public.sla_alerts FOR SELECT TO authenticated USING (true);
CREATE POLICY "pmo_admin_write" ON public.sla_alerts FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_update" ON public.sla_alerts FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_delete" ON public.sla_alerts FOR DELETE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));

-- Create risk_indicators table
CREATE TABLE public.risk_indicators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL,
  category text NOT NULL,
  strategic_axis text,
  direction text,
  target_value numeric,
  current_value numeric,
  previous_value numeric,
  trend text DEFAULT 'stable',
  status text DEFAULT 'good',
  year integer DEFAULT 2026,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.risk_indicators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read" ON public.risk_indicators FOR SELECT TO authenticated USING (true);
CREATE POLICY "pmo_admin_write" ON public.risk_indicators FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_update" ON public.risk_indicators FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_delete" ON public.risk_indicators FOR DELETE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
