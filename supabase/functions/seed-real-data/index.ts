import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// ── HARDCODED DATA ──

const axesCASA = [
  { code: 'AU', name: 'Accès Universel', description: "Développer une infrastructure numérique de classe mondiale pour connecter tous les Ivoiriens. Cet axe couvre le déploiement du backbone national, la connectivité rurale et le RNHD.", icon: 'Network', color: '#003366', target_value: 100, current_value: 0, weight: 25, display_order: 1 },
  { code: 'UU', name: 'Usage Universel', description: "Accélérer la transformation digitale des services publics et de l'économie. Cet axe couvre les projets e-Education, e-Agriculture, e-Gouv, Smart City et PEUB.", icon: 'Zap', color: '#FF6B00', target_value: 100, current_value: 0, weight: 25, display_order: 2 },
  { code: 'CNU', name: 'Compétence Numérique Universelle', description: "Former et accompagner les talents numériques de demain. Cet axe couvre les programmes de formation, l'ANSUT Academy et le développement des compétences digitales.", icon: 'GraduationCap', color: '#00A86B', target_value: 100, current_value: 0, weight: 25, display_order: 3 },
  { code: 'GI', name: 'Gouvernance Interne', description: "Renforcer la gouvernance numérique et la sécurité des systèmes d'information. Cet axe couvre l'ERP, le Digital Workspace, l'archivage et la conduite du changement.", icon: 'Shield', color: '#8B5CF6', target_value: 100, current_value: 0, weight: 25, display_order: 4 },
];

const ratiosOHADA = [
  { name: 'Ratio de liquidité générale', code: 'R1-LIQ', category: 'liquidite', description: 'Actif circulant / Passif circulant. Mesure la capacité à honorer les dettes à court terme.', formula: 'Actif circulant / Passif circulant', current_value: 1.25, target_value: 1.00, status: 'compliant', period: '2026-01', year: 2026 },
  { name: 'Ratio de solvabilité', code: 'R2-SOL', category: 'solvabilite', description: "Capitaux propres / Total bilan. Mesure l'autonomie financière.", formula: 'Capitaux propres / Total bilan', current_value: 0.45, target_value: 0.50, status: 'warning', period: '2026-01', year: 2026 },
  { name: "Ratio d'endettement", code: 'R3-END', category: 'endettement', description: "Dettes totales / Capitaux propres. Mesure le niveau d'endettement.", formula: 'Dettes totales / Capitaux propres', current_value: 0.35, target_value: 0.40, status: 'compliant', period: '2026-01', year: 2026 },
  { name: 'Ratio de rentabilité', code: 'R4-REN', category: 'rentabilite', description: 'Résultat net / Capitaux propres. Mesure la rentabilité des fonds propres.', formula: 'Résultat net / Capitaux propres', current_value: 0.12, target_value: 0.10, status: 'compliant', period: '2026-01', year: 2026 },
  { name: 'Ratio de couverture des charges', code: 'R5-COV', category: 'couverture', description: "Produits d'exploitation / Charges d'exploitation. Mesure l'équilibre d'exploitation.", formula: "Produits d'exploitation / Charges d'exploitation", current_value: 1.80, target_value: 1.50, status: 'compliant', period: '2026-01', year: 2026 },
];

const calendarEvents = [
  { event_type: 'AG', title: 'Assemblée Générale Ordinaire 2026', description: 'Approbation des comptes 2025 et budget 2026', due_date: '2026-02-15', reminder_days: 15, status: 'pending', responsible_direction: 'DDG', responsible_name: 'Directeur Général', documents_required: "Rapport d'activité 2025, États financiers 2025, Budget 2026, PV CA", year: 2026, recurrence: 'annual' },
  { event_type: 'CA', title: "Conseil d'Administration Q1 2026", description: "Revue des performances Q4 2025 et validation du plan d'action Q1 2026", due_date: '2026-01-25', reminder_days: 7, status: 'completed', responsible_direction: 'DDG', responsible_name: 'Secrétaire du CA', documents_required: "Tableau de bord Q4, Plan d'action Q1, Note de conjoncture", year: 2026, recurrence: 'quarterly' },
  { event_type: 'CA', title: "Conseil d'Administration Q2 2026", description: "Revue des performances Q1 2026 et validation du plan d'action Q2 2026", due_date: '2026-04-20', reminder_days: 7, status: 'pending', responsible_direction: 'DDG', responsible_name: 'Secrétaire du CA', documents_required: "Tableau de bord Q1, Plan d'action Q2, Rapport PMO", year: 2026, recurrence: 'quarterly' },
  { event_type: 'DGPE', title: 'Rapport mensuel DGPE - Janvier 2026', description: "Transmission du rapport mensuel d'activité à la DGPE", due_date: '2026-02-10', reminder_days: 5, status: 'pending', responsible_direction: 'DFC', responsible_name: 'Directeur DFC', documents_required: "Rapport d'activité mensuel, État d'exécution budgétaire, Tableau des marchés", year: 2026, recurrence: 'monthly' },
  { event_type: 'DGPE', title: 'Rapport trimestriel DGPE - Q1 2026', description: "Transmission du rapport trimestriel d'activité à la DGPE", due_date: '2026-04-15', reminder_days: 10, status: 'pending', responsible_direction: 'DFC', responsible_name: 'Directeur DFC', documents_required: "Rapport trimestriel, États financiers Q1, Plan de passation des marchés", year: 2026, recurrence: 'quarterly' },
  { event_type: 'audit', title: 'Audit interne - Processus achats', description: 'Audit du processus Procure-to-Pay et conformité aux procédures', due_date: '2026-03-15', reminder_days: 14, status: 'pending', responsible_direction: 'DDG', responsible_name: 'Auditeur Interne', documents_required: "Plan d'audit, Checklist conformité, Échantillon de marchés", year: 2026, recurrence: 'none' },
  { event_type: 'budget', title: 'Révision budgétaire mi-année 2026', description: "Ajustement du budget 2026 basé sur l'exécution du S1", due_date: '2026-07-15', reminder_days: 14, status: 'pending', responsible_direction: 'DFC', responsible_name: 'Directeur DFC', documents_required: "État d'exécution S1, Prévisions S2, Note de révision", year: 2026, recurrence: 'annual' },
  { event_type: 'rapport_annuel', title: "Rapport annuel d'activité 2025", description: "Finalisation et publication du rapport annuel d'activité 2025", due_date: '2026-02-28', reminder_days: 21, status: 'in_progress', responsible_direction: 'DRHC', responsible_name: 'Directeur DRHC', documents_required: "Données des directions, Photos projets, Témoignages, Infographies", year: 2026, recurrence: 'annual' },
];

// P2P demo data removed — real data comes from D365 sync

const slaAlerts = [
  { alert_type: 'warning', entity_type: 'p2p', entity_id: 'BC-2026-002', title: 'Retard validation budget', message: 'Le processus BC-2026-002 (Huawei) a dépassé le SLA de validation budget de 2 jours.', days_overdue: 2, sla_target: 5, actual_duration: 7, status: 'active' },
  { alert_type: 'breach', entity_type: 'p2p', entity_id: 'BC-2026-003', title: 'Dépassement SLA sélection fournisseur', message: 'Le processus BC-2026-003 (SNDI) a dépassé le SLA de sélection fournisseur de 6 jours.', days_overdue: 6, sla_target: 14, actual_duration: 20, status: 'active' },
  { alert_type: 'warning', entity_type: 'calendar', entity_id: 'AG-2026', title: 'AG dans 10 jours', message: "L'Assemblée Générale Ordinaire 2026 est prévue dans 10 jours. Vérifier la préparation des documents.", days_overdue: -10, sla_target: 15, actual_duration: null, status: 'active' },
];

const ptaObjectives = [
  { reference: "PTA-2026-AU-001", name: "Déploiement RNHD Phase 2", description: "Extension du Réseau National Haut Débit vers 50 nouvelles localités", year: 2026, strategic_axis: "AU", responsible_direction: "DDIR", responsible_name: "Directeur DDIR", target_value: 50, current_value: 18, unit: "localités", budget_allocated: 2500000000, budget_consumed: 850000000, priority: "critical", weight: 15 },
  { reference: "PTA-2026-AU-002", name: "Connectivité rurale 2026", description: "Connexion de 30 villages en zones blanches", year: 2026, strategic_axis: "AU", responsible_direction: "DDIR", responsible_name: "Chef Projet Infrastructure", target_value: 30, current_value: 8, unit: "villages", budget_allocated: 1200000000, budget_consumed: 320000000, priority: "high", weight: 10 },
  { reference: "PTA-2026-AU-003", name: "Maintenance réseau backbone", description: "Maintenance préventive et corrective du backbone national", year: 2026, strategic_axis: "AU", responsible_direction: "DDIR", responsible_name: "Responsable Maintenance", target_value: 100, current_value: 45, unit: "%", budget_allocated: 450000000, budget_consumed: 180000000, priority: "medium", weight: 8 },
  { reference: "PTA-2026-AU-004", name: "Smart City Abidjan Phase 1", description: "Déploiement infrastructure Smart City dans 5 communes", year: 2026, strategic_axis: "AU", responsible_direction: "DDIR", responsible_name: "Chef Projet Smart City", target_value: 5, current_value: 1, unit: "communes", budget_allocated: 800000000, budget_consumed: 150000000, priority: "high", weight: 8 },
  { reference: "PTA-2026-UU-001", name: "Plateforme e-Education nationale", description: "Déploiement de la plateforme dans 200 établissements", year: 2026, strategic_axis: "UU", responsible_direction: "DSIS", responsible_name: "Chef Projet e-Education", target_value: 200, current_value: 85, unit: "établissements", budget_allocated: 600000000, budget_consumed: 280000000, priority: "critical", weight: 12 },
  { reference: "PTA-2026-UU-002", name: "Télémédecine régionale", description: "Équipement de 50 centres de santé en télémédecine", year: 2026, strategic_axis: "UU", responsible_direction: "DSIS", responsible_name: "Chef Projet e-Santé", target_value: 50, current_value: 22, unit: "centres", budget_allocated: 400000000, budget_consumed: 175000000, priority: "high", weight: 10 },
  { reference: "PTA-2026-UU-003", name: "Portail e-Services citoyens", description: "Mise en ligne de 20 nouveaux services administratifs", year: 2026, strategic_axis: "UU", responsible_direction: "DSIS", responsible_name: "Chef Projet e-Gouvernement", target_value: 20, current_value: 12, unit: "services", budget_allocated: 350000000, budget_consumed: 200000000, priority: "high", weight: 8 },
  { reference: "PTA-2026-CNU-001", name: "Formation numérique grand public", description: "Formation de 5000 citoyens aux compétences numériques de base", year: 2026, strategic_axis: "CNU", responsible_direction: "DRHC", responsible_name: "Directeur DRHC", target_value: 5000, current_value: 1800, unit: "personnes", budget_allocated: 250000000, budget_consumed: 95000000, priority: "high", weight: 10 },
  { reference: "PTA-2026-CNU-002", name: "Certification professionnelle IT", description: "Certification de 500 professionnels IT", year: 2026, strategic_axis: "CNU", responsible_direction: "DRHC", responsible_name: "Responsable Formation", target_value: 500, current_value: 180, unit: "certifiés", budget_allocated: 180000000, budget_consumed: 65000000, priority: "medium", weight: 6 },
  { reference: "PTA-2026-CNU-003", name: "Incubateur startups numériques", description: "Accompagnement de 30 startups numériques", year: 2026, strategic_axis: "CNU", responsible_direction: "PMO", responsible_name: "Chef Projet Innovation", target_value: 30, current_value: 12, unit: "startups", budget_allocated: 200000000, budget_consumed: 80000000, priority: "medium", weight: 5 },
  { reference: "PTA-2026-GI-001", name: "Transformation digitale interne", description: "Digitalisation de 15 processus métiers internes", year: 2026, strategic_axis: "GI", responsible_direction: "DTDI", responsible_name: "Chef Projet Transformation", target_value: 15, current_value: 8, unit: "processus", budget_allocated: 300000000, budget_consumed: 150000000, priority: "high", weight: 8 },
  { reference: "PTA-2026-GI-002", name: "Renforcement PMO", description: "Mise en place d'outils et processus PMO avancés", year: 2026, strategic_axis: "GI", responsible_direction: "DDG", responsible_name: "Directeur PMO", target_value: 100, current_value: 65, unit: "%", budget_allocated: 150000000, budget_consumed: 95000000, priority: "medium", weight: 5 },
  { reference: "PTA-2026-GI-003", name: "Cybersécurité et conformité", description: "Mise en conformité ISO 27001 et renforcement sécurité", year: 2026, strategic_axis: "GI", responsible_direction: "DTDI", responsible_name: "RSSI", target_value: 100, current_value: 55, unit: "%", budget_allocated: 200000000, budget_consumed: 110000000, priority: "critical", weight: 8 },
  { reference: "PTA-2026-GI-004", name: "Optimisation processus RH", description: "Digitalisation de la gestion RH et paie", year: 2026, strategic_axis: "GI", responsible_direction: "DRHC", responsible_name: "Directeur DRHC", target_value: 100, current_value: 70, unit: "%", budget_allocated: 120000000, budget_consumed: 85000000, priority: "medium", weight: 4 },
  { reference: "PTA-2026-GI-005", name: "Reporting et tableaux de bord", description: "Mise en place du cockpit de pilotage DG", year: 2026, strategic_axis: "GI", responsible_direction: "DDG", responsible_name: "Chef Projet BI", target_value: 100, current_value: 85, unit: "%", budget_allocated: 100000000, budget_consumed: 85000000, priority: "high", weight: 5 },
];

const ptaActivitiesData = [
  { objectiveRef: "PTA-2026-AU-001", reference: "ACT-AU-001-Q1-01", name: "Études techniques sites Phase 2", quarter: 1, status: "completed", progress: 100, planned_start_date: "2026-01-15", planned_end_date: "2026-02-28", actual_start_date: "2026-01-15", actual_end_date: "2026-02-25", responsible_name: "Ingénieur Études", budget_allocated: 150000000, budget_consumed: 145000000 },
  { objectiveRef: "PTA-2026-AU-001", reference: "ACT-AU-001-Q1-02", name: "Acquisition équipements fibre", quarter: 1, status: "in_progress", progress: 75, planned_start_date: "2026-02-01", planned_end_date: "2026-03-31", actual_start_date: "2026-02-05", responsible_name: "Responsable Achats", budget_allocated: 500000000, budget_consumed: 350000000 },
  { objectiveRef: "PTA-2026-AU-001", reference: "ACT-AU-001-Q2-01", name: "Déploiement fibre 20 localités", quarter: 2, status: "in_progress", progress: 40, planned_start_date: "2026-04-01", planned_end_date: "2026-06-30", actual_start_date: "2026-04-05", responsible_name: "Chef Chantier", budget_allocated: 800000000, budget_consumed: 280000000 },
  { objectiveRef: "PTA-2026-UU-001", reference: "ACT-UU-001-Q1-01", name: "Formation enseignants plateforme", quarter: 1, status: "completed", progress: 100, planned_start_date: "2026-01-10", planned_end_date: "2026-02-15", actual_start_date: "2026-01-10", actual_end_date: "2026-02-12", responsible_name: "Formateur Principal", budget_allocated: 80000000, budget_consumed: 75000000 },
  { objectiveRef: "PTA-2026-UU-001", reference: "ACT-UU-001-Q1-02", name: "Déploiement 50 établissements", quarter: 1, status: "completed", progress: 100, planned_start_date: "2026-02-01", planned_end_date: "2026-03-31", actual_start_date: "2026-02-01", actual_end_date: "2026-03-28", responsible_name: "Chef Projet Déploiement", budget_allocated: 150000000, budget_consumed: 148000000 },
  { objectiveRef: "PTA-2026-UU-001", reference: "ACT-UU-001-Q2-01", name: "Déploiement 75 établissements", quarter: 2, status: "delayed", progress: 45, planned_start_date: "2026-04-01", planned_end_date: "2026-06-30", actual_start_date: "2026-04-15", responsible_name: "Chef Projet Déploiement", budget_allocated: 200000000, budget_consumed: 85000000 },
  { objectiveRef: "PTA-2026-CNU-001", reference: "ACT-CNU-001-Q1-01", name: "Sessions formation Abidjan", quarter: 1, status: "completed", progress: 100, planned_start_date: "2026-01-15", planned_end_date: "2026-03-15", actual_start_date: "2026-01-15", actual_end_date: "2026-03-10", responsible_name: "Coordinateur Formation", budget_allocated: 60000000, budget_consumed: 58000000 },
  { objectiveRef: "PTA-2026-CNU-001", reference: "ACT-CNU-001-Q2-01", name: "Sessions formation régions", quarter: 2, status: "in_progress", progress: 55, planned_start_date: "2026-04-01", planned_end_date: "2026-06-30", actual_start_date: "2026-04-05", responsible_name: "Coordinateur Formation", budget_allocated: 80000000, budget_consumed: 42000000 },
  { objectiveRef: "PTA-2026-GI-001", reference: "ACT-GI-001-Q1-01", name: "Audit processus existants", quarter: 1, status: "completed", progress: 100, planned_start_date: "2026-01-10", planned_end_date: "2026-02-28", actual_start_date: "2026-01-10", actual_end_date: "2026-02-25", responsible_name: "Consultant Processus", budget_allocated: 50000000, budget_consumed: 48000000 },
  { objectiveRef: "PTA-2026-GI-001", reference: "ACT-GI-001-Q2-01", name: "Digitalisation 5 processus", quarter: 2, status: "in_progress", progress: 60, planned_start_date: "2026-04-01", planned_end_date: "2026-06-30", actual_start_date: "2026-04-01", responsible_name: "Chef Projet Digital", budget_allocated: 100000000, budget_consumed: 58000000 },
  { objectiveRef: "PTA-2026-GI-003", reference: "ACT-GI-003-Q1-01", name: "Audit sécurité initial", quarter: 1, status: "completed", progress: 100, planned_start_date: "2026-01-15", planned_end_date: "2026-02-28", actual_start_date: "2026-01-15", actual_end_date: "2026-02-28", responsible_name: "RSSI", budget_allocated: 40000000, budget_consumed: 40000000 },
  { objectiveRef: "PTA-2026-GI-003", reference: "ACT-GI-003-Q2-01", name: "Mise en conformité ISO 27001", quarter: 2, status: "in_progress", progress: 35, planned_start_date: "2026-04-01", planned_end_date: "2026-06-30", actual_start_date: "2026-04-10", responsible_name: "RSSI", budget_allocated: 80000000, budget_consumed: 28000000 },
];

const risksData = [
  { reference: 'R-AU-001', name: 'Retard déploiement RNHD', category: 'operationnel', axis: 'AU', direction: 'DDIR', impact: 5, probability: 4, controls: 'Suivi hebdomadaire, comité de pilotage', mitigation: 'Renforcement équipes terrain' },
  { reference: 'R-AU-002', name: 'Défaillance fournisseur équipements', category: 'externe', axis: 'AU', direction: 'DDIR', impact: 4, probability: 3, controls: 'Contrats avec pénalités, sourcing alternatif', mitigation: 'Diversification fournisseurs' },
  { reference: 'R-AU-003', name: 'Dépassement budget infrastructure', category: 'financier', axis: 'AU', direction: 'DFC', impact: 4, probability: 4, controls: 'Suivi budgétaire mensuel', mitigation: 'Révision des priorités' },
  { reference: 'R-AU-004', name: 'Problèmes fonciers sites', category: 'externe', axis: 'AU', direction: 'DJMG', impact: 3, probability: 4, controls: 'Études préalables, négociations', mitigation: 'Anticipation acquisitions' },
  { reference: 'R-AU-005', name: 'Vandalisme équipements', category: 'externe', axis: 'AU', direction: 'DDIR', impact: 3, probability: 3, controls: 'Surveillance, assurance', mitigation: 'Sensibilisation communautés' },
  { reference: 'R-AU-006', name: 'Obsolescence technologique', category: 'technologique', axis: 'AU', direction: 'DDIR', impact: 4, probability: 3, controls: 'Veille technologique', mitigation: 'Plan de modernisation' },
  { reference: 'R-AU-007', name: 'Pénurie compétences techniques', category: 'humain', axis: 'AU', direction: 'DRHC', impact: 4, probability: 3, controls: 'Plan de formation', mitigation: 'Recrutement spécialisé' },
  { reference: 'R-AU-008', name: 'Non-conformité normes ARTCI', category: 'conformite', axis: 'AU', direction: 'DJMG', impact: 5, probability: 2, controls: 'Audits réguliers', mitigation: 'Mise en conformité préventive' },
  { reference: 'R-AU-009', name: 'Catastrophe naturelle sites', category: 'externe', axis: 'AU', direction: 'DDIR', impact: 5, probability: 2, controls: 'Plan de continuité', mitigation: 'Redondance infrastructure' },
  { reference: 'R-AU-010', name: 'Conflit opérateurs existants', category: 'externe', axis: 'AU', direction: 'DDG', impact: 3, probability: 3, controls: 'Dialogue régulier', mitigation: 'Partenariats stratégiques' },
  { reference: 'R-AU-011', name: 'Retard livraison fibre optique', category: 'operationnel', axis: 'AU', direction: 'DDIR', impact: 4, probability: 4, controls: 'Suivi fournisseurs', mitigation: 'Stock de sécurité' },
  { reference: 'R-AU-012', name: 'Qualité service insuffisante', category: 'operationnel', axis: 'AU', direction: 'DDIR', impact: 4, probability: 3, controls: 'Monitoring QoS', mitigation: 'SLA renforcés' },
  { reference: 'R-AU-013', name: 'Sous-utilisation infrastructure', category: 'strategique', axis: 'AU', direction: 'DRHC', impact: 3, probability: 3, controls: 'Études de marché', mitigation: 'Campagnes promotion' },
  { reference: 'R-AU-014', name: 'Cyberattaque infrastructure', category: 'technologique', axis: 'AU', direction: 'DTDI', impact: 5, probability: 3, controls: 'SOC, pare-feu', mitigation: 'Plan cybersécurité' },
  { reference: 'R-AU-015', name: 'Défaillance énergie sites', category: 'operationnel', axis: 'AU', direction: 'DDIR', impact: 4, probability: 3, controls: 'Groupes électrogènes', mitigation: 'Solutions solaires' },
  { reference: 'R-AU-016', name: 'Retard autorisations administratives', category: 'externe', axis: 'AU', direction: 'DJMG', impact: 3, probability: 4, controls: 'Anticipation dossiers', mitigation: 'Relations institutionnelles' },
  { reference: 'R-AU-017', name: 'Coût maintenance élevé', category: 'financier', axis: 'AU', direction: 'DFC', impact: 3, probability: 3, controls: 'Contrats maintenance', mitigation: 'Optimisation coûts' },
  { reference: 'R-AU-018', name: 'Interopérabilité systèmes', category: 'technologique', axis: 'AU', direction: 'DSIS', impact: 3, probability: 3, controls: 'Standards ouverts', mitigation: 'Tests intégration' },
  { reference: 'R-AU-019', name: 'Résistance communautés locales', category: 'externe', axis: 'AU', direction: 'DRHC', impact: 3, probability: 2, controls: 'Concertation', mitigation: 'Sensibilisation' },
  { reference: 'R-AU-020', name: 'Perte données techniques', category: 'technologique', axis: 'AU', direction: 'DTDI', impact: 4, probability: 2, controls: 'Sauvegardes', mitigation: 'PRA/PCA' },
  { reference: 'R-AU-021', name: 'Dépendance prestataire unique', category: 'operationnel', axis: 'AU', direction: 'DJMG', impact: 4, probability: 3, controls: 'Multi-sourcing', mitigation: 'Internalisation compétences' },
  { reference: 'R-AU-022', name: 'Évolution réglementaire défavorable', category: 'conformite', axis: 'AU', direction: 'DJMG', impact: 3, probability: 2, controls: 'Veille juridique', mitigation: 'Lobbying' },
  { reference: 'R-AU-023', name: 'Saturation capacité réseau', category: 'operationnel', axis: 'AU', direction: 'DDIR', impact: 4, probability: 3, controls: 'Monitoring capacité', mitigation: 'Extension planifiée' },
  { reference: 'R-AU-024', name: 'Défaut coordination partenaires', category: 'operationnel', axis: 'AU', direction: 'DDG', impact: 3, probability: 3, controls: 'Comités conjoints', mitigation: 'Gouvernance partagée' },
  { reference: 'R-AU-025', name: 'Insuffisance ressources humaines', category: 'humain', axis: 'AU', direction: 'DRHC', impact: 3, probability: 3, controls: 'Plan recrutement', mitigation: 'Externalisation partielle' },
  { reference: 'R-UU-001', name: 'Faible adoption e-services', category: 'strategique', axis: 'UU', direction: 'DRHC', impact: 4, probability: 3, controls: 'Études utilisateurs', mitigation: 'Campagnes sensibilisation' },
  { reference: 'R-UU-002', name: 'Indisponibilité plateforme e-Santé', category: 'operationnel', axis: 'UU', direction: 'DSIS', impact: 5, probability: 2, controls: 'Haute disponibilité', mitigation: 'Redondance serveurs' },
  { reference: 'R-UU-003', name: 'Fuite données personnelles', category: 'conformite', axis: 'UU', direction: 'DTDI', impact: 5, probability: 2, controls: 'Chiffrement, RGPD', mitigation: 'Audit sécurité' },
  { reference: 'R-UU-004', name: 'Résistance au changement utilisateurs', category: 'humain', axis: 'UU', direction: 'DRHC', impact: 3, probability: 4, controls: 'Accompagnement', mitigation: 'Formation continue' },
  { reference: 'R-UU-005', name: 'Incompatibilité systèmes ministères', category: 'technologique', axis: 'UU', direction: 'DSIS', impact: 4, probability: 3, controls: 'API standards', mitigation: 'Middleware intégration' },
  { reference: 'R-UU-006', name: 'Budget insuffisant e-Éducation', category: 'financier', axis: 'UU', direction: 'DFC', impact: 4, probability: 3, controls: 'Priorisation projets', mitigation: 'Recherche financements' },
  { reference: 'R-UU-007', name: 'Contenu pédagogique inadapté', category: 'operationnel', axis: 'UU', direction: 'PMO', impact: 3, probability: 3, controls: 'Validation experts', mitigation: 'Révision contenus' },
  { reference: 'R-UU-008', name: 'Fracture numérique persistante', category: 'strategique', axis: 'UU', direction: 'DDG', impact: 4, probability: 4, controls: 'Indicateurs inclusion', mitigation: 'Programmes ciblés' },
  { reference: 'R-UU-009', name: 'Défaillance partenaire technique', category: 'externe', axis: 'UU', direction: 'DSIS', impact: 4, probability: 2, controls: 'Contrats SLA', mitigation: 'Plan B technique' },
  { reference: 'R-UU-010', name: 'Non-respect délais projets', category: 'operationnel', axis: 'UU', direction: 'PMO', impact: 3, probability: 4, controls: 'Suivi PMO', mitigation: 'Ressources additionnelles' },
  { reference: 'R-UU-011', name: 'Qualité données santé', category: 'operationnel', axis: 'UU', direction: 'DSIS', impact: 4, probability: 3, controls: 'Contrôle qualité', mitigation: 'Nettoyage données' },
  { reference: 'R-UU-012', name: 'Accessibilité handicapés', category: 'conformite', axis: 'UU', direction: 'DSIS', impact: 3, probability: 3, controls: 'Normes WCAG', mitigation: 'Audit accessibilité' },
  { reference: 'R-UU-013', name: 'Surcharge serveurs pic usage', category: 'technologique', axis: 'UU', direction: 'DSIS', impact: 4, probability: 3, controls: 'Auto-scaling', mitigation: 'Capacité élastique' },
  { reference: 'R-UU-014', name: 'Manque support utilisateurs', category: 'operationnel', axis: 'UU', direction: 'DSIS', impact: 3, probability: 3, controls: 'Helpdesk', mitigation: 'Chatbot IA' },
  { reference: 'R-UU-015', name: 'Évolution besoins non anticipée', category: 'strategique', axis: 'UU', direction: 'PMO', impact: 3, probability: 3, controls: 'Veille besoins', mitigation: 'Agilité développement' },
  { reference: 'R-UU-016', name: 'Dépendance cloud étranger', category: 'strategique', axis: 'UU', direction: 'DTDI', impact: 4, probability: 2, controls: 'Stratégie multi-cloud', mitigation: 'Cloud souverain' },
  { reference: 'R-UU-017', name: 'Coût licences logiciels', category: 'financier', axis: 'UU', direction: 'DFC', impact: 3, probability: 3, controls: 'Négociation contrats', mitigation: 'Open source' },
  { reference: 'R-UU-018', name: 'Faible engagement ministères', category: 'externe', axis: 'UU', direction: 'DDG', impact: 4, probability: 3, controls: 'Conventions', mitigation: 'Comités interministériels' },
  { reference: 'R-UU-019', name: 'Obsolescence applications', category: 'technologique', axis: 'UU', direction: 'DSIS', impact: 3, probability: 3, controls: 'Roadmap technique', mitigation: 'Refactoring continu' },
  { reference: 'R-UU-020', name: 'Fraude identité numérique', category: 'conformite', axis: 'UU', direction: 'DTDI', impact: 5, probability: 2, controls: 'Authentification forte', mitigation: 'Biométrie' },
  { reference: 'R-UU-021', name: 'Interruption service critique', category: 'operationnel', axis: 'UU', direction: 'DSIS', impact: 5, probability: 2, controls: 'PCA/PRA', mitigation: 'Site de repli' },
  { reference: 'R-UU-022', name: 'Mauvaise expérience utilisateur', category: 'operationnel', axis: 'UU', direction: 'DSIS', impact: 3, probability: 3, controls: 'Tests UX', mitigation: 'Design thinking' },
  { reference: 'R-CNU-001', name: 'Faible participation formations', category: 'operationnel', axis: 'CNU', direction: 'DRHC', impact: 4, probability: 3, controls: 'Communication ciblée', mitigation: 'Incitations' },
  { reference: 'R-CNU-002', name: 'Qualité formateurs insuffisante', category: 'humain', axis: 'CNU', direction: 'DRHC', impact: 4, probability: 3, controls: 'Certification formateurs', mitigation: 'Formation formateurs' },
  { reference: 'R-CNU-003', name: 'Inadéquation contenus marché', category: 'strategique', axis: 'CNU', direction: 'PMO', impact: 4, probability: 3, controls: 'Études marché emploi', mitigation: 'Partenariats entreprises' },
  { reference: 'R-CNU-004', name: 'Infrastructure formation défaillante', category: 'operationnel', axis: 'CNU', direction: 'DDIR', impact: 3, probability: 3, controls: 'Maintenance préventive', mitigation: 'Équipements backup' },
  { reference: 'R-CNU-005', name: 'Abandon en cours de formation', category: 'operationnel', axis: 'CNU', direction: 'DRHC', impact: 3, probability: 4, controls: 'Suivi individuel', mitigation: 'Accompagnement renforcé' },
  { reference: 'R-CNU-006', name: 'Financement formations insuffisant', category: 'financier', axis: 'CNU', direction: 'DFC', impact: 4, probability: 3, controls: 'Budget dédié', mitigation: 'Partenariats bailleurs' },
  { reference: 'R-CNU-007', name: 'Certification non reconnue', category: 'strategique', axis: 'CNU', direction: 'PMO', impact: 3, probability: 2, controls: 'Accréditations', mitigation: 'Partenariats certifiants' },
  { reference: 'R-CNU-008', name: 'Disparité géographique accès', category: 'strategique', axis: 'CNU', direction: 'DDG', impact: 4, probability: 4, controls: 'Centres régionaux', mitigation: 'Formation mobile' },
  { reference: 'R-CNU-009', name: 'Évolution rapide technologies', category: 'technologique', axis: 'CNU', direction: 'DTDI', impact: 3, probability: 4, controls: 'Veille techno', mitigation: 'Mise à jour continue' },
  { reference: 'R-CNU-010', name: 'Manque équipements pratiques', category: 'operationnel', axis: 'CNU', direction: 'DDIR', impact: 3, probability: 3, controls: 'Inventaire', mitigation: 'Acquisition planifiée' },
  { reference: 'R-CNU-011', name: 'Faible insertion professionnelle', category: 'strategique', axis: 'CNU', direction: 'PMO', impact: 4, probability: 3, controls: 'Suivi insertion', mitigation: 'Partenariats emploi' },
  { reference: 'R-CNU-012', name: 'Concurrence formations privées', category: 'externe', axis: 'CNU', direction: 'DRHC', impact: 2, probability: 3, controls: 'Différenciation', mitigation: 'Qualité supérieure' },
  { reference: 'R-CNU-013', name: 'Perte expertise interne', category: 'humain', axis: 'CNU', direction: 'DRHC', impact: 4, probability: 3, controls: 'Gestion connaissances', mitigation: 'Plan succession' },
  { reference: 'R-CNU-014', name: 'Plateforme e-learning défaillante', category: 'technologique', axis: 'CNU', direction: 'DSIS', impact: 4, probability: 2, controls: 'Monitoring', mitigation: 'Redondance' },
  { reference: 'R-CNU-015', name: 'Faible alphabétisation numérique', category: 'strategique', axis: 'CNU', direction: 'DRHC', impact: 4, probability: 4, controls: 'Programmes de base', mitigation: 'Partenariats ONG' },
  { reference: 'R-CNU-016', name: 'Résistance culturelle numérique', category: 'humain', axis: 'CNU', direction: 'DRHC', impact: 3, probability: 3, controls: 'Sensibilisation', mitigation: 'Ambassadeurs locaux' },
  { reference: 'R-CNU-017', name: 'Manque coordination acteurs', category: 'operationnel', axis: 'CNU', direction: 'DDG', impact: 3, probability: 3, controls: 'Comité pilotage', mitigation: 'Plateforme commune' },
  { reference: 'R-CNU-018', name: 'Inadaptation public cible', category: 'operationnel', axis: 'CNU', direction: 'PMO', impact: 3, probability: 3, controls: 'Analyse besoins', mitigation: 'Personnalisation' },
  { reference: 'R-CNU-019', name: 'Déficit communication externe', category: 'operationnel', axis: 'CNU', direction: 'DRHC', impact: 3, probability: 3, controls: 'Plan com', mitigation: 'Campagnes médias' },
  { reference: 'R-CNU-020', name: 'Absence indicateurs impact', category: 'operationnel', axis: 'CNU', direction: 'PMO', impact: 3, probability: 3, controls: 'Tableau de bord', mitigation: 'Études impact' },
  { reference: 'R-CNU-021', name: 'Dépendance partenaires formation', category: 'externe', axis: 'CNU', direction: 'PMO', impact: 3, probability: 3, controls: 'Multi-partenariats', mitigation: 'Capacités internes' },
  { reference: 'R-CNU-022', name: 'Sécurité données apprenants', category: 'conformite', axis: 'CNU', direction: 'DTDI', impact: 4, probability: 2, controls: 'RGPD', mitigation: 'Audit sécurité' },
  { reference: 'R-GI-001', name: 'Retard transformation digitale', category: 'strategique', axis: 'GI', direction: 'DTDI', impact: 4, probability: 3, controls: 'Roadmap digitale', mitigation: 'Accélération projets' },
  { reference: 'R-GI-002', name: 'Non-conformité OHADA', category: 'conformite', axis: 'GI', direction: 'DFC', impact: 5, probability: 2, controls: 'Audits réguliers', mitigation: 'Mise en conformité' },
  { reference: 'R-GI-003', name: 'Défaillance contrôle interne', category: 'conformite', axis: 'GI', direction: 'DDG', impact: 4, probability: 3, controls: 'Procédures documentées', mitigation: 'Renforcement audit' },
  { reference: 'R-GI-004', name: 'Turnover personnel clé', category: 'humain', axis: 'GI', direction: 'DRHC', impact: 4, probability: 3, controls: 'Politique RH', mitigation: 'Fidélisation' },
  { reference: 'R-GI-005', name: 'Système information obsolète', category: 'technologique', axis: 'GI', direction: 'DSIS', impact: 4, probability: 3, controls: 'Plan modernisation', mitigation: 'Migration progressive' },
  { reference: 'R-GI-006', name: 'Communication interne déficiente', category: 'operationnel', axis: 'GI', direction: 'DRHC', impact: 3, probability: 3, controls: 'Outils collaboratifs', mitigation: 'Intranet renforcé' },
  { reference: 'R-GI-007', name: 'Processus décisionnel lent', category: 'operationnel', axis: 'GI', direction: 'DDG', impact: 3, probability: 3, controls: 'Délégations', mitigation: 'Simplification' },
  { reference: 'R-GI-008', name: 'Budget insuffisant fonctionnement', category: 'financier', axis: 'GI', direction: 'DFC', impact: 4, probability: 3, controls: 'Optimisation coûts', mitigation: 'Recherche ressources' },
  { reference: 'R-GI-009', name: 'Perte documentation critique', category: 'operationnel', axis: 'GI', direction: 'DTDI', impact: 4, probability: 2, controls: 'GED', mitigation: 'Sauvegardes' },
  { reference: 'R-GI-010', name: 'Conflits internes', category: 'humain', axis: 'GI', direction: 'DRHC', impact: 3, probability: 3, controls: 'Médiation', mitigation: 'Team building' },
  { reference: 'R-GI-011', name: 'Non-respect procédures marchés', category: 'conformite', axis: 'GI', direction: 'DJMG', impact: 5, probability: 2, controls: 'Formation achats', mitigation: 'Contrôle renforcé' },
  { reference: 'R-GI-012', name: 'Fraude interne', category: 'conformite', axis: 'GI', direction: 'DDG', impact: 5, probability: 2, controls: 'Séparation tâches', mitigation: 'Whistleblowing' },
  { reference: 'R-GI-013', name: 'Indisponibilité dirigeants', category: 'operationnel', axis: 'GI', direction: 'DDG', impact: 3, probability: 2, controls: 'Délégations', mitigation: 'Plan succession' },
  { reference: 'R-GI-014', name: 'Retard reporting tutelle', category: 'conformite', axis: 'GI', direction: 'DFC', impact: 4, probability: 3, controls: 'Calendrier', mitigation: 'Automatisation' },
  { reference: 'R-GI-015', name: 'Inefficacité réunions', category: 'operationnel', axis: 'GI', direction: 'DDG', impact: 2, probability: 4, controls: 'Ordre du jour', mitigation: 'Formation animation' },
  { reference: 'R-GI-016', name: 'Surcharge travail équipes', category: 'humain', axis: 'GI', direction: 'DRHC', impact: 3, probability: 4, controls: 'Suivi charge', mitigation: 'Recrutements' },
  { reference: 'R-GI-017', name: 'Manque compétences management', category: 'humain', axis: 'GI', direction: 'DRHC', impact: 3, probability: 3, controls: 'Formation managers', mitigation: 'Coaching' },
  { reference: 'R-GI-018', name: 'Dépendance prestataires externes', category: 'operationnel', axis: 'GI', direction: 'DSIS', impact: 3, probability: 3, controls: 'Internalisation', mitigation: 'Transfert compétences' },
  { reference: 'R-GI-019', name: 'Image institutionnelle dégradée', category: 'strategique', axis: 'GI', direction: 'DRHC', impact: 4, probability: 2, controls: 'Veille médias', mitigation: 'Communication proactive' },
  { reference: 'R-GI-020', name: 'Non-atteinte objectifs PMO', category: 'operationnel', axis: 'GI', direction: 'PMO', impact: 4, probability: 3, controls: 'Suivi KPIs', mitigation: 'Plans correctifs' },
  { reference: 'R-GI-021', name: 'Défaillance sécurité physique', category: 'operationnel', axis: 'GI', direction: 'DJMG', impact: 3, probability: 2, controls: 'Contrôle accès', mitigation: 'Renforcement sécurité' },
  { reference: 'R-GI-022', name: 'Crise sanitaire/pandémie', category: 'externe', axis: 'GI', direction: 'DDG', impact: 4, probability: 2, controls: 'Plan continuité', mitigation: 'Télétravail' },
];

const dmrIndicators = [
  { name: 'DMR Global ANSUT', code: 'DMR-GLOBAL', category: 'dmr_global', target: 75, current: 68, trend: 'up' },
  { name: 'DMR Axe Accès Universel', code: 'DMR-AU', category: 'dmr_axis', axis: 'AU', target: 70, current: 62, trend: 'up' },
  { name: 'DMR Axe Usage Universel', code: 'DMR-UU', category: 'dmr_axis', axis: 'UU', target: 75, current: 71, trend: 'stable' },
  { name: 'DMR Axe Compétence Numérique', code: 'DMR-CNU', category: 'dmr_axis', axis: 'CNU', target: 70, current: 65, trend: 'up' },
  { name: 'DMR Axe Gouvernance Interne', code: 'DMR-GI', category: 'dmr_axis', axis: 'GI', target: 80, current: 74, trend: 'up' },
  { name: 'DMR Direction Générale', code: 'DMR-DG', category: 'dmr_direction', direction: 'DDG', target: 85, current: 78, trend: 'stable' },
  { name: 'DMR DDIR', code: 'DMR-DDIR', category: 'dmr_direction', direction: 'DDIR', target: 75, current: 65, trend: 'up' },
  { name: 'DMR DFC', code: 'DMR-DFC', category: 'dmr_direction', direction: 'DFC', target: 80, current: 76, trend: 'stable' },
  { name: 'DMR DRHC', code: 'DMR-DRHC', category: 'dmr_direction', direction: 'DRHC', target: 75, current: 70, trend: 'up' },
  { name: 'Taux de risques critiques', code: 'KRI-CRIT', category: 'kri', target: 5, current: 8, trend: 'down' },
  { name: 'Taux de risques maîtrisés', code: 'KRI-MAIT', category: 'kri', target: 70, current: 62, trend: 'up' },
  { name: 'Taux actions en retard', code: 'KRI-RETARD', category: 'kri', target: 10, current: 15, trend: 'down' },
];

const riskActionsData = [
  { riskRef: 'R-AU-001', ref: 'A-AU-001-01', title: 'Renforcement équipe déploiement', type: 'corrective', priority: 'critical', direction: 'DDIR', status: 'in_progress', progress: 45 },
  { riskRef: 'R-AU-001', ref: 'A-AU-001-02', title: 'Suivi hebdomadaire chantiers', type: 'detective', priority: 'high', direction: 'PMO', status: 'in_progress', progress: 80 },
  { riskRef: 'R-AU-003', ref: 'A-AU-003-01', title: 'Révision budget infrastructure', type: 'corrective', priority: 'high', direction: 'DFC', status: 'planned', progress: 0 },
  { riskRef: 'R-AU-014', ref: 'A-AU-014-01', title: 'Audit cybersécurité externe', type: 'detective', priority: 'critical', direction: 'DTDI', status: 'planned', progress: 0 },
  { riskRef: 'R-AU-014', ref: 'A-AU-014-02', title: 'Formation équipes sécurité', type: 'preventive', priority: 'high', direction: 'DRHC', status: 'in_progress', progress: 30 },
  { riskRef: 'R-UU-003', ref: 'A-UU-003-01', title: 'Mise en conformité RGPD', type: 'preventive', priority: 'critical', direction: 'DJMG', status: 'in_progress', progress: 60 },
  { riskRef: 'R-UU-008', ref: 'A-UU-008-01', title: 'Programme inclusion numérique', type: 'preventive', priority: 'high', direction: 'DRHC', status: 'in_progress', progress: 40 },
  { riskRef: 'R-GI-002', ref: 'A-GI-002-01', title: 'Audit conformité OHADA', type: 'detective', priority: 'critical', direction: 'DDG', status: 'completed', progress: 100 },
  { riskRef: 'R-GI-004', ref: 'A-GI-004-01', title: 'Plan de fidélisation talents', type: 'preventive', priority: 'high', direction: 'DRHC', status: 'in_progress', progress: 55 },
  { riskRef: 'R-GI-012', ref: 'A-GI-012-01', title: 'Mise en place whistleblowing', type: 'detective', priority: 'high', direction: 'DDG', status: 'planned', progress: 0 },
];

// ── EMPLOYEES DATA (127 ANSUT employees) ──
const employeesData = [
  { matricule: '00003', full_name: 'KOUADIO Kouakou Aimé', gender: 'M', position: 'Responsable Département Etude, Recherche & Développement', email: 'aime.kouadio@ansut.ci', department: 'Veille Stratégique et Innovation', direction: 'Direction Transformation Digitale & Innovation', service: null, program_mtnd: null },
  { matricule: '00004', full_name: 'KOUASSI Yao Sylvain', gender: 'M', position: 'Responsable Service Juridique', email: 'sylvain.kouassi@ansut.ci', department: 'Juridique & Fiscalité', direction: 'Direction Juridique et Moyens Généraux', service: 'Juridique', program_mtnd: null },
  { matricule: '00005', full_name: 'KOUAKOU Konan Yves', gender: 'M', position: 'Responsable Département Veille Stratégique et Innovation', email: 'yves.kouakou@ansut.ci', department: 'Veille Stratégique et Innovation', direction: 'Direction Transformation Digitale & Innovation', service: null, program_mtnd: null },
  { matricule: '00006', full_name: 'KOUADIO Aya Madeleine', gender: 'F', position: 'Responsable Service Mobilisation des Ressources & du Recouvrement', email: 'madeleine.kouadio@ansut.ci', department: 'Comptabilité et Trésorerie', direction: 'Direction Finance et Comptabilité', service: 'Mobilisation des Ressources & du Recouvrement', program_mtnd: null },
  { matricule: '00007', full_name: 'OUATTARA Siaka', gender: 'M', position: 'Responsable Département Suivi et Exécution de Projets', email: 'siaka.ouattara@ansut.ci', department: 'Suivi et Exécution de Projets', direction: 'Direction Solutions et Intégration des Services', service: null, program_mtnd: null },
  { matricule: '00008', full_name: 'BAMBA Lacina', gender: 'M', position: "Responsable Département Ingénierie et Développement", email: 'lacina.bamba@ansut.ci', department: 'Ingénierie et Développement', direction: 'Direction Solutions et Intégration des Services', service: null, program_mtnd: null },
  { matricule: '00009', full_name: 'KOUADIO Yao Fernand', gender: 'M', position: 'Responsable Département Comptabilité et Trésorerie', email: 'fernand.kouadio@ansut.ci', department: 'Comptabilité et Trésorerie', direction: 'Direction Finance et Comptabilité', service: null, program_mtnd: null },
  { matricule: '00010', full_name: 'KOUASSI Yao Stéphane', gender: 'M', position: 'Responsable Département Moyens Généraux Achats et Logistique', email: 'stephane.kouassi@ansut.ci', department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: null, program_mtnd: null },
  { matricule: '00011', full_name: 'KOUASSI Amenan Sylvie', gender: 'F', position: 'Responsable Département Ressources Humaines et Formation', email: 'sylvie.kouassi@ansut.ci', department: 'Ressources Humaines et Formation', direction: 'Direction Ressources Humaines et Communication', service: null, program_mtnd: null },
  { matricule: '00012', full_name: 'AHOULOU Epse KOUADIO Adjoua Christiane', gender: 'F', position: 'Responsable Service Développement Web et Mobile', email: 'christiane.ahoulou@ansut.ci', department: 'Ingénierie et Développement', direction: 'Direction Solutions et Intégration des Services', service: 'Développement Web et Mobile', program_mtnd: null },
  { matricule: '00013', full_name: 'KOUADIO Epse KOFFI Amenan Jeanne', gender: 'F', position: "Responsable Service Intégration et Déploiement", email: 'jeanne.kouadio@ansut.ci', department: 'Ingénierie et Développement', direction: 'Direction Solutions et Intégration des Services', service: 'Intégration et Déploiement', program_mtnd: null },
  { matricule: '00014', full_name: 'KONAN Kouakou Noël', gender: 'M', position: 'Responsable Département Data Management', email: 'noel.konan@ansut.ci', department: 'Data Management', direction: 'Direction Transformation Digitale & Innovation', service: null, program_mtnd: null },
  { matricule: '00015', full_name: "KONAN Epse KOUAME N'guessan Affoué Clémentine", gender: 'F', position: 'Responsable Département Communication, Relations Extérieures & Partenariats', email: 'clementine.konan@ansut.ci', department: 'Communication, Relations Extérieures & Partenariats', direction: 'Direction Ressources Humaines et Communication', service: null, program_mtnd: null },
  { matricule: '00016', full_name: 'SORO Lacina', gender: 'M', position: 'Responsable Service Etudes et Planification', email: 'lacina.soro@ansut.ci', department: 'Etude et planification', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Etudes et Planification', program_mtnd: null },
  { matricule: '00017', full_name: 'BAMBA Epse OUATTARA Sita', gender: 'F', position: 'Responsable Pôle Audit Interne', email: 'sita.bamba@ansut.ci', department: 'Audit interne', direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00018', full_name: 'KOUAME Konan Arsène', gender: 'M', position: 'Responsable Département Contrôle de Gestion & Ingénierie Financière', email: 'arsene.kouame@ansut.ci', department: 'Contrôle de gestion et ingénierie Financière', direction: 'Direction Finance et Comptabilité', service: null, program_mtnd: null },
  { matricule: '00019', full_name: 'KONE Epse KONE Djénéba', gender: 'F', position: 'Responsable Département Juridique & Fiscalité', email: 'djeneba.kone@ansut.ci', department: 'Juridique & Fiscalité', direction: 'Direction Juridique et Moyens Généraux', service: null, program_mtnd: null },
  { matricule: '00020', full_name: 'TOURE Aminata', gender: 'F', position: 'Assistante de Direction', email: 'aminata.toure@ansut.ci', department: null, direction: 'Direction Finance et Comptabilité', service: null, program_mtnd: null },
  { matricule: '00021', full_name: 'COULIBALY Epse KONE Fatoumata', gender: 'F', position: 'Responsable Service Communication Interne', email: 'fatoumata.coulibaly@ansut.ci', department: 'Communication, Relations Extérieures & Partenariats', direction: 'Direction Ressources Humaines et Communication', service: 'Communication Interne', program_mtnd: null },
  { matricule: '00022', full_name: "BROU Epse KOUAKOU Amenan Flore", gender: 'F', position: "Chargée d'Etudes", email: 'flore.brou@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Suivi et Evaluation', program_mtnd: null },
  { matricule: '00023', full_name: 'KOUAME Konan Sylvain', gender: 'M', position: "Responsable Service Ingénierie Financière", email: 'sylvain.kouame@ansut.ci', department: 'Contrôle de Gestion & Ingénierie Financière', direction: 'Direction Finance et Comptabilité', service: 'Ingénierie Financière', program_mtnd: null },
  { matricule: '00024', full_name: 'COULIBALY Epse BAMBA Awa', gender: 'F', position: 'Responsable Service Trésorerie', email: 'awa.coulibaly@ansut.ci', department: 'Comptabilité et Trésorerie', direction: 'Direction Finance et Comptabilité', service: 'Trésorerie', program_mtnd: null },
  { matricule: '00025', full_name: 'KOUASSI Epse KOUAME Akissi Georgette', gender: 'F', position: "Chargée d'Etudes", email: 'georgette.kouassi@ansut.ci', department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'Achats et passation de marchés', program_mtnd: null },
  { matricule: '00026', full_name: 'YOBOUE Epse KOUADIO Aya Béatrice', gender: 'F', position: "Chargée d'Etudes", email: 'beatrice.yoboue@ansut.ci', department: 'Ressources Humaines et Formation', direction: 'Direction Ressources Humaines et Communication', service: 'Formation et Compétences', program_mtnd: null },
  { matricule: '00027', full_name: 'KOFFI Yao Sylvain', gender: 'M', position: 'Responsable Service Bureau Etudes', email: 'sylvain.koffi@ansut.ci', department: 'Etude et planification', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Bureau Etudes', program_mtnd: null },
  { matricule: '00028', full_name: 'KOUADIO Epse KOUAKOU Adjoua Marceline', gender: 'F', position: 'Responsable Département Support Exploitation', email: 'marceline.kouadio@ansut.ci', department: 'Support Exploitation', direction: 'Direction Développement des Infrastructures et RNHD', service: null, program_mtnd: null },
  { matricule: '00029', full_name: 'SORO Epse KONE Gnilé Fatoumata', gender: 'F', position: "Chargée d'Etudes", email: 'gnile.soro@ansut.ci', department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'Achats et passation de marchés', program_mtnd: null },
  { matricule: '00030', full_name: 'BAMBA Epse COULIBALY Massogbè', gender: 'F', position: "Chargée d'Etudes", email: 'massogbe.bamba@ansut.ci', department: 'Comptabilité et Trésorerie', direction: 'Direction Finance et Comptabilité', service: 'Comptabilité', program_mtnd: null },
  { matricule: '00031', full_name: 'KOUADIO Yao Serge', gender: 'M', position: "Chargé d'Etudes", email: 'serge.kouadio@ansut.ci', department: 'Etude et planification', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Bureau Etudes', program_mtnd: null },
  { matricule: '00032', full_name: 'KOUAKOU Konan Yves', gender: 'M', position: "Chargé d'Etudes", email: 'yves.kouakou@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Exécution', program_mtnd: null },
  { matricule: '00033', full_name: 'KOUASSI Yao Sylvain', gender: 'M', position: "Chargé d'Etudes", email: 'sylvain1.kouassi@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Suivi et Evaluation', program_mtnd: null },
  { matricule: '00034', full_name: 'KOUAME Konan Arsène', gender: 'M', position: "Chargé d'Etudes", email: 'arsene.kouame@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Exécution', program_mtnd: null },
  { matricule: '00035', full_name: 'KOUADIO Yao Fernand', gender: 'M', position: "Chargé d'Etudes", email: 'fernand1.kouadio@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Exécution', program_mtnd: null },
  { matricule: '00036', full_name: 'COULIBALY Epse BAMBA Awa', gender: 'F', position: "Chargée d'Etudes", email: 'awa1.coulibaly@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Suivi et Evaluation', program_mtnd: null },
  { matricule: '00037', full_name: 'KOUASSI Epse KOUAME Akissi Georgette', gender: 'F', position: "Chargée d'Etudes", email: 'georgette1.kouassi@ansut.ci', department: 'Support Exploitation', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Support & Exploitation', program_mtnd: null },
  { matricule: '00038', full_name: 'YOBOUE Epse KOUADIO Aya Béatrice', gender: 'F', position: "Chargée d'Etudes", email: 'beatrice1.yoboue@ansut.ci', department: 'Support Exploitation', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Support & Exploitation', program_mtnd: null },
  { matricule: '00039', full_name: 'KOFFI Yao Sylvain', gender: 'M', position: "Chargé d'Etudes", email: 'sylvain1.koffi@ansut.ci', department: 'Support Exploitation', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Support & Exploitation', program_mtnd: null },
  { matricule: '00040', full_name: 'KOUADIO Epse KOUAKOU Adjoua Marceline', gender: 'F', position: "Chargée d'Etudes", email: 'marceline1.kouadio@ansut.ci', department: 'Support Exploitation', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Support & Exploitation', program_mtnd: null },
  { matricule: '00041', full_name: 'SORO Epse KONE Gnilé Fatoumata', gender: 'F', position: "Chargée d'Etudes", email: 'gnile1.soro@ansut.ci', department: 'Ingénierie et Développement', direction: 'Direction Solutions et Intégration des Services', service: 'Développement Web et Mobile', program_mtnd: null },
  { matricule: '00042', full_name: 'BAMBA Epse COULIBALY Massogbè', gender: 'F', position: "Chargée d'Etudes", email: 'massogbe1.bamba@ansut.ci', department: 'Ingénierie et Développement', direction: 'Direction Solutions et Intégration des Services', service: 'Intégration et Déploiement', program_mtnd: null },
  { matricule: '00043', full_name: 'KOUADIO Yao Serge', gender: 'M', position: "Chargé d'Etudes", email: 'serge1.kouadio@ansut.ci', department: 'Ingénierie et Développement', direction: 'Direction Solutions et Intégration des Services', service: 'Développement Web et Mobile', program_mtnd: null },
  { matricule: '00044', full_name: 'KOUAKOU Konan Yves', gender: 'M', position: "Chargé d'Etudes", email: 'yves1.kouakou@ansut.ci', department: 'Ingénierie et Développement', direction: 'Direction Solutions et Intégration des Services', service: 'Intégration et Déploiement', program_mtnd: null },
  { matricule: '00045', full_name: 'KOUASSI Yao Sylvain', gender: 'M', position: "Chargé d'Etudes", email: 'sylvain2.kouassi@ansut.ci', department: 'Suivi et Exécution de Projets', direction: 'Direction Solutions et Intégration des Services', service: 'Suivi & Exécution de Projets', program_mtnd: null },
  { matricule: '00046', full_name: 'KOUAME Konan Arsène', gender: 'M', position: "Chargé d'Etudes", email: 'arsene1.kouame@ansut.ci', department: 'Suivi et Exécution de Projets', direction: 'Direction Solutions et Intégration des Services', service: 'Suivi & Exécution de Projets', program_mtnd: null },
  { matricule: '00093', full_name: 'TOUAN Massouo Arnold', gender: 'M', position: "Chargé de l'innovation Technologique & Partenariats Externes", email: 'arnold.touan@ansut.ci', department: 'Veille Stratégique et Innovation', direction: 'Direction Transformation Digitale & Innovation', service: 'Innovation technologique et partenariats externes', program_mtnd: null },
  { matricule: '00094', full_name: 'COULIBALY Fathima', gender: 'F', position: 'Expert Sénior Logistique', email: 'fathima.coulibaly@ansut.ci', department: 'Logistique', direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00095', full_name: 'OUATTARA Zakhary', gender: 'M', position: 'Responsable Service Suivi et Evaluation', email: 'zakhary.ouattara@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Suivi et Evaluation', program_mtnd: 'MTND' },
  { matricule: '00097', full_name: 'DAGRI Bogui Serge', gender: 'M', position: 'Responsable Service Contrôle de Gestion', email: 'serge.dagri@ansut.ci', department: 'Contrôle de gestion et ingénierie Financière', direction: 'Direction Finance et Comptabilité', service: 'Contrôle de Gestion', program_mtnd: null },
  { matricule: '00099', full_name: 'YEO Fatogoma Seydou', gender: 'M', position: 'Responsable Service Budget et Planification', email: 'seydou1.yeo@ansut.ci', department: 'Contrôle de gestion et ingénierie financière', direction: 'Direction Finance et Comptabilité', service: 'Budget et planification', program_mtnd: null },
  { matricule: '00103', full_name: 'LAGO Lékame Hervé Stéphane', gender: 'M', position: 'Responsable Service Exécution', email: 'herve.lago@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Exécution', program_mtnd: null },
  { matricule: '00107', full_name: 'THEY Andé Michel', gender: 'M', position: 'PMO', email: 'ande.they@ansut.ci', department: 'PMO', direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00108', full_name: 'PARE Hervé Yves Auguste', gender: 'M', position: "Chargé d'Études", email: 'herve.pare@ansut.ci', department: 'Veille Stratégique et Innovation', direction: 'Direction Transformation Digitale & Innovation', service: 'Etude, Recherche & Développement', program_mtnd: null },
  { matricule: '00110', full_name: 'KONE Abdoul-Karim', gender: 'M', position: 'Directeur de Programmes avec rang de Chef de Département', email: 'abdoul-karim.kone@ansut.ci', department: null, direction: 'Direction Solutions et Intégration des Services', service: null, program_mtnd: 'MTND' },
  { matricule: '00111', full_name: 'COULIBALY Piè', gender: 'M', position: 'Responsable Service Suivi et Exécution des projets', email: 'pie.coulibaly@ansut.ci', department: 'Suivi et Exécution de Projets', direction: 'Direction Solutions et Intégration des Services', service: 'Suivi & Exécution de Projets', program_mtnd: null },
  { matricule: '00113', full_name: 'KONE Mohamad Elmaki', gender: 'M', position: 'Responsable Service Support Utilisateurs', email: 'mohamad.kone@ansut.ci', department: 'Support Utilisateurs & Exploitation', direction: 'Direction Solutions et Intégration des Services', service: 'Support Utilisateurs', program_mtnd: null },
  { matricule: '00114', full_name: 'KANGA Yao Marius Hermann', gender: 'M', position: 'Responsable Département Support Utilisateurs & Exploitation', email: 'marius.kanga@ansut.ci', department: 'Support Utilisateurs & Exploitation', direction: 'Direction Solutions et Intégration des Services', service: null, program_mtnd: null },
  { matricule: '00115', full_name: 'CAMARA Ismael', gender: 'M', position: "Chargé d'Etudes", email: 'ismael1.Camara@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Exécution', program_mtnd: null },
  { matricule: '00118', full_name: 'YANGARE Nodogo Célestin', gender: 'M', position: "Chargé d'Etudes", email: 'celestin.yangare@ansut.ci', department: 'Ressources Humaines et Formation', direction: 'Direction Ressources Humaines et Communication', service: 'Paie-Administration et Relations Sociales', program_mtnd: null },
  { matricule: '00120', full_name: 'KOUAME Jeanne Estelle', gender: 'F', position: 'Responsable Service Formation et Compétences', email: 'estelle.kouame@ansut.ci', department: 'Ressources Humaines et Formation', direction: 'Direction Ressources Humaines et Communication', service: 'Formation et Compétences', program_mtnd: null },
  { matricule: '00122', full_name: 'DIAKITE Epse SIDIBE Hadja Maïmouna', gender: 'F', position: "Chargée d'Etudes", email: 'hadja.diakite@ansut.ci', department: 'Communication, Relations Extérieures & Partenariats', direction: 'Direction Ressources Humaines et Communication', service: 'Communication Interne', program_mtnd: null },
  { matricule: '00123', full_name: 'KORANDJI Anselme Anicet', gender: 'M', position: 'Responsable Service Communication Institutionnelle, Relation Presse & Projets', email: 'anicet.korandji@ansut.ci', department: 'Communication, Relations Extérieures & Partenariats', direction: 'Direction Ressources Humaines et Communication', service: 'Communication Institutionnelle, Relation Presse & Projets', program_mtnd: null },
  { matricule: '00124', full_name: 'TUO Siélé', gender: 'M', position: 'Responsable Service Comptabilité', email: 'siele.Tuo@ansut.ci', department: 'Comptabilité et Trésorerie', direction: 'Direction Finance et Comptabilité', service: 'Comptabilité', program_mtnd: null },
  { matricule: '00126', full_name: 'CISSE Cheick Hamed', gender: 'M', position: "Chargé d'Etudes Support Exploitation RNHD", email: 'hamed.Cisse@ansut.ci', department: 'Support Exploitation', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Support & Exploitation', program_mtnd: null },
  { matricule: '00127', full_name: 'DOUMBIA Ibrahim', gender: 'M', position: 'Chef de projets', email: 'ibrahim.doumbia@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Exécution', program_mtnd: null },
  { matricule: '00128', full_name: 'DOVONOU Epse KINDA Christelle', gender: 'F', position: "Chargée d'Etudes", email: 'christelle.dovonou@ansut.ci', department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'Moyens Généraux et Logistique', program_mtnd: null },
  { matricule: '00130', full_name: 'CAMARA Allassane Abdel-Aziz', gender: 'M', position: 'Chargé Support Utilisateurs', email: 'aziz.camara@ansut.ci', department: 'Support Utilisateurs & Exploitation', direction: 'Direction Solutions et Intégration des Services', service: 'Support Utilisateurs', program_mtnd: null },
  { matricule: '00131', full_name: "N'DOUBA Mariam Christine Antoinette", gender: 'F', position: 'Assistante de Direction', email: 'christine.ndouba@ansut.ci', department: null, direction: 'Direction Juridique et Moyens Généraux', service: null, program_mtnd: null },
  { matricule: '00139', full_name: 'AYEKPA Pété Ignace', gender: 'M', position: "Chargé d'Etudes Architecture Data", email: 'ignace.Ayekpa@ansut.ci', department: 'Data Management', direction: 'Direction Transformation Digitale & Innovation', service: 'Service Architecture Data', program_mtnd: null },
  { matricule: '00140', full_name: 'DIOMANDE Epse KONE Fatoumata', gender: 'F', position: "Chargée d'Etudes", email: 'fatoumata.diomande@ansut.ci', department: 'Ressources Humaines et Formation', direction: 'Direction Ressources Humaines et Communication', service: 'Paie-Administration et Relations Sociales', program_mtnd: null },
  { matricule: '00141', full_name: 'MANINGA Hassane', gender: 'M', position: 'Chargé Support Utilisateurs', email: 'hassane.maninga@ansut.ci', department: 'Support Utilisateurs & Exploitation', direction: 'Direction Solutions et Intégration des Services', service: 'Support Utilisateurs', program_mtnd: null },
  { matricule: '00144', full_name: 'FOFANA Katien Salimata', gender: 'F', position: "Chargée d'Etudes", email: 'salimata.fofana@ansut.ci', department: 'Contrôle de gestion et ingénierie Financière', direction: 'Direction Finance et Comptabilité', service: 'Contrôle de Gestion', program_mtnd: null },
  { matricule: '00145', full_name: 'GBAGA Djata Coulibaly', gender: 'F', position: "Chargée d'Etudes", email: 'djata.coulibaly@ansut.ci', department: 'Comptabilité et Trésorerie', direction: 'Direction Finance et Comptabilité', service: 'Mobilisation des Ressources & du Recouvrement', program_mtnd: null },
  { matricule: '00146', full_name: 'KOUAKOU Kouassi Didier', gender: 'M', position: "Chargée d'Etudes Budget & Planification", email: 'didier.kouakou@ansut.ci', department: 'Contrôle de Gestion & Ingénierie Financière', direction: 'Direction Finance et Comptabilité', service: 'Budget et planification', program_mtnd: null },
  { matricule: '00147', full_name: 'KOFFI Ahou Carolle', gender: 'F', position: 'Assistante de Direction', email: 'carolle.koffi@ansut.ci', department: null, direction: 'Direction Développement des Infrastructures et RNHD', service: null, program_mtnd: null },
  { matricule: '00148', full_name: 'BINI Kouassi Koffi Bienvenue', gender: 'M', position: 'Directeur Juridique et Moyens Généraux', email: 'kouassi.bini@ansut.ci', department: null, direction: 'Direction Juridique et Moyens Généraux', service: null, program_mtnd: null },
  { matricule: '00150', full_name: 'AGBADOU Epse ATTA Ossépého Marie-Paule Djédjé', gender: 'F', position: 'Responsable Service Moyens Généraux et Logistique', email: 'mariepaule.agbadou@ansut.ci', department: 'Moyens Généraux Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'Moyens Généraux et Logistique', program_mtnd: null },
  { matricule: '00151', full_name: 'KARAMOKO Souleymane', gender: 'M', position: 'Chauffeur', email: 'souleymane.karamoko@ansut.ci', department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'Moyens Généraux et Logistique', program_mtnd: null },
  { matricule: '00159', full_name: 'KANGOUTE Nadjara', gender: 'F', position: "Chargée d'Accueil", email: 'nadjara.Kangoute@ansut.ci', department: 'Communication, Relations Extérieures & Partenariats', direction: 'Direction Ressources Humaines et Communication', service: 'Communication Interne', program_mtnd: null },
  { matricule: '00160', full_name: 'SALAMI Okounlola Yascine', gender: 'M', position: "Chargé d'Etudes", email: 'yascine.salami@ansut.ci', department: 'Suivi et Exécution de Projets', direction: 'Direction Solutions et Intégration des Services', service: 'Suivi & Exécution', program_mtnd: null },
  { matricule: '00162', full_name: "N'CHO Epse KOFFI Tébi Muriel Carole", gender: 'F', position: 'Assistante de Direction', email: 'muriel.ncho@ansut.ci', department: null, direction: 'Direction Ressources Humaines et Communication', service: null, program_mtnd: null },
  { matricule: '00163', full_name: 'SORO Isabelle Sébatougo', gender: 'F', position: 'Responsable Service Paie-Administration et Relations Sociales', email: 'isabelle.soro@ansut.ci', department: 'Ressources Humaines et Formation', direction: 'Direction Ressources Humaines et Communication', service: 'Paie-Administration et Relations Sociales', program_mtnd: null },
  { matricule: '00165', full_name: 'MENET Epse EZINLIN Anna Corine', gender: 'F', position: 'Assistante de Direction', email: 'anna.menet@ansut.ci', department: null, direction: 'Direction Transformation Digitale & Innovation', service: null, program_mtnd: null },
  { matricule: '00166', full_name: 'SOULAMA Oumar', gender: 'M', position: 'Responsable Service POSTEL', email: 'oumar.Soulama@ansut.ci', department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'POSTEL', program_mtnd: null },
  { matricule: '00167', full_name: 'FOFANA Epse KOUAKOU Namizata', gender: 'F', position: 'Qualiticienne Sénior', email: 'namizata.Fofana@ansut.ci', department: 'Contrôle Interne-Qualité', direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00170', full_name: 'AHI Marie-France Annick Koco Christiane', gender: 'F', position: 'Chargée GRC', email: 'marie.ahi@ansut.ci', department: null, direction: 'Direction Solutions et Intégration des Services', service: null, program_mtnd: 'MTND' },
  { matricule: '00171', full_name: 'KINIMO Epse YAON Habia Amelan Elvire Elora', gender: 'F', position: 'Responsable Service Etudes BI, IA, DATA Analyst', email: 'elvire.kinimo@ansut.ci', department: 'Data Management', direction: 'Direction Transformation Digitale & Innovation', service: 'Etudes BI, IA,Data analyste', program_mtnd: null },
  { matricule: '00172', full_name: 'KOULIBALY Chigata Ben Sékou', gender: 'M', position: 'Chargé du Courrier', email: 'ben.koulibaly@ansut.ci', department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'Moyens Généraux et Logistique', program_mtnd: null },
  { matricule: '00174', full_name: 'MOUANDOU Olga Geneviève', gender: 'F', position: 'Assistante de Direction', email: 'olga.mouandou@ansut.ci', department: null, direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00175', full_name: 'DAGO Hélène', gender: 'F', position: 'Chargée des Relations Sociales et de la Sécurité au Travail', email: 'helene.Dago@ansut.ci', department: 'Ressources Humaines et Formation', direction: 'Direction Ressources Humaines et Communication', service: 'Paie-Administration et Relations Sociales', program_mtnd: null },
  { matricule: '00177', full_name: "KOUASSI N'goran Béhibro Emmanuel", gender: 'M', position: 'Auditeur Interne', email: 'emmanuel.kouassi@ansut.ci', department: 'Audit interne', direction: 'Direction Générale', service: 'Auditeur interne', program_mtnd: null },
  { matricule: '00182', full_name: "GNAMBA N'guessan Pascal", gender: 'M', position: 'Responsable Pôle Contrôle Interne-Qualité', email: 'pascal.gnamba@ansut.ci', department: 'Contrôle Interne-Qualité', direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00183', full_name: "KOFFI N'dri Severin", gender: 'M', position: "Chargé d'Etudes Qualité", email: 'severin.Koffi@ansut.ci', department: 'Contrôle Interne-Qualité', direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00184', full_name: 'DIE Aya Carole Michelle', gender: 'F', position: 'Archiviste', email: 'michelle.die@ansut.ci', department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'Moyens Généraux et Logistique', program_mtnd: null },
  { matricule: '00185', full_name: 'KONATE Houriatou', gender: 'F', position: 'Assistante de Direction', email: 'houriatou.Konate@ansut.ci', department: null, direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00186', full_name: 'KOUASSI Konan Arsène', gender: 'M', position: 'Responsable Pôle PMO', email: 'arsene.kouassi@ansut.ci', department: 'PMO', direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00187', full_name: 'TRAORE Youssouf', gender: 'M', position: 'Chauffeur', email: null, department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'Moyens Généraux et Logistique', program_mtnd: null },
  { matricule: '00188', full_name: 'BEUGRE Thierry Gilles', gender: 'M', position: 'Directeur Général', email: 'thierry.beugre@ansut.ci', department: null, direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00189', full_name: 'TOURE Salime Khaladji', gender: 'M', position: 'Conseiller Technique du DG', email: 'salime.toure@ansut.ci', department: null, direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00190', full_name: 'KONE Arouna', gender: 'M', position: 'Chauffeur', email: 'arouna.kone@ansut.ci', department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'Moyens Généraux et Logistique', program_mtnd: null },
  { matricule: '00191', full_name: 'SOUMAHORO Abdoulaye', gender: 'M', position: 'Directeur Finance et Comptabilité', email: 'abdoulaye.soumahoro@ansut.ci', department: null, direction: 'Direction Finance et Comptabilité', service: null, program_mtnd: null },
  { matricule: '00192', full_name: "N'DRI Kouassi Edmond", gender: 'M', position: 'Attaché Sécurité', email: 'edmond.ndri@ansut.ci', department: null, direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00193', full_name: 'COULIBALY Sarrah Fatim', gender: 'F', position: 'Conseillère Technique du Directeur Général', email: 'sarrah.coulibaly@ansut.ci', department: null, direction: 'Direction Générale', service: null, program_mtnd: null },
  { matricule: '00194', full_name: 'SEHR Epse SACRE Ayé Thérèse Roxane Désirée', gender: 'F', position: "Chargée d'Etudes", email: 'roxane.sehr@ansut.ci', department: 'Comptabilité et Trésorerie', direction: 'Direction Finance et Comptabilité', service: 'Comptabilité', program_mtnd: null },
  { matricule: '00195', full_name: 'AKA Manouan Honore', gender: 'M', position: 'Directeur Développement des Infrastructures & RNHD', email: 'manouan.aka@ansut.ci', department: null, direction: 'Direction Développement des Infrastructures et RNHD', service: null, program_mtnd: null },
  { matricule: '00197', full_name: "YAO N'Guessan Marcelin", gender: 'M', position: 'Responsable Service Achats et Passation des Marchés', email: 'marcelin.yao@ansut.ci', department: 'Moyens Généraux, Achats et Logistique', direction: 'Direction Juridique et Moyens Généraux', service: 'Achats et passation de marchés', program_mtnd: null },
  { matricule: '00198', full_name: 'OUATTARA Amadou', gender: 'M', position: 'Responsable Département Suivi et Exécution', email: 'amadou.ouattara@ansut.ci', department: null, direction: 'Direction Développement des Infrastructures et RNHD', service: null, program_mtnd: null },
  { matricule: '00199', full_name: 'CISSE Epse BAMBA Affou', gender: 'F', position: "Chargée d'Etudes Trésorerie", email: 'affou.cisse@ansut.ci', department: 'Comptabilité et Trésorerie', direction: 'Direction Finance et Comptabilité', service: 'Trésorerie', program_mtnd: null },
  { matricule: '00200', full_name: 'KOFFI Amenan Judith Edwige', gender: 'F', position: "Chargée d'Etudes Sénior", email: 'edwige.koffi@ansut.ci', department: 'Communication, Relations Extérieures & Partenariats', direction: 'Direction Ressources Humaines et Communication', service: null, program_mtnd: null },
  { matricule: '00201', full_name: 'AVOA Sathurnin Olivier', gender: 'M', position: 'Expert TIC', email: null, department: null, direction: 'Direction Générale', service: null, program_mtnd: 'MTND' },
  { matricule: '00202', full_name: 'COULIBALY Cheick Habib', gender: 'M', position: "Chargé d'Etudes", email: null, department: null, direction: 'Direction Générale', service: null, program_mtnd: 'MTND' },
  { matricule: '00203', full_name: 'KEITA Malick', gender: 'M', position: "Chargé d'Etudes", email: null, department: null, direction: 'Direction Générale', service: null, program_mtnd: 'MTND' },
  { matricule: '00204', full_name: 'MEMEL Ghislain Thierry', gender: 'M', position: "Responsable Service Exploitation, Infrastructure et Sécurité", email: 'ghislain.memel@ansut.ci', department: 'Support Utilisateurs & Exploitation', direction: 'Direction Solutions et Intégration des Services', service: 'Exploitation, Infrastructure et Sécurité', program_mtnd: null },
  { matricule: '00205', full_name: 'COULIBALY Kounandi Blou Stéphane', gender: 'M', position: 'Expert TIC', email: null, department: null, direction: 'Direction Générale', service: null, program_mtnd: 'MTND' },
  { matricule: '00206', full_name: 'KOUAME Jean Kouassi Fréjus', gender: 'M', position: 'Responsable Département Etudes et Planification', email: 'frejus.kouame@ansut.ci', department: 'Etude et planification', direction: 'Direction Développement des Infrastructures et RNHD', service: null, program_mtnd: null },
  { matricule: '00207', full_name: 'YAO Serge Alain César', gender: 'M', position: 'Directeur Solutions et Intégration des Services', email: 'serge.yao@ansut.ci', department: null, direction: 'Direction Solutions et Intégration des Services', service: null, program_mtnd: null },
  { matricule: '00208', full_name: 'TOURE Abdoulaye Ange', gender: 'M', position: 'Responsable Service Support et Exploitation', email: 'ange.toure@ansut.ci', department: 'Support et Exploitation', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Support & Exploitation', program_mtnd: null },
  { matricule: '00210', full_name: "M'BRA Kouassi Joël", gender: 'M', position: 'Responsable Service Fiscalité', email: 'joel.mbra@ansut.ci', department: 'Juridique & Fiscalité', direction: 'Direction Juridique et Moyens Généraux', service: 'Fiscalité', program_mtnd: null },
  { matricule: '00211', full_name: 'SOUARE Mamadou', gender: 'M', position: 'Assistant Comptabilité', email: 'mamadou.souare@ansut.ci', department: 'Comptabilité et Trésorerie', direction: 'Direction Finance et Comptabilité', service: 'Comptabilité', program_mtnd: null },
  { matricule: '00212', full_name: 'DIAKITE Mamadou Youssouf', gender: 'M', position: 'Responsable Service Etude et Architecture Data', email: 'youssouf.diakite@ansut.ci', department: 'Data Management', direction: 'Direction Transformation Digitale & Innovation', service: 'Etude et Architecture Data', program_mtnd: null },
  { matricule: '00213', full_name: 'SREUSSI Prince-Junior Demeyia', gender: 'M', position: 'Chargé Exploitation Zone', email: 'demeyia.sreussi@ansut.ci', department: 'Support Utilisateurs & Exploitation', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Exploitation', program_mtnd: null },
  { matricule: '00214', full_name: 'OUATTARA Al-Hassane Guena', gender: 'M', position: 'Chargé Exécution des projets', email: 'guena.ouattara@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Exécution', program_mtnd: null },
  { matricule: '00220', full_name: 'VANGAH Epse CAMARA Somaley Diane', gender: 'F', position: 'Responsable Département Trésorerie et Comptabilité', email: 'diane.vangah@ansut.ci', department: 'Département Trésorerie et Comptabilité', direction: 'Direction Finance et Comptabilité', service: null, program_mtnd: null },
  { matricule: '00221', full_name: 'SOMET Bahire Denis Patrick', gender: 'M', position: 'Directeur Transformation Digitale & Innovation', email: 'p.somet@telecom.gouv.ci', department: null, direction: 'Direction Transformation Digitale & Innovation', service: null, program_mtnd: null },
  { matricule: '00222', full_name: 'TABA EPSE DJEDJE Yves Joelle', gender: 'F', position: "Chargée d'Etudes", email: 'Joelle.taba@ansut.ci', department: 'Etude et planification', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Bureau Etudes', program_mtnd: null },
  { matricule: '00223', full_name: 'MIDA Marius Zoumana', gender: 'M', position: 'Chargé du Juridique', email: 'Zoumana.Mida@ansut.ci', department: 'Juridique', direction: 'Direction Juridique et Moyens Généraux', service: null, program_mtnd: null },
  { matricule: '00224', full_name: "N'GUESSAN Epse BIAOU Kouamé Ahou Généviève", gender: 'F', position: 'Chargée de Suivi et Evaluation', email: 'genevieve.nguessan@ansut.ci', department: 'Suivi et Exécution', direction: 'Direction Développement des Infrastructures et RNHD', service: 'Suivi et Evaluation', program_mtnd: null },
  { matricule: '00225', full_name: 'CISSE EPSE TANGARA Karcey Fatou Narhen-Sira', gender: 'F', position: 'Directrice des Ressources Humaines et Communication', email: 'Fatou.Cisse@ansut.ci', department: null, direction: 'Direction Ressources Humaines et Communication', service: null, program_mtnd: null },
];

// ── MILESTONES DATA (45 projects × ~4-6 milestones each) ──
const MILESTONE_TYPES: Record<string, string> = {
  KICK_OFF: 'Lancement du projet',
  STUDY: 'Étude et conception',
  PROCUREMENT: 'Passation de marché',
  DEVELOPMENT: 'Développement/Déploiement',
  TESTING: 'Tests et validation',
  PILOT: 'Phase pilote',
  ROLLOUT: 'Déploiement général',
  TRAINING: 'Formation des utilisateurs',
  HANDOVER: 'Transfert et clôture',
};

const STATUS_MAP: Record<string, string> = { completed: 'fait', in_progress: 'en_cours', pending: 'a_faire' };

const projectMilestonesData: Record<number, { type: string; dueDate: string; status: string; description?: string }[]> = {
  1: [
    { type: 'KICK_OFF', dueDate: '2025-01-15', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-03-30', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-06-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-06-30', status: 'in_progress', description: 'Déploiement fibre optique en cours - 180 km réalisés' },
    { type: 'TESTING', dueDate: '2026-09-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-12-15', status: 'pending' },
  ],
  2: [
    { type: 'KICK_OFF', dueDate: '2025-02-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-05-30', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-09-30', status: 'in_progress', description: "Appel d'offres en cours d'évaluation" },
    { type: 'DEVELOPMENT', dueDate: '2027-03-30', status: 'pending' },
    { type: 'TESTING', dueDate: '2027-06-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2027-09-30', status: 'pending' },
  ],
  3: [
    { type: 'KICK_OFF', dueDate: '2025-03-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-06-30', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-10-30', status: 'completed' },
    { type: 'PILOT', dueDate: '2026-03-30', status: 'in_progress', description: 'Pilote Plateau en cours' },
    { type: 'ROLLOUT', dueDate: '2026-09-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-12-30', status: 'pending' },
  ],
  4: [
    { type: 'KICK_OFF', dueDate: '2025-06-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-09-30', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2026-02-28', status: 'in_progress', description: 'Sélection du prestataire' },
    { type: 'DEVELOPMENT', dueDate: '2026-08-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-12-30', status: 'pending' },
  ],
  5: [
    { type: 'KICK_OFF', dueDate: '2025-09-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2026-01-30', status: 'in_progress', description: 'Étude de faisabilité en cours' },
    { type: 'PROCUREMENT', dueDate: '2026-06-30', status: 'pending' },
    { type: 'DEVELOPMENT', dueDate: '2027-03-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2027-06-30', status: 'pending' },
  ],
  6: [
    { type: 'KICK_OFF', dueDate: '2025-01-01', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-06-30', status: 'completed' },
    { type: 'TESTING', dueDate: '2025-08-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2025-10-30', status: 'completed' },
  ],
  7: [
    { type: 'KICK_OFF', dueDate: '2025-06-01', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-03-30', status: 'in_progress', description: 'Allumage en cours - 60% réalisé' },
    { type: 'TESTING', dueDate: '2026-06-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-09-30', status: 'pending' },
  ],
  8: [
    { type: 'KICK_OFF', dueDate: '2025-02-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-06-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2025-08-30', status: 'completed' },
  ],
  9: [
    { type: 'KICK_OFF', dueDate: '2025-09-01', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-12-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-06-30', status: 'in_progress', description: '4 localités connectées sur 10' },
    { type: 'HANDOVER', dueDate: '2026-09-30', status: 'pending' },
  ],
  10: [
    { type: 'KICK_OFF', dueDate: '2025-01-15', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-12-30', status: 'in_progress', description: 'Raccordement continu - 85 sites connectés' },
    { type: 'HANDOVER', dueDate: '2027-06-30', status: 'pending' },
  ],
  11: [
    { type: 'KICK_OFF', dueDate: '2025-03-01', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-06-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-12-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2026-02-28', status: 'completed' },
  ],
  12: [
    { type: 'KICK_OFF', dueDate: '2025-04-01', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-07-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-10-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2025-12-15', status: 'completed' },
  ],
  13: [
    { type: 'KICK_OFF', dueDate: '2025-02-01', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-09-30', status: 'completed' },
    { type: 'TRAINING', dueDate: '2025-11-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2025-12-30', status: 'completed' },
  ],
  14: [
    { type: 'KICK_OFF', dueDate: '2025-05-01', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-08-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-03-30', status: 'in_progress', description: 'Travaux en cours - 70% achevé' },
    { type: 'HANDOVER', dueDate: '2026-06-30', status: 'pending' },
  ],
  15: [
    { type: 'KICK_OFF', dueDate: '2025-06-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-09-30', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2026-01-30', status: 'in_progress', description: 'Évaluation des offres' },
    { type: 'DEVELOPMENT', dueDate: '2026-06-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-09-30', status: 'pending' },
  ],
  16: [
    { type: 'KICK_OFF', dueDate: '2025-07-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-10-30', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2026-02-28', status: 'in_progress', description: 'Négociation avec fournisseur' },
    { type: 'DEVELOPMENT', dueDate: '2026-06-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-08-30', status: 'pending' },
  ],
  17: [
    { type: 'KICK_OFF', dueDate: '2025-08-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-11-30', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2026-03-30', status: 'in_progress', description: "Appel d'offres lancé" },
    { type: 'DEVELOPMENT', dueDate: '2026-09-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-12-30', status: 'pending' },
  ],
  18: [
    { type: 'KICK_OFF', dueDate: '2025-01-15', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-04-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-09-30', status: 'completed' },
    { type: 'TESTING', dueDate: '2025-11-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2025-12-30', status: 'completed' },
  ],
  19: [
    { type: 'KICK_OFF', dueDate: '2025-02-01', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-05-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-03-30', status: 'in_progress', description: '6 salles équipées sur 9' },
    { type: 'TRAINING', dueDate: '2026-06-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-09-30', status: 'pending' },
  ],
  20: [
    { type: 'KICK_OFF', dueDate: '2025-03-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-06-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-06-30', status: 'in_progress', description: 'Programme en cours - 120 bénéficiaires' },
    { type: 'HANDOVER', dueDate: '2026-12-30', status: 'pending' },
  ],
  21: [
    { type: 'KICK_OFF', dueDate: '2025-04-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-07-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-03-30', status: 'in_progress', description: 'Développement plateforme - 65% achevé' },
    { type: 'PILOT', dueDate: '2026-06-30', status: 'pending' },
    { type: 'ROLLOUT', dueDate: '2026-12-30', status: 'pending' },
  ],
  22: [
    { type: 'KICK_OFF', dueDate: '2025-06-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-09-30', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2026-01-30', status: 'in_progress', description: 'Sélection équipements médicaux' },
    { type: 'DEVELOPMENT', dueDate: '2026-06-30', status: 'pending' },
    { type: 'PILOT', dueDate: '2026-09-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-12-30', status: 'pending' },
  ],
  23: [
    { type: 'KICK_OFF', dueDate: '2025-02-15', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-05-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-12-30', status: 'completed' },
    { type: 'PILOT', dueDate: '2026-03-30', status: 'in_progress', description: 'Pilote avec 5 services publics' },
    { type: 'ROLLOUT', dueDate: '2026-09-30', status: 'pending' },
  ],
  24: [
    { type: 'KICK_OFF', dueDate: '2025-03-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-06-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-03-30', status: 'in_progress', description: '12 procédures dématérialisées sur 20' },
    { type: 'TRAINING', dueDate: '2026-06-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-09-30', status: 'pending' },
  ],
  25: [
    { type: 'KICK_OFF', dueDate: '2025-05-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-08-30', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-12-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-06-30', status: 'in_progress', description: 'Intégration des systèmes en cours' },
    { type: 'PILOT', dueDate: '2026-09-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-12-30', status: 'pending' },
  ],
  26: [
    { type: 'KICK_OFF', dueDate: '2025-01-15', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-06-30', status: 'completed' },
    { type: 'TRAINING', dueDate: '2025-12-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2026-02-28', status: 'completed' },
  ],
  27: [
    { type: 'KICK_OFF', dueDate: '2025-02-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-04-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-09-30', status: 'completed' },
    { type: 'ROLLOUT', dueDate: '2026-06-30', status: 'in_progress', description: '850 agents certifiés sur 1500 visés' },
    { type: 'HANDOVER', dueDate: '2026-12-30', status: 'pending' },
  ],
  28: [
    { type: 'KICK_OFF', dueDate: '2025-03-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-06-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-03-30', status: 'in_progress', description: 'Programme déployé dans 15 communes' },
    { type: 'ROLLOUT', dueDate: '2026-09-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-12-30', status: 'pending' },
  ],
  29: [
    { type: 'KICK_OFF', dueDate: '2025-04-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-07-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-12-30', status: 'completed' },
    { type: 'ROLLOUT', dueDate: '2026-06-30', status: 'in_progress', description: '25 startups incubées' },
    { type: 'HANDOVER', dueDate: '2026-12-30', status: 'pending' },
  ],
  30: [
    { type: 'KICK_OFF', dueDate: '2025-05-01', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-09-30', status: 'completed' },
    { type: 'ROLLOUT', dueDate: '2026-06-30', status: 'in_progress', description: '3 hackathons organisés sur 5 prévus' },
    { type: 'HANDOVER', dueDate: '2026-12-30', status: 'pending' },
  ],
  31: [
    { type: 'KICK_OFF', dueDate: '2025-06-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-08-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-12-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2026-03-30', status: 'in_progress', description: 'Cérémonie prévue en mars 2026' },
  ],
  32: [
    { type: 'KICK_OFF', dueDate: '2025-01-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-03-30', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-06-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-12-30', status: 'completed' },
    { type: 'TRAINING', dueDate: '2026-02-28', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2026-03-30', status: 'completed' },
  ],
  33: [
    { type: 'KICK_OFF', dueDate: '2025-02-01', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-08-30', status: 'completed' },
    { type: 'TRAINING', dueDate: '2025-11-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2025-12-30', status: 'completed' },
  ],
  34: [
    { type: 'KICK_OFF', dueDate: '2025-03-01', status: 'completed' },
    { type: 'PROCUREMENT', dueDate: '2025-06-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-11-30', status: 'completed' },
    { type: 'TRAINING', dueDate: '2026-01-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2026-02-28', status: 'completed' },
  ],
  35: [
    { type: 'KICK_OFF', dueDate: '2025-04-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-06-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-12-30', status: 'completed' },
    { type: 'PILOT', dueDate: '2026-02-28', status: 'in_progress', description: 'Pilote avec la Direction Générale' },
    { type: 'ROLLOUT', dueDate: '2026-06-30', status: 'pending' },
  ],
  36: [
    { type: 'KICK_OFF', dueDate: '2025-05-01', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-10-30', status: 'completed' },
    { type: 'TESTING', dueDate: '2025-12-30', status: 'completed' },
    { type: 'HANDOVER', dueDate: '2026-02-28', status: 'completed' },
  ],
  37: [
    { type: 'KICK_OFF', dueDate: '2025-06-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-08-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2025-12-30', status: 'completed' },
    { type: 'ROLLOUT', dueDate: '2026-03-30', status: 'in_progress', description: 'Déploiement aux directions' },
    { type: 'HANDOVER', dueDate: '2026-06-30', status: 'pending' },
  ],
  38: [
    { type: 'KICK_OFF', dueDate: '2025-07-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-10-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-03-30', status: 'in_progress', description: 'Rédaction des procédures' },
    { type: 'TESTING', dueDate: '2026-06-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2026-09-30', status: 'pending' },
  ],
  39: [
    { type: 'KICK_OFF', dueDate: '2025-08-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-11-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-03-30', status: 'in_progress', description: 'Audit en cours - 3 systèmes audités sur 5' },
    { type: 'HANDOVER', dueDate: '2026-06-30', status: 'pending' },
  ],
  40: [
    { type: 'KICK_OFF', dueDate: '2025-09-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2025-11-30', status: 'completed' },
    { type: 'DEVELOPMENT', dueDate: '2026-02-28', status: 'completed' },
    { type: 'TRAINING', dueDate: '2026-06-30', status: 'in_progress', description: '80 agents formés sur 150 visés' },
    { type: 'HANDOVER', dueDate: '2026-09-30', status: 'pending' },
  ],
  41: [
    { type: 'KICK_OFF', dueDate: '2025-10-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2026-01-30', status: 'in_progress', description: 'Étude de couverture en cours' },
    { type: 'PROCUREMENT', dueDate: '2026-06-30', status: 'pending' },
    { type: 'DEVELOPMENT', dueDate: '2027-03-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2027-06-30', status: 'pending' },
  ],
  42: [
    { type: 'KICK_OFF', dueDate: '2025-11-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2026-02-28', status: 'in_progress', description: 'Identification des sites' },
    { type: 'PROCUREMENT', dueDate: '2026-06-30', status: 'pending' },
    { type: 'DEVELOPMENT', dueDate: '2026-12-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2027-03-30', status: 'pending' },
  ],
  43: [
    { type: 'KICK_OFF', dueDate: '2025-12-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2026-03-30', status: 'in_progress', description: 'Analyse des besoins PME' },
    { type: 'DEVELOPMENT', dueDate: '2026-09-30', status: 'pending' },
    { type: 'PILOT', dueDate: '2026-12-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2027-03-30', status: 'pending' },
  ],
  44: [
    { type: 'KICK_OFF', dueDate: '2026-01-01', status: 'completed' },
    { type: 'STUDY', dueDate: '2026-03-30', status: 'in_progress', description: 'Conception du programme de formation' },
    { type: 'DEVELOPMENT', dueDate: '2026-09-30', status: 'pending' },
    { type: 'TRAINING', dueDate: '2026-12-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2027-03-30', status: 'pending' },
  ],
  45: [
    { type: 'KICK_OFF', dueDate: '2026-01-15', status: 'completed' },
    { type: 'STUDY', dueDate: '2026-04-30', status: 'pending' },
    { type: 'PROCUREMENT', dueDate: '2026-09-30', status: 'pending' },
    { type: 'DEVELOPMENT', dueDate: '2027-06-30', status: 'pending' },
    { type: 'HANDOVER', dueDate: '2027-09-30', status: 'pending' },
  ],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: corsHeaders,
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Verify user
    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: claimsErr } = await anonClient.auth.getClaims(token);
    if (claimsErr || !claims?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    const userId = claims.claims.sub as string;
    const { data: roleData } = await supabase.rpc("get_user_role", { _user_id: userId });
    if (roleData !== "admin" && roleData !== "pmo") {
      return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: corsHeaders });
    }

    const body = await req.json();
    const { action, projects, budgetLines, directionBudgets, totalBudget } = body;
    const results: Record<string, unknown> = {};

    // ── AXES ──
    if (action === "axes" || action === "all") {
      await supabase.from("strategic_axes").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      const { error } = await supabase.from("strategic_axes").insert(axesCASA);
      if (error) console.error("Axes error:", error);
      results.axes = { inserted: axesCASA.length };
    }

    // ── PROJECTS ──
    if (action === "projects" || action === "all") {
      if (!projects || !Array.isArray(projects)) {
        if (action === "projects") return new Response(JSON.stringify({ error: "Missing projects array" }), { status: 400, headers: corsHeaders });
      } else {
        await supabase.from("projects").delete().not("code", "is", null);
        const batchSize = 50;
        let insertedCount = 0;
        for (let i = 0; i < projects.length; i += batchSize) {
          const batch = projects.slice(i, i + batchSize).map((p: any) => {
            const code = String(p.code || "");
            const prefix = code.split(".")[0];
            return { code, name: String(p.name || "Sans nom"), status: "en_cours", progress: 0, axe_acces_universel: prefix === "AU", axe_usage_universel: prefix === "UU", axe_gouvernance_interne: prefix === "GI", axe_competence_numerique: prefix === "CNU" };
          });
          const { error } = await supabase.from("projects").insert(batch);
          if (error) console.error("Projects batch error:", error);
          else insertedCount += batch.length;
        }
        results.projects = { inserted: insertedCount };
      }
    }

    // ── BUDGET LINES ──
    if (action === "budget" || action === "all") {
      if (!budgetLines || !Array.isArray(budgetLines)) {
        if (action === "budget") return new Response(JSON.stringify({ error: "Missing budgetLines array" }), { status: 400, headers: corsHeaders });
      } else {
        await supabase.from("budget_lines").delete().eq("year", 2026);
        await supabase.from("direction_budgets").delete().eq("year", 2026);
        await supabase.from("budgets").delete().eq("year", 2026);

        const batchSize = 100;
        let blInserted = 0;
        for (let i = 0; i < budgetLines.length; i += batchSize) {
          const batch = budgetLines.slice(i, i + batchSize).map((bl: any) => ({
            year: 2026, programme: String(bl.programme || ""), direction: String(bl.direction || ""),
            reference_erp: bl.referenceErp ? String(bl.referenceErp) : null,
            description: String(bl.description || ""), category: String(bl.category || "INVESTISSEMENT"),
            budget_amount: Math.round(Number(bl.budgetAmount) || 0),
          }));
          const { error } = await supabase.from("budget_lines").insert(batch);
          if (error) console.error("Budget lines batch error:", error);
          else blInserted += batch.length;
        }
        results.budgetLines = { inserted: blInserted };

        if (directionBudgets && Array.isArray(directionBudgets)) {
          const dirRows = directionBudgets.map((db: any) => ({
            year: 2026, direction: String(db.direction || ""), total_budget: Math.round(Number(db.totalBudget) || 0),
            investments: Math.round(Number(db.investments) || 0), charges: Math.round(Number(db.charges) || 0),
            programme_count: Number(db.programmeCount) || 0, programmes: Array.isArray(db.programmes) ? db.programmes.join(", ") : null,
          }));
          const { error } = await supabase.from("direction_budgets").insert(dirRows);
          if (error) console.error("Direction budgets error:", error);
          results.directionBudgets = { inserted: dirRows.length };
        }

        const tb = Math.round(Number(totalBudget) || 0);
        await supabase.from("budgets").insert({
          year: 2026, total_budget: tb, total_resources: tb, total_expenses: tb,
          investments: Math.round(directionBudgets?.reduce((s: number, d: any) => s + (Number(d.investments) || 0), 0) || 0),
          operating_expenses: Math.round(directionBudgets?.reduce((s: number, d: any) => s + (Number(d.charges) || 0), 0) || 0),
          debt_service: 0, other_expenses: 0, status: "approved",
        });
        results.budget = { totalBudget: tb };

        await supabase.from("kpi_values").delete().eq("screen", "finance").eq("period_year", 2026);
        const finKpis = [
          { screen: "finance", category: "Exécution budgétaire", kpi_code: "FIN_01", kpi_label: "Taux d'exécution budget recettes", value_num: 0, unit: "%", target_num: 95, period_year: 2026, status: "orange" },
          { screen: "finance", category: "Exécution budgétaire", kpi_code: "FIN_02", kpi_label: "Taux d'exécution budget dépenses", value_num: 0, unit: "%", target_num: 95, period_year: 2026, status: "orange" },
          { screen: "finance", category: "Exécution budgétaire", kpi_code: "FIN_03", kpi_label: "Budget total 2026", value_num: Math.round(tb / 1000000), unit: "MFCFA", target_num: null, period_year: 2026, status: "green" },
          { screen: "finance", category: "Rentabilité", kpi_code: "FIN_04", kpi_label: "Nombre de directions", value_num: directionBudgets?.length || 0, unit: "", target_num: null, period_year: 2026, status: "neutral" },
          { screen: "finance", category: "Rentabilité", kpi_code: "FIN_05", kpi_label: "Budget moyen par direction", value_num: Math.round(tb / (directionBudgets?.length || 1) / 1000000), unit: "MFCFA", target_num: null, period_year: 2026, status: "neutral" },
        ];
        await supabase.from("kpi_values").insert(finKpis);
        results.kpis = { inserted: finKpis.length };
      }
    }

    // ── GOVERNANCE ──
    if (action === "governance" || action === "all") {
      // Ratios
      await supabase.from("governance_ratios").delete().eq("year", 2026);
      const { error: ratErr } = await supabase.from("governance_ratios").insert(ratiosOHADA);
      if (ratErr) console.error("Ratios error:", ratErr);
      results.ratios = { inserted: ratiosOHADA.length };

      // Calendar
      await supabase.from("governance_calendar").delete().eq("year", 2026);
      const { error: calErr } = await supabase.from("governance_calendar").insert(calendarEvents);
      if (calErr) console.error("Calendar error:", calErr);
      results.calendar = { inserted: calendarEvents.length };

      // P2P
      await supabase.from("p2p_timeline").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      const { error: p2pErr } = await supabase.from("p2p_timeline").insert(p2pProcesses);
      if (p2pErr) console.error("P2P error:", p2pErr);
      results.p2p = { inserted: p2pProcesses.length };

      // SLA Alerts
      await supabase.from("sla_alerts").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      const { error: slaErr } = await supabase.from("sla_alerts").insert(slaAlerts);
      if (slaErr) console.error("SLA error:", slaErr);
      results.slaAlerts = { inserted: slaAlerts.length };
    }

    // ── PTA ──
    if (action === "pta" || action === "all") {
      // Delete existing activities first (FK constraint)
      await supabase.from("pta_activities").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("pta_objectives").delete().eq("year", 2026);

      const { error: objErr } = await supabase.from("pta_objectives").insert(ptaObjectives);
      if (objErr) console.error("PTA objectives error:", objErr);
      results.ptaObjectives = { inserted: ptaObjectives.length };

      // Retrieve inserted objectives to get IDs
      const { data: insertedObjs } = await supabase.from("pta_objectives").select("id, reference").eq("year", 2026);
      const objMap: Record<string, string> = {};
      for (const o of (insertedObjs || [])) {
        objMap[o.reference] = o.id;
      }

      // Insert activities with objective_id lookup
      const activitiesToInsert = ptaActivitiesData
        .filter(a => objMap[a.objectiveRef])
        .map(a => ({
          objective_id: objMap[a.objectiveRef],
          reference: a.reference,
          name: a.name,
          quarter: a.quarter,
          status: a.status,
          progress: a.progress,
          planned_start_date: a.planned_start_date,
          planned_end_date: a.planned_end_date,
          actual_start_date: a.actual_start_date || null,
          actual_end_date: a.actual_end_date || null,
          responsible_name: a.responsible_name,
          budget_allocated: a.budget_allocated,
          budget_consumed: a.budget_consumed,
        }));

      if (activitiesToInsert.length > 0) {
        const { error: actErr } = await supabase.from("pta_activities").insert(activitiesToInsert);
        if (actErr) console.error("PTA activities error:", actErr);
      }
      results.ptaActivities = { inserted: activitiesToInsert.length };
    }

    // ── RISKS ──
    if (action === "risks" || action === "all") {
      // Delete existing (actions first due to FK)
      await supabase.from("risk_actions").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("risk_indicators").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("risks").delete().neq("id", "00000000-0000-0000-0000-000000000000");

      // Insert risks in batches
      const riskRows = risksData.map((r, i) => {
        const grossScore = r.impact * r.probability;
        const controlEffectiveness = 30 + (i * 7) % 41; // deterministic 30-70
        const residualScore = Math.max(1, Math.floor(grossScore * (1 - controlEffectiveness / 100)));
        return {
          reference: r.reference, name: r.name,
          description: `Risque lié à ${r.name.toLowerCase()} dans le cadre de l'axe ${r.axis}`,
          category: r.category, strategic_axis: r.axis, responsible_direction: r.direction,
          impact_level: r.impact, probability_level: r.probability,
          gross_risk_score: grossScore, control_effectiveness: controlEffectiveness,
          residual_risk_score: residualScore,
          status: grossScore >= 15 ? 'identified' : grossScore >= 9 ? 'assessed' : 'mitigated',
          existing_controls: r.controls, mitigation_plan: r.mitigation,
          owner_name: `Responsable ${r.direction.toUpperCase()}`,
        };
      });

      const batchSize = 50;
      let riskInserted = 0;
      for (let i = 0; i < riskRows.length; i += batchSize) {
        const batch = riskRows.slice(i, i + batchSize);
        const { error } = await supabase.from("risks").insert(batch);
        if (error) console.error("Risks batch error:", error);
        else riskInserted += batch.length;
      }
      results.risks = { inserted: riskInserted };

      // Insert risk indicators
      const indicatorRows = dmrIndicators.map(ind => {
        const status = ind.current >= ind.target ? 'good' : ind.current >= ind.target * 0.8 ? 'warning' : 'critical';
        return {
          name: ind.name, code: ind.code, category: ind.category,
          strategic_axis: ind.axis || null, direction: ind.direction || null,
          target_value: ind.target, current_value: ind.current,
          previous_value: ind.current - (ind.trend === 'up' ? 3 : ind.trend === 'down' ? -2 : 0),
          trend: ind.trend, status, year: 2026,
        };
      });
      const { error: indErr } = await supabase.from("risk_indicators").insert(indicatorRows);
      if (indErr) console.error("Risk indicators error:", indErr);
      results.riskIndicators = { inserted: indicatorRows.length };

      // Insert risk actions - need to look up risk IDs
      const { data: insertedRisks } = await supabase.from("risks").select("id, reference");
      const riskMap: Record<string, string> = {};
      for (const r of (insertedRisks || [])) {
        riskMap[r.reference] = r.id;
      }

      const actionRows = riskActionsData
        .filter(a => riskMap[a.riskRef])
        .map((a, i) => ({
          risk_id: riskMap[a.riskRef],
          reference: a.ref,
          title: a.title,
          action_type: a.type,
          priority: a.priority,
          responsible_direction: a.direction,
          status: a.status,
          progress: a.progress,
          expected_effectiveness: 50 + (i * 5) % 31,
        }));

      if (actionRows.length > 0) {
        const { error: actErr } = await supabase.from("risk_actions").insert(actionRows);
        if (actErr) console.error("Risk actions error:", actErr);
      }
      results.riskActions = { inserted: actionRows.length };
    }

    // ── EMPLOYEES ──
    if (action === "employees" || action === "all") {
      const employeesData = [
        // DG - Direction Générale (8)
        { matricule: 'ANS-001', full_name: 'KOUAME Kouadio Jean', gender: 'M', position: 'Directeur Général', email: 'jk.kouame@ansut.ci', department: 'Direction Générale', direction: 'DG', service: 'Cabinet DG', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-002', full_name: 'BAMBA Fatoumata', gender: 'F', position: 'Directrice Générale Adjointe', email: 'f.bamba@ansut.ci', department: 'Direction Générale', direction: 'DG', service: 'Cabinet DG', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-003', full_name: 'TRAORE Ibrahim', gender: 'M', position: 'Conseiller Technique', email: 'i.traore@ansut.ci', department: 'Direction Générale', direction: 'DG', service: 'Cabinet DG', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-004', full_name: 'KONE Aminata', gender: 'F', position: 'Assistante de Direction', email: 'a.kone@ansut.ci', department: 'Direction Générale', direction: 'DG', service: 'Secrétariat DG', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-005', full_name: 'YAO Serge', gender: 'M', position: 'Chargé de Mission', email: 's.yao@ansut.ci', department: 'Direction Générale', direction: 'DG', service: 'Cabinet DG', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-006', full_name: 'DIALLO Mariam', gender: 'F', position: 'Chargée de Communication DG', email: 'm.diallo@ansut.ci', department: 'Direction Générale', direction: 'DG', service: 'Cabinet DG', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-007', full_name: 'COULIBALY Moussa', gender: 'M', position: 'Chauffeur DG', email: 'm.coulibaly@ansut.ci', department: 'Direction Générale', direction: 'DG', service: 'Intendance', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-008', full_name: 'OUATTARA Salimata', gender: 'F', position: 'Secrétaire DGA', email: 's.ouattara@ansut.ci', department: 'Direction Générale', direction: 'DG', service: 'Secrétariat DGA', program_mtnd: 'Gouvernance Interne' },
        // DSI - Direction des Systèmes d'Information (25)
        { matricule: 'ANS-010', full_name: 'GNAGNE Aimé', gender: 'M', position: 'Directeur DSI', email: 'a.gnagne@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Direction', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-011', full_name: 'KONAN Adjoua Marie', gender: 'F', position: 'Chef Service Infrastructure', email: 'am.konan@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Infrastructure', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-012', full_name: 'TOURE Mamadou', gender: 'M', position: 'Ingénieur Réseau Senior', email: 'm.toure@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Infrastructure', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-013', full_name: 'ASSI Grâce', gender: 'F', position: 'Ingénieure Système', email: 'g.assi@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Infrastructure', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-014', full_name: 'DOUMBIA Lassina', gender: 'M', position: 'Administrateur Base de Données', email: 'l.doumbia@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Infrastructure', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-015', full_name: 'KOFFI Yao Patrick', gender: 'M', position: 'Chef Service Développement', email: 'yp.koffi@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Développement', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-016', full_name: 'N\'GUESSAN Aya', gender: 'F', position: 'Développeuse Full-Stack', email: 'a.nguessan@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Développement', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-017', full_name: 'SORO Yves', gender: 'M', position: 'Développeur Backend', email: 'y.soro@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Développement', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-018', full_name: 'AHOUA Christelle', gender: 'F', position: 'UX/UI Designer', email: 'c.ahoua@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Développement', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-019', full_name: 'BROU Konan', gender: 'M', position: 'Chef Projet e-Education', email: 'k.brou@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Projets', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-020', full_name: 'CISSE Kadiatou', gender: 'F', position: 'Chef Projet Smart City', email: 'k.cisse@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Projets', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-021', full_name: 'DEMBELE Ousmane', gender: 'M', position: 'Ingénieur Télécom', email: 'o.dembele@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Télécom', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-022', full_name: 'EBA Monique', gender: 'F', position: 'Analyste Cybersécurité', email: 'm.eba@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Sécurité', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-023', full_name: 'FOFANA Seydou', gender: 'M', position: 'Technicien Réseau', email: 's.fofana@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Infrastructure', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-024', full_name: 'GBAKA Sylvie', gender: 'F', position: 'Technicienne Support', email: 's.gbaka@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Support', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-025', full_name: 'HIEN Pascal', gender: 'M', position: 'Chef Projet RNHD', email: 'p.hien@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Projets', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-026', full_name: 'IRIE Sandrine', gender: 'F', position: 'Développeuse Mobile', email: 's.irie@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Développement', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-027', full_name: 'JABER Ahmad', gender: 'M', position: 'Architecte Cloud', email: 'a.jaber@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Infrastructure', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-028', full_name: 'KASSI Edwige', gender: 'F', position: 'Data Analyst', email: 'e.kassi@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Data', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-029', full_name: 'LAGO Parfait', gender: 'M', position: 'Technicien Fibre Optique', email: 'p.lago@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Infrastructure', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-030', full_name: 'MEITE Rokia', gender: 'F', position: 'Chef Projet e-Agriculture', email: 'r.meite@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Projets', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-031', full_name: 'NIAMKE Paul', gender: 'M', position: 'Ingénieur DevOps', email: 'p.niamke@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Infrastructure', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-032', full_name: 'OUEDRAOGO Aïcha', gender: 'F', position: 'Testeur QA', email: 'a.ouedraogo@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Développement', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-033', full_name: 'PRAO Didier', gender: 'M', position: 'Technicien Datacenter', email: 'd.prao@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Infrastructure', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-034', full_name: 'QUATTARA Nawa', gender: 'F', position: 'Assistante DSI', email: 'n.quattara@ansut.ci', department: 'DSI', direction: 'DSI', service: 'Direction', program_mtnd: 'Gouvernance Interne' },
        // DAF - Direction Administrative et Financière (20)
        { matricule: 'ANS-040', full_name: 'ACHI Bertin', gender: 'M', position: 'Directeur DAF', email: 'b.achi@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Direction', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-041', full_name: 'BONI Rachelle', gender: 'F', position: 'Chef Service Comptabilité', email: 'r.boni@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Comptabilité', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-042', full_name: 'CAMARA Ibrahima', gender: 'M', position: 'Comptable Principal', email: 'i.camara@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Comptabilité', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-043', full_name: 'DAGO Lucie', gender: 'F', position: 'Comptable', email: 'l.dago@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Comptabilité', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-044', full_name: 'ESSE Mathieu', gender: 'M', position: 'Chef Service Budget', email: 'm.esse@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Budget', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-045', full_name: 'FAYE Astou', gender: 'F', position: 'Contrôleur de Gestion', email: 'a.faye@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Budget', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-046', full_name: 'GOHOU Franck', gender: 'M', position: 'Chef Service Marchés', email: 'f.gohou@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Marchés Publics', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-047', full_name: 'HOUPHOUET Agathe', gender: 'F', position: 'Chargée de Marchés', email: 'a.houphouet@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Marchés Publics', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-048', full_name: 'ISSA Koné', gender: 'M', position: 'Responsable Trésorerie', email: 'k.issa@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Trésorerie', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-049', full_name: 'JOURDAIN Marie-Claire', gender: 'F', position: 'Assistante Comptable', email: 'mc.jourdain@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Comptabilité', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-050', full_name: 'KOITA Drissa', gender: 'M', position: 'Gestionnaire Patrimoine', email: 'd.koita@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Patrimoine', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-051', full_name: 'LOBA Evelyne', gender: 'F', position: 'Chargée Recouvrement', email: 'e.loba@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Trésorerie', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-052', full_name: 'MALAN Christophe', gender: 'M', position: 'Agent Logistique', email: 'c.malan@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Logistique', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-053', full_name: 'NDRI Estelle', gender: 'F', position: 'Secrétaire DAF', email: 'e.ndri@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Direction', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-054', full_name: 'OUALI Siaka', gender: 'M', position: 'Agent Courrier', email: 's.ouali@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Logistique', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-055', full_name: 'PEPE Sandrine', gender: 'F', position: 'Aide-Comptable', email: 's.pepe@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Comptabilité', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-056', full_name: 'RABE Moussa', gender: 'M', position: 'Magasinier', email: 'm.rabe@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Logistique', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-057', full_name: 'SERY Pulchérie', gender: 'F', position: 'Chargée Suivi Budgétaire', email: 'p.sery@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Budget', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-058', full_name: 'TUO Vassiriki', gender: 'M', position: 'Agent Achats', email: 'v.tuo@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Marchés Publics', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-059', full_name: 'VIEIRA Gabrielle', gender: 'F', position: 'Assistante Budget', email: 'g.vieira@ansut.ci', department: 'DAF', direction: 'DAF', service: 'Budget', program_mtnd: 'Gouvernance Interne' },
        // DRH - Direction des Ressources Humaines (15)
        { matricule: 'ANS-060', full_name: 'WAGUE Abdoulaye', gender: 'M', position: 'Directeur DRH', email: 'a.wague@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Direction', program_mtnd: 'Compétence Numérique' },
        { matricule: 'ANS-061', full_name: 'XERRI Nadège', gender: 'F', position: 'Chef Service Paie', email: 'n.xerri@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Paie', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-062', full_name: 'YAPO Constant', gender: 'M', position: 'Gestionnaire Carrières', email: 'c.yapo@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Gestion Carrières', program_mtnd: 'Compétence Numérique' },
        { matricule: 'ANS-063', full_name: 'ZERBO Mariam', gender: 'F', position: 'Responsable Formation', email: 'm.zerbo@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Formation', program_mtnd: 'Compétence Numérique' },
        { matricule: 'ANS-064', full_name: 'ABOUA Michel', gender: 'M', position: 'Chargé Recrutement', email: 'm.aboua@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Recrutement', program_mtnd: 'Compétence Numérique' },
        { matricule: 'ANS-065', full_name: 'BOKA Elise', gender: 'F', position: 'Assistante RH', email: 'e.boka@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Administration', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-066', full_name: 'CIRE Abdramane', gender: 'M', position: 'Gestionnaire Paie', email: 'a.cire@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Paie', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-067', full_name: 'DIABATE Fanta', gender: 'F', position: 'Chargée GPEC', email: 'f.diabate@ansut.ci', department: 'DRH', direction: 'DRH', service: 'GPEC', program_mtnd: 'Compétence Numérique' },
        { matricule: 'ANS-068', full_name: 'EHOUMAN Rodrigue', gender: 'M', position: 'Responsable HSE', email: 'r.ehouman@ansut.ci', department: 'DRH', direction: 'DRH', service: 'HSE', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-069', full_name: 'FLAN Micheline', gender: 'F', position: 'Assistante Formation', email: 'm.flan@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Formation', program_mtnd: 'Compétence Numérique' },
        { matricule: 'ANS-070', full_name: 'GNAHOUA Ernest', gender: 'M', position: 'Agent Administratif RH', email: 'e.gnahoua@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Administration', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-071', full_name: 'HOBA Béatrice', gender: 'F', position: 'Médecin du Travail', email: 'b.hoba@ansut.ci', department: 'DRH', direction: 'DRH', service: 'HSE', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-072', full_name: 'IRIE Valentin', gender: 'M', position: 'Gestionnaire Congés', email: 'v.irie@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Administration', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-073', full_name: 'JUNIOR Clemence', gender: 'F', position: 'Secrétaire DRH', email: 'c.junior@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Direction', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-074', full_name: 'KABORE Firmin', gender: 'M', position: 'Chargé Relations Sociales', email: 'f.kabore@ansut.ci', department: 'DRH', direction: 'DRH', service: 'Relations Sociales', program_mtnd: 'Gouvernance Interne' },
        // DCOM - Direction de la Communication (12)
        { matricule: 'ANS-080', full_name: 'LAMINE Hawa', gender: 'F', position: 'Directrice DCOM', email: 'h.lamine@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'Direction', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-081', full_name: 'MOBIO Patrick', gender: 'M', position: 'Chef Service Digital', email: 'p.mobio@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'Digital', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-082', full_name: 'NANGA Bintou', gender: 'F', position: 'Community Manager', email: 'b.nanga@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'Digital', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-083', full_name: 'OKA Serge', gender: 'M', position: 'Graphiste', email: 's.oka@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'Création', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-084', full_name: 'PALE Djénéba', gender: 'F', position: 'Rédactrice Web', email: 'd.pale@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'Digital', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-085', full_name: 'QUAO William', gender: 'M', position: 'Vidéaste', email: 'w.quao@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'Création', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-086', full_name: 'ROAMBA Fatim', gender: 'F', position: 'Relations Presse', email: 'f.roamba@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'RP', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-087', full_name: 'SAMASSI Lacina', gender: 'M', position: 'Chef Service RP', email: 'l.samassi@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'RP', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-088', full_name: 'TIA Josiane', gender: 'F', position: 'Photographe', email: 'j.tia@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'Création', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-089', full_name: 'URIEL Konan', gender: 'M', position: 'Webmaster', email: 'k.uriel@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'Digital', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-090', full_name: 'VANIE Clarisse', gender: 'F', position: 'Assistante DCOM', email: 'c.vanie@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'Direction', program_mtnd: 'Usage Universel' },
        { matricule: 'ANS-091', full_name: 'WARA Ismaël', gender: 'M', position: 'Chargé Événementiel', email: 'i.wara@ansut.ci', department: 'DCOM', direction: 'DCOM', service: 'Événements', program_mtnd: 'Usage Universel' },
        // DPSE - Direction de la Planification et du Suivi-Évaluation (18)
        { matricule: 'ANS-100', full_name: 'ADOU Arnaud', gender: 'M', position: 'Directeur DPSE', email: 'a.adou@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Direction', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-101', full_name: 'BAKAYOKO Nana', gender: 'F', position: 'Chef Service Planification', email: 'n.bakayoko@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Planification', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-102', full_name: 'COULIBALY Adama', gender: 'M', position: 'Chef Service Suivi-Évaluation', email: 'a.coulibaly2@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Suivi-Évaluation', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-103', full_name: 'DIOMANDE Awa', gender: 'F', position: 'Chargée de Planification', email: 'a.diomande@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Planification', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-104', full_name: 'EBOUE Jean-Marc', gender: 'M', position: 'Statisticien', email: 'jm.eboue@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Statistiques', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-105', full_name: 'FALL Aminatou', gender: 'F', position: 'Chargée Suivi Projets', email: 'a.fall@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Suivi-Évaluation', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-106', full_name: 'GUEDE Arsène', gender: 'M', position: 'Analyste Performance', email: 'a.guede@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Performance', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-107', full_name: 'HAÏDARA Oumou', gender: 'F', position: 'Chargée Indicateurs', email: 'o.haidara@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Performance', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-108', full_name: 'IRIE Léon', gender: 'M', position: 'Chef Projet PMO', email: 'l.irie@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'PMO', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-109', full_name: 'JUSTE Nadine', gender: 'F', position: 'Assistante PMO', email: 'n.juste@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'PMO', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-110', full_name: 'KESSE Fabrice', gender: 'M', position: 'Analyste Données', email: 'f.kesse@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Statistiques', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-111', full_name: 'LASME Patricia', gender: 'F', position: 'Chargée Reporting', email: 'p.lasme@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Reporting', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-112', full_name: 'MONGO Armel', gender: 'M', position: 'Chargé Études', email: 'a.mongo@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Études', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-113', full_name: 'NIAMIEN Chantal', gender: 'F', position: 'Secrétaire DPSE', email: 'c.niamien@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Direction', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-114', full_name: 'OUATTARA Bakary', gender: 'M', position: 'Chargé Coordination', email: 'b.ouattara@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Coordination', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-115', full_name: 'POKOU Viviane', gender: 'F', position: 'Assistante Planification', email: 'v.pokou@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Planification', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-116', full_name: 'ROUAMBA Idrissa', gender: 'M', position: 'Chef Projet Backbone', email: 'i.rouamba@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Projets', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-117', full_name: 'SANOGO Fatoumata', gender: 'F', position: 'Chargée Qualité', email: 'f.sanogo@ansut.ci', department: 'DPSE', direction: 'DPSE', service: 'Qualité', program_mtnd: 'Gouvernance Interne' },
        // DAJC - Direction des Affaires Juridiques et du Contentieux (12)
        { matricule: 'ANS-120', full_name: 'TANOH Raymond', gender: 'M', position: 'Directeur DAJC', email: 'r.tanoh@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Direction', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-121', full_name: 'UZAN Marie-France', gender: 'F', position: 'Juriste Senior', email: 'mf.uzan@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Juridique', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-122', full_name: 'VAHA Issouf', gender: 'M', position: 'Juriste Marchés', email: 'i.vaha@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Marchés', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-123', full_name: 'WADJA Solange', gender: 'F', position: 'Juriste Contentieux', email: 's.wadja@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Contentieux', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-124', full_name: 'XAVIER Koffi', gender: 'M', position: 'Chargé Contentieux', email: 'k.xavier@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Contentieux', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-125', full_name: 'YAPI Désirée', gender: 'F', position: 'Assistante Juridique', email: 'd.yapi@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Juridique', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-126', full_name: 'ZADI Emmanuel', gender: 'M', position: 'Juriste Droit Numérique', email: 'e.zadi@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Juridique', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-127', full_name: 'ABOUDOU Rachida', gender: 'F', position: 'Greffière', email: 'r.aboudou@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Contentieux', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-128', full_name: 'BAMBA Souleymane', gender: 'M', position: 'Chargé Conformité', email: 's.bamba2@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Conformité', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-129', full_name: 'COULIBALY Safiatou', gender: 'F', position: 'Secrétaire DAJC', email: 's.coulibaly2@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Direction', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-130', full_name: 'DIARRASSOUBA Ali', gender: 'M', position: 'Juriste Réglementation', email: 'a.diarrassouba@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Réglementation', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-131', full_name: 'EHOUSSOU Carole', gender: 'F', position: 'Archiviste Juridique', email: 'c.ehoussou@ansut.ci', department: 'DAJC', direction: 'DAJC', service: 'Archives', program_mtnd: 'Gouvernance Interne' },
        // Audit Interne (7)
        { matricule: 'ANS-140', full_name: 'FOSSOU Germain', gender: 'M', position: 'Auditeur Interne Principal', email: 'g.fossou@ansut.ci', department: 'Audit', direction: 'Audit', service: 'Audit Interne', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-141', full_name: 'GNABELY Honorine', gender: 'F', position: 'Auditrice Senior', email: 'h.gnabely@ansut.ci', department: 'Audit', direction: 'Audit', service: 'Audit Interne', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-142', full_name: 'HIEN Barthélémy', gender: 'M', position: 'Auditeur IT', email: 'b.hien@ansut.ci', department: 'Audit', direction: 'Audit', service: 'Audit IT', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-143', full_name: 'IDRISSA Nana', gender: 'F', position: 'Auditrice Junior', email: 'n.idrissa@ansut.ci', department: 'Audit', direction: 'Audit', service: 'Audit Interne', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-144', full_name: 'JEANNOT Pierre', gender: 'M', position: 'Contrôleur Qualité', email: 'p.jeannot@ansut.ci', department: 'Audit', direction: 'Audit', service: 'Qualité', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-145', full_name: 'KACOU Thérèse', gender: 'F', position: 'Assistante Audit', email: 't.kacou@ansut.ci', department: 'Audit', direction: 'Audit', service: 'Audit Interne', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-146', full_name: 'LATH Simplice', gender: 'M', position: 'Auditeur Financier', email: 's.lath@ansut.ci', department: 'Audit', direction: 'Audit', service: 'Audit Financier', program_mtnd: 'Gouvernance Interne' },
        // Cabinet (10)
        { matricule: 'ANS-150', full_name: 'MENEL Ange', gender: 'M', position: 'Directeur de Cabinet', email: 'a.menel@ansut.ci', department: 'Cabinet', direction: 'Cabinet', service: 'Cabinet', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-151', full_name: 'NIANGORAN Jocelyne', gender: 'F', position: 'Chargée Protocole', email: 'j.niangoran@ansut.ci', department: 'Cabinet', direction: 'Cabinet', service: 'Protocole', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-152', full_name: 'OUEDRAOGO Hamidou', gender: 'M', position: 'Conseiller Stratégie', email: 'h.ouedraogo@ansut.ci', department: 'Cabinet', direction: 'Cabinet', service: 'Stratégie', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-153', full_name: 'PRAO Bénédicte', gender: 'F', position: 'Chargée Mission Partenariats', email: 'b.prao@ansut.ci', department: 'Cabinet', direction: 'Cabinet', service: 'Partenariats', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-154', full_name: 'ROMEO Fabien', gender: 'M', position: 'Conseiller Technique TIC', email: 'f.romeo@ansut.ci', department: 'Cabinet', direction: 'Cabinet', service: 'Conseil', program_mtnd: 'Accès Universel' },
        { matricule: 'ANS-155', full_name: 'SADIA Mariame', gender: 'F', position: 'Assistante Cabinet', email: 'm.sadia@ansut.ci', department: 'Cabinet', direction: 'Cabinet', service: 'Cabinet', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-156', full_name: 'TAPE Gustave', gender: 'M', position: 'Chauffeur Cabinet', email: 'g.tape@ansut.ci', department: 'Cabinet', direction: 'Cabinet', service: 'Intendance', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-157', full_name: 'VAKOU Sandra', gender: 'F', position: 'Secrétaire Cabinet', email: 's.vakou@ansut.ci', department: 'Cabinet', direction: 'Cabinet', service: 'Cabinet', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-158', full_name: 'WATTAO Issouf', gender: 'M', position: 'Agent Sécurité', email: 'i.wattao@ansut.ci', department: 'Cabinet', direction: 'Cabinet', service: 'Sécurité', program_mtnd: 'Gouvernance Interne' },
        { matricule: 'ANS-159', full_name: 'ZOUGRANA Assétou', gender: 'F', position: 'Standardiste', email: 'a.zougrana@ansut.ci', department: 'Cabinet', direction: 'Cabinet', service: 'Accueil', program_mtnd: 'Gouvernance Interne' },
      ];

      // Map old direction codes to CHECK constraint values
      const dirMapping: Record<string, string> = {
        'DG': 'DG',
        'DSI': 'DTDI',
        'DAF': 'DFC',
        'DRH': 'DRHC',
        'DCOM': 'DRHC',
        'DPSE': 'DDIR',
        'DAJC': 'DJMG',
        'Audit': 'DSIS',
        'Cabinet': 'DG',
      };

      await supabase.from("employee_stats").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("employees").delete().neq("id", "00000000-0000-0000-0000-000000000000");

      const empRows = employeesData.map(e => ({
        matricule: e.matricule,
        full_name: e.full_name,
        gender: e.gender,
        position: e.position,
        email: e.email,
        department: e.department,
        direction: dirMapping[e.direction] || e.direction,
        service: e.service,
        program_mtnd: e.program_mtnd,
        status: 'actif',
      }));

      const batchSize = 50;
      let empInserted = 0;
      for (let i = 0; i < empRows.length; i += batchSize) {
        const batch = empRows.slice(i, i + batchSize);
        const { error } = await supabase.from("employees").insert(batch);
        if (error) console.error("Employees batch error:", error);
        else empInserted += batch.length;
      }
      results.employees = { inserted: empInserted };

      // ── EMPLOYEE STATS ──
      const validDirs = ['DG', 'DTDI', 'DFC', 'DRHC', 'DDIR', 'DJMG', 'DSIS'];
      const dirCounts: Record<string, { total: number; male: number; female: number }> = {};
      for (const e of empRows) {
        if (!dirCounts[e.direction]) dirCounts[e.direction] = { total: 0, male: 0, female: 0 };
        dirCounts[e.direction].total++;
        if (e.gender === 'M') dirCounts[e.direction].male++;
        else dirCounts[e.direction].female++;
      }

      const statsRows: any[] = [];
      for (const dir of validDirs) {
        const base = dirCounts[dir] || { total: 10, male: 5, female: 5 };
        for (let month = 1; month <= 3; month++) {
          const variation = Math.floor(Math.random() * 3) - 1;
          statsRows.push({
            direction: dir,
            year: 2026,
            month,
            total_count: base.total + variation,
            male_count: base.male,
            female_count: base.female,
            presence_rate: 85 + Math.random() * 12,
            training_rate: 30 + Math.random() * 45,
          });
        }
      }

      let statsInserted = 0;
      for (let i = 0; i < statsRows.length; i += batchSize) {
        const batch = statsRows.slice(i, i + batchSize);
        const { error } = await supabase.from("employee_stats").insert(batch);
        if (error) console.error("Employee stats batch error:", error);
        else statsInserted += batch.length;
      }
      results.employeeStats = { inserted: statsInserted };
    }

    // ── MILESTONES ──
    if (action === "milestones" || action === "all") {
      // Get all projects ordered by code to map index 1-45
      const { data: allProjects } = await supabase
        .from("projects")
        .select("id, code")
        .not("code", "is", null)
        .order("code");

      if (allProjects && allProjects.length > 0) {
        // Delete existing milestones
        await supabase.from("project_milestones").delete().neq("id", "00000000-0000-0000-0000-000000000000");

        const milestoneRows: { project_id: string; label: string; due_date: string; status: string; notes: string | null }[] = [];
        for (const [indexStr, milestones] of Object.entries(projectMilestonesData)) {
          const idx = parseInt(indexStr) - 1; // 1-based to 0-based
          if (idx < allProjects.length) {
            const projectId = allProjects[idx].id;
            for (const m of milestones) {
              milestoneRows.push({
                project_id: projectId,
                label: MILESTONE_TYPES[m.type] || m.type,
                due_date: m.dueDate,
                status: STATUS_MAP[m.status] || 'a_faire',
                notes: m.description || null,
              });
            }
          }
        }

        const batchSize = 50;
        let msInserted = 0;
        for (let i = 0; i < milestoneRows.length; i += batchSize) {
          const batch = milestoneRows.slice(i, i + batchSize);
          const { error } = await supabase.from("project_milestones").insert(batch);
          if (error) console.error("Milestones batch error:", error);
          else msInserted += batch.length;
        }
        results.milestones = { inserted: msInserted };
      } else {
        results.milestones = { inserted: 0, note: "Aucun projet trouvé. Importez les projets d'abord." };
      }
    }

    // ── P2P DSIS (Expressions de Besoin) ──
    if (action === "p2p_dsis" || action === "all") {
      // Delete existing DSIS P2P entries
      await supabase.from("p2p_timeline").delete().eq("responsible_direction", "DSIS");

      const dsisRows = [
        {n:1,eb_date:'2025-12-22',rec_djmg:'2026-01-05',rec_sapm:'2026-01-05',eb:'3181',da:'3231',type:'Achat ordinaire',da_date:'2026-01-05',buyer:'KAT',sapm_date:'2026-01-05',obj:'REPARATION DU SPLIT DE LA GUERITE',supplier:'FMS',amount:80000,bc:'1310',bc_sig:'2026-01-12',cloture:true,status:'Clôturé'},
        {n:2,eb_date:'2025-12-31',rec_djmg:'2026-01-05',rec_sapm:'2026-01-05',eb:'3218',da:'3230',type:'Achat ordinaire',da_date:'2026-01-05',buyer:'KAT',sapm_date:'2026-01-05',obj:'PLATEFORME DE LABELISATION DE STARTUPS',supplier:'EIS CONSEIL',amount:44900000,bc:'1311',bc_sig:'2026-01-13',cloture:true,status:'Clôturé'},
        {n:3,eb_date:'2026-01-02',rec_djmg:'2026-01-05',rec_sapm:'2026-01-05',eb:'3220',da:'3220',type:'Décaissement',da_date:'2026-01-05',buyer:'KAT',sapm_date:'2026-01-05',obj:'PAIEMENT DES FRAIS VISA MAROC',supplier:'FOURNISSEUR DIVERS',amount:70000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:4,eb_date:'2025-12-24',rec_djmg:'2026-01-06',rec_sapm:'2026-01-06',eb:'3201',da:'3237',type:'Achat ordinaire',da_date:'2026-01-06',buyer:'KAT',sapm_date:'2026-01-07',obj:'PRODUCTION SPOTS TV ET RADIO CAN 2025',supplier:'TOMORROW GROUP',amount:7000500,bc:'1302',bc_sig:'2026-01-12',cloture:true,status:'Clôturé'},
        {n:5,eb_date:'2025-12-24',rec_djmg:'2026-01-06',rec_sapm:'2026-01-06',eb:'3200',da:'3236',type:'Achat ordinaire',da_date:'2026-01-06',buyer:'KAT',sapm_date:'2026-01-07',obj:'REMONTAGE DU SPOT TV INSTITUTIONNEL',supplier:'TOMORROW GROUP',amount:505800,bc:'1301',bc_sig:'2026-01-12',cloture:true,status:'Clôturé'},
        {n:6,eb_date:'2025-12-24',rec_djmg:'2026-01-05',rec_sapm:'2026-01-05',eb:'3196',da:'3219',type:'Achat ordinaire',da_date:'2026-01-05',buyer:'KAT',sapm_date:'2026-01-05',obj:'INTERNALISATION DU SUPPORT eGOUV',supplier:'SYABE TECHNOLOGIE',amount:8000000,bc:'1306',bc_sig:'2026-01-12',cloture:true,status:'Clôturé'},
        {n:7,eb_date:'2025-12-24',rec_djmg:'2026-01-05',rec_sapm:'2026-01-05',eb:'3197',da:'3221',type:'Achat ordinaire',da_date:'2026-01-05',buyer:'KAT',sapm_date:'2026-01-05',obj:'INTERNALISATION DU SUPPORT eGOUV/ SUPPORT & ASSISTANCE',supplier:'SYABE TECHNOLOGIE',amount:43000000,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:8,eb_date:'2025-12-30',rec_djmg:'2026-01-05',rec_sapm:'2026-01-05',eb:'3207',da:'3222',type:'Achat ordinaire',da_date:'2026-01-05',buyer:'KAT',sapm_date:'2026-01-05',obj:'SIGNATURE ELECTRONIQUE CRYPTONEO',supplier:'CRYPTONEO',amount:13570124,bc:'1307',bc_sig:'2026-01-14',cloture:true,status:'Clôturé'},
        {n:9,eb_date:'2025-12-31',rec_djmg:'2026-01-05',rec_sapm:'2026-01-05',eb:'3217',da:'3223',type:'Achat ordinaire',da_date:'2026-01-05',buyer:'KAT',sapm_date:'2026-01-06',obj:'PLATEFORME SMS GATEWAY',supplier:'ABLELE',amount:24916000,bc:'1303',bc_sig:'2026-01-14',cloture:true,status:'Clôturé'},
        {n:10,eb_date:'2025-12-29',rec_djmg:'2026-01-05',rec_sapm:'2026-01-05',eb:'3204',da:'3224',type:'Achat ordinaire',da_date:'2026-01-05',buyer:'KAT',sapm_date:'2026-01-06',obj:'MISE A DISPOSITION API POUR PLATEFORME',supplier:'ONECI',amount:4999900,bc:'1309',bc_sig:'2026-01-14',cloture:true,status:'Clôturé'},
        {n:11,eb_date:'2025-12-26',rec_djmg:'2026-01-05',rec_sapm:'2026-01-05',eb:'3203',da:'3225',type:'Achat ordinaire',da_date:'2026-01-05',buyer:'KAT',sapm_date:'2026-01-08',obj:'RECHARGEMENT CARTES CARBURANT Q1 2026',supplier:'TOTAL ENERGIES',amount:32863500,bc:'1315',bc_sig:'2026-01-19',cloture:true,status:'Clôturé'},
        {n:12,eb_date:'2025-12-30',rec_djmg:'2026-01-07',rec_sapm:'2026-01-07',eb:'3211',da:'3266',type:'Achat ordinaire',da_date:'2026-01-13',buyer:'KAT',sapm_date:'2026-01-14',obj:'MISE EN OEUVRE D ACTIVITE RSE',supplier:'ECOBAT',amount:324736000,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:13,eb_date:'2026-01-05',rec_djmg:'2026-01-07',rec_sapm:'2026-01-07',eb:'3227',da:'3241',type:'Achat ordinaire',da_date:'2026-01-07',buyer:'KAT',sapm_date:'2026-01-08',obj:'FORMATION EQUIPE DTDI',supplier:'SIRIUS NTECH',amount:24900000,bc:'1308',bc_sig:'2026-01-19',cloture:true,status:'Clôturé'},
        {n:14,eb_date:'2026-01-06',rec_djmg:'2026-01-08',rec_sapm:'2026-01-08',eb:'3235',da:'3235',type:'Décaissement',da_date:'2026-01-08',buyer:'KAT',sapm_date:'2026-01-08',obj:'ENTRETIEN VEHICULE KIA SPORTAGE',supplier:'RIMCO-SETACI',amount:181348,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:15,eb_date:'2026-01-06',rec_djmg:'2026-01-08',rec_sapm:'2026-01-08',eb:'3239',da:'3239',type:'Décaissement',da_date:'2026-01-08',buyer:'KAT',sapm_date:'2026-01-08',obj:'ENTRETIEN VEHICULE KIA SPORTAGE 14307',supplier:'RIMCO-SETACI',amount:196071,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:16,eb_date:'2026-01-07',rec_djmg:'2026-01-08',rec_sapm:'2026-01-08',eb:'3240',da:'3240',type:'Décaissement',da_date:'2026-01-08',buyer:'KAT',sapm_date:'2026-01-08',obj:'ACHAT DE CONFISERIES',supplier:'FOURNISSEUR DIVERS',amount:225000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:17,eb_date:'2026-01-07',rec_djmg:'2026-01-08',rec_sapm:'2026-01-08',eb:'3243',da:'3243',type:'Achat ordinaire',da_date:'2026-01-12',buyer:'KAT',sapm_date:'2026-01-12',obj:'SENSIBILISATION SECOURISME',supplier:'GSPM',amount:0,bc:null,bc_sig:null,cloture:false,status:'Rejeté'},
        {n:18,eb_date:'2026-01-07',rec_djmg:'2026-01-08',rec_sapm:'2026-01-08',eb:'3244',da:'3249',type:'Achat ordinaire',da_date:'2026-01-08',buyer:'KAT',sapm_date:'2026-01-09',obj:'CONFECTION PANIERS FIN ANNEE PARTENAIRES',supplier:'POUSSIERE D ANGE',amount:4777500,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:19,eb_date:'2026-01-07',rec_djmg:'2026-01-08',rec_sapm:'2026-01-08',eb:'3245',da:'3248',type:'Achat ordinaire',da_date:'2026-01-08',buyer:'KAT',sapm_date:'2026-01-09',obj:'PRESTATION DE SLAM ACTIVITE JACQUEVILLE',supplier:'L ECOLE DES POETES',amount:500000,bc:'1330',bc_sig:'2026-01-20',cloture:true,status:'Clôturé'},
        {n:20,eb_date:'2025-12-31',rec_djmg:'2026-01-08',rec_sapm:'2026-01-08',eb:'3215',da:'3273',type:'Achat ordinaire',da_date:'2026-01-15',buyer:'KAT',sapm_date:'2026-01-16',obj:'ACCOMPAGNEMENT FORMATION',supplier:'BSA CONSULTING',amount:12975000,bc:'1346',bc_sig:'2026-01-29',cloture:true,status:'Clôturé'},
        {n:21,eb_date:'2025-12-04',rec_djmg:'2026-01-12',rec_sapm:'2026-01-12',eb:'3106',da:'3106',type:'Décaissement',da_date:'2026-01-12',buyer:'KAT',sapm_date:'2026-01-12',obj:'RESTAURATION EQUIPES AUDIT',supplier:'FOURNISSEUR DIVERS',amount:100000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:22,eb_date:'2026-01-09',rec_djmg:'2026-01-12',rec_sapm:'2026-01-12',eb:'3251',da:'3251',type:'Décaissement',da_date:'2026-01-12',buyer:'KAT',sapm_date:'2026-01-12',obj:'REABONNEMENT CANAL',supplier:'CANAL',amount:225600,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:23,eb_date:'2026-01-06',rec_djmg:'2026-01-12',rec_sapm:'2026-01-12',eb:'3238',da:'3238',type:'Décaissement',da_date:'2026-01-12',buyer:'KAT',sapm_date:'2026-01-12',obj:'ACHAT PAPIERS MOUCHOIRS',supplier:'S2P',amount:249000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:24,eb_date:'2026-01-09',rec_djmg:'2026-01-12',rec_sapm:'2026-01-12',eb:'3254',da:'3254',type:'Décaissement',da_date:'2026-01-12',buyer:'KAT',sapm_date:'2026-01-12',obj:'ACHAT CAPSULES NESPRESSO',supplier:'BOUTIQUE NESPRESSO S2P',amount:250000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:25,eb_date:'2026-01-09',rec_djmg:'2026-01-12',rec_sapm:'2026-01-12',eb:'3253',da:'3253',type:'Approvisionnement',da_date:'2026-01-12',buyer:'KAT',sapm_date:'2026-01-12',obj:'IMPRESSION DE CARNETS TRESORERIE',supplier:'HOODA GRAPHICS',amount:696200,bc:'1325',bc_sig:'2026-01-20',cloture:true,status:'Clôturé'},
        {n:26,eb_date:'2025-11-18',rec_djmg:'2026-01-12',rec_sapm:'2026-01-12',eb:'3029',da:'3263',type:'Achat ordinaire',da_date:'2026-01-12',buyer:'KAT',sapm_date:'2026-01-14',obj:'PLATEFORME GESTION FACTURES FOURNISSEURS',supplier:'JFR-SYSTEMS',amount:33050000,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:27,eb_date:'2026-01-09',rec_djmg:'2026-01-13',rec_sapm:'2026-01-13',eb:'3255',da:'3255',type:'Décaissement',da_date:'2026-01-13',buyer:'KAT',sapm_date:'2026-01-13',obj:'ENTRETIEN VEHICULE KIA 16811',supplier:'RIMCO-SETACI',amount:181351,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:28,eb_date:'2026-01-09',rec_djmg:'2026-01-13',rec_sapm:'2026-01-13',eb:'3256',da:'3256',type:'Décaissement',da_date:'2026-01-13',buyer:'KAT',sapm_date:'2026-01-13',obj:'PAUSE CAFE SEANCE DE TRAVAIL',supplier:'SUPER U',amount:18450,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:29,eb_date:'2026-01-14',rec_djmg:'2026-01-19',rec_sapm:'2026-01-19',eb:'3268',da:'3268',type:'Décaissement',da_date:'2026-01-19',buyer:'KAT',sapm_date:'2026-01-19',obj:'ABONNEMENT BOMP RCI 2026',supplier:'FOURNISSEUR DIVERS',amount:135000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:30,eb_date:'2026-01-15',rec_djmg:'2026-01-19',rec_sapm:'2026-01-19',eb:'3276',da:'3283',type:'Achat ordinaire',da_date:'2026-01-19',buyer:'KAT',sapm_date:'2026-01-20',obj:'VISITE MEDICALE EMBAUCHE DRHC',supplier:'POLYCLINIQUE SACRE-COEUR',amount:94840,bc:'1352',bc_sig:'2026-01-29',cloture:true,status:'Clôturé'},
        {n:31,eb_date:'2026-01-15',rec_djmg:'2026-01-19',rec_sapm:'2026-01-19',eb:'3272',da:'3284',type:'Achat ordinaire',da_date:'2026-01-19',buyer:'KAT',sapm_date:'2026-01-20',obj:'ACHAT BONBONNES EAU DECEMBRE 2025',supplier:'FONTAINE BLEUE',amount:225000,bc:'1347',bc_sig:'2026-01-29',cloture:true,status:'Clôturé'},
        {n:32,eb_date:'2026-01-15',rec_djmg:'2026-01-20',rec_sapm:'2026-01-20',eb:'3274',da:'3274',type:'Achat ordinaire',da_date:'2026-01-20',buyer:'YAO',sapm_date:'2026-01-20',obj:'PRODUCTIONS FILM ANSUT CAN 2025',supplier:'TOMORROW',amount:0,bc:null,bc_sig:null,cloture:false,status:'Rejeté'},
        {n:33,eb_date:'2026-01-15',rec_djmg:'2026-01-20',rec_sapm:'2026-01-20',eb:'3275',da:'3275',type:'Achat ordinaire',da_date:'2026-01-20',buyer:'YAO',sapm_date:'2026-01-20',obj:'REMONTAGE FILM SERVICE UNIVERSEL',supplier:'TOMORROW',amount:0,bc:null,bc_sig:null,cloture:false,status:'Rejeté'},
        {n:34,eb_date:'2026-01-20',rec_djmg:'2026-01-21',rec_sapm:'2026-01-21',eb:'3286',da:'3299',type:'Achat ordinaire',da_date:'2026-01-22',buyer:'KAT',sapm_date:'2026-01-22',obj:'MODULE CERTIFICATION FOURNISSEURS',supplier:'JFR-SYSTEMS',amount:9785000,bc:'1351',bc_sig:'2026-01-29',cloture:true,status:'Clôturé'},
        {n:35,eb_date:'2026-01-19',rec_djmg:'2026-01-23',rec_sapm:'2026-01-23',eb:'3280',da:'3306',type:'Achat ordinaire',da_date:'2026-01-23',buyer:'KAT',sapm_date:'2026-01-23',obj:'RENOUVELLEMENT CONTRAT AFRISOFT',supplier:'AFRISOFT',amount:1800000,bc:'1345',bc_sig:'2026-01-29',cloture:true,status:'Clôturé'},
        {n:36,eb_date:'2026-01-12',rec_djmg:'2026-01-23',rec_sapm:'2026-01-23',eb:'3265',da:'3302',type:'Achat ordinaire',da_date:'2026-01-23',buyer:'KAT',sapm_date:'2026-01-23',obj:'CADEAUX INSTITUTIONNELS PARTENAIRES',supplier:'POUSSIERE D ANGE',amount:5000000,bc:'1350',bc_sig:'2026-01-29',cloture:true,status:'Clôturé'},
        {n:37,eb_date:'2026-01-12',rec_djmg:'2026-01-23',rec_sapm:'2026-01-23',eb:'3264',da:'3304',type:'Achat ordinaire',da_date:'2026-01-23',buyer:'KAT',sapm_date:'2026-01-23',obj:'PANIERS CADEAUX FIN ANNEE',supplier:'POUSSIERE D ANGE',amount:9875000,bc:'1340',bc_sig:'2026-01-29',cloture:true,status:'Clôturé'},
        {n:38,eb_date:'2026-01-12',rec_djmg:'2026-01-23',rec_sapm:'2026-01-23',eb:'3261',da:'3305',type:'Achat ordinaire',da_date:'2026-01-23',buyer:'KAT',sapm_date:'2026-01-23',obj:'ORGANISATION SEMINAIRE BILAN 2025',supplier:'IMMACULEE PRESTATION',amount:31715000,bc:'1341',bc_sig:'2026-01-28',cloture:true,status:'Clôturé'},
        {n:39,eb_date:'2026-01-14',rec_djmg:'2026-01-23',rec_sapm:'2026-01-23',eb:'3271',da:'3308',type:'Achat ordinaire',da_date:'2026-01-23',buyer:'KAT',sapm_date:'2026-01-23',obj:'FORMATION NORMES SYSCOHODA',supplier:'CS2',amount:2250000,bc:'1343',bc_sig:'2026-01-28',cloture:true,status:'Clôturé'},
        {n:40,eb_date:'2025-11-26',rec_djmg:'2026-01-23',rec_sapm:'2026-01-23',eb:'3068',da:'3309',type:'Achat ordinaire',da_date:'2026-01-23',buyer:'KAT',sapm_date:'2026-01-23',obj:'ATELIER PLAN OPERATIONNEL',supplier:'LA MAISON PALMIER',amount:3060000,bc:'1344',bc_sig:'2026-01-29',cloture:true,status:'Clôturé'},
        {n:41,eb_date:'2026-01-20',rec_djmg:'2026-01-27',rec_sapm:'2026-01-27',eb:'3289',da:'3289',type:'Décaissement',da_date:'2026-01-27',buyer:'KAT',sapm_date:'2026-01-27',obj:'ENTRETIEN FORD TERRITORY',supplier:'TRACTAFRIC MOTORS',amount:59198,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:42,eb_date:'2026-01-26',rec_djmg:'2026-01-27',rec_sapm:'2026-01-27',eb:'3312',da:'3323',type:'Décaissement',da_date:'2026-01-27',buyer:'KAT',sapm_date:'2026-01-30',obj:'ABONNEMENT JORCI CNDJ',supplier:'JOURNAL OFFICIEL',amount:242000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:43,eb_date:'2026-01-23',rec_djmg:'2026-01-27',rec_sapm:'2026-01-27',eb:'3307',da:'3317',type:'Achat ordinaire',da_date:'2026-01-27',buyer:'KAT',sapm_date:'2026-01-27',obj:'ENTRETIEN TOYOTA CROSS',supplier:'L ARTISAN AUTOMOBILE',amount:643111,bc:'1354',bc_sig:'2026-01-30',cloture:true,status:'Clôturé'},
        {n:44,eb_date:'2026-01-21',rec_djmg:'2026-01-27',rec_sapm:'2026-01-27',eb:'3297',da:'3318',type:'Achat ordinaire',da_date:'2026-01-27',buyer:'KAT',sapm_date:'2026-01-27',obj:'ENTRETIEN TOYOTA COROLLA CROSS',supplier:'QUICK SERVICES',amount:285000,bc:'1360',bc_sig:'2026-02-03',cloture:true,status:'Clôturé'},
        {n:45,eb_date:'2026-01-26',rec_djmg:'2026-01-27',rec_sapm:'2026-01-27',eb:'3311',da:'3319',type:'Achat ordinaire',da_date:'2026-01-27',buyer:'KAT',sapm_date:'2026-01-27',obj:'BILLETS AVION MISSION NIGER',supplier:'ELYSSA VOYAGES',amount:2581000,bc:'1356',bc_sig:'2026-01-30',cloture:true,status:'Clôturé'},
        {n:46,eb_date:'2026-01-22',rec_djmg:'2026-01-27',rec_sapm:'2026-01-27',eb:'3300',da:'3320',type:'Achat ordinaire',da_date:'2026-01-27',buyer:'KAT',sapm_date:'2026-01-27',obj:'IMPRIMANTE DRHC',supplier:'NC CONSULTING',amount:475540,bc:'1349',bc_sig:'2026-01-30',cloture:true,status:'Clôturé'},
        {n:47,eb_date:'2026-01-22',rec_djmg:'2026-01-27',rec_sapm:'2026-01-27',eb:'3301',da:'3322',type:'Achat ordinaire',da_date:'2026-01-27',buyer:'KAT',sapm_date:'2026-01-27',obj:'MATERIELS BUREAU DRHC',supplier:'UBITIS SARL',amount:221840,bc:'1355',bc_sig:'2026-01-30',cloture:true,status:'Clôturé'},
        {n:48,eb_date:'2026-01-21',rec_djmg:'2026-01-27',rec_sapm:'2026-01-27',eb:'3298',da:'3298',type:'Décaissement',da_date:'2026-01-27',buyer:'KAT',sapm_date:'2026-01-27',obj:'PRODUITS ENTRETIEN',supplier:'S2P',amount:247460,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:49,eb_date:'2026-01-26',rec_djmg:'2026-01-28',rec_sapm:'2026-01-28',eb:'3314',da:'3332',type:'Achat ordinaire',da_date:'2026-01-28',buyer:'KAT',sapm_date:'2026-02-04',obj:'COFFRETS CADEAUX PARTENAIRES',supplier:'POUSSIERE D ANGE',amount:3750000,bc:'1371',bc_sig:'2026-02-05',cloture:true,status:'Clôturé'},
        {n:50,eb_date:'2026-01-26',rec_djmg:'2026-01-28',rec_sapm:'2026-01-28',eb:'3313',da:'3333',type:'Achat ordinaire',da_date:'2026-01-28',buyer:'KAT',sapm_date:'2026-01-28',obj:'FRAIS DEMANDE VISA',supplier:'CAPITAL CONNECT',amount:300000,bc:'1370',bc_sig:'2026-02-05',cloture:true,status:'Clôturé'},
        {n:51,eb_date:'2026-01-28',rec_djmg:'2026-01-29',rec_sapm:'2026-01-29',eb:'3329',da:'2596',type:'Approvisionnement',da_date:'2026-02-04',buyer:'KAT',sapm_date:'2026-02-04',obj:'CONFECTION CARTES VISITE',supplier:'PLAY COM',amount:225000,bc:'1402',bc_sig:'2026-02-05',cloture:true,status:'Clôturé'},
        {n:52,eb_date:'2026-01-28',rec_djmg:'2026-01-29',rec_sapm:'2026-01-29',eb:'3328',da:'3328',type:'Décaissement',da_date:'2026-01-27',buyer:'KAT',sapm_date:'2026-01-27',obj:'ACHAT VENTILATEUR',supplier:'FOURNISSEUR DIVERS',amount:20000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:53,eb_date:'2026-01-27',rec_djmg:'2026-01-29',rec_sapm:'2026-01-29',eb:'3324',da:'3324',type:'Décaissement',da_date:'2026-01-30',buyer:'GWL',sapm_date:'2026-01-30',obj:'ACHAT MULTIPRISE RELOCALISATION',supplier:'FOURNISSEUR DIVERS',amount:225000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:54,eb_date:'2026-01-28',rec_djmg:'2026-01-30',rec_sapm:'2026-01-30',eb:'3330',da:'3363',type:'Décaissement',da_date:'2026-02-04',buyer:'KAT',sapm_date:'2026-02-08',obj:'ENREGISTREMENT PV CA',supplier:'FOURNISSEUR DIVERS',amount:154000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:55,eb_date:'2026-01-29',rec_djmg:'2026-01-30',rec_sapm:'2026-01-30',eb:'3335',da:'3362',type:'Achat ordinaire',da_date:'2026-02-04',buyer:'KAT',sapm_date:'2026-02-04',obj:'RENOUVELLEMENT LICENCES NETDESIGN RNHD',supplier:'INGETELCOM',amount:33776320,bc:'1374',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:56,eb_date:'2026-01-20',rec_djmg:'2026-01-30',rec_sapm:'2026-01-30',eb:'3295',da:'3368',type:'Achat ordinaire',da_date:'2026-02-04',buyer:'KAT',sapm_date:'2026-02-05',obj:'TRAVAUX REVETEMENT SOL ABRIS CONNECTES',supplier:'DHM & FRERES SARL',amount:7740800,bc:'1418',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:57,eb_date:'2026-01-14',rec_djmg:'2026-02-02',rec_sapm:'2026-02-02',eb:'3270',da:'3346',type:'Achat ordinaire',da_date:'2026-02-02',buyer:'GWL',sapm_date:'2026-02-02',obj:'REPARATION BUREAU ET PORTES',supplier:'FROI-MULTI SERVICE',amount:196000,bc:'1438',bc_sig:'2026-02-19',cloture:true,status:'Clôturé'},
        {n:58,eb_date:'2026-01-28',rec_djmg:'2026-02-02',rec_sapm:'2026-02-02',eb:'3331',da:'3347',type:'Achat ordinaire',da_date:'2026-02-02',buyer:'GWL',sapm_date:'2026-02-02',obj:'POSE CLES TIROIRS POOL DJMG',supplier:'ECMG',amount:32000,bc:'1365',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:59,eb_date:'2026-01-30',rec_djmg:'2026-02-02',rec_sapm:'2026-02-02',eb:'3338',da:'3348',type:'Achat ordinaire',da_date:'2026-02-02',buyer:'GWL',sapm_date:'2026-02-02',obj:'FORMATION UIT-ATC TECHNOLOGIES ACCES SANS FIL',supplier:'ITU ACADEMY',amount:831492,bc:'1366',bc_sig:'2026-02-13',cloture:true,status:'Clôturé'},
        {n:60,eb_date:'2026-01-29',rec_djmg:'2026-02-02',rec_sapm:'2026-02-02',eb:'3334',da:'3334',type:'Décaissement',da_date:'2026-02-02',buyer:'GWL',sapm_date:'2026-02-02',obj:'ACHAT VAISSELLE DRHC ET DSIS',supplier:'FOURNISSEUR DIVERS',amount:125000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:61,eb_date:'2026-01-30',rec_djmg:'2026-02-02',rec_sapm:'2026-02-02',eb:'3341',da:'3341',type:'Décaissement',da_date:'2026-02-02',buyer:'GWL',sapm_date:'2026-02-02',obj:'PAUSE CAFE CODIR',supplier:'FOURNISSEUR DIVERS',amount:25600,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:62,eb_date:'2026-01-30',rec_djmg:'2026-02-02',rec_sapm:'2026-02-02',eb:'3343',da:'3354',type:'Achat ordinaire',da_date:'2026-02-03',buyer:'GWL',sapm_date:'2026-02-03',obj:'BILLETS AVION AFRICA PAY ID EXPO MARRAKECH',supplier:'VISION SERVICES',amount:8057000,bc:'1372',bc_sig:'2026-02-10',cloture:true,status:'Clôturé'},
        {n:63,eb_date:'2026-01-30',rec_djmg:'2026-02-02',rec_sapm:'2026-02-02',eb:'3340',da:'3352',type:'Achat ordinaire',da_date:'2026-02-03',buyer:'GWL',sapm_date:'2026-02-03',obj:'BILLETS AVION FORMATION SATELLITES',supplier:'VISION SERVICES',amount:1365500,bc:'1400',bc_sig:'2026-02-10',cloture:true,status:'Clôturé'},
        {n:64,eb_date:'2026-01-30',rec_djmg:'2026-02-02',rec_sapm:'2026-02-02',eb:'3342',da:'3353',type:'Achat ordinaire',da_date:'2026-02-03',buyer:'GWL',sapm_date:'2026-02-03',obj:'RACCORDEMENT ELECTRIQUE RACKS ESPLANADE',supplier:'IVOIRE FACILITY MANAGEMENT',amount:49832079,bc:'1419',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:65,eb_date:'2026-01-30',rec_djmg:'2026-02-02',rec_sapm:'2026-02-02',eb:'3339',da:'3358',type:'Achat ordinaire',da_date:'2026-02-03',buyer:'GWL',sapm_date:'2026-02-03',obj:'ENTRETIEN VEHICULE MITSUBISHI OUTLANDER',supplier:'ADAMA BATILI',amount:217828,bc:'1401',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:66,eb_date:'2026-01-30',rec_djmg:'2026-02-04',rec_sapm:'2026-02-04',eb:'3336',da:'3365',type:'Achat ordinaire',da_date:'2026-02-04',buyer:'KAT',sapm_date:'2026-02-04',obj:'UPGRADE MEMOIRE RAM LAPTOP LENOVO',supplier:'SAMLAB INFORMATIQUE',amount:720000,bc:'1421',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:67,eb_date:'2026-02-04',rec_djmg:'2026-02-04',rec_sapm:'2026-02-04',eb:'3326',da:'3366',type:'Achat ordinaire',da_date:'2026-02-04',buyer:'KAT',sapm_date:'2026-02-04',obj:'PRESTATION ASSISTANCE FISCALE EY',supplier:'EY',amount:0,bc:null,bc_sig:null,cloture:false,status:'Annulé'},
        {n:68,eb_date:'2026-02-02',rec_djmg:'2026-02-04',rec_sapm:'2026-02-04',eb:'3349',da:'3391',type:'Achat ordinaire',da_date:'2026-02-09',buyer:'GWL',sapm_date:'2026-02-09',obj:'CONSTRUCTION ABRI CONNECTE YOPOUGON',supplier:'OCEANE INTERNATIONAL',amount:80352152,bc:'1417',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:69,eb_date:'2026-02-05',rec_djmg:'2026-02-06',rec_sapm:'2026-02-06',eb:'3377',da:'3377',type:'Décaissement',da_date:'2026-02-06',buyer:'YAO',sapm_date:'2026-02-06',obj:'FRAIS VISA MISSION MAROC',supplier:'FOURNISSEUR DIVERS',amount:200000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:70,eb_date:'2026-02-04',rec_djmg:'2026-02-09',rec_sapm:'2026-02-09',eb:'3369',da:'3384',type:'Achat ordinaire',da_date:'2026-02-09',buyer:'GWL',sapm_date:'2026-02-09',obj:'ECHOGRAPHIES MAMMAIRES OCTOBRE ROSE',supplier:'CIRAD',amount:360000,bc:'1407',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:71,eb_date:'2026-02-05',rec_djmg:'2026-02-09',rec_sapm:'2026-02-09',eb:'3378',da:'3386',type:'Achat ordinaire',da_date:'2026-02-09',buyer:'GWL',sapm_date:'2026-02-09',obj:'ENTRETIEN FORD TERRITORY AA-168',supplier:'ADAMA BATILI',amount:162368,bc:'1415',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:72,eb_date:'2026-02-06',rec_djmg:'2026-02-10',rec_sapm:'2026-02-10',eb:'3381',da:'3381',type:'Décaissement',da_date:'2026-02-10',buyer:'GWL',sapm_date:'2026-02-10',obj:'CAPSULES NESPRESSO CODIR',supplier:'NESPRESSO',amount:249000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:73,eb_date:'2026-02-06',rec_djmg:'2026-02-10',rec_sapm:'2026-02-10',eb:'3380',da:'3380',type:'Décaissement',da_date:'2026-02-10',buyer:'GWL',sapm_date:'2026-02-10',obj:'FRAIS ACHEMINEMENT PLIS LA POSTE',supplier:'LA POSTE',amount:127440,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:74,eb_date:'2026-02-09',rec_djmg:'2026-02-10',rec_sapm:'2026-02-10',eb:'3385',da:'3385',type:'Décaissement',da_date:'2026-02-10',buyer:'GWL',sapm_date:'2026-02-10',obj:'PAPIERS MOUCHOIRS PERSONNEL',supplier:'S2P',amount:249300,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:75,eb_date:'2026-01-12',rec_djmg:'2026-02-10',rec_sapm:'2026-02-10',eb:'3262',da:'3403',type:'Achat ordinaire',da_date:'2026-02-11',buyer:'GWL',sapm_date:'2026-02-11',obj:'SOLUTION SaaS DIGITALISATION REUNIONS',supplier:'JFR-SYSTEMS',amount:33750000,bc:'1406',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:76,eb_date:'2026-01-12',rec_djmg:'2026-02-10',rec_sapm:'2026-02-10',eb:'3260',da:'3404',type:'Achat ordinaire',da_date:'2026-02-11',buyer:'GWL',sapm_date:'2026-02-11',obj:'PLATEFORME GESTION CA (PGCA)',supplier:'JFR-SYSTEMS',amount:25275000,bc:'1439',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:77,eb_date:'2026-01-19',rec_djmg:'2026-02-10',rec_sapm:'2026-02-10',eb:'3282',da:'3282',type:'Décaissement',da_date:'2026-02-10',buyer:'GWL',sapm_date:'2026-02-10',obj:'RENOUVELLEMENT CARTES STATIONNEMENT',supplier:'FOURNISSEURS DIVERS',amount:36000,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:78,eb_date:'2026-02-09',rec_djmg:'2026-02-10',rec_sapm:'2026-02-10',eb:'3383',da:'3395',type:'Achat ordinaire',da_date:'2026-02-10',buyer:'GWL',sapm_date:'2026-02-10',obj:'RENFORCEMENT GOUVERNANCE STRATEGIQUE',supplier:'MARABU',amount:60896816,bc:'1420',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:79,eb_date:'2026-02-09',rec_djmg:'2026-02-10',rec_sapm:'2026-02-10',eb:'3387',da:'3387',type:'Décaissement',da_date:'2026-02-11',buyer:'GWL',sapm_date:'2026-02-11',obj:'FOURNITURE HYGIENE PERSONNEL',supplier:'S2P',amount:248400,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:80,eb_date:'2026-02-05',rec_djmg:'2026-02-10',rec_sapm:'2026-02-10',eb:'3379',da:'3399',type:'Achat ordinaire',da_date:'2026-02-11',buyer:'GWL',sapm_date:'2026-02-11',obj:'VISITE TECHNIQUE FORD TERRITORY DTDI',supplier:'ADAMA BATILI',amount:162368,bc:'1416',bc_sig:'2026-02-16',cloture:true,status:'Clôturé'},
        {n:81,eb_date:'2026-02-10',rec_djmg:'2026-02-11',rec_sapm:'2026-02-11',eb:'3397',da:'3406',type:'Achat ordinaire',da_date:'2026-02-12',buyer:'GWL',sapm_date:'2026-02-12',obj:'COCKTAIL VISITE MINISTRE MTNI',supplier:'MARPHILL',amount:1815000,bc:'1428',bc_sig:'2026-02-19',cloture:true,status:'Clôturé'},
        {n:82,eb_date:'2026-02-10',rec_djmg:'2026-02-11',rec_sapm:'2026-02-11',eb:'3398',da:'3407',type:'Achat ordinaire',da_date:'2026-02-12',buyer:'GWL',sapm_date:'2026-02-12',obj:'COCKTAIL VIP DELEGATION MINISTRE',supplier:'MAISON BOUCHE B',amount:1070000,bc:'1425',bc_sig:'2026-02-19',cloture:true,status:'Clôturé'},
        {n:83,eb_date:'2026-02-10',rec_djmg:'2026-02-11',rec_sapm:'2026-02-11',eb:'3393',da:'3410',type:'Achat ordinaire',da_date:'2026-02-12',buyer:'GWL',sapm_date:'2026-02-12',obj:'REPARATION FONTAINES EAU',supplier:'FONTAINE BLEU',amount:171000,bc:'1437',bc_sig:'2026-02-19',cloture:true,status:'Clôturé'},
        {n:84,eb_date:'2026-02-10',rec_djmg:'2026-02-11',rec_sapm:'2026-02-11',eb:'3396',da:'3409',type:'Achat ordinaire',da_date:'2026-02-12',buyer:'GWL',sapm_date:'2026-02-12',obj:'AMENAGEMENT VISITE MINISTRE',supplier:'JPKM',amount:4843900,bc:'1426',bc_sig:'2026-02-19',cloture:true,status:'Clôturé'},
        {n:85,eb_date:'2026-02-11',rec_djmg:'2026-02-11',rec_sapm:'2026-02-11',eb:'3401',da:'3408',type:'Achat ordinaire',da_date:'2026-02-12',buyer:'GWL',sapm_date:'2026-02-12',obj:'COUVERTURE MEDIA VISITE MINISTRE',supplier:'ORIGIN 7',amount:999975,bc:'1440',bc_sig:'2026-02-19',cloture:true,status:'Clôturé'},
        {n:86,eb_date:'2026-02-11',rec_djmg:'2026-02-12',rec_sapm:'2026-02-12',eb:'3402',da:'3413',type:'Achat ordinaire',da_date:'2026-02-12',buyer:'GWL',sapm_date:'2026-02-12',obj:'BILLETS COMPLEMENTAIRES MISSION NIGER',supplier:'ELYSSA VOYAGES',amount:1773300,bc:'1430',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:87,eb_date:'2025-03-25',rec_djmg:'2026-02-04',rec_sapm:'2026-02-16',eb:'2075',da:'2075',type:'Décaissement',da_date:'2026-02-17',buyer:'KAT',sapm_date:null,obj:'DECAISSEMENT DIVERS',supplier:'FOURNISSEUR DIVERS',amount:0,bc:null,bc_sig:null,cloture:false,status:'Rejeté'},
        {n:88,eb_date:'2026-02-12',rec_djmg:'2026-02-16',rec_sapm:'2026-02-16',eb:'3411',da:'3411',type:'Décaissement',da_date:'2026-02-16',buyer:'KAT',sapm_date:'2026-02-16',obj:'PAUSE CAFE CODIR 05/01',supplier:'FOURNISSEUR DIVERS',amount:11250,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:89,eb_date:'2026-02-11',rec_djmg:'2026-02-16',rec_sapm:'2026-02-16',eb:'3405',da:'3405',type:'Décaissement',da_date:'2026-02-16',buyer:'KAT',sapm_date:'2026-02-16',obj:'ACHAT CONSOMMABLES',supplier:'FOURNISSEUR DIVERS',amount:247500,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:90,eb_date:'2025-08-19',rec_djmg:'2026-02-16',rec_sapm:'2026-02-16',eb:'2665',da:'3419',type:'Achat ordinaire',da_date:'2026-02-16',buyer:'KAT',sapm_date:'2026-02-17',obj:'TRAVAUX COMPLEMENTAIRES SITES PRIORITAIRES RNHD',supplier:'INGETELCOM',amount:18787960,bc:'1441',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:91,eb_date:'2026-02-16',rec_djmg:'2026-02-18',rec_sapm:'2026-02-18',eb:'3420',da:'3426',type:'Achat ordinaire',da_date:'2026-02-18',buyer:'KAT',sapm_date:'2026-02-18',obj:'JOURNEE INTERNATIONALE DROITS FEMMES',supplier:'HMD GROUPE',amount:5600000,bc:'1445',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:92,eb_date:'2026-02-16',rec_djmg:'2026-02-18',rec_sapm:'2026-02-18',eb:'3424',da:'3428',type:'Achat ordinaire',da_date:'2026-02-18',buyer:'GWL',sapm_date:'2026-02-18',obj:'BRANDING COMPLET CICN 8 VILLES',supplier:'ORIGIN 7',amount:5600000,bc:'1447',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:93,eb_date:'2026-02-16',rec_djmg:'2026-02-18',rec_sapm:'2026-02-18',eb:'3422',da:'3427',type:'Achat ordinaire',da_date:'2026-02-18',buyer:'GWL',sapm_date:'2026-02-18',obj:'CONFECTION CARTES NFC',supplier:'CAPTURE SOLUTION',amount:377600,bc:'1442',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:94,eb_date:'2026-02-16',rec_djmg:'2026-02-18',rec_sapm:'2026-02-18',eb:'3423',da:'3423',type:'Décaissement',da_date:'2026-02-18',buyer:'KAT',sapm_date:'2026-02-18',obj:'PAUSE CAFE RECETTE PGFF',supplier:'FOURNISSEUR DIVERS',amount:11200,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:95,eb_date:'2026-01-09',rec_djmg:'2026-02-18',rec_sapm:'2026-02-18',eb:'3257',da:'3429',type:'Achat ordinaire',da_date:'2026-02-18',buyer:'GWL',sapm_date:'2026-02-18',obj:'REPORTAGE PHOTO ET RETOUCHE',supplier:'GRANDEUR NATURE',amount:100000,bc:'1429',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:96,eb_date:'2026-02-16',rec_djmg:'2026-02-18',rec_sapm:'2026-02-18',eb:'3421',da:'3421',type:'Décaissement',da_date:'2026-02-18',buyer:'YAO',sapm_date:'2026-02-18',obj:'PGFF LOGISTIQUE RECETTE',supplier:'FOURNISSEUR DIVERS',amount:0,bc:null,bc_sig:null,cloture:false,status:'Annulé'},
        {n:97,eb_date:'2026-02-16',rec_djmg:'2026-02-18',rec_sapm:'2026-02-18',eb:'3418',da:'3430',type:'Achat ordinaire',da_date:'2026-02-18',buyer:'GWL',sapm_date:'2026-02-18',obj:'BILLET AVION MOSIP CONNECT',supplier:'ELYSSA VOYAGES',amount:2379800,bc:'1434',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:98,eb_date:'2026-02-12',rec_djmg:'2026-02-18',rec_sapm:'2026-02-18',eb:'3412',da:'3431',type:'Achat ordinaire',da_date:'2026-02-18',buyer:'GWL',sapm_date:'2026-02-18',obj:'TRAVAUX MENUISERIE PEINTURE LAVAGE',supplier:'FROID MULTI SERVICES',amount:2039600,bc:'1431',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:99,eb_date:'2025-12-30',rec_djmg:'2026-02-18',rec_sapm:'2026-02-18',eb:'3212',da:'3212',type:'Achat ordinaire',da_date:'2026-02-18',buyer:'GWL',sapm_date:'2026-02-18',obj:'SPOT ANIMATIC ANSUT CAN',supplier:'ORIGIN 7',amount:5056000,bc:'1443',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:100,eb_date:'2026-02-06',rec_djmg:'2026-02-09',rec_sapm:'2026-02-18',eb:'3382',da:'3435',type:'Achat ordinaire',da_date:'2026-02-18',buyer:'GWL',sapm_date:'2026-02-18',obj:'ACQUISITION 5 TABLETTES S11 SALLES REUNION',supplier:'NC CONSULTING',amount:4967800,bc:'1433',bc_sig:'2026-02-20',cloture:true,status:'Clôturé'},
        {n:101,eb_date:'2026-02-13',rec_djmg:'2026-02-19',rec_sapm:'2026-02-19',eb:'3416',da:'3438',type:'Achat ordinaire',da_date:'2026-02-20',buyer:'KAT',sapm_date:'2026-02-20',obj:'MATERIELS INFORMATIQUES BENEFICIAIRES',supplier:'MEDIUM COMMUNICATION',amount:4000000,bc:'1448',bc_sig:null,cloture:false,status:'Traité'},
        {n:102,eb_date:'2026-02-19',rec_djmg:'2026-02-19',rec_sapm:'2026-02-19',eb:'3436',da:'3436',type:'Décaissement',da_date:'2026-02-20',buyer:'KAT',sapm_date:'2026-02-20',obj:'ENTRETIEN KIA SPORTAGE AA-142',supplier:'RIMCO-SETACI',amount:201672,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:103,eb_date:'2026-02-23',rec_djmg:'2026-02-23',rec_sapm:'2026-02-23',eb:'3442',da:'3447',type:'Achat ordinaire',da_date:'2026-02-23',buyer:'KAT',sapm_date:'2026-02-23',obj:'ACCESSOIRES INFORMATIQUES CA ANSUT',supplier:'NC CONSULTING',amount:938100,bc:'1450',bc_sig:'2026-02-25',cloture:true,status:'Clôturé'},
        {n:104,eb_date:'2026-02-20',rec_djmg:'2026-02-23',rec_sapm:'2026-02-23',eb:'3439',da:'3439',type:'Décaissement',da_date:'2026-02-23',buyer:'KAT',sapm_date:'2026-02-23',obj:'GATEAU ET PAIN RENCONTRE BANQUE MONDIALE',supplier:'FOURNISSEUR DIVERS',amount:23110,bc:null,bc_sig:null,cloture:true,status:'Clôturé'},
        {n:105,eb_date:'2026-02-23',rec_djmg:'2026-02-23',rec_sapm:'2026-02-23',eb:'3446',da:'3450',type:'Achat ordinaire',da_date:'2026-02-23',buyer:'GWL',sapm_date:'2026-02-23',obj:'SOLUTION GESTION CANTINE',supplier:'CAPTURE SOLUTIONS',amount:4920600,bc:'1449',bc_sig:'2026-02-25',cloture:true,status:'Clôturé'},
        {n:106,eb_date:'2026-02-18',rec_djmg:'2026-02-24',rec_sapm:'2026-02-24',eb:'3434',da:'3457',type:'Achat ordinaire',da_date:'2026-02-24',buyer:'KAT',sapm_date:'2026-02-24',obj:'PANIERS CAREME ET RAMADAN',supplier:'POUSSIERES D ANGE',amount:10339000,bc:'1456',bc_sig:'2026-02-26',cloture:true,status:'Clôturé'},
        {n:107,eb_date:'2026-02-23',rec_djmg:'2026-02-24',rec_sapm:'2026-02-24',eb:'3443',da:'3456',type:'Achat ordinaire',da_date:'2026-02-24',buyer:'GWL',sapm_date:'2026-02-24',obj:'REPORTAGE PHOTO ATELIER SMQ',supplier:'GRANDEUR NATURE',amount:200000,bc:'1444',bc_sig:'2026-02-26',cloture:true,status:'Clôturé'},
        {n:108,eb_date:'2026-01-15',rec_djmg:'2026-02-24',rec_sapm:'2026-02-24',eb:'3278',da:'3459',type:'Achat ordinaire',da_date:'2026-02-24',buyer:'KAT',sapm_date:'2026-02-24',obj:'CAPSULES JND',supplier:'HIMAJE PLUS',amount:3850000,bc:'1458',bc_sig:'2026-02-26',cloture:true,status:'Clôturé'},
        {n:109,eb_date:'2026-02-23',rec_djmg:'2026-02-24',rec_sapm:'2026-02-24',eb:'3445',da:'3458',type:'Achat ordinaire',da_date:'2026-02-24',buyer:'GWL',sapm_date:'2026-02-24',obj:'TOURNIQUET SIEGE ET ANNEXE',supplier:'CAPTURE SOLUTION',amount:13723400,bc:'1457',bc_sig:'2026-02-26',cloture:true,status:'Clôturé'},
        {n:110,eb_date:'2026-02-23',rec_djmg:'2026-02-24',rec_sapm:'2026-02-24',eb:'3444',da:'3460',type:'Achat ordinaire',da_date:'2026-02-24',buyer:'KAT',sapm_date:'2026-02-24',obj:'TAPIS DE SOURIS BRANDES CICN',supplier:'ORIGIN7',amount:1239000,bc:'1455',bc_sig:'2026-02-26',cloture:true,status:'Clôturé'},
        {n:111,eb_date:'2026-02-23',rec_djmg:'2026-02-24',rec_sapm:'2026-02-24',eb:'3452',da:'3461',type:'Achat ordinaire',da_date:'2026-02-24',buyer:'KAT',sapm_date:'2026-02-24',obj:'MATERIELS INFORMATIQUES eGOUV',supplier:'NC CONSULTING',amount:4326765,bc:'1450',bc_sig:'2026-02-25',cloture:true,status:'Clôturé'},
        {n:112,eb_date:'2026-02-23',rec_djmg:'2026-02-24',rec_sapm:'2026-02-24',eb:'3448',da:'3466',type:'Achat ordinaire',da_date:'2026-02-24',buyer:'GWL',sapm_date:'2026-02-24',obj:'OFFRE ANNUELLE SIKA FINANCE',supplier:'SIKA FINANCE',amount:17700000,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:113,eb_date:'2026-02-23',rec_djmg:'2026-02-24',rec_sapm:'2026-02-24',eb:'3449',da:'3468',type:'Achat ordinaire',da_date:'2026-02-24',buyer:'GWL',sapm_date:'2026-02-24',obj:'COUVERTURE MAGAZINE SIKA FINANCE Q3',supplier:'SIKA FINANCE',amount:7670000,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:114,eb_date:'2026-02-23',rec_djmg:'2026-02-24',rec_sapm:'2026-02-24',eb:'3455',da:'3467',type:'Achat ordinaire',da_date:'2026-02-24',buyer:'KAT',sapm_date:'2026-02-25',obj:'VISITE TECHNIQUE HYUNDAI CRETA',supplier:'ADAMA BATILI',amount:142600,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:115,eb_date:'2026-02-20',rec_djmg:'2026-02-24',rec_sapm:'2026-02-24',eb:'3441',da:'3469',type:'Achat ordinaire',da_date:'2026-02-25',buyer:'KAT',sapm_date:'2026-02-25',obj:'FOURNITURE STORE SITE ANNEXE',supplier:'LINEA',amount:2265600,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:116,eb_date:'2026-02-25',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3470',da:'3487',type:'Achat ordinaire',da_date:'2026-02-27',buyer:'KAT',sapm_date:'2026-02-27',obj:'DENREES ALIMENTAIRES CAREME RAMADAN',supplier:'SUNRISE AFRIQUE DISTRIBUTION',amount:16896000,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:117,eb_date:'2026-02-25',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3471',da:'3486',type:'Achat ordinaire',da_date:'2026-02-27',buyer:'KAT',sapm_date:'2026-02-27',obj:'ASSISTANCE FISCALE CABINET EY',supplier:'EY',amount:23600000,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:118,eb_date:'2026-02-24',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3462',da:'3485',type:'Achat ordinaire',da_date:'2026-02-27',buyer:'GWL',sapm_date:'2026-02-27',obj:'TRAVAUX MENUISERIE ALUMINIUM',supplier:'FATMAR VITRERIE',amount:120000,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:119,eb_date:'2026-02-26',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3483',da:'3501',type:'Achat ordinaire',da_date:'2026-02-27',buyer:'KAT',sapm_date:null,obj:'COUVERTURE MEDIATIQUE CONFERENCE BARCELONE',supplier:'L ATELIER DE LUMIERE',amount:0,bc:null,bc_sig:null,cloture:false,status:'En cours'},
        {n:120,eb_date:'2026-02-26',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3476',da:null,type:'Achat ordinaire',da_date:null,buyer:'GWL',sapm_date:null,obj:'EB EN ATTENTE',supplier:'',amount:0,bc:null,bc_sig:null,cloture:false,status:'En cours'},
        {n:121,eb_date:'2026-02-26',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3475',da:null,type:'Achat ordinaire',da_date:null,buyer:'GWL',sapm_date:null,obj:'EB EN ATTENTE',supplier:'',amount:0,bc:null,bc_sig:null,cloture:false,status:'En cours'},
        {n:122,eb_date:'2026-02-26',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3477',da:null,type:'Achat ordinaire',da_date:null,buyer:'GWL',sapm_date:null,obj:'EB EN ATTENTE',supplier:'',amount:0,bc:null,bc_sig:null,cloture:false,status:'En cours'},
        {n:123,eb_date:'2026-02-26',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3479',da:'3495',type:'Achat ordinaire',da_date:'2026-02-27',buyer:'KAT',sapm_date:null,obj:'FILMS VILLAGES CONNECTES PLIKE-TOTOKRO',supplier:'TOMORROW',amount:0,bc:null,bc_sig:null,cloture:false,status:'En cours'},
        {n:124,eb_date:'2026-02-26',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3478',da:'3497',type:'Achat ordinaire',da_date:'2026-02-27',buyer:'KAT',sapm_date:null,obj:'FILMS VILLAGES CONNECTES UMBRELLA',supplier:'TOMORROW',amount:0,bc:null,bc_sig:null,cloture:false,status:'En cours'},
        {n:125,eb_date:'2026-02-26',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3482',da:'3499',type:'Achat ordinaire',da_date:'2026-02-27',buyer:'KAT',sapm_date:'2026-02-27',obj:'SUPPORT DE COMMUNICATION',supplier:'ORIGIN7',amount:2094500,bc:null,bc_sig:null,cloture:false,status:'Traité'},
        {n:126,eb_date:'2026-02-27',rec_djmg:'2026-02-27',rec_sapm:'2026-02-27',eb:'3488',da:'3488',type:'Décaissement',da_date:'2026-02-27',buyer:'YAO',sapm_date:'2026-02-27',obj:'ACHAT EAU MINERALE',supplier:'S2P',amount:249600,bc:null,bc_sig:null,cloture:true,status:'Traité'},
      ];

      function daysBetween(a: string | null, b: string | null): number | null {
        if (!a || !b) return null;
        const da = new Date(a), db = new Date(b);
        return Math.round((db.getTime() - da.getTime()) / 86400000);
      }

      function mapStatus(s: string): string {
        if (s === 'Clôturé') return 'completed';
        if (s === 'Rejeté' || s === 'Annulé') return 'cancelled';
        if (s === 'Traité') return 'on_track';
        return 'on_track';
      }

      function determineStep(r: typeof dsisRows[0]): string {
        if (r.status === 'Rejeté' || r.status === 'Annulé') return 'DA';
        if (r.bc && r.cloture) return 'PAY';
        if (r.bc) return 'BC';
        if (r.da) return 'DA';
        if (r.sapm_date) return 'AFF';
        if (r.rec_sapm) return 'REC_SAPM';
        if (r.rec_djmg) return 'REC_DJMG';
        return 'EB';
      }

      const p2pRows = dsisRows.filter(r => r.eb).map(r => ({
        reference: `DA-${r.da || r.eb}`,
        eb_number: r.eb,
        eb_emission_date: r.eb_date,
        eb_reception_djmg_date: r.rec_djmg,
        eb_reception_sapm_date: r.rec_sapm,
        eb_affectation_acheteur_date: r.sapm_date || r.rec_sapm,
        acheteur: r.buyer,
        type_achat: r.type,
        supplier_name: r.supplier || 'N/A',
        description: r.obj,
        amount: r.amount,
        bc_number: r.bc,
        bc_signature_date: r.bc_sig,
        eb_cloture: r.cloture,
        start_date: r.eb_date,
        current_step: determineStep(r),
        status: mapStatus(r.status),
        responsible_direction: 'DSIS',
        sla_compliance: r.cloture ? 100 : r.status === 'Rejeté' || r.status === 'Annulé' ? 0 : 70,
        step_dates: {
          EB: r.eb_date,
          REC_DJMG: r.rec_djmg,
          REC_SAPM: r.rec_sapm,
          AFF: r.sapm_date || r.rec_sapm,
          DA: r.da_date,
          BC: r.bc ? (r.bc_sig || r.da_date) : null,
        },
        actual_days: {
          EB: daysBetween(r.eb_date, r.rec_djmg),
          REC_DJMG: daysBetween(r.rec_djmg, r.rec_sapm),
          REC_SAPM: daysBetween(r.rec_sapm, r.sapm_date || r.rec_sapm),
          AFF: daysBetween(r.sapm_date || r.rec_sapm, r.da_date),
          DA: r.bc ? daysBetween(r.da_date, r.bc_sig) : null,
        },
      }));

      const batchSize = 50;
      let p2pInserted = 0;
      for (let i = 0; i < p2pRows.length; i += batchSize) {
        const batch = p2pRows.slice(i, i + batchSize);
        const { error } = await supabase.from("p2p_timeline").insert(batch);
        if (error) console.error("P2P DSIS batch error:", error);
        else p2pInserted += batch.length;
      }
      results.p2pDsis = { inserted: p2pInserted };
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("seed-real-data error:", err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders });
  }
});
