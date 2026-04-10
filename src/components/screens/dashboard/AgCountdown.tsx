import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Calendar } from 'lucide-react';
import { differenceInDays, format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';

export function AgCountdown() {
  const { data: event, isLoading } = useQuery({
    queryKey: ['next-ag'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('governance_calendar')
        .select('*')
        .eq('event_type', 'AG')
        .gte('due_date', today)
        .order('due_date', { ascending: true })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <Card>
        <div className="px-5 py-3"><Skeleton className="h-5 w-40" /></div>
        <CardContent><Skeleton className="h-24 w-full" /></CardContent>
      </Card>
    );
  }

  if (!event) {
    return (
      <Card className="overflow-hidden">
        <div
          className="px-5 py-3"
          style={{ background: 'var(--gradient-gouvernance)' }}
        >
          <CardTitle className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-purple-700" />
            Prochaine AG
          </CardTitle>
        </div>
        <CardContent className="pt-4">
          <p className="text-sm text-muted-foreground">Aucune AG planifiée</p>
        </CardContent>
      </Card>
    );
  }

  const dueDate = parseISO(event.due_date);
  const today = new Date();
  const daysLeft = differenceInDays(dueDate, today);
  const totalSpan = 90;
  const progressPct = Math.max(0, Math.min(100, ((totalSpan - daysLeft) / totalSpan) * 100));

  const docsRequired = event.documents_required?.split(',').map((s: string) => s.trim()).filter(Boolean) ?? [];
  const docsSubmitted = event.documents_submitted?.split(',').map((s: string) => s.trim()).filter(Boolean) ?? [];
  const docsComplete = docsRequired.length > 0 && docsSubmitted.length >= docsRequired.length;

  const urgencyColor = daysLeft <= 7
    ? 'text-destructive'
    : daysLeft <= 30
      ? 'text-amber-500'
      : 'text-emerald-600 dark:text-emerald-400';

  return (
    <Card className="overflow-hidden">
      <div
        className="px-5 py-3"
        style={{ background: 'var(--gradient-gouvernance)' }}
      >
        <CardTitle className="flex items-center gap-2 text-sm">
          <Calendar className="h-4 w-4 text-purple-700" />
          Prochaine AG
        </CardTitle>
      </div>
      <CardContent className="space-y-3 pt-4">
        <div className="flex items-baseline gap-2">
          <span className={cn('text-4xl font-bold', urgencyColor)}>
            J-{Math.max(0, daysLeft)}
          </span>
          <span className="text-xs text-muted-foreground">
            {format(dueDate, 'dd MMM yyyy', { locale: fr })}
          </span>
        </div>
        <Progress value={progressPct} className="h-2" />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Documents :</span>
          <Badge
            variant={docsComplete ? 'default' : 'outline'}
            className="text-xs"
          >
            {docsSubmitted.length}/{docsRequired.length || '?'}
          </Badge>
        </div>
        <Badge variant="outline" className="text-xs">
          {event.status ?? 'pending'}
        </Badge>
      </CardContent>
    </Card>
  );
}
