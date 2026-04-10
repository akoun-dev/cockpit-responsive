import { Line } from 'recharts';

/**
 * Ghost prediction line for recharts LineChart.
 * Usage: Add <PredictiveLine dataKey="predicted" /> inside a <LineChart>.
 * The parent data array should include a `predicted` field for future points.
 */
export function PredictiveLine({
  dataKey = 'predicted',
  color = 'hsl(var(--suta-purple))',
}: {
  dataKey?: string;
  color?: string;
}) {
  return (
    <Line
      type="monotone"
      dataKey={dataKey}
      stroke={color}
      strokeWidth={2}
      strokeDasharray="6 4"
      dot={false}
      connectNulls
      name="Trajectoire assistée SUTA"
    />
  );
}

/**
 * Generates prediction data points by projecting current trend + improvement factor.
 * @param currentValue - Current metric value (0-100)
 * @param targetValue - Target value (0-100)
 * @param months - Number of months to project
 * @param boostFactor - Improvement factor if SUTA recommendations are applied (e.g., 1.3 = 30% faster)
 */
export function generatePrediction(
  currentValue: number,
  targetValue: number,
  months: number = 6,
  boostFactor: number = 1.3,
): { month: number; current: number; predicted: number }[] {
  const gap = targetValue - currentValue;
  const monthlyGain = gap / (months * boostFactor);
  const monthlyGainNatural = gap / (months * 2);

  return Array.from({ length: months + 1 }, (_, i) => ({
    month: i,
    current: Math.min(currentValue + monthlyGainNatural * i, targetValue),
    predicted: Math.min(currentValue + monthlyGain * i, targetValue),
  }));
}
