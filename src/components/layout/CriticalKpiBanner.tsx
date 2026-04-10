import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { AlertTriangle, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ScreenId } from '@/types';

interface CriticalKpi {
  id: string;
  kpi_code: string;
  kpi_label: string;
  value_num: number | null;
  target_num: number | null;
  unit: string;
  screen: string;
}

export function CriticalKpiBanner() {
  const [kpis, setKpis] = useState<CriticalKpi[]>([]);
  const [dismissed, setDismissed] = useState(false);
  const filters = useAppStore((s) => s.filters);
  const setActiveScreen = useAppStore((s) => s.setActiveScreen);
  const setSelectedKpiCode = useAppStore((s) => s.setSelectedKpiCode);

  useEffect(() => {
    const year = filters.year ?? new Date().getFullYear();
    supabase
      .from('kpi_values')
      .select('id, kpi_code, kpi_label, value_num, target_num, unit, screen')
      .eq('period_year', year)
      .eq('status', 'red')
      .limit(5)
      .then(({ data }) => {
        if (data) setKpis(data as CriticalKpi[]);
      });
  }, [filters.year]);

  if (dismissed || kpis.length === 0) return null;

  return (
    <div className="mx-3 mt-2 md:mx-4 lg:mx-6 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-wide">
            Indicateurs critiques
          </span>
        </div>
        <button onClick={() => setDismissed(true)} className="rounded p-1 hover:bg-destructive/10">
          <X className="h-3.5 w-3.5 text-destructive" />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-3">
        {kpis.map((kpi) => (
          <button
            key={kpi.id}
            onClick={() => {
              setActiveScreen(kpi.screen as ScreenId);
              setSelectedKpiCode(kpi.kpi_code);
            }}
            className={cn(
              'flex items-center gap-2 rounded-md border border-destructive/20 bg-card px-3 py-1.5 text-sm transition-colors hover:bg-destructive/10',
            )}
          >
            <div className="h-2 w-2 rounded-full bg-destructive shrink-0" />
            <span className="font-medium text-foreground">{kpi.kpi_label}</span>
            <span className="text-destructive font-bold">
              {kpi.value_num !== null ? kpi.value_num.toLocaleString('fr-FR') : '—'}
              {kpi.unit ? ` ${kpi.unit}` : ''}
            </span>
            {kpi.target_num !== null && (
              <span className="text-muted-foreground text-xs">
                / {kpi.target_num.toLocaleString('fr-FR')}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
