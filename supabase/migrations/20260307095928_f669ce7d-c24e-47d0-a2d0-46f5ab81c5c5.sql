INSERT INTO storage.buckets (id, name, public) VALUES ('employee-photos', 'employee-photos', true) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access on employee-photos" ON storage.objects FOR SELECT USING (bucket_id = 'employee-photos');

CREATE POLICY "Admin upload employee-photos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'employee-photos' AND (SELECT get_user_role(auth.uid())) IN ('pmo', 'admin'));

CREATE POLICY "Admin update employee-photos" ON storage.objects FOR UPDATE USING (bucket_id = 'employee-photos' AND (SELECT get_user_role(auth.uid())) IN ('pmo', 'admin'));

CREATE POLICY "Admin delete employee-photos" ON storage.objects FOR DELETE USING (bucket_id = 'employee-photos' AND (SELECT get_user_role(auth.uid())) IN ('pmo', 'admin'));