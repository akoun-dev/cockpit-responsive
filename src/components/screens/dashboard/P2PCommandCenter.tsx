import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { AlertTriangle, ChevronDown, ChevronUp, FileText, ArrowUpRight, ListChecks } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';

const DG_STEPS = [
  { key: 'besoin', label: 'Besoin', steps: ['EB', 'REC_DJMG', 'REC_SAPM'], slaJours: 10 },
  { key: 'validation', label: 'Validation', steps: ['AFF', 'DA'], slaJours: 15 },
  { key: 'engagement', label: 'Engagement', steps: ['BC'], slaJours: 10 },
  { key: 'commande', label: 'Commande', steps: ['LIVR'], slaJours: 30 },
  { key: 'facture', label: 'Facture', steps: ['SF'], slaJours: 10 },
  { key: 'paiement', label: 'Paiement', steps: ['PAY'], slaJours: 15 },
] as const;

function formatAmount(v: number) {
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mds`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
  return v.toLocaleString('fr-FR');
}

function diffDays(from: string | Date, to: Date) {
  return Math.max(0, Math.floor((to.getTime() - new Date(from).getTime()) / 86400000));
}

type StepAgg = {
  count: number;
  amount: number;
  blocked: number;
  blockedAmount: number;
  avgDelay: number;
  overSla: boolean;
};

export function P2PCommandCenter() {
  const [open, setOpen] = useState(true);
  const { setActiveScreen } = useAppStore();

  const { data: pipelines, isLoading } = useQuery({
    queryKey: ['p2p-command-center'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('p2p_timeline')
        .select('current_step, amount, status, updated_at, step_dates, responsible_direction, supplier_name')
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });

  if (isLoading) {
    return <Skeleton className="h-24 rounded-xl" />;
  }

  const now = new Date();
  const aggs: Record<string, StepAgg> = {};
  DG_STEPS.forEach((s) => {
    aggs[s.key] = { count: 0, amount: 0, blocked: 0, blockedAmount: 0, avgDelay: 0, overSla: false };
  });

  const totalDelays: Record<string, number[]> = {};
  DG_STEPS.forEach((s) => { totalDelays[s.key] = []; });

  (pipelines ?? []).forEach((p) => {
    const step = p.current_step as string | null;
    if (!step) return;
    const dgStep = DG_STEPS.find((d) => (d.steps as readonly string[]).includes(step));
    if (!dgStep) return;
    const agg = aggs[dgStep.key];
    agg.count++;
    agg.amount += p.amount ?? 0;
    const isBlocked = p.status === 'delayed' || p.status === 'at_risk';
    if (isBlocked) {
      agg.blocked++;
      agg.blockedAmount += p.amount ?? 0;
    }
    const delay = diffDays(p.updated_at, now);
    totalDelays[dgStep.key].push(delay);
  });

  // Compute averages and SLA
  let bottleneckKey = '';
  let maxBlocked = 0;
  DG_STEPS.forEach((s) => {
    const delays = totalDelays[s.key];
    if (delays.length > 0) {
      aggs[s.key].avgDelay = Math.round(delays.reduce((a, b) => a + b, 0) / delays.length);
    }
    aggs[s.key].overSla = aggs[s.key].avgDelay > s.slaJours;
    if (aggs[s.key].blocked > maxBlocked) {
      maxBlocked = aggs[s.key].blocked;
      bottleneckKey = s.key;
    }
  });

  const totalBlocked = Object.values(aggs).reduce((s, a) => s + a.blocked, 0);
  const totalBlockedAmount = Object.values(aggs).reduce((s, a) => s + a.blockedAmount, 0);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="rounded-xl border bg-card overflow-hidden">
        <CollapsibleTrigger asChild>
          <button className="w-full flex items-center justify-between px-4 py-2.5 bg-muted/30 border-b hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-semibold">Pipeline P2P</span>
              {totalBlocked > 0 && (
                <Badge variant="destructive" className="text-xs px-1.5 py-0 h-4">
                  {totalBlocked} bloqué{totalBlocked > 1 ? 's' : ''} · {formatAmount(totalBlockedAmount)} XOF
                </Badge>
              )}
            </div>
            {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="p-3 space-y-3">
            {/* Pipeline steps */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {DG_STEPS.map((step) => {
                const agg = aggs[step.key];
                const isBottleneck = step.key === bottleneckKey && maxBlocked > 0;
                return (
                  <TooltipProvider key={step.key}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div
                          className={cn(
                            'flex-1 min-w-[100px] rounded-lg border p-2.5 transition-all',
                            isBottleneck && 'border-destructive/50 bg-destructive/5 ring-1 ring-destructive/20',
                            agg.overSla && !isBottleneck && 'border-orange-400/40 bg-orange-500/5',
                            !agg.overSla && !isBottleneck && 'border-border bg-muted/20',
                          )}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{step.label}</span>
                            {isBottleneck && <AlertTriangle className="h-3 w-3 text-destructive animate-pulse" />}
                          </div>
                          <p className="text-lg font-extrabold leading-tight">{agg.count}</p>
                          <p className="text-xs text-muted-foreground">{formatAmount(agg.amount)} XOF</p>
                          {agg.blocked > 0 && (
                            <p className="text-xs font-semibold text-destructive mt-1">
                              {agg.blocked} bloqué{agg.blocked > 1 ? 's' : ''}
                            </p>
                          )}
                          <div className="flex items-center gap-1 mt-1">
                            <span className={cn(
                              'text-xs font-medium',
                              agg.overSla ? 'text-destructive' : 'text-muted-foreground'
                            )}>
                              {agg.avgDelay}j / {step.slaJours}j
                            </span>
                            {agg.overSla && <span className="text-xs text-destructive font-bold">+{agg.avgDelay - step.slaJours}j</span>}
                          </div>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        {step.label} : {agg.count} dossiers ({formatAmount(agg.amount)} XOF)
                        {agg.blocked > 0 && ` · ${agg.blocked} bloqués (${formatAmount(agg.blockedAmount)} XOF)`}
                        {agg.overSla && ` · Dépassement SLA +${agg.avgDelay - step.slaJours}j`}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                );
              })}
            </div>

            {/* Bottleneck banner */}
            {bottleneckKey && maxBlocked > 0 && (
              <div className="flex items-center gap-2 rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-destructive flex-shrink-0" />
                <span className="text-xs font-semibold text-destructive">
                  Goulot : {DG_STEPS.find(s => s.key === bottleneckKey)?.label} — {maxBlocked} dossiers bloqués ({formatAmount(aggs[bottleneckKey].blockedAmount)} XOF)
                </span>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7"
                onClick={() => setActiveScreen('processus_p2p')}
              >
                <ArrowUpRight className="h-3 w-3 mr-1" />
                Escalader
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7"
                onClick={() => setActiveScreen('ia_suta')}
              >
                <FileText className="h-3 w-3 mr-1" />
                Générer note DG
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7"
                onClick={() => setActiveScreen('processus_p2p')}
              >
                <ListChecks className="h-3 w-3 mr-1" />
                Prioriser
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
