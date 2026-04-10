import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Target, TrendingUp, CheckCircle2, AlertTriangle, Layers, BarChart3, FileText, Clock, Shield, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Tables } from '@/integrations/supabase/types';
import { SwotPestelTab } from './plan/SwotPestelTab';
import { ResultsFrameworkTab } from './plan/ResultsFrameworkTab';
import { ModuleCockpitHeader } from './dashboard/ModuleCockpitHeader';

interface Objective {
  id: string;
  axis: number;
  objective_label: string;
  kpi_codes: string[] | null;
  target_2030: string | null;
  current_value: string | null;
  status: string;
}

type Decision = Tables<'pending_decisions'>;

const AXES = [
  { num: 1, label: 'Connectivité numérique universelle', icon: '🌐', color: 'from-blue-500/20 to-blue-600/10 border-blue-500/30' },
  { num: 2, label: 'Services numériques et inclusion financière', icon: '🏗️', color: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30' },
  { num: 3, label: 'Usages digitaux', icon: '🎓', color: 'from-amber-500/20 to-amber-600/10 border-amber-500/30' },
  { num: 4, label: 'Excellence opérationnelle', icon: '🛡️', color: 'from-violet-500/20 to-violet-600/10 border-violet-500/30' },
];

const STATUS_BADGE: Record<string, { className: string; label: string }> = {
  en_cours: { className: 'bg-blue-500/10 text-blue-700 border-blue-200', label: 'En cours' },
  atteint: { className: 'bg-green-500/10 text-green-700 border-green-200', label: 'Atteint' },
  en_retard: { className: 'bg-destructive/10 text-destructive border-destructive/20', label: 'En retard' },
  non_demarre: { className: 'bg-muted text-muted-foreground border-border', label: 'Non démarré' },
};

const PRIORITY_BADGE: Record<string, string> = {
  critical: 'bg-destructive/10 text-destructive border-destructive/20',
  high: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
  medium: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
};

function computeGlobalProgress(objectives: Objective[]) {
  if (objectives.length === 0) return 0;
  let totalPct = 0;
  for (const obj of objectives) {
    const current = parseFloat(obj.current_value ?? '0');
    const target = parseFloat(obj.target_2030 ?? '100');
    totalPct += target > 0 ? Math.min(100, (current / target) * 100) : 0;
  }
  return Math.round(totalPct / objectives.length);
}

export function PlanStrategiqueScreen() {
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [objRes, decRes] = await Promise.all([
        supabase.from('strategic_objectives').select('*').order('axis').order('objective_label'),
        supabase.from('pending_decisions').select('*')
          .like('situation', '%Plan Stratégique%')
          .order('created_at', { ascending: false }),
      ]);
      if (objRes.data) setObjectives(objRes.data);
      if (decRes.data) setDecisions(decRes.data);
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const globalProgress = computeGlobalProgress(objectives);
  const onTrack = objectives.filter((o) => o.status === 'en_cours' || o.status === 'atteint').length;
  const atRisk = objectives.filter((o) => o.status === 'en_retard' || o.status === 'non_demarre').length;

  return (
    <div className="space-y-6">
      <ModuleCockpitHeader
        moduleId="plan_strategique"
        moduleLabel="Plan Stratégique 2026–2030"
        moduleIcon={<Target className="h-5 w-5 text-primary" />}
        moduleSummary={`${globalProgress}% avancement global · ${onTrack} en bonne voie · ${atRisk} à risque`}
      />
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary/90 to-primary p-6 text-primary-foreground shadow-lg">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/5" />
        <div className="absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-white/5" />
        <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="secondary" className="bg-white/20 text-primary-foreground border-white/30 text-xs">
                Horizon 2030
              </Badge>
            </div>
            <h1 className="text-2xl font-bold">Plan Stratégique 2026–2030</h1>
            <p className="mt-1 text-sm text-primary-foreground/80 italic">
              "Une Côte d'Ivoire où le numérique est accessible, abordable et utile pour tous"
            </p>
            <p className="mt-0.5 text-xs text-primary-foreground/60">
              Connecter chaque Ivoirien, bâtir une nation numérique
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className="text-4xl font-bold">{globalProgress}%</p>
              <p className="text-xs text-primary-foreground/70">Avancement global</p>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              <TrendingUp className="h-3.5 w-3.5" />
              +4% vs T3
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="piliers" className="space-y-4">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="piliers" className="gap-1.5">
            <Layers className="h-3.5 w-3.5" /> Piliers & Objectifs
          </TabsTrigger>
          <TabsTrigger value="cadre" className="gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" /> Cadre de Résultats
          </TabsTrigger>
          <TabsTrigger value="swot" className="gap-1.5">
            <Search className="h-3.5 w-3.5" /> SWOT / PESTEL
          </TabsTrigger>
          {decisions.length > 0 && (
            <TabsTrigger value="orientations" className="gap-1.5">
              <FileText className="h-3.5 w-3.5" /> Orientations
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="piliers">
          {/* Summary Counters */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 mb-5">
            {[
              { icon: Layers, label: 'Piliers Stratégiques', value: 4, color: 'text-primary' },
              { icon: Target, label: 'Objectifs', value: objectives.length, color: 'text-primary' },
              { icon: CheckCircle2, label: 'En bonne voie', value: onTrack, color: 'text-green-600' },
              { icon: AlertTriangle, label: 'À surveiller', value: atRisk, color: 'text-destructive' },
            ].map((c) => (
              <Card key={c.label} className="border">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className={cn('rounded-lg bg-muted p-2', c.color)}>
                    <c.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{c.value}</p>
                    <p className="text-xs text-muted-foreground">{c.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Axes Cards */}
          <div className="grid gap-5 lg:grid-cols-2">
            {AXES.map((axis) => {
              const axisObjectives = objectives.filter((o) => o.axis === axis.num);
              const axisProgress = computeGlobalProgress(axisObjectives);

              return (
                <Card key={axis.num} className={cn('border bg-gradient-to-br', axis.color)}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <span className="text-xl">{axis.icon}</span>
                        Pilier {axis.num} — {axis.label}
                      </CardTitle>
                      <Badge variant="outline" className="text-xs font-bold">
                        {axisProgress}%
                      </Badge>
                    </div>
                    <Progress value={axisProgress} className="mt-2 h-1.5" />
                  </CardHeader>
                  <CardContent className="space-y-3 pt-0">
                    {axisObjectives.map((obj) => {
                      const current = parseFloat(obj.current_value ?? '0');
                      const target = parseFloat(obj.target_2030 ?? '100');
                      const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
                      const st = STATUS_BADGE[obj.status] ?? STATUS_BADGE.non_demarre;

                      return (
                        <div key={obj.id} className="rounded-lg border bg-card p-3 shadow-sm">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                              <Target className="h-3.5 w-3.5 text-primary shrink-0" />
                              {obj.objective_label}
                            </p>
                            <Badge variant="outline" className={cn('text-xs shrink-0', st.className)}>
                              {st.label}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <Progress value={pct} className="h-1.5 flex-1" />
                            <span className="text-xs font-semibold text-muted-foreground w-10 text-right">
                              {Math.round(pct)}%
                            </span>
                          </div>
                          <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                            <span>Actuel : {obj.current_value ?? '—'}</span>
                            <span>Cible : {obj.target_2030 ?? '—'}</span>
                          </div>
                          {(obj.kpi_codes ?? []).length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {(obj.kpi_codes ?? []).map((code) => (
                                <Badge key={code} variant="outline" className="text-xs px-1.5 py-0">
                                  {code}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {axisObjectives.length === 0 && (
                      <p className="text-sm text-muted-foreground py-2">Aucun objectif défini.</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="cadre">
          <ResultsFrameworkTab />
        </TabsContent>

        <TabsContent value="swot">
          <SwotPestelTab />
        </TabsContent>

        {decisions.length > 0 && (
          <TabsContent value="orientations">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-foreground">
              <FileText className="h-5 w-5 text-primary" />
              Orientations ministérielles — Atelier du 26/02/2026
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {decisions.map((d) => (
                <Card key={d.id} className="border">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={cn('text-xs', PRIORITY_BADGE[d.priority ?? 'medium'])}>
                        {d.priority}
                      </Badge>
                      <span className="text-xs text-muted-foreground truncate">{d.strategic_axis}</span>
                      <Badge variant="outline" className="ml-auto text-xs">
                        {d.status === 'pending' ? 'En attente' : d.status === 'approved' ? 'Approuvé' : d.status}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium text-foreground">{d.problem}</p>
                    <p className="text-xs text-muted-foreground">{d.recommendation}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Échéance : {d.deadline}
                      </span>
                      <span>Responsable : {d.responsible_name}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
