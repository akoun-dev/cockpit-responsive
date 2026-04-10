import { useState } from 'react';
import { useKpiData } from '@/hooks/useKpiData';
import { useKpiTrendData } from '@/hooks/useKpiTrendData';
import { CountKPICard, LineChartKpi, SkeletonKpi, KpiEditDialog } from '@/components/kpi';
import { useAppStore } from '@/stores/useAppStore';
import type { KpiValue } from '@/types';

export function OpeInfraTab() {
  const { data, previousYear, isLoading, refetch } = useKpiData({ screen: 'operationnel', category: 'Infrastructure' });
  const { trends, isLoading: trendLoading } = useKpiTrendData({ screen: 'operationnel', kpiCodes: ['OPE_01', 'OPE_03'] });
  const user = useAppStore((s) => s.user);
  const canEdit = user?.role === 'pmo' || user?.role === 'admin';
  const [editingKpi, setEditingKpi] = useState<KpiValue | null>(null);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SkeletonKpi variant="card" />
        <SkeletonKpi variant="card" />
        <SkeletonKpi variant="card" />
      </div>
    );
  }

  const handleClick = (kpi: KpiValue) => canEdit ? () => setEditingKpi(kpi) : undefined;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {data.map((kpi) => (
          <CountKPICard key={kpi.id} label={kpi.kpiLabel} value={kpi.valueNum} unit={kpi.unit} target={kpi.targetNum ?? undefined} status={kpi.status} previous={previousYear[kpi.kpiCode] ?? undefined} onClick={handleClick(kpi)} />
        ))}
      </div>

      {!trendLoading && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-muted-foreground">Tendances</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {trends.get('OPE_01') && <LineChartKpi label="Progression fibre déployée" data={trends.get('OPE_01')!} unit="km" showTarget />}
            {trends.get('OPE_03') && <LineChartKpi label="Localités connectées" data={trends.get('OPE_03')!} unit="" showTarget />}
          </div>
        </div>
      )}
      <KpiEditDialog kpi={editingKpi} open={!!editingKpi} onOpenChange={(o) => !o && setEditingKpi(null)} onSaved={refetch} />
    </div>
  );
}
