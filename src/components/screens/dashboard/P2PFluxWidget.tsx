import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BarChart3, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const P2P_STEPS = ['EB', 'REC_DJMG', 'REC_SAPM', 'AFF', 'DA', 'BC', 'LIVR', 'SF', 'PAY'] as const;
const STEP_LABELS: Record<string, string> = {
  EB: 'EB',
  REC_DJMG: 'DJMG',
  REC_SAPM: 'SAPM',
  AFF: 'ACHETEUR',
  DA: 'DA',
  BC: 'BC',
  LIVR: 'LIVR',
  SF: 'SF',
  PAY: 'PAY',
};

const STEP_COLORS: Record<string, string> = {
  EB: 'bg-[hsl(var(--primary)/.4)]',
  REC_DJMG: 'bg-[hsl(var(--primary)/.5)]',
  REC_SAPM: 'bg-[hsl(var(--primary)/.6)]',
  AFF: 'bg-[hsl(var(--primary)/.7)]',
  DA: 'bg-[hsl(var(--secondary)/.5)]',
  BC: 'bg-[hsl(var(--secondary)/.6)]',
  LIVR: 'bg-[hsl(var(--secondary)/.7)]',
  SF: 'bg-[hsl(var(--secondary))]',
  PAY: 'bg-muted',
};

function formatAmount(v: number) {
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mds`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
  return v.toLocaleString('fr-FR');
}

export function P2PFluxWidget() {
  const { data: pipelines, isLoading } = useQuery({
    queryKey: ['p2p-flux-widget'],
    queryFn: async () => {
      const { data, error } = await supabase.from('p2p_timeline').select('current_step, amount, status').limit(500);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });

  if (isLoading) return <Skeleton className="h-40 rounded-xl" />;

  const stepCounts: Record<string, number> = {};
  const stepAmounts: Record<string, number> = {};
  P2P_STEPS.forEach((s) => { stepCounts[s] = 0; stepAmounts[s] = 0; });
  (pipelines ?? []).forEach((p) => {
    const step = p.current_step as string;
    if (step && stepCounts[step] !== undefined) {
      stepCounts[step]++;
      stepAmounts[step] += (p.amount ?? 0);
    }
  });

  const total = (pipelines ?? []).length;
  const totalAmount = Object.values(stepAmounts).reduce((a, b) => a + b, 0);

  // Find bottleneck (step with most items)
  let bottleneckStep = '';
  let maxCount = 0;
  Object.entries(stepCounts).forEach(([step, count]) => {
    if (count > maxCount) { maxCount = count; bottleneckStep = step; }
  });

  const bottleneckAmount = stepAmounts[bottleneckStep] ?? 0;

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b bg-muted/30">
        <BarChart3 className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">Flux P2P en cours</h3>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="text-muted-foreground text-xs cursor-help">ⓘ</span>
            </TooltipTrigger>
            <TooltipContent>Pipeline Procure-to-Pay en temps réel</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="p-4 space-y-4">
        {/* Pipeline bar */}
        <div className="flex items-end gap-0.5 h-10">
          {P2P_STEPS.map((step) => {
            const count = stepCounts[step];
            const proportion = total > 0 ? Math.max(count / total, 0.08) : 0.25;
            const isBottleneck = step === bottleneckStep && maxCount > 0;
            return (
              <TooltipProvider key={step}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        'rounded-sm transition-all relative',
                        STEP_COLORS[step],
                        isBottleneck && 'ring-2 ring-[hsl(var(--secondary))] ring-offset-1',
                      )}
                      style={{
                        flex: proportion,
                        height: count > 0 ? `${Math.max(40, (count / Math.max(maxCount, 1)) * 100)}%` : '30%',
                        minWidth: 40,
                      }}
                    >
                      {isBottleneck && count > 0 && (
                        <div className="absolute -top-5 left-1/2 -translate-x-1/2 flex items-center gap-0.5 text-[hsl(var(--secondary))]">
                          <AlertTriangle className="h-3 w-3" />
                          <span className="text-xs font-bold whitespace-nowrap">{formatAmount(stepAmounts[step])}</span>
                        </div>
                      )}
                      {count > 0 && (
                        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                          {formatAmount(stepAmounts[step])}
                        </span>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>{STEP_LABELS[step]}: {count} dossiers ({formatAmount(stepAmounts[step])} XOF)</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>

        {/* Step labels */}
        <div className="flex gap-0.5">
          {P2P_STEPS.map((step) => (
            <div key={step} className="flex-1 text-center">
              <p className="text-xs font-medium text-muted-foreground uppercase">{STEP_LABELS[step]}</p>
              <p className="text-xs text-muted-foreground">{stepCounts[step]} dossiers</p>
            </div>
          ))}
        </div>

        {/* Goulot banner */}
        {bottleneckStep && maxCount > 0 && (
          <div className="flex items-center justify-center gap-2 rounded-lg bg-[hsl(var(--secondary)/.1)] border border-[hsl(var(--secondary)/.3)] px-3 py-2">
            <AlertTriangle className="h-4 w-4 text-[hsl(var(--secondary))]" />
            <span className="text-xs font-semibold text-[hsl(var(--secondary))]">
              Goulot : {STEP_LABELS[bottleneckStep]}({formatAmount(bottleneckAmount)} XOF)
            </span>
          </div>
        )}

        {/* Encours total */}
        <div className="flex items-center justify-between text-xs text-muted-foreground border-t pt-3">
          <span>Encours total P2P</span>
          <span className="font-bold text-foreground">{formatAmount(totalAmount)} XOF</span>
        </div>
      </div>
    </div>
  );
}
