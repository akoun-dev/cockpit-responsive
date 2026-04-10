import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DataTable, SkeletonKpi, DonutChart, HeatmapChart } from '@/components/kpi';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { ShieldAlert, X, Plus, Filter, Building2, Gauge } from 'lucide-react';
import { RiskActionFormDialog } from '@/components/screens/risque/RiskActionFormDialog';
import { cn } from '@/lib/utils';
import type { Database } from '@/integrations/supabase/types';

const CATEGORY_LABELS: Record<string, string> = {
  technologique: 'Technologique', operationnel: 'Opérationnel', financier: 'Financier',
  conformite: 'Conformité', strategique: 'Stratégique',
};

const MACRO_LABELS: Record<string, string> = {
  Management: 'Management', Support: 'Support', 'Métier': 'Métier',
};

const DMR_COLORS: Record<string, string> = {
  'Insatisfaisant': 'text-red-700 bg-red-500/10 border-red-500/20',
  'Peu satisfaisant': 'text-orange-700 bg-orange-500/10 border-orange-500/20',
  'Globalement satisfaisant': 'text-blue-700 bg-blue-500/10 border-blue-500/20',
  'Satisfaisant': 'text-emerald-700 bg-emerald-500/10 border-emerald-500/20',
};

const CRITICALITY_CONFIG = [
  { key: 'critique', label: 'Critiques', match: 'Critique', cls: 'text-red-700 bg-red-500/10 border-red-500/20' },
  { key: 'majeur', label: 'Majeurs', match: 'Majeur', cls: 'text-red-600 bg-red-400/10 border-red-400/20' },
  { key: 'modere', label: 'Modérés', match: 'Modéré', cls: 'text-slate-700 bg-slate-500/10 border-slate-500/20' },
  { key: 'mineur', label: 'Mineurs', match: 'Mineur', cls: 'text-emerald-700 bg-emerald-500/10 border-emerald-500/20' },
];

export function RisRegistreTab() {
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [selectedRisk, setSelectedRisk] = useState<Database['public']['Tables']['risks']['Row'] | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [actionFormOpen, setActionFormOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [macroFilter, setMacroFilter] = useState<string>('all');
  const [criticalityFilter, setCriticalityFilter] = useState<string>('all');

  const { data: risks, isLoading } = useQuery({
    queryKey: ['risks'],
    queryFn: async () => {
      const { data, error } = await supabase.from('risks').select('*').order('reference');
      if (error) throw error;
      return data;
    },
  });

  const stats = useMemo(() => {
    if (!risks) return null;
    const total = risks.length;

    const levels = CRITICALITY_CONFIG.map(l => ({
      ...l,
      count: risks.filter(r => r.criticality_label === l.match || r.residual_criticality_label === l.match).length,
    }));

    const byCategory = risks.reduce((acc, r) => {
      const cat = CATEGORY_LABELS[r.category] || r.category;
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byMacro = risks.reduce((acc, r) => {
      const m = r.macro_processus || 'Non classé';
      acc[m] = (acc[m] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const dmrValues = risks.map(r => r.dmr_score).filter((v): v is number => v != null && v > 0);
    const avgDmr = dmrValues.length > 0 ? (dmrValues.reduce((s, v) => s + v, 0) / dmrValues.length) : 0;
    const avgDmrLabel = avgDmr >= 3 ? 'Satisfaisant' : avgDmr >= 2 ? 'Globalement satisfaisant' : avgDmr >= 1.5 ? 'Peu satisfaisant' : 'Insatisfaisant';

    return { total, levels, byCategory, byMacro, avgDmr: Math.round(avgDmr * 10) / 10, avgDmrLabel };
  }, [risks]);

  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <SkeletonKpi key={i} variant="chart" />)}
      </div>
    );
  }

  const categoryDonut = Object.entries(stats.byCategory).map(([name, value]) => ({ name, value }));
  const macroDonut = Object.entries(stats.byMacro).map(([name, value]) => ({ name, value }));

  // Heatmap
  const probLabels = ['P1 (Rare)', 'P2 (Peu probable)', 'P3 (Possible)', 'P4 (Probable)', 'P5 (Quasi certain)'];
  const impactLabels = ['I1 (Négligeable)', 'I2 (Mineur)', 'I3 (Modéré)', 'I4 (Majeur)', 'I5 (Critique)'];
  const heatValues: number[][] = Array.from({ length: 5 }, () => Array(5).fill(0));
  (risks ?? []).forEach((r) => {
    const p = Math.min(Math.max((r.probability_level ?? 1) - 1, 0), 4);
    const i = Math.min(Math.max((r.impact_level ?? 1) - 1, 0), 4);
    heatValues[p][i]++;
  });

  // Filtering
  let filteredRisks = risks ?? [];
  if (selectedCell) {
    filteredRisks = filteredRisks.filter((r) => {
      const p = Math.min(Math.max((r.probability_level ?? 1) - 1, 0), 4);
      const i = Math.min(Math.max((r.impact_level ?? 1) - 1, 0), 4);
      return p === selectedCell[0] && i === selectedCell[1];
    });
  }
  if (categoryFilter !== 'all') filteredRisks = filteredRisks.filter(r => r.category === categoryFilter);
  if (macroFilter !== 'all') filteredRisks = filteredRisks.filter(r => r.macro_processus === macroFilter);
  if (criticalityFilter !== 'all') {
    const crit = CRITICALITY_CONFIG.find(c => c.key === criticalityFilter);
    if (crit) filteredRisks = filteredRisks.filter(r => r.criticality_label === crit.match);
  }

  const handleCellClick = (rowIndex: number, colIndex: number) => {
    if (selectedCell?.[0] === rowIndex && selectedCell?.[1] === colIndex) setSelectedCell(null);
    else setSelectedCell([rowIndex, colIndex]);
  };

  const dmrBadge = (label: string | null) => {
    if (!label) return null;
    return <Badge variant="outline" className={cn('text-xs', DMR_COLORS[label] ?? '')}>{label}</Badge>;
  };

  const critBadge = (label: string | null) => {
    if (!label) return null;
    const c = CRITICALITY_CONFIG.find(x => x.match === label);
    return <Badge variant="outline" className={cn('text-xs', c?.cls ?? '')}>{label}</Badge>;
  };

  const clearFilters = () => { setSelectedCell(null); setCategoryFilter('all'); setMacroFilter('all'); setCriticalityFilter('all'); };
  const hasFilters = selectedCell || categoryFilter !== 'all' || macroFilter !== 'all' || criticalityFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-7">
        <Card>
          <CardHeader className="pb-1 pt-3 px-4"><CardTitle className="text-xs font-medium text-muted-foreground">Total risques</CardTitle></CardHeader>
          <CardContent className="px-4 pb-3 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-primary" />
            <span className="text-2xl font-bold">{stats.total}</span>
          </CardContent>
        </Card>
        {stats.levels.map(l => (
          <Card key={l.key} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setCriticalityFilter(criticalityFilter === l.key ? 'all' : l.key)}>
            <CardHeader className="pb-1 pt-3 px-4"><CardTitle className="text-xs font-medium text-muted-foreground">{l.label}</CardTitle></CardHeader>
            <CardContent className="px-4 pb-3">
              <span className={cn('text-2xl font-bold', l.cls.split(' ')[0])}>{l.count}</span>
            </CardContent>
          </Card>
        ))}
        <Card>
          <CardHeader className="pb-1 pt-3 px-4"><CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1"><Gauge className="h-3 w-3" />DMR moyen</CardTitle></CardHeader>
          <CardContent className="px-4 pb-3">
            <span className="text-2xl font-bold">{stats.avgDmr}<span className="text-sm text-muted-foreground">/4</span></span>
            <div className="mt-1">{dmrBadge(stats.avgDmrLabel)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <DonutChart label="Par catégorie" data={categoryDonut} centerValue={`${stats.total}`} centerLabel="risques" />
        <DonutChart label="Par macro-processus" data={macroDonut} centerValue={`${stats.total}`} centerLabel="risques" />
        <HeatmapChart
          label="Matrice Probabilité × Impact"
          rows={probLabels} cols={impactLabels} values={heatValues}
          colorMode="risk-matrix" onCellClick={handleCellClick} highlightCell={selectedCell}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder="Catégorie" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes catégories</SelectItem>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={macroFilter} onValueChange={setMacroFilter}>
          <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="Macro-processus" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous processus</SelectItem>
            {Object.entries(MACRO_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={criticalityFilter} onValueChange={setCriticalityFilter}>
          <SelectTrigger className="w-36 h-8 text-xs"><SelectValue placeholder="Criticité" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes criticités</SelectItem>
            {CRITICALITY_CONFIG.map(l => <SelectItem key={l.key} value={l.key}>{l.label}</SelectItem>)}
          </SelectContent>
        </Select>
        {hasFilters && (
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">{filteredRisks.length} risque{filteredRisks.length > 1 ? 's' : ''}</Badge>
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={clearFilters}><X className="h-3 w-3 mr-1" /> Effacer</Button>
          </div>
        )}
      </div>

      {/* Data table */}
      <DataTable
        columns={[
          { key: 'reference' as const, header: 'Réf.' },
          { key: 'name' as const, header: 'Risque' },
          { key: 'macro_processus' as const, header: 'Macro', render: (v) => <Badge variant="outline" className="text-xs">{(v as string) ?? '—'}</Badge> },
          { key: 'category' as const, header: 'Catégorie', render: (v) => <Badge variant="outline" className="text-xs">{CATEGORY_LABELS[v as string] ?? v}</Badge> },
          { key: 'criticality_label' as const, header: 'Criticité brute', render: (v) => critBadge(v as string) },
          { key: 'dmr_score' as const, header: 'DMR', render: (v) => <span className="font-mono font-semibold">{v != null ? String(v) : '—'}</span> },
          { key: 'dmr_label' as const, header: 'Qualité DMR', render: (v) => dmrBadge(v as string) },
          { key: 'residual_criticality_label' as const, header: 'Résiduel', render: (v) => critBadge(v as string) },
          { key: 'responsible_direction' as const, header: 'Direction' },
        ]}
        data={filteredRisks as unknown as Record<string, unknown>[]}
        emptyMessage="Aucun risque correspondant"
        pageSize={15}
        onRowClick={(row) => { setSelectedRisk(row as unknown as Database['public']['Tables']['risks']['Row']); setDetailOpen(true); }}
      />

      {/* Risk Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          {selectedRisk && <RiskDetailContent risk={selectedRisk} onAddAction={() => { setDetailOpen(false); setActionFormOpen(true); }} critBadge={critBadge} dmrBadge={dmrBadge} />}
        </DialogContent>
      </Dialog>

      <RiskActionFormDialog riskId={selectedRisk?.id ?? null} riskReference={selectedRisk?.reference ?? ''} open={actionFormOpen} onOpenChange={setActionFormOpen} />
    </div>
  );
}

function RiskDetailContent({ risk, onAddAction, critBadge, dmrBadge }: { risk: Database['public']['Tables']['risks']['Row']; onAddAction: () => void; critBadge: (l: string | null) => React.ReactNode; dmrBadge: (l: string | null) => React.ReactNode }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-sm bg-muted px-2 py-0.5 rounded">{risk.reference}</span>
          {risk.name}
          {critBadge(risk.residual_criticality_label ?? risk.criticality_label)}
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-4 mt-2">
        {/* Basic info */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <InfoCell label="Macro-processus" value={risk.macro_processus} />
          <InfoCell label="Processus" value={risk.processus} />
          <InfoCell label="Catégorie" value={CATEGORY_LABELS[risk.category] ?? risk.category} />
          <InfoCell label="Sous-catégorie" value={risk.sub_category} />
          <InfoCell label="Direction" value={risk.responsible_direction} />
          <InfoCell label="Propriétaire" value={risk.owner_name ?? '—'} />
          <InfoCell label="Axe stratégique" value={risk.strategic_axis} />
          <InfoCell label="Statut" value={risk.status} />
        </div>

        <Separator />

        {/* Scores */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2 text-center">
          <ScoreCell label="Probabilité" value={risk.probability_level} />
          <ScoreCell label="Impact" value={risk.impact_level} />
          <ScoreCell label="Score brut" value={risk.gross_risk_score} />
          <ScoreCell label="Criticité brute" badge={critBadge(risk.criticality_label)} />
          <ScoreCell label="Score résiduel" value={risk.residual_risk_score} highlight />
          <ScoreCell label="Criticité résid." badge={critBadge(risk.residual_criticality_label)} />
        </div>

        <Separator />

        {/* DMR Score */}
        <div className="flex items-center gap-4 p-3 rounded-lg border bg-muted/30">
          <div className="text-center">
            <p className="text-xs text-muted-foreground font-medium">Score DMR</p>
            <p className="text-2xl font-bold">{risk.dmr_score ?? '—'}<span className="text-sm text-muted-foreground">/4</span></p>
          </div>
          <div className="flex-1">
            <Progress value={((risk.dmr_score ?? 0) / 4) * 100} className="h-2" />
          </div>
          <div>{dmrBadge(risk.dmr_label)}</div>
        </div>

        {/* Controls */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-2">Dispositif de contrôle (3 niveaux)</p>
          <div className="space-y-2">
            {[{ label: '1er niveau', text: risk.control_1_label, eff: risk.control_1_effectiveness },
              { label: '2e niveau', text: risk.control_2_label, eff: risk.control_2_effectiveness },
              { label: '3e niveau', text: risk.control_3_label, eff: risk.control_3_effectiveness },
            ].map((ctrl, i) => (
              <div key={i} className="flex items-start gap-3 p-2 rounded border bg-background">
                <Badge variant="outline" className="text-xs shrink-0 mt-0.5">{ctrl.label}</Badge>
                <p className="text-xs flex-1">{ctrl.text || 'Aucun contrôle identifié'}</p>
                <div className="flex items-center gap-1 shrink-0">
                  <Progress value={(ctrl.eff ?? 1) * 25} className="h-1.5 w-12" />
                  <span className="text-xs font-mono">{ctrl.eff ?? 1}/4</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Description & Details */}
        {risk.description && <TextBlock label="Description" text={risk.description} />}
        {risk.risk_factors && <TextBlock label="Facteurs de risque" text={risk.risk_factors} isList />}
        {risk.consequences && <TextBlock label="Conséquences" text={risk.consequences} isList />}

        {/* KPMG Action Plan */}
        {risk.action_plan_kpmg && (
          <div className="p-3 rounded-lg border border-primary/20 bg-primary/5">
            <p className="text-xs font-semibold text-primary mb-1 flex items-center gap-1">
              <Building2 className="h-3 w-3" /> Plan d'action KPMG
            </p>
            <p className="text-sm whitespace-pre-line">{risk.action_plan_kpmg}</p>
            <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
              {risk.action_deadline && <span>Échéance: <strong>{new Date(risk.action_deadline).toLocaleDateString('fr-FR')}</strong></span>}
              {risk.action_responsible && <span>Responsable: <strong>{risk.action_responsible}</strong></span>}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button size="sm" onClick={onAddAction}><Plus className="h-4 w-4 mr-1" />Ajouter une action</Button>
        </div>
      </div>
    </>
  );
}

function InfoCell({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium truncate">{value || '—'}</p>
    </div>
  );
}

function ScoreCell({ label, value, badge, highlight }: { label: string; value?: number | null; badge?: React.ReactNode; highlight?: boolean }) {
  return (
    <div className={cn('rounded-lg border p-2', highlight && 'bg-muted/50')}>
      <p className="text-xs text-muted-foreground">{label}</p>
      {badge ?? <p className="text-lg font-bold">{value ?? '—'}</p>}
    </div>
  );
}

function TextBlock({ label, text, isList }: { label: string; text: string; isList?: boolean }) {
  const items = isList ? text.split(';').map(s => s.trim()).filter(Boolean) : [];
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground mb-1">{label}</p>
      {isList ? (
        <ul className="text-sm space-y-0.5 list-disc list-inside">
          {items.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
      ) : (
        <p className="text-sm">{text}</p>
      )}
    </div>
  );
}
