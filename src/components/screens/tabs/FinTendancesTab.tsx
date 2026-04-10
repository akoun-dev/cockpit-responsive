import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { SkeletonKpi, DataTable, CountKPICard } from '@/components/kpi';
import { calculateBudgetGrowth, getGrowthStatus, fmtFCFA } from '@/lib/finance-utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const DIR_COLORS = [
  'hsl(212, 66%, 39%)',
  'hsl(27, 87%, 54%)',
  'hsl(122, 43%, 34%)',
  'hsl(42, 97%, 53%)',
  'hsl(0, 72%, 47%)',
  'hsl(280, 50%, 50%)',
  'hsl(180, 50%, 40%)',
  'hsl(330, 60%, 50%)',
];

export function FinTendancesTab() {
  const { data: allBudgets, isLoading } = useQuery({
    queryKey: ['direction-budgets-trends'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('direction_budgets')
        .select('direction, year, total_budget')
        .in('year', [2024, 2025, 2026])
        .order('year', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  if (isLoading || !allBudgets) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SkeletonKpi variant="card" />
        <SkeletonKpi variant="card" />
        <SkeletonKpi variant="card" />
      </div>
    );
  }

  // Get unique directions
  const directions = [...new Set(allBudgets.map((r) => r.direction))];

  // Build chart data: one object per year with each direction as a key
  const years = [2024, 2025, 2026];
  const chartData = years.map((year) => {
    const row: Record<string, string | number> = { year: String(year) };
    for (const dir of directions) {
      const match = allBudgets.find((r) => r.direction === dir && r.year === year);
      row[dir] = match ? Number(match.total_budget) / 1_000_000 : 0;
    }
    return row;
  });

  // Build table data with trend indicators
  const tableRows = directions.map((dir) => {
    const budgetByYear = (y: number) => {
      const match = allBudgets.find((r) => r.direction === dir && r.year === y);
      return match ? Number(match.total_budget) : 0;
    };
    const b24 = budgetByYear(2024);
    const b25 = budgetByYear(2025);
    const b26 = budgetByYear(2026);
    const growth = calculateBudgetGrowth(b26, b25);
    const trend = growth > 5 ? '↑ Hausse' : growth < -5 ? '↓ Baisse' : '→ Stable';

    return {
      direction: dir,
      budget_2024: fmtFCFA(b24),
      budget_2025: fmtFCFA(b25),
      budget_2026: fmtFCFA(b26),
      croissance: `${growth > 0 ? '+' : ''}${growth.toFixed(1)}%`,
      tendance: trend,
    };
  });

  // Global totals
  const totalByYear = (y: number) =>
    allBudgets.filter((r) => r.year === y).reduce((s, r) => s + Number(r.total_budget), 0);
  const total24 = totalByYear(2024);
  const total25 = totalByYear(2025);
  const total26 = totalByYear(2026);
  const globalGrowth = calculateBudgetGrowth(total26, total25);

  return (
    <div className="space-y-6">
      {/* KPI summary cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <CountKPICard label="Budget 2024" value={Math.round(total24 / 1_000_000)} unit="MFCFA" status="neutral" />
        <CountKPICard label="Budget 2025" value={Math.round(total25 / 1_000_000)} unit="MFCFA" status="neutral" />
        <CountKPICard
          label="Budget 2026"
          value={Math.round(total26 / 1_000_000)}
          unit="MFCFA"
          status={getGrowthStatus(globalGrowth)}
        />
      </div>

      {/* Global growth indicator */}
      <div className="flex items-center gap-2">
        <Badge variant={globalGrowth > 0 ? 'default' : globalGrowth < 0 ? 'destructive' : 'secondary'}>
          {globalGrowth > 5 ? (
            <TrendingUp className="mr-1 h-3 w-3" />
          ) : globalGrowth < -5 ? (
            <TrendingDown className="mr-1 h-3 w-3" />
          ) : (
            <Minus className="mr-1 h-3 w-3" />
          )}
          Croissance 2025→2026 : {globalGrowth > 0 ? '+' : ''}{globalGrowth.toFixed(1)}%
        </Badge>
      </div>

      {/* Multi-line chart */}
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-3 text-xs font-medium text-muted-foreground">
          Évolution budgétaire par direction (MFCFA)
        </p>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="year" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip
                formatter={(val: number) => `${val.toLocaleString('fr-CI')} MFCFA`}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid hsl(var(--border))',
                  background: 'hsl(var(--card))',
                  fontSize: '12px',
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: '11px' }}
                formatter={(value: string) =>
                  value.length > 25 ? value.slice(0, 23) + '…' : value
                }
              />
              {directions.map((dir, i) => (
                <Line
                  key={dir}
                  type="monotone"
                  dataKey={dir}
                  stroke={DIR_COLORS[i % DIR_COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 4, fill: DIR_COLORS[i % DIR_COLORS.length] }}
                  activeDot={{ r: 6 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recap table */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-muted-foreground">Récapitulatif par direction</h3>
        <DataTable
          columns={[
            { key: 'direction', header: 'Direction' },
            { key: 'budget_2024', header: '2024' },
            { key: 'budget_2025', header: '2025' },
            { key: 'budget_2026', header: '2026' },
            { key: 'croissance', header: 'Croiss. 25→26' },
            { key: 'tendance', header: 'Tendance' },
          ]}
          data={tableRows}
        />
      </div>
    </div>
  );
}
