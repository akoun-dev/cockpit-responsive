import { useState } from 'react';
import { useKpiData } from '@/hooks/useKpiData';
import { KPICard, GaugeChart, SkeletonKpi, KpiEditDialog } from '@/components/kpi';
import { useAppStore } from '@/stores/useAppStore';
import type { KpiValue } from '@/types';

const OHADA_ENDETTEMENT_CODES = ['FIN-CHARGES-FIN-EBE', 'FIN-REMBOURS', 'FIN-COUV-DETTE', 'FIN-INDEPENDANCE', 'FIN-ENDETTEMENT'];

export function FinEndettementTab() {
  const { data, previousYear, isLoading, refetch } = useKpiData({ screen: 'finance', category: 'Endettement' });
  const { data: ohadaData, isLoading: ohadaLoading } = useKpiData({ screen: 'finance', kpiCodes: OHADA_ENDETTEMENT_CODES });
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

  const gaugeConfig: Record<string, { max: number; unit: string }> = {
    'FIN-CHARGES-FIN-EBE': { max: 60, unit: '%' },
    'FIN-REMBOURS': { max: 10, unit: 'x' },
    'FIN-COUV-DETTE': { max: 200, unit: '%' },
    'FIN-INDEPENDANCE': { max: 100, unit: '%' },
    'FIN-ENDETTEMENT': { max: 100, unit: '%' },
  };

  return (
    <div className="space-y-6">
      {data.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.map((kpi) => (
            <KPICard key={kpi.id} label={kpi.kpiLabel} value={kpi.valueNum} unit={kpi.unit} target={kpi.targetNum ?? undefined} status={kpi.status} previousValue={previousYear[kpi.kpiCode]} onClick={handleClick(kpi)} />
          ))}
        </div>
      )}

      {/* OHADA Gauges */}
      {!ohadaLoading && ohadaData.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground">Ratios OHADA – Endettement & Solvabilité</h3>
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

      <KpiEditDialog kpi={editingKpi} open={!!editingKpi} onOpenChange={(o) => !o && setEditingKpi(null)} onSaved={refetch} />
    </div>
  );
}
