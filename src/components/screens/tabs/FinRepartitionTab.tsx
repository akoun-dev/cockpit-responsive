import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { SkeletonKpi, DonutChart, CountKPICard } from '@/components/kpi';
import { calculateBudgetAllocation, getConcentrationStatus, fmtFCFA } from '@/lib/finance-utils';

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

export function FinRepartitionTab() {
  const { data: dirBudgets, isLoading: loadDir } = useQuery({
    queryKey: ['direction-budgets-repartition'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('direction_budgets')
        .select('direction, total_budget, investments, charges')
        .eq('year', 2026)
        .order('total_budget', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: budgetLines, isLoading: loadLines } = useQuery({
    queryKey: ['budget-lines-repartition'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budget_lines')
        .select('category, budget_amount, programme')
        .eq('year', 2026);
      if (error) throw error;
      return data ?? [];
    },
  });

  const isLoading = loadDir || loadLines;

  if (isLoading || !dirBudgets) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SkeletonKpi variant="card" />
        <SkeletonKpi variant="card" />
      </div>
    );
  }

  const totalBudget = dirBudgets.reduce((s, d) => s + Number(d.total_budget), 0);
  const totalInvest = dirBudgets.reduce((s, d) => s + (Number(d.investments) || 0), 0);
  const totalCharges = dirBudgets.reduce((s, d) => s + (Number(d.charges) || 0), 0);

  // Allocation by direction
  const allocations = calculateBudgetAllocation(
    dirBudgets.map((d) => ({ direction: d.direction, budget: Number(d.total_budget) }))
  );
  const maxConcentration = allocations.length > 0 ? Math.max(...allocations.map((a) => a.percentage)) : 0;

  const allocationDonut = allocations.map((a, i) => ({
    name: a.direction.length > 20 ? a.direction.slice(0, 18) + '…' : a.direction,
    value: a.percentage,
    color: DONUT_COLORS[i % DONUT_COLORS.length],
  }));

  // Investissements vs charges
  const typeData = [
    {
      name: 'Investissements',
      value: totalBudget > 0 ? Math.round((totalInvest / totalBudget) * 1000) / 10 : 0,
      color: 'hsl(212, 66%, 39%)',
    },
    {
      name: 'Charges',
      value: totalBudget > 0 ? Math.round((totalCharges / totalBudget) * 1000) / 10 : 0,
      color: 'hsl(27, 87%, 54%)',
    },
  ];

  // By category
  const catMap = new Map<string, number>();
  (budgetLines ?? []).forEach((l) => {
    const cat = l.category || 'Autre';
    catMap.set(cat, (catMap.get(cat) || 0) + Number(l.budget_amount));
  });
  const catTotal = Array.from(catMap.values()).reduce((s, v) => s + v, 0);
  const catDonut = Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value], i) => ({
      name,
      value: catTotal > 0 ? Math.round((value / catTotal) * 1000) / 10 : 0,
      color: DONUT_COLORS[i % DONUT_COLORS.length],
    }));

  // By programme
  const progMap = new Map<string, number>();
  (budgetLines ?? []).forEach((l) => {
    const prog = l.programme || 'Autre';
    progMap.set(prog, (progMap.get(prog) || 0) + Number(l.budget_amount));
  });
  const progTotal = Array.from(progMap.values()).reduce((s, v) => s + v, 0);
  const progDonut = Array.from(progMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value], i) => ({
      name: name.length > 22 ? name.slice(0, 20) + '…' : name,
      value: progTotal > 0 ? Math.round((value / progTotal) * 1000) / 10 : 0,
      color: DONUT_COLORS[i % DONUT_COLORS.length],
    }));
  return (
    <div className="space-y-6">
      {/* KPI concentration */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <CountKPICard label="Budget total 2026" value={Math.round(totalBudget / 1_000_000)} unit="MFCFA" status="neutral" />
        <CountKPICard
          label="Concentration max (1 direction)"
          value={Math.round(maxConcentration * 10) / 10}
          unit="%"
          status={getConcentrationStatus(maxConcentration)}
        />
        <CountKPICard
          label="Nombre de directions"
          value={dirBudgets.length}
          unit=""
          status="neutral"
        />
      </div>

      {/* Donuts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DonutChart
          label="Répartition par direction (%)"
          data={allocationDonut}
          centerValue={fmtFCFA(totalBudget)}
          centerLabel="FCFA"
        />
        <DonutChart
          label="Investissements / Charges"
          data={typeData}
          centerValue={fmtFCFA(totalBudget)}
          centerLabel="FCFA"
        />
      </div>

      {/* Category donut */}
      {catDonut.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <DonutChart
            label="Répartition par catégorie budgétaire (%)"
            data={catDonut}
            centerValue={fmtFCFA(catTotal)}
            centerLabel="FCFA"
          />
          {progDonut.length > 0 && (
            <DonutChart
              label="Répartition par programme (%)"
              data={progDonut}
              centerValue={fmtFCFA(progTotal)}
              centerLabel="FCFA"
            />
          )}
        </div>
      )}
    </div>
  );
}
