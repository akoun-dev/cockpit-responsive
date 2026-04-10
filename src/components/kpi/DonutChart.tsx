import { memo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface DonutChartProps {
  label: string;
  data: Array<{ name: string; value: number; color?: string }>;
  centerValue?: string;
  centerLabel?: string;
}

const DEFAULT_COLORS = [
  'hsl(212, 66%, 39%)',
  'hsl(27, 87%, 54%)',
  'hsl(122, 43%, 34%)',
  'hsl(42, 97%, 53%)',
  'hsl(0, 72%, 47%)',
  'hsl(212, 66%, 60%)',
];

export const DonutChart = memo(function DonutChart({
  label,
  data,
  centerValue,
  centerLabel,
}: DonutChartProps) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="mb-2 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex items-center gap-4">
        <div className="relative h-36 w-36 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius="55%"
                outerRadius="85%"
                dataKey="value"
                strokeWidth={2}
                stroke="hsl(var(--card))"
              >
                {data.map((entry, i) => (
                  <Cell
                    key={entry.name}
                    fill={entry.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(val: number) => val.toFixed(1) + ' %'}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid hsl(var(--border))',
                  background: 'hsl(var(--card))',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          {centerValue && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold text-foreground">{centerValue}</span>
              {centerLabel && (
                <span className="text-xs text-muted-foreground">{centerLabel}</span>
              )}
            </div>
          )}
        </div>
        {/* Legend */}
        <div className="flex flex-col gap-1.5">
          {data.map((entry, i) => (
            <div key={entry.name} className="flex items-center gap-2 text-xs">
              <div
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor:
                    entry.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length],
                }}
              />
              <span className="text-muted-foreground">{entry.name}</span>
              <span className="font-medium text-foreground">{entry.value.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
