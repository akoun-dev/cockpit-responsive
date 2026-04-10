
-- Enable realtime for kpi_alerts
ALTER PUBLICATION supabase_realtime ADD TABLE public.kpi_alerts;

-- Fix RESTRICTIVE → PERMISSIVE policies
DROP POLICY IF EXISTS "alerts_read_own" ON public.kpi_alerts;
DROP POLICY IF EXISTS "alerts_update_own" ON public.kpi_alerts;

CREATE POLICY "alerts_read_own" ON public.kpi_alerts
  FOR SELECT TO authenticated USING (target_profile = get_user_role(auth.uid()));

CREATE POLICY "alerts_update_own" ON public.kpi_alerts
  FOR UPDATE TO authenticated USING (target_profile = get_user_role(auth.uid()));
