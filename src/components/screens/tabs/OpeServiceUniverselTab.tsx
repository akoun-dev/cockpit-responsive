import { useState } from 'react';
import { useKpiData } from '@/hooks/useKpiData';
import { CountKPICard, SkeletonKpi, KpiEditDialog } from '@/components/kpi';
import { useAppStore } from '@/stores/useAppStore';
import type { KpiValue } from '@/types';

export function OpeServiceUniverselTab() {
  const { data, previousYear, isLoading, refetch } = useKpiData({ screen: 'operationnel', category: 'Service universel' });
  const user = useAppStore((s) => s.user);
  const canEdit = user?.role === 'pmo' || user?.role === 'admin';
  const [editingKpi, setEditingKpi] = useState<KpiValue | null>(null);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <SkeletonKpi key={i} variant="card" />
        ))}
      </div>
    );
  }

  const handleClick = (kpi: KpiValue) => canEdit ? () => setEditingKpi(kpi) : undefined;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {data.map((kpi) => (
        <CountKPICard key={kpi.id} label={kpi.kpiLabel} value={kpi.valueNum} unit={kpi.unit} target={kpi.targetNum ?? undefined} status={kpi.status} previous={previousYear[kpi.kpiCode] ?? undefined} onClick={handleClick(kpi)} />
      ))}
      {data.length === 0 && <p className="text-sm text-muted-foreground col-span-full">Aucune donnée disponible</p>}
      <KpiEditDialog kpi={editingKpi} open={!!editingKpi} onOpenChange={(o) => !o && setEditingKpi(null)} onSaved={refetch} />
    </div>
  );
}
