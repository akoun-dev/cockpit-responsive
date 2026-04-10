import { useState } from 'react';
import { useKpiData } from '@/hooks/useKpiData';
import { TrafficLight, SkeletonKpi, KpiEditDialog } from '@/components/kpi';
import { useAppStore } from '@/stores/useAppStore';
import type { KpiValue } from '@/types';

export function RisStrategiqueTab() {
  const { data, isLoading, refetch } = useKpiData({ screen: 'risque', category: 'Stratégique' });
  const user = useAppStore((s) => s.user);
  const canEdit = user?.role === 'pmo' || user?.role === 'admin';
  const [editingKpi, setEditingKpi] = useState<KpiValue | null>(null);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SkeletonKpi variant="card" />
        <SkeletonKpi variant="card" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {data.map((kpi) => (
        <TrafficLight
          key={kpi.id}
          label={kpi.kpiLabel}
          value={kpi.valueNum}
          status={kpi.status}
          displayValue={`${kpi.valueNum ?? 'N/D'} / ${kpi.targetNum ?? ''}`}
          onClick={canEdit ? () => setEditingKpi(kpi) : undefined}
        />
      ))}
      <KpiEditDialog kpi={editingKpi} open={!!editingKpi} onOpenChange={(o) => !o && setEditingKpi(null)} onSaved={refetch} />
    </div>
  );
}
