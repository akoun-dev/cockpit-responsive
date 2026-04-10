
CREATE TABLE public.report_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'weekly',
  screens TEXT[] NOT NULL DEFAULT '{accueil}',
  format TEXT NOT NULL DEFAULT 'pdf',
  recipients TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_run_at TIMESTAMPTZ,
  next_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.report_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_read_own_schedules" ON public.report_schedules
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR get_user_role(auth.uid()) IN ('admin', 'pmo'));

CREATE POLICY "users_insert_own_schedules" ON public.report_schedules
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "users_update_own_schedules" ON public.report_schedules
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR get_user_role(auth.uid()) IN ('admin', 'pmo'));

CREATE POLICY "users_delete_own_schedules" ON public.report_schedules
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR get_user_role(auth.uid()) = 'admin');
