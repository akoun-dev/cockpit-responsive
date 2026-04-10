import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { RefreshCw, Database, Circle } from 'lucide-react';
import { differenceInHours, differenceInDays, formatDistanceToNow, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { toast } from 'sonner';

type FreshnessLevel = 'fresh' | 'stale' | 'critical';

function getFreshness(lastDate: string | null): { level: FreshnessLevel; label: string } {
  if (!lastDate) return { level: 'critical', label: 'jamais sync' };
  const date = parseISO(lastDate);

  const hours = differenceInHours(new Date(), date);
  const days = differenceInDays(new Date(), date);

  if (hours < 24) return { level: 'fresh', label: formatDistanceToNow(date, { addSuffix: true, locale: fr }) };
  if (days <= 7) return { level: 'stale', label: `il y a ${days}j` };
  return { level: 'critical', label: `il y a ${days}j` };
}

const levelStyles: Record<FreshnessLevel, string> = {
  fresh: 'text-[hsl(var(--ansut-success))]',
  stale: 'text-[hsl(var(--ansut-warning))]',
  critical: 'text-destructive',
};

const dotStyles: Record<FreshnessLevel, string> = {
  fresh: 'fill-[hsl(var(--ansut-success))] text-[hsl(var(--ansut-success))]',
  stale: 'fill-[hsl(var(--ansut-warning))] text-[hsl(var(--ansut-warning))]',
  critical: 'fill-destructive text-destructive',
};

const blocLabels: Record<string, string> = {
  finance: 'Finance',
  rh: 'RH',
  projets: 'Projets',
  p2p: 'P2P',
  pta: 'PTA',
  risques: 'Risques',
  cartographie: 'Cartographie',
  operationnel: 'Opérationnel',
  general: 'Général',
};

export function DataFreshnessWidget() {
  const [refreshing, setRefreshing] = useState(false);

  const { data: sources, refetch } = useQuery({
    queryKey: ['data-freshness-sources'],
    queryFn: async () => {
      const { data } = await supabase
        .from('data_sources')
        .select('id, name, type, bloc, status, last_verified_at, updated_at')
        .eq('status', 'active')
        .order('bloc');
      return data ?? [];
    },
    staleTime: 60_000,
  });

  const items = (sources ?? []).map((s) => {
    const dateStr = s.last_verified_at ?? s.updated_at;
    const freshness = getFreshness(dateStr);
    return { ...s, freshness, blocLabel: blocLabels[s.bloc] ?? s.bloc };
  });

  const freshCount = items.filter((i) => i.freshness.level === 'fresh').length;
  const score = items.length > 0 ? Math.round((freshCount / items.length) * 100) : 0;

  const handleRefreshAll = async () => {
    setRefreshing(true);
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('data_sources')
      .update({ last_verified_at: now, updated_at: now })
      .eq('status', 'active');
    if (error) {
      toast.error('Erreur lors de la mise à jour');
    } else {
      toast.success('Toutes les sources ont été marquées comme vérifiées');
      refetch();
    }
    setRefreshing(false);
  };

  if (!sources || sources.length === 0) return null;

  return (
    <Card className="border-border/40 bg-card/80 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            Fraîcheur des Données
          </CardTitle>
          <Badge variant="outline" className={cn(
            'text-xs rounded-full',
            score >= 70 ? 'border-[hsl(var(--ansut-success)/.3)] text-[hsl(var(--ansut-success))]' :
            score >= 40 ? 'border-[hsl(var(--ansut-warning)/.3)] text-[hsl(var(--ansut-warning))]' :
            'border-destructive/30 text-destructive'
          )}>
            {score}% à jour
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Source list */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2 min-w-0">
                <Circle className={cn('h-2.5 w-2.5 shrink-0', dotStyles[item.freshness.level])} />
                <span className="text-sm text-foreground truncate">
                  {item.blocLabel}
                  <span className="text-muted-foreground text-xs ml-1">({item.type})</span>
                </span>
              </div>
              <span className={cn('text-xs font-medium shrink-0 ml-2', levelStyles[item.freshness.level])}>
                {item.freshness.label}
              </span>
            </div>
          ))}
        </div>

        {/* Score bar + refresh */}
        <div className="flex items-center gap-3 pt-1">
          <div className="flex-1 space-y-1">
            <Progress value={score} className="h-2" />
          </div>
          <Button
            variant="outline"
            size="sm"
            className="text-xs gap-1.5 shrink-0"
            onClick={handleRefreshAll}
            disabled={refreshing}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
            Actualiser
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
