import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { computeKpiStatus } from '@/lib/kpi-utils';
import type { KpiValue, ScreenId } from '@/types';

interface UseKpiDataOptions {
  screen: ScreenId;
  category?: string;
  kpiCodes?: string[];
}

interface SupabaseKpiRow {
  id: string;
  screen: string;
  category: string;
  kpi_code: string;
  kpi_label: string;
  value_num: number | null;
  value_text: string | null;
  unit: string;
  target_num: number | null;
  target_text: string | null;
  period_year: number;
  period_quarter: number | null;
  period_month: number | null;
  direction: string | null;
  status: string;
  source: string | null;
  updated_at: string;
  updated_by: string | null;
  notes: string | null;
}

function mapRow(r: SupabaseKpiRow): KpiValue {
  const status = computeKpiStatus({
    valueNum: r.value_num,
    targetNum: r.target_num,
    kpiCode: r.kpi_code,
  });
  return {
    id: r.id,
    screen: r.screen as ScreenId,
    category: r.category,
    kpiCode: r.kpi_code,
    kpiLabel: r.kpi_label,
    valueNum: r.value_num,
    valueText: r.value_text,
    unit: r.unit,
    targetNum: r.target_num,
    targetText: r.target_text,
    periodYear: r.period_year,
    periodQuarter: r.period_quarter,
    periodMonth: r.period_month,
    direction: r.direction,
    status,
    source: r.source,
    updatedAt: r.updated_at,
    updatedBy: r.updated_by,
    notes: r.notes,
  };
}

/** Map of kpiCode → previous year numeric value */
export type PreviousYearMap = Record<string, number | null>;

export function useKpiData({ screen, category, kpiCodes }: UseKpiDataOptions) {
  const filters = useAppStore((s) => s.filters);

  // Stable query key using sorted codes
  const stableKpiCodes = useMemo(
    () => (kpiCodes ? [...kpiCodes].sort() : undefined),
    [kpiCodes?.join(',')]
  );

  const queryKey = useMemo(
    () => ['kpi-data', screen, category, stableKpiCodes, filters] as const,
    [screen, category, stableKpiCodes, filters]
  );

  const {
    data: queryData,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      // Current year query
      let q = supabase.from('kpi_values').select('*').eq('screen', screen);
      if (filters.year) q = q.eq('period_year', filters.year);
      if (filters.quarter) q = q.eq('period_quarter', filters.quarter);
      if (filters.month) q = q.eq('period_month', filters.month);
      if (filters.direction) q = q.eq('direction', filters.direction);
      if (category) q = q.eq('category', category);
      if (stableKpiCodes?.length) q = q.in('kpi_code', stableKpiCodes);

      // Previous year query (N-1)
      const prevYear = (filters.year ?? new Date().getFullYear()) - 1;
      let qPrev = supabase
        .from('kpi_values')
        .select('kpi_code, value_num')
        .eq('screen', screen)
        .eq('period_year', prevYear);
      if (filters.quarter) qPrev = qPrev.eq('period_quarter', filters.quarter);
      if (filters.month) qPrev = qPrev.eq('period_month', filters.month);
      if (filters.direction) qPrev = qPrev.eq('direction', filters.direction);
      if (category) qPrev = qPrev.eq('category', category);
      if (stableKpiCodes?.length) qPrev = qPrev.in('kpi_code', stableKpiCodes);

      const [currentRes, prevRes] = await Promise.all([
        q.order('kpi_code'),
        qPrev.order('kpi_code'),
      ]);

      if (currentRes.error) throw currentRes.error;
      if (prevRes.error) throw prevRes.error;

      const data = (currentRes.data ?? []).map((r) =>
        mapRow(r as unknown as SupabaseKpiRow)
      );

      const pyMap: PreviousYearMap = {};
      for (const row of prevRes.data ?? []) {
        pyMap[row.kpi_code] = row.value_num;
      }

      return { data, previousYear: pyMap };
    },
    staleTime: 5 * 60 * 1000, // 5 min cache
    refetchInterval: 60_000, // Auto-refresh every 60s (CDC requirement)
    retry: 2,
  });

  const data = queryData?.data ?? [];
  const previousYear = queryData?.previousYear ?? {};
  const error = queryError instanceof Error ? queryError.message : queryError ? 'Erreur inconnue' : null;

  const lastUpdated =
    data.length > 0
      ? data.reduce(
          (m, d) => (d.updatedAt > m ? d.updatedAt : m),
          data[0].updatedAt
        )
      : null;

  return { data, previousYear, isLoading, error, refetch, lastUpdated };
}
