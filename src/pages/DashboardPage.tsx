import { lazy, Suspense, useEffect } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { DgSyntheseScreen as AccueilDgScreen } from '@/components/screens/DgSyntheseScreen';
import type { ScreenId } from '@/types';

// PERF-03/07: Lazy-load all non-default screens
const GouvernanceScreen = lazy(() => import('@/components/screens/GouvernanceScreen').then(m => ({ default: m.GouvernanceScreen })));
const FinanceScreen = lazy(() => import('@/components/screens/FinanceScreen').then(m => ({ default: m.FinanceScreen })));
const OperationnelScreen = lazy(() => import('@/components/screens/OperationnelScreen').then(m => ({ default: m.OperationnelScreen })));
const RhScreen = lazy(() => import('@/components/screens/RhScreen').then(m => ({ default: m.RhScreen })));
const RisqueScreen = lazy(() => import('@/components/screens/RisqueScreen').then(m => ({ default: m.RisqueScreen })));
const PtaScreen = lazy(() => import('@/components/screens/PtaScreen').then(m => ({ default: m.PtaScreen })));
const CartographieScreen = lazy(() => import('@/components/screens/CartographieScreen').then(m => ({ default: m.CartographieScreen })));
const ProjetsScreen = lazy(() => import('@/components/screens/ProjetsScreen').then(m => ({ default: m.ProjetsScreen })));
const PlanStrategiqueScreen = lazy(() => import('@/components/screens/PlanStrategiqueScreen').then(m => ({ default: m.PlanStrategiqueScreen })));
const GedScreen = lazy(() => import('@/components/screens/GedScreen').then(m => ({ default: m.GedScreen })));
const AuditScreen = lazy(() => import('@/components/screens/AuditScreen').then(m => ({ default: m.AuditScreen })));
const IaSutaScreen = lazy(() => import('@/components/screens/IaSutaScreen').then(m => ({ default: m.IaSutaScreen })));
const HistoriqueDecisionsScreen = lazy(() => import('@/components/screens/HistoriqueDecisionsScreen').then(m => ({ default: m.HistoriqueDecisionsScreen })));
const ProcessusP2PScreen = lazy(() => import('@/components/screens/ProcessusP2PScreen').then(m => ({ default: m.ProcessusP2PScreen })));
const FaqScreen = lazy(() => import('@/components/screens/FaqScreen').then(m => ({ default: m.FaqScreen })));
const AdminScreen = lazy(() => import('@/components/screens/AdminScreen').then(m => ({ default: m.AdminScreen })));
const NotificationsScreen = lazy(() => import('@/components/screens/NotificationsScreen').then(m => ({ default: m.NotificationsScreen })));
const DocumentStudioScreen = lazy(() => import('@/components/screens/DocumentStudioScreen').then(m => ({ default: m.DocumentStudioScreen })));
const KnowledgeHubScreen = lazy(() => import('@/components/screens/KnowledgeHubScreen').then(m => ({ default: m.KnowledgeHubScreen })));
const DashboardMultiScreen = lazy(() => import('@/components/screens/DashboardMultiScreen').then(m => ({ default: m.DashboardMultiScreen })));
const ApiManagerScreen = lazy(() => import('@/components/screens/ApiManagerScreen').then(m => ({ default: m.ApiManagerScreen })));
const ArchitectureScreen = lazy(() => import('@/components/screens/ArchitectureScreen').then(m => ({ default: m.ArchitectureScreen })));
const ParametresScreen = lazy(() => import('@/components/screens/ParametresScreen').then(m => ({ default: m.ParametresScreen })));
const AnalyseRegionaleScreen = lazy(() => import('@/components/screens/AnalyseRegionaleScreen').then(m => ({ default: m.AnalyseRegionaleScreen })));
const DgSyntheseScreen = lazy(() => import('@/components/screens/DgSyntheseScreen').then(m => ({ default: m.DgSyntheseScreen })));
const AlertesStrategiquesScreen = lazy(() => import('@/components/screens/AlertesStrategiquesScreen').then(m => ({ default: m.AlertesStrategiquesScreen })));
const ReportCenterScreen = lazy(() => import('@/components/screens/ReportCenterScreen').then(m => ({ default: m.ReportCenterScreen })));
const DataDictionaryScreen = lazy(() => import('@/components/screens/DataDictionaryScreen').then(m => ({ default: m.DataDictionaryScreen })));
const RapportConformiteScreen = lazy(() => import('@/components/screens/RapportConformiteScreen').then(m => ({ default: m.RapportConformiteScreen })));
const ReseauNationalScreen = lazy(() => import('@/components/screens/ReseauNationalScreen').then(m => ({ default: m.ReseauNationalScreen })));
const DataSourcesScreen = lazy(() => import('@/components/screens/DataSourcesScreen').then(m => ({ default: m.DataSourcesScreen })));
const DataEntryScreen = lazy(() => import('@/components/screens/DataEntryScreen').then(m => ({ default: m.DataEntryScreen })));
const AnalyseSutaScreen = lazy(() => import('@/components/screens/AnalyseSutaScreen').then(m => ({ default: m.AnalyseSutaScreen })));
const ActionsDgScreen = lazy(() => import('@/components/screens/ActionsDgScreen').then(m => ({ default: m.ActionsDgScreen })));
const DataHubScreen = lazy(() => import('@/components/screens/DataHubScreen').then(m => ({ default: m.DataHubScreen })));
const FocusProjetScreen = lazy(() => import('@/components/screens/FocusProjetScreen').then(m => ({ default: m.FocusProjetScreen })));

const SCREEN_MAP: Record<ScreenId, React.ComponentType> = {
  accueil: AccueilDgScreen,
  gouvernance: GouvernanceScreen,
  finance: FinanceScreen,
  operationnel: OperationnelScreen,
  rh: RhScreen,
  risque: RisqueScreen,
  pta: PtaScreen,
  cartographie: CartographieScreen,
  projets: ProjetsScreen,
  plan_strategique: PlanStrategiqueScreen,
  ged: GedScreen,
  audit: AuditScreen,
  ia_suta: IaSutaScreen,
  historique_decisions: HistoriqueDecisionsScreen,
  processus_p2p: ProcessusP2PScreen,
  faq: FaqScreen,
  admin: AdminScreen,
  notifications: NotificationsScreen,
  document_studio: DocumentStudioScreen,
  knowledge_hub: KnowledgeHubScreen,
  dashboard_multi: DashboardMultiScreen,
  api_manager: ApiManagerScreen,
  architecture: ArchitectureScreen,
  parametres: ParametresScreen,
  analyse_regionale: AnalyseRegionaleScreen,
  synthese_dg: DgSyntheseScreen,
  alertes_strategiques: AlertesStrategiquesScreen,
  report_center: ReportCenterScreen,
  data_dictionary: DataDictionaryScreen,
  rapport_conformite: RapportConformiteScreen,
  reseau_national: ReseauNationalScreen,
  data_sources: DataSourcesScreen,
  data_entry: DataEntryScreen,
  analyse_suta: AnalyseSutaScreen,
  actions_dg: ActionsDgScreen,
  data_hub: DataHubScreen,
  focus_projet: FocusProjetScreen,
};

function ScreenFallback() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

const DashboardPage = () => {
  const { activeScreen } = useAppStore();
  const ActiveScreenComponent = SCREEN_MAP[activeScreen] ?? AccueilDgScreen;

  // PERF: Prefetch frequently used screens after initial render
  useEffect(() => {
    const timer = setTimeout(() => {
      import('@/components/screens/FinanceScreen');
      import('@/components/screens/ProjetsScreen');
      import('@/components/screens/RisqueScreen');
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AppShell>
      <ErrorBoundary fallbackTitle={`Erreur dans le module "${activeScreen}"`}>
        <Suspense fallback={<ScreenFallback />}>
          <ActiveScreenComponent />
        </Suspense>
      </ErrorBoundary>
    </AppShell>
  );
};

export default DashboardPage;
