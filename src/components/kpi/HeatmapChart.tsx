import { cn } from '@/lib/utils';

interface HeatmapChartProps {
  label: string;
  rows: string[];
  cols: string[];
  values: number[][];
  minColor?: string;
  maxColor?: string;
  colorMode?: 'relative' | 'risk-matrix';
  onCellClick?: (rowIndex: number, colIndex: number) => void;
  highlightCell?: [number, number] | null;
}

function getHeatColor(value: number, min: number, max: number): string {
  if (max === min) return 'hsl(var(--muted))';
  const ratio = (value - min) / (max - min);
  if (ratio <= 0.33) return 'hsl(122, 43%, 34%)';
  if (ratio <= 0.66) return 'hsl(42, 97%, 53%)';
  return 'hsl(0, 72%, 47%)';
}

function getRiskMatrixColor(rowIndex: number, colIndex: number): string {
  const score = (rowIndex + 1) * (colIndex + 1);
  if (score <= 5) return 'hsl(122, 43%, 34%)';
  if (score <= 10) return 'hsl(42, 97%, 53%)';
  if (score <= 15) return 'hsl(27, 87%, 54%)';
  return 'hsl(0, 72%, 47%)';
}

export function HeatmapChart({
  label,
  rows,
  cols,
  values,
  colorMode = 'relative',
  onCellClick,
  highlightCell,
}: HeatmapChartProps) {
  const allValues = values.flat();
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);

  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="mb-3 text-xs font-medium text-muted-foreground">{label}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left text-muted-foreground" />
              {cols.map((col) => (
                <th key={col} className="p-2 text-center font-medium text-muted-foreground">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={row}>
                <td className="p-2 font-medium text-muted-foreground">{row}</td>
                {cols.map((col, ci) => {
                  const val = values[ri]?.[ci] ?? 0;
                  const isHighlighted = highlightCell?.[0] === ri && highlightCell?.[1] === ci;
                  const bgColor = colorMode === 'risk-matrix'
                    ? getRiskMatrixColor(ri, ci)
                    : getHeatColor(val, min, max);

                  return (
                    <td key={col} className="p-1">
                      <div
                        className={cn(
                          'flex h-10 w-full items-center justify-center rounded-md text-xs font-bold transition-all',
                          onCellClick && 'cursor-pointer hover:scale-105 hover:shadow-md',
                          isHighlighted && 'ring-3 ring-white shadow-lg scale-110',
                        )}
                        style={{ backgroundColor: bgColor, color: 'white' }}
                        onClick={() => onCellClick?.(ri, ci)}
                      >
                        {val}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Legend */}
      <div className="mt-3 flex items-center justify-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <div className="h-3 w-3 rounded" style={{ backgroundColor: 'hsl(122, 43%, 34%)' }} />
          <span>{colorMode === 'risk-matrix' ? '1-5' : 'Faible'}</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-3 w-3 rounded" style={{ backgroundColor: 'hsl(42, 97%, 53%)' }} />
          <span>{colorMode === 'risk-matrix' ? '6-10' : 'Moyen'}</span>
        </div>
        {colorMode === 'risk-matrix' && (
          <div className="flex items-center gap-1">
            <div className="h-3 w-3 rounded" style={{ backgroundColor: 'hsl(27, 87%, 54%)' }} />
            <span>12-15</span>
          </div>
        )}
        <div className="flex items-center gap-1">
          <div className="h-3 w-3 rounded" style={{ backgroundColor: 'hsl(0, 72%, 47%)' }} />
          <span>{colorMode === 'risk-matrix' ? '16-25' : 'Élevé'}</span>
        </div>
      </div>
    </div>
  );
}
