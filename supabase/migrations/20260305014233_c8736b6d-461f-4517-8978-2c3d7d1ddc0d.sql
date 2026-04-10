
-- =====================================================
-- PHASE 1: Tables prioritaires manquantes
-- =====================================================

-- 1. Axes stratégiques CASA
CREATE TABLE public.strategic_axes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL CHECK (code IN ('AU', 'UU', 'CNU', 'GI')),
  description text,
  icon text,
  color text,
  target_value int DEFAULT 100,
  current_value int DEFAULT 0,
  weight int DEFAULT 25,
  display_order int DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. KPIs par objectif stratégique
CREATE TABLE public.objective_kpis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  objective_id uuid REFERENCES public.strategic_objectives(id) ON DELETE CASCADE,
  name text NOT NULL,
  unit text DEFAULT '%',
  target_value numeric(15,2),
  current_value numeric(15,2),
  baseline_value numeric(15,2),
  trend text DEFAULT 'stable' CHECK (trend IN ('up','down','stable')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Programmes GIP
CREATE TABLE public.programmes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  direction text CHECK (direction IN ('DG','DTDI','DSIS','DDIR','DJMG','DFC','DRHC')),
  responsible_name text,
  budget_allocated bigint DEFAULT 0,
  budget_consumed bigint DEFAULT 0,
  status text DEFAULT 'active' CHECK (status IN ('active','completed','suspended','cancelled')),
  display_order int DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Employés ANSUT
CREATE TABLE public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  matricule text NOT NULL UNIQUE,
  full_name text NOT NULL,
  gender text NOT NULL CHECK (gender IN ('M','F')),
  position text,
  email text,
  department text,
  direction text NOT NULL CHECK (direction IN ('DG','DTDI','DSIS','DDIR','DJMG','DFC','DRHC')),
  service text,
  program_mtnd text,
  status text DEFAULT 'actif' CHECK (status IN ('actif','inactif','conge','mission')),
  hire_date date,
  phone text,
  photo_url text,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Statistiques RH mensuelles
CREATE TABLE public.employee_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month int NOT NULL,
  year int NOT NULL,
  direction text NOT NULL,
  total_count int DEFAULT 0,
  male_count int DEFAULT 0,
  female_count int DEFAULT 0,
  presence_rate numeric(5,2),
  training_rate numeric(5,2),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Risques (cartographie 91 risques)
CREATE TABLE public.risks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  category text NOT NULL CHECK (category IN ('strategique','operationnel','financier','conformite','technologique','humain','externe')),
  strategic_axis text NOT NULL CHECK (strategic_axis IN ('AU','UU','CNU','GI')),
  responsible_direction text NOT NULL CHECK (responsible_direction IN ('DG','DTDI','DSIS','DDIR','DJMG','DFC','DRHC')),
  impact_level int DEFAULT 1,
  probability_level int DEFAULT 1,
  gross_risk_score int DEFAULT 1,
  control_effectiveness int DEFAULT 0,
  residual_risk_score int DEFAULT 1,
  status text DEFAULT 'identified' CHECK (status IN ('identified','assessed','mitigated','accepted','closed')),
  owner_name text,
  existing_controls text,
  mitigation_plan text,
  target_date date,
  last_assessment_date date,
  next_review_date date,
  related_project_id uuid REFERENCES public.projects(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Actions de mitigation des risques
CREATE TABLE public.risk_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  risk_id uuid NOT NULL REFERENCES public.risks(id) ON DELETE CASCADE,
  reference text NOT NULL,
  title text NOT NULL,
  description text,
  action_type text DEFAULT 'preventive' CHECK (action_type IN ('preventive','corrective','detective','transfer')),
  priority text DEFAULT 'medium' CHECK (priority IN ('critical','high','medium','low')),
  responsible_name text,
  responsible_direction text CHECK (responsible_direction IN ('DG','DTDI','DSIS','DDIR','DJMG','DFC','DRHC')),
  due_date date,
  completed_date date,
  status text DEFAULT 'planned' CHECK (status IN ('planned','in_progress','completed','cancelled','overdue')),
  progress int DEFAULT 0,
  expected_effectiveness int DEFAULT 0,
  actual_effectiveness int,
  budget_allocated bigint,
  budget_spent bigint,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Objectifs PTA
CREATE TABLE public.pta_objectives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  year int NOT NULL DEFAULT 2026,
  strategic_axis text NOT NULL CHECK (strategic_axis IN ('AU','UU','CNU','GI')),
  responsible_direction text NOT NULL CHECK (responsible_direction IN ('DG','DTDI','DSIS','DDIR','DJMG','DFC','DRHC')),
  responsible_name text,
  target_value numeric(10,2),
  current_value numeric(10,2),
  unit text DEFAULT '%',
  budget_allocated bigint DEFAULT 0,
  budget_consumed bigint DEFAULT 0,
  priority text DEFAULT 'medium' CHECK (priority IN ('critical','high','medium','low')),
  weight int DEFAULT 1,
  display_order int DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Activités PTA trimestrielles
CREATE TABLE public.pta_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  objective_id uuid NOT NULL REFERENCES public.pta_objectives(id) ON DELETE CASCADE,
  reference text NOT NULL,
  name text NOT NULL,
  description text,
  quarter int NOT NULL,
  status text DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed','delayed','cancelled')),
  progress int DEFAULT 0,
  planned_start_date date,
  planned_end_date date,
  actual_start_date date,
  actual_end_date date,
  responsible_name text,
  budget_allocated bigint DEFAULT 0,
  budget_consumed bigint DEFAULT 0,
  deliverables text,
  notes text,
  display_order int DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Budgets annuels
CREATE TABLE public.budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year int NOT NULL,
  total_budget bigint NOT NULL,
  total_resources bigint NOT NULL,
  total_expenses bigint NOT NULL,
  investments bigint NOT NULL,
  operating_expenses bigint NOT NULL,
  debt_service bigint NOT NULL,
  other_expenses bigint NOT NULL,
  rse bigint DEFAULT 0,
  status text DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','executed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 11. Lignes budgétaires détaillées
CREATE TABLE public.budget_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year int NOT NULL,
  programme text NOT NULL,
  direction text NOT NULL CHECK (direction IN ('DG','DTDI','DSIS','DDIR','DJMG','DFC','DRHC')),
  reference_erp text,
  description text NOT NULL,
  category text DEFAULT 'INVESTISSEMENT' CHECK (category IN ('INVESTISSEMENT','CHARGES')),
  budget_amount bigint NOT NULL,
  committed_amount bigint DEFAULT 0,
  actual_amount bigint DEFAULT 0,
  execution_rate numeric(5,2),
  status text DEFAULT 'active' CHECK (status IN ('active','suspended','completed','cancelled')),
  project_id uuid REFERENCES public.projects(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 12. Budgets par direction
CREATE TABLE public.direction_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year int NOT NULL,
  direction text NOT NULL CHECK (direction IN ('DG','DTDI','DSIS','DDIR','DJMG','DFC','DRHC')),
  total_budget bigint NOT NULL,
  investments bigint DEFAULT 0,
  charges bigint DEFAULT 0,
  committed_amount bigint DEFAULT 0,
  actual_amount bigint DEFAULT 0,
  execution_rate numeric(5,2),
  programme_count int DEFAULT 0,
  programmes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 13. Ratios de gouvernance OHADA
CREATE TABLE public.governance_ratios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL,
  category text NOT NULL CHECK (category IN ('liquidite','solvabilite','endettement','rentabilite','couverture')),
  description text,
  formula text,
  current_value numeric(10,4),
  target_value numeric(10,4),
  status text DEFAULT 'compliant' CHECK (status IN ('compliant','warning','non_compliant')),
  period text,
  year int,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 14. Calendrier de gouvernance
CREATE TABLE public.governance_calendar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL CHECK (event_type IN ('AG','CA','DGPE','rapport_annuel','budget','audit','autre')),
  title text NOT NULL,
  description text,
  due_date date NOT NULL,
  reminder_days int DEFAULT 7,
  status text DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','overdue')),
  responsible_direction text CHECK (responsible_direction IN ('DG','DTDI','DSIS','DDIR','DJMG','DFC','DRHC')),
  responsible_name text,
  documents_required text,
  documents_submitted text,
  completed_date date,
  notes text,
  year int,
  recurrence text DEFAULT 'none' CHECK (recurrence IN ('none','monthly','quarterly','annual')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 15. Décisions en attente DG
CREATE TABLE public.pending_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  situation text NOT NULL,
  problem text NOT NULL,
  recommendation text NOT NULL,
  responsible_name text NOT NULL,
  responsible_role text NOT NULL,
  impact_delay text NOT NULL,
  impact_budget text NOT NULL,
  impact_objectives text NOT NULL,
  residual_risks text NOT NULL,
  next_review text NOT NULL,
  priority text DEFAULT 'medium' CHECK (priority IN ('critical','high','medium')),
  strategic_axis text NOT NULL,
  data_quality text DEFAULT 'complete' CHECK (data_quality IN ('complete','partial','insufficient')),
  deadline text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending','approved','deferred','rejected')),
  processing_notes text,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 16. Sites géolocalisés
CREATE TABLE public.geo_sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('datacenter','noeud_backbone','site_rural','antenne_relais','point_acces','bureau_regional','station_terrestre')),
  category text NOT NULL CHECK (category IN ('infrastructure_fibre','infrastructure_radio','datacenter','site_acces','administration')),
  region text NOT NULL,
  ville text NOT NULL,
  adresse text,
  lat numeric(10,7) NOT NULL,
  lng numeric(10,7) NOT NULL,
  status text DEFAULT 'actif' CHECK (status IN ('actif','en_construction','planifie','maintenance','hors_service')),
  capacite text,
  description text,
  date_commissioning date,
  operateur text,
  project_id uuid REFERENCES public.projects(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 17. Zones de couverture
CREATE TABLE public.geo_coverage_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('couverte_4g','couverte_3g','couverte_2g','partielle','zone_blanche')),
  region text NOT NULL,
  lat numeric(10,7) NOT NULL,
  lng numeric(10,7) NOT NULL,
  radius_km numeric(6,2) NOT NULL,
  population int DEFAULT 0,
  operateur text,
  technologie text,
  debit_moyen text,
  description text,
  date_releve date,
  polygon_coordinates jsonb DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 18. Segments backbone fibre
CREATE TABLE public.geo_backbone_segments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  start_point_name text NOT NULL,
  end_point_name text NOT NULL,
  start_lat numeric(10,7) NOT NULL,
  start_lng numeric(10,7) NOT NULL,
  end_lat numeric(10,7) NOT NULL,
  end_lng numeric(10,7) NOT NULL,
  distance_km numeric(8,2),
  capacite_gbps int,
  technologie text,
  status text DEFAULT 'operationnel' CHECK (status IN ('operationnel','en_deploiement','planifie','maintenance')),
  operateur text,
  date_mise_en_service date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ajouter colonnes manquantes à projects
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS programme_id uuid REFERENCES public.programmes(id);
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS priority text DEFAULT 'medium';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS risk_level text DEFAULT 'low';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS budget_consumed numeric DEFAULT 0;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS axe_acces_universel boolean DEFAULT false;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS axe_usage_universel boolean DEFAULT false;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS axe_competence_numerique boolean DEFAULT false;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS axe_gouvernance_interne boolean DEFAULT false;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS sponsor text;

-- RLS policies pour toutes les nouvelles tables (lecture publique pour les utilisateurs authentifiés)
ALTER TABLE public.strategic_axes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.objective_kpis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.risk_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pta_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pta_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.direction_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.governance_ratios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.governance_calendar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pending_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geo_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geo_coverage_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geo_backbone_segments ENABLE ROW LEVEL SECURITY;

-- Lecture authentifiée pour toutes les tables
CREATE POLICY "authenticated_read" ON public.strategic_axes FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.objective_kpis FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.programmes FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.employees FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.employee_stats FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.risks FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.risk_actions FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.pta_objectives FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.pta_activities FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.budgets FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.budget_lines FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.direction_budgets FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.governance_ratios FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.governance_calendar FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.pending_decisions FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.geo_sites FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.geo_coverage_zones FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated_read" ON public.geo_backbone_segments FOR SELECT TO authenticated USING (true);

-- Écriture PMO/Admin pour toutes les tables
CREATE POLICY "pmo_admin_write" ON public.strategic_axes FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.objective_kpis FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.programmes FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.employees FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.employee_stats FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.risks FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.risk_actions FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.pta_objectives FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.pta_activities FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.budgets FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.budget_lines FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.direction_budgets FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.governance_ratios FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.governance_calendar FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.pending_decisions FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.geo_sites FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.geo_coverage_zones FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_write" ON public.geo_backbone_segments FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) IN ('pmo','admin'));

-- Update PMO/Admin
CREATE POLICY "pmo_admin_update" ON public.strategic_axes FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.objective_kpis FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.programmes FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.employees FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.risks FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.risk_actions FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.pta_objectives FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.pta_activities FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.budgets FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.budget_lines FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.direction_budgets FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.governance_ratios FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.governance_calendar FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.pending_decisions FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.geo_sites FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.geo_coverage_zones FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
CREATE POLICY "pmo_admin_update" ON public.geo_backbone_segments FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) IN ('pmo','admin'));
