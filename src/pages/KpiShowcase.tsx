import {
  KPICard,
  CountKPICard,
  DateKPICard,
  GaugeChart,
  DonutChart,
  BarChartKpi,
  LineChartKpi,
  TrafficLight,
  HeatmapChart,
  SkeletonKpi,
  DataTable,
} from '@/components/kpi';

const KpiShowcase = () => {
  return (
    <div className="min-h-screen bg-background p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Bibliothèque KPI — Phase 2</h1>
        <p className="text-sm text-muted-foreground">Aperçu de tous les composants avec données de démonstration</p>
      </div>

      {/* KPICards */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">KPICard</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <KPICard label="Taux exécution budgétaire" value={98.5} unit="%" target={100} status="green" trend="up" />
          <KPICard label="Taux conformité CMP" value={72.3} unit="%" target={100} status="orange" trend="down" />
          <KPICard label="Part honoraires / CA" value={5.8} unit="%" target={4} status="red" />
          <KPICard label="Indicateur non renseigné" value={null} unit="%" status="neutral" />
        </div>
      </section>

      {/* CountKPICard */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">CountKPICard</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <CountKPICard label="Localités couvertes" value={127} unit="localités" target={140} status="orange" previous={115} />
          <CountKPICard label="Linéaires backbone" value={62} unit="km" target={60} status="green" previous={58} />
          <CountKPICard label="E-services déployés" value={null} unit="" status="neutral" />
        </div>
      </section>

      {/* DateKPICard */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">DateKPICard</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <DateKPICard label="Tenue AG" actualDate="2026-06-15" targetDate="2026-06-30" status="green" />
          <DateKPICard label="Transmission états financiers" actualDate={null} targetDate="2026-05-15" status="orange" />
          <DateKPICard label="Transmission budget CA" actualDate="2025-10-02" targetDate="2025-09-15" status="red" />
        </div>
      </section>

      {/* TrafficLight */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">TrafficLight</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <TrafficLight label="Projets interrompus" value={0} status="green" displayValue="0 projet" />
          <TrafficLight label="Dépassement budgétaire" value={1.5} status="orange" displayValue="1,5 %" />
          <TrafficLight label="Incidents sécurité" value={3} status="red" displayValue="3 incidents" />
        </div>
      </section>

      {/* GaugeChart */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">GaugeChart</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <GaugeChart label="Exécution marchés publics" value={95} max={100} target={100} unit="%" status="green" />
          <GaugeChart label="Sensibilisation anticorruption" value={68} max={100} target={100} unit="%" status="orange" />
          <GaugeChart label="Exécution budgétaire charges" value={112} max={150} target={100} unit="%" status="red" />
        </div>
      </section>

      {/* DonutChart */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">DonutChart</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <DonutChart
            label="Répartition budget par direction"
            data={[
              { name: 'DDIR', value: 35 },
              { name: 'DFC', value: 25 },
              { name: 'DTDI', value: 20 },
              { name: 'DRH', value: 12 },
              { name: 'DJMG', value: 8 },
            ]}
            centerValue="100%"
            centerLabel="Budget"
          />
          <DonutChart
            label="Part dons & honoraires"
            data={[
              { name: 'Dons', value: 0.8 },
              { name: 'Honoraires', value: 3.5 },
              { name: 'Relations publiques', value: 0.5 },
              { name: 'Autres', value: 95.2 },
            ]}
          />
        </div>
      </section>

      {/* BarChartKpi */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">BarChartKpi</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <BarChartKpi
            label="Réunions CA par trimestre"
            data={[
              { name: 'T1', value: 2, target: 1 },
              { name: 'T2', value: 1, target: 1 },
              { name: 'T3', value: 0, target: 1 },
              { name: 'T4', value: 1, target: 1 },
            ]}
            unit=""
            showTarget
          />
          <BarChartKpi
            label="Exécution par programme"
            data={[
              { name: 'Prog A', value: 85 },
              { name: 'Prog B', value: 92 },
              { name: 'Prog C', value: 67 },
              { name: 'Prog D', value: 100 },
            ]}
            unit="%"
            orientation="horizontal"
          />
        </div>
      </section>

      {/* LineChartKpi */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">LineChartKpi</h2>
        <LineChartKpi
          label="Évolution taux exécution budgétaire"
          data={[
            { period: 'Jan', value: 15, target: 8 },
            { period: 'Fév', value: 22, target: 17 },
            { period: 'Mar', value: 35, target: 25 },
            { period: 'Avr', value: 42, target: 33 },
            { period: 'Mai', value: 55, target: 42 },
            { period: 'Jun', value: 63, target: 50 },
          ]}
          unit="%"
          showTarget
        />
      </section>

      {/* HeatmapChart */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">HeatmapChart</h2>
        <HeatmapChart
          label="Matrice des risques"
          rows={['Stratégique', 'Financier', 'Opérationnel', 'Technologique']}
          cols={['Impact faible', 'Impact moyen', 'Impact fort']}
          values={[
            [1, 3, 2],
            [2, 4, 1],
            [0, 2, 5],
            [1, 1, 3],
          ]}
        />
      </section>

      {/* SkeletonKpi */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">SkeletonKpi</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SkeletonKpi variant="card" />
          <SkeletonKpi variant="gauge" />
          <SkeletonKpi variant="chart" />
        </div>
      </section>

      {/* DataTable */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">DataTable</h2>
        <DataTable
          columns={[
            { key: 'code' as const, header: 'Code' },
            { key: 'label' as const, header: 'Indicateur' },
            { key: 'value' as const, header: 'Valeur' },
            { key: 'status' as const, header: 'Statut', render: (val) => (
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                val === 'green' ? 'bg-ansut-success/10 text-ansut-success' :
                val === 'orange' ? 'bg-ansut-warning/10 text-ansut-warning' :
                val === 'red' ? 'bg-ansut-danger-light text-ansut-danger' :
                'bg-muted text-muted-foreground'
              }`}>{String(val)}</span>
            )},
          ]}
          data={[
            { code: 'GOV_01', label: 'Délai transmission états fin.', value: '12 mai', status: 'green' },
            { code: 'GOV_03', label: 'Délai transmission budget CA', value: '2 oct.', status: 'red' },
            { code: 'FIN_01', label: 'Taux exécution budgétaire CA', value: '98.5%', status: 'green' },
            { code: 'OPE_01', label: 'Nb localités couvertes', value: '127', status: 'orange' },
            { code: 'RH_06', label: 'Taux objectifs stratégiques', value: '85%', status: 'orange' },
          ]}
        />
      </section>
    </div>
  );
};

export default KpiShowcase;
