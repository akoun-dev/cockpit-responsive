import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { X, Target, Wallet, Calendar, User, TrendingUp, AlertTriangle } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Objective {
  id: string;
  reference: string;
  name: string;
  description?: string | null;
  strategic_axis: string;
  responsible_direction: string;
  responsible_name?: string | null;
  priority?: string | null;
  current_value?: number | null;
  target_value?: number | null;
  unit?: string | null;
  weight?: number | null;
  budget_allocated?: number | null;
  budget_consumed?: number | null;
  year: number;
}

interface Props {
  objective: Objective;
  onClose: () => void;
}

export function PtaObjectifDetailPanel({ objective, onClose }: Props) {
  const rate = objective.target_value
    ? Math.round(((objective.current_value ?? 0) / objective.target_value) * 100)
    : 0;

  const budgetRate = objective.budget_allocated
    ? Math.round(((objective.budget_consumed ?? 0) / (objective.budget_allocated)) * 100)
    : 0;

  const alignment = rate - budgetRate;

  const { data: activities } = useQuery({
    queryKey: ['pta_activities_for', objective.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pta_activities')
        .select('*')
        .eq('objective_id', objective.id)
        .order('display_order');
      if (error) throw error;
      return data;
    },
  });

  const fmtBudget = (v: number | null | undefined) => {
    if (!v) return '—';
    if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mrd`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(0)} M`;
    return new Intl.NumberFormat('fr-FR').format(v);
  };

  const fmtDate = (d: string | null) => {
    if (!d) return '—';
    try { return format(new Date(d), 'dd/MM/yyyy', { locale: fr }); } catch { return d; }
  };

  const statusBadge = (s: string | null) => {
    const map: Record<string, { label: string; cls: string }> = {
      completed: { label: 'Terminé', cls: 'bg-emerald-500/10 text-emerald-700' },
      in_progress: { label: 'En cours', cls: 'bg-blue-500/10 text-blue-700' },
      delayed: { label: 'En retard', cls: 'bg-red-500/10 text-red-700' },
      not_started: { label: 'Non démarré', cls: 'bg-muted text-muted-foreground' },
    };
    const m = map[s ?? ''] ?? map.not_started;
    return <Badge variant="outline" className={m.cls}>{m.label}</Badge>;
  };

  const priorityBadge = (p?: string | null) => {
    if (p === 'high') return <Badge variant="outline" className="bg-red-500/10 text-red-700">Haute</Badge>;
    if (p === 'low') return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700">Basse</Badge>;
    return <Badge variant="outline" className="bg-amber-500/10 text-amber-700">Moyenne</Badge>;
  };

  const delayedCount = activities?.filter((a) => a.status === 'delayed').length ?? 0;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg border-l bg-background shadow-xl overflow-y-auto animate-in slide-in-from-right">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background/95 backdrop-blur px-4 py-3">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          <span className="font-semibold text-sm">{objective.reference}</span>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
      </div>

      <div className="p-4 space-y-5">
        {/* Title & description */}
        <div>
          <h3 className="text-lg font-semibold">{objective.name}</h3>
          {objective.description && <p className="mt-1 text-sm text-muted-foreground">{objective.description}</p>}
        </div>

        {/* Meta info */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Target className="h-3.5 w-3.5" /> Axe
          </div>
          <div className="font-medium">{objective.strategic_axis}</div>

          <div className="flex items-center gap-2 text-muted-foreground">
            <User className="h-3.5 w-3.5" /> Direction
          </div>
          <div className="font-medium">{objective.responsible_direction}</div>

          {objective.responsible_name && (
            <>
              <div className="flex items-center gap-2 text-muted-foreground">
                <User className="h-3.5 w-3.5" /> Responsable
              </div>
              <div className="font-medium">{objective.responsible_name}</div>
            </>
          )}

          <div className="flex items-center gap-2 text-muted-foreground">Priorité</div>
          <div>{priorityBadge(objective.priority)}</div>

          {objective.weight != null && (
            <>
              <div className="text-muted-foreground">Poids</div>
              <div className="font-medium">{objective.weight}%</div>
            </>
          )}
        </div>

        <Separator />

        {/* Progress */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Avancement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <Progress value={rate} className="flex-1 h-3" />
              <span className="text-lg font-bold">{rate}%</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Réalisé : {objective.current_value ?? 0} {objective.unit ?? ''}</span>
              <span>Cible : {objective.target_value ?? '—'} {objective.unit ?? ''}</span>
            </div>
          </CardContent>
        </Card>

        {/* Budget */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Wallet className="h-4 w-4" /> Budget
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <Progress value={budgetRate} className="flex-1 h-3" />
              <span className="text-lg font-bold">{budgetRate}%</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Consommé : {fmtBudget(objective.budget_consumed)}</span>
              <span>Alloué : {fmtBudget(objective.budget_allocated)}</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <TrendingUp className="h-3.5 w-3.5" />
              <span className={`text-xs font-medium ${Math.abs(alignment) <= 10 ? 'text-emerald-600' : alignment > 10 ? 'text-emerald-600' : 'text-destructive'}`}>
                Alignement : {alignment > 0 ? '+' : ''}{alignment}%
                {Math.abs(alignment) <= 10 ? ' (Bien aligné)' : alignment > 10 ? ' (Avancement > Budget)' : ' (Budget sur-exécuté)'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Separator />

        {/* Activities list */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-semibold">Activités ({activities?.length ?? 0})</h4>
            {delayedCount > 0 && (
              <Badge variant="outline" className="bg-destructive/10 text-destructive text-xs">
                <AlertTriangle className="mr-1 h-3 w-3" /> {delayedCount} en retard
              </Badge>
            )}
          </div>
          <div className="space-y-2">
            {(activities ?? []).map((a) => (
              <Card key={a.id} className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">{a.reference}</span>
                      {statusBadge(a.status)}
                    </div>
                    <p className="text-sm mt-1 truncate">{a.name}</p>
                  </div>
                  <span className="text-sm font-bold shrink-0">{a.progress ?? 0}%</span>
                </div>
                <Progress value={a.progress ?? 0} className="mt-2 h-1.5" />
                <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                  <span>T{a.quarter} · {a.responsible_name ?? '—'}</span>
                  <span>{fmtDate(a.planned_end_date)}</span>
                </div>
                {a.deliverables && (
                  <p className="text-xs text-muted-foreground mt-1 truncate">📋 {a.deliverables}</p>
                )}
              </Card>
            ))}
            {(!activities || activities.length === 0) && (
              <p className="text-sm text-muted-foreground text-center py-4">Aucune activité liée</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
