
CREATE POLICY "authenticated_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'employee-photos');
CREATE POLICY "authenticated_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'employee-photos');
CREATE POLICY "public_select" ON storage.objects FOR SELECT TO public USING (bucket_id = 'employee-photos');
