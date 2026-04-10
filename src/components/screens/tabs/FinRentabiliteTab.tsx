import { useState } from 'react';
import { useKpiData } from '@/hooks/useKpiData';
import { useKpiTrendData } from '@/hooks/useKpiTrendData';
import { KPICard, LineChartKpi, GaugeChart, SkeletonKpi, KpiEditDialog } from '@/components/kpi';
import { useAppStore } from '@/stores/useAppStore';
import type { KpiValue } from '@/types';

const OHADA_RENTABILITE_CODES = ['FIN-EBE', 'FIN-RENTABILITE', 'FIN-CHARGES-EXPLOIT'];

export function FinRentabiliteTab() {
  const { data, previousYear, isLoading, refetch } = useKpiData({ screen: 'finance', category: 'Rentabilité' });
  const { data: ohadaData, isLoading: ohadaLoading } = useKpiData({ screen: 'finance', kpiCodes: OHADA_RENTABILITE_CODES });
  const { trends, isLoading: trendLoading } = useKpiTrendData({ screen: 'finance', kpiCodes: ['FIN_04'] });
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

  const gaugeConfig: Record<string, { max: number; unit: string }> = {
    'FIN-EBE': { max: 50, unit: '%' },
    'FIN-RENTABILITE': { max: 30, unit: '%' },
    'FIN-CHARGES-EXPLOIT': { max: 120, unit: '%' },
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {data.map((kpi) => (
          <KPICard key={kpi.id} label={kpi.kpiLabel} value={kpi.valueNum} unit={kpi.unit} target={kpi.targetNum ?? undefined} status={kpi.status} previousValue={previousYear[kpi.kpiCode]} onClick={handleClick(kpi)} />
        ))}
      </div>

      {/* OHADA Gauges */}
      {!ohadaLoading && ohadaData.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground">Ratios OHADA – Rentabilité</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ohadaData.map((kpi) => {
              const cfg = gaugeConfig[kpi.kpiCode] ?? { max: 100, unit: '%' };
              return (
                <GaugeChart
                  key={kpi.id}
                  label={kpi.kpiLabel}
                  value={kpi.valueNum ?? 0}
                  max={cfg.max}
                  target={kpi.targetNum ?? 0}
                  unit={cfg.unit}
                  status={kpi.status}
                  onClick={handleClick(kpi)}
                />
              );
            })}
          </div>
        </div>
      )}

      {!trendLoading && trends.get('FIN_04') && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-muted-foreground">Tendances</h3>
          <LineChartKpi label="Évolution EBE" data={trends.get('FIN_04')!} unit="MFCFA" showTarget />
        </div>
      )}
      <KpiEditDialog kpi={editingKpi} open={!!editingKpi} onOpenChange={(o) => !o && setEditingKpi(null)} onSaved={refetch} />
    </div>
  );
}
