import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { ScreenId } from '@/types';

interface SubMetric {
  label: string;
  value: string | number;
  level?: 'ok' | 'warning' | 'critical' | 'neutral';
}

interface StrategicCardProps {
  icon: React.ReactNode;
  title: string;
  mainValue: string | number;
  mainUnit?: string;
  subMetrics: SubMetric[];
  level: 'ok' | 'warning' | 'critical' | 'stable';
  screen: ScreenId;
  delay?: number;
  trend?: 'up' | 'down' | 'stable';
}

const BORDER_COLORS = {
  ok: 'border-l-signal-ok',
  warning: 'border-l-signal-warning',
  critical: 'border-l-signal-critical',
  stable: 'border-l-signal-stable',
};

const LEVEL_COLORS = {
  ok: 'text-signal-ok',
  warning: 'text-signal-warning',
  critical: 'text-signal-critical',
  neutral: 'text-muted-foreground',
};

const TREND_ICONS = {
  up: <TrendingUp className="h-4 w-4 text-signal-ok" />,
  down: <TrendingDown className="h-4 w-4 text-signal-critical" />,
  stable: <Minus className="h-3.5 w-3.5 text-muted-foreground" />,
};

export function StrategicCard({
  icon, title, mainValue, mainUnit, subMetrics, level, screen, delay = 0, trend,
}: StrategicCardProps) {
  const { setActiveScreen } = useAppStore();

  // Force destructive color when value is 0 and level is critical/warning
  const isZeroCritical = (mainValue === 0 || mainValue === '0') && (level === 'critical' || level === 'warning');

  return (
    <button
      onClick={() => setActiveScreen(screen)}
      className={cn(
        'text-left w-full rounded-xl bg-card border-l-4 p-5 card-soft animate-scale-in cursor-pointer',
        BORDER_COLORS[level],
        level === 'critical' && 'ring-1 ring-signal-critical/30',
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'backwards' }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="text-muted-foreground">{icon}</div>
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</h3>
      </div>
      <div className="flex items-baseline gap-1.5 mb-4">
        <span className={cn(
          'text-4xl font-black',
          isZeroCritical ? 'text-destructive' : 'text-foreground',
        )}>
          {mainValue}
        </span>
        {mainUnit && <span className="text-sm text-muted-foreground">{mainUnit}</span>}
        {trend && <span className="ml-1">{TREND_ICONS[trend]}</span>}
      </div>
      <div className="space-y-1.5">
        {subMetrics.map((m, i) => (
          <div key={i} className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{m.label}</span>
            <span className={cn('font-semibold', LEVEL_COLORS[m.level ?? 'neutral'])}>{m.value}</span>
          </div>
        ))}
      </div>
    </button>
  );
}
