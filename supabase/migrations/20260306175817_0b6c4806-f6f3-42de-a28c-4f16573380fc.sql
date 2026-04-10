DROP POLICY "service_role_insert" ON public.d365_sync_history;
CREATE POLICY "pmo_admin_insert" ON public.d365_sync_history
  FOR INSERT TO authenticated
  WITH CHECK (get_user_role(auth.uid()) = ANY(ARRAY['pmo','admin']));