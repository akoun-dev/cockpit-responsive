import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DataTable, GaugeChart, BarChartKpi, SkeletonKpi } from '@/components/kpi';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, TrendingUp, AlertTriangle } from 'lucide-react';
import { PtaObjectifDetailPanel } from './PtaObjectifDetailPanel';
import type { PtaFilterState } from './PtaFilters';

interface Props {
  filters: PtaFilterState;
}

export function PtaObjectifsTab({ filters }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: objectives, isLoading } = useQuery({
    queryKey: ['pta_objectives'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pta_objectives')
        .select('*')
        .order('reference');
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <SkeletonKpi key={i} variant="gauge" />)}
      </div>
    );
  }

  // Apply filters
  let filtered = objectives ?? [];
  if (filters.axis) filtered = filtered.filter((o) => o.strategic_axis === filters.axis);
  if (filters.responsible) filtered = filtered.filter((o) => o.responsible_name === filters.responsible || o.responsible_direction === filters.responsible);

  const total = filtered.length;
  const avgProgress = total > 0
    ? Math.round(filtered.reduce((s, o) => s + ((o.current_value ?? 0) / (o.target_value ?? 100)) * 100, 0) / total)
    : 0;
  const atRisk = filtered.filter((o) => {
    const rate = (o.current_value ?? 0) / (o.target_value ?? 100);
    return rate < 0.5;
  }).length;

  const progressData = filtered.map((o) => ({
    name: o.reference,
    value: o.target_value ? Math.round(((o.current_value ?? 0) / o.target_value) * 100) : 0,
    target: 100,
  }));

  const axisMap = new Map<string, { sum: number; count: number }>();
  filtered.forEach((o) => {
    const axis = o.strategic_axis || 'Non classé';
    const entry = axisMap.get(axis) ?? { sum: 0, count: 0 };
    entry.sum += o.target_value ? ((o.current_value ?? 0) / o.target_value) * 100 : 0;
    entry.count++;
    axisMap.set(axis, entry);
  });
  const axisData = Array.from(axisMap.entries())
    .map(([name, { sum, count }]) => ({ name: name.length > 30 ? name.slice(0, 27) + '…' : name, value: Math.round(sum / count), target: 100 }))
    .sort((a, b) => b.value - a.value);

  const priorityBadge = (p: string | null) => {
    if (p === 'high') return <Badge variant="outline" className="bg-red-500/10 text-red-700">Haute</Badge>;
    if (p === 'low') return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700">Basse</Badge>;
    return <Badge variant="outline" className="bg-amber-500/10 text-amber-700">Moyenne</Badge>;
  };

  const fmtBudget = (v: unknown) => {
    if (v == null || v === 0) return '—';
    return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(v as number);
  };

  const selectedObj = selectedId ? filtered.find((o) => o.id === selectedId) : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Objectifs PTA</CardTitle></CardHeader>
          <CardContent className="flex items-center gap-2"><Target className="h-5 w-5 text-primary" /><span className="text-2xl font-bold">{total}</span></CardContent>
        </Card>
        <GaugeChart label="Avancement moyen" value={avgProgress} max={100} target={100} unit="%" status={avgProgress >= 70 ? 'green' : avgProgress >= 40 ? 'orange' : 'red'} />
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">En bonne voie</CardTitle></CardHeader>
          <CardContent className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-emerald-500" /><span className="text-2xl font-bold">{total - atRisk}</span></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">À risque (&lt;50%)</CardTitle></CardHeader>
          <CardContent className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-red-500" /><span className="text-2xl font-bold">{atRisk}</span></CardContent>
        </Card>
      </div>

      {progressData.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BarChartKpi label="Avancement par objectif (%)" data={progressData} unit="%" showTarget />
          {axisData.length > 1 && (
            <BarChartKpi label="Avancement moyen par axe stratégique (%)" data={axisData} unit="%" orientation="horizontal" showTarget />
          )}
        </div>
      )}

      <DataTable
        columns={[
          { key: 'reference' as const, header: 'Réf.' },
          { key: 'name' as const, header: 'Objectif' },
          { key: 'strategic_axis' as const, header: 'Axe' },
          { key: 'responsible_direction' as const, header: 'Direction' },
          { key: 'priority' as const, header: 'Priorité', render: (v) => priorityBadge(v as string) },
          {
            key: 'current_value' as const,
            header: 'Réalisé',
            render: (v, row) => {
              const r = row as Record<string, unknown>;
              return <span className="font-semibold">{v != null ? String(v) : '—'}{r.unit ? ` ${String(r.unit)}` : ''}</span>;
            },
          },
          {
            key: 'target_value' as const,
            header: 'Cible',
            render: (v, row) => {
              const r = row as Record<string, unknown>;
              return v != null ? `${String(v)}${r.unit ? ` ${String(r.unit)}` : ''}` : '—';
            },
          },
          { key: 'budget_allocated' as const, header: 'Budget alloué', render: (v) => fmtBudget(v) },
        ]}
        data={filtered as unknown as Record<string, unknown>[]}
        emptyMessage="Aucun objectif PTA enregistré"
        pageSize={15}
        onRowClick={(row) => setSelectedId(String((row as Record<string, unknown>).id))}
      />

      {selectedObj && (
        <PtaObjectifDetailPanel
          objective={selectedObj as unknown as Parameters<typeof PtaObjectifDetailPanel>[0]['objective']}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
