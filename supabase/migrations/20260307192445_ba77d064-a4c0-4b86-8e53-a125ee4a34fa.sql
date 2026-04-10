
CREATE TABLE public.results_framework (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pillar text NOT NULL,
  level text NOT NULL,
  level_number integer,
  title text NOT NULL,
  indicator text NOT NULL,
  unit text,
  baseline text,
  target_2026 text,
  target_2027 text,
  target_2028 text,
  target_2029 text,
  target_2030 text,
  current_value text,
  status text DEFAULT 'en_cours',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.results_framework ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read" ON public.results_framework FOR SELECT TO authenticated USING (true);
CREATE POLICY "pmo_admin_write" ON public.results_framework FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_update" ON public.results_framework FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_delete" ON public.results_framework FOR DELETE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));

CREATE TABLE public.swot_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  content text NOT NULL,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.swot_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read" ON public.swot_entries FOR SELECT TO authenticated USING (true);
CREATE POLICY "pmo_admin_write" ON public.swot_entries FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_update" ON public.swot_entries FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_delete" ON public.swot_entries FOR DELETE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));

CREATE TABLE public.pestel_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  content text NOT NULL,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.pestel_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read" ON public.pestel_entries FOR SELECT TO authenticated USING (true);
CREATE POLICY "pmo_admin_write" ON public.pestel_entries FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_update" ON public.pestel_entries FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "pmo_admin_delete" ON public.pestel_entries FOR DELETE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
