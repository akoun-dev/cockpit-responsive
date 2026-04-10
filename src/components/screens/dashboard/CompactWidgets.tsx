import { useAppStore } from '@/stores/useAppStore';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BrainCircuit, AlertTriangle, ListChecks, ArrowRight } from 'lucide-react';
import type { DashboardStats } from '@/hooks/useDashboardStats';

function WidgetShell({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl bg-muted/50 border border-border px-3 py-2.5 flex flex-col gap-1 ${className}`}>
      {children}
    </div>
  );
}

function GoBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mt-auto transition-colors">
      {label} <ArrowRight className="h-3 w-3" />
    </button>
  );
}

export function SutaBriefingCompact({ stats }: { stats: DashboardStats }) {
  const { setActiveScreen } = useAppStore();
  const status = stats.healthScore >= 70 ? 'Stable' : stats.healthScore >= 40 ? 'Sous tension' : 'Critique';
  const color = stats.healthScore >= 70 ? 'text-emerald-600 dark:text-emerald-400' : stats.healthScore >= 40 ? 'text-orange-600 dark:text-orange-400' : 'text-red-600 dark:text-red-400';

  return (
    <WidgetShell>
      <div className="flex items-center gap-1.5">
        <BrainCircuit className="h-3.5 w-3.5 text-primary" />
        <span className="text-xs font-semibold text-foreground/70">Brief SUTA</span>
      </div>
      <p className="text-xs text-muted-foreground leading-tight">
        Santé : <span className={`font-bold ${color}`}>{Math.round(stats.healthScore)}/100 — {status}</span>
      </p>
      <p className="text-xs text-muted-foreground leading-tight truncate">
        {stats.risquesCritiques > 0
          ? `⚠ ${stats.risquesCritiques} risque(s) critique(s) actif(s)`
          : stats.projectsEnRetard > 0
            ? `⚠ ${stats.projectsEnRetard} projet(s) en retard`
            : '✓ Aucune alerte majeure'}
      </p>
      <GoBtn label="Lire le brief" onClick={() => setActiveScreen('analyse_suta')} />
    </WidgetShell>
  );
}

export function AiRecommendationsCompact({ stats }: { stats: DashboardStats }) {
  const { setActiveScreen } = useAppStore();
  const tips: string[] = [];
  if (stats.budgetExecution < 20) tips.push('Accélérer l\'exécution budgétaire');
  if (stats.projectsEnRetard > 2) tips.push('Replanifier les projets critiques');
  if (stats.risquesCritiques > 0) tips.push('Traiter les risques critiques');
  if (tips.length === 0) tips.push('Performance globale satisfaisante');

  return (
    <WidgetShell>
      <div className="flex items-center gap-1.5">
        <AlertTriangle className="h-3.5 w-3.5 text-secondary" />
        <span className="text-xs font-semibold text-foreground/70">Recommandations IA</span>
      </div>
      {tips.slice(0, 2).map((t, i) => (
        <p key={i} className="text-xs text-muted-foreground leading-tight truncate">• {t}</p>
      ))}
      <GoBtn label="Voir tout" onClick={() => setActiveScreen('analyse_suta')} />
    </WidgetShell>
  );
}

export function PendingDecisionsCompact() {
  const { setActiveScreen } = useAppStore();
  const { data } = useQuery({
    queryKey: ['decisions-compact'],
    queryFn: async () => {
      const { count } = await supabase
        .from('pending_decisions')
        .select('id', { count: 'exact', head: true })
        .in('status', ['pending', 'submitted']);
      return count ?? 0;
    },
    staleTime: 60_000,
  });

  return (
    <WidgetShell>
      <div className="flex items-center gap-1.5">
        <ListChecks className="h-3.5 w-3.5 text-secondary" />
        <span className="text-xs font-semibold text-foreground/70">Décisions</span>
      </div>
      <p className="text-lg font-extrabold text-foreground leading-tight">{data ?? '–'}</p>
      <p className="text-xs text-muted-foreground">en attente d'arbitrage</p>
      <GoBtn label="Voir tout" onClick={() => setActiveScreen('actions_dg')} />
    </WidgetShell>
  );
}
