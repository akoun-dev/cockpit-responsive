
-- Table: operational_indicators
CREATE TABLE public.operational_indicators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  value_num numeric,
  target_num numeric,
  unit text DEFAULT '',
  category text NOT NULL,
  year integer NOT NULL DEFAULT 2026,
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.operational_indicators ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated_read" ON public.operational_indicators FOR SELECT TO authenticated USING (true);
CREATE POLICY "pmo_admin_write" ON public.operational_indicators FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo','admin']));
CREATE POLICY "pmo_admin_update" ON public.operational_indicators FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo','admin']));

-- Table: risk_incidents
CREATE TABLE public.risk_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  title text NOT NULL,
  severity text DEFAULT 'medium',
  status text DEFAULT 'open',
  opened_at timestamptz DEFAULT now(),
  resolved_at timestamptz,
  resolution_target_hours integer DEFAULT 48,
  year integer DEFAULT 2026
);
ALTER TABLE public.risk_incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated_read" ON public.risk_incidents FOR SELECT TO authenticated USING (true);
CREATE POLICY "pmo_admin_write" ON public.risk_incidents FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo','admin']));
CREATE POLICY "pmo_admin_update" ON public.risk_incidents FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo','admin']));

-- Table: hr_training
CREATE TABLE public.hr_training (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  status text DEFAULT 'planned',
  participants_count integer DEFAULT 0,
  satisfaction_score numeric,
  budget_allocated numeric DEFAULT 0,
  budget_consumed numeric DEFAULT 0,
  year integer DEFAULT 2026,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.hr_training ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated_read" ON public.hr_training FOR SELECT TO authenticated USING (true);
CREATE POLICY "pmo_admin_write" ON public.hr_training FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo','admin']));
CREATE POLICY "pmo_admin_update" ON public.hr_training FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo','admin']));

-- Add columns to employees
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS category text DEFAULT 'technique';
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS grade text DEFAULT 'agent';

-- Seed operational_indicators
INSERT INTO public.operational_indicators (code, label, value_num, target_num, unit, category, year) VALUES
  ('OPE-FO-POSE', 'Linéaire FO posé', 1850, 3000, 'km', 'infrastructure_fo', 2026),
  ('OPE-FO-ALLUME', 'Linéaire FO allumé', 1420, 2500, 'km', 'infrastructure_fo', 2026),
  ('OPE-FO-EXPLOITABLE', 'Linéaire FO exploitable', 1200, 2000, 'km', 'infrastructure_fo', 2026),
  ('OPE-FIBRE-ALLUMEE', 'Fibre allumée totale', 980, 1500, 'km', 'infrastructure_fo', 2026),
  ('OPE-SITES-ALLUMES', 'Sites allumés', 145, 200, '', 'infrastructure_fo', 2026),
  ('OPE-POINTS-COUPURE', 'Points de coupure réseau', 12, 5, '', 'infrastructure_fo', 2026),
  ('OPE-SALLES-MULTIMEDIA', 'Salles multimédia équipées', 38, 60, '', 'service_universel', 2026),
  ('OPE-EQUIP-PEUB', 'Équipements PEUB installés', 120, 200, '', 'service_universel', 2026),
  ('OPE-FORMATIONS-INNOV', 'Formations innovation réalisées', 15, 25, '', 'service_universel', 2026),
  ('OPE-PERSONNES-FORMEES', 'Personnes formées au numérique', 3200, 5000, '', 'service_universel', 2026),
  ('OPE-SMART-CITY-PROJ', 'Projets Smart City actifs', 3, 5, '', 'smart_city', 2026),
  ('OPE-PROCEDURES-DEMAT', 'Procédures dématérialisées', 18, 30, '', 'smart_city', 2026),
  ('OPE-ESERVICES', 'e-Services déployés', 12, 20, '', 'smart_city', 2026),
  ('OPE-CCTD', 'CCTD déployés', 5, 10, '', 'smart_city', 2026),
  ('OPE-SLA-OPERATEURS', 'Conformité SLA opérateurs', 82, 95, '%', 'relations_operateurs', 2026),
  ('OPE-CONTRATS-CONFORMES', 'Contrats conformes opérateurs', 88, 95, '%', 'relations_operateurs', 2026);

-- Seed risk_incidents
INSERT INTO public.risk_incidents (category, title, severity, status, opened_at, resolved_at, resolution_target_hours, year) VALUES
  ('rnhd', 'Coupure fibre tronçon Abidjan-Yamoussoukro', 'high', 'resolved', '2026-01-15 08:00:00+00', '2026-01-15 14:00:00+00', 24, 2026),
  ('rnhd', 'Dégradation débit site Bouaké', 'medium', 'resolved', '2026-02-03 10:00:00+00', '2026-02-04 09:00:00+00', 48, 2026),
  ('rnhd', 'Panne commutateur nœud San Pedro', 'high', 'open', '2026-03-01 06:00:00+00', NULL, 24, 2026),
  ('technologique', 'Tentative intrusion pare-feu principal', 'high', 'resolved', '2026-01-20 22:00:00+00', '2026-01-21 02:00:00+00', 4, 2026),
  ('technologique', 'Scan de ports détecté serveur backup', 'medium', 'resolved', '2026-02-10 15:00:00+00', '2026-02-10 16:30:00+00', 4, 2026),
  ('technologique', 'Phishing ciblé direction générale', 'high', 'resolved', '2026-02-25 09:00:00+00', '2026-02-25 10:00:00+00', 2, 2026),
  ('technologique', 'Vulnérabilité CVE détectée sur ERP', 'medium', 'open', '2026-03-05 08:00:00+00', NULL, 72, 2026),
  ('assurance', 'Matériel réseau non couvert site Korhogo', 'low', 'open', '2026-01-01 00:00:00+00', NULL, 720, 2026);

-- Seed hr_training
INSERT INTO public.hr_training (title, status, participants_count, satisfaction_score, budget_allocated, budget_consumed, year) VALUES
  ('Formation cybersécurité', 'completed', 45, 4.2, 15000000, 14500000, 2026),
  ('Certification PMP chefs de projet', 'completed', 8, 4.5, 25000000, 24000000, 2026),
  ('Formation Excel avancé', 'completed', 30, 3.8, 5000000, 4800000, 2026),
  ('Formation leadership management', 'planned', 20, NULL, 12000000, 0, 2026),
  ('Séminaire gestion des risques', 'planned', 15, NULL, 8000000, 0, 2026),
  ('Formation Dynamics 365', 'completed', 12, 4.0, 18000000, 17500000, 2026),
  ('Atelier communication interne', 'cancelled', 25, NULL, 6000000, 0, 2026);
