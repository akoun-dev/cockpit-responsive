import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DataTable, CountKPICard, GaugeChart, DonutChart, SkeletonKpi } from '@/components/kpi';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  calculateCompletionRate,
  getCompletionStatus,
  calculateOverdueRate,
  getOverdueStatus,
} from '@/lib/governance-utils';

export function GovCalendrierTab() {
  const { data: events, isLoading } = useQuery({
    queryKey: ['governance_calendar'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('governance_calendar')
        .select('*')
        .order('due_date');
      if (error) throw error;
      return data;
    },
  });

  const { data: slaAlerts } = useQuery({
    queryKey: ['sla_alerts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('sla_alerts').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonKpi variant="chart" />
      </div>
    );
  }

  const all = events ?? [];
  const completed = all.filter((e) => e.status === 'completed').length;
  const pending = all.filter((e) => e.status === 'pending').length;
  const overdue = all.filter((e) => e.status === 'overdue').length;
  const inProgress = all.filter((e) => e.status === 'in_progress').length;
  const total = all.length;

  const completionRate = calculateCompletionRate(completed, total);
  const overdueRate = calculateOverdueRate(overdue, total);

  // Donut par type d'événement
  const typeMap = new Map<string, number>();
  all.forEach((e) => {
    const t = e.event_type || 'Autre';
    typeMap.set(t, (typeMap.get(t) || 0) + 1);
  });
  const COLORS = [
    'hsl(212, 66%, 39%)', 'hsl(27, 87%, 54%)', 'hsl(122, 43%, 34%)',
    'hsl(42, 97%, 53%)', 'hsl(0, 72%, 47%)', 'hsl(280, 50%, 50%)',
  ];
  const typeDonut = Array.from(typeMap.entries()).map(([name, count], i) => ({
    name,
    value: total > 0 ? (count / total) * 100 : 0,
    color: COLORS[i % COLORS.length],
  }));

  const statusBadge = (s: string | null) => {
    if (s === 'completed') return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700">Réalisé</Badge>;
    if (s === 'overdue') return <Badge variant="outline" className="bg-red-500/10 text-red-700">En retard</Badge>;
    if (s === 'in_progress') return <Badge variant="outline" className="bg-blue-500/10 text-blue-700">En cours</Badge>;
    return <Badge variant="outline" className="bg-amber-500/10 text-amber-700">En attente</Badge>;
  };

  const fmtDate = (d: string | null) => {
    if (!d) return '—';
    try { return format(new Date(d), 'dd MMM yyyy', { locale: fr }); } catch { return d; }
  };

  return (
    <div className="space-y-6">
      {/* KPI cards with thresholds */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <CountKPICard label="Total événements" value={total} unit="" status="neutral" />
        <CountKPICard label="Réalisés" value={completed} unit={`/ ${total}`} status={getCompletionStatus(completionRate)} />
        <GaugeChart
          label="Taux de réalisation"
          value={Math.round(completionRate)}
          max={100}
          target={80}
          unit="%"
          status={getCompletionStatus(completionRate)}
        />
        <GaugeChart
          label="Taux de retard"
          value={Math.round(overdueRate)}
          max={100}
          target={10}
          unit="%"
          status={getOverdueStatus(overdueRate)}
        />
      </div>

      {/* Row 2: counts + donut */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <CountKPICard label="En attente" value={pending} unit="" status={pending > total * 0.5 ? 'orange' : 'neutral'} />
        <CountKPICard label="En retard" value={overdue} unit="" status={overdue > 0 ? 'red' : 'green'} />
        <DonutChart
          label="Répartition par type"
          data={typeDonut}
          centerValue={String(total)}
          centerLabel="événements"
        />
      </div>

      {/* Calendar events table */}
      <DataTable
        columns={[
          { key: 'title' as const, header: 'Événement' },
          { key: 'event_type' as const, header: 'Type' },
          { key: 'due_date' as const, header: 'Échéance', render: (v) => fmtDate(v as string) },
          { key: 'responsible_direction' as const, header: 'Direction' },
          { key: 'status' as const, header: 'Statut', render: (v) => statusBadge(v as string) },
          { key: 'recurrence' as const, header: 'Récurrence' },
        ]}
        data={(all) as unknown as Record<string, unknown>[]}
        emptyMessage="Aucun événement enregistré"
      />

      {/* SLA Alerts */}
      {slaAlerts && slaAlerts.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">Alertes SLA</h3>
          <DataTable
            columns={[
              { key: 'title' as const, header: 'Alerte' },
              { key: 'alert_type' as const, header: 'Type' },
              { key: 'entity_type' as const, header: 'Entité' },
              { key: 'days_overdue' as const, header: 'Jours dépassés', render: (v) => <span className="font-semibold text-red-600">{v != null ? `+${v}j` : '—'}</span> },
              { key: 'sla_target' as const, header: 'SLA cible (j)', render: (v) => v != null ? `${v}j` : '—' },
              {
                key: 'status' as const,
                header: 'Statut',
                render: (v) => (
                  <Badge variant="outline" className={v === 'resolved' ? 'bg-emerald-500/10 text-emerald-700' : 'bg-red-500/10 text-red-700'}>
                    {v === 'resolved' ? 'Résolu' : 'Actif'}
                  </Badge>
                ),
              },
            ]}
            data={(slaAlerts ?? []) as unknown as Record<string, unknown>[]}
            emptyMessage="Aucune alerte SLA"
          />
        </div>
      )}
    </div>
  );
}
