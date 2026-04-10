import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Target, FileText, FolderKanban, Users, Shield, Calendar, BarChart3, Wallet, ShoppingCart, ClipboardList } from 'lucide-react';
import { StrategicDataTab } from './StrategicDataTab';
import { DecisionsDataTab } from './DecisionsDataTab';
import { ProjectsDataTab } from './ProjectsDataTab';
import { EmployeesDataTab } from './EmployeesDataTab';
import { RisksDataTab } from './RisksDataTab';
import { GovernanceDataTab } from './GovernanceDataTab';
import { KpiValuesDataTab } from './KpiValuesDataTab';
import { BudgetLinesDataTab } from './BudgetLinesDataTab';
import { P2PDataTab } from './P2PDataTab';
import { PtaDataTab } from './PtaDataTab';

export function AdminDataManager() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Gérez les données de référence du cockpit. Les modifications sont effectives immédiatement.
      </p>
      <Tabs defaultValue="strategic" className="space-y-4">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="strategic" className="gap-1.5 text-xs">
            <Target className="h-3.5 w-3.5" /> Plan Stratégique
          </TabsTrigger>
          <TabsTrigger value="decisions" className="gap-1.5 text-xs">
            <FileText className="h-3.5 w-3.5" /> Décisions
          </TabsTrigger>
          <TabsTrigger value="projects" className="gap-1.5 text-xs">
            <FolderKanban className="h-3.5 w-3.5" /> Projets
          </TabsTrigger>
          <TabsTrigger value="employees" className="gap-1.5 text-xs">
            <Users className="h-3.5 w-3.5" /> RH & Employés
          </TabsTrigger>
          <TabsTrigger value="risks" className="gap-1.5 text-xs">
            <Shield className="h-3.5 w-3.5" /> Risques
          </TabsTrigger>
          <TabsTrigger value="governance" className="gap-1.5 text-xs">
            <Calendar className="h-3.5 w-3.5" /> Gouvernance
          </TabsTrigger>
          <TabsTrigger value="kpis" className="gap-1.5 text-xs">
            <BarChart3 className="h-3.5 w-3.5" /> KPIs
          </TabsTrigger>
          <TabsTrigger value="budget" className="gap-1.5 text-xs">
            <Wallet className="h-3.5 w-3.5" /> Budget
          </TabsTrigger>
          <TabsTrigger value="p2p" className="gap-1.5 text-xs">
            <ShoppingCart className="h-3.5 w-3.5" /> P2P
          </TabsTrigger>
          <TabsTrigger value="pta" className="gap-1.5 text-xs">
            <ClipboardList className="h-3.5 w-3.5" /> PTA
          </TabsTrigger>
        </TabsList>

        <TabsContent value="strategic"><StrategicDataTab /></TabsContent>
        <TabsContent value="decisions"><DecisionsDataTab /></TabsContent>
        <TabsContent value="projects"><ProjectsDataTab /></TabsContent>
        <TabsContent value="employees"><EmployeesDataTab /></TabsContent>
        <TabsContent value="risks"><RisksDataTab /></TabsContent>
        <TabsContent value="governance"><GovernanceDataTab /></TabsContent>
        <TabsContent value="kpis"><KpiValuesDataTab /></TabsContent>
        <TabsContent value="budget"><BudgetLinesDataTab /></TabsContent>
        <TabsContent value="p2p"><P2PDataTab /></TabsContent>
        <TabsContent value="pta"><PtaDataTab /></TabsContent>
      </Tabs>
    </div>
  );
}
