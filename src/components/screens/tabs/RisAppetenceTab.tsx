import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useKpiData } from '@/hooks/useKpiData';
import { KPICard, GaugeChart, SkeletonKpi } from '@/components/kpi';
import { DraggableKpiGrid } from '@/components/kpi/DraggableKpiGrid';
import { useScreenLayout } from '@/hooks/useScreenLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, Coins, Network, Cpu, Scale } from 'lucide-react';
import { computeKpiStatus } from '@/lib/kpi-utils';
import type { KpiStatus } from '@/types';

/** CDC Ecran 6 — 14 indicateurs du cadre d'appétence au risque */

interface AppetenceIndicator {
  code: string;
  label: string;
  category: string;
  target: number;
  unit: string;
  visual: 'card' | 'gauge';
  lowerIsBetter: boolean;
}

const CDC_INDICATORS: AppetenceIndicator[] = [
  { code: 'RIS_APP_01', label: 'Nombre de projets interrompus', category: 'Strategique', target: 0, unit: '', visual: 'card', lowerIsBetter: true },
  { code: 'RIS_APP_02', label: 'Taux de projets en retard', category: 'Strategique', target: 10, unit: '%', visual: 'card', lowerIsBetter: true },
  { code: 'RIS_APP_03', label: 'Taux de remboursement dettes fiscales', category: 'Financier', target: 99, unit: '%', visual: 'gauge', lowerIsBetter: false },
  { code: 'RIS_APP_04', label: 'Taux de dépassement budgétaire', category: 'Financier', target: 1, unit: '%', visual: 'gauge', lowerIsBetter: true },
  { code: 'RIS_APP_05', label: 'Taux résolution incidents RNHD', category: 'Operationnel', target: 95, unit: '%', visual: 'gauge', lowerIsBetter: false },
  { code: 'RIS_APP_06', label: 'Incidents non résolus dans les délais', category: 'Operationnel', target: 0, unit: '', visual: 'card', lowerIsBetter: true },
  { code: 'RIS_APP_07', label: 'Nombre postes clés vacants', category: 'Operationnel', target: 0, unit: '', visual: 'card', lowerIsBetter: true },
  { code: 'RIS_APP_08', label: 'Temps vacance postes clés', category: 'Operationnel', target: 4, unit: 'sem.', visual: 'card', lowerIsBetter: true },
  { code: 'RIS_APP_09', label: 'Taux actifs non couverts par assurance', category: 'Operationnel', target: 0.1, unit: '%', visual: 'card', lowerIsBetter: true },
  { code: 'RIS_APP_10', label: "Taux d'intrusion système", category: 'Technologique', target: 0.1, unit: '%', visual: 'card', lowerIsBetter: true },
  { code: 'RIS_APP_11', label: 'Nombre tentatives intrusion (mensuel)', category: 'Technologique', target: 0, unit: '', visual: 'card', lowerIsBetter: true },
  { code: 'RIS_APP_12', label: 'Indisponibilité apps critiques', category: 'Technologique', target: 3, unit: 'h', visual: 'card', lowerIsBetter: true },
  { code: 'RIS_APP_13', label: 'Taux résolution incidents critiques', category: 'Technologique', target: 95, unit: '%', visual: 'gauge', lowerIsBetter: false },
  { code: 'RIS_APP_14', label: "Taux plans d'actions non mis en œuvre", category: 'Gouvernance', target: 5, unit: '%', visual: 'card', lowerIsBetter: true },
];

const CATEGORIES = [
  { key: 'Strategique', label: 'Stratégique', icon: Building2 },
  { key: 'Financier', label: 'Financier', icon: Coins },
  { key: 'Operationnel', label: 'Opérationnel', icon: Network },
  { key: 'Technologique', label: 'Technologique', icon: Cpu },
  { key: 'Gouvernance', label: 'Gouvernance', icon: Scale },
];

function computeAppetenceStatus(value: number | null, target: number, lowerIsBetter: boolean): KpiStatus {
  if (value === null) return 'neutral';
  if (lowerIsBetter) {
    if (target === 0) return value === 0 ? 'green' : 'red';
    const ratio = value / target;
    return ratio <= 1 ? 'green' : ratio <= 1.2 ? 'orange' : 'red';
  }
  const ratio = value / target;
  return ratio >= 1 ? 'green' : ratio >= 0.8 ? 'orange' : 'red';
}

interface IndicatorWithValue extends AppetenceIndicator {
  value: number | null;
  status: KpiStatus;
}

/** Sub-component that renders a draggable grid for a single risk category */
function DraggableKpiGridForCategory({
  screenId, tabId, indicators, defaultOrder,
}: {
  screenId: string;
  tabId: string;
  indicators: IndicatorWithValue[];
  defaultOrder: string[];
}) {
  const { order, reorder, resetOrder } = useScreenLayout(screenId, tabId, defaultOrder);
  const indMap = new Map(indicators.map(i => [i.code, i]));

  const items = order
    .map(code => indMap.get(code))
    .filter(Boolean)
    .map(ind => ({
      id: ind!.code,
      node: ind!.visual === 'gauge' && ind!.unit === '%'
        ? <GaugeChart label={ind!.label} value={ind!.value ?? 0} max={100} target={ind!.target} unit="%" status={ind!.status} />
        : <KPICard label={ind!.label} value={ind!.value} unit={ind!.unit} target={ind!.target} status={ind!.status} />,
    }));

  return <DraggableKpiGrid items={items} onReorder={reorder} onReset={resetOrder} columns={3} />;
}

export function RisAppetenceTab() {
  // Fetch KPI data for appetite indicators
  const { data: kpiData, isLoading: kpiLoading } = useKpiData({
    screen: 'risque',
    kpiCodes: CDC_INDICATORS.map(i => i.code),
  });

  // Also fetch dynamic project stats for indicators 01 & 02
  const { data: projectStats } = useQuery({
    queryKey: ['risk-appetite-projects'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('status, progress');
      if (error) throw error;
      const total = data?.length ?? 0;
      const interrupted = data?.filter(p => p.status === 'suspendu' || p.status === 'annule').length ?? 0;
      const delayed = data?.filter(p => p.status === 'en_retard' || p.status === 'critique').length ?? 0;
      return {
        interrupted,
        delayedRate: total > 0 ? Math.round((delayed / total) * 100 * 10) / 10 : 0,
      };
    },
  });

  // Merge dynamic values with KPI data
  const indicators = useMemo(() => {
    const kpiMap = new Map(kpiData.map(k => [k.kpiCode, k]));

    return CDC_INDICATORS.map(ind => {
      const kpi = kpiMap.get(ind.code);
      let value = kpi?.valueNum ?? null;

      // Override with dynamic project data for 01 & 02
      if (ind.code === 'RIS_APP_01' && projectStats) value = projectStats.interrupted;
      if (ind.code === 'RIS_APP_02' && projectStats) value = projectStats.delayedRate;

      const status = computeAppetenceStatus(value, ind.target, ind.lowerIsBetter);
      return { ...ind, value, status };
    });
  }, [kpiData, projectStats]);

  if (kpiLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => <SkeletonKpi key={i} variant="card" />)}
      </div>
    );
  }

  return (
    <Tabs defaultValue="Strategique">
      <TabsList className="flex-wrap h-auto gap-1 p-1 mb-4">
        {CATEGORIES.map(cat => (
          <TabsTrigger key={cat.key} value={cat.key} className="gap-1.5 text-xs">
            <cat.icon className="h-3.5 w-3.5" />
            {cat.label}
          </TabsTrigger>
        ))}
      </TabsList>

      {CATEGORIES.map(cat => {
        const catIndicators = indicators.filter(i => i.category === cat.key);
        const defaultCatOrder = catIndicators.map(i => i.code);

        return (
          <TabsContent key={cat.key} value={cat.key}>
            <DraggableKpiGridForCategory
              screenId="risque"
              tabId={`appetence_${cat.key}`}
              indicators={catIndicators}
              defaultOrder={defaultCatOrder}
            />
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
