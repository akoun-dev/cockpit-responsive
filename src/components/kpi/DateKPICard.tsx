import { memo } from 'react';
import { statusToTailwind, formatDate } from '@/lib/kpi-utils';
import type { KpiStatus } from '@/types';
import { cn } from '@/lib/utils';
import { Calendar } from 'lucide-react';

interface DateKPICardProps {
  label: string;
  actualDate: string | null;
  targetDate: string;
  status: KpiStatus;
  onClick?: () => void;
}

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr);
  const now = new Date();
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export const DateKPICard = memo(function DateKPICard({
  label,
  actualDate,
  targetDate,
  status,
  onClick,
}: DateKPICardProps) {
  const styles = statusToTailwind(status);
  const remaining = daysUntil(targetDate);
  const showCountdown = !actualDate && remaining > 0 && remaining <= 30;

  return (
    <div className={cn('rounded-xl border border-l-4 bg-card p-4', styles.border, onClick && 'cursor-pointer hover:shadow-md transition-shadow')} onClick={onClick}>
      <p className="mb-2 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex items-center gap-2">
        <Calendar className={cn('h-5 w-5', styles.text)} />
        <span className={cn('text-lg font-bold', styles.text)}>
          {actualDate ? formatDate(actualDate) : 'En attente'}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span>Échéance : {formatDate(targetDate)}</span>
        {showCountdown && (
          <span className="rounded-full bg-ansut-orange-light px-2 py-0.5 font-medium text-ansut-orange">
            J-{remaining}
          </span>
        )}
      </div>
    </div>
  );
});
