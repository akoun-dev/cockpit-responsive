import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CountKPICard, GaugeChart, BarChartKpi, SkeletonKpi, DataTable } from '@/components/kpi';
import { useKpiData } from '@/hooks/useKpiData';
import { computeKpiStatus } from '@/lib/kpi-utils';

export function RhCoutsTab() {
  // Official KPIs from kpi_values (SSoT)
  const { data: kpis, isLoading: loadKpis, previousYear } = useKpiData({
    screen: 'rh',
    kpiCodes: ['RH_08', 'RH_09', 'RH_10'],
  });

  const { data: employees, isLoading: loadEmp } = useQuery({
    queryKey: ['employees-rh-couts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employees')
        .select('id, direction, position, status');
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: budgetLines, isLoading: loadBudget } = useQuery({
    queryKey: ['budget-lines-rh'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budget_lines')
        .select('direction, budget_amount, actual_amount, category, description')
        .eq('year', 2026)
        .or('category.ilike.%CHARGE%,description.ilike.%personnel%,description.ilike.%salaire%,description.ilike.%RH%,description.ilike.%formation%');
      if (error) throw error;
      return data ?? [];
    },
  });

  const isLoading = loadKpis || loadEmp || loadBudget;

  if (isLoading || !employees) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SkeletonKpi variant="gauge" />
        <SkeletonKpi variant="card" />
        <SkeletonKpi variant="card" />
      </div>
    );
  }

  // Extract official KPIs
  const rh08 = kpis.find(k => k.kpiCode === 'RH_08');
  const rh09 = kpis.find(k => k.kpiCode === 'RH_09');
  const rh10 = kpis.find(k => k.kpiCode === 'RH_10');

  const actifs = employees.filter(e => e.status === 'actif');
  const total = actifs.length;

  // RH-related budget lines (detail)
  const rhBudget = budgetLines ?? [];
  const totalRhBudget = rhBudget.reduce((s, l) => s + (Number(l.budget_amount) || 0), 0);
  const totalRhActual = rhBudget.reduce((s, l) => s + (Number(l.actual_amount) || 0), 0);
  const rhExecRate = totalRhBudget > 0 ? (totalRhActual / totalRhBudget) * 100 : 0;

  // By direction
  const dirCostMap = new Map<string, { budget: number; actual: number; count: number }>();
  actifs.forEach(e => {
    const dir = e.direction;
    if (!dirCostMap.has(dir)) dirCostMap.set(dir, { budget: 0, actual: 0, count: 0 });
    dirCostMap.get(dir)!.count++;
  });
  rhBudget.forEach(l => {
    const dir = l.direction;
    if (!dirCostMap.has(dir)) dirCostMap.set(dir, { budget: 0, actual: 0, count: 0 });
    const d = dirCostMap.get(dir)!;
    d.budget += Number(l.budget_amount) || 0;
    d.actual += Number(l.actual_amount) || 0;
  });

  const fmt = (n: number) => {
    if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + ' Mds';
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(0) + ' M';
    return n.toLocaleString('fr-CI');
  };

  const dirCostData = Array.from(dirCostMap.entries())
    .filter(([, v]) => v.budget > 0)
    .sort((a, b) => b[1].budget - a[1].budget)
    .map(([name, v]) => ({
      name: name.length > 20 ? name.slice(0, 18) + '…' : name,
      value: v.budget / 1_000_000,
    }));

  const dirCostRows = Array.from(dirCostMap.entries())
    .filter(([, v]) => v.budget > 0 || v.count > 0)
    .sort((a, b) => b[1].budget - a[1].budget)
    .map(([dir, v]) => ({
      direction: dir,
      effectif: v.count,
      budget: fmt(v.budget),
      realise: fmt(v.actual),
      coutMoyen: v.count > 0 ? fmt(Math.round(v.budget / v.count)) : 'N/D',
    }));

  return (
    <div className="space-y-6">
      {/* Official CDC KPIs from kpi_values */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <GaugeChart
          label={rh08?.kpiLabel ?? 'Ratio charges personnel / CA'}
          value={rh08?.valueNum ?? 0}
          max={100}
          target={rh08?.targetNum ?? 35}
          unit="%"
          status={rh08?.status ?? 'neutral'}
        />
        <CountKPICard
          label={rh09?.kpiLabel ?? 'Masse salariale'}
          value={rh09?.valueNum != null ? Math.round(rh09.valueNum) : null}
          unit="MFCFA"
          target={rh09?.targetNum ?? undefined}
          status={rh09?.status ?? 'neutral'}
          previous={previousYear['RH_09'] != null ? Math.round(previousYear['RH_09']!) : undefined}
        />
        <CountKPICard
          label={rh10?.kpiLabel ?? 'Coût moyen par agent'}
          value={rh10?.valueNum != null ? Math.round(rh10.valueNum) : null}
          unit="MFCFA"
          target={rh10?.targetNum ?? undefined}
          status={rh10?.status ?? 'neutral'}
          previous={previousYear['RH_10'] != null ? Math.round(previousYear['RH_10']!) : undefined}
        />
      </div>

      {/* Execution budget RH (from budget_lines — detail) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <GaugeChart
          label="Taux d'exécution budget RH"
          value={Math.round(rhExecRate)}
          max={100}
          target={95}
          unit="%"
          status={computeKpiStatus({ valueNum: rhExecRate, targetNum: 95, kpiCode: 'RH_EXEC' })}
        />
        <CountKPICard
          label="Effectif actif"
          value={total}
          unit="agents"
          status="green"
        />
      </div>

      {dirCostData.length > 0 && (
        <BarChartKpi
          label="Budget charges par direction (MFCFA)"
          data={dirCostData}
          unit="MFCFA"
          orientation="horizontal"
        />
      )}

      {dirCostRows.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">Détail coûts RH par direction</h3>
          <DataTable
            columns={[
              { key: 'direction', header: 'Direction' },
              { key: 'effectif', header: 'Effectif' },
              { key: 'budget', header: 'Budget' },
              { key: 'realise', header: 'Réalisé' },
              { key: 'coutMoyen', header: 'Coût/agent' },
            ]}
            data={dirCostRows}
          />
        </div>
      )}
    </div>
  );
}
