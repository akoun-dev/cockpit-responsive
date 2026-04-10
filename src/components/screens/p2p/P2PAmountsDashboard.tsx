import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { KPICard } from '@/components/kpi/KPICard';
import { BarChartKpi } from '@/components/kpi/BarChartKpi';
import { ArrowRight, Database, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const D365_STEPS = ['DA', 'BC', 'BL', 'SF', 'PAY'] as const;
type D365Step = typeof D365_STEPS[number];

const STEP_LABELS: Record<D365Step, string> = {
  DA: "Demande d'Achat",
  BC: 'Bon de Commande',
  BL: 'Bon de Livraison',
  SF: 'Saisie Facture',
  PAY: 'Paiement',
};

const STEP_COLORS: Record<D365Step, string> = {
  DA: 'hsl(var(--primary))',
  BC: 'hsl(212, 66%, 49%)',
  BL: 'hsl(27, 87%, 54%)',
  SF: 'hsl(142, 50%, 42%)',
  PAY: 'hsl(262, 52%, 47%)',
};

// Map 9 internal steps → 5 D365 steps
function mapToD365Step(step: string | null): D365Step | null {
  if (!step) return null;
  switch (step) {
    case 'EB': case 'REC_DJMG': case 'REC_SAPM': case 'AFF': case 'DA': return 'DA';
    case 'BC': return 'BC';
    case 'LIVR': return 'BL';
    case 'SF': return 'SF';
    case 'PAY': return 'PAY';
    default: return null;
  }
}

function formatXOF(v: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(v);
}

interface StepAgg {
  step: D365Step;
  label: string;
  amount: number;
  count: number;
  avgAmount: number;
}

export function P2PAmountsDashboard() {
  const { data: pipelines = [], isLoading } = useQuery({
    queryKey: ['p2p-timeline-amounts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('p2p_timeline').select('id, current_step, amount, status');
      if (error) throw error;
      return data ?? [];
    },
  });

  const stepData = useMemo(() => {
    const agg: Record<D365Step, { amount: number; count: number }> = {
      DA: { amount: 0, count: 0 },
      BC: { amount: 0, count: 0 },
      BL: { amount: 0, count: 0 },
      SF: { amount: 0, count: 0 },
      PAY: { amount: 0, count: 0 },
    };

    // For funnel: count records that have REACHED each step (cumulative)
    // A record at BC has passed DA, so it counts for DA and BC
    const stepOrder: D365Step[] = ['DA', 'BC', 'BL', 'SF', 'PAY'];

    for (const p of pipelines) {
      const d365Step = mapToD365Step(p.current_step);
      if (!d365Step) continue;
      const stepIdx = stepOrder.indexOf(d365Step);
      const amt = Number(p.amount) || 0;

      // Count for current step position
      for (let i = 0; i <= stepIdx; i++) {
        agg[stepOrder[i]].count++;
        agg[stepOrder[i]].amount += amt;
      }
    }

    const result: StepAgg[] = stepOrder.map(step => ({
      step,
      label: STEP_LABELS[step],
      amount: agg[step].amount,
      count: agg[step].count,
      avgAmount: agg[step].count > 0 ? Math.round(agg[step].amount / agg[step].count) : 0,
    }));

    return result;
  }, [pipelines]);

  const maxAmount = useMemo(() => Math.max(...stepData.map(s => s.amount), 1), [stepData]);

  const conversionGlobal = stepData[0].count > 0
    ? Math.round((stepData[4].count / stepData[0].count) * 100)
    : 0;

  const totalAmount = stepData[0].amount;

  const chartData = stepData.map(s => ({
    name: s.step,
    value: Math.round(s.amount / 1_000_000),
  }));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KPICard
          label="Montant total pipeline"
          value={Math.round(totalAmount / 1_000_000)}
          unit="M XOF"
          status={totalAmount > 0 ? 'green' : 'neutral'}
          source="p2p_timeline (D365)"
        />
        <KPICard
          label="Dossiers en pipeline"
          value={pipelines.length}
          unit="dossiers"
          status={pipelines.length > 0 ? 'green' : 'neutral'}
          source="p2p_timeline"
        />
        <KPICard
          label="Taux conversion DA → PAY"
          value={conversionGlobal}
          unit="%"
          target={80}
          status={conversionGlobal >= 80 ? 'green' : conversionGlobal >= 50 ? 'orange' : 'red'}
          source="Calculé cumulatif"
        />
      </div>

      {/* Visual Funnel */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-primary" />
              Funnel des montants par étape D365
            </CardTitle>
            <Badge variant="outline" className="text-xs rounded-full bg-primary/10 text-primary border-primary/20">
              <Database className="h-2.5 w-2.5 mr-1" />
              Dynamics 365
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {stepData.map((s, i) => {
            const widthPct = maxAmount > 0 ? (s.amount / maxAmount) * 100 : 0;
            const prevCount = i > 0 ? stepData[i - 1].count : null;
            const conversion = prevCount && prevCount > 0 ? Math.round((s.count / prevCount) * 100) : null;

            return (
              <div key={s.step} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    {i > 0 && (
                      <span className="text-muted-foreground flex items-center gap-0.5">
                        <ArrowRight className="h-3 w-3" />
                        {conversion !== null && (
                          <Badge
                            variant="outline"
                            className={cn(
                              'text-xs rounded-full px-1.5',
                              conversion >= 80 ? 'text-emerald-600 border-emerald-500/20 bg-emerald-500/10'
                                : conversion >= 50 ? 'text-amber-600 border-amber-500/20 bg-amber-500/10'
                                  : 'text-destructive border-destructive/20 bg-destructive/10'
                            )}
                          >
                            {conversion}%
                          </Badge>
                        )}
                      </span>
                    )}
                    <span className="font-semibold text-foreground">{s.step}</span>
                    <span className="text-muted-foreground">{s.label}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground">{s.count} dossiers</span>
                    <span className="font-mono font-semibold text-foreground">{formatXOF(s.amount)}</span>
                  </div>
                </div>
                <div className="h-7 w-full rounded-md bg-muted/50 overflow-hidden">
                  <div
                    className="h-full rounded-md transition-all duration-700 ease-out"
                    style={{
                      width: `${Math.max(widthPct, 2)}%`,
                      backgroundColor: STEP_COLORS[s.step],
                      opacity: 0.85,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Bar Chart */}
      <BarChartKpi
        label="Montants par étape D365 (en M XOF)"
        data={chartData}
        unit="M XOF"
        orientation="vertical"
      />

      {/* Detail Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Récapitulatif détaillé</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Étape</TableHead>
                <TableHead className="text-xs">Libellé</TableHead>
                <TableHead className="text-xs text-right">Dossiers</TableHead>
                <TableHead className="text-xs text-right">Montant total</TableHead>
                <TableHead className="text-xs text-right">Montant moyen</TableHead>
                <TableHead className="text-xs text-right">Conversion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stepData.map((s, i) => {
                const prevCount = i > 0 ? stepData[i - 1].count : null;
                const conversion = prevCount && prevCount > 0 ? Math.round((s.count / prevCount) * 100) : null;
                return (
                  <TableRow key={s.step}>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="text-xs font-bold"
                        style={{ borderColor: STEP_COLORS[s.step], color: STEP_COLORS[s.step] }}
                      >
                        {s.step}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{s.label}</TableCell>
                    <TableCell className="text-sm text-right font-mono">{s.count}</TableCell>
                    <TableCell className="text-sm text-right font-mono font-semibold">{formatXOF(s.amount)}</TableCell>
                    <TableCell className="text-sm text-right font-mono">{formatXOF(s.avgAmount)}</TableCell>
                    <TableCell className="text-right">
                      {conversion !== null ? (
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-xs',
                            conversion >= 80 ? 'text-emerald-600 bg-emerald-500/10'
                              : conversion >= 50 ? 'text-amber-600 bg-amber-500/10'
                                : 'text-destructive bg-destructive/10'
                          )}
                        >
                          {conversion}%
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
