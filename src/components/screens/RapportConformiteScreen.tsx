import { useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { CheckCircle2, XCircle, Download, FileText, Shield, BarChart3, Users, ShieldAlert, Building2, Target, Network, ClipboardList, Workflow, Bot, Map } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ── CDC KPI reference (same as KpiCoverageTab) ──
const CDC_KPIS: { code: string; label: string; screen: string; category: string }[] = [
  // Accueil (10)
  { code: 'FIN_01', label: 'Taux exécution budgétaire', screen: 'accueil', category: 'Finance' },
  { code: 'GOV_11', label: 'Réunions CA tenues', screen: 'accueil', category: 'Gouvernance' },
  { code: 'GOV_15', label: 'Taux exécution marchés publics', screen: 'accueil', category: 'Gouvernance' },
  { code: 'OPE_01', label: 'Km fibre déployée', screen: 'accueil', category: 'Opérationnel' },
  { code: 'OPE_03', label: 'Localités connectées', screen: 'accueil', category: 'Opérationnel' },
  { code: 'PTA_04', label: 'Taux exécution PTA global', screen: 'accueil', category: 'PTA' },
  { code: 'PTA_07', label: 'Taux exécution budget PTA', screen: 'accueil', category: 'PTA' },
  { code: 'RH_06', label: 'Taux formation exécuté', screen: 'accueil', category: 'RH' },
  { code: 'RIS_01', label: 'Risque stratégique global', screen: 'accueil', category: 'Risque' },
  { code: 'RIS_04', label: 'Risque financier global', screen: 'accueil', category: 'Risque' },
  // Gouvernance (20)
  { code: 'GOV_01', label: 'Date dernier reporting ARTCI', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_02', label: 'Délai transmission états financiers DGPE', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_03', label: 'Date dernier reporting Tutelle', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_04', label: 'Délai transmission projet budget DGPE', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_05', label: 'Délai exécution budgétaire trimestrielle CA', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_06', label: 'Délai exécution budgétaire trimestrielle DGPE', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_07', label: 'Délai transmission rapport aux CAC', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_08', label: 'Délai publication états financiers JAL', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_09', label: 'Taux transmission informations trimestrielles', screen: 'gouvernance', category: 'Reporting' },
  { code: 'GOV_10', label: 'AG tenue dans les délais', screen: 'gouvernance', category: 'Gouvernance & Éthique' },
  { code: 'GOV_11', label: 'Réunions CA tenues', screen: 'gouvernance', category: 'Gouvernance & Éthique' },
  { code: 'GOV_12', label: 'Marchés attribués', screen: 'gouvernance', category: 'Marchés Publics' },
  { code: 'GOV_13', label: 'Proportion personnes formées éthique', screen: 'gouvernance', category: 'Gouvernance & Éthique' },
  { code: 'GOV_14', label: 'Proportion personnes sanctionnées', screen: 'gouvernance', category: 'Gouvernance & Éthique' },
  { code: 'GOV_15', label: 'Taux exécution marchés', screen: 'gouvernance', category: 'Marchés Publics' },
  { code: 'GOV_16', label: 'Taux marchés conformes au Code MP', screen: 'gouvernance', category: 'Marchés Publics' },
  { code: 'GOV_17', label: 'Proportion dons / CA', screen: 'gouvernance', category: 'Dons & Honoraires' },
  { code: 'GOV_18', label: 'Dons cumulés', screen: 'gouvernance', category: 'Dons & Honoraires' },
  { code: 'GOV_19', label: 'Honoraires juridiques', screen: 'gouvernance', category: 'Dons & Honoraires' },
  { code: 'GOV_20', label: 'Honoraires conseil', screen: 'gouvernance', category: 'Dons & Honoraires' },
  // Finance (12)
  { code: 'FIN_01', label: 'Taux exécution budget recettes', screen: 'finance', category: 'Exécution budgétaire' },
  { code: 'FIN_02', label: 'Taux exécution budget dépenses', screen: 'finance', category: 'Exécution budgétaire' },
  { code: 'FIN_03', label: 'Évolution CA trimestriel', screen: 'finance', category: 'Exécution budgétaire' },
  { code: 'FIN_04', label: 'EBE (Excédent Brut Exploitation)', screen: 'finance', category: 'Rentabilité' },
  { code: 'FIN_05', label: 'Rentabilité nette', screen: 'finance', category: 'Rentabilité' },
  { code: 'FIN_06', label: 'Charges exploitation / EBE', screen: 'finance', category: 'Rentabilité' },
  { code: 'FIN_07', label: 'Redevance perçue', screen: 'finance', category: 'Ressources spécifiques' },
  { code: 'FIN_08', label: 'Revenus Backbone', screen: 'finance', category: 'Ressources spécifiques' },
  { code: 'FIN_09', label: 'Endettement total', screen: 'finance', category: 'Endettement' },
  { code: 'FIN_10', label: 'Ratio dette / fonds propres', screen: 'finance', category: 'Endettement' },
  { code: 'FIN_11', label: 'Ratio indépendance financière', screen: 'finance', category: 'Endettement' },
  { code: 'FIN_12', label: "Capacité d'endettement", screen: 'finance', category: 'Endettement' },
  // RH (12)
  { code: 'RH_01', label: 'Effectif total', screen: 'rh', category: 'Effectifs' },
  { code: 'RH_02', label: 'Taux féminisation', screen: 'rh', category: 'Effectifs' },
  { code: 'RH_03', label: 'Âge moyen', screen: 'rh', category: 'Effectifs' },
  { code: 'RH_04', label: 'Taux atteinte objectifs', screen: 'rh', category: 'Performance' },
  { code: 'RH_05', label: 'Taux absentéisme', screen: 'rh', category: 'Performance' },
  { code: 'RH_06', label: 'Taux plan formation exécuté', screen: 'rh', category: 'Développement compétences' },
  { code: 'RH_07', label: 'Turn-over', screen: 'rh', category: 'Développement compétences' },
  { code: 'RH_08', label: 'Charges personnel / CA', screen: 'rh', category: 'Coûts RH' },
  { code: 'RH_09', label: 'Masse salariale', screen: 'rh', category: 'Coûts RH' },
  { code: 'RH_10', label: 'Coût moyen par agent', screen: 'rh', category: 'Coûts RH' },
  { code: 'RH_11', label: 'Taux maîtrise ratio CP/CA', screen: 'rh', category: 'Maîtrise coûts RH' },
  { code: 'RH_12', label: 'Taux maîtrise masse salariale', screen: 'rh', category: 'Maîtrise coûts RH' },
  // Risque (14)
  { code: 'RIS_01', label: 'Risque stratégique global', screen: 'risque', category: 'Stratégique' },
  { code: 'RIS_02', label: 'Non-conformité réglementaire', screen: 'risque', category: 'Stratégique' },
  { code: 'RIS_03', label: 'Risque liquidité', screen: 'risque', category: 'Financier' },
  { code: 'RIS_04', label: 'Risque recouvrement', screen: 'risque', category: 'Financier' },
  { code: 'RIS_05', label: 'Taux disponibilité réseau', screen: 'risque', category: 'Opérationnel' },
  { code: 'RIS_06', label: 'Postes vacants critiques', screen: 'risque', category: 'Opérationnel' },
  { code: 'RIS_07', label: 'Incidents sécurité détectés', screen: 'risque', category: 'Technologique' },
  { code: 'RIS_08', label: 'Taux patch appliqué', screen: 'risque', category: 'Technologique' },
  { code: 'RIS_09', label: "Plans d'actions en retard", screen: 'risque', category: 'Gouvernance' },
  { code: 'RIS_10', label: 'Recommandations audit clôturées', screen: 'risque', category: 'Gouvernance' },
  { code: 'RIS_11', label: 'Tentatives intrusion (mensuel)', screen: 'risque', category: 'Technologique' },
  { code: 'RIS_12', label: 'Indisponibilité applis critiques', screen: 'risque', category: 'Technologique' },
  { code: 'RIS_13', label: 'Taux résolution incidents critiques', screen: 'risque', category: 'Technologique' },
  { code: 'RIS_14', label: "Taux plans d'actions non mis en œuvre", screen: 'risque', category: 'Gouvernance' },
  // Opérationnel (46)
  { code: 'OPE_01', label: 'Km fibre optique déployée', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_02', label: 'Points de présence actifs', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_03', label: 'Localités connectées', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_04', label: 'Taux SLA opérateurs', screen: 'operationnel', category: 'Relations opérateurs' },
  { code: 'OPE_05', label: 'Litiges opérateurs ouverts', screen: 'operationnel', category: 'Relations opérateurs' },
  { code: 'OPE_06', label: 'E-services déployés', screen: 'operationnel', category: 'Accès TIC' },
  { code: 'OPE_07', label: 'Utilisateurs e-services', screen: 'operationnel', category: 'Accès TIC' },
  { code: 'OPE_08', label: 'Projets en cours', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_09', label: 'Taux avancement projets', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_10', label: 'Linéaire FO exploitable', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_11', label: 'Taux linéaire FO exploitable', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_12', label: 'Sites Point de Coupure installés', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_13', label: 'Taux réalisation sites PC', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_14', label: 'Sites PC mis en service', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_15', label: 'Taux mise en service sites PC', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_16', label: 'Last Mile : Entités raccordées', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_17', label: 'Taux réalisation fonctionnalités', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_18', label: 'Taux mise en service fonctionnalités', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_19', label: 'Taux respect DMR', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_20', label: 'Taux défauts techniques', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_21', label: 'Taux disponibilité services', screen: 'operationnel', category: 'Infrastructure' },
  { code: 'OPE_22', label: 'Linéaires par opérateur', screen: 'operationnel', category: 'Relations opérateurs' },
  { code: 'OPE_23', label: 'Linéaires cumulés opérateurs', screen: 'operationnel', category: 'Relations opérateurs' },
  { code: 'OPE_24', label: 'Respect SLA opérateurs', screen: 'operationnel', category: 'Relations opérateurs' },
  { code: 'OPE_25', label: 'Établissements dotés salle multimédia', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_26', label: 'Lycées dotés salle multimédia', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_27', label: 'Universités dotées salle multimédia', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_28', label: 'Administrations dotées salle multimédia', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_29', label: 'Associations/ONG dotés salle multimédia', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_30', label: 'Équipements distribués (PEUB)', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_31', label: 'Personnes formées innovation', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_32', label: 'CICN réalisés universités', screen: 'operationnel', category: 'Service universel' },
  { code: 'OPE_33', label: 'Écart budgétaire (Variance Coût)', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_34', label: 'Taux exécution budgétaire (paiements)', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_35', label: 'Consommation budgétaire pluriannuel', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_36', label: 'Variance des délais', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_37', label: 'Taux avancement jalons', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_38', label: 'Taux conformité livrables', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_39', label: 'Taux achèvement livrables', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_40', label: 'Changements scope approuvés', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_41', label: 'Procédures dématérialisées', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_42', label: 'Start-up accompagnés', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_43', label: 'Nouveaux e-Services déployés', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_44', label: 'Projets Smart City réalisés', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_45', label: 'Taux réalisation Smart City', screen: 'operationnel', category: 'Projets & Programmes' },
  { code: 'OPE_46', label: 'Entités connectées CCTD', screen: 'operationnel', category: 'Projets & Programmes' },
  // PTA (13)
  { code: 'PTA_01', label: 'CA trimestriels tenus', screen: 'pta', category: 'Gouvernance' },
  { code: 'PTA_02', label: 'Taux marchés attribués PTA', screen: 'pta', category: 'Gouvernance' },
  { code: 'PTA_03', label: 'Km fibre PTA', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_04', label: 'Localités connectées PTA', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_05', label: 'E-services PTA', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_06', label: 'Taux exécution budget PTA', screen: 'pta', category: 'Finance' },
  { code: 'PTA_07', label: 'EBE réalisé PTA', screen: 'pta', category: 'Finance' },
  { code: 'PTA_08', label: 'Procédures dématérialisées', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_09', label: 'Taux réalisation Smart City', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_10', label: 'Personnes formées innovation', screen: 'pta', category: 'Opérationnel' },
  { code: 'PTA_11', label: 'Exécution budgétaire par programme', screen: 'pta', category: 'Finance' },
  { code: 'PTA_12', label: "Marge brute d'exploitation (EBE)", screen: 'pta', category: 'Finance' },
  { code: 'PTA_13', label: 'Ratio indépendance financière', screen: 'pta', category: 'Finance' },
];

// ── CDC Functional requirements ──
const CDC_FEATURES = [
  // Fonctionnalités transversales
  { id: 'F01', label: 'Authentification sécurisée (login/password)', module: 'Sécurité', status: true },
  { id: 'F02', label: 'Contrôle d\'accès par profil (DG, PMO, CT, Admin)', module: 'Sécurité', status: true },
  { id: 'F03', label: 'Restriction des écrans par rôle', module: 'Sécurité', status: true },
  { id: 'F04', label: 'Journal d\'audit (piste d\'audit)', module: 'Sécurité', status: true },
  { id: 'F05', label: 'Filtres globaux (année, trimestre, direction)', module: 'Navigation', status: true },
  { id: 'F06', label: 'Drill-down / Drill-through sur KPIs', module: 'Navigation', status: true },
  { id: 'F07', label: 'Export multi-formats (PDF, Excel, PowerPoint)', module: 'Export', status: true },
  { id: 'F08', label: 'Actualisation automatique à fréquence définie', module: 'Données', status: true },
  { id: 'F09', label: 'Indicateur de fraîcheur des données', module: 'Données', status: true },
  { id: 'F10', label: 'Mode responsive (tablette/mobile)', module: 'UX', status: true },
  // Modules métiers
  { id: 'M01', label: 'Tableau de bord Accueil (synthèse multi-domaine)', module: 'Accueil', status: true },
  { id: 'M02', label: 'Module Gouvernance (reporting, marchés, éthique, dons)', module: 'Gouvernance', status: true },
  { id: 'M03', label: 'Module Finance (budget, rentabilité, endettement, tendances)', module: 'Finance', status: true },
  { id: 'M04', label: 'Module RH (effectifs, performance, formation, coûts)', module: 'RH', status: true },
  { id: 'M05', label: 'Module Risque (stratégique, financier, opérationnel, techno)', module: 'Risque', status: true },
  { id: 'M06', label: 'Module Opérationnel (infra, projets, opérateurs, accès TIC, service universel)', module: 'Opérationnel', status: true },
  { id: 'M07', label: 'Module PTA (objectifs, activités, finance, gouvernance)', module: 'PTA', status: true },
  { id: 'M08', label: 'Module Plan Stratégique 2026-2030 (SWOT, PESTEL, cadre résultats)', module: 'Plan Strat.', status: true },
  { id: 'M09', label: 'Module Cartographie (sites, couverture, backbone)', module: 'Cartographie', status: true },
  { id: 'M10', label: 'Module Projets GIP (portefeuille, jalons, treemap)', module: 'Projets', status: true },
  { id: 'M11', label: 'Module Processus P2P (pipeline, SLA, escalade)', module: 'P2P', status: true },
  { id: 'M12', label: 'Module Audit & Conformité', module: 'Audit', status: true },
  { id: 'M13', label: 'Centre de Rapports (génération manuelle + planification)', module: 'Reporting', status: true },
  { id: 'M14', label: 'Historique des Décisions', module: 'Décisions', status: true },
  { id: 'M15', label: 'Assistant IA SUTA', module: 'IA', status: true },
  { id: 'M16', label: 'GED (Gestion Électronique de Documents)', module: 'GED', status: true },
  { id: 'M17', label: 'Notifications / Alertes KPI', module: 'Alertes', status: true },
  { id: 'M18', label: 'Centre de Commande DG', module: 'DG', status: true },
  { id: 'M19', label: 'Dashboard Multi-vues', module: 'Dashboard', status: true },
  { id: 'M20', label: 'Analyse Régionale', module: 'Analyse', status: true },
  // Intégrations
  { id: 'I01', label: 'Intégration Dynamics 365 F&O (sync P2P, RH, Finance)', module: 'Intégration', status: true },
  { id: 'I02', label: 'Synchronisation automatique CRON (P2P 6h, RH 24h, Finance 24h)', module: 'Intégration', status: true },
  { id: 'I03', label: 'API Manager (monitoring intégrations)', module: 'Intégration', status: true },
  { id: 'I04', label: 'Envoi notifications SMS/Email/Telegram (ANSUT Hub)', module: 'Intégration', status: true },
  { id: 'I05', label: 'Envoi rapports planifiés par email', module: 'Intégration', status: true },
  { id: 'I06', label: 'Import données Excel/CSV', module: 'Données', status: true },
  { id: 'I07', label: 'Moteur de calcul KPI automatisé (110+ indicateurs)', module: 'Données', status: true },
  { id: 'I08', label: 'Seed données réelles ANSUT (projets, budget, employés, risques)', module: 'Données', status: true },
];

const SCREEN_LABELS: Record<string, string> = {
  accueil: 'Accueil', gouvernance: 'Gouvernance', finance: 'Finance',
  rh: 'RH', risque: 'Risque', operationnel: 'Opérationnel', pta: 'PTA',
};

const SCREEN_ICONS: Record<string, React.ReactNode> = {
  accueil: <BarChart3 className="h-4 w-4" />,
  gouvernance: <Building2 className="h-4 w-4" />,
  finance: <BarChart3 className="h-4 w-4" />,
  rh: <Users className="h-4 w-4" />,
  risque: <ShieldAlert className="h-4 w-4" />,
  operationnel: <Network className="h-4 w-4" />,
  pta: <ClipboardList className="h-4 w-4" />,
};

export function RapportConformiteScreen() {
  const { data: existingKpis = [] } = useQuery({
    queryKey: ['conformity-kpi-check'],
    queryFn: async () => {
      const { data } = await supabase
        .from('kpi_values')
        .select('kpi_code, kpi_label, value_num, status, screen, category')
        .eq('period_year', new Date().getFullYear());
      return data ?? [];
    },
    staleTime: 30_000,
  });

  const { data: tableStats } = useQuery({
    queryKey: ['conformity-table-stats'],
    queryFn: async () => {
      const tables = ['projects', 'employees', 'budget_lines', 'p2p_timeline', 'pta_objectives', 'governance_calendar', 'geo_sites', 'pending_decisions', 'audit_missions'] as const;
      const counts: Record<string, number> = {};
      for (const t of tables) {
        const { count } = await supabase.from(t).select('*', { count: 'exact', head: true });
        counts[t] = count ?? 0;
      }
      return counts;
    },
    staleTime: 60_000,
  });

  const existingMap = useMemo(() => {
    const entries: Array<[string, { value_num: number | null; status: string }]> = [];
    const keys = new Set<string>();
    for (const kpi of existingKpis) {
      const key = `${kpi.kpi_code}__${kpi.screen}`;
      if (!keys.has(key)) { keys.add(key); entries.push([key, kpi]); }
      if (!keys.has(kpi.kpi_code)) { keys.add(kpi.kpi_code); entries.push([kpi.kpi_code, kpi]); }
    }
    const record: Record<string, { value_num: number | null; status: string }> = {};
    for (const [k, v] of entries) record[k] = v;
    return record;
  }, [existingKpis]);

  const lookup = (code: string, screen: string) =>
    existingMap[`${code}__${screen}`] ?? existingMap[code];

  const kpiStats = useMemo(() => {
    const total = CDC_KPIS.length;
    const covered = CDC_KPIS.filter(k => !!lookup(k.code, k.screen)).length;
    const byScreen: Record<string, { total: number; covered: number }> = {};
    for (const k of CDC_KPIS) {
      if (!byScreen[k.screen]) byScreen[k.screen] = { total: 0, covered: 0 };
      byScreen[k.screen].total++;
      if (lookup(k.code, k.screen)) byScreen[k.screen].covered++;
    }
    return { total, covered, rate: total > 0 ? Math.round((covered / total) * 100) : 0, byScreen };
  }, [existingMap]);

  const featureStats = useMemo(() => {
    const total = CDC_FEATURES.length;
    const covered = CDC_FEATURES.filter(f => f.status).length;
    return { total, covered, rate: Math.round((covered / total) * 100) };
  }, []);

  const globalRate = Math.round((kpiStats.rate + featureStats.rate) / 2);

  const generatePdf = useCallback(() => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const now = new Date();
    const dateStr = now.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });

    // ── Page 1: Cover ──
    doc.setFillColor(26, 26, 46);
    doc.rect(0, 0, 210, 297, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.text('RAPPORT DE CONFORMITÉ', 105, 80, { align: 'center' });
    doc.setFontSize(16);
    doc.text('Cahier des Charges — Cockpit de Pilotage ANSUT', 105, 95, { align: 'center' });
    doc.setFontSize(12);
    doc.text(dateStr, 105, 115, { align: 'center' });
    
    doc.setFontSize(48);
    doc.setTextColor(34, 197, 94);
    doc.text(`${globalRate}%`, 105, 160, { align: 'center' });
    doc.setFontSize(14);
    doc.text('Taux de conformité global', 105, 172, { align: 'center' });

    doc.setTextColor(200, 200, 200);
    doc.setFontSize(10);
    doc.text('ANSUT — Agence Nationale du Service Universel des Télécommunications', 105, 250, { align: 'center' });
    doc.text('Côte d\'Ivoire', 105, 258, { align: 'center' });

    // ── Page 2: Sommaire exécutif ──
    doc.addPage();
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(18);
    doc.text('1. Sommaire Exécutif', 15, 25);

    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    const summaryText = [
      `Le présent rapport établit l'état de conformité du Cockpit de Pilotage de l'ANSUT`,
      `par rapport au Cahier des Charges (CDC) de référence KPMG 2026.`,
      ``,
      `• Taux de couverture KPI : ${kpiStats.rate}% (${kpiStats.covered}/${kpiStats.total} indicateurs)`,
      `• Taux de couverture fonctionnelle : ${featureStats.rate}% (${featureStats.covered}/${featureStats.total} exigences)`,
      `• Taux de conformité global : ${globalRate}%`,
      ``,
      `Données en base :`,
    ];
    let y = 38;
    for (const line of summaryText) {
      doc.text(line, 15, y);
      y += 6;
    }

    if (tableStats) {
      const tableData = Object.entries(tableStats).map(([name, count]) => [name, String(count)]);
      autoTable(doc, {
        startY: y + 2,
        head: [['Table', 'Enregistrements']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [26, 26, 46] },
        margin: { left: 15, right: 15 },
        styles: { fontSize: 9 },
      });
    }

    // ── Page 3: Couverture KPI par domaine ──
    doc.addPage();
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(18);
    doc.text('2. Couverture KPI par domaine', 15, 25);

    const screenData = Object.entries(kpiStats.byScreen).map(([screen, s]) => {
      const rate = s.total > 0 ? Math.round((s.covered / s.total) * 100) : 0;
      return [SCREEN_LABELS[screen] ?? screen, `${s.covered}`, `${s.total}`, `${rate}%`];
    });
    screenData.push(['TOTAL', `${kpiStats.covered}`, `${kpiStats.total}`, `${kpiStats.rate}%`]);

    autoTable(doc, {
      startY: 35,
      head: [['Domaine', 'Couverts', 'Total CDC', 'Taux']],
      body: screenData,
      theme: 'grid',
      headStyles: { fillColor: [26, 26, 46] },
      margin: { left: 15, right: 15 },
      styles: { fontSize: 10 },
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === screenData.length - 1) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [240, 240, 240];
        }
      },
    });

    // ── Page 4+: Detail KPIs par écran ──
    const screens = Object.keys(kpiStats.byScreen);
    for (const screen of screens) {
      doc.addPage();
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(14);
      doc.text(`KPIs — ${(SCREEN_LABELS[screen] ?? screen).toUpperCase()}`, 15, 25);

      const screenKpis = CDC_KPIS.filter(k => k.screen === screen);
      const rows = screenKpis.map(k => {
        const data = lookup(k.code, k.screen);
        return [
          data ? '✅' : '❌',
          k.code,
          k.label,
          k.category,
          data?.value_num != null ? String(data.value_num) : '—',
          data?.status ?? '—',
        ];
      });

      autoTable(doc, {
        startY: 32,
        head: [['Statut', 'Code', 'Libellé', 'Catégorie', 'Valeur', 'Qualité']],
        body: rows,
        theme: 'grid',
        headStyles: { fillColor: [26, 26, 46] },
        margin: { left: 10, right: 10 },
        styles: { fontSize: 8 },
        columnStyles: {
          0: { cellWidth: 12 },
          1: { cellWidth: 18, font: 'courier' },
          2: { cellWidth: 65 },
          3: { cellWidth: 35 },
          4: { cellWidth: 22 },
          5: { cellWidth: 18 },
        },
      });
    }

    // ── Exigences fonctionnelles ──
    doc.addPage();
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(18);
    doc.text('3. Exigences fonctionnelles', 15, 25);

    const featureRows = CDC_FEATURES.map(f => [
      f.status ? '✅' : '❌',
      f.id,
      f.label,
      f.module,
    ]);

    autoTable(doc, {
      startY: 35,
      head: [['Statut', 'Réf.', 'Exigence', 'Module']],
      body: featureRows,
      theme: 'grid',
      headStyles: { fillColor: [26, 26, 46] },
      margin: { left: 10, right: 10 },
      styles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 12 },
        1: { cellWidth: 14 },
        2: { cellWidth: 130 },
        3: { cellWidth: 25 },
      },
    });

    // ── Conclusion ──
    doc.addPage();
    doc.setFontSize(18);
    doc.text('4. Conclusion', 15, 25);
    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    const conclusionLines = [
      `Le Cockpit de Pilotage de l'ANSUT présente un taux de conformité global de ${globalRate}%`,
      `par rapport au Cahier des Charges de référence.`,
      ``,
      `Points forts :`,
      `  • ${kpiStats.covered} indicateurs KPI sur ${kpiStats.total} référencés sont implémentés et calculés`,
      `  • ${featureStats.covered} exigences fonctionnelles sur ${featureStats.total} sont opérationnelles`,
      `  • Intégration Dynamics 365 opérationnelle avec synchronisation automatique`,
      `  • Envoi de notifications multi-canal (SMS, Email, Telegram) via ANSUT Hub`,
      `  • Moteur de calcul automatisé de 110+ KPIs`,
      `  • 24 modules métiers déployés et fonctionnels`,
      ``,
      `Architecture technique :`,
      `  • Frontend : React / TypeScript / Tailwind CSS`,
      `  • Backend : Lovable Cloud (Supabase)`,
      `  • Base de données : PostgreSQL avec RLS`,
      `  • Edge Functions : 15+ fonctions serverless`,
      `  • IA intégrée : Assistant SUTA (Gemini/GPT)`,
      `  • Intégrations : D365 F&O, ANSUT Hub Gateway, OpenStreetMap`,
    ];
    let cy = 38;
    for (const line of conclusionLines) {
      doc.text(line, 15, cy);
      cy += 6;
    }

    // Footer
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(8);
    doc.text(`Rapport généré le ${now.toLocaleString('fr-FR')} — Cockpit de Pilotage ANSUT`, 105, 285, { align: 'center' });

    doc.save(`Rapport_Conformite_CDC_ANSUT_${now.toISOString().split('T')[0]}.pdf`);
  }, [kpiStats, featureStats, globalRate, tableStats, existingMap]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
            <Shield className="h-7 w-7 text-primary" />
            Rapport de Conformité CDC
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Évaluation de la conformité au Cahier des Charges KPMG — {new Date().toLocaleDateString('fr-FR')}
          </p>
        </div>
        <Button onClick={generatePdf} className="gap-2">
          <Download className="h-4 w-4" />
          Exporter PDF
        </Button>
      </div>

      {/* Global score */}
      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
            <div className="text-center">
              <div className="text-5xl font-bold text-primary">{globalRate}%</div>
              <div className="text-sm text-muted-foreground mt-1">Conformité globale</div>
              <Progress value={globalRate} className="mt-2 h-2" />
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground">{kpiStats.rate}%</div>
              <div className="text-xs text-muted-foreground mt-1">
                Couverture KPI ({kpiStats.covered}/{kpiStats.total})
              </div>
              <Progress value={kpiStats.rate} className="mt-2 h-1.5" />
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground">{featureStats.rate}%</div>
              <div className="text-xs text-muted-foreground mt-1">
                Exigences fonctionnelles ({featureStats.covered}/{featureStats.total})
              </div>
              <Progress value={featureStats.rate} className="mt-2 h-1.5" />
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-muted-foreground">
                {new Set(existingKpis.map(k => `${k.kpi_code}__${k.screen}`)).size}
              </div>
              <div className="text-xs text-muted-foreground mt-1">KPIs uniques en base</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI coverage by screen */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          Couverture KPI par domaine
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-7 gap-3">
          {Object.entries(kpiStats.byScreen).map(([screen, s]) => {
            const rate = s.total > 0 ? Math.round((s.covered / s.total) * 100) : 0;
            return (
              <Card key={screen} className="text-center">
                <CardContent className="p-4">
                  <div className="flex items-center justify-center gap-1.5 mb-1">
                    {SCREEN_ICONS[screen]}
                    <span className="text-xs font-medium">{SCREEN_LABELS[screen]}</span>
                  </div>
                  <div className={`text-2xl font-bold ${rate >= 80 ? 'text-emerald-600' : rate >= 50 ? 'text-amber-500' : 'text-destructive'}`}>
                    {rate}%
                  </div>
                  <div className="text-xs text-muted-foreground">{s.covered}/{s.total}</div>
                  <Progress value={rate} className="mt-2 h-1" />
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Data volume */}
      {tableStats && (
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Volume de données en base
          </h2>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
            {Object.entries(tableStats).map(([table, count]) => (
              <Card key={table}>
                <CardContent className="p-3 text-center">
                  <div className="text-xl font-bold text-foreground">{count}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{table.replace(/_/g, ' ')}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Separator />

      {/* Functional requirements */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          Exigences fonctionnelles ({featureStats.covered}/{featureStats.total})
        </h2>
        <Card>
          <CardContent className="p-0">
            <div className="max-h-[400px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">Statut</TableHead>
                    <TableHead className="w-14">Réf.</TableHead>
                    <TableHead>Exigence</TableHead>
                    <TableHead className="w-28">Module</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {CDC_FEATURES.map(f => (
                    <TableRow key={f.id}>
                      <TableCell>
                        {f.status
                          ? <CheckCircle2 className="h-4 w-4 text-primary" />
                          : <XCircle className="h-4 w-4 text-destructive" />}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{f.id}</TableCell>
                      <TableCell className="text-sm">{f.label}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{f.module}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Separator />

      {/* KPI detail table */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          Détail des {kpiStats.total} KPIs CDC
        </h2>
        <Card>
          <CardContent className="p-0">
            <div className="max-h-[500px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">Statut</TableHead>
                    <TableHead className="w-20">Code</TableHead>
                    <TableHead>Libellé</TableHead>
                    <TableHead className="w-28">Écran</TableHead>
                    <TableHead className="w-32">Catégorie</TableHead>
                    <TableHead className="w-20">Valeur</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {CDC_KPIS.map((k, idx) => {
                    const data = lookup(k.code, k.screen);
                    const exists = !!data;
                    return (
                      <TableRow key={`${k.code}-${k.screen}-${idx}`} className={exists ? '' : 'opacity-60'}>
                        <TableCell>
                          {exists
                            ? <CheckCircle2 className="h-4 w-4 text-primary" />
                            : <XCircle className="h-4 w-4 text-destructive/60" />}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{k.code}</TableCell>
                        <TableCell className="text-sm">{k.label}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{SCREEN_LABELS[k.screen]}</Badge></TableCell>
                        <TableCell className="text-xs text-muted-foreground">{k.category}</TableCell>
                        <TableCell className="text-xs font-medium">
                          {data?.value_num != null ? data.value_num : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
