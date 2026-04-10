import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CountKPICard, DonutChart, BarChartKpi, LineChartKpi, SkeletonKpi, DataTable } from '@/components/kpi';

export function RhEffectifsTab() {
  const { data: employees, isLoading } = useQuery({
    queryKey: ['employees-rh'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employees')
        .select('id, full_name, gender, direction, department, service, position, status, program_mtnd');
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: monthlyStats } = useQuery({
    queryKey: ['employee-stats-monthly'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employee_stats')
        .select('*')
        .order('year')
        .order('month');
      if (error) throw error;
      return data ?? [];
    },
  });

  if (isLoading || !employees) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SkeletonKpi variant="card" />
        <SkeletonKpi variant="chart" />
        <SkeletonKpi variant="chart" />
      </div>
    );
  }

  const actifs = employees.filter(e => e.status === 'actif');
  const total = actifs.length;
  const femmes = actifs.filter(e => e.gender === 'F').length;
  const hommes = total - femmes;
  const pctFemmes = total > 0 ? (femmes / total) * 100 : 0;

  // By direction
  const dirMap = new Map<string, number>();
  actifs.forEach(e => {
    const dir = e.direction || 'Non renseigné';
    dirMap.set(dir, (dirMap.get(dir) || 0) + 1);
  });
  const dirData = Array.from(dirMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }));

  // By service
  const svcMap = new Map<string, number>();
  actifs.forEach(e => {
    const svc = e.service || e.department || 'Non renseigné';
    svcMap.set(svc, (svcMap.get(svc) || 0) + 1);
  });
  const svcData = Array.from(svcMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([name, value]) => ({ name: name.length > 25 ? name.slice(0, 22) + '…' : name, value }));

  // Gender by direction for table
  const dirGenderRows = Array.from(dirMap.keys()).sort().map(dir => {
    const dirEmployees = actifs.filter(e => (e.direction || 'Non renseigné') === dir);
    const f = dirEmployees.filter(e => e.gender === 'F').length;
    const m = dirEmployees.length - f;
    return { direction: dir, hommes: m, femmes: f, total: dirEmployees.length, pctF: dirEmployees.length > 0 ? ((f / dirEmployees.length) * 100).toFixed(1) + '%' : '0%' };
  });

  // By programme MTND
  const pgmMap = new Map<string, number>();
  actifs.forEach(e => {
    const pgm = e.program_mtnd || 'Non rattaché';
    pgmMap.set(pgm, (pgmMap.get(pgm) || 0) + 1);
  });
  const pgmData = Array.from(pgmMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }));

  // Monthly trend data from employee_stats
  const monthNames = ['', 'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  const trendData = (monthlyStats ?? []).reduce((acc, s) => {
    const key = `${monthNames[s.month]} ${s.year}`;
    const existing = acc.find(a => a.period === key);
    if (existing) {
      existing.value += s.total_count ?? 0;
    } else {
      acc.push({ period: key, value: s.total_count ?? 0 });
    }
    return acc;
  }, [] as { period: string; value: number }[]);

  // Presence rate trend
  const presenceTrend = (monthlyStats ?? []).reduce((acc, s) => {
    const key = `${monthNames[s.month]} ${s.year}`;
    if (!acc.find(a => a.period === key) && s.presence_rate != null) {
      const monthEntries = (monthlyStats ?? []).filter(ms => ms.month === s.month && ms.year === s.year && ms.presence_rate != null);
      const avg = monthEntries.reduce((sum, e) => sum + Number(e.presence_rate ?? 0), 0) / monthEntries.length;
      acc.push({ period: key, value: Math.round(avg * 10) / 10 });
    }
    return acc;
  }, [] as { period: string; value: number }[]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <CountKPICard label="Effectif total actif" value={total} unit="agents" status="green" />
        <CountKPICard label="Hommes" value={hommes} unit="agents" status="neutral" />
        <CountKPICard label="Femmes" value={femmes} unit="agents" status="neutral" />
        <DonutChart
          label="Ratio H/F"
          data={[
            { name: 'Femmes', value: pctFemmes, color: 'hsl(330, 65%, 50%)' },
            { name: 'Hommes', value: 100 - pctFemmes, color: 'hsl(212, 66%, 39%)' },
          ]}
          centerValue={`${pctFemmes.toFixed(0)}%`}
          centerLabel="Femmes"
        />
      </div>

      {/* Trend charts */}
      {trendData.length > 1 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <LineChartKpi label="Évolution des effectifs (par mois)" data={trendData} unit="agents" />
          {presenceTrend.length > 1 && (
            <LineChartKpi label="Taux de présence moyen (%)" data={presenceTrend} unit="%" />
          )}
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BarChartKpi label="Effectifs par direction" data={dirData} unit="agents" orientation="horizontal" />
        <BarChartKpi label="Effectifs par service (top 12)" data={svcData} unit="agents" orientation="horizontal" />
      </div>

      {/* Programme MTND */}
      {pgmData.length > 1 && (
        <DonutChart
          label="Répartition par programme MTND"
          data={pgmData.map((d) => ({
            name: d.name,
            value: total > 0 ? (d.value / total) * 100 : 0,
          }))}
          centerValue={`${pgmData.length}`}
          centerLabel="programmes"
        />
      )}

      {/* Table détaillée */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-muted-foreground">Répartition H/F par direction</h3>
        <DataTable
          columns={[
            { key: 'direction', header: 'Direction' },
            { key: 'hommes', header: 'Hommes' },
            { key: 'femmes', header: 'Femmes' },
            { key: 'total', header: 'Total' },
            { key: 'pctF', header: '% Femmes' },
          ]}
          data={dirGenderRows}
        />
      </div>
    </div>
  );
}
