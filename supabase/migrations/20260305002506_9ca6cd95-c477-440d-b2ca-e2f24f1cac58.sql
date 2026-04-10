-- Drop all RESTRICTIVE policies and recreate as PERMISSIVE

-- kpi_values
DROP POLICY IF EXISTS "kpi_read_by_screen" ON public.kpi_values;
DROP POLICY IF EXISTS "kpi_write_pmo_admin" ON public.kpi_values;
DROP POLICY IF EXISTS "kpi_update_pmo_admin" ON public.kpi_values;
DROP POLICY IF EXISTS "kpi_delete_pmo_admin" ON public.kpi_values;

CREATE POLICY "kpi_read_by_screen" ON public.kpi_values
  FOR SELECT TO authenticated
  USING (screen = ANY (get_user_screens(auth.uid())));

CREATE POLICY "kpi_write_pmo_admin" ON public.kpi_values
  FOR INSERT TO authenticated
  WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo','admin']));

CREATE POLICY "kpi_update_pmo_admin" ON public.kpi_values
  FOR UPDATE TO authenticated
  USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo','admin']));

CREATE POLICY "kpi_delete_pmo_admin" ON public.kpi_values
  FOR DELETE TO authenticated
  USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo','admin']));

-- kpi_alerts
DROP POLICY IF EXISTS "alerts_read_own" ON public.kpi_alerts;
DROP POLICY IF EXISTS "alerts_update_own" ON public.kpi_alerts;

CREATE POLICY "alerts_read_own" ON public.kpi_alerts
  FOR SELECT TO authenticated
  USING (target_profile = get_user_role(auth.uid()));

CREATE POLICY "alerts_update_own" ON public.kpi_alerts
  FOR UPDATE TO authenticated
  USING (target_profile = get_user_role(auth.uid()));

-- users_profiles
DROP POLICY IF EXISTS "profiles_select_own" ON public.users_profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.users_profiles;

CREATE POLICY "profiles_select_own" ON public.users_profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

CREATE POLICY "profiles_update_own" ON public.users_profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid());