import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { Calendar, Database, Circle, TrendingUp, TrendingDown, Minus, Download } from 'lucide-react';
import { differenceInDays, differenceInHours, parseISO, format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import type { DashboardStats } from '@/hooks/useDashboardStats';

/* ─── 1. Pending Decisions Header Badge ─── */
export function PendingDecisionsBadge() {
  const { setActiveScreen } = useAppStore();
  const { data: count } = useQuery({
    queryKey: ['pending-decisions-header-badge'],
    queryFn: async () => {
      const { count } = await supabase.from('pending_decisions').select('id', { count: 'exact', head: true }).in('status', ['pending', 'submitted']);
      return count ?? 0;
    },
    staleTime: 60_000,
  });

  if (!count) return null;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => setActiveScreen('actions_dg')}
            className="relative flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 border border-white/20 text-white text-xs font-semibold hover:bg-white/25 transition-colors"
          >
            {count} décision{count > 1 ? 's' : ''}
            <span className="h-2 w-2 rounded-full bg-red-400 animate-pulse" />
          </button>
        </TooltipTrigger>
        <TooltipContent>{count} décision(s) en attente d'arbitrage</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/* ─── 2. Data Freshness Micro-Badge ─── */
export function DataFreshnessBadge() {
  const { data: sources } = useQuery({
    queryKey: ['data-freshness-badge'],
    queryFn: async () => {
      const { data } = await supabase
        .from('data_sources')
        .select('last_verified_at, updated_at')
        .eq('status', 'active');
      return data ?? [];
    },
    staleTime: 120_000,
  });

  if (!sources || sources.length === 0) return null;

  const freshCount = sources.filter(s => {
    const d = s.last_verified_at ?? s.updated_at;
    if (!d) return false;
    return differenceInHours(new Date(), parseISO(d)) < 24;
  }).length;
  const score = Math.round((freshCount / sources.length) * 100);
  const color = score >= 70 ? 'bg-emerald-400' : score >= 40 ? 'bg-orange-400' : 'bg-red-400';

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 border border-white/15">
            <Database className="h-3 w-3 text-white/70" />
            <span className={cn('h-2 w-2 rounded-full', color)} />
            <span className="text-xs text-white/80 font-medium">{score}%</span>
          </div>
        </TooltipTrigger>
        <TooltipContent>Fraîcheur des données : {score}% à jour ({freshCount}/{sources.length} sources)</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/* ─── 3. Next Deadlines Mini-Widget ─── */
export function NextDeadlinesCompact() {
  const { setActiveScreen } = useAppStore();
  const { data: events } = useQuery({
    queryKey: ['next-deadlines-compact'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data } = await supabase
        .from('governance_calendar')
        .select('title, due_date, event_type, status')
        .gte('due_date', today)
        .neq('status', 'completed')
        .order('due_date', { ascending: true })
        .limit(3);
      return data ?? [];
    },
    staleTime: 120_000,
  });

  if (!events || events.length === 0) return null;

  return (
    <div className="rounded-xl bg-muted/50 border border-border px-3 py-2.5 flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <Calendar className="h-3.5 w-3.5 text-primary" />
        <span className="text-xs font-semibold text-foreground/70">Prochaines échéances</span>
      </div>
      {events.map((ev, i) => {
        const days = differenceInDays(parseISO(ev.due_date), new Date());
        const urgent = days <= 7;
        return (
          <div key={i} className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground truncate flex-1">{ev.title}</p>
            <Badge variant={urgent ? 'destructive' : 'outline'} className="text-xs px-1 py-0 h-4 ml-1 shrink-0">
              {days <= 0 ? 'Aujourd\'hui' : `J-${days}`}
            </Badge>
          </div>
        );
      })}
      <button
        onClick={() => setActiveScreen('gouvernance')}
        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mt-auto transition-colors"
      >
        Voir calendrier →
      </button>
    </div>
  );
}

/* ─── 4. Trend Arrow Component ─── */
export function TrendArrow({ current, previous }: { current: number; previous?: number }) {
  if (previous === undefined || previous === null) return <Minus className="h-3 w-3 text-muted-foreground/40" />;
  
  const diff = current - previous;
  if (Math.abs(diff) < 0.5) return <Minus className="h-3 w-3 text-muted-foreground/40" />;
  
  if (diff > 0) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <TrendingUp className="h-3 w-3 text-emerald-500" />
          </TooltipTrigger>
          <TooltipContent>+{diff.toFixed(1)} vs mois précédent</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <TrendingDown className="h-3 w-3 text-destructive" />
        </TooltipTrigger>
        <TooltipContent>{diff.toFixed(1)} vs mois précédent</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/* ─── 5. Export Cockpit Button ─── */
export function ExportCockpitButton({ stats }: { stats: DashboardStats }) {
  const handleExport = async () => {
    const { default: jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    
    // Header
    doc.setFillColor(34, 86, 163); // #2256A3
    doc.rect(0, 0, 297, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('Cockpit DG ANSUT — Synthèse', 15, 18);
    doc.setFontSize(10);
    doc.text(format(new Date(), "EEEE d MMMM yyyy", { locale: fr }), 15, 25);
    
    // Status
    const status = stats.healthScore >= 70 ? 'STABLE' : stats.healthScore >= 40 ? 'SOUS TENSION' : 'CRITIQUE';
    doc.text(`Statut : ${status} (${Math.round(stats.healthScore)}/100)`, 220, 18);
    
    // KPIs
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    const y = 45;
    const kpis = [
      { label: 'Budget exécuté', value: `${Math.round(stats.budgetExecution)}%` },
      { label: 'Projets en retard', value: `${stats.projectsEnRetard}/${stats.projectsTotal}` },
      { label: 'Performance', value: `${Math.round(stats.healthScore)}/100` },
      { label: 'Risques critiques', value: `${stats.risquesCritiques}/${stats.risquesTotal}` },
    ];
    
    kpis.forEach((kpi, i) => {
      const x = 15 + i * 70;
      doc.setFillColor(245, 245, 245);
      doc.roundedRect(x, y, 60, 25, 3, 3, 'F');
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text(kpi.label, x + 5, y + 10);
      doc.setFontSize(16);
      doc.setTextColor(0, 0, 0);
      doc.text(kpi.value, x + 5, y + 22);
    });
    
    doc.save(`cockpit-dg-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={handleExport}
            className="flex items-center justify-center h-8 w-8 rounded-lg bg-white/15 border border-white/20 text-white hover:bg-white/25 transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent>Exporter le cockpit en PDF</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
