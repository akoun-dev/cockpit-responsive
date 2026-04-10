import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import type { ScreenId } from '@/types';
import { ArrowRight } from 'lucide-react';

type SignalLevel = 'critical' | 'warning' | 'stable' | 'ok';

interface SignalCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  unit?: string;
  trend?: string;
  insight: string;
  level: SignalLevel;
  screen: ScreenId;
  delay?: number;
}

const LEVEL_STYLES: Record<SignalLevel, string> = {
  critical: 'border-l-signal-critical/60',
  warning: 'border-l-signal-warning/60',
  stable: 'border-l-signal-stable/60',
  ok: 'border-l-signal-ok/60',
};

const LEVEL_DOT: Record<SignalLevel, string> = {
  critical: 'bg-signal-critical',
  warning: 'bg-signal-warning',
  stable: 'bg-signal-stable',
  ok: 'bg-signal-ok',
};

export function SignalCard({ icon, label, value, unit, trend, insight, level, screen, delay = 0 }: SignalCardProps) {
  const { setActiveScreen } = useAppStore();

  return (
    <button
      onClick={() => setActiveScreen(screen)}
      className={cn(
        'group relative flex flex-col gap-2 rounded-xl border border-l-[3px] bg-card p-4 text-left',
        'card-elevated card-elevated-hover cursor-pointer',
        'opacity-0 animate-fade-up',
        LEVEL_STYLES[level],
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            {icon}
          </div>
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
        </div>
        <span className={cn('h-2 w-2 rounded-full', LEVEL_DOT[level])} />
      </div>

      {/* Metric */}
      <div className="flex items-baseline gap-1.5">
        <span className="text-2xl font-bold text-foreground tracking-tight">{value}</span>
        {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
        {trend && (
          <span className={cn(
            'ml-auto text-xs font-medium',
            trend.startsWith('+') ? 'text-signal-ok' : trend.startsWith('-') ? 'text-signal-critical' : 'text-muted-foreground',
          )}>
            {trend}
          </span>
        )}
      </div>

      {/* AI insight */}
      <p className="text-xs leading-snug text-muted-foreground line-clamp-2">{insight}</p>

      {/* Hover arrow */}
      <ArrowRight className="absolute right-3 top-4 h-3.5 w-3.5 text-muted-foreground/0 group-hover:text-muted-foreground transition-all" />
    </button>
  );
}
