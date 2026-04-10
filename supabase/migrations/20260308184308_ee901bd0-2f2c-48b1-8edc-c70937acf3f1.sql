
CREATE TABLE public.ai_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  module text NOT NULL DEFAULT 'accueil',
  response_text text NOT NULL,
  rating text NOT NULL DEFAULT 'up',
  comment text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_insert_own_feedback" ON public.ai_feedback
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "users_read_own_feedback" ON public.ai_feedback
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "admin_read_all_feedback" ON public.ai_feedback
  FOR SELECT TO authenticated
  USING (get_user_role(auth.uid()) = ANY (ARRAY['admin'::text, 'pmo'::text, 'dg'::text]));
