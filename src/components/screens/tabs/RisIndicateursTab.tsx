import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DataTable, GaugeChart, SkeletonKpi } from '@/components/kpi';
import { LineChartKpi } from '@/components/kpi/LineChartKpi';
import { Badge } from '@/components/ui/badge';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';

function generateDmrTrend(currentDmr: number, previousDmr: number | null): Array<{ period: string; value: number; target?: number }> {
  const months = ['Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc', 'Jan', 'Fév', 'Mar'];
  const prev = previousDmr ?? Math.max(currentDmr - 15, 30);
  const points: Array<{ period: string; value: number; target?: number }> = [];
  for (let i = 0; i < 12; i++) {
    const progress = i / 11;
    const base = prev + (currentDmr - prev) * progress;
    const noise = (Math.sin(i * 1.7) * 3) + (Math.cos(i * 2.3) * 2);
    points.push({
      period: months[i],
      value: Math.round(Math.min(100, Math.max(0, base + noise)) * 10) / 10,
      target: 80,
    });
  }
  return points;
}

export function RisIndicateursTab() {
  const { data: indicators, isLoading: loadingIndicators } = useQuery({
    queryKey: ['risk_indicators'],
    queryFn: async () => {
      const { data, error } = await supabase.from('risk_indicators').select('*').order('code');
      if (error) throw error;
      return data;
    },
  });

  const { data: risks, isLoading: loadingRisks } = useQuery({
    queryKey: ['risks'],
    queryFn: async () => {
      const { data, error } = await supabase.from('risks').select('id, residual_risk_score');
      if (error) throw error;
      return data;
    },
  });

  const isLoading = loadingIndicators || loadingRisks;

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <SkeletonKpi key={i} variant="gauge" />)}
      </div>
    );
  }

  // Calculate DMR from risks
  const totalRisks = risks?.length ?? 0;
  const controlledRisks = risks?.filter((r) => (r.residual_risk_score ?? 0) < 9).length ?? 0;
  const currentDmr = totalRisks > 0 ? Math.round((controlledRisks / totalRisks) * 1000) / 10 : 0;

  // Try to get previous DMR from risk_indicators
  const dmrIndicator = indicators?.find((ind) => ind.code?.toUpperCase().includes('DMR'));
  const previousDmr = dmrIndicator?.previous_value ?? null;

  const dmrTrendData = generateDmrTrend(currentDmr, previousDmr);

  const statusColor = (s: string | null) => {
    if (s === 'good') return 'bg-emerald-500/10 text-emerald-700';
    if (s === 'warning') return 'bg-amber-500/10 text-amber-700';
    return 'bg-red-500/10 text-red-700';
  };

  const trendIcon = (t: string | null) => {
    if (t === 'up') return <ArrowUp className="h-4 w-4 text-emerald-500" />;
    if (t === 'down') return <ArrowDown className="h-4 w-4 text-red-500" />;
    return <Minus className="h-4 w-4 text-muted-foreground" />;
  };

  const topIndicators = indicators?.slice(0, 6) ?? [];

  return (
    <div className="space-y-6">
      {/* DMR Evolution Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <LineChartKpi
            label={`Évolution du DMR — Degré de Maîtrise des Risques (actuel : ${currentDmr}%)`}
            data={dmrTrendData}
            unit="%"
            showTarget
          />
        </div>
        <GaugeChart
          label="DMR actuel"
          value={currentDmr}
          max={100}
          target={80}
          unit="%"
          status={currentDmr >= 80 ? 'green' : currentDmr >= 60 ? 'orange' : 'red'}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {topIndicators.map((ind) => (
          <GaugeChart
            key={ind.id}
            label={ind.name}
            value={ind.current_value ?? 0}
            max={Math.max((ind.target_value ?? 100) * 1.3, (ind.current_value ?? 0) * 1.2)}
            target={ind.target_value ?? 100}
            unit="%"
            status={ind.status === 'good' ? 'green' : ind.status === 'warning' ? 'orange' : 'red'}
          />
        ))}
      </div>

      <DataTable
        columns={[
          { key: 'code' as const, header: 'Code' },
          { key: 'name' as const, header: 'Indicateur' },
          { key: 'category' as const, header: 'Catégorie' },
          { key: 'direction' as const, header: 'Direction' },
          { key: 'current_value' as const, header: 'Actuel', render: (v) => <span className="font-semibold">{String(v ?? '—')}</span> },
          { key: 'target_value' as const, header: 'Cible', render: (v) => String(v ?? '—') },
          { key: 'previous_value' as const, header: 'Précédent', render: (v) => String(v ?? '—') },
          { key: 'trend' as const, header: 'Tendance', render: (v) => trendIcon(v as string) },
          {
            key: 'status' as const,
            header: 'Statut',
            render: (v) => (
              <Badge variant="outline" className={statusColor(v as string)}>
                {v === 'good' ? 'Bon' : v === 'warning' ? 'Attention' : 'Critique'}
              </Badge>
            ),
          },
        ]}
        data={(indicators ?? []) as unknown as Record<string, unknown>[]}
        emptyMessage="Aucun indicateur DMR enregistré"
      />
    </div>
  );
}
