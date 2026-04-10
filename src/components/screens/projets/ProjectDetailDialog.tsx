import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { CalendarDays, User, Building2, Target, TrendingUp, Banknote, CheckCircle2, Circle, Clock } from 'lucide-react';
import { DIRECTION_MAP } from '@/lib/constants';

interface Project {
  id: string;
  code: string | null;
  name: string;
  description: string | null;
  direction: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  budget: number | null;
  budget_consumed: number | null;
  progress: number | null;
  manager: string | null;
  risk_level: string | null;
  priority: string | null;
  programme?: { code: string; name: string } | null;
}

interface Milestone {
  id: string;
  code: string | null;
  label: string;
  due_date: string | null;
  status: string;
}

const RISK_COLORS: Record<string, string> = {
  low: 'bg-green-500/10 text-green-700',
  medium: 'bg-slate-500/10 text-slate-700',
  high: 'bg-red-400/10 text-red-600',
  critical: 'bg-destructive/10 text-destructive',
};

const RISK_LABELS: Record<string, string> = {
  low: 'Faible', medium: 'Moyen', high: 'Élevé', critical: 'Critique',
};

const STATUS_LABELS: Record<string, string> = {
  en_cours: 'En cours', termine: 'Terminé', planifie: 'Planifié', suspendu: 'Suspendu',
};

const STATUS_COLORS: Record<string, string> = {
  en_cours: 'bg-blue-500/10 text-blue-700',
  termine: 'bg-green-500/10 text-green-700',
  planifie: 'bg-muted text-muted-foreground',
  suspendu: 'bg-slate-500/10 text-slate-700',
};

const MILESTONE_ICON: Record<string, React.ReactNode> = {
  termine: <CheckCircle2 className="h-4 w-4 text-green-600" />,
  en_cours: <Clock className="h-4 w-4 text-blue-600" />,
  a_faire: <Circle className="h-4 w-4 text-muted-foreground" />,
};

function fmt(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} Mrd`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(0)} M`;
  return n.toLocaleString('fr-FR');
}

function computeHealth(p: Project): number {
  const prog = p.progress ?? 0;
  const budgetExec = p.budget && p.budget > 0 ? ((p.budget_consumed ?? 0) / p.budget) * 100 : 0;
  let calendarRespect = 100;
  if (p.start_date && p.end_date) {
    const totalDays = (new Date(p.end_date).getTime() - new Date(p.start_date).getTime()) / 86400000;
    const elapsed = (Date.now() - new Date(p.start_date).getTime()) / 86400000;
    const expectedProg = totalDays > 0 ? Math.min(100, (elapsed / totalDays) * 100) : 0;
    const variance = Math.abs(prog - expectedProg);
    calendarRespect = Math.max(0, 100 - variance);
  }
  return Math.round((prog * 0.4 + budgetExec * 0.4 + calendarRespect * 0.2) * 10) / 10;
}

function healthColor(h: number): string {
  if (h >= 80) return 'text-green-600';
  if (h >= 60) return 'text-slate-600';
  if (h >= 40) return 'text-slate-500';
  return 'text-destructive';
}

export function ProjectDetailDialog({
  project,
  milestones,
  open,
  onOpenChange,
}: {
  project: Project | null;
  milestones: Milestone[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!project) return null;

  const budget = project.budget ?? 0;
  const consumed = project.budget_consumed ?? 0;
  const remaining = budget - consumed;
  const execRate = budget > 0 ? Math.round((consumed / budget) * 100) : 0;
  const health = computeHealth(project);
  const projMilestones = milestones.filter((m) => m.id); // all passed milestones are for this project

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <span className="text-muted-foreground font-mono text-sm">{project.code}</span>
            <span>{project.name}</span>
          </DialogTitle>
        </DialogHeader>

        {/* Status & Risk badges */}
        <div className="flex flex-wrap gap-2">
          <Badge className={STATUS_COLORS[project.status] ?? ''}>{STATUS_LABELS[project.status] ?? project.status}</Badge>
          <Badge className={RISK_COLORS[project.risk_level ?? 'low'] ?? ''}>Risque {RISK_LABELS[project.risk_level ?? 'low']}</Badge>
          <Badge variant="outline" className={healthColor(health)}>
            Santé : {health}%
          </Badge>
        </div>

        {/* General info */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Building2 className="h-4 w-4" />
            <span>Programme : <span className="text-foreground font-medium">{project.programme?.name ?? '—'}</span></span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Target className="h-4 w-4" />
            <span>Direction : <span className="text-foreground font-medium">{DIRECTION_MAP[project.direction ?? ''] ?? project.direction ?? '—'}</span></span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <User className="h-4 w-4" />
            <span>Responsable : <span className="text-foreground font-medium">{project.manager ?? '—'}</span></span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <CalendarDays className="h-4 w-4" />
            <span>{project.start_date ?? '—'} → {project.end_date ?? '—'}</span>
          </div>
        </div>

        {/* Progress */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1 text-muted-foreground"><TrendingUp className="h-4 w-4" /> Avancement</span>
            <span className="font-bold">{project.progress ?? 0}%</span>
          </div>
          <Progress value={project.progress ?? 0} className="h-2.5" />
        </div>

        <Separator />

        {/* Budget */}
        <div className="space-y-2">
          <h4 className="font-semibold text-sm flex items-center gap-1"><Banknote className="h-4 w-4" /> Budget</h4>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground text-xs">Alloué</p>
              <p className="font-bold">{fmt(budget)} FCFA</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Consommé</p>
              <p className="font-bold">{fmt(consumed)} FCFA</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Restant</p>
              <p className="font-bold">{fmt(remaining)} FCFA</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Progress value={execRate} className="h-2 flex-1" />
            <span className="text-xs font-medium text-muted-foreground w-10">{execRate}%</span>
          </div>
        </div>

        <Separator />

        {/* Milestones */}
        <div className="space-y-2">
          <h4 className="font-semibold text-sm">Jalons ({projMilestones.length})</h4>
          {projMilestones.length === 0 ? (
            <p className="text-xs text-muted-foreground">Aucun jalon défini.</p>
          ) : (
            <div className="space-y-1.5">
              {projMilestones.map((m) => (
                <div key={m.id} className="flex items-center gap-2 text-sm">
                  {MILESTONE_ICON[m.status] ?? <Circle className="h-4 w-4" />}
                  {m.code && <span className="text-xs font-mono text-muted-foreground">{m.code}</span>}
                  <span className="flex-1">{m.label}</span>
                  <span className="text-xs text-muted-foreground">{m.due_date ?? '—'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
