
-- Projects table
CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text,
  direction text,
  status text NOT NULL DEFAULT 'en_cours',
  start_date date,
  end_date date,
  budget numeric DEFAULT 0,
  progress numeric DEFAULT 0,
  manager text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "projects_read" ON public.projects FOR SELECT TO authenticated
  USING ('projets' = ANY (get_user_screens(auth.uid())));

CREATE POLICY "projects_write" ON public.projects FOR INSERT TO authenticated
  WITH CHECK (get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE POLICY "projects_update" ON public.projects FOR UPDATE TO authenticated
  USING (get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE POLICY "projects_delete" ON public.projects FOR DELETE TO authenticated
  USING (get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Project milestones
CREATE TABLE public.project_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  label text NOT NULL,
  due_date date,
  status text NOT NULL DEFAULT 'a_faire',
  notes text
);

ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "milestones_read" ON public.project_milestones FOR SELECT TO authenticated
  USING ('projets' = ANY (get_user_screens(auth.uid())));

CREATE POLICY "milestones_write" ON public.project_milestones FOR INSERT TO authenticated
  WITH CHECK (get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE POLICY "milestones_update" ON public.project_milestones FOR UPDATE TO authenticated
  USING (get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE POLICY "milestones_delete" ON public.project_milestones FOR DELETE TO authenticated
  USING (get_user_role(auth.uid()) IN ('pmo', 'admin'));

-- Documents table for GED
CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  file_name text NOT NULL,
  bucket_path text NOT NULL,
  direction text,
  category text DEFAULT 'general',
  tags text[] DEFAULT '{}',
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "documents_read" ON public.documents FOR SELECT TO authenticated
  USING ('ged' = ANY (get_user_screens(auth.uid())));

CREATE POLICY "documents_write" ON public.documents FOR INSERT TO authenticated
  WITH CHECK (get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE POLICY "documents_delete" ON public.documents FOR DELETE TO authenticated
  USING (get_user_role(auth.uid()) IN ('pmo', 'admin'));

-- Strategic objectives
CREATE TABLE public.strategic_objectives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  axis integer NOT NULL CHECK (axis BETWEEN 1 AND 4),
  objective_label text NOT NULL,
  kpi_codes text[] DEFAULT '{}',
  target_2030 text,
  current_value text,
  status text NOT NULL DEFAULT 'en_cours',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.strategic_objectives ENABLE ROW LEVEL SECURITY;

CREATE POLICY "objectives_read" ON public.strategic_objectives FOR SELECT TO authenticated
  USING ('plan_strategique' = ANY (get_user_screens(auth.uid())));

CREATE POLICY "objectives_write" ON public.strategic_objectives FOR INSERT TO authenticated
  WITH CHECK (get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE POLICY "objectives_update" ON public.strategic_objectives FOR UPDATE TO authenticated
  USING (get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE TRIGGER update_objectives_updated_at BEFORE UPDATE ON public.strategic_objectives
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Audit missions
CREATE TABLE public.audit_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  scope text,
  status text NOT NULL DEFAULT 'planifie',
  start_date date,
  end_date date,
  auditor text,
  findings_count integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_missions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_read" ON public.audit_missions FOR SELECT TO authenticated
  USING ('audit' = ANY (get_user_screens(auth.uid())));

CREATE POLICY "audit_write" ON public.audit_missions FOR INSERT TO authenticated
  WITH CHECK (get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE POLICY "audit_update" ON public.audit_missions FOR UPDATE TO authenticated
  USING (get_user_role(auth.uid()) IN ('pmo', 'admin'));

-- Audit recommendations
CREATE TABLE public.audit_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id uuid NOT NULL REFERENCES public.audit_missions(id) ON DELETE CASCADE,
  description text NOT NULL,
  priority text NOT NULL DEFAULT 'moyenne',
  status text NOT NULL DEFAULT 'ouverte',
  due_date date,
  responsible text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reco_read" ON public.audit_recommendations FOR SELECT TO authenticated
  USING ('audit' = ANY (get_user_screens(auth.uid())));

CREATE POLICY "reco_write" ON public.audit_recommendations FOR INSERT TO authenticated
  WITH CHECK (get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE POLICY "reco_update" ON public.audit_recommendations FOR UPDATE TO authenticated
  USING (get_user_role(auth.uid()) IN ('pmo', 'admin'));

-- Storage bucket for documents
INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false);

-- Storage RLS policies
CREATE POLICY "docs_select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'documents' AND 'ged' = ANY (get_user_screens(auth.uid())));

CREATE POLICY "docs_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents' AND get_user_role(auth.uid()) IN ('pmo', 'admin'));

CREATE POLICY "docs_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'documents' AND get_user_role(auth.uid()) IN ('pmo', 'admin'));
