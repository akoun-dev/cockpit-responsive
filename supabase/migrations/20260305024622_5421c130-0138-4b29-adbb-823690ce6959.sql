
-- Table decision_comments
CREATE TABLE public.decision_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  decision_id uuid NOT NULL REFERENCES public.pending_decisions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  author_name text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.decision_comments ENABLE ROW LEVEL SECURITY;

-- SELECT: all authenticated
CREATE POLICY "comments_read" ON public.decision_comments
  FOR SELECT TO authenticated USING (true);

-- INSERT: authenticated, user_id must match
CREATE POLICY "comments_insert" ON public.decision_comments
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- UPDATE: author or admin/pmo
CREATE POLICY "comments_update" ON public.decision_comments
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR get_user_role(auth.uid()) IN ('admin', 'pmo'));

-- DELETE: author or admin/pmo
CREATE POLICY "comments_delete" ON public.decision_comments
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR get_user_role(auth.uid()) IN ('admin', 'pmo'));

-- updated_at trigger
CREATE TRIGGER update_decision_comments_updated_at
  BEFORE UPDATE ON public.decision_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
