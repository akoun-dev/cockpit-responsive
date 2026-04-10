import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';

interface BarChartKpiProps {
  label: string;
  data: Array<{ name: string; value: number; target?: number }>;
  unit: string;
  orientation?: 'vertical' | 'horizontal';
  showTarget?: boolean;
}

export function BarChartKpi({
  label,
  data,
  unit,
  orientation = 'vertical',
  showTarget = false,
}: BarChartKpiProps) {
  const targetVal = showTarget ? data.find((d) => d.target !== undefined)?.target : undefined;

  const layout = orientation === 'horizontal' ? 'vertical' : 'horizontal';

  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="mb-3 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout={layout} margin={{ top: 5, right: 20, bottom: 5, left: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            {layout === 'horizontal' ? (
              <>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              </>
            ) : (
              <>
                <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              </>
            )}
            <Tooltip
              formatter={(val: number) => `${val.toLocaleString('fr-CI')} ${unit}`}
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid hsl(var(--border))',
                background: 'hsl(var(--card))',
                fontSize: '12px',
              }}
            />
            <Bar dataKey="value" fill="hsl(212, 66%, 39%)" radius={[4, 4, 0, 0]} />
            {showTarget && targetVal !== undefined && (
              <ReferenceLine
                y={layout === 'horizontal' ? targetVal : undefined}
                x={layout !== 'horizontal' ? targetVal : undefined}
                stroke="hsl(27, 87%, 54%)"
                strokeDasharray="5 5"
                strokeWidth={2}
                label={{ value: `Cible: ${targetVal}${unit}`, fontSize: 10, fill: 'hsl(27, 87%, 54%)' }}
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
