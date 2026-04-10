import { useMemo, useState } from 'react';
import { DraggableModuleGrid } from '@/components/kpi/DraggableModuleGrid';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ExportButtons } from '@/components/layout/ExportButtons';
import { ModuleInsightPanel } from '@/components/layout/ModuleInsightPanel';
import { useKpiData } from '@/hooks/useKpiData';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RisAppetenceTab } from './tabs/RisAppetenceTab';
import { RisRegistreTab } from './tabs/RisRegistreTab';
import { RisActionsTab } from './tabs/RisActionsTab';
import { RisIndicateursTab } from './tabs/RisIndicateursTab';
import { ShieldAlert, Target, List, Crosshair, BarChart3, PanelRight, PanelRightClose } from 'lucide-react';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';


export function RisqueScreen() {
  const { data } = useKpiData({ screen: 'risque' });
  const [showInsight, setShowInsight] = useState(false);

  const { data: risks } = useQuery({
    queryKey: ['risks-summary'],
    queryFn: async () => {
      const { data, error } = await supabase.from('risks').select('criticality_label, residual_criticality_label, dmr_score, dmr_label, category, macro_processus');
      if (error) throw error;
      return data as { criticality_label: string | null; residual_criticality_label: string | null; dmr_score: number | null; dmr_label: string | null; category: string | null; macro_processus: string | null }[];
    },
  });

  const ctx = useMemo(() => {
    if (!risks || risks.length === 0) return { total: 0, critiques: 0, majeurs: 0, moderes: 0, mineurs: 0, avgDmr: 0, insatisfaisant: 0, score: 50 };
    const total = risks.length;
    const critiques = risks.filter(r => r.criticality_label === 'Critique').length;
    const majeurs = risks.filter(r => r.criticality_label === 'Majeur').length;
    const moderes = risks.filter(r => r.criticality_label === 'Modéré').length;
    const mineurs = risks.filter(r => r.criticality_label === 'Mineur').length;
    const dmrValues = risks.map(r => r.dmr_score).filter((v): v is number => v != null && v > 0);
    const avgDmr = dmrValues.length > 0 ? Math.round((dmrValues.reduce((s, v) => s + v, 0) / dmrValues.length) * 10) / 10 : 0;
    const insatisfaisant = risks.filter(r => r.dmr_label === 'Insatisfaisant').length;
    const score = total > 0 ? Math.round(((total - critiques - majeurs) / total) * 100) : 50;
    return { total, critiques, majeurs, moderes, mineurs, avgDmr, insatisfaisant, score };
  }, [risks]);

  const alerts = useMemo(() => {
    const a: { text: string; severity: 'critical' | 'warning' | 'info' }[] = [];
    if (ctx.critiques > 0) a.push({ text: `${ctx.critiques} risque(s) critique(s) identifié(s)`, severity: 'critical' });
    if (ctx.insatisfaisant > 0) a.push({ text: `${ctx.insatisfaisant} contrôle(s) DMR insatisfaisant(s)`, severity: 'warning' });
    return a;
  }, [ctx]);

  const summaryText = `${ctx.total} risques · ${ctx.critiques} critiques · DMR ${ctx.avgDmr}/4`;
  const aiContext = `${ctx.total} risques identifiés, ${ctx.critiques} critiques, ${ctx.majeurs} majeurs, ${ctx.moderes} modérés, DMR moyen ${ctx.avgDmr}/4, ${ctx.insatisfaisant} contrôles insatisfaisants`;

  return (
    <div className="space-y-4">
      <ModuleCockpitHeader
        moduleId="risque"
        moduleLabel="Cadre d'appétence au risque"
        moduleDescription="Cartographie des risques stratégiques, opérationnels et financiers. Suivi DMR et plans de mitigation."
        moduleIcon={<ShieldAlert className="h-5 w-5 text-destructive" />}
        moduleSummary={summaryText}
        gradient="var(--gradient-risque)"
        score={ctx.score}
        alerts={alerts}
        contextData={{ total_risques: ctx.total, critiques: ctx.critiques, majeurs: ctx.majeurs, score_dmr_moyen: ctx.avgDmr }}
      >
        <div className="flex items-center gap-2">
          {data && <ExportButtons data={data} screenLabel="Risques" />}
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
        <div className="flex-1 min-w-0 space-y-4">
          {/* Synthèse visuelle */}
          <DraggableModuleGrid storageKey="risque">
            <Card>
              <CardContent className="pt-4 flex flex-col items-center">
                <div className="flex flex-col items-center">
                  <p className="text-3xl font-black" style={{ color: ctx.score >= 70 ? "hsl(152,60%,40%)" : ctx.score >= 40 ? "hsl(25,87%,54%)" : "hsl(0,72%,50%)" }}>{ctx.score}%</p>
                  <p className="text-xs text-muted-foreground mt-1">Niveau risque</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Risques critiques</p>
                <p className="text-2xl font-bold text-destructive">{ctx.critiques}</p>
                <p className="text-xs text-muted-foreground">sur {ctx.total} identifiés</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">Risques majeurs</p>
                <p className="text-2xl font-bold text-amber-600">{ctx.majeurs}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <p className="text-xs text-muted-foreground">DMR moyen</p>
                <p className="text-2xl font-bold text-foreground">{ctx.avgDmr}/4</p>
                <p className="text-xs text-muted-foreground">{ctx.insatisfaisant} insatisfaisant(s)</p>
              </CardContent>
            </Card>
          </DraggableModuleGrid>

          <Tabs defaultValue="appetence">
            <TabsList className="flex-wrap h-auto gap-1 p-1">
              <TabsTrigger value="appetence" className="gap-1.5 text-xs"><Target className="h-3.5 w-3.5" />Appétence</TabsTrigger>
              <TabsTrigger value="registre" className="gap-1.5 text-xs"><List className="h-3.5 w-3.5" />Registre KPMG</TabsTrigger>
              <TabsTrigger value="actions" className="gap-1.5 text-xs"><Crosshair className="h-3.5 w-3.5" />Plans d'action</TabsTrigger>
              <TabsTrigger value="indicateurs" className="gap-1.5 text-xs"><BarChart3 className="h-3.5 w-3.5" />DMR</TabsTrigger>
            </TabsList>
            <TabsContent value="appetence"><RisAppetenceTab /></TabsContent>
            <TabsContent value="registre"><RisRegistreTab /></TabsContent>
            <TabsContent value="actions"><RisActionsTab /></TabsContent>
            <TabsContent value="indicateurs"><RisIndicateursTab /></TabsContent>
          </Tabs>
        </div>

        {/* IA Panel — hidden by default */}
        {showInsight && (
          <div className="hidden lg:block w-[300px] flex-shrink-0 animate-fade-in">
            <ModuleInsightPanel
              moduleLabel="Risques"
              moduleQuestion="Où peut-on échouer ?"
              score={ctx.score}
              scoreLabel="Niveau de maîtrise"
              alerts={alerts}
              recommendations={[
                ...(ctx.critiques > 0 ? ['Activer les plans de mitigation sur les risques critiques'] : []),
                ...(ctx.insatisfaisant > 0 ? ['Renforcer les contrôles DMR insatisfaisants'] : []),
                'Mettre à jour la matrice des risques trimestriellement',
              ]}
              actions={[
                { label: 'Voir matrice Impact/Probabilité', screenId: 'risque' },
                { label: 'Plans d\'action', screenId: 'risque' },
              ]}
              aiContext={aiContext}
            />
          </div>
        )}
      </div>
    </div>
  );
}
