import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DataTable, GaugeChart, CountKPICard, DonutChart, SkeletonKpi } from '@/components/kpi';
import { Badge } from '@/components/ui/badge';
import { getRatioStatus, calculateRatioDeviation } from '@/lib/governance-utils';

export function GovRatiosTab() {
  const { data: ratios, isLoading } = useQuery({
    queryKey: ['governance_ratios'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('governance_ratios')
        .select('*')
        .order('code');
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <SkeletonKpi key={i} variant="gauge" />
        ))}
      </div>
    );
  }

  const all = ratios ?? [];
  const conformeCount = all.filter((r) => getRatioStatus(r.current_value, r.target_value) === 'green').length;
  const warningCount = all.filter((r) => getRatioStatus(r.current_value, r.target_value) === 'orange').length;
  const nonConformeCount = all.filter((r) => getRatioStatus(r.current_value, r.target_value) === 'red').length;
  const total = all.length;
  const conformityRate = total > 0 ? Math.round((conformeCount / total) * 100) : 0;

  const donutData = [
    { name: 'Conforme', value: conformeCount, color: 'hsl(122, 43%, 34%)' },
    { name: 'Attention', value: warningCount, color: 'hsl(42, 97%, 53%)' },
    { name: 'Non conforme', value: nonConformeCount, color: 'hsl(0, 72%, 47%)' },
  ].filter((d) => d.value > 0);

  type KpiStatusLocal = 'green' | 'orange' | 'red' | 'neutral';

  const statusColor = (s: KpiStatusLocal) => {
    if (s === 'green') return 'bg-emerald-500/10 text-emerald-700';
    if (s === 'orange') return 'bg-slate-500/10 text-slate-700';
    return 'bg-red-500/10 text-red-700';
  };

  const statusLabel = (s: KpiStatusLocal) => {
    if (s === 'green') return 'Conforme';
    if (s === 'orange') return 'Attention';
    return 'Non conforme';
  };

  return (
    <div className="space-y-6">
      {/* KPI summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <CountKPICard
          label="Taux de conformité OHADA"
          value={conformityRate}
          unit="%"
          status={conformityRate >= 80 ? 'green' : conformityRate >= 50 ? 'orange' : 'red'}
        />
        <CountKPICard
          label="Ratios conformes"
          value={conformeCount}
          unit={`/ ${total}`}
          status={conformeCount === total ? 'green' : conformeCount >= total * 0.7 ? 'orange' : 'red'}
        />
        <DonutChart
          label="Répartition conformité"
          data={donutData.map((d) => ({ ...d, value: total > 0 ? (d.value / total) * 100 : 0 }))}
          centerValue={`${conformeCount}/${total}`}
          centerLabel="conformes"
        />
      </div>

      {/* Gauges visuelles */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {all.map((r) => {
          const status = getRatioStatus(r.current_value, r.target_value);
          return (
            <GaugeChart
              key={r.id}
              label={r.name}
              value={r.current_value ?? 0}
              max={Math.max((r.target_value ?? 100) * 1.5, (r.current_value ?? 0) * 1.2)}
              target={r.target_value ?? 100}
              unit="%"
              status={status}
            />
          );
        })}
      </div>

      {/* Tableau détaillé avec écart */}
      <DataTable
        columns={[
          { key: 'code', header: 'Code' },
          { key: 'name', header: 'Ratio' },
          { key: 'formula', header: 'Formule' },
          {
            key: 'current_value',
            header: 'Valeur actuelle',
            render: (v) => <span className="font-semibold">{v != null ? `${v}%` : '—'}</span>,
          },
          {
            key: 'target_value',
            header: 'Cible',
            render: (v) => (v != null ? `${v}%` : '—'),
          },
          {
            key: 'ecart',
            header: 'Écart (pts)',
            render: (v) => {
              const dev = Number(v ?? 0);
              return (
                <span className={dev >= 0 ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
                  {dev >= 0 ? '+' : ''}{dev}
                </span>
              );
            },
          },
          {
            key: 'computed_status',
            header: 'Statut',
            render: (v) => {
              const s = v as string;
              const color = s === 'green' ? 'bg-emerald-500/10 text-emerald-700' : s === 'orange' ? 'bg-amber-500/10 text-amber-700' : 'bg-red-500/10 text-red-700';
              const label = s === 'green' ? 'Conforme' : s === 'orange' ? 'Attention' : 'Non conforme';
              return <Badge variant="outline" className={color}>{label}</Badge>;
            },
          },
        ]}
        data={all.map((r) => ({
          code: r.code,
          name: r.name,
          formula: r.formula ?? '',
          current_value: r.current_value,
          target_value: r.target_value,
          ecart: calculateRatioDeviation(Number(r.current_value ?? 0), Number(r.target_value ?? 0)),
          computed_status: getRatioStatus(r.current_value, r.target_value),
        })) as unknown as Record<string, unknown>[]}
        emptyMessage="Aucun ratio enregistré"
      />
    </div>
  );
}
