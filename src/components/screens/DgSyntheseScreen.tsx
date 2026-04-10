import { useState, useEffect } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { Crown, Wallet, AlertTriangle, ShieldAlert, Activity, BrainCircuit, ListChecks, Bell, Database } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { computeDomainScores } from './dashboard/StrategicRadar';
import { format } from 'date-fns/format';
import { fr } from 'date-fns/locale/fr';
import { ExecutiveSummary } from './dashboard/ExecutiveSummary';
import { ProactiveGuidance } from './dashboard/ProactiveGuidance';
import { DgRightPanel } from './dashboard/DgRightPanel';
import { Progress } from '@/components/ui/progress';
import { SkeletonKpi } from '@/components/kpi';
import { SutaBriefingCompact, AiRecommendationsCompact, PendingDecisionsCompact } from './dashboard/CompactWidgets';
import { P2PCommandCenter } from './dashboard/P2PCommandCenter';
import { PendingDecisionsBadge, DataFreshnessBadge, NextDeadlinesCompact, TrendArrow, ExportCockpitButton } from './dashboard/CockpitEnhancements';
import { DataCompletenessWidget } from './dashboard/DataCompletenessWidget';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

function GlobalStatusBadge({ score, criticalCount }: { score: number; criticalCount: number }) {
  const label = score >= 70 ? 'Stable' : score >= 40 ? 'Sous tension' : 'Critique';
  const colors = score >= 70
    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
    : score >= 40
      ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-400'
      : 'bg-red-500/10 border-red-500/25 text-red-600 dark:text-red-400';
  const dotColor = score >= 70 ? 'bg-emerald-500' : score >= 40 ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className={cn('inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border', colors)}>
      {score < 70 && <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />}
      <span className={cn('h-2 w-2 rounded-full flex-shrink-0', dotColor)} />
      <span className="text-xs font-bold uppercase tracking-wider">{label}</span>
      <span className="text-sm font-black">{Math.round(score)}</span>
      {criticalCount > 0 && (
        <span className="text-xs opacity-70">· {criticalCount} critique{criticalCount > 1 ? 's' : ''}</span>
      )}
    </div>
  );
}

export function DgSyntheseScreen() {
  const { setActiveScreen } = useAppStore();
  const { data: stats, isLoading } = useDashboardStats();
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [alertSheetOpen, setAlertSheetOpen] = useState(false);
  const isMobile = useIsMobile();

  const today = format(new Date(), "EEEE d MMMM yyyy", { locale: fr });

  // Realtime subscription for alerts
  useEffect(() => {
    const channel = supabase
      .channel('cockpit-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'kpi_alerts' }, () => {})
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'p2p_escalations' }, () => {})
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const { data: pendingCount } = useQuery({
    queryKey: ['pending-decisions-count'],
    queryFn: async () => {
      const { count } = await supabase.from('pending_decisions').select('id', { count: 'exact', head: true }).in('status', ['pending', 'submitted']);
      return count ?? 0;
    },
    staleTime: 60_000,
  });

  if (isLoading || !stats) {
    return (
      <div className="p-4 md:p-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonKpi key={i} variant="card" />)}
        </div>
      </div>
    );
  }

  const fmt = (n: number) => Math.round(n).toLocaleString('fr-FR');
  const domains = computeDomainScores(stats);
  const criticalCount = domains.filter(d => d.score < 40).length;

  const kpiCards = [
    {
      icon: <Wallet className="h-4 w-4" />,
      label: 'Budget exécuté',
      value: `${fmt(stats.budgetExecution)}%`,
      sub: `sur ${fmt(stats.budgetTotal / 1_000_000_000)} Mds`,
      color: stats.budgetExecution > 50 ? 'text-emerald-600 dark:text-emerald-400' : stats.budgetExecution > 20 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400',
      borderColor: stats.budgetExecution > 50 ? 'border-l-emerald-500' : stats.budgetExecution > 20 ? 'border-l-amber-500' : 'border-l-red-500',
      screen: 'finance' as const,
      progress: stats.budgetExecution,
      current: stats.budgetExecution,
    },
    {
      icon: <AlertTriangle className="h-4 w-4" />,
      label: 'Projets en retard',
      value: `${stats.projectsEnRetard}`,
      sub: `sur ${stats.projectsTotal} projets${pendingCount ? ` · ${pendingCount} bloquante${pendingCount > 1 ? 's' : ''}` : ''}`,
      color: stats.projectsEnRetard > 3 ? 'text-red-600 dark:text-red-400' : stats.projectsEnRetard > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400',
      borderColor: stats.projectsEnRetard > 3 ? 'border-l-red-500' : stats.projectsEnRetard > 0 ? 'border-l-amber-500' : 'border-l-emerald-500',
      screen: 'operationnel' as const,
      progress: stats.projectsTotal > 0 ? ((stats.projectsTotal - stats.projectsEnRetard) / stats.projectsTotal) * 100 : 100,
      current: stats.projectsEnRetard,
    },
    {
      icon: <Activity className="h-4 w-4" />,
      label: 'Performance globale',
      value: `${fmt(stats.healthScore)}/100`,
      sub: 'score santé',
      color: stats.healthScore >= 70 ? 'text-emerald-600 dark:text-emerald-400' : stats.healthScore >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400',
      borderColor: stats.healthScore >= 70 ? 'border-l-emerald-500' : stats.healthScore >= 40 ? 'border-l-amber-500' : 'border-l-red-500',
      screen: 'gouvernance' as const,
      progress: stats.healthScore,
      current: stats.healthScore,
    },
    {
      icon: <ShieldAlert className="h-4 w-4" />,
      label: 'Risques critiques',
      value: `${stats.risquesCritiques}`,
      sub: `sur ${stats.risquesTotal} identifiés`,
      color: stats.risquesCritiques > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400',
      borderColor: stats.risquesCritiques > 0 ? 'border-l-red-500' : 'border-l-emerald-500',
      screen: 'risque' as const,
      progress: stats.risquesTotal > 0 ? ((stats.risquesTotal - stats.risquesCritiques) / stats.risquesTotal) * 100 : 100,
      current: stats.risquesCritiques,
    },
  ];

  return (
    <div className="h-[calc(100vh-3rem)] bg-background text-foreground -m-6 relative overflow-hidden flex flex-col">
      {/* ── Premium gradient header ── */}
      <div className="flex-shrink-0 px-4 md:px-6 pt-3 pb-2 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(211,65%,35%)] text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
            <Crown className="h-4.5 w-4.5" />
          </div>
          <div>
            <h1 className="text-base md:text-lg font-extrabold tracking-tight">Cockpit DG ANSUT</h1>
            <p className="text-xs opacity-80 capitalize">{today}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <PendingDecisionsBadge />
          <DataFreshnessBadge />
          <button
            onClick={() => setActiveScreen('analyse_suta')}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 border border-white/20 text-white text-xs font-semibold hover:bg-white/25 transition-colors"
          >
            <BrainCircuit className="h-3 w-3" /> Analyse SUTA
          </button>
          <button
            onClick={() => setActiveScreen('actions_dg')}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 border border-white/20 text-white text-xs font-semibold hover:bg-white/25 transition-colors"
          >
            <ListChecks className="h-3 w-3" /> Actions DG
          </button>
          <button
            onClick={() => setActiveScreen('data_hub')}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/15 border border-white/20 text-white text-xs font-semibold hover:bg-white/25 transition-colors"
          >
            <Database className="h-3 w-3" /> Données
          </button>
          <ExportCockpitButton stats={stats} />
          {isMobile && (
            <button
              onClick={() => setAlertSheetOpen(true)}
              className="relative flex items-center justify-center h-8 w-8 rounded-lg bg-white/15 border border-white/20"
            >
              <Bell className="h-4 w-4" />
              {criticalCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-xs font-bold flex items-center justify-center">
                  {criticalCount}
                </span>
              )}
            </button>
          )}
          <GlobalStatusBadge score={stats.healthScore} criticalCount={criticalCount} />
        </div>
      </div>

      {/* ── Main Content: Executive Summary + Guidance + Right Panel ── */}
      <div className="flex-1 flex gap-4 px-3 md:px-6 py-3 min-h-0 overflow-hidden">
        {/* Left: Executive Summary + Proactive Guidance */}
        <div className="flex-1 flex flex-col gap-3 min-h-0 overflow-y-auto">
          {/* ── Guidage Proactif — "Que dois-je faire maintenant ?" ── */}
          <ProactiveGuidance stats={stats} />

          {/* ── Bilan de Santé — Remplace le Radar ── */}
          <ExecutiveSummary
            stats={stats}
            onDomainClick={setSelectedDomain}
            activeDomain={selectedDomain}
          />
        </div>

        {/* Right Panel — Alertes et détails */}
        {!isMobile && (
          <div className="w-[300px] flex-shrink-0 overflow-y-auto">
            <DgRightPanel stats={stats} selectedDomain={selectedDomain} onClearDomain={() => setSelectedDomain(null)} />
          </div>
        )}
      </div>

      {/* ── KPI Cards + Compact Widgets — bottom strip ── */}
      <div className="flex-shrink-0 px-3 md:px-6 py-2 border-t border-border bg-card/80 backdrop-blur space-y-1.5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {kpiCards.map((card, i) => (
            <button
              key={i}
              onClick={() => setActiveScreen(card.screen)}
              className={cn(
                'flex flex-col gap-1 px-3 py-2 rounded-xl bg-muted/50 border border-border border-l-[3px] hover:bg-muted hover:border-primary/20 transition-all text-left group',
                card.borderColor
              )}
            >
              <div className="flex items-center justify-between">
                <span className={cn('text-sm', card.color)}>{card.icon}</span>
                <TrendArrow current={card.current} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">{card.label}</p>
                <p className={cn('text-base font-extrabold leading-tight', card.color)}>{card.value}</p>
                <p className="text-xs text-muted-foreground truncate">{card.sub}</p>
              </div>
              <Progress value={card.progress} className="h-1 bg-muted [&>div]:transition-all" />
            </button>
          ))}
        </div>
        {/* P2P Command Center */}
        <P2PCommandCenter />
        {/* Compact widgets */}
        <div className="hidden md:grid grid-cols-5 gap-2">
          <SutaBriefingCompact stats={stats} />
          <AiRecommendationsCompact stats={stats} />
          <PendingDecisionsCompact />
          <DataCompletenessWidget />
          <NextDeadlinesCompact />
        </div>
      </div>

      {/* Mobile: Alert Sheet */}
      {isMobile && (
        <Sheet open={alertSheetOpen} onOpenChange={setAlertSheetOpen}>
          <SheetContent side="bottom" className="rounded-t-2xl h-[70vh]">
            <SheetTitle className="sr-only">Alertes DG</SheetTitle>
            <DgRightPanel stats={stats} selectedDomain={selectedDomain} onClearDomain={() => setSelectedDomain(null)} />
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
