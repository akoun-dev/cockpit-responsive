import { useEffect, useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { useDashboardPreferences } from '@/hooks/useDashboardPreferences';
import { useKpiData } from '@/hooks/useKpiData';
import { SkeletonKpi } from '@/components/kpi';
import { StrategicHero } from '@/components/screens/dashboard/StrategicHero';
import { AccueilDomainKpis } from '@/components/screens/dashboard/AccueilDomainKpis';
import { StrategicCard } from '@/components/screens/dashboard/StrategicCard';
import { PendingDecisionsBlock } from '@/components/screens/dashboard/PendingDecisionsBlock';
import { SutaBriefingCard } from '@/components/screens/dashboard/SutaBriefingCard';
import { P2PFluxWidget } from '@/components/screens/dashboard/P2PFluxWidget';
import { StrategicProcessFlow } from '@/components/screens/dashboard/StrategicProcessFlow';
import { CodirDirectory } from '@/components/screens/dashboard/CodirDirectory';
import { DataFreshnessWidget } from '@/components/screens/dashboard/DataFreshnessWidget';
import { AiRecommendations } from '@/components/screens/dashboard/AiRecommendations';
import { DraggableWidgetGrid } from '@/components/screens/dashboard/DraggableWidgetGrid';
import { DashboardSettingsButton } from '@/components/screens/dashboard/DashboardSettingsDialog';
import { ExportButtons } from '@/components/layout/ExportButtons';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BarChart3, FolderKanban, ShieldAlert, MapPin, GripVertical, Check, Clock } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

function formatAmount(v: number) {
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mds`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(0)} M`;
  return v.toLocaleString('fr-FR');
}

export function AccueilScreen() {
  const { setHealthScore, presentationMode } = useAppStore();
  const { data: stats, isLoading } = useDashboardStats();
  const { prefs, visibleWidgets, reorderWidgets, savePrefs, resetToDefaults } = useDashboardPreferences();
  const { data: kpiData } = useKpiData({ screen: 'accueil' });
  const [editMode, setEditMode] = useState(false);

  // R03: Fetch last global update date
  const { data: lastUpdate } = useQuery({
    queryKey: ['accueil-last-update'],
    queryFn: async () => {
      const { data } = await supabase
        .from('kpi_values')
        .select('updated_at')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data?.updated_at ?? null;
    },
    staleTime: 60_000,
  });

  useEffect(() => {
    if (stats?.healthScore != null) setHealthScore(stats.healthScore);
  }, [stats?.healthScore, setHealthScore]);

  if (isLoading || !stats) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="h-40 rounded-2xl bg-muted animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonKpi key={i} variant="card" />)}
        </div>
      </div>
    );
  }

  const projectsOnTrack = stats.projectsTotal - stats.projectsEnRetard - stats.projectsCritiques;

  function getLevel(value: number, thresholds: [number, number]) {
    if (value >= thresholds[0]) return 'ok' as const;
    if (value >= thresholds[1]) return 'warning' as const;
    return 'critical' as const;
  }

  // Widget registry — maps widget IDs to their rendered components
  const widgetRegistry: Record<string, React.ReactNode> = {
    strategic_banner: <StrategicHero />,
    dashboard_summary: (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StrategicCard
          icon={<BarChart3 className="h-5 w-5" />}
          title="Budget Exécution"
          mainValue={`${stats.budgetExecution.toFixed(0)}`}
          mainUnit="%"
          subMetrics={[
            { label: 'Engagé', value: formatAmount(stats.budgetEngage), level: 'neutral' },
            { label: 'Disponible', value: formatAmount(stats.budgetDisponible), level: stats.budgetDisponible < 0 ? 'critical' : 'ok' },
          ]}
          level={getLevel(stats.budgetExecution, [80, 60])}
          screen="finance"
          delay={0}
          trend={stats.budgetExecution >= 80 ? 'up' : stats.budgetExecution >= 40 ? 'stable' : 'down'}
        />
        <StrategicCard
          icon={<FolderKanban className="h-5 w-5" />}
          title="Projets Stratégiques"
          mainValue={stats.projectsTotal}
          subMetrics={[
            { label: 'Dans les délais', value: projectsOnTrack, level: 'ok' },
            { label: 'En retard', value: stats.projectsEnRetard, level: stats.projectsEnRetard > 0 ? 'warning' : 'ok' },
            { label: 'Critiques', value: stats.projectsCritiques, level: stats.projectsCritiques > 0 ? 'critical' : 'ok' },
          ]}
          level={stats.projectsCritiques > 3 ? 'critical' : stats.projectsEnRetard > 5 ? 'warning' : 'ok'}
          screen="projets"
          delay={80}
          trend={stats.projectsCritiques > 3 ? 'down' : stats.projectsEnRetard > 5 ? 'stable' : 'up'}
        />
        <StrategicCard
          icon={<MapPin className="h-5 w-5" />}
          title="Couverture Nationale"
          mainValue={stats.coverageZones}
          mainUnit="zones"
          subMetrics={[
            { label: 'Sites actifs', value: stats.sitesActifs, level: 'ok' },
            { label: 'En construction', value: stats.sitesConstruction, level: 'neutral' },
          ]}
          level={getLevel(stats.coverageZones, [100, 50])}
          screen="cartographie"
          delay={160}
          trend={stats.coverageZones >= 100 ? 'up' : 'stable'}
        />
        <StrategicCard
          icon={<ShieldAlert className="h-5 w-5" />}
          title="Risques Stratégiques"
          mainValue={stats.risquesTotal}
          subMetrics={[
            { label: 'Critiques', value: stats.risquesCritiques, level: stats.risquesCritiques > 0 ? 'critical' : 'ok' },
            { label: 'Modérés', value: stats.risquesModeres, level: stats.risquesModeres > 0 ? 'warning' : 'ok' },
            { label: 'Sous contrôle', value: stats.risquesSousControle, level: 'ok' },
          ]}
          level={stats.risquesCritiques > 2 ? 'critical' : stats.risquesCritiques > 0 ? 'warning' : 'ok'}
          screen="risque"
          delay={240}
          trend={stats.risquesCritiques > 2 ? 'down' : stats.risquesCritiques === 0 ? 'up' : 'stable'}
        />
      </div>
    ),
    domain_gouvernance: <AccueilDomainKpis />,
    health_score: <StrategicProcessFlow />,
    pending_decisions: <PendingDecisionsBlock />,
    ag_countdown: <AiRecommendations />,
    domain_finance: <CodirDirectory />,
    domain_operationnel: <DataFreshnessWidget />,
    domain_rh: !presentationMode ? <SutaBriefingCard /> : null,
    domain_risque: !presentationMode ? <P2PFluxWidget /> : null,
  };

  // Build draggable items from visible widgets order
  const draggableItems = visibleWidgets
    .filter((id) => widgetRegistry[id] != null)
    .map((id) => ({ id, node: widgetRegistry[id] }));

  return (
    <div className={cn('max-w-6xl mx-auto', presentationMode ? 'space-y-12' : 'space-y-8')}>
      {/* R03: Date MAJ + R07: Export + Edit toolbar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-foreground">Cockpit de Pilotage DG</h1>
          <p className="text-xs text-muted-foreground hidden sm:block">Vue stratégique consolidée de l'ANSUT — indicateurs clés, alertes et aide à la décision.</p>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdate && (
            <Badge variant="outline" className="text-xs gap-1 text-muted-foreground">
              <Clock className="h-3 w-3" />
              MAJ {formatDistanceToNow(parseISO(lastUpdate), { addSuffix: true, locale: fr })}
            </Badge>
          )}
          {kpiData && <ExportButtons data={kpiData} screenLabel="Accueil" />}
        <DashboardSettingsButton prefs={prefs} onSave={savePrefs} onReset={resetToDefaults} />
        <Button
          variant={editMode ? 'default' : 'outline'}
          size="sm"
          className="gap-1.5"
          onClick={() => setEditMode(!editMode)}
        >
          {editMode ? <Check className="h-4 w-4" /> : <GripVertical className="h-4 w-4" />}
          {editMode ? 'Terminer' : 'Réorganiser'}
        </Button>
      </div>

      <DraggableWidgetGrid
        items={draggableItems}
        onReorder={reorderWidgets}
        editMode={editMode}
      />
        </div>
      </div>
  );
}
