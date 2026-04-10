import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { DecisionDetailDialog } from '@/components/screens/DecisionDetailDialog';
import type { Tables } from '@/integrations/supabase/types';

type Decision = Tables<'pending_decisions'>;

const PRIORITY_STYLES: Record<string, { chip: string; label: string }> = {
  high: { chip: 'bg-signal-critical/10 text-signal-critical border-signal-critical/20', label: 'Haute' },
  medium: { chip: 'bg-signal-warning/10 text-signal-warning border-signal-warning/20', label: 'Moyenne' },
  low: { chip: 'bg-signal-stable/10 text-signal-stable border-signal-stable/20', label: 'Basse' },
};

export function DecisionQueue() {
  const { user, setActiveScreen } = useAppStore();
  const canAct = user && ['admin', 'pmo', 'dg'].includes(user.role);
  const [selected, setSelected] = useState<Decision | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['decision-queue'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pending_decisions')
        .select('*')
        .in('status', ['pending', 'submitted'])
        .order('created_at', { ascending: false })
        .limit(5);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });

  const { data: totalCount } = useQuery({
    queryKey: ['decision-queue-count'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('pending_decisions')
        .select('id', { count: 'exact', head: true })
        .in('status', ['pending', 'submitted']);
      if (error) throw error;
      return count ?? 0;
    },
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="rounded-xl border bg-card p-4 space-y-3">
        <Skeleton className="h-5 w-48" />
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-full rounded-lg" />)}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-5">
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-signal-ok" />
          Aucune décision en attente
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl border bg-card overflow-hidden card-elevated">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/30">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent" />
            Décisions Prioritaires
          </h3>
          <Badge variant="outline" className="text-xs rounded-full">
            {totalCount ?? data.length} en attente
          </Badge>
        </div>

        {/* Decision list */}
        <div className="divide-y">
          {data.map((d) => {
            const priority = PRIORITY_STYLES[d.priority ?? 'medium'] ?? PRIORITY_STYLES.medium;
            return (
              <button
                key={d.id}
                onClick={() => { setSelected(d); setDialogOpen(true); }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/30 transition-colors group"
              >
                {/* Priority chip */}
                <Badge variant="outline" className={cn('text-xs rounded-full shrink-0 border', priority.chip)}>
                  {priority.label}
                </Badge>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{d.problem}</p>
                  <p className="text-xs text-muted-foreground truncate">{d.recommendation}</p>
                </div>

                {/* Action */}
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground/0 group-hover:text-muted-foreground transition-all" />
              </button>
            );
          })}
        </div>

        {/* Footer */}
        {(totalCount ?? 0) > data.length && (
          <div className="border-t px-4 py-2">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-xs text-muted-foreground"
              onClick={() => setActiveScreen('historique_decisions')}
            >
              Voir toutes les décisions <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
        )}
      </div>

      <DecisionDetailDialog
        decision={selected}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onStatusChange={() => {}}
      />
    </>
  );
}
