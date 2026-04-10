import { useState, useMemo } from 'react';
import { ExportButtons } from '@/components/layout/ExportButtons';
import { DraggableModuleGrid } from '@/components/kpi/DraggableModuleGrid';
import { ModuleInsightPanel } from '@/components/layout/ModuleInsightPanel';
import { useKpiData } from '@/hooks/useKpiData';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FinBudgetTab } from './tabs/FinBudgetTab';
import { FinTendancesTab } from './tabs/FinTendancesTab';
import { FinRepartitionTab } from './tabs/FinRepartitionTab';
import { FinRentabiliteTab } from './tabs/FinRentabiliteTab';
import { FinRessourcesTab } from './tabs/FinRessourcesTab';
import { FinEndettementTab } from './tabs/FinEndettementTab';
import { FinAnalyseIaTab } from './tabs/FinAnalyseIaTab';
import { FinTransactionsTab } from './tabs/FinTransactionsTab';
import { FinRapprochementTab } from './tabs/FinRapprochementTab';
import { BudgetIntelligenceTab } from './tabs/BudgetIntelligenceTab';
import { BudgetWhatIfTab } from './tabs/BudgetWhatIfTab';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Wifi, WifiOff, Calculator, BarChart3, Wallet, TrendingDown, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';


export function FinanceScreen() {
  const { data } = useKpiData({ screen: 'finance' });
  const { data: stats } = useDashboardStats();
  const queryClient = useQueryClient();
  const [syncResult, setSyncResult] = useState<{ message: string; details?: Record<string, number> } | null>(null);

  const { data: healthStatus } = useQuery({
    queryKey: ['d365_health'],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'health' } });
        if (error) return { status: 'offline' };
        return data;
      } catch { return { status: 'offline' }; }
    },
    refetchInterval: 60000,
  });

  const isOnline = healthStatus?.status === 'online';

  const syncFinanceMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'sync-finance' } });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (data) => {
      const result = data?.result;
      toast.success(result?.message || 'Synchronisation Finance terminée');
      setSyncResult({ message: result?.message, details: result?.details });
      queryClient.invalidateQueries({ queryKey: ['vendor-transactions'] });
    },
    onError: (e) => toast.error(`Erreur sync Finance: ${e.message}`),
  });

  const computeKpisMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('compute-kpis');
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (data) => {
      const result = data?.result;
      toast.success(result?.message || 'KPIs recalculés');
      queryClient.invalidateQueries({ queryKey: ['kpi-data'] });
    },
    onError: (e) => toast.error(`Erreur calcul KPIs: ${e.message}`),
  });

  const budgetExec = stats?.budgetExecution ?? 0;
  const budgetTotal = stats?.budgetTotal ?? 0;
  const budgetEngage = stats?.budgetEngage ?? 0;
  const budgetDispo = stats?.budgetDisponible ?? 0;
  const fmt = (n: number) => Math.round(n).toLocaleString('fr-FR');
  const fmtMrd = (n: number) => n >= 1e9 ? `${(n / 1e9).toFixed(1)} Mds` : n >= 1e6 ? `${(n / 1e6).toFixed(0)} M` : fmt(n);

  const alerts = useMemo(() => {
    const a: { text: string; severity: 'critical' | 'warning' | 'info' }[] = [];
    if (budgetExec === 0) a.push({ text: 'Exécution budgétaire à 0% — BLOCAGE TOTAL', severity: 'critical' });
    else if (budgetExec < 30) a.push({ text: `Exécution budgétaire faible : ${Math.round(budgetExec)}%`, severity: 'warning' });
    if (budgetDispo < 0) a.push({ text: 'Budget disponible négatif — dépassement', severity: 'critical' });
    return a;
  }, [budgetExec, budgetDispo]);

  const aiContext = `Budget total: ${fmtMrd(budgetTotal)} FCFA, exécution: ${Math.round(budgetExec)}%, engagé: ${fmtMrd(budgetEngage)} FCFA, disponible: ${fmtMrd(budgetDispo)} FCFA`;

  const tensionLevel = budgetExec < 20 ? 'critical' : budgetExec < 50 ? 'tension' : 'normal';

  return (
    <div className="space-y-4">
      <ModuleCockpitHeader
        moduleId="finance"
        moduleLabel="Budget"
        moduleDescription="Tableau de bord de l'exécution budgétaire, suivi des engagements D365, rapprochement comptable et analyses financières."
        moduleIcon={<BarChart3 className="h-5 w-5 text-primary" />}
        moduleSummary="Exécution budgétaire · Transactions D365 · Rapprochement"
        gradient="var(--gradient-finance)"
        score={budgetExec}
        alerts={alerts}
      >
        <div className="flex items-center gap-2 flex-wrap">
          {data && <ExportButtons data={data} screenLabel="Finance" />}
          <Badge variant={isOnline ? 'default' : 'destructive'} className="text-xs gap-1">
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {isOnline ? 'D365 Connecté' : 'D365 Hors ligne'}
          </Badge>
          <Button size="sm" variant="outline" onClick={() => syncFinanceMutation.mutate()} disabled={syncFinanceMutation.isPending || !isOnline} className="gap-2">
            <RefreshCw className={cn('h-4 w-4', syncFinanceMutation.isPending && 'animate-spin')} />
            {syncFinanceMutation.isPending ? 'Sync...' : 'Sync D365'}
          </Button>
          <Button size="sm" variant="outline" onClick={() => computeKpisMutation.mutate()} disabled={computeKpisMutation.isPending} className="gap-2">
            <Calculator className={cn('h-4 w-4', computeKpisMutation.isPending && 'animate-spin')} />
            {computeKpisMutation.isPending ? 'Calcul...' : 'Recalculer KPIs'}
          </Button>
        </div>
      </ModuleCockpitHeader>

      {syncResult && (
        <div className="text-sm text-muted-foreground bg-muted/30 rounded-md px-3 py-2 flex items-center gap-3 flex-wrap">
          <span>{syncResult.message}</span>
          {syncResult.details && (
            <div className="flex gap-2 flex-wrap">
              <Badge variant="outline" className="text-xs">{syncResult.details.transactions} transactions</Badge>
              <Badge variant="outline" className="text-xs">{syncResult.details.vendors} fournisseurs</Badge>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-6">
        <div className="flex-1 min-w-0 space-y-4">
          {/* ── Synthèse visuelle ── */}
          <DraggableModuleGrid storageKey="finance">
            <Card>
              <CardContent className="pt-4 flex flex-col items-center">
                <div className="flex flex-col items-center">
                  <p className="text-3xl font-black" style={{ color: budgetExec >= 70 ? "hsl(152,60%,40%)" : budgetExec >= 40 ? "hsl(25,87%,54%)" : "hsl(0,72%,50%)" }}>{budgetExec}%</p>
                  <p className="text-xs text-muted-foreground mt-1">Exécution</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-1">
                  <Wallet className="h-4 w-4 text-primary" />
                  <span className="text-xs text-muted-foreground">Budget total</span>
                </div>
                <p className="text-xl font-bold text-foreground">{fmtMrd(budgetTotal)}</p>
                <p className="text-xs text-muted-foreground">FCFA</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-1">
                  <ArrowUpRight className="h-4 w-4 text-amber-500" />
                  <span className="text-xs text-muted-foreground">Engagé</span>
                </div>
                <p className="text-xl font-bold text-foreground">{fmtMrd(budgetEngage)}</p>
                <p className="text-xs text-muted-foreground">FCFA</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingDown className="h-4 w-4 text-emerald-500" />
                  <span className="text-xs text-muted-foreground">Disponible</span>
                </div>
                <p className={cn('text-xl font-bold', budgetDispo < 0 ? 'text-destructive' : 'text-foreground')}>{fmtMrd(budgetDispo)}</p>
                <p className="text-xs text-muted-foreground">FCFA</p>
              </CardContent>
            </Card>
          </DraggableModuleGrid>

          {/* ── Barre de tension financière ── */}
          <div className={cn(
            'rounded-lg px-4 py-3 flex items-center gap-3 text-sm font-medium',
            tensionLevel === 'critical' ? 'bg-destructive/8 text-destructive border border-destructive/15' :
            tensionLevel === 'tension' ? 'bg-amber-500/8 text-amber-700 border border-amber-500/15' :
            'bg-emerald-500/8 text-emerald-700 border border-emerald-500/15'
          )}>
            {tensionLevel === 'critical' ? <AlertTriangle className="h-4 w-4" /> : <BarChart3 className="h-4 w-4" />}
            {tensionLevel === 'critical' ? 'Tension financière critique — Arbitrage immédiat requis' :
             tensionLevel === 'tension' ? 'Tension financière modérée — Suivi renforcé' :
             'Situation financière sous contrôle'}
            <div className="ml-auto flex-1 max-w-[200px]">
              <div className="h-2 rounded-full bg-white/50 overflow-hidden">
                <div className={cn('h-full rounded-full transition-all',
                  tensionLevel === 'critical' ? 'bg-destructive' : tensionLevel === 'tension' ? 'bg-amber-500' : 'bg-emerald-500'
                )} style={{ width: `${Math.min(budgetExec, 100)}%` }} />
              </div>
            </div>
          </div>

          {/* ── Tabs consolidés : 4 groupes au lieu de 11 ── */}
          <Tabs defaultValue="vue-ensemble">
            <TabsList>
              <TabsTrigger value="vue-ensemble">Vue d'ensemble</TabsTrigger>
              <TabsTrigger value="analyse">Analyse détaillée</TabsTrigger>
              <TabsTrigger value="operations">Opérations D365</TabsTrigger>
              <TabsTrigger value="intelligence">Intelligence IA</TabsTrigger>
            </TabsList>

            {/* ── Vue d'ensemble : Budget + Tendances + Répartition ── */}
            <TabsContent value="vue-ensemble" className="space-y-6">
              <FinBudgetTab />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Tendances</h3>
                  <FinTendancesTab />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Répartition</h3>
                  <FinRepartitionTab />
                </div>
              </div>
            </TabsContent>

            {/* ── Analyse détaillée : Rentabilité + Ressources + Endettement ── */}
            <TabsContent value="analyse" className="space-y-6">
              <FinRentabiliteTab />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Ressources spécifiques</h3>
                  <FinRessourcesTab />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Endettement</h3>
                  <FinEndettementTab />
                </div>
              </div>
            </TabsContent>

            {/* ── Opérations D365 : Transactions + Rapprochement ── */}
            <TabsContent value="operations" className="space-y-6">
              <FinTransactionsTab />
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-foreground mb-3">Rapprochement comptable</h3>
                <FinRapprochementTab />
              </div>
            </TabsContent>

            {/* ── Intelligence IA : Analyse IA + Simulation + SUTA ── */}
            <TabsContent value="intelligence" className="space-y-6">
              <FinAnalyseIaTab />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Simulation What-If</h3>
                  <BudgetWhatIfTab />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Budget Intelligence SUTA</h3>
                  <BudgetIntelligenceTab />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* ── IA Panel ── */}
        <div className="hidden lg:block w-[300px] flex-shrink-0">
          <ModuleInsightPanel
            moduleLabel="Finance"
            moduleQuestion="Ai-je un problème de trésorerie ou de budget ?"
            score={budgetExec}
            scoreLabel="Taux d'exécution budgétaire"
            alerts={alerts}
            recommendations={[
              ...(budgetExec < 20 ? ['Générer une note d\'arbitrage DG-DFC', 'Accélérer les décaissements prioritaires'] : []),
              ...(budgetExec >= 20 ? ['Poursuivre le rythme d\'exécution'] : []),
              'Vérifier les engagements non décaissés',
            ]}
            actions={[
              ...(budgetExec < 30 ? [{ label: 'Générer note DFC', variant: 'primary' as const }] : []),
              { label: 'Simulation What-If', screenId: 'finance' as const },
            ]}
            aiContext={aiContext}
          />
        </div>
      </div>
    </div>
  );
}
