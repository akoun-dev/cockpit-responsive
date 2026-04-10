import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { KPICard } from '@/components/kpi';
import { KpiDetailPanel } from '@/components/kpi/KpiDetailPanel';

import { MapPin, TrendingUp, Users, Wifi } from 'lucide-react';
import { REGIONS } from '@/lib/constants';
import type { KpiValue, ScreenId } from '@/types';
import { computeKpiStatus } from '@/lib/kpi-utils';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';

interface RegionSummary {
  region: string;
  siteCount: number;
  coverageCount: number;
  kpis: KpiValue[];
}

export function AnalyseRegionaleScreen() {
  const filters = useAppStore((s) => s.filters);
  const { selectedKpiCode, setSelectedKpiCode } = useAppStore();
  const [regions, setRegions] = useState<RegionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [filters.year, filters.region]);

  async function loadData() {
    setLoading(true);
    const year = filters.year ?? new Date().getFullYear();

    const [sitesRes, coverageRes, kpiRes] = await Promise.all([
      supabase.from('geo_sites').select('region').then(({ data }) => data ?? []),
      supabase.from('geo_coverage_zones').select('region').then(({ data }) => data ?? []),
      supabase
        .from('kpi_values')
        .select('*')
        .eq('period_year', year)
        .in('screen', ['operationnel', 'cartographie'])
        .then(({ data }) => data ?? []),
    ]);

    const regionList = filters.region ? [filters.region] : [...REGIONS];

    const summaries: RegionSummary[] = regionList.map((r) => ({
      region: r,
      siteCount: sitesRes.filter((s) => s.region === r).length,
      coverageCount: coverageRes.filter((c) => c.region === r).length,
      kpis: kpiRes
        .filter((k: any) => k.direction === r || !k.direction)
        .slice(0, 4)
        .map((row: any) => ({
          id: row.id,
          screen: row.screen as ScreenId,
          category: row.category,
          kpiCode: row.kpi_code,
          kpiLabel: row.kpi_label,
          valueNum: row.value_num,
          valueText: row.value_text,
          unit: row.unit,
          targetNum: row.target_num,
          targetText: row.target_text,
          periodYear: row.period_year,
          periodQuarter: row.period_quarter,
          periodMonth: row.period_month,
          direction: row.direction,
          status: computeKpiStatus({ valueNum: row.value_num, targetNum: row.target_num, kpiCode: row.kpi_code }),
          source: row.source,
          updatedAt: row.updated_at,
          updatedBy: row.updated_by,
          notes: row.notes,
        })),
    }));

    setRegions(summaries);
    setLoading(false);
  }

  const allKpis = regions.flatMap((r) => r.kpis);

  return (
    <div className="space-y-6">
      <ModuleCockpitHeader
        moduleId="analyse_regionale"
        moduleLabel="Analyse Régionale"
        moduleIcon={<MapPin className="h-5 w-5 text-primary" />}
        moduleSummary={`${regions.length} régions · Sites & couverture réseau`}
      />

      

      {selectedKpiCode && (
        <KpiDetailPanel
          kpiCode={selectedKpiCode}
          screen="operationnel"
          onClose={() => setSelectedKpiCode(null)}
        />
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="animate-pulse h-48" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {regions.map((r) => (
            <Card key={r.region} className="overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    {r.region}
                  </span>
                  <div className="flex gap-1.5">
                    <Badge variant="secondary" className="text-xs gap-1">
                      <Wifi className="h-3 w-3" />
                      {r.siteCount} sites
                    </Badge>
                    <Badge variant="outline" className="text-xs gap-1">
                      {r.coverageCount} zones
                    </Badge>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {r.kpis.length > 0 ? (
                  r.kpis.slice(0, 3).map((kpi) => (
                    <KPICard
                      key={kpi.id}
                      label={kpi.kpiLabel}
                      value={kpi.valueNum}
                      unit={kpi.unit}
                      target={kpi.targetNum ?? undefined}
                      status={kpi.status}
                      onClick={() => setSelectedKpiCode(kpi.kpiCode)}
                    />
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-4">Aucun KPI pour cette région</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
