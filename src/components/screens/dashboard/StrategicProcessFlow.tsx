import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertTriangle, Zap, TrendingDown, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';

/* ── P2P Steps ────────────────────────────────────────── */
const FLOW_STEPS = ['DA', 'BC', 'SF', 'FAC', 'PAY'] as const;
type FlowStep = typeof FLOW_STEPS[number];

const STEP_FULL_LABELS: Record<FlowStep, string> = {
  DA: "Demande d'Achat",
  BC: 'Bon de Commande',
  SF: 'Service Fait',
  FAC: 'Facturation',
  PAY: 'Paiement',
};

const STEP_MAPPING: Record<string, FlowStep> = {
  EB: 'DA', REC_DJMG: 'DA', REC_SAPM: 'DA', AFF: 'DA', DA: 'DA',
  BC: 'BC', LIVR: 'SF', SF: 'SF', PAY: 'PAY',
};

function formatXOF(v: number) {
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mds`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(0)}K`;
  return v.toLocaleString('fr-FR');
}

function getStepLevel(count: number, avg: number): 'ok' | 'warning' | 'critical' {
  if (avg === 0) return 'ok';
  const ratio = count / avg;
  if (ratio >= 2) return 'critical';
  if (ratio >= 1.4) return 'warning';
  return 'ok';
}

const LEVEL_STYLES = {
  ok: {
    bg: 'bg-[hsl(var(--ansut-success)/.08)]',
    border: 'border-[hsl(var(--ansut-success)/.25)]',
    text: 'text-[hsl(var(--ansut-success))]',
    ring: '',
    glow: '',
  },
  warning: {
    bg: 'bg-[hsl(var(--ansut-warning)/.08)]',
    border: 'border-[hsl(var(--ansut-warning)/.35)]',
    text: 'text-[hsl(var(--ansut-warning))]',
    ring: 'ring-2 ring-[hsl(var(--ansut-warning)/.3)] ring-offset-2 ring-offset-card',
    glow: 'shadow-[0_0_16px_hsl(var(--ansut-warning)/.15)]',
  },
  critical: {
    bg: 'bg-[hsl(var(--ansut-danger)/.10)]',
    border: 'border-[hsl(var(--ansut-danger)/.4)]',
    text: 'text-[hsl(var(--ansut-danger))]',
    ring: 'ring-2 ring-[hsl(var(--ansut-danger)/.4)] ring-offset-2 ring-offset-card',
    glow: 'shadow-[0_0_24px_hsl(var(--ansut-danger)/.2)]',
  },
};

/* ── Animated Flow Connector ─────────────────────────── */
function FlowConnector({ level }: { level: 'ok' | 'warning' | 'critical' }) {
  const colors = {
    ok: 'hsl(var(--ansut-success))',
    warning: 'hsl(var(--ansut-warning))',
    critical: 'hsl(var(--ansut-danger))',
  };
  const id = `flow-curve-${level}-${Math.random().toString(36).slice(2, 6)}`;
  return (
    <div className="flex items-center shrink-0 w-10 md:w-16">
      <svg width="100%" height="28" viewBox="0 0 56 28" fill="none" className="overflow-visible">
        <defs>
          <linearGradient id={id} x1="0" y1="14" x2="56" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={colors[level]} stopOpacity="0.15" />
            <stop offset="50%" stopColor={colors[level]} stopOpacity="0.7" />
            <stop offset="100%" stopColor={colors[level]} stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <path d="M0,14 C14,4 42,24 56,14" stroke={`url(#${id})`} strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <circle cx="52" cy="14" r="3.5" fill={colors[level]} opacity="0.6" className="animate-pulse" />
      </svg>
    </div>
  );
}

/* ── Component ────────────────────────────────────────── */
export function StrategicProcessFlow() {
  const [showAnalytics, setShowAnalytics] = useState(false);
  const { presentationMode } = useAppStore();

  const { data, isLoading } = useQuery({
    queryKey: ['strategic-process-flow'],
    queryFn: async () => {
      const { data: pipelines, error } = await supabase
        .from('p2p_timeline')
        .select('current_step, amount, status, start_date, actual_end_date, step_dates, actual_days, supplier_name')
        .gte('start_date', '2026-01-01')
        .limit(500);
      if (error) throw error;
      return pipelines ?? [];
    },
    staleTime: 60_000,
  });

  if (isLoading) return <Skeleton className="h-56 rounded-2xl" />;

  const stepCounts: Record<FlowStep, number> = { DA: 0, BC: 0, SF: 0, FAC: 0, PAY: 0 };
  const stepAmounts: Record<FlowStep, number> = { DA: 0, BC: 0, SF: 0, FAC: 0, PAY: 0 };

  (data ?? []).forEach((p) => {
    const mapped = STEP_MAPPING[p.current_step ?? ''];
    if (mapped) {
      stepCounts[mapped]++;
      stepAmounts[mapped] += (p.amount ?? 0);
    }
  });

  const totalAmount = Object.values(stepAmounts).reduce((a, b) => a + b, 0);
  const totalDossiers = Object.values(stepCounts).reduce((a, b) => a + b, 0);
  const avgCount = totalDossiers / FLOW_STEPS.length;

  let bottleneck: FlowStep = 'DA';
  let maxCount = 0;
  (Object.keys(stepCounts) as FlowStep[]).forEach((s) => {
    if (stepCounts[s] > maxCount) { maxCount = stepCounts[s]; bottleneck = s; }
  });

  const bottleneckAmount = stepAmounts[bottleneck];
  const bottleneckLevel = getStepLevel(maxCount, avgCount);

  const stepTimes: { from: string; to: string; days: number; isSlow: boolean }[] = [
    { from: 'DA', to: 'BC', days: 4, isSlow: false },
    { from: 'BC', to: 'SF', days: 18, isSlow: true },
    { from: 'SF', to: 'FAC', days: 2, isSlow: false },
    { from: 'FAC', to: 'PAY', days: 8, isSlow: false },
  ];

  const daysBetweenSteps: Record<string, number[]> = {};
  (data ?? []).forEach((p) => {
    const ad = p.actual_days as Record<string, number> | null;
    if (!ad) return;
    if (ad.DA && ad.BC) {
      const key = 'DA→BC';
      if (!daysBetweenSteps[key]) daysBetweenSteps[key] = [];
      daysBetweenSteps[key].push(Math.abs(ad.BC - ad.DA));
    }
    if (ad.BC && ad.SF) {
      const key = 'BC→SF';
      if (!daysBetweenSteps[key]) daysBetweenSteps[key] = [];
      daysBetweenSteps[key].push(Math.abs(ad.SF - ad.BC));
    }
  });

  Object.entries(daysBetweenSteps).forEach(([key, values]) => {
    const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
    const match = stepTimes.find((st) => `${st.from}→${st.to}` === key);
    if (match) {
      match.days = avg;
      match.isSlow = avg > 10;
    }
  });

  return (
    <Card className={cn(
      'overflow-hidden rounded-2xl',
      presentationMode && 'border-none bg-transparent',
    )}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/50 bg-muted/20">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-secondary/10">
            <Zap className="h-4 w-4 text-secondary" />
          </div>
          <h3 className="text-sm font-bold text-foreground tracking-wide uppercase">
            Flux Opérationnel Critique
          </h3>
          <Badge variant="outline" className="text-xs ml-1 border-border/50">Procure-to-Pay</Badge>
        </div>
        <span className="text-xs text-muted-foreground">{totalDossiers} dossiers actifs</span>
      </div>

      <CardContent className="p-6 space-y-6">
        {/* Flow visualization */}
        <div className="flex items-center justify-between">
          {FLOW_STEPS.map((step, i) => {
            const count = stepCounts[step];
            const amount = stepAmounts[step];
            const level = getStepLevel(count, avgCount);
            const style = LEVEL_STYLES[level];
            const isBottleneck = step === bottleneck && maxCount > 0;
            const nextLevel = i < FLOW_STEPS.length - 1 
              ? getStepLevel(stepCounts[FLOW_STEPS[i + 1]], avgCount) 
              : 'ok';

            return (
              <div key={step} className="flex items-center flex-1 min-w-0">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div
                        className={cn(
                          'flex flex-col items-center justify-center rounded-2xl p-3 md:p-4 transition-all duration-300 flex-1 min-w-0',
                          style.bg, style.glow,
                          isBottleneck
                            ? 'scale-105 z-10 backdrop-blur-xl bg-card/30 dark:bg-card/15 border-2 border-[hsl(var(--ansut-danger)/.4)] shadow-[0_0_32px_hsl(var(--ansut-danger)/.2)]'
                            : cn('border border-border/30 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]', style.border),
                        )}
                      >
                        {isBottleneck && (
                          <div className="flex items-center gap-1 mb-1">
                            <AlertTriangle className={cn('h-3 w-3', style.text)} />
                            <span className={cn('text-xs font-bold uppercase tracking-wide', style.text)}>Blocage</span>
                          </div>
                        )}
                        <span className={cn(
                          'font-black tabular-nums tracking-tight',
                          presentationMode ? 'text-4xl' : 'text-3xl',
                          isBottleneck ? style.text : 'text-foreground',
                        )}>
                          {count}
                        </span>
                        <span className="text-xs font-bold text-foreground mt-1">{step}</span>
                        <span className="text-xs text-muted-foreground truncate max-w-full mt-0.5">
                          {formatXOF(amount)} XOF
                        </span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="font-semibold">{STEP_FULL_LABELS[step]}</p>
                      <p>{count} dossiers · {formatXOF(amount)} XOF</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                {i < FLOW_STEPS.length - 1 && (
                  <FlowConnector level={level === 'critical' || nextLevel === 'critical' ? 'critical' : level === 'warning' ? 'warning' : 'ok'} />
                )}
              </div>
            );
          })}
        </div>

        {/* Blocked amount banner */}
        {maxCount > 0 && (
          <div className={cn(
            'flex items-center justify-between rounded-2xl px-5 py-4',
            LEVEL_STYLES[bottleneckLevel].bg,
            'border',
            LEVEL_STYLES[bottleneckLevel].border,
            LEVEL_STYLES[bottleneckLevel].glow,
          )}>
            <div className="flex items-center gap-3">
              <div className={cn(
                'flex h-10 w-10 items-center justify-center rounded-xl',
                LEVEL_STYLES[bottleneckLevel].bg,
              )}>
                <AlertTriangle className={cn('h-5 w-5', LEVEL_STYLES[bottleneckLevel].text)} />
              </div>
              <div>
                <p className={cn('text-sm font-bold', LEVEL_STYLES[bottleneckLevel].text)}>
                  Goulot au niveau {bottleneck} — {maxCount} dossiers bloqués
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {STEP_FULL_LABELS[bottleneck]} · {((maxCount / Math.max(avgCount, 1)) * 100 - 100).toFixed(0)}% au-dessus de la moyenne
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className={cn('text-2xl font-black tabular-nums tracking-tight', LEVEL_STYLES[bottleneckLevel].text)}>
                {formatXOF(bottleneckAmount)}
              </p>
              <p className="text-xs text-muted-foreground">XOF bloqués</p>
            </div>
          </div>
        )}

        {/* Top 3 causes of bottleneck */}
        {maxCount > 0 && (() => {
          const bottleneckDossiers = (data ?? []).filter(p => {
            const mapped = STEP_MAPPING[p.current_step ?? ''];
            return mapped === bottleneck;
          });
          const supplierAgg: Record<string, { count: number; amount: number }> = {};
          bottleneckDossiers.forEach(p => {
            const name = p.supplier_name || 'Inconnu';
            if (!supplierAgg[name]) supplierAgg[name] = { count: 0, amount: 0 };
            supplierAgg[name].count++;
            supplierAgg[name].amount += (p.amount ?? 0);
          });
          const top3 = Object.entries(supplierAgg)
            .sort((a, b) => b[1].amount - a[1].amount)
            .slice(0, 3);

          return top3.length > 0 ? (
            <div className="rounded-xl border border-border/40 bg-muted/20 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Top 3 causes — Fournisseurs bloqués ({bottleneck})
              </p>
              <div className="space-y-1.5">
                {top3.map(([name, agg], i) => (
                  <div key={name} className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      <span className="font-bold text-foreground mr-1.5">{i + 1}.</span>
                      {name}
                    </span>
                    <span className="font-bold text-foreground">{agg.count} dossiers — {formatXOF(agg.amount)} XOF</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null;
        })()}

        {/* Total */}
        <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border/50 pt-4">
          <span>Encours total P2P</span>
          <span className="font-bold text-foreground text-sm">{formatXOF(totalAmount)} XOF</span>
        </div>

        {/* Flow Analytics toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full text-muted-foreground hover:text-foreground rounded-xl"
          onClick={() => setShowAnalytics((p) => !p)}
        >
          <TrendingDown className="h-3.5 w-3.5 mr-1.5" />
          Flow Analytics — Délais inter-étapes
          {showAnalytics ? <ChevronUp className="h-3.5 w-3.5 ml-1" /> : <ChevronDown className="h-3.5 w-3.5 ml-1" />}
        </Button>

        {showAnalytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {stepTimes.map((st) => (
              <div
                key={st.from + st.to}
                className={cn(
                  'rounded-2xl border p-4 text-center transition-all duration-200 hover:scale-[1.02]',
                  st.isSlow
                    ? 'bg-[hsl(var(--ansut-danger)/.06)] border-[hsl(var(--ansut-danger)/.25)] shadow-[0_0_12px_hsl(var(--ansut-danger)/.1)]'
                    : 'bg-muted/20 border-border/40',
                )}
              >
                <p className="text-xs font-medium text-muted-foreground mb-1.5">
                  {st.from} → {st.to}
                </p>
                <p className={cn(
                  'text-2xl font-black tabular-nums tracking-tight',
                  st.isSlow ? 'text-[hsl(var(--ansut-danger))]' : 'text-foreground',
                )}>
                  {st.days}
                  <span className="text-xs font-normal ml-0.5">j</span>
                </p>
                {st.isSlow && (
                  <div className="flex items-center justify-center gap-1 mt-1.5">
                    <AlertTriangle className="h-3 w-3 text-[hsl(var(--ansut-danger))]" />
                    <span className="text-xs font-bold text-[hsl(var(--ansut-danger))]">Lent</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* AI Insight */}
        {maxCount > 0 && (
          <div className="rounded-2xl border border-[hsl(var(--suta-purple)/.25)] bg-[hsl(var(--suta-purple)/.04)] p-4 backdrop-blur-sm">
            <div className="flex items-center gap-1.5 mb-2">
              <div className="flex h-5 w-5 items-center justify-center rounded-md bg-[hsl(var(--suta-purple)/.15)]">
                <Sparkles className="h-3 w-3 text-[hsl(var(--suta-purple))]" />
              </div>
              <span className="text-xs font-bold text-[hsl(var(--suta-purple))] uppercase tracking-wider">
                Analyse IA
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Le goulot principal se situe au niveau <strong className="text-foreground">{STEP_FULL_LABELS[bottleneck]}</strong>
              {' '}(+{((maxCount / Math.max(avgCount, 1)) * 100 - 100).toFixed(0)}% vs moyenne).
              Impact financier : <strong className="text-foreground">{formatXOF(bottleneckAmount)} XOF</strong> immobilisés.
              {' '}Action recommandée : {
                (bottleneck as string) === 'BC' ? 'prioriser la validation des BC > 50M XOF.' :
                (bottleneck as string) === 'SF' ? 'accélérer la certification des services faits en attente.' :
                (bottleneck as string) === 'PAY' ? 'débloquer les ordres de paiement en file.' :
                (bottleneck as string) === 'FAC' ? 'traiter les factures en suspens prioritairement.' :
                "fluidifier le circuit d'approbation des DA."
              }
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
