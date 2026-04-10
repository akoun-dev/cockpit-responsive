import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DataTable, GaugeChart, CountKPICard, SkeletonKpi } from '@/components/kpi';
import { Badge } from '@/components/ui/badge';
import { getSlaStatus, calculateAvgSlaCompliance } from '@/lib/governance-utils';

export function GovP2PTab() {
  const { data: pipelines, isLoading } = useQuery({
    queryKey: ['p2p_timeline'],
    queryFn: async () => {
      const { data, error } = await supabase.from('p2p_timeline').select('*').order('reference');
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SkeletonKpi variant="gauge" />
        <SkeletonKpi variant="chart" />
      </div>
    );
  }

  const all = pipelines ?? [];
  const avgCompliance = calculateAvgSlaCompliance(all);
  const delayed = all.filter((p) => p.status === 'delayed').length;
  const atRisk = all.filter((p) => p.status === 'at_risk').length;
  const completed = all.filter((p) => p.status === 'completed').length;
  const total = all.length;
  const delayedRate = total > 0 ? Math.round((delayed / total) * 100) : 0;

  const statusBadge = (s: string | null) => {
    if (s === 'completed') return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700">Terminé</Badge>;
    if (s === 'delayed') return <Badge variant="outline" className="bg-red-500/10 text-red-700">En retard</Badge>;
    if (s === 'at_risk') return <Badge variant="outline" className="bg-amber-500/10 text-amber-700">À risque</Badge>;
    return <Badge variant="outline" className="bg-blue-500/10 text-blue-700">En cours</Badge>;
  };

  const fmtAmount = (v: unknown) => {
    if (v == null) return '—';
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(v as number);
  };

  return (
    <div className="space-y-6">
      {/* KPIs with centralized thresholds */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <GaugeChart
          label="Conformité SLA moyenne"
          value={avgCompliance}
          max={100}
          target={90}
          unit="%"
          status={getSlaStatus(avgCompliance)}
        />
        <CountKPICard
          label="Processus suivis"
          value={total}
          unit=""
          status="neutral"
        />
        <CountKPICard
          label="En retard"
          value={delayed}
          unit={`(${delayedRate}%)`}
          status={delayed === 0 ? 'green' : delayed <= total * 0.1 ? 'orange' : 'red'}
        />
        <CountKPICard
          label="À risque"
          value={atRisk}
          unit=""
          status={atRisk === 0 ? 'green' : 'orange'}
        />
      </div>

      <DataTable
        columns={[
          { key: 'reference' as const, header: 'Réf.' },
          { key: 'supplier_name' as const, header: 'Fournisseur' },
          { key: 'description' as const, header: 'Description' },
          { key: 'amount' as const, header: 'Montant', render: (v) => fmtAmount(v) },
          { key: 'current_step' as const, header: 'Étape actuelle' },
          {
            key: 'sla_compliance' as const,
            header: 'SLA %',
            render: (v) => {
              const val = v != null ? Number(v) : null;
              const status = val != null ? getSlaStatus(val) : 'neutral';
              const color = status === 'green' ? 'text-emerald-600' : status === 'orange' ? 'text-amber-600' : 'text-red-600';
              return <span className={`font-semibold ${color}`}>{val != null ? `${val}%` : '—'}</span>;
            },
          },
          { key: 'status' as const, header: 'Statut', render: (v) => statusBadge(v as string) },
        ]}
        data={(all) as unknown as Record<string, unknown>[]}
        emptyMessage="Aucun processus P2P enregistré"
      />
    </div>
  );
}
