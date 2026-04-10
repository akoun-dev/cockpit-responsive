import { useDashboardStats } from '@/hooks/useDashboardStats';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp, Clock, FileText } from 'lucide-react';

function formatAmount(v: number) {
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mds`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)} M`;
  return v.toLocaleString('fr-FR');
}

export function KpiSummaryCards() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats();

  const { data: p2pData, isLoading: p2pLoading } = useQuery({
    queryKey: ['p2p-summary-kpis'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('p2p_timeline')
        .select('amount, current_step, start_date, actual_end_date, status')
        .limit(500);
      if (error) throw error;

      const items = data ?? [];
      // Montant bloqué at SF step
      const blockedAtSF = items
        .filter((p) => p.current_step === 'SF' && p.status !== 'completed')
        .reduce((sum, p) => sum + (p.amount ?? 0), 0);

      // Average delay in days
      let totalDays = 0;
      let countWithDates = 0;
      items.forEach((p) => {
        if (p.start_date) {
          const end = p.actual_end_date ? new Date(p.actual_end_date) : new Date();
          const start = new Date(p.start_date);
          const days = Math.round((end.getTime() - start.getTime()) / 86400000);
          if (days > 0) { totalDays += days; countWithDates++; }
        }
      });
      const avgDays = countWithDates > 0 ? Math.round(totalDays / countWithDates) : 0;

      const sfCount = items.filter((p) => p.current_step === 'SF').length;

      return { blockedAtSF, avgDays, sfCount };
    },
    staleTime: 60_000,
  });

  if (statsLoading || p2pLoading) {
    return (
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
    );
  }

  const blocked = p2pData?.blockedAtSF ?? 0;
  const avgDays = p2pData?.avgDays ?? 0;
  const sfCount = p2pData?.sfCount ?? 0;
  const execRate = stats?.budgetExecution ?? 0;

  return (
    <div className="grid grid-cols-2 gap-4">
      {/* Montant bloqué */}
      <div className="rounded-xl border bg-blue-50/60 dark:bg-blue-950/20 p-5 space-y-1">
        <div className="flex items-center justify-between">
          <FileText className="h-5 w-5 text-primary/60" />
          <span className="flex items-center gap-1 text-xs text-[hsl(var(--secondary))] font-medium">
            <TrendingUp className="h-3 w-3" />
            {execRate.toFixed(1)}%
          </span>
        </div>
        <p className="text-3xl font-bold text-foreground">
          {formatAmount(blocked)} <span className="text-base font-normal text-muted-foreground">XOF</span>
        </p>
        <p className="text-xs text-muted-foreground">Montant bloqué SF</p>
      </div>

      {/* Délai moyen */}
      <div className="rounded-xl border bg-[hsl(var(--secondary)/.06)] p-5 space-y-1">
        <div className="flex items-center justify-between">
          <Clock className="h-5 w-5 text-[hsl(var(--secondary)/.6)]" />
          <span className="text-xs text-muted-foreground font-medium">{sfCount} dossiers</span>
        </div>
        <p className="text-3xl font-bold text-foreground">
          {avgDays} <span className="text-base font-normal text-muted-foreground">jours</span>
        </p>
        <p className="text-xs text-muted-foreground">Délai moyen</p>
      </div>
    </div>
  );
}
