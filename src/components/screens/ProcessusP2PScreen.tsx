import { useState, useMemo, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Package, AlertTriangle, Clock, TrendingUp, TrendingDown, Database, ShieldAlert, Filter, Zap, RefreshCw, Wifi, WifiOff, ChevronDown, ChevronUp, FileText, X, History, Workflow, Brain, Timer, UserCheck, XCircle, CalendarDays, BarChart3, Activity, Ban } from 'lucide-react';
import { KPICard } from '@/components/kpi/KPICard';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { EscalationPanel } from '@/components/screens/p2p/EscalationPanel';
import { P2PCopilotTab } from '@/components/screens/p2p/P2PCopilotTab';
import { P2PAmountsDashboard } from '@/components/screens/p2p/P2PAmountsDashboard';
import { DossiersBloques } from '@/components/screens/p2p/DossiersBloques';
import { useAppStore } from '@/stores/useAppStore';
const P2P_STEPS = ['EB', 'REC_DJMG', 'REC_SAPM', 'AFF', 'DA', 'BC', 'LIVR', 'SF', 'PAY'] as const;
const STEP_LABELS: Record<string, string> = {
  EB: 'Expression de Besoin',
  REC_DJMG: 'Réception DJMG',
  REC_SAPM: 'Réception SAPM',
  AFF: 'Affectation Acheteur',
  DA: 'Demande d\'Achat',
  BC: 'Bon de Commande',
  LIVR: 'Livraison',
  SF: 'Saisie Facture',
  PAY: 'Paiement',
};
const D365_ENTITIES: Record<string, string> = {
  EB: 'PurchaseRequisitionHeaders (enriched)',
  REC_DJMG: 'PurchaseRequisitionHeaders (enriched)',
  REC_SAPM: 'PurchaseRequisitionHeaders (enriched)',
  AFF: 'PurchaseRequisitionHeaders (enriched)',
  DA: 'PurchaseRequisitionHeaders',
  BC: 'PurchaseOrderHeadersV2',
  SF: 'VendorInvoiceHeaders',
  PAY: 'VendorPaymentJournalLines',
};

function formatAmount(v: number | null) {
  if (!v) return '—';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(v);
}

// ─── P2P Performance KPIs Component ───
function P2PPerformanceKpis({ pipelines }: { pipelines: any[] }) {
  const metrics = useMemo(() => {
    // 1. Délai moyen EB → DA
    const ebDaDelays: number[] = [];
    for (const p of pipelines) {
      const ebDate = p.eb_emission_date;
      const sd = p.step_dates as Record<string, string> | null;
      const daDate = sd?.DA;
      if (ebDate && daDate) {
        const diff = (new Date(daDate).getTime() - new Date(ebDate).getTime()) / (1000 * 60 * 60 * 24);
        if (diff >= 0 && diff < 365) ebDaDelays.push(diff);
      }
    }
    const avgEbDa = ebDaDelays.length > 0 ? Math.round((ebDaDelays.reduce((a, b) => a + b, 0) / ebDaDelays.length) * 10) / 10 : null;

    // 2. Délai moyen DJMG → Affectation
    const djmgAffDelays: number[] = [];
    for (const p of pipelines) {
      if (p.eb_reception_djmg_date && p.eb_affectation_acheteur_date) {
        const diff = (new Date(p.eb_affectation_acheteur_date).getTime() - new Date(p.eb_reception_djmg_date).getTime()) / (1000 * 60 * 60 * 24);
        if (diff >= 0 && diff < 365) djmgAffDelays.push(diff);
      }
    }
    const avgDjmgAff = djmgAffDelays.length > 0 ? Math.round((djmgAffDelays.reduce((a, b) => a + b, 0) / djmgAffDelays.length) * 10) / 10 : null;

    // 3. Taux de rejet EB
    const ebTotal = pipelines.filter(p => p.eb_number || p.eb_emission_date).length;
    let rejectRate: number | null = null;
    if (ebTotal > 0) {
      const rejected = pipelines.filter(p => {
        const hasEB = p.eb_number || p.eb_emission_date;
        if (!hasEB) return false;
        const sd = p.step_dates as Record<string, string> | null;
        return (p.status === 'cancelled' || (p.eb_cloture === true && !sd?.DA));
      }).length;
      rejectRate = Math.round((rejected / ebTotal) * 1000) / 10;
    }

    // 4. Performance par acheteur
    const buyerStats: Record<string, { delays: number[]; count: number }> = {};
    for (const p of pipelines) {
      const buyer = p.acheteur;
      if (!buyer) continue;
      if (!buyerStats[buyer]) buyerStats[buyer] = { delays: [], count: 0 };
      buyerStats[buyer].count++;
      const ebDate = p.eb_emission_date;
      const sd = p.step_dates as Record<string, string> | null;
      const daDate = sd?.DA;
      if (ebDate && daDate) {
        const diff = (new Date(daDate).getTime() - new Date(ebDate).getTime()) / (1000 * 60 * 60 * 24);
        if (diff >= 0 && diff < 365) buyerStats[buyer].delays.push(diff);
      }
    }
    const buyers = Object.entries(buyerStats).map(([name, s]) => ({
      name,
      count: s.count,
      avgDelay: s.delays.length > 0 ? Math.round((s.delays.reduce((a, b) => a + b, 0) / s.delays.length) * 10) / 10 : null,
    })).sort((a, b) => (a.avgDelay ?? 999) - (b.avgDelay ?? 999));

    return { avgEbDa, avgDjmgAff, rejectRate, buyers, ebDaCount: ebDaDelays.length, djmgAffCount: djmgAffDelays.length };
  }, [pipelines]);

  const hasData = metrics.avgEbDa !== null || metrics.avgDjmgAff !== null || metrics.rejectRate !== null || metrics.buyers.length > 0;
  if (!hasData) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Timer className="h-4 w-4 text-primary" />
          KPIs de Performance EB
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {metrics.avgEbDa !== null && (
            <KPICard
              label="Délai moyen EB → DA"
              value={metrics.avgEbDa}
              unit="jours"
              target={15}
              status={metrics.avgEbDa <= 15 ? 'green' : metrics.avgEbDa <= 30 ? 'orange' : 'red'}
              source="Calculé sur p2p_timeline"
              frequency={`${metrics.ebDaCount} dossiers`}
            />
          )}
          {metrics.avgDjmgAff !== null && (
            <KPICard
              label="Délai DJMG → Affectation"
              value={metrics.avgDjmgAff}
              unit="jours"
              target={5}
              status={metrics.avgDjmgAff <= 5 ? 'green' : metrics.avgDjmgAff <= 10 ? 'orange' : 'red'}
              source="Calculé sur p2p_timeline"
              frequency={`${metrics.djmgAffCount} dossiers`}
            />
          )}
          {metrics.rejectRate !== null && (
            <KPICard
              label="Taux de rejet des EB"
              value={metrics.rejectRate}
              unit="%"
              target={5}
              status={metrics.rejectRate <= 5 ? 'green' : metrics.rejectRate <= 15 ? 'orange' : 'red'}
              source="Calculé sur p2p_timeline"
            />
          )}
        </div>

        {metrics.buyers.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
              <UserCheck className="h-3.5 w-3.5" /> Performance par acheteur
            </p>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Acheteur</TableHead>
                    <TableHead className="text-xs text-right">Dossiers</TableHead>
                    <TableHead className="text-xs text-right">Délai moyen EB→DA</TableHead>
                    <TableHead className="text-xs">Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {metrics.buyers.map(b => (
                    <TableRow key={b.name}>
                      <TableCell className="text-sm font-medium">{b.name}</TableCell>
                      <TableCell className="text-sm text-right">{b.count}</TableCell>
                      <TableCell className="text-sm text-right font-mono">
                        {b.avgDelay !== null ? `${b.avgDelay} j` : '—'}
                      </TableCell>
                      <TableCell>
                        {b.avgDelay !== null ? (
                          <Badge variant={b.avgDelay <= 15 ? 'default' : b.avgDelay <= 30 ? 'secondary' : 'destructive'} className="text-xs">
                            {b.avgDelay <= 15 ? 'Performant' : b.avgDelay <= 30 ? 'Acceptable' : 'Critique'}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">N/D</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Predictive Alert Banner ───
function PredictiveAlertBanner({ avgSla, delayedCount, totalBC }: { avgSla: number; delayedCount: number; totalBC: number }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed || avgSla >= 80) return null;

  const probability = Math.min(95, Math.round(100 - avgSla + (delayedCount / Math.max(totalBC, 1)) * 30));
  const horizon = avgSla < 60 ? '7 jours' : '14 jours';

  return (
    <div className="relative rounded-xl border-l-[6px] border-l-destructive bg-destructive/5 p-4 md:p-5">
      <button onClick={() => setDismissed(true)} className="absolute right-3 top-3 rounded p-1 hover:bg-destructive/10">
        <X className="h-4 w-4 text-destructive" />
      </button>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/15">
            <AlertTriangle className="h-5 w-5 text-destructive" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-destructive text-destructive-foreground text-xs uppercase tracking-wider">Alerte Prédictive</Badge>
            </div>
            <p className="text-sm font-semibold text-foreground">Risque de non-conformité SLA détecté</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Le taux SLA moyen ({avgSla}%) est en dessous du seuil critique. {delayedCount} dossier{delayedCount > 1 ? 's' : ''} en retard sur {totalBC}.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6 ml-13 md:ml-0">
          <div className="text-center">
            <p className="text-xs uppercase text-muted-foreground tracking-wide">Probabilité</p>
            <p className="text-2xl font-bold text-destructive">{probability}%</p>
          </div>
          <div className="text-center">
            <p className="text-xs uppercase text-muted-foreground tracking-wide">Horizon</p>
            <p className="text-sm font-semibold text-foreground">{horizon}</p>
          </div>
          <div className="text-center">
            <p className="text-xs uppercase text-muted-foreground tracking-wide">Tendance</p>
            <div className="flex items-center gap-1 text-destructive">
              <TrendingDown className="h-4 w-4" />
              <span className="text-sm font-semibold">Baisse</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Cockpit Tab ───
function CockpitTab({ pipelines }: { pipelines: any[] }) {
  const stepCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    P2P_STEPS.forEach(s => counts[s] = 0);
    pipelines.forEach(p => { if (p.current_step && counts[p.current_step] !== undefined) counts[p.current_step]++; });
    return counts;
  }, [pipelines]);

  const totalBC = pipelines.length;
  const delayedCount = pipelines.filter(p => p.status === 'delayed').length;
  const avgSla = pipelines.length ? Math.round(pipelines.reduce((s, p) => s + (p.sla_compliance ?? 100), 0) / pipelines.length) : 0;
  const completedCount = pipelines.filter(p => p.status === 'completed').length;
  const completionRate = totalBC > 0 ? Math.round((completedCount / totalBC) * 100) : 0;
  const blockingStep = useMemo(() => {
    let max = 0, step = '—';
    Object.entries(stepCounts).forEach(([k, v]) => { if (v > max) { max = v; step = k; } });
    return max > 0 ? step : '—';
  }, [stepCounts]);

  // Detect EB data source
  const ebSourceInfo = useMemo(() => {
    const ebRecords = pipelines.filter(p => p.eb_number || p.eb_emission_date);
    const fromD365 = ebRecords.filter(p => {
      const sd = p.step_dates as Record<string, unknown> | null;
      return sd?.EB && sd?.REC_DJMG;
    });
    return { total: ebRecords.length, d365: fromD365.length, seed: ebRecords.length - fromD365.length };
  }, [pipelines]);

  const kpiCards = [
    {
      label: 'Total Bons de Commande',
      value: totalBC,
      icon: Package,
      iconBg: 'bg-primary/15',
      iconColor: 'text-primary',
      borderColor: '',
      valueColor: 'text-foreground',
    },
    {
      label: 'Conformité SLA Moyenne',
      value: avgSla,
      unit: '%',
      icon: BarChart3,
      iconBg: avgSla >= 80 ? 'bg-emerald-500/15' : 'bg-destructive/15',
      iconColor: avgSla >= 80 ? 'text-emerald-600' : 'text-destructive',
      borderColor: avgSla < 80 ? 'border-l-destructive' : 'border-l-emerald-500',
      valueColor: avgSla >= 80 ? 'text-emerald-600' : 'text-destructive',
      trend: avgSla >= 80 ? '+2.3%' : '-5.1%',
      trendUp: avgSla >= 80,
    },
    {
      label: 'Dossiers Critiques',
      value: delayedCount,
      icon: AlertTriangle,
      iconBg: delayedCount > 0 ? 'bg-destructive/15' : 'bg-emerald-500/15',
      iconColor: delayedCount > 0 ? 'text-destructive' : 'text-emerald-600',
      borderColor: delayedCount > 0 ? 'border-l-destructive' : '',
      valueColor: delayedCount > 0 ? 'text-destructive' : 'text-foreground',
    },
    {
      label: 'Taux de Clôture',
      value: completionRate,
      unit: '%',
      icon: Activity,
      iconBg: 'bg-primary/15',
      iconColor: 'text-primary',
      borderColor: '',
      valueColor: 'text-foreground',
      trend: `${completedCount}/${totalBC}`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Predictive Alert */}
      <PredictiveAlertBanner avgSla={avgSla} delayedCount={delayedCount} totalBC={totalBC} />

      {/* KPIs - Template style */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className={cn('relative overflow-hidden border-l-4 transition-shadow hover:shadow-md', kpi.borderColor || 'border-l-transparent')}>
              <CardContent className="pt-5 pb-4 px-5">
                <div className="flex items-start justify-between mb-3">
                  <div className={cn('flex h-10 w-10 items-center justify-center rounded-full', kpi.iconBg)}>
                    <Icon className={cn('h-5 w-5', kpi.iconColor)} />
                  </div>
                  {kpi.trend && (
                    <Badge variant="outline" className={cn(
                      'text-xs font-semibold rounded-full gap-0.5',
                      kpi.trendUp ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-muted text-muted-foreground'
                    )}>
                      {kpi.trendUp && <TrendingUp className="h-3 w-3" />}
                      {kpi.trend}
                    </Badge>
                  )}
                </div>
                <p className={cn('text-4xl font-bold tracking-tight', kpi.valueColor)}>
                  {kpi.value}{kpi.unit ?? ''}
                </p>
                <p className="text-xs text-muted-foreground mt-1">{kpi.label}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* KPIs de Performance EB */}
      <P2PPerformanceKpis pipelines={pipelines} />

      {/* Pipeline visuel */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Pipeline P2P</CardTitle>
            {ebSourceInfo.total > 0 && (
              <Badge variant="outline" className={cn(
                'text-xs rounded-full',
                ebSourceInfo.d365 > 0
                  ? 'bg-primary/10 text-primary border-primary/20'
                  : 'bg-muted text-muted-foreground border-muted-foreground/20'
              )}>
                <Database className="h-2.5 w-2.5 mr-1" />
                EB: {ebSourceInfo.d365 > 0 ? `${ebSourceInfo.d365} D365` : 'Seed statique'}
                {ebSourceInfo.seed > 0 && ebSourceInfo.d365 > 0 && ` + ${ebSourceInfo.seed} seed`}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-1 overflow-x-auto pb-2">
            {P2P_STEPS.map((step, i) => (
              <div key={step} className="flex items-center">
                <div className={cn(
                  'flex flex-col items-center justify-center rounded-lg border px-4 py-3 min-w-[90px]',
                  stepCounts[step] > 0 ? 'border-primary bg-primary/10' : 'border-border bg-muted/30'
                )}>
                  <span className="text-xs font-medium text-muted-foreground">{step}</span>
                  <span className="text-lg font-bold text-foreground">{stepCounts[step]}</span>
                </div>
                {i < P2P_STEPS.length - 1 && <div className="mx-1 h-0.5 w-4 bg-border" />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tableau */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Suivi des achats</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>N° EB</TableHead>
                  <TableHead>Réf DA</TableHead>
                  <TableHead>Fournisseur</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Acheteur</TableHead>
                  <TableHead className="text-right">Montant</TableHead>
                  <TableHead>N° BC</TableHead>
                  <TableHead>Étape</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pipelines.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs">{p.eb_number ?? '—'}</TableCell>
                    <TableCell className="font-mono text-xs">{p.reference}</TableCell>
                    <TableCell className="text-xs max-w-[200px] truncate">{p.supplier_name}</TableCell>
                    <TableCell className="text-xs">{p.type_achat ?? '—'}</TableCell>
                    <TableCell className="text-xs font-medium">{p.acheteur ?? '—'}</TableCell>
                    <TableCell className="text-right text-xs">{formatAmount(p.amount)}</TableCell>
                    <TableCell className="font-mono text-xs">{p.bc_number ?? '—'}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{p.current_step ?? '—'}</Badge></TableCell>
                    <TableCell>
                      <Badge variant={p.status === 'delayed' ? 'destructive' : p.status === 'completed' ? 'default' : p.status === 'cancelled' ? 'outline' : 'secondary'} className="text-xs">
                        {p.status === 'on_track' ? 'En cours' : p.status === 'delayed' ? 'Retard' : p.status === 'completed' ? 'Clôturé' : p.status === 'cancelled' ? 'Rejeté' : p.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {pipelines.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">Aucun processus P2P</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Checklists Tab ───
function ChecklistsTab({ pipelines }: { pipelines: any[] }) {
  const queryClient = useQueryClient();
  const [selectedStep, setSelectedStep] = useState<string>('DA');
  const [selectedPipeline, setSelectedPipeline] = useState<string>('');

  const { data: checklistItems = [] } = useQuery({
    queryKey: ['p2p_checklists', selectedStep],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('p2p_checklists')
        .select('*')
        .eq('step', selectedStep)
        .order('item_order');
      if (error) throw error;
      return data;
    },
  });

  const { data: progress = [] } = useQuery({
    queryKey: ['p2p_checklist_progress', selectedPipeline],
    queryFn: async () => {
      if (!selectedPipeline) return [];
      const { data, error } = await supabase
        .from('p2p_checklist_progress')
        .select('*')
        .eq('pipeline_id', selectedPipeline);
      if (error) throw error;
      return data;
    },
    enabled: !!selectedPipeline,
  });

  useEffect(() => {
    if (pipelines.length > 0 && !selectedPipeline) {
      setSelectedPipeline(pipelines[0].id);
    }
  }, [pipelines, selectedPipeline]);

  const toggleMutation = useMutation({
    mutationFn: async ({ itemId, completed }: { itemId: string; completed: boolean }) => {
      if (!selectedPipeline) return;
      const existing = progress.find(p => p.checklist_item_id === itemId);
      if (existing) {
        const { error } = await supabase
          .from('p2p_checklist_progress')
          .update({ completed, completed_at: completed ? new Date().toISOString() : null })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('p2p_checklist_progress')
          .insert({ pipeline_id: selectedPipeline, checklist_item_id: itemId, completed, completed_at: completed ? new Date().toISOString() : null });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['p2p_checklist_progress', selectedPipeline] });
    },
    onError: () => toast.error('Erreur lors de la mise à jour'),
  });

  const completedCount = checklistItems.filter(item => progress.some(p => p.checklist_item_id === item.id && p.completed)).length;
  const pct = checklistItems.length ? Math.round((completedCount / checklistItems.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4">
        <Select value={selectedStep} onValueChange={setSelectedStep}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            {P2P_STEPS.map(s => <SelectItem key={s} value={s}>{s} — {STEP_LABELS[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={selectedPipeline} onValueChange={setSelectedPipeline}>
          <SelectTrigger className="w-64"><SelectValue placeholder="Sélectionner un dossier" /></SelectTrigger>
          <SelectContent>
            {pipelines.map(p => <SelectItem key={p.id} value={p.id}>{p.reference} — {p.supplier_name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Checklist {selectedStep} — {STEP_LABELS[selectedStep]}</CardTitle>
            <span className="text-xs text-muted-foreground">{completedCount}/{checklistItems.length}</span>
          </div>
          <Progress value={pct} className="h-2 mt-2" />
        </CardHeader>
        <CardContent>
          {!selectedPipeline ? (
            <p className="text-sm text-muted-foreground py-4">Sélectionnez un dossier pour voir la checklist.</p>
          ) : (
            <div className="space-y-3">
              {checklistItems.map(item => {
                const isCompleted = progress.some(p => p.checklist_item_id === item.id && p.completed);
                return (
                  <label key={item.id} className="flex items-center gap-3 cursor-pointer rounded-lg border px-4 py-3 hover:bg-muted/30 transition-colors">
                    <Checkbox
                      checked={isCompleted}
                      onCheckedChange={(checked) => toggleMutation.mutate({ itemId: item.id, completed: !!checked })}
                    />
                    <span className={cn('text-sm', isCompleted && 'line-through text-muted-foreground')}>{item.item_order}. {item.label}</span>
                  </label>
                );
              })}
              {checklistItems.length === 0 && <p className="text-sm text-muted-foreground">Aucun item pour cette étape.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

const CATEGORY_LABELS: Record<string, string> = {
  p2p: 'Procure-to-Pay',
  hr: 'Ressources Humaines',
  vendor: 'Fournisseurs',
  finance: 'Finance / GL',
};

// ─── D365 Explorer Tab ───
function D365ExplorerTab({ pipelines }: { pipelines: any[] }) {
  const queryClient = useQueryClient();
  const [expandedEntity, setExpandedEntity] = useState<string | null>(null);
  const [liveData, setLiveData] = useState<Record<string, any[]>>({});
  const [loadingEntity, setLoadingEntity] = useState<string | null>(null);
  const [syncLog, setSyncLog] = useState<{ timestamp: string; message: string; details?: Record<string, number> } | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Fetch entity registry from edge function
  const { data: registryData } = useQuery({
    queryKey: ['d365_entities'],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'entities' } });
        if (error) return null;
        return data?.result as { data: Array<{ name: string; label: string; category: string; p2p_step?: string; top: number; hasFallbacks: boolean; fallbackCount: number; notes?: string }>; grouped: Record<string, any[]>; totalEntities: number } | null;
      } catch { return null; }
    },
    staleTime: 300000,
  });

  // Sync history query
  const { data: syncHistory = [], refetch: refetchHistory } = useQuery({
    queryKey: ['d365_sync_history'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('d365_sync_history')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  // Build entity list from registry or fallback to legacy
  const allEntities = useMemo(() => {
    if (registryData?.data) {
      return registryData.data.map(e => ({ name: e.name, label: e.label, category: e.category, p2p_step: e.p2p_step, hasFallbacks: e.hasFallbacks, fallbackCount: e.fallbackCount, notes: e.notes }));
    }
    // Legacy fallback
    return Object.entries(D365_ENTITIES).map(([step, name]) => ({ name, label: name, category: 'p2p', p2p_step: step, hasFallbacks: false, fallbackCount: 0, notes: undefined as string | undefined }));
  }, [registryData]);

  const filteredEntities = categoryFilter === 'all' ? allEntities : allEntities.filter(e => e.category === categoryFilter);
  const categories = useMemo(() => [...new Set(allEntities.map(e => e.category))], [allEntities]);

  // Health check
  const { data: healthStatus } = useQuery({
    queryKey: ['d365_health'],
    queryFn: async () => {
      try {
        const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'health' } });
        if (error) return { status: 'offline', error: error.message };
        return data;
      } catch { return { status: 'offline' }; }
    },
    refetchInterval: 60000,
  });

  const isOnline = healthStatus?.status === 'online';

  // Sync mutation
  const syncMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('d365-api', { body: { action: 'sync' } });
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (data) => {
      const result = data?.result;
      toast.success(result?.message || 'Synchronisation terminée');
      setSyncLog({
        timestamp: new Date().toLocaleString('fr-FR'),
        message: result?.message || 'Synchronisation terminée',
        details: result?.details || { bc: result?.synced ?? 0 },
      });
      queryClient.invalidateQueries({ queryKey: ['p2p_timeline_all'] });
      refetchHistory();
    },
    onError: (e) => {
      toast.error(`Erreur sync: ${e.message}`);
      setSyncLog({
        timestamp: new Date().toLocaleString('fr-FR'),
        message: `❌ Erreur: ${e.message}`,
      });
    },
  });

  // Live query per entity
  const queryEntity = async (entity: string) => {
    setLoadingEntity(entity);
    try {
      const { data, error } = await supabase.functions.invoke('d365-api', {
        body: { action: 'query', entity, top: 50 },
      });
      if (error) throw new Error(error.message);
      setLiveData(prev => ({ ...prev, [entity]: data?.result?.data ?? [] }));
      setExpandedEntity(entity);
      toast.success(`${data?.result?.count ?? 0} enregistrements récupérés de D365`);
    } catch (e) {
      toast.error(`Erreur requête ${entity}: ${(e as Error).message}`);
    } finally {
      setLoadingEntity(null);
    }
  };

  const getEntityData = useCallback((step: string) => {
    return pipelines
      .filter(p => {
        const stepDates = p.step_dates as Record<string, string> | null;
        return stepDates && stepDates[step];
      })
      .map(p => {
        const stepDates = (p.step_dates ?? {}) as Record<string, string>;
        const actualDays = (p.actual_days ?? {}) as Record<string, number>;
        const slaTargets = (p.sla_targets ?? {}) as Record<string, number>;
        return {
          reference: p.reference,
          supplier: p.supplier_name,
          date: stepDates[step] ?? '—',
          actual: actualDays[step] ?? '—',
          sla: slaTargets[step] ?? '—',
          status: p.status,
        };
      });
  }, [pipelines]);

  return (
    <div className="space-y-6">
      {/* Header with status & sync */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Database className="h-4 w-4" />
          <span className="text-sm">Mapping des entités Dynamics 365 F&O</span>
          <Badge variant={isOnline ? 'default' : 'destructive'} className="ml-2 text-xs gap-1">
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {isOnline ? 'Connecté' : 'Hors ligne'}
          </Badge>
          {registryData && (
            <Badge variant="outline" className="text-xs">{registryData.totalEntities} entités</Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder="Catégorie" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes catégories</SelectItem>
              {categories.map(c => <SelectItem key={c} value={c}>{CATEGORY_LABELS[c] || c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending || !isOnline}
            className="gap-2"
          >
            <RefreshCw className={cn('h-4 w-4', syncMutation.isPending && 'animate-spin')} />
            {syncMutation.isPending ? 'Synchronisation...' : 'Synchroniser D365'}
          </Button>
        </div>
      </div>

      {/* Sync Log */}
      {syncLog && (
        <Card className="border-dashed">
          <CardContent className="py-3 px-4">
            <div className="flex items-start gap-3">
              <Database className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">Dernier rapport de synchronisation</p>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{syncLog.timestamp}</span>
                </div>
                <p className="text-xs text-muted-foreground">{syncLog.message}</p>
                {syncLog.details && (
                  <div className="flex gap-3 mt-1.5 flex-wrap">
                    {syncLog.details.da !== undefined && (
                      <Badge variant="outline" className="text-xs gap-1">
                        <FileText className="h-3 w-3" /> {syncLog.details.da} DA
                      </Badge>
                    )}
                    {syncLog.details.bc !== undefined && (
                      <Badge variant="outline" className="text-xs gap-1">
                        <FileText className="h-3 w-3" /> {syncLog.details.bc} BC
                      </Badge>
                    )}
                    {syncLog.details.livr !== undefined && (
                      <Badge variant="outline" className="text-xs gap-1">
                        <FileText className="h-3 w-3" /> {syncLog.details.livr} LIVR
                      </Badge>
                    )}
                    {syncLog.details.invoices !== undefined && (
                      <Badge variant="outline" className="text-xs gap-1">
                        <FileText className="h-3 w-3" /> {syncLog.details.invoices} Factures
                      </Badge>
                    )}
                    {syncLog.details.payments !== undefined && (
                      <Badge variant="outline" className="text-xs gap-1">
                        <FileText className="h-3 w-3" /> {syncLog.details.payments} Paiements
                      </Badge>
                    )}
                  </div>
                )}
              </div>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 shrink-0" onClick={() => setSyncLog(null)}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sync History */}
      <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
        <Card>
          <CollapsibleTrigger asChild>
            <CardHeader className="pb-2 cursor-pointer hover:bg-muted/30 transition-colors">
              <CardTitle className="text-sm flex items-center gap-2">
                <History className="h-4 w-4" />
                Historique des synchronisations
                <Badge variant="secondary" className="text-xs ml-auto">{syncHistory.length}</Badge>
                {historyOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </CardTitle>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead className="text-right">Synchro</TableHead>
                      <TableHead className="text-right">BC</TableHead>
                      <TableHead className="text-right">Factures</TableHead>
                      <TableHead className="text-right">Paiements</TableHead>
                      <TableHead className="text-right">Durée</TableHead>
                      <TableHead>Erreurs</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {syncHistory.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-4">Aucun historique</TableCell></TableRow>
                    ) : syncHistory.map((h: any) => (
                      <TableRow key={h.id}>
                        <TableCell className="text-xs whitespace-nowrap">
                          {new Date(h.started_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </TableCell>
                        <TableCell>
                          <Badge variant={h.status === 'success' ? 'default' : h.status === 'error' ? 'destructive' : 'secondary'} className="text-xs">
                            {h.status === 'success' ? '✓ Succès' : h.status === 'error' ? '✗ Erreur' : h.status === 'partial' ? '⚠ Partiel' : h.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-xs font-mono">{h.synced_count}/{h.total_count}</TableCell>
                        <TableCell className="text-right text-xs">{h.bc_count}</TableCell>
                        <TableCell className="text-right text-xs">{h.invoice_count}</TableCell>
                        <TableCell className="text-right text-xs">{h.payment_count}</TableCell>
                        <TableCell className="text-right text-xs">{h.duration_ms ? `${(h.duration_ms / 1000).toFixed(1)}s` : '—'}</TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate text-destructive">
                          {h.error_messages?.length > 0 ? h.error_messages[0] : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Entity cards grouped by category */}
      {Object.entries(
        filteredEntities.reduce<Record<string, typeof filteredEntities>>((acc, e) => {
          if (!acc[e.category]) acc[e.category] = [];
          acc[e.category].push(e);
          return acc;
        }, {})
      ).map(([cat, catEntities]) => (
        <div key={cat} className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
            <Badge variant="outline" className="text-xs">{CATEGORY_LABELS[cat] || cat}</Badge>
            <span className="text-xs font-normal">{catEntities.length} entité(s)</span>
          </h3>
          {catEntities.map((ent) => {
            const rows = ent.p2p_step ? getEntityData(ent.p2p_step) : [];
            const live = liveData[ent.name];
            const isExpanded = expandedEntity === ent.name;
            return (
              <Card key={ent.name}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    {ent.p2p_step && <Badge variant="outline" className="text-xs">{ent.p2p_step}</Badge>}
                    <span className="font-mono text-xs text-muted-foreground">{ent.name}</span>
                    <span className="text-xs text-muted-foreground">{ent.label}</span>
                    {ent.hasFallbacks && (
                      <Badge variant="secondary" className="text-xs">+{ent.fallbackCount} fallback(s)</Badge>
                    )}
                    {ent.p2p_step && <Badge variant="secondary" className="text-xs ml-auto">{rows.length} local</Badge>}
                    {isOnline && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs gap-1"
                        onClick={() => isExpanded ? setExpandedEntity(null) : queryEntity(ent.name)}
                        disabled={loadingEntity === ent.name}
                      >
                        {loadingEntity === ent.name ? (
                          <RefreshCw className="h-3 w-3 animate-spin" />
                        ) : isExpanded ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                        {isExpanded ? 'Masquer' : 'Requête Live'}
                      </Button>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {/* Local data table (only for P2P entities with step mapping) */}
                  {ent.p2p_step && (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Réf</TableHead>
                            <TableHead>Fournisseur</TableHead>
                            <TableHead>Date étape</TableHead>
                            <TableHead>Durée réelle (j)</TableHead>
                            <TableHead>SLA cible (j)</TableHead>
                            <TableHead>Statut</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {rows.length === 0 ? (
                            <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-4">Aucune donnée locale</TableCell></TableRow>
                          ) : rows.map((r, i) => (
                            <TableRow key={i}>
                              <TableCell className="font-mono text-xs">{r.reference}</TableCell>
                              <TableCell className="text-xs">{r.supplier}</TableCell>
                              <TableCell className="text-xs">{r.date}</TableCell>
                              <TableCell className="text-xs">{String(r.actual)}</TableCell>
                              <TableCell className="text-xs">{String(r.sla)}</TableCell>
                              <TableCell>
                                <Badge variant={r.status === 'delayed' ? 'destructive' : 'secondary'} className="text-xs">
                                  {r.status === 'on_track' ? 'OK' : r.status === 'delayed' ? 'Retard' : r.status}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  {/* Non-P2P entities: show placeholder when not expanded */}
                  {!ent.p2p_step && !isExpanded && (
                    <div className="px-4 py-3 text-xs text-muted-foreground">
                      Cliquez « Requête Live » pour interroger D365
                      {ent.notes && <span className="block mt-1 italic">{ent.notes}</span>}
                    </div>
                  )}

                  {/* Live D365 data */}
                  {isExpanded && live && (
                    <div className="border-t">
                      <div className="px-4 py-2 bg-muted/30">
                        <span className="text-xs font-medium text-muted-foreground">
                          Données Live D365 — {live.length} enregistrements
                        </span>
                      </div>
                      <div className="overflow-x-auto max-h-80 overflow-y-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              {live.length > 0 && Object.keys(live[0]).filter(k => !k.startsWith('@')).slice(0, 8).map(k => (
                                <TableHead key={k} className="text-xs">{k}</TableHead>
                              ))}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {live.map((row, i) => {
                              const keys = Object.keys(row).filter(k => !k.startsWith('@')).slice(0, 8);
                              return (
                                <TableRow key={i}>
                                  {keys.map(k => (
                                    <TableCell key={k} className="text-xs max-w-[200px] truncate">
                                      {String(row[k] ?? '—')}
                                    </TableCell>
                                  ))}
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ─── Alertes SLA Tab ───
interface SlaAlert {
  reference: string;
  supplier: string;
  step: string;
  actual: number;
  target: number;
  overrun: number;
  severity: 'critical' | 'warning';
}

function AlertesSlaTab({ pipelines }: { pipelines: any[] }) {
  const [stepFilter, setStepFilter] = useState<string>('all');

  const alerts = useMemo<SlaAlert[]>(() => {
    const result: SlaAlert[] = [];
    pipelines.forEach(p => {
      const actualDays = (p.actual_days ?? {}) as Record<string, number>;
      const slaTargets = (p.sla_targets ?? {}) as Record<string, number>;
      P2P_STEPS.forEach(step => {
        const actual = actualDays[step];
        const target = slaTargets[step];
        if (actual != null && target != null && actual > target) {
          const overrun = actual - target;
          const overrunPct = (overrun / target) * 100;
          result.push({
            reference: p.reference,
            supplier: p.supplier_name,
            step,
            actual,
            target,
            overrun,
            severity: overrunPct >= 50 ? 'critical' : 'warning',
          });
        }
      });
    });
    return result.sort((a, b) => (a.severity === 'critical' ? 0 : 1) - (b.severity === 'critical' ? 0 : 1) || b.overrun - a.overrun);
  }, [pipelines]);

  const filtered = stepFilter === 'all' ? alerts : alerts.filter(a => a.step === stepFilter);

  const criticalStep = useMemo(() => {
    const counts: Record<string, number> = {};
    alerts.forEach(a => { counts[a.step] = (counts[a.step] || 0) + 1; });
    let max = 0, step = '—';
    Object.entries(counts).forEach(([k, v]) => { if (v > max) { max = v; step = k; } });
    return step;
  }, [alerts]);

  const avgOverrun = alerts.length ? Math.round(alerts.reduce((s, a) => s + a.overrun, 0) / alerts.length) : 0;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card><CardContent className="pt-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs"><ShieldAlert className="h-4 w-4" />Total alertes</div>
          <p className="mt-1 text-2xl font-bold text-destructive">{alerts.length}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs"><AlertTriangle className="h-4 w-4" />Étape la plus critique</div>
          <p className="mt-1 text-2xl font-bold text-foreground">{criticalStep}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <div className="flex items-center gap-2 text-muted-foreground text-xs"><Clock className="h-4 w-4" />Dépassement moyen</div>
          <p className="mt-1 text-2xl font-bold text-foreground">{avgOverrun} j</p>
        </CardContent></Card>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select value={stepFilter} onValueChange={setStepFilter}>
          <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les étapes</SelectItem>
            {P2P_STEPS.map(s => <SelectItem key={s} value={s}>{s} — {STEP_LABELS[s]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Dépassements SLA ({filtered.length})</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sévérité</TableHead>
                  <TableHead>Réf</TableHead>
                  <TableHead>Fournisseur</TableHead>
                  <TableHead>Étape</TableHead>
                  <TableHead className="text-right">Réel (j)</TableHead>
                  <TableHead className="text-right">SLA (j)</TableHead>
                  <TableHead className="text-right">Dépassement</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((a, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <Badge variant={a.severity === 'critical' ? 'destructive' : 'secondary'}
                        className={cn('text-xs', a.severity === 'warning' && 'bg-slate-500/10 text-slate-700 border-slate-500/20')}>
                        {a.severity === 'critical' ? 'Critique' : 'Attention'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{a.reference}</TableCell>
                    <TableCell className="text-xs">{a.supplier}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{a.step}</Badge></TableCell>
                    <TableCell className="text-right text-xs">{a.actual}</TableCell>
                    <TableCell className="text-right text-xs">{a.target}</TableCell>
                    <TableCell className="text-right text-xs font-semibold text-destructive">+{a.overrun}j</TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Aucun dépassement SLA détecté 🎉</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Main Screen ───
export function ProcessusP2PScreen() {
  const { data: pipelines = [], isLoading } = useQuery({
    queryKey: ['p2p_timeline_all'],
    queryFn: async () => {
      const { data, error } = await supabase.from('p2p_timeline').select('*').gte('start_date', '2026-01-01').order('start_date', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const user = useAppStore((s) => s.user);
  const [period, setPeriod] = useState<string>('année');
  const [typeAchat, setTypeAchat] = useState<string | null>(null);
  const [acheteur, setAcheteur] = useState<string | null>(null);

  const typeAchatOptions = useMemo(() => {
    const set = new Set<string>();
    pipelines.forEach(p => { if (p.type_achat) set.add(p.type_achat); });
    return Array.from(set).sort();
  }, [pipelines]);

  const acheteurOptions = useMemo(() => {
    const set = new Set<string>();
    pipelines.forEach(p => { if (p.acheteur) set.add(p.acheteur); });
    return Array.from(set).sort();
  }, [pipelines]);

  const filteredPipelines = useMemo(() =>
    pipelines.filter(p =>
      (!typeAchat || p.type_achat === typeAchat) &&
      (!acheteur || p.acheteur === acheteur)
    ), [pipelines, typeAchat, acheteur]);

  const hasFilters = typeAchat || acheteur;

  const PERIODS = ['7j', '30j', '90j', '180j', 'année'];
  const firstName = user?.fullName?.split(' ')[0] ?? 'Utilisateur';
  const today = new Date();
  const dateRange = useMemo(() => {
    const end = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(today);
    const daysMap: Record<string, number> = { '7j': 7, '30j': 30, '90j': 90, '180j': 180, 'année': 365 };
    const start = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(
      new Date(today.getTime() - (daysMap[period] ?? 365) * 86400000)
    );
    return `${start} → ${end}`;
  }, [period]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header personnalisé */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Bonjour, {firstName}</h1>
          <p className="text-sm text-muted-foreground">Pilotage du cycle Procure-to-Pay · 9 étapes EB → PAY</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-lg border bg-card p-1 gap-0.5">
            {PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                  period === p ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                {p === 'année' ? 'Année' : p}
              </button>
            ))}
          </div>
          <div className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="h-3.5 w-3.5" />
            {dateRange}
          </div>
        </div>
      </div>

      {/* Filtres Type d'achat & Acheteur */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-3">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select
          value={typeAchat ?? '__all__'}
          onValueChange={(v) => setTypeAchat(v === '__all__' ? null : v)}
        >
          <SelectTrigger className="w-[200px] h-9 text-sm">
            <SelectValue placeholder="Type d'achat" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tous les types</SelectItem>
            {typeAchatOptions.map((t) => (
              <SelectItem key={t} value={t}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={acheteur ?? '__all__'}
          onValueChange={(v) => setAcheteur(v === '__all__' ? null : v)}
        >
          <SelectTrigger className="w-[180px] h-9 text-sm">
            <SelectValue placeholder="Acheteur" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tous les acheteurs</SelectItem>
            {acheteurOptions.map((a) => (
              <SelectItem key={a} value={a}>{a}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button variant="ghost" size="sm" className="h-9" onClick={() => { setTypeAchat(null); setAcheteur(null); }}>
            <X className="mr-1 h-4 w-4" /> Réinitialiser
          </Button>
        )}

        <Badge variant="secondary" className="ml-auto text-xs">
          {filteredPipelines.length} / {pipelines.length} dossiers
        </Badge>
      </div>

      <Tabs defaultValue="copilot" className="w-full">
        <TabsList className="w-full justify-start flex-wrap">
          <TabsTrigger value="copilot"><Brain className="h-3 w-3 mr-1" />Copilote IA</TabsTrigger>
          <TabsTrigger value="montants-d365"><BarChart3 className="h-3 w-3 mr-1" />Montants D365</TabsTrigger>
          <TabsTrigger value="cockpit">Cockpit P2P</TabsTrigger>
          <TabsTrigger value="checklists">Checklists</TabsTrigger>
          <TabsTrigger value="d365">D365 Explorer</TabsTrigger>
          <TabsTrigger value="alertes">Alertes SLA</TabsTrigger>
          <TabsTrigger value="bloques"><Ban className="h-3 w-3 mr-1" />Dossiers Bloqués</TabsTrigger>
          <TabsTrigger value="automatisation"><Zap className="h-3 w-3 mr-1" />Automatisation</TabsTrigger>
        </TabsList>
        <TabsContent value="copilot"><P2PCopilotTab pipelines={filteredPipelines} /></TabsContent>
        <TabsContent value="montants-d365"><P2PAmountsDashboard /></TabsContent>
        <TabsContent value="cockpit"><CockpitTab pipelines={filteredPipelines} /></TabsContent>
        <TabsContent value="checklists"><ChecklistsTab pipelines={filteredPipelines} /></TabsContent>
        <TabsContent value="d365"><D365ExplorerTab pipelines={filteredPipelines} /></TabsContent>
        <TabsContent value="alertes"><AlertesSlaTab pipelines={filteredPipelines} /></TabsContent>
        <TabsContent value="bloques"><DossiersBloques pipelines={filteredPipelines} /></TabsContent>
        <TabsContent value="automatisation"><EscalationPanel /></TabsContent>
      </Tabs>
    </div>
  );
}
