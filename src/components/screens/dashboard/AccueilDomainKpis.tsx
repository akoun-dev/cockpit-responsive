import { useQueries } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { GaugeChart } from '@/components/kpi/GaugeChart';
import { CountKPICard } from '@/components/kpi/CountKPICard';
import { DateKPICard } from '@/components/kpi/DateKPICard';
import { TrafficLight } from '@/components/kpi/TrafficLight';
import { QueryWrapper } from '@/components/shared/QueryWrapper';
import { SkeletonKpi } from '@/components/kpi/SkeletonKpi';
import { computeKpiStatus } from '@/lib/kpi-utils';
import type { KpiStatus } from '@/types';
import {
  Scale, Landmark, Radio, Users, ShieldAlert, Target, Clock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

/* ── Types ─────────────────────────────────────────────── */

interface KpiRow {
  kpi_code: string;
  value_num: number | null;
  target_num: number | null;
  unit: string;
  status: string;
}

/* ── Data hook ─────────────────────────────────────────── */

const STALE = 5 * 60_000;
const REFETCH = 60_000;
const KPI_CODES = ['GOV_04', 'RH_06', 'RH_OBJ_DIR', 'RIS_FIN_01', 'RIS_FIN_02', 'PTA_FO', 'PTA_ESERV'];

function useAccueilDomainKpis() {
  const results = useQueries({
    queries: [
      // 0 — KPI values
      {
        queryKey: ['accueil-domain-kpis'],
        queryFn: async () => {
          const { data } = await supabase
            .from('kpi_values')
            .select('kpi_code, value_num, target_num, unit, status, updated_at')
            .in('kpi_code', KPI_CODES)
            .order('period_year', { ascending: false })
            .limit(20);
          // dedupe: keep latest per code
          const map = new Map<string, KpiRow & { updated_at?: string }>();
          (data ?? []).forEach((r) => {
            if (!map.has(r.kpi_code)) map.set(r.kpi_code, r as KpiRow & { updated_at?: string });
          });
          return map;
        },
        staleTime: STALE,
        refetchInterval: REFETCH,
      },
      // 1 — AG date from governance_calendar
      {
        queryKey: ['accueil-ag-date'],
        queryFn: async () => {
          const { data } = await supabase
            .from('governance_calendar')
            .select('due_date, completed_date, status')
            .ilike('event_type', '%AG%')
            .order('due_date', { ascending: false })
            .limit(1)
            .maybeSingle();
          return data;
        },
        staleTime: STALE,
        refetchInterval: REFETCH,
      },
      // 2 — Budget execution from direction_budgets
      {
        queryKey: ['accueil-budget-exec'],
        queryFn: async () => {
          const { data } = await supabase
            .from('direction_budgets')
            .select('total_budget, actual_amount')
            .eq('year', 2026);
          const totalBudget = (data ?? []).reduce((s, r) => s + Number(r.total_budget ?? 0), 0);
          const totalActual = (data ?? []).reduce((s, r) => s + Number(r.actual_amount ?? 0), 0);
          const rate = totalBudget > 0 ? (totalActual / totalBudget) * 100 : null;
          return { rate, totalBudget, totalActual };
        },
        staleTime: STALE,
        refetchInterval: REFETCH,
      },
      // 3 — Localités couvertes + backbone km
      {
        queryKey: ['accueil-geo-stats'],
        queryFn: async () => {
          const [zones, segments] = await Promise.all([
            supabase.from('geo_coverage_zones').select('id', { count: 'exact', head: true }),
            supabase.from('geo_backbone_segments').select('distance_km'),
          ]);
          const localites = zones.count ?? 0;
          const backboneKm = (segments.data ?? []).reduce(
            (s, r) => s + Number(r.distance_km ?? 0), 0,
          );
          return { localites, backboneKm };
        },
        staleTime: STALE,
        refetchInterval: REFETCH,
      },
      // 4 — Projets interrompus
      {
        queryKey: ['accueil-projets-interrompus'],
        queryFn: async () => {
          const { count } = await supabase
            .from('projects')
            .select('id', { count: 'exact', head: true })
            .in('status', ['interrompu', 'suspendu']);
          return count ?? 0;
        },
        staleTime: STALE,
        refetchInterval: REFETCH,
      },
    ],
  });

  const isLoading = results.some((r) => r.isLoading);
  const error = results.find((r) => r.error)?.error?.message ?? null;

  const kpiMap = (results[0].data ?? new Map()) as Map<string, KpiRow>;
  const agData = results[1].data as { due_date: string; completed_date: string | null; status: string } | null;
  const budgetData = results[2].data as { rate: number | null } | null;
  const geoData = results[3].data as { localites: number; backboneKm: number } | null;
  const projetsInterrompus = (results[4].data ?? 0) as number;

  // Compute last updated across all KPIs
  const kpiEntries = Array.from(kpiMap.values()) as (KpiRow & { updated_at?: string })[];
  const lastUpdated = kpiEntries.reduce((max, r) => {
    const u = r.updated_at;
    return u && u > max ? u : max;
  }, '');

  return { isLoading, error, kpiMap, agData, budgetData, geoData, projetsInterrompus, lastUpdated };
}

/* ── Helpers ───────────────────────────────────────────── */

function getKpi(map: Map<string, KpiRow>, code: string) {
  return map.get(code) ?? { kpi_code: code, value_num: null, target_num: null, unit: '%', status: 'neutral' };
}

function kpiStatus(kpi: KpiRow): KpiStatus {
  return computeKpiStatus({ valueNum: kpi.value_num, targetNum: kpi.target_num, kpiCode: kpi.kpi_code });
}

function agStatus(ag: { completed_date: string | null; due_date: string } | null): KpiStatus {
  if (!ag) return 'neutral';
  if (ag.completed_date) {
    return new Date(ag.completed_date) <= new Date(ag.due_date) ? 'green' : 'red';
  }
  return new Date() > new Date(ag.due_date) ? 'red' : 'orange';
}

function budgetStatus(rate: number | null): KpiStatus {
  if (rate === null) return 'neutral';
  if (rate >= 90) return 'green';
  if (rate >= 70) return 'orange';
  return 'red';
}

/* ── Section header ────────────────────────────────────── */

function DomainHeader({ icon: Icon, label, color, lastUpdated }: { icon: typeof Scale; label: string; color: string; lastUpdated?: string }) {
  return (
    <div className="mb-2">
      <h3 className="flex items-center gap-2 text-xs font-bold text-foreground uppercase tracking-wide">
        <Icon className={cn('h-4 w-4', color)} />
        {label}
      </h3>
      {lastUpdated && (
        <p className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5 ml-6">
          <Clock className="h-2.5 w-2.5" />
          MAJ : {format(parseISO(lastUpdated), 'dd MMM yyyy HH:mm', { locale: fr })}
        </p>
      )}
    </div>
  );
}

/* ── Main component ────────────────────────────────────── */

export function AccueilDomainKpis() {
  const { isLoading, error, kpiMap, agData, budgetData, geoData, projetsInterrompus, lastUpdated } = useAccueilDomainKpis();

  return (
    <QueryWrapper
      isLoading={isLoading}
      error={error}
      skeleton={
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonKpi key={i} variant="card" />)}
        </div>
      }
    >
      <div className="space-y-5">
        <h2 className="text-sm font-bold text-foreground">
          Indicateurs Critiques par Domaine
        </h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {/* ── Gouvernance ──────────────────── */}
          <div>
            <DomainHeader icon={Scale} label="Gouvernance" color="text-primary" lastUpdated={lastUpdated || undefined} />
            <div className="space-y-3">
              <DateKPICard
                label="Tenue AG avant le 30 juin"
                actualDate={agData?.completed_date ?? null}
                targetDate={agData?.due_date ?? '2025-06-30'}
                status={agStatus(agData)}
              />
              {(() => {
                const kpi = getKpi(kpiMap, 'GOV_04');
                return (
                  <GaugeChart
                    label="Taux exécution marchés publics"
                    value={kpi.value_num ?? 0}
                    max={100}
                    target={kpi.target_num ?? 100}
                    unit="%"
                    status={kpiStatus(kpi)}
                  />
                );
              })()}
            </div>
          </div>

          {/* ── Finance ──────────────────────── */}
          <div>
            <DomainHeader icon={Landmark} label="Finance" color="text-[hsl(var(--ansut-warning))]" />
            <GaugeChart
              label="Taux d'exécution budgétaire CA"
              value={budgetData?.rate ?? 0}
              max={100}
              target={100}
              unit="%"
              status={budgetStatus(budgetData?.rate ?? null)}
            />
          </div>

          {/* ── Opérationnel ─────────────────── */}
          <div>
            <DomainHeader icon={Radio} label="Opérationnel" color="text-[hsl(var(--ansut-success))]" />
            <div className="space-y-3">
              <CountKPICard
                label="Localités couvertes"
                value={geoData?.localites ?? null}
                unit="localités"
                target={140}
                status={
                  geoData ? (geoData.localites >= 140 ? 'green' : geoData.localites >= 100 ? 'orange' : 'red') : 'neutral'
                }
              />
              <CountKPICard
                label="Linéaires backbone construits"
                value={geoData ? Math.round(geoData.backboneKm) : null}
                unit="km"
                target={60}
                status={
                  geoData ? (geoData.backboneKm >= 60 ? 'green' : geoData.backboneKm >= 40 ? 'orange' : 'red') : 'neutral'
                }
              />
            </div>
          </div>

          {/* ── RH ───────────────────────────── */}
          <div>
            <DomainHeader icon={Users} label="Ressources Humaines" color="text-[hsl(var(--suta-purple))]" />
            <div className="space-y-3">
              {(() => {
                const kpi = getKpi(kpiMap, 'RH_06');
                return (
                  <GaugeChart
                    label="Taux réalisation objectifs stratégiques"
                    value={kpi.value_num ?? 0}
                    max={100}
                    target={kpi.target_num ?? 100}
                    unit="%"
                    status={kpiStatus(kpi)}
                  />
                );
              })()}
              {(() => {
                const kpi = getKpi(kpiMap, 'RH_OBJ_DIR');
                return (
                  <GaugeChart
                    label="Taux réalisation objectifs par direction"
                    value={kpi.value_num ?? 0}
                    max={100}
                    target={kpi.target_num ?? 100}
                    unit="%"
                    status={kpiStatus(kpi)}
                  />
                );
              })()}
            </div>
          </div>

          {/* ── Risque ───────────────────────── */}
          <div>
            <DomainHeader icon={ShieldAlert} label="Risque" color="text-destructive" />
            <div className="space-y-3">
              <TrafficLight
                label="Projets interrompus"
                value={projetsInterrompus}
                status={projetsInterrompus === 0 ? 'green' : projetsInterrompus <= 2 ? 'orange' : 'red'}
                displayValue={`${projetsInterrompus} projet${projetsInterrompus > 1 ? 's' : ''}`}
              />
              {(() => {
                const kpi = getKpi(kpiMap, 'RIS_FIN_01');
                return (
                  <GaugeChart
                    label="Taux remboursement dettes fiscales"
                    value={kpi.value_num ?? 0}
                    max={100}
                    target={kpi.target_num ?? 99}
                    unit="%"
                    status={kpiStatus(kpi)}
                  />
                );
              })()}
              {(() => {
                const kpi = getKpi(kpiMap, 'RIS_FIN_02');
                return (
                  <GaugeChart
                    label="Taux dépassement budgétaire"
                    value={kpi.value_num ?? 0}
                    max={20}
                    target={kpi.target_num ?? 1}
                    unit="%"
                    status={kpiStatus(kpi)}
                  />
                );
              })()}
            </div>
          </div>

          {/* ── PTA ──────────────────────────── */}
          <div>
            <DomainHeader icon={Target} label="PTA" color="text-accent-foreground" />
            <div className="space-y-3">
              {(() => {
                const kpi = getKpi(kpiMap, 'PTA_FO');
                return (
                  <CountKPICard
                    label="Linéaires FO déployés"
                    value={kpi.value_num}
                    unit="km"
                    target={kpi.target_num ?? undefined}
                    status={kpiStatus(kpi)}
                  />
                );
              })()}
              {(() => {
                const kpi = getKpi(kpiMap, 'PTA_ESERV');
                return (
                  <CountKPICard
                    label="Nouveaux e-Services déployés"
                    value={kpi.value_num}
                    unit="services"
                    target={kpi.target_num ?? undefined}
                    status={kpiStatus(kpi)}
                  />
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </QueryWrapper>
  );
}
