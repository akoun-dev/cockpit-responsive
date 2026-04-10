import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { X, Calendar, Wallet, FileText, StickyNote, User } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Activity {
  id: string;
  reference: string;
  name: string;
  description?: string | null;
  quarter: number;
  status?: string | null;
  progress?: number | null;
  responsible_name?: string | null;
  planned_start_date?: string | null;
  planned_end_date?: string | null;
  actual_start_date?: string | null;
  actual_end_date?: string | null;
  budget_allocated?: number | null;
  budget_consumed?: number | null;
  deliverables?: string | null;
  notes?: string | null;
  objective_ref?: string;
  objective_name?: string;
}

interface Props {
  activity: Activity;
  onClose: () => void;
}

export function PtaActivityDetailPanel({ activity, onClose }: Props) {
  const fmtDate = (d: string | null | undefined) => {
    if (!d) return '—';
    try { return format(new Date(d), 'dd MMM yyyy', { locale: fr }); } catch { return d; }
  };

  const fmtBudget = (v: number | null | undefined) => {
    if (!v) return '—';
    if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mrd`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(0)} M`;
    return new Intl.NumberFormat('fr-FR').format(v);
  };

  const budgetRate = activity.budget_allocated
    ? Math.round(((activity.budget_consumed ?? 0) / activity.budget_allocated) * 100)
    : 0;

  const statusMap: Record<string, { label: string; cls: string }> = {
    completed: { label: 'Terminé', cls: 'bg-emerald-500/10 text-emerald-700' },
    in_progress: { label: 'En cours', cls: 'bg-blue-500/10 text-blue-700' },
    delayed: { label: 'En retard', cls: 'bg-red-500/10 text-red-700' },
    not_started: { label: 'Non démarré', cls: 'bg-muted text-muted-foreground' },
  };
  const st = statusMap[activity.status ?? ''] ?? statusMap.not_started;

  // Days remaining
  const daysRemaining = activity.planned_end_date
    ? differenceInDays(new Date(activity.planned_end_date), new Date())
    : null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l bg-background shadow-xl overflow-y-auto animate-in slide-in-from-right">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-background/95 backdrop-blur px-4 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          <span className="font-semibold text-sm">{activity.reference}</span>
          <Badge variant="outline" className={st.cls}>{st.label}</Badge>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
      </div>

      <div className="p-4 space-y-5">
        <div>
          <h3 className="text-lg font-semibold">{activity.name}</h3>
          {activity.description && <p className="mt-1 text-sm text-muted-foreground">{activity.description}</p>}
          {activity.objective_ref && (
            <p className="mt-1 text-xs text-muted-foreground">
              Objectif : <span className="font-mono">{activity.objective_ref}</span> — {activity.objective_name}
            </p>
          )}
        </div>

        {/* Progress */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Avancement</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Progress value={activity.progress ?? 0} className="flex-1 h-3" />
              <span className="text-lg font-bold">{activity.progress ?? 0}%</span>
            </div>
          </CardContent>
        </Card>

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" /> Trimestre
          </div>
          <div className="font-medium">T{activity.quarter}</div>

          <div className="flex items-center gap-2 text-muted-foreground">
            <User className="h-3.5 w-3.5" /> Responsable
          </div>
          <div className="font-medium">{activity.responsible_name ?? '—'}</div>

          {daysRemaining != null && (
            <>
              <div className="text-muted-foreground">Délai restant</div>
              <div className={`font-medium ${daysRemaining < 0 ? 'text-destructive' : daysRemaining < 30 ? 'text-amber-600' : 'text-emerald-600'}`}>
                {daysRemaining < 0 ? `${Math.abs(daysRemaining)}j de retard` : `${daysRemaining}j`}
              </div>
            </>
          )}
        </div>

        <Separator />

        {/* Dates */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Calendar className="h-4 w-4" /> Calendrier
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Début prévu</p>
                <p className="font-medium">{fmtDate(activity.planned_start_date)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Fin prévue</p>
                <p className="font-medium">{fmtDate(activity.planned_end_date)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Début réel</p>
                <p className="font-medium">{fmtDate(activity.actual_start_date)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Fin réelle</p>
                <p className="font-medium">{fmtDate(activity.actual_end_date)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Budget */}
        {(activity.budget_allocated ?? 0) > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Wallet className="h-4 w-4" /> Budget
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-3">
                <Progress value={budgetRate} className="flex-1 h-2" />
                <span className="text-sm font-bold">{budgetRate}%</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Consommé : {fmtBudget(activity.budget_consumed)}</span>
                <span>Alloué : {fmtBudget(activity.budget_allocated)}</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Deliverables */}
        {activity.deliverables && (
          <>
            <Separator />
            <div>
              <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4" /> Livrables
              </h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{activity.deliverables}</p>
            </div>
          </>
        )}

        {/* Notes */}
        {activity.notes && (
          <>
            <Separator />
            <div>
              <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                <StickyNote className="h-4 w-4" /> Notes
              </h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{activity.notes}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
