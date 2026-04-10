import { useState, useMemo } from 'react';
import { DraggableModuleGrid } from '@/components/kpi/DraggableModuleGrid';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ExportButtons } from '@/components/layout/ExportButtons';
import { ModuleInsightPanel } from '@/components/layout/ModuleInsightPanel';
import { useKpiData } from '@/hooks/useKpiData';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PtaSyntheseTab } from './tabs/PtaSyntheseTab';
import { PtaGouvTab } from './tabs/PtaGouvTab';
import { PtaOperationnelTab } from './tabs/PtaOperationnelTab';
import { PtaFinanceTab } from './tabs/PtaFinanceTab';
import { PtaObjectifsTab } from './tabs/PtaObjectifsTab';
import { PtaActivitesTab } from './tabs/PtaActivitesTab';
import { PtaFilters, type PtaFilterState } from './tabs/PtaFilters';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';
import { ClipboardList, Target, CheckCircle2, AlertTriangle, PanelRight, PanelRightClose } from 'lucide-react';


export function PtaScreen() {
  const { data } = useKpiData({ screen: 'pta' });
  const { data: stats } = useDashboardStats();
  const [showInsight, setShowInsight] = useState(false);
  const [ptaFilters, setPtaFilters] = useState<PtaFilterState>({
    axis: null, status: null, quarter: null, responsible: null,
  });

  const { data: objectives } = useQuery({
    queryKey: ['pta_objectives'],
    queryFn: async () => {
      const { data, error } = await supabase.from('pta_objectives').select('*').order('reference');
      if (error) throw error;
      return data;
    },
  });

  const axes = useMemo(() => {
    const set = new Set((objectives ?? []).map((o) => o.strategic_axis).filter(Boolean));
    return Array.from(set).sort();
  }, [objectives]);

  const responsibles = useMemo(() => {
    const set = new Set((objectives ?? []).flatMap((o) => [o.responsible_name, o.responsible_direction]).filter((v): v is string => !!v));
    return Array.from(set).sort();
  }, [objectives]);

  const ptaAvancement = stats?.ptaAvancement ?? 0;
  const ptaObjectifs = stats?.ptaObjectifs ?? 0;
  const completed = objectives ? objectives.filter(o => (o.current_value ?? 0) >= (o.target_value ?? 1)).length : 0;

  const alerts = useMemo(() => {
    const a: { text: string; severity: 'critical' | 'warning' | 'info' }[] = [];
    if (ptaAvancement === 0) a.push({ text: 'PTA à 0% d\'avancement — ARRÊT TOTAL', severity: 'critical' });
    else if (ptaAvancement < 30) a.push({ text: `Avancement PTA très faible : ${Math.round(ptaAvancement)}%`, severity: 'warning' });
    return a;
  }, [ptaAvancement]);

  const aiContext = `PTA: ${ptaObjectifs} objectifs, avancement ${Math.round(ptaAvancement)}%, ${completed} objectifs atteints sur ${ptaObjectifs}, ${axes.length} axes stratégiques`;

  return (
    <div className="space-y-4">
      <ModuleCockpitHeader
        moduleId="pta"
        moduleLabel="Plan de Travail Annuel"
        moduleDescription="Exécution du PTA : objectifs stratégiques, activités, avancement et alignement budgétaire."
        moduleIcon={<ClipboardList className="h-5 w-5 text-primary" />}
        moduleSummary="Objectifs · Activités · Suivi budgétaire"
        gradient="var(--gradient-pta)"
        score={ptaAvancement}
        alerts={alerts}
      >
        <div className="flex items-center gap-2">
          {data && <ExportButtons data={data} screenLabel="Plan de Travail Annuel" />}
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

      <PtaFilters filters={ptaFilters} onChange={setPtaFilters} axes={axes} responsibles={responsibles} />

      <div className="flex gap-6">
        <div className="flex-1 min-w-0 space-y-4">
          {/* Synthèse visuelle */}
          <DraggableModuleGrid storageKey="pta">
            <Card>
              <CardContent className="pt-4 flex flex-col items-center">
                <div className="flex flex-col items-center">
                  <p className="text-3xl font-black" style={{ color: ptaAvancement >= 70 ? "hsl(152,60%,40%)" : ptaAvancement >= 40 ? "hsl(25,87%,54%)" : "hsl(0,72%,50%)" }}>{ptaAvancement}%</p>
                  <p className="text-xs text-muted-foreground mt-1">% PTA réalisé</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-1">
                  <Target className="h-4 w-4 text-primary" />
                  <span className="text-xs text-muted-foreground">Objectifs</span>
                </div>
                <p className="text-2xl font-bold text-foreground">{ptaObjectifs}</p>
                <p className="text-xs text-muted-foreground">{axes.length} axes stratégiques</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span className="text-xs text-muted-foreground">Atteints</span>
                </div>
                <p className="text-2xl font-bold text-emerald-600">{completed}</p>
                <p className="text-xs text-muted-foreground">sur {ptaObjectifs}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <span className="text-xs text-muted-foreground">En retard</span>
                </div>
                <p className="text-2xl font-bold text-amber-600">{ptaObjectifs - completed}</p>
              </CardContent>
            </Card>
          </DraggableModuleGrid>

          {/* Tabs — consolidated from 6 to 3 groups */}
          <Tabs defaultValue="synthese">
            <TabsList>
              <TabsTrigger value="synthese">Synthèse & Objectifs</TabsTrigger>
              <TabsTrigger value="activites">Activités</TabsTrigger>
              <TabsTrigger value="kpi">KPIs par domaine</TabsTrigger>
            </TabsList>

            {/* Group 1: Synthèse & Objectifs */}
            <TabsContent value="synthese" className="space-y-6">
              <PtaSyntheseTab filters={ptaFilters} />
              <PtaObjectifsTab filters={ptaFilters} />
            </TabsContent>

            {/* Group 2: Activités */}
            <TabsContent value="activites">
              <PtaActivitesTab filters={ptaFilters} />
            </TabsContent>

            {/* Group 3: KPIs par domaine — was "KPI Gouvernance" + "KPI Opérationnel" + "KPI Finance" */}
            <TabsContent value="kpi" className="space-y-6">
              <PtaGouvTab />
              <PtaOperationnelTab />
              <PtaFinanceTab />
            </TabsContent>
          </Tabs>
        </div>

        {/* IA Panel — hidden by default */}
        {showInsight && (
          <div className="hidden lg:block w-[300px] flex-shrink-0 animate-fade-in">
            <ModuleInsightPanel
              moduleLabel="PTA"
              moduleQuestion="Exécutons-nous la stratégie ?"
              score={ptaAvancement}
              scoreLabel="Avancement global PTA"
              alerts={alerts}
              recommendations={[
                ...(ptaAvancement < 30 ? ['Lancer un plan de relance PTA immédiat', 'Identifier les objectifs bloqués'] : []),
                ...(ptaAvancement >= 30 ? ['Continuer le suivi trimestriel'] : []),
                'Aligner les activités sur les priorités budgétaires',
              ]}
              actions={[
                { label: 'Voir objectifs PTA', screenId: 'pta' },
                { label: 'Plan Stratégique 2030', screenId: 'plan_strategique' },
              ]}
              aiContext={aiContext}
            />
          </div>
        )}
      </div>
    </div>
  );
}
