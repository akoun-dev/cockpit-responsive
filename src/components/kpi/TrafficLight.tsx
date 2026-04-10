import { memo } from 'react';
import { statusToTailwind } from '@/lib/kpi-utils';
import type { KpiStatus } from '@/types';
import { cn } from '@/lib/utils';

interface TrafficLightProps {
  label: string;
  value: number | string | null;
  status: KpiStatus;
  displayValue?: string;
  onClick?: () => void;
}

export const TrafficLight = memo(function TrafficLight({
  label,
  value,
  status,
  displayValue,
  onClick,
}: TrafficLightProps) {
  const styles = statusToTailwind(status);

  return (
    <div
      className={cn('rounded-xl border border-l-4 bg-card p-4', styles.border, onClick && 'cursor-pointer hover:shadow-md transition-shadow')}
      onClick={onClick}
    >
      <p className="mb-3 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex items-center gap-4">
        <div className="flex flex-col gap-1.5 rounded-lg bg-foreground/5 p-2">
          <div
            className={cn(
              'h-5 w-5 rounded-full transition-colors',
              status === 'red' ? 'bg-ansut-danger shadow-[0_0_8px] shadow-ansut-danger/50' : 'bg-ansut-danger/20'
            )}
          />
          <div
            className={cn(
              'h-5 w-5 rounded-full transition-colors',
              status === 'orange' ? 'bg-ansut-warning shadow-[0_0_8px] shadow-ansut-warning/50' : 'bg-ansut-warning/20'
            )}
          />
          <div
            className={cn(
              'h-5 w-5 rounded-full transition-colors',
              status === 'green' ? 'bg-ansut-success shadow-[0_0_8px] shadow-ansut-success/50' : 'bg-ansut-success/20'
            )}
          />
        </div>
        <div>
          <span className={cn('text-xl font-bold', styles.text)}>
            {displayValue ?? (value !== null ? String(value) : 'N/D')}
          </span>
        </div>
      </div>
    </div>
  );
});
