
-- Fix RLS policies: change from RESTRICTIVE to PERMISSIVE
-- Drop existing restrictive policies
DROP POLICY IF EXISTS "profiles_select_own" ON public.users_profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.users_profiles;
DROP POLICY IF EXISTS "kpi_read_by_screen" ON public.kpi_values;
DROP POLICY IF EXISTS "kpi_write_pmo_admin" ON public.kpi_values;
DROP POLICY IF EXISTS "kpi_update_pmo_admin" ON public.kpi_values;
DROP POLICY IF EXISTS "kpi_delete_pmo_admin" ON public.kpi_values;
DROP POLICY IF EXISTS "alerts_read_own" ON public.kpi_alerts;
DROP POLICY IF EXISTS "alerts_update_own" ON public.kpi_alerts;

-- Recreate as PERMISSIVE (default)
CREATE POLICY "profiles_select_own" ON public.users_profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "profiles_update_own" ON public.users_profiles FOR UPDATE TO authenticated USING (id = auth.uid());

CREATE POLICY "kpi_read_by_screen" ON public.kpi_values FOR SELECT TO authenticated USING (screen = ANY (public.get_user_screens(auth.uid())));
CREATE POLICY "kpi_write_pmo_admin" ON public.kpi_values FOR INSERT TO authenticated WITH CHECK (public.get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "kpi_update_pmo_admin" ON public.kpi_values FOR UPDATE TO authenticated USING (public.get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "kpi_delete_pmo_admin" ON public.kpi_values FOR DELETE TO authenticated USING (public.get_user_role(auth.uid()) IN ('pmo','admin'));

CREATE POLICY "alerts_read_own" ON public.kpi_alerts FOR SELECT TO authenticated USING (target_profile = public.get_user_role(auth.uid()));
CREATE POLICY "alerts_update_own" ON public.kpi_alerts FOR UPDATE TO authenticated USING (target_profile = public.get_user_role(auth.uid()));

-- Also fix the trigger that was missing
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
