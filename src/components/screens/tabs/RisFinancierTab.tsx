import { useState } from 'react';
import { useKpiData } from '@/hooks/useKpiData';
import { GaugeChart, SkeletonKpi, KpiEditDialog } from '@/components/kpi';
import { useAppStore } from '@/stores/useAppStore';
import type { KpiValue } from '@/types';

export function RisFinancierTab() {
  const { data, isLoading, refetch } = useKpiData({ screen: 'risque', category: 'Financier' });
  const user = useAppStore((s) => s.user);
  const canEdit = user?.role === 'pmo' || user?.role === 'admin';
  const [editingKpi, setEditingKpi] = useState<KpiValue | null>(null);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SkeletonKpi variant="gauge" />
        <SkeletonKpi variant="gauge" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {data.map((kpi) => (
        <GaugeChart
          key={kpi.id}
          label={kpi.kpiLabel}
          value={kpi.valueNum ?? 0}
          max={100}
          target={kpi.targetNum ?? 80}
          unit={kpi.unit}
          status={kpi.status}
          onClick={canEdit ? () => setEditingKpi(kpi) : undefined}
        />
      ))}
      <KpiEditDialog kpi={editingKpi} open={!!editingKpi} onOpenChange={(o) => !o && setEditingKpi(null)} onSaved={refetch} />
    </div>
  );
}
