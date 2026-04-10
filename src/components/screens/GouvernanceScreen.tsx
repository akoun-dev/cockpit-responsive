import { useMemo, useState } from 'react';
import { DraggableModuleGrid } from '@/components/kpi/DraggableModuleGrid';
import { ExportButtons } from '@/components/layout/ExportButtons';
import { ModuleInsightPanel } from '@/components/layout/ModuleInsightPanel';
import { useKpiData } from '@/hooks/useKpiData';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { GovReportingTab } from './tabs/GovReportingTab';
import { GovEthiqueTab } from './tabs/GovEthiqueTab';
import { GovDonsTab } from './tabs/GovDonsTab';
import { GovMarchesTab } from './tabs/GovMarchesTab';
import { GovRatiosTab } from './tabs/GovRatiosTab';
import { GovCalendrierTab } from './tabs/GovCalendrierTab';
import { GovP2PTab } from './tabs/GovP2PTab';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';
import { Building2, FileBarChart2, Users2, ShieldCheck, CheckCircle2, AlertTriangle, Clock, PanelRight, PanelRightClose } from 'lucide-react';
import { Button } from '@/components/ui/button';


export function GouvernanceScreen() {
  const { data } = useKpiData({ screen: 'gouvernance' });
  const [showInsight, setShowInsight] = useState(false);

  const { data: calendarStats } = useQuery({
    queryKey: ['gov-calendar-stats'],
    queryFn: async () => {
      const { data, error } = await supabase.from('governance_calendar').select('status');
      if (error) throw error;
      const total = data.length;
      const done = data.filter(e => e.status === 'completed').length;
      const overdue = data.filter(e => e.status === 'overdue').length;
      const pending = data.filter(e => e.status === 'pending').length;
      return { total, done, overdue, pending, score: total > 0 ? Math.round((done / total) * 100) : 0 };
    },
  });

  const { data: ratios } = useQuery({
    queryKey: ['gov-ratios-compliance'],
    queryFn: async () => {
      const { data, error } = await supabase.from('governance_ratios').select('status');
      if (error) throw error;
      const total = data.length;
      const compliant = data.filter(r => r.status === 'compliant').length;
      return { total, compliant, nonCompliant: total - compliant, score: total > 0 ? Math.round((compliant / total) * 100) : 0 };
    },
  });

  const score = useMemo(() => {
    const calScore = calendarStats?.score ?? 50;
    const ratScore = ratios?.score ?? 50;
    return Math.round((calScore + ratScore) / 2);
  }, [calendarStats, ratios]);

  const alerts = useMemo(() => {
    const a: { text: string; severity: 'critical' | 'warning' | 'info' }[] = [];
    if ((calendarStats?.overdue ?? 0) > 0) a.push({ text: `${calendarStats!.overdue} échéance(s) en retard`, severity: 'critical' });
    if ((ratios?.nonCompliant ?? 0) > 0) a.push({ text: `${ratios!.nonCompliant} ratio(s) non conformes`, severity: 'warning' });
    return a;
  }, [calendarStats, ratios]);

  const aiContext = `Score gouvernance: ${score}%, ${calendarStats?.done ?? 0}/${calendarStats?.total ?? 0} échéances réalisées, ${calendarStats?.overdue ?? 0} en retard, ${ratios?.compliant ?? 0}/${ratios?.total ?? 0} ratios conformes`;

  return (
    <div className="space-y-4">
      <ModuleCockpitHeader
        moduleId="gouvernance"
        moduleLabel="Gouvernance Opérationnelle"
        moduleDescription="Conformité réglementaire, ratios OHADA, calendrier institutionnel et cycle P2P."
        moduleIcon={<Building2 className="h-5 w-5 text-primary" />}
        moduleSummary="Ratios OHADA · Calendrier · Cycle P2P · Éthique"
        gradient="var(--gradient-gouvernance)"
        score={score}
        alerts={alerts}
      >
        <div className="flex items-center gap-2">
          {data && <ExportButtons data={data} screenLabel="Gouvernance" />}
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => setShowInsight(!showInsight)}
          >
            {showInsight ? <PanelRightClose className="h-4 w-4" /> : <PanelRight className="h-4 w-4" />}
            IA
          </Button>
        </div>
      </ModuleCockpitHeader>

      <div className="flex gap-6">
        {/* Main content */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Synthèse visuelle */}
          <DraggableModuleGrid storageKey="gouvernance" className="grid-cols-1 sm:grid-cols-3">
            <Card className="col-span-1">
              <CardContent className="pt-4 flex flex-col items-center">
                <div className="flex flex-col items-center">
                  <p className="text-3xl font-black" style={{ color: score >= 70 ? "hsl(152,60%,40%)" : score >= 40 ? "hsl(25,87%,54%)" : "hsl(0,72%,50%)" }}>{score}%</p>
                  <p className="text-xs text-muted-foreground mt-1">Score Gouvernance</p>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {score >= 70 ? 'Conforme' : score >= 40 ? 'À risque' : 'Critique'}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <FileBarChart2 className="h-4 w-4 text-primary" /> Reporting réglementaire
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    <span>{calendarStats?.done ?? 0} respectés</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3 w-3 text-destructive" />
                    <span>{calendarStats?.overdue ?? 0} retards</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span>{calendarStats?.pending ?? 0} en attente</span>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="h-4 w-4 text-primary" /> Éthique & Conformité
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    <span>{ratios?.compliant ?? 0} conformes</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3 w-3 text-amber-500" />
                    <span>{ratios?.nonCompliant ?? 0} non conformes</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </DraggableModuleGrid>

          {/* Tabs — consolidated from 7 to 3 groups */}
          <Tabs defaultValue="conformite">
            <TabsList>
              <TabsTrigger value="conformite">Conformité & Ratios</TabsTrigger>
              <TabsTrigger value="processus">Processus & Marchés</TabsTrigger>
              <TabsTrigger value="ethique">Éthique & Reporting</TabsTrigger>
            </TabsList>

            {/* Group 1: Conformité & Ratios — was "Ratios OHADA" + "Calendrier" */}
            <TabsContent value="conformite" className="space-y-6">
              <GovRatiosTab />
              <GovCalendrierTab />
            </TabsContent>

            {/* Group 2: Processus & Marchés — was "Cycle P2P" + "Marchés" */}
            <TabsContent value="processus" className="space-y-6">
              <GovP2PTab />
              <GovMarchesTab />
            </TabsContent>

            {/* Group 3: Éthique & Reporting — was "Reporting" + "Éthique" + "Dons & Honoraires" */}
            <TabsContent value="ethique" className="space-y-6">
              <GovReportingTab />
              <GovEthiqueTab />
              <GovDonsTab />
            </TabsContent>
          </Tabs>
        </div>

        {/* IA Panel — hidden by default, toggled by button */}
        {showInsight && (
          <div className="hidden lg:block w-[300px] flex-shrink-0 animate-fade-in">
            <ModuleInsightPanel
              moduleLabel="Gouvernance"
              moduleQuestion="Sommes-nous en conformité ?"
              score={score}
              scoreLabel="Score de conformité global"
              alerts={alerts}
              recommendations={[
                ...(calendarStats?.overdue ?? 0) > 0 ? ['Régulariser les échéances en retard pour éviter le risque DGPE'] : [],
                ...(ratios?.nonCompliant ?? 0) > 0 ? ['Corriger les ratios non conformes avant le prochain CA'] : [],
                'Maintenir la cadence du calendrier de gouvernance',
              ]}
              actions={[
                { label: 'Voir dossier reporting', screenId: 'gouvernance' },
                ...(calendarStats?.overdue ?? 0) > 0 ? [{ label: 'Escalader les retards', screenId: 'alertes_strategiques' as const }] : [],
              ]}
              aiContext={aiContext}
            />
          </div>
        )}
      </div>
    </div>
  );
}
