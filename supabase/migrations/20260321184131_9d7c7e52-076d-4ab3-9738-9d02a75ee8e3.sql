CREATE POLICY "ct_update_own_direction_kpis" ON public.kpi_values
FOR UPDATE TO authenticated
USING (
  get_user_role(auth.uid()) = 'ct'
  AND direction = (SELECT direction FROM public.users_profiles WHERE id = auth.uid())
);