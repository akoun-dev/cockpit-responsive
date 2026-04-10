import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { GaugeChart, BarChartKpi, SkeletonKpi } from '@/components/kpi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Target, Wallet, AlertTriangle, Clock, TrendingUp } from 'lucide-react';
import type { PtaFilterState } from './PtaFilters';

interface Props {
  filters: PtaFilterState;
}

export function PtaSyntheseTab({ filters }: Props) {
  const { data: objectives, isLoading: loadingObj } = useQuery({
    queryKey: ['pta_objectives'],
    queryFn: async () => {
      const { data, error } = await supabase.from('pta_objectives').select('*').order('reference');
      if (error) throw error;
      return data;
    },
  });

  const { data: activities, isLoading: loadingAct } = useQuery({
    queryKey: ['pta_activities'],
    queryFn: async () => {
      const { data, error } = await supabase.from('pta_activities').select('*, pta_objectives!inner(reference, name, strategic_axis, weight)').order('reference');
      if (error) throw error;
      return data;
    },
  });

  if (loadingObj || loadingAct) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <SkeletonKpi key={i} variant="gauge" />)}
      </div>
    );
  }

  // Apply filters to objectives
  let filteredObj = objectives ?? [];
  if (filters.axis) filteredObj = filteredObj.filter((o) => o.strategic_axis === filters.axis);
  if (filters.responsible) filteredObj = filteredObj.filter((o) => o.responsible_name === filters.responsible || o.responsible_direction === filters.responsible);

  const filteredObjIds = new Set(filteredObj.map((o) => o.id));

  let filteredAct = (activities ?? []).filter((a) => filteredObjIds.has(a.objective_id));
  if (filters.status) filteredAct = filteredAct.filter((a) => a.status === filters.status);
  if (filters.quarter) filteredAct = filteredAct.filter((a) => a.quarter === filters.quarter);

  // KPI calculations
  const totalObj = filteredObj.length;
  const totalAct = filteredAct.length;

  // Weighted progress
  const totalWeight = filteredObj.reduce((s, o) => s + (o.weight ?? 1), 0);
  const weightedProgress = totalWeight > 0
    ? Math.round(filteredObj.reduce((s, o) => {
        const rate = o.target_value ? ((o.current_value ?? 0) / o.target_value) * 100 : 0;
        return s + rate * (o.weight ?? 1);
      }, 0) / totalWeight)
    : 0;

  // Budget
  const budgetAllocated = filteredObj.reduce((s, o) => s + (o.budget_allocated ?? 0), 0);
  const budgetConsumed = filteredObj.reduce((s, o) => s + (o.budget_consumed ?? 0), 0);
  const budgetRate = budgetAllocated > 0 ? Math.round((budgetConsumed / budgetAllocated) * 100) : 0;

  // Delayed activities
  const delayedAct = filteredAct.filter((a) => a.status === 'delayed').length;

  // Alignment
  const alignment = weightedProgress - budgetRate;
  const alignmentStatus = Math.abs(alignment) <= 10 ? 'green' : alignment > 10 ? 'green' : 'red';

  // Progress by strategic axis
  const axisMap = new Map<string, { sum: number; count: number; budgetAlloc: number; budgetCons: number }>();
  filteredObj.forEach((o) => {
    const axis = o.strategic_axis || 'Non classé';
    const entry = axisMap.get(axis) ?? { sum: 0, count: 0, budgetAlloc: 0, budgetCons: 0 };
    entry.sum += o.target_value ? ((o.current_value ?? 0) / o.target_value) * 100 : 0;
    entry.count++;
    entry.budgetAlloc += o.budget_allocated ?? 0;
    entry.budgetCons += o.budget_consumed ?? 0;
    axisMap.set(axis, entry);
  });
  const axisData = Array.from(axisMap.entries())
    .map(([name, { sum, count }]) => ({
      name: name.length > 30 ? name.slice(0, 27) + '…' : name,
      value: Math.round(sum / count),
      target: 100,
    }))
    .sort((a, b) => b.value - a.value);

  // Status distribution
  const statusLabels: Record<string, string> = { completed: 'Terminé', in_progress: 'En cours', delayed: 'En retard', not_started: 'Non démarré' };
  const statusMap = new Map<string, number>();
  filteredAct.forEach((a) => {
    const s = a.status ?? 'not_started';
    statusMap.set(s, (statusMap.get(s) ?? 0) + 1);
  });
  const statusData = Array.from(statusMap.entries())
    .map(([name, value]) => ({ name: statusLabels[name] ?? name, value }));

  const fmtBudget = (v: number) => {
    if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mrd`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(0)} M`;
    return new Intl.NumberFormat('fr-FR').format(v);
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <GaugeChart
          label="Avancement global"
          value={weightedProgress}
          max={100}
          target={100}
          unit="%"
          status={weightedProgress >= 70 ? 'green' : weightedProgress >= 40 ? 'orange' : 'red'}
        />
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Wallet className="h-4 w-4" /> Budget consommé
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{budgetRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {fmtBudget(budgetConsumed)} / {fmtBudget(budgetAllocated)} FCFA
            </p>
            <Progress value={budgetRate} className="mt-2 h-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" /> Activités en retard
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className={`text-2xl font-bold ${delayedAct > 0 ? 'text-destructive' : 'text-emerald-600'}`}>
                {delayedAct}
              </span>
              <span className="text-sm text-muted-foreground">/ {totalAct}</span>
            </div>
            {delayedAct > 0 && (
              <Badge variant="outline" className="mt-2 bg-destructive/10 text-destructive">
                <AlertTriangle className="mr-1 h-3 w-3" /> Attention requise
              </Badge>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4" /> Alignement Budget/Avancement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${alignmentStatus === 'green' ? 'text-emerald-600' : 'text-destructive'}`}>
              {alignment > 0 ? '+' : ''}{alignment}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {Math.abs(alignment) <= 10 ? 'Bien aligné' : alignment > 10 ? 'Avancement supérieur au budget' : 'Budget sur-exécuté'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="text-center">
          <CardContent className="pt-4 pb-3">
            <div className="text-2xl font-bold text-primary">{totalObj}</div>
            <p className="text-xs text-muted-foreground">Objectifs</p>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="pt-4 pb-3">
            <div className="text-2xl font-bold text-primary">{totalAct}</div>
            <p className="text-xs text-muted-foreground">Activités</p>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="pt-4 pb-3">
            <div className="text-2xl font-bold text-emerald-600">
              {filteredAct.filter((a) => a.status === 'completed').length}
            </div>
            <p className="text-xs text-muted-foreground">Terminées</p>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="pt-4 pb-3">
            <div className="text-2xl font-bold text-blue-600">
              {filteredAct.filter((a) => a.status === 'in_progress').length}
            </div>
            <p className="text-xs text-muted-foreground">En cours</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {axisData.length > 0 && (
          <BarChartKpi label="Avancement moyen par axe stratégique (%)" data={axisData} unit="%" orientation="horizontal" showTarget />
        )}
        {statusData.length > 0 && (
          <BarChartKpi label="Répartition des activités par statut" data={statusData} unit="activités" />
        )}
      </div>

      {/* Objectives progress list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Avancement par objectif</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {filteredObj.map((o) => {
            const rate = o.target_value ? Math.round(((o.current_value ?? 0) / o.target_value) * 100) : 0;
            return (
              <div key={o.id} className="flex items-center gap-3">
                <span className="w-16 text-xs font-mono text-muted-foreground shrink-0">{o.reference}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{o.name}</p>
                  <Progress value={rate} className="mt-1 h-1.5" />
                </div>
                <span className="text-sm font-semibold w-12 text-right">{rate}%</span>
                <Badge variant="outline" className={`text-xs ${rate >= 70 ? 'bg-emerald-500/10 text-emerald-700' : rate >= 40 ? 'bg-amber-500/10 text-amber-700' : 'bg-red-500/10 text-red-700'}`}>
                  {o.strategic_axis?.split(' ').slice(0, 3).join(' ')}
                </Badge>
              </div>
            );
          })}
          {filteredObj.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Aucun objectif avec ces filtres</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
