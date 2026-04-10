import { memo, useEffect, useRef, useState } from 'react';
import { TrendingUp, TrendingDown, Minus, ArrowUpRight, ArrowDownRight, Info } from 'lucide-react';
import { statusToTailwind, formatKpiValue } from '@/lib/kpi-utils';
import type { KpiStatus } from '@/types';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface KPICardProps {
  label: string;
  value: number | null;
  unit: string;
  target?: number;
  status: KpiStatus;
  trend?: 'up' | 'down' | 'stable';
  previousValue?: number | null;
  onClick?: (e?: React.MouseEvent) => void;
  source?: string | null;
  updatedAt?: string | null;
  frequency?: string | null;
}

const TREND_ICON = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
};

function computeEvolution(current: number | null, previous: number | null | undefined) {
  if (current === null || previous === null || previous === undefined || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

function formatDate(iso: string | null | undefined) {
  if (!iso) return 'N/A';
  try {
    return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  } catch { return iso; }
}

/** Animated number counter for period transitions */
function useAnimatedValue(target: number | null, duration = 600) {
  const [display, setDisplay] = useState(target);
  const prev = useRef(target);

  useEffect(() => {
    if (target === null || prev.current === null || prev.current === target) {
      prev.current = target;
      setDisplay(target);
      return;
    }
    const start = prev.current;
    const diff = target - start;
    const startTime = performance.now();

    let raf: number;
    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + diff * eased);
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    prev.current = target;
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
}

export const KPICard = memo(function KPICard({
  label,
  value,
  unit,
  target,
  status,
  trend,
  previousValue,
  onClick,
  source,
  updatedAt,
  frequency,
}: KPICardProps) {
  const styles = statusToTailwind(status);
  const TrendIcon = trend ? TREND_ICON[trend] : null;
  const evolution = computeEvolution(value, previousValue);
  const animatedValue = useAnimatedValue(value);

  const hasGovernance = source || updatedAt || frequency;

  // Track value changes for flash animation
  const [flash, setFlash] = useState(false);
  const mountRef = useRef(true);
  useEffect(() => {
    if (mountRef.current) { mountRef.current = false; return; }
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 500);
    return () => clearTimeout(t);
  }, [value]);

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative overflow-hidden rounded-xl border bg-card p-4 transition-all duration-300 hover:shadow-md',
        onClick && 'cursor-pointer',
        styles.border,
        'border-l-4',
        flash && 'animate-scale-in'
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
        <div className="flex items-center gap-1">
          {hasGovernance && (
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    className="shrink-0 rounded p-0.5 hover:bg-muted"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Info className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" align="end" className="max-w-xs text-xs space-y-1">
                  {source && <p><span className="font-semibold">Source :</span> {source}</p>}
                  {updatedAt && <p><span className="font-semibold">Mis à jour :</span> {formatDate(updatedAt)}</p>}
                  {frequency && <p><span className="font-semibold">Fréquence :</span> {frequency}</p>}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {/* Status dot */}
          <div
            className={cn(
              'h-2.5 w-2.5 rounded-full shrink-0 transition-colors duration-300',
              status === 'green' && 'bg-ansut-success',
              status === 'orange' && 'bg-ansut-warning',
              status === 'red' && 'bg-ansut-danger',
              status === 'neutral' && 'bg-ansut-gray'
            )}
          />
        </div>
      </div>
      <div className="flex items-end gap-2">
        <span className={cn('text-2xl font-bold transition-colors duration-300', styles.text)}>
          {formatKpiValue(animatedValue !== null ? Math.round(animatedValue * 100) / 100 : null, unit)}
        </span>
        {TrendIcon && (
          <TrendIcon className={cn('mb-1 h-4 w-4 transition-colors duration-300', styles.text)} />
        )}
      </div>
      {target !== undefined && (
        <p className="mt-1 text-xs text-muted-foreground">
          Cible : {formatKpiValue(target, unit)}
        </p>
      )}
      {/* N-1 evolution badge */}
      {evolution !== null && (
        <div className={cn(
          'mt-1.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold transition-all duration-300',
          evolution > 0 ? 'bg-ansut-success/10 text-ansut-success' : evolution < 0 ? 'bg-ansut-danger-light text-ansut-danger' : 'bg-muted text-muted-foreground'
        )}>
          {evolution > 0 ? <ArrowUpRight className="h-3 w-3" /> : evolution < 0 ? <ArrowDownRight className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
          {evolution > 0 ? '+' : ''}{evolution.toFixed(1)} % vs N-1
        </div>
      )}
      {previousValue !== undefined && previousValue !== null && evolution === null && value !== null && (
        <p className="mt-1 text-xs text-muted-foreground">N-1 : {formatKpiValue(previousValue, unit)}</p>
      )}
    </div>
  );
});
