import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck } from 'lucide-react';
import { differenceInHours, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

export function DataConfidenceBadge() {
  const { data: lastSync } = useQuery({
    queryKey: ['data-confidence-global'],
    queryFn: async () => {
      const { data } = await supabase
        .from('d365_sync_history')
        .select('completed_at, status')
        .eq('status', 'success')
        .order('completed_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
    staleTime: 60_000,
  });

  const hoursAgo = lastSync?.completed_at
    ? differenceInHours(new Date(), parseISO(lastSync.completed_at))
    : null;

  let label = 'Données fiables';
  let colorCls = 'bg-primary/10 text-primary border-primary/20';

  if (hoursAgo === null || hoursAgo > 24) {
    label = 'Données indicatives';
    colorCls = 'bg-[hsl(var(--ansut-warning)/.15)] text-[hsl(var(--ansut-warning))] border-[hsl(var(--ansut-warning)/.3)]';
  } else if (hoursAgo > 6) {
    label = `Indicatif (${hoursAgo}h)`;
  }

  return (
    <Badge variant="outline" className={cn('text-xs rounded-full', colorCls)}>
      <ShieldCheck className="h-2.5 w-2.5 mr-1" />
      {label}
    </Badge>
  );
}
