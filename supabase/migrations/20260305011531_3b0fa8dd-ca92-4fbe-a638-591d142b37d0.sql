
-- Permissive policies for admin to manage all profiles
CREATE POLICY "admin_select_all" ON public.users_profiles
FOR SELECT TO authenticated
USING (public.get_user_role(auth.uid()) = 'admin');

CREATE POLICY "admin_update_all" ON public.users_profiles
FOR UPDATE TO authenticated
USING (public.get_user_role(auth.uid()) = 'admin')
WITH CHECK (public.get_user_role(auth.uid()) = 'admin');
