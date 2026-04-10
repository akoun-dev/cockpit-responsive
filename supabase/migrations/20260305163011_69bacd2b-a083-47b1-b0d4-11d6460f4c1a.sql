
-- Seed ALL KPI indicators from ANSUT spec into kpi_values
-- Uses NOT EXISTS to avoid duplicating existing data

WITH new_kpis (screen, category, kpi_code, kpi_label, unit, target_num, target_text) AS (
  VALUES
  -- ═══ GOUVERNANCE - Reporting réglementaire ═══
  ('gouvernance'::text, 'Reporting'::text, 'GOV_01'::text, 'Délai transmission états financiers au CA'::text, 'date'::text, NULL::numeric, 'Au plus tard le 15 mai N+1'::text),
  ('gouvernance', 'Reporting', 'GOV_02', 'Délai transmission états financiers à la DGPE', 'date', NULL, 'Au plus tard le 15 juin N+1'),
  ('gouvernance', 'Reporting', 'GOV_03', 'Délai transmission projet budget au CA', 'date', NULL, 'Au plus tard le 15 septembre N-1'),
  ('gouvernance', 'Reporting', 'GOV_04', 'Délai transmission projet budget à la DGPE', 'date', NULL, 'Au plus tard le 30 septembre N-1'),
  ('gouvernance', 'Reporting', 'GOV_05', 'Délai transmission exécution budgétaire trimestrielle au CA', 'date', NULL, '15 jours après fin trimestre'),
  ('gouvernance', 'Reporting', 'GOV_06', 'Délai transmission exécution budgétaire trimestrielle à la DGPE', 'date', NULL, '30 jours après fin trimestre'),
  ('gouvernance', 'Reporting', 'GOV_07', 'Délai transmission rapport activités aux Commissaires aux Comptes', 'date', NULL, 'Au plus tard le 31 août N'),
  ('gouvernance', 'Reporting', 'GOV_08', 'Délai publication états financiers journal annonces légales', 'date', NULL, 'Au plus tard le 31 juillet N+1'),
  ('gouvernance', 'Reporting', 'GOV_09', 'Taux de transmission informations trimestrielles', '%', 100, '100%'),

  -- ═══ GOUVERNANCE - Gouvernance et éthique ═══
  ('gouvernance', 'Gouvernance & Éthique', 'GOV_10', 'Nombre de réunions de Conseil d''administration', 'réunions', 4, 'Minimum 4'),
  ('gouvernance', 'Gouvernance & Éthique', 'GOV_11', 'Tenue des AG avant le 30 juin', 'date', NULL, 'AG au plus tard le 30 juin'),
  ('gouvernance', 'Gouvernance & Éthique', 'GOV_12', 'Proportion personnes sensibilisées contre la corruption', '%', 100, '100%'),
  ('gouvernance', 'Gouvernance & Éthique', 'GOV_13', 'Proportion personnes formées', '%', 100, '100%'),
  ('gouvernance', 'Gouvernance & Éthique', 'GOV_14', 'Proportion personnes sanctionnées sur fautes sanctionnables', '%', 100, '100%'),

  -- ═══ GOUVERNANCE - Marchés Publics ═══
  ('gouvernance', 'Marchés Publics', 'GOV_15', 'Taux d''exécution des marchés publics', '%', 100, '100%'),
  ('gouvernance', 'Marchés Publics', 'GOV_16', 'Taux des marchés conformes au Code des Marchés Publics', '%', 100, '100%'),

  -- ═══ GOUVERNANCE - Dons & Honoraires ═══
  ('gouvernance', 'Dons & Honoraires', 'GOV_17', 'Proportion des dons par rapport au CA', '%', 1, '≤ 1% du CA'),
  ('gouvernance', 'Dons & Honoraires', 'GOV_18', 'Part des honoraires dans le CA', '%', 4, '≤ 4%'),
  ('gouvernance', 'Dons & Honoraires', 'GOV_19', 'Part des relations publiques dans le CA', '%', 0.7, '≤ 0,7%'),

  -- ═══ FINANCE - Exécution budgétaire ═══
  ('finance', 'Exécution budgétaire', 'FIN_01', 'Taux d''exécution budgétaire du CA', '%', 100, '≥ 100%'),
  ('finance', 'Exécution budgétaire', 'FIN_02', 'Taux d''exécution budgétaire des charges', '%', 100, '≤ 100%'),
  ('finance', 'Exécution budgétaire', 'FIN_03', 'Taux d''exécution budgétaire par programme/projet', '%', 100, '100%'),
  ('finance', 'Exécution budgétaire', 'FIN_04', 'Part des charges d''exploitation dans le revenu', '%', 75, '≤ 75%'),

  -- ═══ FINANCE - Rentabilité ═══
  ('finance', 'Rentabilité', 'FIN_05', 'Marge brute d''exploitation (EBE)', '%', 30, '> 30%'),
  ('finance', 'Rentabilité', 'FIN_06', 'Rentabilité financière', '%', 5, '> 5%'),
  ('finance', 'Rentabilité', 'FIN_07', 'Charges financières rapportées à l''EBE', '%', 20, '< 20%'),

  -- ═══ FINANCE - Ressources spécifiques ═══
  ('finance', 'Ressources spécifiques', 'FIN_08', 'Revenus du Backbone', 'FCFA', NULL, 'Cible à définir'),

  -- ═══ FINANCE - Endettement ═══
  ('finance', 'Endettement', 'FIN_09', 'Capacité de remboursement', 'ans', 3, '3 ans'),
  ('finance', 'Endettement', 'FIN_10', 'Taux de couverture de la dette', 'ratio', 1.2, '≥ 1,2'),
  ('finance', 'Endettement', 'FIN_11', 'Ratio d''indépendance financière', '%', 50, '> 50%'),
  ('finance', 'Endettement', 'FIN_12', 'Capacité d''endettement', 'ans', 4, '3 ou 4 ans'),

  -- ═══ OPÉRATIONNEL - Infrastructure ═══
  ('operationnel', 'Infrastructure', 'OPE_01', 'Localités couvertes (connectivité rurale)', 'localités', 140, NULL),
  ('operationnel', 'Infrastructure', 'OPE_02', 'Personnes bénéficiant de la connectivité rurale', 'personnes', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_03', 'Linéaires prioritaires backbone construits', 'Km', 60, NULL),
  ('operationnel', 'Infrastructure', 'OPE_04', 'Longueur de fibre allumée', 'Km', 900, NULL),
  ('operationnel', 'Infrastructure', 'OPE_05', 'Nombre de sites allumés', 'sites', 16, NULL),
  ('operationnel', 'Infrastructure', 'OPE_06', 'Linéaire de FO posés', 'Km', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_07', 'Taux de réalisation travaux pose FO', '%', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_08', 'Linéaire de FO allumé', 'Km', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_09', 'Taux de réalisation travaux allumage FO', '%', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_10', 'Linéaire FO exploitable mis à disposition', 'Km', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_11', 'Taux linéaire FO exploitable mis à disposition', '%', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_12', 'Sites Point de Coupure installés', 'sites', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_13', 'Taux réalisation sites Point de Coupure', '%', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_14', 'Sites Point de Coupure mis en service', 'sites', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_15', 'Taux mise en service sites Point de Coupure', '%', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_16', 'Last Mile : Entités raccordées', 'entités', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_17', 'Taux de réalisation des fonctionnalités', '%', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_18', 'Taux de mise en service des fonctionnalités', '%', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_19', 'Taux de respect des DMR', '%', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_20', 'Taux de défauts techniques', '%', NULL, 'Cible à définir'),
  ('operationnel', 'Infrastructure', 'OPE_21', 'Taux de disponibilité des services', '%', NULL, 'Cible à définir'),

  -- ═══ OPÉRATIONNEL - Relations opérateurs ═══
  ('operationnel', 'Relations opérateurs', 'OPE_22', 'Linéaires mis à disposition de chaque opérateur', 'Km', NULL, 'Cible à définir'),
  ('operationnel', 'Relations opérateurs', 'OPE_23', 'Linéaires cumulés mis à disposition des opérateurs', 'Km', NULL, 'Cible à définir'),
  ('operationnel', 'Relations opérateurs', 'OPE_24', 'Respect des SLA avec les opérateurs', '%', NULL, 'Cible à définir'),

  -- ═══ OPÉRATIONNEL - Service universel ═══
  ('operationnel', 'Service universel', 'OPE_25', 'Établissements dotés de salle multimédia', 'établissements', 9, NULL),
  ('operationnel', 'Service universel', 'OPE_26', 'Établissements publics secondaires dotés de salle multimédia', 'établissements', 9, NULL),
  ('operationnel', 'Service universel', 'OPE_27', 'Universités dotées de salle multimédia', 'universités', NULL, 'Cible à définir'),
  ('operationnel', 'Service universel', 'OPE_28', 'Administrations publiques dotées de salle multimédia', 'administrations', NULL, 'Cible à définir'),
  ('operationnel', 'Service universel', 'OPE_29', 'Associations/ONG dotés de salle multimédia', 'associations', NULL, 'Cible à définir'),
  ('operationnel', 'Service universel', 'OPE_30', 'Équipements distribués (PEUB)', 'équipements', NULL, 'Cible à définir'),
  ('operationnel', 'Service universel', 'OPE_31', 'Personnes formées domaine innovation', 'personnes', NULL, 'Cible à définir'),
  ('operationnel', 'Service universel', 'OPE_32', 'CICN réalisés universités et grandes écoles', 'CICN', NULL, 'Cible à définir'),

  -- ═══ OPÉRATIONNEL - Projets & Programmes ═══
  ('operationnel', 'Projets & Programmes', 'OPE_33', 'Écart budgétaire (Variance Coût)', 'FCFA', NULL, 'Non définie'),
  ('operationnel', 'Projets & Programmes', 'OPE_34', 'Taux d''exécution budgétaire (paiements)', '%', NULL, 'Non définie'),
  ('operationnel', 'Projets & Programmes', 'OPE_35', 'Taux de consommation budgétaire pluriannuel', '%', NULL, 'Non définie'),
  ('operationnel', 'Projets & Programmes', 'OPE_36', 'Variance des délais', 'jours', NULL, 'Non définie'),
  ('operationnel', 'Projets & Programmes', 'OPE_37', 'Taux d''avancement des jalons', '%', NULL, 'Non définie'),
  ('operationnel', 'Projets & Programmes', 'OPE_38', 'Taux de conformité des livrables', '%', NULL, 'Non définie'),
  ('operationnel', 'Projets & Programmes', 'OPE_39', 'Taux d''achèvement des livrables', '%', NULL, 'Non définie'),
  ('operationnel', 'Projets & Programmes', 'OPE_40', 'Taux de changements de scope approuvé', '%', NULL, 'Non définie'),
  ('operationnel', 'Projets & Programmes', 'OPE_41', 'Procédures dématérialisés', 'procédures', NULL, 'Cible à définir'),
  ('operationnel', 'Projets & Programmes', 'OPE_42', 'Start-up accompagnés', 'start-up', NULL, 'Cible à définir'),
  ('operationnel', 'Projets & Programmes', 'OPE_43', 'Nouveaux e-Services déployés', 'e-Services', NULL, 'Cible à définir'),
  ('operationnel', 'Projets & Programmes', 'OPE_44', 'Projets Smart City réalisés', 'projets', NULL, 'Cible à définir'),
  ('operationnel', 'Projets & Programmes', 'OPE_45', 'Taux de réalisation projets Smart City', '%', NULL, 'Cible à définir'),
  ('operationnel', 'Projets & Programmes', 'OPE_46', 'Entités connectées au CCTD', 'entités', NULL, 'Cible à définir'),

  -- ═══ RH ═══
  ('rh', 'Effectifs', 'RH_01', 'Ratio du turn-over', '%', 5, '< 5%'),
  ('rh', 'Effectifs', 'RH_02', 'Répartition par type de contrat', 'contrats', NULL, NULL),
  ('rh', 'Effectifs', 'RH_03', 'Ratio hommes/femmes', '%', NULL, NULL),
  ('rh', 'Effectifs', 'RH_04', 'Ratio effectif administratif vs technique', '%', NULL, NULL),
  ('rh', 'Effectifs', 'RH_05', 'Taux d''encadrement', '%', 35, '≥ 35%'),
  ('rh', 'Effectifs', 'RH_06', 'Taux de croissance des effectifs', '%', NULL, NULL),
  ('rh', 'Performance', 'RH_07', 'Taux réalisation objectifs stratégiques par direction', '%', NULL, NULL),
  ('rh', 'Performance', 'RH_08', 'Taux d''absentéisme', '%', NULL, NULL),
  ('rh', 'Développement compétences', 'RH_09', 'Taux d''exécution du plan de formation', '%', NULL, NULL),
  ('rh', 'Développement compétences', 'RH_10', 'Taux de satisfaction des apprenants', '%', NULL, NULL),
  ('rh', 'Maîtrise coûts RH', 'RH_11', 'Taux maîtrise ratio CP/CA', '%', 26, '≤ 26%'),
  ('rh', 'Maîtrise coûts RH', 'RH_12', 'Taux maîtrise de la masse salariale', '%', 80, '80%'),

  -- ═══ RISQUE ═══
  ('risque', 'Stratégique', 'RIS_01', 'Nombre de projets interrompus', 'projets', 0, '0'),
  ('risque', 'Stratégique', 'RIS_02', 'Taux de projets en retard', '%', 10, '< 10%'),
  ('risque', 'Financier', 'RIS_03', 'Taux de remboursement dettes fiscales', '%', 99, '= 99%'),
  ('risque', 'Financier', 'RIS_04', 'Taux de dépassement budgétaire', '%', 1, '< 1%'),
  ('risque', 'Opérationnel', 'RIS_05', 'Taux résolution incidents RNHD', '%', 95, '> 95%'),
  ('risque', 'Opérationnel', 'RIS_06', 'Incidents opérationnels non résolus dans les délais', 'incidents', 0, '0'),
  ('risque', 'Opérationnel', 'RIS_07', 'Postes clés vacants', 'postes', 0, '0'),
  ('risque', 'Opérationnel', 'RIS_08', 'Temps de vacance des postes clés', 'semaines', 4, '< 4 semaines'),
  ('risque', 'Opérationnel', 'RIS_09', 'Taux actifs non couverts par assurance', '%', 0.1, '< 0,1%'),
  ('risque', 'Technologique', 'RIS_10', 'Taux d''intrusion dans le système', '%', 0.1, '< 0,1%'),
  ('risque', 'Technologique', 'RIS_11', 'Nombre de tentatives (mensuel)', 'tentatives', NULL, 'Cible à définir'),
  ('risque', 'Technologique', 'RIS_12', 'Temps indisponibilité applications critiques', 'heures', 3, '< 3 heures'),
  ('risque', 'Technologique', 'RIS_13', 'Taux résolution incidents critiques', '%', 95, '> 95%'),
  ('risque', 'Gouvernance', 'RIS_14', 'Taux plans d''actions non mis en œuvre dans les délais', '%', 5, '< 5%'),

  -- ═══ PTA ═══
  ('pta', 'Gouvernance', 'PTA_01', 'Réunions CA tenues dans les délais', 'réunions', 4, 'Minimum 4'),
  ('pta', 'Gouvernance', 'PTA_02', 'Taux marchés conformes Code Marchés Publics', '%', 100, '100%'),
  ('pta', 'Opérationnel', 'PTA_03', 'Linéaires prioritaires backbone construits', 'Km', 60, NULL),
  ('pta', 'Opérationnel', 'PTA_04', 'Respect SLA opérateurs', '%', NULL, 'Cible à définir'),
  ('pta', 'Opérationnel', 'PTA_05', 'Linéaire FO déployé et exploitable', 'Km', NULL, 'Cible à définir'),
  ('pta', 'Opérationnel', 'PTA_06', 'Linéaire FO allumé', 'Km', NULL, 'Cible à définir'),
  ('pta', 'Opérationnel', 'PTA_07', 'Nouveaux e-Services déployés', 'e-Services', NULL, 'Cible à définir'),
  ('pta', 'Opérationnel', 'PTA_08', 'Procédures dématérialisés', 'procédures', NULL, 'Cible à définir'),
  ('pta', 'Opérationnel', 'PTA_09', 'Taux réalisation projets Smart City', '%', NULL, 'Cible à définir'),
  ('pta', 'Opérationnel', 'PTA_10', 'Personnes formées innovation', 'personnes', NULL, 'Cible à définir'),
  ('pta', 'Finance', 'PTA_11', 'Taux exécution budgétaire par programme/projet', '%', 100, '100%'),
  ('pta', 'Finance', 'PTA_12', 'Marge brute d''exploitation (EBE)', '%', 30, '> 30%'),
  ('pta', 'Finance', 'PTA_13', 'Ratio d''indépendance financière', '%', 50, '> 50%')
)
INSERT INTO kpi_values (screen, category, kpi_code, kpi_label, unit, target_num, target_text, period_year, status)
SELECT n.screen, n.category, n.kpi_code, n.kpi_label, n.unit, n.target_num, n.target_text, 2026, 'neutral'
FROM new_kpis n
WHERE NOT EXISTS (
  SELECT 1 FROM kpi_values kv
  WHERE kv.kpi_code = n.kpi_code AND kv.screen = n.screen AND kv.period_year = 2026
);
