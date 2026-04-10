
CREATE TABLE public.data_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL DEFAULT 'manual',
  bloc text NOT NULL DEFAULT 'finance',
  url text,
  status text NOT NULL DEFAULT 'pending',
  frequency text NOT NULL DEFAULT 'manual',
  responsible text,
  last_verified_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.data_sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read" ON public.data_sources
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "pmo_admin_insert" ON public.data_sources
  FOR INSERT TO authenticated
  WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));

CREATE POLICY "pmo_admin_update" ON public.data_sources
  FOR UPDATE TO authenticated
  USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));

CREATE POLICY "pmo_admin_delete" ON public.data_sources
  FOR DELETE TO authenticated
  USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));

CREATE TRIGGER update_data_sources_updated_at
  BEFORE UPDATE ON public.data_sources
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
