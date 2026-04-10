
-- P2P Escalations table
CREATE TABLE public.p2p_escalations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pipeline_id UUID REFERENCES public.p2p_timeline(id) ON DELETE CASCADE,
  level TEXT NOT NULL DEFAULT 'N1',
  message TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.p2p_escalations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "escalations_read" ON public.p2p_escalations FOR SELECT TO authenticated USING (true);
CREATE POLICY "escalations_write" ON public.p2p_escalations FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text, 'dg'::text]));
CREATE POLICY "escalations_update" ON public.p2p_escalations FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text, 'dg'::text]));

-- P2P Escalation Recipients table
CREATE TABLE public.p2p_escalation_recipients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  level TEXT NOT NULL DEFAULT 'N1',
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  direction TEXT,
  role TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.p2p_escalation_recipients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "recipients_read" ON public.p2p_escalation_recipients FOR SELECT TO authenticated USING (true);
CREATE POLICY "recipients_write" ON public.p2p_escalation_recipients FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "recipients_update" ON public.p2p_escalation_recipients FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "recipients_delete" ON public.p2p_escalation_recipients FOR DELETE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
