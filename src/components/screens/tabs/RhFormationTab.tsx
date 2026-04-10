import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CountKPICard, GaugeChart, DonutChart, BarChartKpi, SkeletonKpi, DataTable } from '@/components/kpi';

export function RhFormationTab() {
  const { data: employees, isLoading: loadEmp } = useQuery({
    queryKey: ['employees-rh-formation'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employees')
        .select('id, full_name, direction, department, position, status, program_mtnd');
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: stats, isLoading: loadStats } = useQuery({
    queryKey: ['employee-stats-formation'],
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

  const isLoading = loadEmp || loadStats;

  if (isLoading || !employees) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SkeletonKpi variant="gauge" />
        <SkeletonKpi variant="card" />
      </div>
    );
  }

  const actifs = employees.filter(e => e.status === 'actif');
  const total = actifs.length;
  const hasStats = stats && stats.length > 0;

  // Training rate by direction
  const dirTrainMap = new Map<string, number[]>();
  if (hasStats) {
    stats.forEach(s => {
      if (s.training_rate != null) {
        const dir = s.direction;
        if (!dirTrainMap.has(dir)) dirTrainMap.set(dir, []);
        dirTrainMap.get(dir)!.push(Number(s.training_rate));
      }
    });
  }

  const dirTrainData = Array.from(dirTrainMap.entries())
    .map(([name, vals]) => ({
      name: name.length > 20 ? name.slice(0, 18) + '…' : name,
      value: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
    }))
    .sort((a, b) => b.value - a.value);

  const globalTrainRate = hasStats
    ? stats.filter(s => s.training_rate != null).reduce((s, r) => s + Number(r.training_rate), 0) / stats.filter(s => s.training_rate != null).length
    : 0;

  // Programme MTND breakdown
  const pgmMap = new Map<string, number>();
  actifs.forEach(e => {
    const pgm = e.program_mtnd || 'Non rattaché';
    pgmMap.set(pgm, (pgmMap.get(pgm) || 0) + 1);
  });
  const pgmData = Array.from(pgmMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({
      name,
      value: total > 0 ? Math.round((value / total) * 100) : 0,
    }));

  // Estimated trained count
  const estimatedTrained = Math.round(total * (globalTrainRate / 100));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <GaugeChart
          label="Taux de formation global"
          value={Math.round(globalTrainRate * 10) / 10}
          max={100}
          target={80}
          unit="%"
          status={globalTrainRate >= 70 ? 'green' : globalTrainRate >= 50 ? 'orange' : 'red'}
        />
        <CountKPICard
          label="Agents formés (estimation)"
          value={estimatedTrained}
          unit={`/ ${total} agents`}
          status={globalTrainRate >= 70 ? 'green' : 'orange'}
        />
        <DonutChart
          label="Rattachement programme MTND"
          data={pgmData}
          centerValue={`${pgmData.length}`}
          centerLabel="programmes"
        />
      </div>

      {dirTrainData.length > 0 && (
        <BarChartKpi
          label="Taux de formation moyen par direction (%)"
          data={dirTrainData}
          unit="%"
          orientation="horizontal"
        />
      )}
    </div>
  );
}
