import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { fmtFCFA } from '@/lib/finance-utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, Cell } from 'recharts';
import { FlaskConical, RotateCcw, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';

interface DirectionBudget {
  direction: string;
  total_budget: number;
  actual_amount: number | null;
  execution_rate: number | null;
}

interface Scenario {
  label: string;
  executionRate: number;
  reallocationPct: Record<string, number>;
  postAdjustment: number; // % increase/decrease in operating expenses
}

const OHADA_THRESHOLDS = {
  liquidite: { target: 1.0, label: 'Liquidité générale' },
  solvabilite: { target: 0.5, label: 'Solvabilité' },
  endettement: { target: 0.5, label: 'Endettement', lowerBetter: true },
};

export function BudgetWhatIfTab() {
  const { data: directionBudgets } = useQuery({
    queryKey: ['direction-budgets-whatif'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('direction_budgets')
        .select('direction, total_budget, actual_amount, execution_rate')
        .eq('year', 2026);
      if (error) throw error;
      return (data ?? []) as DirectionBudget[];
    },
  });

  const { data: budgetGlobal } = useQuery({
    queryKey: ['budget-global-whatif'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('year', 2026)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [executionRate, setExecutionRate] = useState(65);
  const [postAdjustment, setPostAdjustment] = useState(0);
  const [realloc, setRealloc] = useState<Record<string, number>>({});

  const directions = directionBudgets ?? [];
  const totalBudget = budgetGlobal?.total_budget ?? 0;
  const totalExpenses = budgetGlobal?.total_expenses ?? 0;
  const operatingExpenses = budgetGlobal?.operating_expenses ?? 0;
  const investments = budgetGlobal?.investments ?? 0;

  const resetScenario = () => {
    setExecutionRate(65);
    setPostAdjustment(0);
    setRealloc({});
  };

  const simulatedData = useMemo(() => {
    const adjustedOpex = operatingExpenses * (1 + postAdjustment / 100);
    const adjustedTotalExpenses = adjustedOpex + investments + (budgetGlobal?.debt_service ?? 0) + (budgetGlobal?.other_expenses ?? 0);
    const simulatedExecution = totalBudget * (executionRate / 100);

    const dirData = directions.map((d) => {
      const adjustPct = realloc[d.direction] ?? 0;
      const adjustedBudget = d.total_budget * (1 + adjustPct / 100);
      const simulatedActual = adjustedBudget * (executionRate / 100);
      return {
        direction: d.direction,
        original: d.total_budget,
        simulated: adjustedBudget,
        originalActual: d.actual_amount ?? 0,
        simulatedActual,
        originalRate: d.execution_rate ?? 0,
        simulatedRate: executionRate,
      };
    });

    // OHADA ratios simulation
    const totalResources = budgetGlobal?.total_resources ?? totalBudget;
    const liquidite = totalResources > 0 ? simulatedExecution / adjustedTotalExpenses : 0;
    const solvabilite = totalBudget > 0 ? (totalBudget - adjustedTotalExpenses) / totalBudget : 0;
    const endettement = totalBudget > 0 ? (budgetGlobal?.debt_service ?? 0) / totalBudget : 0;

    return {
      adjustedTotalExpenses,
      simulatedExecution,
      dirData,
      ratios: {
        liquidite: Math.round(liquidite * 100) / 100,
        solvabilite: Math.round(solvabilite * 100) / 100,
        endettement: Math.round(endettement * 100) / 100,
      },
      ecart: simulatedExecution - totalExpenses,
    };
  }, [executionRate, postAdjustment, realloc, directions, budgetGlobal, totalBudget, totalExpenses, operatingExpenses, investments]);

  const chartData = simulatedData.dirData.map((d) => ({
    name: d.direction.length > 8 ? d.direction.slice(0, 8) + '…' : d.direction,
    Actuel: Math.round(d.original / 1e6),
    Simulé: Math.round(d.simulated / 1e6),
  }));

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-primary" />
              Taux d'exécution cible
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Slider
                value={[executionRate]}
                onValueChange={(v) => setExecutionRate(v[0])}
                min={10}
                max={120}
                step={5}
                className="flex-1"
              />
              <Badge variant={executionRate >= 50 ? 'default' : 'destructive'} className="text-sm font-mono w-16 justify-center">
                {executionRate}%
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Ajustement charges de fonctionnement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Slider
                value={[postAdjustment]}
                onValueChange={(v) => setPostAdjustment(v[0])}
                min={-30}
                max={30}
                step={5}
                className="flex-1"
              />
              <Badge variant={postAdjustment === 0 ? 'secondary' : postAdjustment > 0 ? 'destructive' : 'default'} className="text-sm font-mono w-16 justify-center">
                {postAdjustment > 0 ? '+' : ''}{postAdjustment}%
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <Button variant="outline" size="sm" onClick={resetScenario} className="gap-2">
              <RotateCcw className="h-4 w-4" />
              Réinitialiser
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Reallocation per direction */}
      {directions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Réallocation par direction (%)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {directions.map((d) => (
                <div key={d.direction} className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground w-20 truncate" title={d.direction}>{d.direction}</span>
                  <Slider
                    value={[realloc[d.direction] ?? 0]}
                    onValueChange={(v) => setRealloc((prev) => ({ ...prev, [d.direction]: v[0] }))}
                    min={-50}
                    max={50}
                    step={5}
                    className="flex-1"
                  />
                  <span className="text-xs font-mono w-10 text-right">
                    {(realloc[d.direction] ?? 0) > 0 ? '+' : ''}{realloc[d.direction] ?? 0}%
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Chart comparison */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Comparaison Actuel vs Simulé (M FCFA)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={4}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(value: number) => `${value} M`} />
                  <Legend />
                  <Bar dataKey="Actuel" fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Simulé" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* OHADA ratios impact */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Impact sur les Ratios OHADA</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(OHADA_THRESHOLDS).map(([key, threshold]) => {
              const value = simulatedData.ratios[key as keyof typeof simulatedData.ratios];
              const isLowerBetter = 'lowerBetter' in threshold && threshold.lowerBetter;
              const isOk = isLowerBetter ? value <= threshold.target : value >= threshold.target;
              return (
                <div key={key} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {!isOk && <AlertTriangle className="h-4 w-4 text-destructive" />}
                    <span className="text-sm">{threshold.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Cible: {threshold.target}</span>
                    <Badge variant={isOk ? 'default' : 'destructive'} className="font-mono">
                      {value}
                    </Badge>
                  </div>
                </div>
              );
            })}

            <Separator />

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Écart par rapport au réel</span>
              <div className="flex items-center gap-2">
                {simulatedData.ecart >= 0 ? (
                  <TrendingUp className="h-4 w-4 text-ansut-success" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-destructive" />
                )}
                <span className={`text-sm font-bold ${simulatedData.ecart >= 0 ? 'text-ansut-success' : 'text-destructive'}`}>
                  {simulatedData.ecart >= 0 ? '+' : ''}{fmtFCFA(simulatedData.ecart)} FCFA
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">Dépenses totales simulées</span>
              <span className="text-sm font-mono">{fmtFCFA(simulatedData.adjustedTotalExpenses)} FCFA</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">Exécution simulée</span>
              <span className="text-sm font-mono">{fmtFCFA(simulatedData.simulatedExecution)} FCFA</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
