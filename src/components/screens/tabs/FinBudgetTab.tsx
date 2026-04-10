import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CountKPICard, DonutChart, BarChartKpi, GaugeChart, SkeletonKpi, DataTable } from '@/components/kpi';
import { DraggableKpiGrid } from '@/components/kpi/DraggableKpiGrid';
import { useScreenLayout } from '@/hooks/useScreenLayout';
import {
  calculateExecutionRate,
  calculateBudgetGrowth,
  calculateBudgetVariance,
  calculateBudgetAllocation,
  calculateQuarterlyBudget,
  getExecutionStatus,
  getGrowthStatus,
  getVarianceStatus,
  getConcentrationStatus,
  fmtFCFA,
} from '@/lib/finance-utils';

export function FinBudgetTab() {
  const DEFAULT_KPI_ORDER = useMemo(() => [
    'budget_total', 'montant_engage', 'taux_execution', 'taux_engagement',
    'ecart_budgetaire', 'croissance_2025', 'concentration_max',
  ], []);
  const { order: kpiOrder, reorder: reorderKpis, resetOrder } = useScreenLayout('finance', 'budget', DEFAULT_KPI_ORDER);

  // Budget 2026
  const { data: dirBudgets, isLoading: loadDir } = useQuery({
    queryKey: ['direction-budgets-finance'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('direction_budgets')
        .select('*')
        .eq('year', 2026)
        .order('total_budget', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  // Budget 2025 for growth calculation
  const { data: dirBudgets2025, isLoading: loadDir25 } = useQuery({
    queryKey: ['direction-budgets-2025'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('direction_budgets')
        .select('*')
        .eq('year', 2025)
        .order('total_budget', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: budgetLines, isLoading: loadLines } = useQuery({
    queryKey: ['budget-lines-finance'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budget_lines')
        .select('*')
        .eq('year', 2026)
        .order('budget_amount', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const isLoading = loadDir || loadDir25 || loadLines;

  if (isLoading || !dirBudgets || !budgetLines) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <SkeletonKpi variant="card" />
        <SkeletonKpi variant="card" />
        <SkeletonKpi variant="gauge" />
        <SkeletonKpi variant="gauge" />
      </div>
    );
  }

  // ─── Aggregates 2026 ───
  const totalBudget = dirBudgets.reduce((s, d) => s + (Number(d.total_budget) || 0), 0);
  const totalEngaged = dirBudgets.reduce((s, d) => s + (Number(d.committed_amount) || 0), 0);
  const totalActual = dirBudgets.reduce((s, d) => s + (Number(d.actual_amount) || 0), 0);
  const totalInvest = dirBudgets.reduce((s, d) => s + (Number(d.investments) || 0), 0);
  const totalCharges = dirBudgets.reduce((s, d) => s + (Number(d.charges) || 0), 0);

  // ─── KPIs conformes ───
  const execRate = calculateExecutionRate(totalActual, totalBudget);
  const engageRate = calculateExecutionRate(totalEngaged, totalBudget);
  const variance = calculateBudgetVariance(totalBudget, totalActual);

  // Growth vs 2025
  const totalBudget2025 = (dirBudgets2025 ?? []).reduce((s, d) => s + (Number(d.total_budget) || 0), 0);
  const growth = calculateBudgetGrowth(totalBudget, totalBudget2025);

  // Allocation & concentration
  const allocations = calculateBudgetAllocation(
    dirBudgets.map((d) => ({ direction: d.direction, budget: Number(d.total_budget) }))
  );
  const maxConcentration = allocations.length > 0 ? Math.max(...allocations.map((a) => a.percentage)) : 0;

  // Quarterly budget
  const quarterly = calculateQuarterlyBudget(totalBudget);

  // ─── Charts data ───

  // Bar chart budget par direction (MFCFA)
  const dirChartData = dirBudgets.map((d) => ({
    name: d.direction.length > 20 ? d.direction.slice(0, 18) + '…' : d.direction,
    value: Number(d.total_budget) / 1_000_000,
  }));

  // Donut répartition par direction (%)
  const DONUT_COLORS = [
    'hsl(212, 66%, 39%)',
    'hsl(27, 87%, 54%)',
    'hsl(122, 43%, 34%)',
    'hsl(42, 97%, 53%)',
    'hsl(0, 72%, 47%)',
    'hsl(212, 66%, 60%)',
    'hsl(280, 50%, 50%)',
    'hsl(180, 50%, 40%)',
  ];
  const allocationDonut = allocations.map((a, i) => ({
    name: a.direction.length > 20 ? a.direction.slice(0, 18) + '…' : a.direction,
    value: a.percentage,
    color: DONUT_COLORS[i % DONUT_COLORS.length],
  }));

  // Investissements vs charges
  const typeData = [
    { name: 'Investissements', value: totalBudget > 0 ? (totalInvest / totalBudget) * 100 : 0, color: 'hsl(212, 66%, 39%)' },
    { name: 'Charges', value: totalBudget > 0 ? (totalCharges / totalBudget) * 100 : 0, color: 'hsl(27, 87%, 54%)' },
  ];

  // Quarterly bar chart
  const quarterlyChart = quarterly.map((q) => ({
    name: q.quarter,
    value: q.budget / 1_000_000,
  }));

  // Par catégorie de lignes budgétaires
  const catMap = new Map<string, number>();
  budgetLines.forEach((l) => {
    const cat = l.category || 'Autre';
    catMap.set(cat, (catMap.get(cat) || 0) + Number(l.budget_amount));
  });
  const catData = Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value: value / 1_000_000 }));

  // Par programme
  const progMap = new Map<string, number>();
  budgetLines.forEach((l) => {
    const prog = l.programme || 'Autre';
    progMap.set(prog, (progMap.get(prog) || 0) + Number(l.budget_amount));
  });
  const progData = Array.from(progMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({
      name: name.length > 25 ? name.slice(0, 23) + '…' : name,
      value: value / 1_000_000,
    }));

  // ─── Table enrichie ───
  const dirRows = dirBudgets.map((d) => {
    const budget = Number(d.total_budget);
    const actual = Number(d.actual_amount || 0);
    const v = calculateBudgetVariance(budget, actual);
    const pct = totalBudget > 0 ? Math.round((budget / totalBudget) * 1000) / 10 : 0;
    return {
      direction: d.direction,
      budget: fmtFCFA(budget),
      engage: fmtFCFA(Number(d.committed_amount || 0)),
      realise: fmtFCFA(actual),
      taux: d.execution_rate != null ? Number(d.execution_rate).toFixed(1) + '%' : '0%',
      ecart_abs: fmtFCFA(v.absolute),
      ecart_rel: v.relative.toFixed(1) + '%',
      part: pct.toFixed(1) + '%',
      programmes: String(d.programme_count || 0),
    };
  });


  const kpiCards: Record<string, { node: React.ReactNode; colSpan?: string }> = {
    budget_total: { node: <CountKPICard label="Budget total 2026" value={Math.round(totalBudget / 1_000_000)} unit="MFCFA" status="neutral" /> },
    montant_engage: { node: <CountKPICard label="Montant engagé" value={Math.round(totalEngaged / 1_000_000)} unit="MFCFA" status="neutral" /> },
    taux_execution: { node: <GaugeChart label="Taux d'exécution global" value={Math.round(execRate)} max={100} target={95} unit="%" status={getExecutionStatus(execRate)} /> },
    taux_engagement: { node: <GaugeChart label="Taux d'engagement" value={Math.round(engageRate)} max={100} target={90} unit="%" status={getExecutionStatus(engageRate)} /> },
    ecart_budgetaire: { node: <CountKPICard label="Écart budgétaire" value={Math.round(variance.relative * 10) / 10} unit="%" status={getVarianceStatus(variance.relative)} /> },
    croissance_2025: { node: <CountKPICard label="Croissance vs 2025" value={Math.round(growth * 10) / 10} unit="%" status={getGrowthStatus(growth)} /> },
    concentration_max: { node: <CountKPICard label="Concentration max (1 direction)" value={Math.round(maxConcentration * 10) / 10} unit="%" status={getConcentrationStatus(maxConcentration)} /> },
  };

  const orderedItems = kpiOrder
    .filter((id) => kpiCards[id])
    .map((id) => ({ id, node: kpiCards[id].node, colSpan: kpiCards[id].colSpan }));

  return (
    <div className="space-y-6">
      {/* KPI Cards — Draggable */}
      <DraggableKpiGrid
        items={orderedItems}
        onReorder={reorderKpis}
        onReset={resetOrder}
        columns={4}
      />

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BarChartKpi label="Budget par direction (MFCFA)" data={dirChartData} unit="MFCFA" orientation="horizontal" />
        <DonutChart
          label="Répartition par direction (%)"
          data={allocationDonut}
          centerValue={fmtFCFA(totalBudget)}
          centerLabel="FCFA"
        />
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DonutChart
          label="Investissements / Charges"
          data={typeData}
          centerValue={fmtFCFA(totalBudget)}
          centerLabel="FCFA"
        />
        <BarChartKpi label="Budget trimestriel (MFCFA)" data={quarterlyChart} unit="MFCFA" />
      </div>

      {catData.length > 0 && (
        <BarChartKpi label="Budget par catégorie (MFCFA)" data={catData} unit="MFCFA" orientation="horizontal" />
      )}

      {progData.length > 0 && (
        <BarChartKpi label="Budget par programme (MFCFA)" data={progData} unit="MFCFA" orientation="horizontal" />
      )}

      {/* Export CSV + Table */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-muted-foreground">Détail par direction</h3>
          <button
            onClick={() => {
              const headers = ['Direction', 'Budget', 'Investissements', 'Charges', 'Engagé', 'Réalisé', 'Exécution (%)'];
              const rows = dirBudgets.map(d => [
                d.direction,
                d.total_budget,
                d.investments ?? 0,
                d.charges ?? 0,
                d.committed_amount ?? 0,
                d.actual_amount ?? 0,
                d.execution_rate ?? 0,
              ].join(','));
              const csv = [headers.join(','), ...rows].join('\n');
              const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `budget_2026_${new Date().toISOString().slice(0, 10)}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground shadow-sm hover:bg-muted transition-colors"
          >
            📥 Exporter CSV
          </button>
        </div>
        <DataTable
          columns={[
            { key: 'direction', header: 'Direction' },
            { key: 'budget', header: 'Budget' },
            { key: 'engage', header: 'Engagé' },
            { key: 'realise', header: 'Réalisé' },
            { key: 'taux', header: 'Exécution' },
            { key: 'ecart_abs', header: 'Écart (FCFA)' },
            { key: 'ecart_rel', header: 'Écart (%)' },
            { key: 'part', header: 'Part (%)' },
            { key: 'programmes', header: 'Prog.' },
          ]}
          data={dirRows}
        />
      </div>
    </div>
  );
}
