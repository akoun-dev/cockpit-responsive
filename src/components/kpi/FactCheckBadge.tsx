import { Badge } from '@/components/ui/badge';
import { ShieldCheck, AlertTriangle, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { FactCheckResult } from '@/lib/ai-fact-check';
import { getFactCheckSummary } from '@/lib/ai-fact-check';
import { cn } from '@/lib/utils';

interface FactCheckBadgeProps {
  results: FactCheckResult[];
  className?: string;
}

export function FactCheckBadge({ results, className }: FactCheckBadgeProps) {
  const summary = getFactCheckSummary(results);
  if (summary.status === 'none') return null;

  const Icon = summary.status === 'verified' ? ShieldCheck : AlertTriangle;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant="outline"
            className={cn(
              'text-xs gap-1 cursor-help',
              summary.status === 'verified'
                ? 'border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-400'
                : 'border-[hsl(var(--ansut-warning))] text-[hsl(var(--ansut-warning))] bg-[hsl(var(--ansut-warning))]/5',
              className
            )}
          >
            <Icon className="h-2.5 w-2.5" />
            {summary.label}
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <p className="font-semibold text-xs mb-1.5">Vérification factuelle post-IA</p>
          {results.map((r, i) => (
            <div key={i} className="flex items-start gap-1.5 text-xs mb-1">
              {r.match ? (
                <ShieldCheck className="h-3 w-3 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-3 w-3 text-[hsl(var(--ansut-warning))] shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-medium">{r.source}</span>
                {r.match ? (
                  <span className="text-muted-foreground"> — {r.actualValue} ✓</span>
                ) : (
                  <span className="text-destructive"> — IA: {r.claimedValue}, Réel: {r.actualValue}</span>
                )}
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <Info className="h-2.5 w-2.5" />
                  Source: {r.sourceTable}
                </div>
              </div>
            </div>
          ))}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
