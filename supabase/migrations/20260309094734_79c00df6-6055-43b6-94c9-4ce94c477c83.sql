
INSERT INTO public.governance_ratios (code, name, category, current_value, target_value, formula, description, status, year, period) VALUES
  ('charges_exploitation_produits', 'Part charges exploitation / produits', 'OHADA', 72.5, 80, 'Charges exploitation / Produits exploitation × 100', 'Mesure la part des charges dans les produits', 'compliant', 2026, 'Annuel'),
  ('ebe_ca', 'Marge brute exploitation (EBE/CA)', 'OHADA', 18.3, 15, 'EBE / Chiffre d''affaires × 100', 'Excédent brut d''exploitation rapporté au CA', 'compliant', 2026, 'Annuel'),
  ('rentabilite_financiere', 'Rentabilité financière', 'OHADA', 8.7, 5, 'Résultat net / Capitaux propres × 100', 'Rendement des capitaux propres', 'compliant', 2026, 'Annuel'),
  ('charges_fin_ebe', 'Charges financières / EBE', 'OHADA', 22.1, 30, 'Charges financières / EBE × 100', 'Poids des charges financières sur l''exploitation', 'compliant', 2026, 'Annuel'),
  ('capacite_remboursement', 'Capacité de remboursement', 'OHADA', 2.4, 3, 'Emprunts / EBE', 'Nombre d''années pour rembourser la dette avec l''EBE', 'compliant', 2026, 'Annuel'),
  ('couverture_dette', 'Taux couverture dette', 'OHADA', 142, 100, 'EBE / Service de la dette × 100', 'Capacité à couvrir le service de la dette', 'compliant', 2026, 'Annuel'),
  ('independance_financiere', 'Ratio indépendance financière', 'OHADA', 62.3, 50, 'Capitaux propres / Total bilan × 100', 'Autonomie financière de la structure', 'compliant', 2026, 'Annuel'),
  ('capacite_endettement', 'Capacité d''endettement', 'OHADA', 58.1, 50, 'Capitaux propres / (Capitaux propres + Dettes MLT) × 100', 'Marge d''endettement restante', 'compliant', 2026, 'Annuel'),
  ('charges_personnel_ca', 'Ratio charges personnel / CA', 'OHADA', 35.2, 40, 'Charges personnel / CA × 100', 'Poids de la masse salariale', 'compliant', 2026, 'Annuel'),
  ('dons_ca', 'Ratio Dons / CA', 'Conformité OHADA', 0.6, 1, 'Dons / CA × 100', 'Conformité OHADA : Dons ≤ 1% du CA', 'compliant', 2026, 'Annuel'),
  ('honoraires_ca', 'Ratio Honoraires / CA', 'Conformité OHADA', 2.8, 4, 'Honoraires / CA × 100', 'Conformité OHADA : Honoraires ≤ 4% du CA', 'compliant', 2026, 'Annuel'),
  ('remuneration_pca_ca', 'Rémunération PCA / CA', 'Conformité OHADA', 0.45, 0.7, 'Rémunération PCA / CA × 100', 'Conformité OHADA : Rém. PCA ≤ 0.7% du CA', 'compliant', 2026, 'Annuel')
ON CONFLICT (code) DO UPDATE SET
  current_value = EXCLUDED.current_value,
  target_value = EXCLUDED.target_value,
  formula = EXCLUDED.formula,
  description = EXCLUDED.description,
  updated_at = now();
