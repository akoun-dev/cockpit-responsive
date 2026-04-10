export type UserRole = 'dg' | 'pmo' | 'ct' | 'admin';

export type ScreenId =
  | 'accueil'
  | 'gouvernance'
  | 'finance'
  | 'operationnel'
  | 'rh'
  | 'risque'
  | 'pta'
  | 'cartographie'
  | 'projets'
  | 'plan_strategique'
  | 'ged'
  | 'audit'
  | 'ia_suta'
  | 'historique_decisions'
  | 'processus_p2p'
  | 'faq'
  | 'admin'
  | 'notifications'
  | 'document_studio'
  | 'knowledge_hub'
  | 'dashboard_multi'
  | 'api_manager'
  | 'architecture'
  | 'parametres'
  | 'analyse_regionale'
  | 'synthese_dg'
  | 'alertes_strategiques'
  | 'report_center'
  | 'data_dictionary'
  | 'rapport_conformite'
  | 'reseau_national'
  | 'data_sources'
  | 'data_entry'
  | 'analyse_suta'
  | 'actions_dg'
  | 'data_hub'
  | 'focus_projet';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  direction: string | null;
  screensAccess: ScreenId[];
  createdAt: string;
}

export type KpiStatus = 'green' | 'orange' | 'red' | 'neutral';
export type KpiUnit = '%' | 'FCFA' | 'km' | 'jours' | '' | string;

export interface KpiValue {
  id: string;
  screen: ScreenId;
  category: string;
  kpiCode: string;
  kpiLabel: string;
  valueNum: number | null;
  valueText: string | null;
  unit: KpiUnit;
  targetNum: number | null;
  targetText: string | null;
  periodYear: number;
  periodQuarter: number | null;
  periodMonth: number | null;
  direction: string | null;
  status: KpiStatus;
  source: string | null;
  updatedAt: string;
  updatedBy: string | null;
  notes: string | null;
}

export interface GlobalFilters {
  year: number | null;
  quarter: number | null;
  month: number | null;
  startDate: string | null;
  endDate: string | null;
  direction: string | null;
  region: string | null;
  project: string | null;
}

export type AlertType =
  | 'seuil_depasse'
  | 'valeur_manquante'
  | 'echeance_proche'
  | 'tendance_negative'
  | 'red_status'
  | 'decision_status';

export interface KpiAlert {
  id: string;
  kpiCode: string;
  kpiLabel: string;
  alertType: AlertType;
  message: string;
  isRead: boolean;
  createdAt: string;
  targetProfile: UserRole;
}

export interface NavItem {
  id: ScreenId;
  label: string;
  icon: string;
  allowedRoles: UserRole[];
}
