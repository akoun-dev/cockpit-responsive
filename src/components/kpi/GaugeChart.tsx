import { memo } from 'react';
import {
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  ResponsiveContainer,
} from 'recharts';
import { statusToTailwind } from '@/lib/kpi-utils';
import type { KpiStatus } from '@/types';
import { cn } from '@/lib/utils';

interface GaugeChartProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  target?: number;
  unit?: string;
  status?: KpiStatus;
  size?: number;
  onClick?: () => void;
}

const STATUS_COLORS: Record<KpiStatus, string> = {
  green: 'hsl(122, 43%, 34%)',
  orange: 'hsl(42, 97%, 53%)',
  red: 'hsl(0, 72%, 47%)',
  neutral: 'hsl(0, 0%, 53%)',
};

export const GaugeChart = memo(function GaugeChart({
  label,
  value,
  min = 0,
  max,
  target = 0,
  unit = '',
  status = 'neutral',
  onClick,
}: GaugeChartProps) {
  const styles = statusToTailwind(status);
  const pct = Math.min(((value - min) / (max - min)) * 100, 100);

  const chartData = [{ value: pct, fill: STATUS_COLORS[status] }];

  return (
    <div className={cn('rounded-xl border bg-card p-4', styles.border, 'border-l-4', onClick && 'cursor-pointer hover:shadow-md transition-shadow')} onClick={onClick}>
      <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="relative mx-auto h-32 w-full max-w-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="100%"
            innerRadius="70%"
            outerRadius="100%"
            startAngle={180}
            endAngle={0}
            data={chartData}
            barSize={12}
          >
            <PolarAngleAxis
              type="number"
              domain={[0, 100]}
              tick={false}
              angleAxisId={0}
            />
            <RadialBar
              dataKey="value"
              cornerRadius={6}
              background={{ fill: 'hsl(var(--muted))' }}
              angleAxisId={0}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center">
          <span className={cn('text-xl font-bold', styles.text)}>
            {value.toFixed(1)}{unit}
          </span>
        </div>
      </div>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        Cible : {target}{unit}
      </p>
    </div>
  );
});
