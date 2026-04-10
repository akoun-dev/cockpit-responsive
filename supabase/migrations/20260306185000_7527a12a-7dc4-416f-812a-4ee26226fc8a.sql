
CREATE TABLE public.sync_schedule_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sync_type text NOT NULL, -- 'p2p', 'hr', 'finance'
  status text NOT NULL DEFAULT 'running', -- 'running', 'success', 'partial', 'error'
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  duration_ms integer,
  synced_count integer DEFAULT 0,
  total_count integer DEFAULT 0,
  error_messages text[] DEFAULT '{}',
  triggered_by text DEFAULT 'cron', -- 'cron' or 'manual'
  details jsonb DEFAULT '{}'
);

ALTER TABLE public.sync_schedule_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_read" ON public.sync_schedule_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "service_write" ON public.sync_schedule_log FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
