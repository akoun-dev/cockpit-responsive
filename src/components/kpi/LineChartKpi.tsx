import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface LineChartKpiProps {
  label: string;
  data: Array<{ period: string; value: number; target?: number }>;
  unit: string;
  showTarget?: boolean;
}

export function LineChartKpi({
  label,
  data,
  unit,
  showTarget = false,
}: LineChartKpiProps) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="mb-3 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="period" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
            <Tooltip
              formatter={(val: number) => `${val.toLocaleString('fr-CI')} ${unit}`}
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid hsl(var(--border))',
                background: 'hsl(var(--card))',
                fontSize: '12px',
              }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke="hsl(212, 66%, 39%)"
              strokeWidth={2}
              dot={{ r: 4, fill: 'hsl(212, 66%, 39%)' }}
              activeDot={{ r: 6 }}
            />
            {showTarget && (
              <Line
                type="monotone"
                dataKey="target"
                stroke="hsl(27, 87%, 54%)"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
