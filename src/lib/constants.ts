import type { NavItem } from '@/types';

export const NAV_ITEMS: NavItem[] = [
  { id: 'accueil', label: 'Accueil', icon: 'Home', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'gouvernance', label: 'Gouvernance', icon: 'Building2', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'finance', label: 'Finance', icon: 'BarChart3', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'operationnel', label: 'Opérationnel', icon: 'Network', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'rh', label: 'Ressources Hum.', icon: 'Users', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'risque', label: 'Appétence Risque', icon: 'ShieldAlert', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'pta', label: 'Plan Travail Ann.', icon: 'ClipboardList', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'cartographie', label: 'Cartographie', icon: 'Map', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'projets', label: 'Projets GIP', icon: 'FolderKanban', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'plan_strategique', label: 'Plan Strat. 2030', icon: 'Target', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'ged', label: 'GED', icon: 'FileText', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'audit', label: 'Audit & Conformité', icon: 'ClipboardCheck', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'ia_suta', label: 'Assistant IA', icon: 'Bot', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'historique_decisions', label: 'Historique Décisions', icon: 'History', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'processus_p2p', label: 'Processus P2P', icon: 'Workflow', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'faq', label: 'FAQ & Aide', icon: 'HelpCircle', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'notifications', label: 'Notifications', icon: 'Bell', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'document_studio', label: 'Document Studio', icon: 'FileOutput', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'knowledge_hub', label: 'Knowledge Hub', icon: 'BookOpen', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'dashboard_multi', label: 'Dashboard Multi', icon: 'LayoutDashboard', allowedRoles: ['dg', 'pmo', 'admin'] },
  { id: 'api_manager', label: 'API Manager', icon: 'Plug', allowedRoles: ['admin'] },
  { id: 'architecture', label: 'Architecture', icon: 'Layers', allowedRoles: ['admin'] },
  { id: 'parametres', label: 'Paramètres', icon: 'SlidersHorizontal', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'analyse_regionale', label: 'Analyse Régionale', icon: 'MapPin', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'synthese_dg', label: 'Synthèse DG', icon: 'Crown', allowedRoles: ['dg', 'admin'] },
  { id: 'alertes_strategiques', label: 'Alertes Stratégiques', icon: 'Siren', allowedRoles: ['dg', 'pmo', 'admin'] },
  { id: 'report_center', label: 'Centre Rapports', icon: 'FileBarChart', allowedRoles: ['dg', 'pmo', 'ct', 'admin'] },
  { id: 'data_dictionary', label: 'Dictionnaire Data', icon: 'Database', allowedRoles: ['admin', 'pmo'] },
  { id: 'admin', label: 'Administration', icon: 'Settings', allowedRoles: ['admin'] },
];

export const DIRECTIONS = ['DDG', 'DFC', 'DDIR', 'DSIS', 'DTDI', 'DRHC', 'DJMG', 'PMO'] as const;

export const YEARS = [2022, 2023, 2024, 2025, 2026] as const;

export const QUARTERS = [
  { value: 1, label: 'T1' },
  { value: 2, label: 'T2' },
  { value: 3, label: 'T3' },
  { value: 4, label: 'T4' },
] as const;

export const MONTHS = [
  { value: 1, label: 'Janvier' },
  { value: 2, label: 'Février' },
  { value: 3, label: 'Mars' },
  { value: 4, label: 'Avril' },
  { value: 5, label: 'Mai' },
  { value: 6, label: 'Juin' },
  { value: 7, label: 'Juillet' },
  { value: 8, label: 'Août' },
  { value: 9, label: 'Septembre' },
  { value: 10, label: 'Octobre' },
  { value: 11, label: 'Novembre' },
  { value: 12, label: 'Décembre' },
] as const;

export const DIRECTION_MAP: Record<string, string> = {
  'DDG': 'Direction Générale',
  'DDIR': 'Direction Développement des Infrastructures et RNHD',
  'DDFC': 'Direction Finance et Comptabilité',
  'DFC': 'Direction Finance et Comptabilité',
  'DSIS': 'Direction Solutions et Intégration des Services',
  'DTDI': 'Direction Transformation Digitale et Innovation',
  'DRHC': 'Direction Ressources Humaines et Communication',
  'DRH': 'Direction Ressources Humaines et Communication',
  'DJMG': 'Direction Juridique et Moyens Généraux',
  'PMO': 'Project Management Office',
};

export const DIRECTION_MAP_REVERSE: Record<string, string> = Object.fromEntries(
  Object.entries(DIRECTION_MAP).map(([k, v]) => [v, k])
);

export const REGIONS = [
  'Abidjan', 'Yamoussoukro', 'Bouaké', 'San-Pédro',
  'Daloa', 'Korhogo', 'Man', 'Gagnoa',
  'Abengourou', 'Divo', 'Séguéla', 'Bondoukou',
] as const;

export const LOWER_IS_BETTER_PREFIXES = [
  'RIS_', 'GOV_18', 'GOV_19', 'GOV_20',
  'FIN_02', 'FIN_07', 'RH_01', 'RH_07',
];

/** Année de référence métier — toute donnée antérieure est exclue */
export const REFERENCE_YEAR = 2026;

/** Seuils de score radar pour le statut */
export const SCORE_THRESHOLDS = {
  CRITICAL: 20,
  WARNING: 40,
  GOOD: 70,
} as const;

/** Couleurs de statut (classes Tailwind) */
export const STATUS_COLORS = {
  green: 'text-emerald-600',
  orange: 'text-amber-500',
  red: 'text-red-600',
} as const;

/** SLA P2P par étape (en jours) */
export const P2P_SLA_DAYS: Record<string, number> = {
  besoin: 3,
  validation: 5,
  engagement: 7,
  commande: 10,
  facture: 15,
  paiement: 30,
} as const;

/** Timeout d'inactivité session (ms) */
export const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
