import { useState, useMemo } from 'react';
import { DraggableModuleGrid } from '@/components/kpi/DraggableModuleGrid';
import { ExportButtons } from '@/components/layout/ExportButtons';
import { ModuleInsightPanel } from '@/components/layout/ModuleInsightPanel';
import { useKpiData } from '@/hooks/useKpiData';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OpeInfraTab } from './tabs/OpeInfraTab';
import { OpeOperateursTab } from './tabs/OpeOperateursTab';
import { OpeServiceUniverselTab } from './tabs/OpeServiceUniverselTab';
import { OpeProjetsTab } from './tabs/OpeProjetsTab';
import { OpeAccesTicTab } from './tabs/OpeAccesTicTab';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { Briefcase, AlertTriangle, MonitorDot, MapPin, PanelRight, PanelRightClose } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';


export function OperationnelScreen() {
  const { data } = useKpiData({ screen: 'operationnel' });
  const { data: stats } = useDashboardStats();
  const [showInsight, setShowInsight] = useState(false);

  const total = stats?.projectsTotal ?? 0;
  const enCours = stats?.projectsEnCours ?? 0;
  const enRetard = stats?.projectsEnRetard ?? 0;
  const critiques = stats?.projectsCritiques ?? 0;
  const score = total > 0 ? Math.round(((total - enRetard - critiques) / total) * 100) : 0;

  const alerts = useMemo(() => {
    const a: { text: string; severity: 'critical' | 'warning' | 'info' }[] = [];
    if (critiques > 0) a.push({ text: `${critiques} projet(s) à risque critique`, severity: 'critical' });
    if (enRetard > 3) a.push({ text: `${enRetard} projets en retard`, severity: 'warning' });
    return a;
  }, [critiques, enRetard]);

  const aiContext = `${total} projets, ${enCours} en cours, ${enRetard} en retard, ${critiques} critiques, ${stats?.sitesActifs ?? 0} sites actifs, ${stats?.sitesConstruction ?? 0} en construction`;

  return (
    <div className="space-y-4">
      <ModuleCockpitHeader
        moduleId="operationnel"
        moduleLabel="Suivi Opérationnel"
        moduleDescription="Projets d'infrastructure, déploiement réseau et suivi terrain de l'ANSUT."
        moduleIcon={<MonitorDot className="h-5 w-5 text-primary" />}
        moduleSummary={`Portefeuille de ${total} projets`}
        score={score}
        alerts={alerts}
      >
        <div className="flex items-center gap-2">
          {data && <ExportButtons data={data} screenLabel="Opérationnel" />}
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
          <DraggableModuleGrid storageKey="operationnel">
            <Card>
              <CardContent className="pt-4 flex flex-col items-center">
                <div className="flex flex-col items-center">
                  <p className="text-3xl font-black" style={{ color: score >= 70 ? "hsl(152,60%,40%)" : score >= 40 ? "hsl(25,87%,54%)" : "hsl(0,72%,50%)" }}>{score}%</p>
                  <p className="text-xs text-muted-foreground mt-1">Projets à l'heure</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-1">
                  <Briefcase className="h-4 w-4 text-primary" />
                  <span className="text-xs text-muted-foreground">Projets actifs</span>
                </div>
                <p className="text-2xl font-bold text-foreground">{total}</p>
                <p className="text-xs text-muted-foreground">{enCours} en cours</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className={cn('h-4 w-4', enRetard > 0 ? 'text-destructive' : 'text-emerald-500')} />
                  <span className="text-xs text-muted-foreground">En retard</span>
                </div>
                <p className={cn('text-2xl font-bold', enRetard > 0 ? 'text-destructive' : 'text-emerald-600')}>{enRetard}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span className="text-xs text-muted-foreground">Sites terrain</span>
                </div>
                <p className="text-2xl font-bold text-foreground">{stats?.sitesActifs ?? 0}</p>
                <p className="text-xs text-muted-foreground">{stats?.sitesConstruction ?? 0} en construction</p>
              </CardContent>
            </Card>
          </DraggableModuleGrid>

          {/* Tabs — consolidated from 5 to 3 groups */}
          <Tabs defaultValue="projets">
            <TabsList>
              <TabsTrigger value="projets">Projets & Infrastructures</TabsTrigger>
              <TabsTrigger value="operateurs">Opérateurs & Service universel</TabsTrigger>
              <TabsTrigger value="acces">Accès aux TICs</TabsTrigger>
            </TabsList>

            {/* Group 1: Projets & Infrastructures */}
            <TabsContent value="projets" className="space-y-6">
              <OpeProjetsTab />
              <OpeInfraTab />
            </TabsContent>

            {/* Group 2: Opérateurs & Service universel */}
            <TabsContent value="operateurs" className="space-y-6">
              <OpeOperateursTab />
              <OpeServiceUniverselTab />
            </TabsContent>

            {/* Group 3: Accès aux TICs */}
            <TabsContent value="acces">
              <OpeAccesTicTab />
            </TabsContent>
          </Tabs>
        </div>

        {/* IA Panel — hidden by default */}
        {showInsight && (
          <div className="hidden lg:block w-[300px] flex-shrink-0 animate-fade-in">
            <ModuleInsightPanel
              moduleLabel="Opérations"
              moduleQuestion="Les projets avancent-ils réellement ?"
              score={score}
              scoreLabel="Projets dans les délais"
              alerts={alerts}
              recommendations={[
                ...(enRetard > 3 ? ['Activer le plan de rattrapage', 'Réallouer les ressources disponibles'] : []),
                ...(critiques > 0 ? ['Revoir les projets critiques en comité'] : []),
                'Maintenir le suivi hebdomadaire',
              ]}
              actions={[
                { label: 'Voir carte réseau', screenId: 'reseau_national' },
                { label: 'Cartographie sites', screenId: 'cartographie' },
              ]}
              aiContext={aiContext}
            />
          </div>
        )}
      </div>
    </div>
  );
}
