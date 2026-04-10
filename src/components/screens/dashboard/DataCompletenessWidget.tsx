import { useAppStore } from '@/stores/useAppStore';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Database, ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface TableCheck {
  name: string;
  label: string;
  count: number;
  minExpected: number;
}

const TABLES_TO_CHECK: { name: string; label: string; minExpected: number }[] = [
  { name: 'kpi_values', label: 'KPIs', minExpected: 10 },
  { name: 'budget_lines', label: 'Budget', minExpected: 5 },
  { name: 'direction_budgets', label: 'Budgets directions', minExpected: 3 },
  { name: 'projects', label: 'Projets', minExpected: 3 },
  { name: 'employees', label: 'Employés', minExpected: 10 },
  { name: 'p2p_timeline', label: 'P2P', minExpected: 3 },
  { name: 'governance_calendar', label: 'Calendrier gouv.', minExpected: 1 },
  { name: 'audit_missions', label: 'Audit', minExpected: 1 },
  { name: 'operational_indicators', label: 'Indicateurs opé.', minExpected: 5 },
  { name: 'governance_ratios', label: 'Ratios gouv.', minExpected: 3 },
  { name: 'pending_decisions', label: 'Décisions', minExpected: 1 },
  { name: 'hr_training', label: 'Formations', minExpected: 1 },
];

async function fetchTableCounts(): Promise<TableCheck[]> {
  const results = await Promise.all(
    TABLES_TO_CHECK.map(async (t) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { count } = await (supabase.from as any)(t.name)
        .select('id', { count: 'exact', head: true });
      return { ...t, count: count ?? 0 };
    })
  );
  return results;
}

function getStatus(count: number, minExpected: number) {
  if (count === 0) return 'empty';
  if (count < minExpected) return 'partial';
  return 'complete';
}

export function DataCompletenessWidget() {
  const { setActiveScreen } = useAppStore();
  const { data: tables } = useQuery({
    queryKey: ['data-completeness'],
    queryFn: fetchTableCounts,
    staleTime: 120_000,
  });

  if (!tables) {
    return (
      <div className="rounded-xl bg-muted/50 border border-border px-3 py-2.5 flex flex-col gap-1">
        <div className="flex items-center gap-1.5">
          <Database className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-semibold text-foreground/70">Complétude</span>
        </div>
        <div className="h-4 w-16 rounded bg-muted animate-pulse" />
      </div>
    );
  }

  const complete = tables.filter(t => getStatus(t.count, t.minExpected) === 'complete').length;
  const empty = tables.filter(t => t.count === 0);
  const partial = tables.filter(t => getStatus(t.count, t.minExpected) === 'partial');
  const issues = [...empty, ...partial].slice(0, 3);
  const score = Math.round((complete / tables.length) * 100);
  const color = score >= 80 ? 'text-emerald-600 dark:text-emerald-400' : score >= 50 ? 'text-orange-600 dark:text-orange-400' : 'text-red-600 dark:text-red-400';

  return (
    <div className="rounded-xl bg-muted/50 border border-border px-3 py-2.5 flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <Database className="h-3.5 w-3.5 text-primary" />
        <span className="text-xs font-semibold text-foreground/70">Complétude données</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className={cn('text-lg font-extrabold leading-tight', color)}>
          {complete}/{tables.length}
        </span>
        <span className="text-xs text-muted-foreground">tables</span>
        {empty.length > 0 ? (
          <AlertTriangle className="h-3 w-3 text-red-500 ml-auto" />
        ) : (
          <CheckCircle2 className="h-3 w-3 text-emerald-500 ml-auto" />
        )}
      </div>
      <Progress value={score} className="h-1 bg-muted [&>div]:transition-all" />
      {issues.length > 0 && (
        <div className="space-y-0.5">
          {issues.map(t => (
            <p key={t.name} className="text-xs text-muted-foreground leading-tight truncate">
              <span className={t.count === 0 ? 'text-red-500' : 'text-orange-500'}>•</span> {t.label}
              {t.count === 0 ? ' — vide' : ` — ${t.count}/${t.minExpected}`}
            </p>
          ))}
        </div>
      )}
      <button
        onClick={() => setActiveScreen('data_hub')}
        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mt-auto transition-colors"
      >
        Gérer <ArrowRight className="h-3 w-3" />
      </button>
    </div>
  );
}
