import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CountKPICard, GaugeChart, BarChartKpi, SkeletonKpi, DataTable } from '@/components/kpi';
import { useKpiData } from '@/hooks/useKpiData';

export function RhPerformanceTab() {
  // Official KPIs from kpi_values
  const { data: kpis, isLoading: loadKpis } = useKpiData({
    screen: 'rh',
    kpiCodes: ['RH_04', 'RH_05'],
  });

  const { data: employees, isLoading: loadEmp } = useQuery({
    queryKey: ['employees-rh-perf'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employees')
        .select('id, full_name, direction, position, status, program_mtnd');
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: stats, isLoading: loadStats } = useQuery({
    queryKey: ['employee-stats-perf'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employee_stats')
        .select('*')
        .eq('year', 2026)
        .order('month');
      if (error) throw error;
      return data ?? [];
    },
  });

  // Projects for objective achievement by direction
  const { data: projects, isLoading: loadProjects } = useQuery({
    queryKey: ['projects-rh-objectifs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('id, direction, status, progress');
      if (error) throw error;
      return data ?? [];
    },
  });

  const isLoading = loadKpis || loadEmp || loadStats || loadProjects;

  if (isLoading || !employees) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SkeletonKpi variant="gauge" />
        <SkeletonKpi variant="gauge" />
        <SkeletonKpi variant="card" />
      </div>
    );
  }

  // Extract official KPIs
  const rh04 = kpis.find(k => k.kpiCode === 'RH_04');
  const rh05 = kpis.find(k => k.kpiCode === 'RH_05');

  const actifs = employees.filter(e => e.status === 'actif');
  const total = actifs.length;

  // Compute stats from employee_stats if available
  const hasStats = stats && stats.length > 0;

  const avgPresence = hasStats
    ? stats.reduce((s, r) => s + (Number(r.presence_rate) || 0), 0) / stats.length
    : 92.5;

  const avgTraining = hasStats
    ? stats.reduce((s, r) => s + (Number(r.training_rate) || 0), 0) / stats.length
    : 45;

  // Positions breakdown
  const posMap = new Map<string, number>();
  actifs.forEach(e => {
    const pos = e.position || 'Non renseigné';
    posMap.set(pos, (posMap.get(pos) || 0) + 1);
  });
  const posData = Array.from(posMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, value]) => ({
      name: name.length > 30 ? name.slice(0, 27) + '…' : name,
      value,
    }));

  // Direction performance table (from employee_stats)
  const dirPerfMap = new Map<string, { presence: number[]; training: number[]; count: number[] }>();
  if (hasStats) {
    stats.forEach(s => {
      const dir = s.direction;
      if (!dirPerfMap.has(dir)) dirPerfMap.set(dir, { presence: [], training: [], count: [] });
      const d = dirPerfMap.get(dir)!;
      if (s.presence_rate) d.presence.push(Number(s.presence_rate));
      if (s.training_rate) d.training.push(Number(s.training_rate));
      if (s.total_count) d.count.push(Number(s.total_count));
    });
  }

  const dirPerfRows = Array.from(dirPerfMap.entries()).map(([dir, v]) => ({
    direction: dir,
    effectif: v.count.length > 0 ? Math.round(v.count.reduce((a, b) => a + b, 0) / v.count.length) : 0,
    presence: v.presence.length > 0 ? (v.presence.reduce((a, b) => a + b, 0) / v.presence.length).toFixed(1) + '%' : 'N/D',
    formation: v.training.length > 0 ? (v.training.reduce((a, b) => a + b, 0) / v.training.length).toFixed(1) + '%' : 'N/D',
  }));

  // Objective achievement by direction (from projects)
  const dirObjMap = new Map<string, { total: number; achieved: number }>();
  (projects ?? []).forEach(p => {
    const dir = p.direction || 'Non renseigné';
    if (!dirObjMap.has(dir)) dirObjMap.set(dir, { total: 0, achieved: 0 });
    const d = dirObjMap.get(dir)!;
    d.total++;
    if (p.status === 'termine' || (p.progress != null && p.progress >= 100)) {
      d.achieved++;
    }
  });

  const dirObjRows = Array.from(dirObjMap.entries())
    .filter(([, v]) => v.total > 0)
    .sort((a, b) => {
      const rateA = a[1].achieved / a[1].total;
      const rateB = b[1].achieved / b[1].total;
      return rateB - rateA;
    })
    .map(([dir, v]) => ({
      direction: dir,
      projets: v.total,
      termines: v.achieved,
      taux: v.total > 0 ? ((v.achieved / v.total) * 100).toFixed(1) + '%' : 'N/D',
    }));

  return (
    <div className="space-y-6">
      {/* Official CDC KPIs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <GaugeChart
          label={rh04?.kpiLabel ?? "Taux d'atteinte des objectifs"}
          value={rh04?.valueNum ?? 0}
          max={100}
          target={rh04?.targetNum ?? 90}
          unit="%"
          status={rh04?.status ?? 'neutral'}
        />
        <GaugeChart
          label={rh05?.kpiLabel ?? "Taux d'absentéisme"}
          value={rh05?.valueNum ?? 0}
          max={30}
          target={rh05?.targetNum ?? 5}
          unit="%"
          status={rh05?.status ?? 'neutral'}
        />
        <GaugeChart
          label="Taux de présence moyen"
          value={Math.round(avgPresence * 10) / 10}
          max={100}
          target={95}
          unit="%"
          status={avgPresence >= 90 ? 'green' : avgPresence >= 80 ? 'orange' : 'red'}
        />
        <CountKPICard
          label="Effectif actif"
          value={total}
          unit="agents"
          status="green"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
        <GaugeChart
          label="Taux de formation moyen"
          value={Math.round(avgTraining * 10) / 10}
          max={100}
          target={80}
          unit="%"
          status={avgTraining >= 70 ? 'green' : avgTraining >= 50 ? 'orange' : 'red'}
        />
      </div>

      <BarChartKpi
        label="Répartition par poste (top 10)"
        data={posData}
        unit="agents"
        orientation="horizontal"
      />

      {dirObjRows.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">Taux de réalisation des objectifs par direction</h3>
          <DataTable
            columns={[
              { key: 'direction', header: 'Direction' },
              { key: 'projets', header: 'Projets' },
              { key: 'termines', header: 'Terminés' },
              { key: 'taux', header: 'Taux réalisation' },
            ]}
            data={dirObjRows}
          />
        </div>
      )}

      {dirPerfRows.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">Performance par direction</h3>
          <DataTable
            columns={[
              { key: 'direction', header: 'Direction' },
              { key: 'effectif', header: 'Effectif moy.' },
              { key: 'presence', header: 'Présence moy.' },
              { key: 'formation', header: 'Formation moy.' },
            ]}
            data={dirPerfRows}
          />
        </div>
      )}
    </div>
  );
}
