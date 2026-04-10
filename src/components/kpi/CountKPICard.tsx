import { memo, useEffect, useRef, useState } from 'react';
import { statusToTailwind } from '@/lib/kpi-utils';
import type { KpiStatus } from '@/types';
import { cn } from '@/lib/utils';

interface CountKPICardProps {
  label: string;
  value: number | null;
  unit: string;
  target?: number;
  status: KpiStatus;
  previous?: number;
  onClick?: () => void;
}

function useAnimatedCount(target: number | null, duration = 500) {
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
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + diff * eased));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    prev.current = target;
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
}

export const CountKPICard = memo(function CountKPICard({
  label,
  value,
  unit,
  target,
  status,
  previous,
  onClick,
}: CountKPICardProps) {
  const styles = statusToTailwind(status);
  const diff = value !== null && previous !== undefined ? value - previous : null;
  const animatedValue = useAnimatedCount(value);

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
      className={cn(
        'rounded-xl border border-l-4 bg-card p-4 transition-all duration-300',
        styles.border,
        onClick && 'cursor-pointer hover:shadow-md',
        flash && 'animate-scale-in'
      )}
      onClick={onClick}
    >
      <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex items-baseline gap-2">
        <span className={cn('text-3xl font-bold transition-colors duration-300', styles.text)}>
          {animatedValue !== null ? animatedValue.toLocaleString('fr-CI') : 'N/D'}
        </span>
        <span className="text-sm text-muted-foreground">{unit}</span>
      </div>
      <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
        {target !== undefined && <span>Cible : {target.toLocaleString('fr-CI')} {unit}</span>}
        {diff !== null && (
          <span className={cn('transition-colors duration-300', diff >= 0 ? 'text-ansut-success' : 'text-ansut-danger')}>
            {diff >= 0 ? '+' : ''}{diff.toLocaleString('fr-CI')}
          </span>
        )}
      </div>
    </div>
  );
});
