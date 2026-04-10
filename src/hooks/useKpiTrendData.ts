import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { ScreenId } from '@/types';

export interface TrendPoint {
  period: string;
  value: number;
  target?: number;
}

interface UseKpiTrendDataOptions {
  screen: ScreenId;
  kpiCodes: string[];
}

export function useKpiTrendData({ screen, kpiCodes }: UseKpiTrendDataOptions) {
  const [trends, setTrends] = useState<Map<string, TrendPoint[]>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTrends = useCallback(async () => {
    if (!kpiCodes.length) return;
    setIsLoading(true);
    setError(null);
    try {
      const { data: rows, error: err } = await supabase
        .from('kpi_values')
        .select('kpi_code, value_num, target_num, period_year, period_quarter')
        .eq('screen', screen)
        .in('kpi_code', kpiCodes)
        .order('period_year')
        .order('period_quarter');

      if (err) throw err;

      const map = new Map<string, TrendPoint[]>();
      for (const r of rows ?? []) {
        const code = r.kpi_code as string;
        const q = r.period_quarter ?? 1;
        const y = r.period_year as number;
        const point: TrendPoint = {
          period: `T${q} ${y}`,
          value: (r.value_num as number) ?? 0,
          target: (r.target_num as number) ?? undefined,
        };
        if (!map.has(code)) map.set(code, []);
        map.get(code)!.push(point);
      }
      setTrends(map);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  }, [screen, JSON.stringify(kpiCodes)]);

  useEffect(() => {
    fetchTrends();
  }, [fetchTrends]);

  return { trends, isLoading, error };
}
