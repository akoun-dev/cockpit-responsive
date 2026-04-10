
-- Add DELETE policies for geo_sites and geo_coverage_zones
CREATE POLICY "geo_sites_delete_pmo_admin"
ON public.geo_sites
FOR DELETE
TO authenticated
USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text, 'dg'::text]));

CREATE POLICY "geo_coverage_delete_pmo_admin"
ON public.geo_coverage_zones
FOR DELETE
TO authenticated
USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text, 'dg'::text]));
