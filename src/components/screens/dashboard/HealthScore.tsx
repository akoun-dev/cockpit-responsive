import { useDashboardStats } from '@/hooks/useDashboardStats';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Activity } from 'lucide-react';

function scoreColor(score: number) {
  if (score >= 70) return 'text-primary';
  if (score >= 40) return 'text-[hsl(var(--ansut-warning))]';
  return 'text-destructive';
}

function progressColor(score: number) {
  if (score >= 70) return 'bg-primary';
  if (score >= 40) return 'bg-[hsl(var(--ansut-warning))]';
  return 'bg-destructive';
}

function scoreLabel(score: number) {
  if (score >= 70) return 'Bon';
  if (score >= 40) return 'Moyen';
  return 'Critique';
}

function Dimension({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className={cn('font-medium', scoreColor(value))}>{value.toFixed(0)}%</span>
      </div>
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className={cn('h-full rounded-full transition-all duration-500', progressColor(value))}
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>
    </div>
  );
}

export function HealthScore() {
  const { data: stats, isLoading } = useDashboardStats();

  if (isLoading || !stats) {
    return (
      <Card>
        <div className="px-5 py-3"><Skeleton className="h-5 w-32" /></div>
        <CardContent><Skeleton className="mx-auto h-20 w-20 rounded-full" /></CardContent>
      </Card>
    );
  }

  const { healthScore, budgetExecution, ptaAvancement } = stats;
  const risqueScore = stats.risquesTotal > 0
    ? Math.max(0, 100 - (stats.risquesCritiques / stats.risquesTotal) * 100)
    : 100;
  const projetScore = stats.projectsTotal > 0
    ? (stats.projectsEnCours / stats.projectsTotal) * 100
    : 0;

  return (
    <Card className="overflow-hidden">
      <div
        className="px-5 py-3"
        style={{ background: 'var(--gradient-kpi-hero)' }}
      >
        <CardTitle className="flex items-center gap-2 text-sm text-white">
          <Activity className="h-4 w-4" />
          Health Score
        </CardTitle>
      </div>
      <CardContent className="space-y-4 pt-4">
        <div className="flex flex-col items-center">
          <div className={cn('text-4xl font-bold', scoreColor(healthScore))}>
            {healthScore.toFixed(0)}
          </div>
          <span className="text-xs text-muted-foreground">/ 100 — {scoreLabel(healthScore)}</span>
        </div>
        <div className="space-y-2">
          <Dimension label="Budget" value={budgetExecution} />
          <Dimension label="PTA" value={ptaAvancement} />
          <Dimension label="Risques" value={risqueScore} />
          <Dimension label="Projets" value={projetScore} />
        </div>
      </CardContent>
    </Card>
  );
}
