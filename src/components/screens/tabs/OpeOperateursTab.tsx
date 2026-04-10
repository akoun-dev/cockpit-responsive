import { useState } from 'react';
import { useKpiData } from '@/hooks/useKpiData';
import { KPICard, SkeletonKpi, KpiEditDialog } from '@/components/kpi';
import { useAppStore } from '@/stores/useAppStore';
import type { KpiValue } from '@/types';

export function OpeOperateursTab() {
  const { data, previousYear, isLoading, refetch } = useKpiData({ screen: 'operationnel', category: 'Relations opérateurs' });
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

  const handleClick = (kpi: KpiValue) => canEdit ? () => setEditingKpi(kpi) : undefined;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {data.map((kpi) => (
        <KPICard key={kpi.id} label={kpi.kpiLabel} value={kpi.valueNum} unit={kpi.unit} target={kpi.targetNum ?? undefined} status={kpi.status} previousValue={previousYear[kpi.kpiCode]} onClick={handleClick(kpi)} />
      ))}
      <KpiEditDialog kpi={editingKpi} open={!!editingKpi} onOpenChange={(o) => !o && setEditingKpi(null)} onSaved={refetch} />
    </div>
  );
}
