import {
  Home, BarChart3, Users, ShieldAlert,
  Settings, FolderKanban, Workflow,
  Bot, ChevronRight, Building2, ClipboardList, Map, Target,
  FileText, ClipboardCheck, History, FileOutput, LayoutDashboard,
  MapPin, Crown, MonitorDot, Gauge, FileBarChart2, Network,
  SlidersHorizontal, Database, FileEdit, Crosshair,
} from 'lucide-react';
import type { ScreenId } from '@/types';

/* ── Icon map ─────────────────────────────────────────────────── */

export const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Home, BarChart3, Users, ShieldAlert,
  Settings, FolderKanban, Workflow,
  Bot, Building2, ClipboardList, Map, Target,
  FileText, ClipboardCheck, History, FileOutput, LayoutDashboard,
  MapPin, Crown, MonitorDot, Gauge, FileBarChart: FileBarChart2, Network,
  SlidersHorizontal, Database, FileEdit, Crosshair,
};

/* ── IA role subtitles per group ─────────────────────────────── */

export const IA_ROLE_SUBTITLES: Record<string, { label: string; icon: string }> = {
  '': { label: '', icon: '' },
  'Gouvernance': { label: 'Analyste · Prédit les dérives', icon: '📊' },
  'Pilotage': { label: 'Copilote · Guide l\'action prioritaire', icon: '🎯' },
  'Plus': { label: '', icon: '' },
};

/* ── Sidebar structure ────────────────────────────────────────── */

export interface NavGroup {
  label: string;
  items: { id: ScreenId; label: string; icon: string }[];
  collapsible?: boolean;
}

/** Primary items — always visible */
export const PRIMARY_ITEMS: { id: ScreenId; label: string; icon: string }[] = [
  { id: 'accueil', label: 'Cockpit', icon: 'Home' },
  { id: 'analyse_suta', label: 'Analyse SUTA', icon: 'Bot' },
  { id: 'actions_dg', label: 'Actions DG', icon: 'ClipboardCheck' },
  { id: 'projets', label: 'Projets', icon: 'FolderKanban' },
  { id: 'focus_projet', label: 'Focus Projet', icon: 'Crosshair' },
  { id: 'finance', label: 'Budget', icon: 'BarChart3' },
  { id: 'risque', label: 'Risques', icon: 'ShieldAlert' },
  { id: 'reseau_national', label: 'Réseau', icon: 'Network' },
  { id: 'historique_decisions', label: 'Décisions', icon: 'ClipboardCheck' },
  { id: 'processus_p2p', label: 'P2P Cockpit', icon: 'Workflow' },
  { id: 'ia_suta', label: 'IA Copilote', icon: 'Bot' },
];

/** Secondary items — in collapsible "Plus" group */
export const SECONDARY_ITEMS: { id: ScreenId; label: string; icon: string }[] = [
  { id: 'synthese_dg', label: 'Centre de Commande', icon: 'Crown' },
  { id: 'operationnel', label: 'Pilotage Opérationnel', icon: 'MonitorDot' },
  { id: 'gouvernance', label: 'Gouvernance', icon: 'Building2' },
  { id: 'rh', label: 'Ressources Humaines', icon: 'Users' },
  { id: 'pta', label: 'Plan Travail Annuel', icon: 'ClipboardList' },
  { id: 'cartographie', label: 'Cartographie', icon: 'Map' },
  { id: 'plan_strategique', label: 'Plan Strat. 2030', icon: 'Target' },
  { id: 'analyse_regionale', label: 'Analyse Régionale', icon: 'MapPin' },
  { id: 'ged', label: 'GED', icon: 'FileText' },
  { id: 'audit', label: 'Audit & Conformité', icon: 'ClipboardCheck' },
  { id: 'document_studio', label: 'Document Studio', icon: 'FileOutput' },
  { id: 'report_center', label: 'Centre Rapports', icon: 'FileBarChart' },
  { id: 'dashboard_multi', label: 'Dashboard Multi', icon: 'LayoutDashboard' },
  { id: 'rapport_conformite', label: 'Rapport Conformité', icon: 'Gauge' },
  { id: 'data_hub', label: 'Centre de Données', icon: 'Database' },
  { id: 'data_sources', label: 'Sources de Données', icon: 'Database' },
  { id: 'data_entry', label: 'Saisie de Données', icon: 'FileEdit' },
];

/** Bottom items — always visible */
export const BOTTOM_ITEMS: { id: ScreenId; label: string; icon: string }[] = [
  { id: 'parametres', label: 'Paramètres', icon: 'SlidersHorizontal' },
  { id: 'admin', label: 'Administration', icon: 'Settings' },
];

// Legacy compat: SIDEBAR_GROUPS (used by existing SideNavGroup)
export const SIDEBAR_GROUPS: NavGroup[] = [
  {
    label: '',
    items: PRIMARY_ITEMS,
  },
  {
    label: 'Plus',
    collapsible: true,
    items: SECONDARY_ITEMS,
  },
  {
    label: '',
    items: BOTTOM_ITEMS,
  },
];
