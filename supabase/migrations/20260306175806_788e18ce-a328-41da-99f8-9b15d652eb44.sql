CREATE TABLE public.d365_sync_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  status text NOT NULL DEFAULT 'running',
  synced_count integer DEFAULT 0,
  total_count integer DEFAULT 0,
  bc_count integer DEFAULT 0,
  invoice_count integer DEFAULT 0,
  payment_count integer DEFAULT 0,
  vendor_count integer DEFAULT 0,
  error_messages text[] DEFAULT '{}',
  triggered_by uuid,
  duration_ms integer
);

ALTER TABLE public.d365_sync_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read" ON public.d365_sync_history
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "service_role_insert" ON public.d365_sync_history
  FOR INSERT TO authenticated
  WITH CHECK (true);