
CREATE TABLE public.dashboard_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  widget_order text[] NOT NULL DEFAULT ARRAY['strategic_banner','health_score','pending_decisions','ag_countdown','dashboard_summary','domain_gouvernance','domain_finance','domain_operationnel','domain_rh','domain_risque','domain_pta'],
  hidden_widgets text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dashboard_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_read_own_prefs" ON public.dashboard_preferences
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "users_insert_own_prefs" ON public.dashboard_preferences
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "users_update_own_prefs" ON public.dashboard_preferences
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid());
