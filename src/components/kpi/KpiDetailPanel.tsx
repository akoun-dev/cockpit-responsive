import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { formatKpiValue, statusToTailwind } from '@/lib/kpi-utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { X, TrendingUp, TrendingDown, Minus, Database, Clock, Calendar, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { KpiValue, ScreenId, KpiStatus } from '@/types';

interface KpiDetailPanelProps {
  kpiCode: string;
  screen: ScreenId;
  onClose: () => void;
}

interface HistoryRow {
  period_year: number;
  period_quarter: number | null;
  period_month: number | null;
  value_num: number | null;
  target_num: number | null;
  status: string;
  updated_at: string;
  source: string | null;
  notes: string | null;
  kpi_label: string;
  unit: string;
}

export function KpiDetailPanel({ kpiCode, screen, onClose }: KpiDetailPanelProps) {
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data } = await supabase
        .from('kpi_values')
        .select('period_year, period_quarter, period_month, value_num, target_num, status, updated_at, source, notes, kpi_label, unit')
        .eq('kpi_code', kpiCode)
        .eq('screen', screen)
        .order('period_year', { ascending: true })
        .order('period_quarter', { ascending: true })
        .order('period_month', { ascending: true });
      setHistory((data as HistoryRow[]) ?? []);
      setLoading(false);
    }
    load();
  }, [kpiCode, screen]);

  const latest = history.length > 0 ? history[history.length - 1] : null;
  const previous = history.length > 1 ? history[history.length - 2] : null;

  const evolution = latest?.value_num != null && previous?.value_num != null && previous.value_num !== 0
    ? ((latest.value_num - previous.value_num) / Math.abs(previous.value_num)) * 100
    : null;

  const chartData = history
    .filter((h) => h.value_num != null)
    .map((h) => ({
      period: h.period_month
        ? `${h.period_year}-${String(h.period_month).padStart(2, '0')}`
        : h.period_quarter
          ? `${h.period_year} T${h.period_quarter}`
          : `${h.period_year}`,
      value: h.value_num,
      target: h.target_num,
    }));

  const styles = latest ? statusToTailwind(latest.status as KpiStatus) : statusToTailwind('neutral');

  return (
    <Card className="border-l-4 border-l-primary">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <Badge variant="outline" className="mb-2 text-xs">{kpiCode}</Badge>
            <CardTitle className="text-lg">{latest?.kpi_label ?? kpiCode}</CardTitle>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {loading ? (
          <div className="h-48 animate-pulse rounded bg-muted" />
        ) : (
          <>
            {/* Current value */}
            <div className="flex items-end gap-4">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Valeur actuelle</p>
                <span className={cn('text-3xl font-bold', styles.text)}>
                  {latest ? formatKpiValue(latest.value_num, latest.unit) : '—'}
                </span>
              </div>
              {latest?.target_num != null && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Cible</p>
                  <span className="text-xl font-semibold text-muted-foreground">
                    {formatKpiValue(latest.target_num, latest.unit)}
                  </span>
                </div>
              )}
              {evolution != null && (
              <div className={cn(
                  'flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold',
                  evolution > 0 ? 'bg-ansut-success/10 text-ansut-success' : evolution < 0 ? 'bg-ansut-danger-light text-ansut-danger' : 'bg-muted text-muted-foreground'
                )}>
                  {evolution > 0 ? <TrendingUp className="h-3 w-3" /> : evolution < 0 ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                  {evolution > 0 ? '+' : ''}{evolution.toFixed(1)}%
                </div>
              )}
            </div>

            <Separator />

            {/* Trend chart */}
            {chartData.length > 1 && (
              <div>
                <p className="text-sm font-medium mb-2">Historique des valeurs</p>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="period" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                      <YAxis tick={{ fontSize: 11 }} className="text-muted-foreground" />
                      <Tooltip />
                      <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} name="Valeur" />
                      <Line type="monotone" dataKey="target" stroke="hsl(var(--muted-foreground))" strokeWidth={1} strokeDasharray="5 5" dot={false} name="Cible" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <Separator />

            {/* Data governance metadata */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 text-sm">
                <Database className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Source</p>
                  <p className="font-medium">{latest?.source ?? 'Non renseignée'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Dernière MAJ</p>
                  <p className="font-medium">
                    {latest?.updated_at
                      ? new Date(latest.updated_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
                      : '—'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Points de données</p>
                  <p className="font-medium">{history.length} enregistrement{history.length > 1 ? 's' : ''}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Info className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Statut</p>
                  <Badge className={cn('text-xs', styles.bg, styles.text)}>
                    {latest?.status === 'green' ? 'Bon' : latest?.status === 'orange' ? 'Attention' : latest?.status === 'red' ? 'Critique' : 'Neutre'}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Notes */}
            {latest?.notes && (
              <>
                <Separator />
                <div>
                  <p className="text-sm font-medium mb-1">Notes</p>
                  <p className="text-sm text-muted-foreground">{latest.notes}</p>
                </div>
              </>
            )}

            {/* History table */}
            {history.length > 1 && (
              <>
                <Separator />
                <div>
                  <p className="text-sm font-medium mb-2">Détail par période</p>
                  <div className="max-h-40 overflow-auto rounded border">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/50 sticky top-0">
                        <tr>
                          <th className="px-2 py-1.5 text-left font-medium">Période</th>
                          <th className="px-2 py-1.5 text-right font-medium">Valeur</th>
                          <th className="px-2 py-1.5 text-right font-medium">Cible</th>
                          <th className="px-2 py-1.5 text-center font-medium">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {[...history].reverse().map((h, i) => (
                          <tr key={i} className="hover:bg-muted/30">
                            <td className="px-2 py-1.5">
                              {h.period_month
                                ? `${h.period_year}-${String(h.period_month).padStart(2, '0')}`
                                : h.period_quarter
                                  ? `${h.period_year} T${h.period_quarter}`
                                  : `${h.period_year}`}
                            </td>
                            <td className="px-2 py-1.5 text-right font-medium">{formatKpiValue(h.value_num, h.unit)}</td>
                            <td className="px-2 py-1.5 text-right text-muted-foreground">{h.target_num != null ? formatKpiValue(h.target_num, h.unit) : '—'}</td>
                            <td className="px-2 py-1.5 text-center">
                              <span className={cn(
                                'inline-block h-2 w-2 rounded-full',
                                h.status === 'green' && 'bg-ansut-success',
                                h.status === 'orange' && 'bg-ansut-warning',
                                h.status === 'red' && 'bg-ansut-danger',
                                h.status === 'neutral' && 'bg-ansut-gray',
                              )} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
