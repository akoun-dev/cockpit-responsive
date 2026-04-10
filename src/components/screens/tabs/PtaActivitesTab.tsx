import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DataTable, BarChartKpi, SkeletonKpi } from '@/components/kpi';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PtaActivityDetailPanel } from './PtaActivityDetailPanel';
import type { PtaFilterState } from './PtaFilters';

interface Props {
  filters: PtaFilterState;
}

export function PtaActivitesTab({ filters }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: activities, isLoading } = useQuery({
    queryKey: ['pta_activities'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pta_activities')
        .select('*, pta_objectives!inner(reference, name, strategic_axis)')
        .order('reference');
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) return <SkeletonKpi variant="chart" />;

  const statusBadge = (s: string | null) => {
    const map: Record<string, { label: string; cls: string }> = {
      completed: { label: 'Terminé', cls: 'bg-emerald-500/10 text-emerald-700' },
      in_progress: { label: 'En cours', cls: 'bg-blue-500/10 text-blue-700' },
      delayed: { label: 'En retard', cls: 'bg-red-500/10 text-red-700' },
      not_started: { label: 'Non démarré', cls: 'bg-muted text-muted-foreground' },
    };
    const m = map[s ?? ''] ?? map.not_started;
    return <Badge variant="outline" className={m.cls}>{m.label}</Badge>;
  };

  const fmtDate = (d: string | null) => {
    if (!d) return '—';
    try { return format(new Date(d), 'dd/MM/yyyy', { locale: fr }); } catch { return d; }
  };

  type JoinedObjective = { reference: string; name: string; strategic_axis: string };
  let rows = (activities ?? []).map((a) => {
    const obj = a.pta_objectives as unknown as JoinedObjective | null;
    return {
      ...a,
      objective_ref: obj?.reference ?? '',
      objective_name: obj?.name ?? '',
      strategic_axis: obj?.strategic_axis ?? '',
    };
  });

  // Apply filters
  if (filters.axis) rows = rows.filter((r) => r.strategic_axis === filters.axis);
  if (filters.status) rows = rows.filter((r) => r.status === filters.status);
  if (filters.quarter) rows = rows.filter((r) => r.quarter === filters.quarter);
  if (filters.responsible) rows = rows.filter((r) => r.responsible_name === filters.responsible);

  // Bar chart: progress by quarter
  const quarterMap = new Map<string, { sum: number; count: number }>();
  rows.forEach((a) => {
    const key = `T${a.quarter}`;
    const entry = quarterMap.get(key) ?? { sum: 0, count: 0 };
    entry.sum += a.progress ?? 0;
    entry.count++;
    quarterMap.set(key, entry);
  });
  const quarterData = Array.from(quarterMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, { sum, count }]) => ({ name, value: Math.round(sum / count), target: 100 }));

  // Bar chart: progress by status
  const statusMap = new Map<string, number>();
  rows.forEach((a) => {
    const s = a.status ?? 'not_started';
    statusMap.set(s, (statusMap.get(s) ?? 0) + 1);
  });
  const statusLabels: Record<string, string> = { completed: 'Terminé', in_progress: 'En cours', delayed: 'En retard', not_started: 'Non démarré' };
  const statusData = Array.from(statusMap.entries())
    .map(([name, value]) => ({ name: statusLabels[name] ?? name, value }));

  const selectedActivity = selectedId ? rows.find((r) => r.id === selectedId) : null;

  return (
    <div className="space-y-6">
      {rows.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BarChartKpi label="Avancement moyen par trimestre (%)" data={quarterData} unit="%" showTarget />
          <BarChartKpi label="Répartition par statut" data={statusData} unit="activités" />
        </div>
      )}

      <DataTable
        columns={[
          { key: 'reference' as const, header: 'Réf.' },
          { key: 'name' as const, header: 'Activité' },
          { key: 'objective_ref' as const, header: 'Objectif' },
          { key: 'quarter' as const, header: 'Trim.', render: (v) => `T${v}` },
          { key: 'responsible_name' as const, header: 'Responsable' },
          {
            key: 'progress' as const,
            header: 'Avancement',
            render: (v) => (
              <div className="flex items-center gap-2 min-w-[120px]">
                <Progress value={Number(v) || 0} className="h-2 flex-1" />
                <span className="text-xs font-medium">{String(v ?? 0)}%</span>
              </div>
            ),
          },
          { key: 'planned_end_date' as const, header: 'Fin prévue', render: (v) => fmtDate(v as string) },
          { key: 'status' as const, header: 'Statut', render: (v) => statusBadge(v as string) },
        ]}
        data={rows as unknown as Record<string, unknown>[]}
        emptyMessage="Aucune activité PTA enregistrée"
        pageSize={12}
        onRowClick={(row) => setSelectedId(String(row.id ?? ''))}
      />

      {selectedActivity && (
        <PtaActivityDetailPanel
          activity={selectedActivity}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
