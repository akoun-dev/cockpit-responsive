
-- Table: p2p_checklists
CREATE TABLE public.p2p_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  step text NOT NULL,
  item_order integer NOT NULL,
  label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.p2p_checklists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "p2p_checklists_read" ON public.p2p_checklists FOR SELECT TO authenticated USING (true);
CREATE POLICY "p2p_checklists_write" ON public.p2p_checklists FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "p2p_checklists_update" ON public.p2p_checklists FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));

-- Table: p2p_checklist_progress
CREATE TABLE public.p2p_checklist_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id uuid NOT NULL REFERENCES public.p2p_timeline(id) ON DELETE CASCADE,
  checklist_item_id uuid NOT NULL REFERENCES public.p2p_checklists(id) ON DELETE CASCADE,
  completed boolean NOT NULL DEFAULT false,
  completed_by uuid,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(pipeline_id, checklist_item_id)
);

ALTER TABLE public.p2p_checklist_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "p2p_progress_read" ON public.p2p_checklist_progress FOR SELECT TO authenticated USING (true);
CREATE POLICY "p2p_progress_write" ON public.p2p_checklist_progress FOR INSERT TO authenticated WITH CHECK (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));
CREATE POLICY "p2p_progress_update" ON public.p2p_checklist_progress FOR UPDATE TO authenticated USING (get_user_role(auth.uid()) = ANY (ARRAY['pmo'::text, 'admin'::text]));

-- Seed 29 checklist items
INSERT INTO public.p2p_checklists (step, item_order, label) VALUES
-- DA (4 items)
('DA', 1, 'Besoin exprimé et validé par le demandeur'),
('DA', 2, 'Spécifications techniques rédigées'),
('DA', 3, 'Budget disponible vérifié'),
('DA', 4, 'DA créée dans D365'),
-- VAL (4 items)
('VAL', 1, 'Validation hiérarchique obtenue'),
('VAL', 2, 'Contrôle budgétaire effectué'),
('VAL', 3, 'Approbation DFC enregistrée'),
('VAL', 4, 'Workflow de validation complété'),
-- REC (4 items)
('REC', 1, 'Consultation fournisseurs lancée'),
('REC', 2, 'Offres reçues et comparées'),
('REC', 3, 'PV de sélection établi'),
('REC', 4, 'Fournisseur retenu notifié'),
-- BC (4 items)
('BC', 1, 'Bon de commande généré dans D365'),
('BC', 2, 'Conditions contractuelles vérifiées'),
('BC', 3, 'BC signé par le DG'),
('BC', 4, 'BC transmis au fournisseur'),
-- LIVR (5 items)
('LIVR', 1, 'Avis de livraison reçu'),
('LIVR', 2, 'Réception physique effectuée'),
('LIVR', 3, 'Contrôle qualité validé'),
('LIVR', 4, 'PV de réception signé'),
('LIVR', 5, 'Entrée en stock enregistrée'),
-- SF (4 items)
('SF', 1, 'Facture fournisseur reçue'),
('SF', 2, 'Rapprochement BC/BL/Facture'),
('SF', 3, 'Saisie facture dans D365'),
('SF', 4, 'Validation comptable effectuée'),
-- PAY (4 items)
('PAY', 1, 'Échéancier de paiement établi'),
('PAY', 2, 'Ordre de paiement généré'),
('PAY', 3, 'Visa trésorier obtenu'),
('PAY', 4, 'Paiement exécuté et notifié');
