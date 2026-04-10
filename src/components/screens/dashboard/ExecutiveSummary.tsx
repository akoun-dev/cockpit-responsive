import { useMemo } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { computeDomainScores, DOMAIN_CONFIG, getInsight } from './StrategicRadar';
import type { DashboardStats } from '@/hooks/useDashboardStats';
import { cn } from '@/lib/utils';
import { ChevronRight } from 'lucide-react';

interface ExecutiveSummaryProps {
  stats: DashboardStats;
  onDomainClick: (domainId: string) => void;
  activeDomain?: string | null;
}

const SCREEN_MAP: Record<string, string> = {
  gouvernance: 'gouvernance',
  finance: 'finance',
  operations: 'operationnel',
  rh: 'rh',
  risques: 'risque',
  pta: 'pta',
  innovation: 'innovation',
};

function statusLabel(score: number): string {
  if (score >= 70) return 'OK';
  if (score >= 40) return 'Attention';
  return 'Critique';
}

function statusColors(score: number) {
  if (score >= 70) return {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    text: 'text-emerald-700 dark:text-emerald-400',
    bar: 'bg-emerald-500',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  };
  if (score >= 40) return {
    bg: 'bg-amber-500/8',
    border: 'border-amber-500/25',
    text: 'text-amber-700 dark:text-amber-400',
    bar: 'bg-amber-500',
    badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  };
  return {
    bg: 'bg-red-500/8',
    border: 'border-red-500/25',
    text: 'text-red-600 dark:text-red-400',
    bar: 'bg-red-500',
    badge: 'bg-red-500/15 text-red-600 dark:text-red-400',
  };
}

function globalScoreColor(score: number): string {
  if (score >= 70) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 40) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}

export function ExecutiveSummary({ stats, onDomainClick, activeDomain }: ExecutiveSummaryProps) {
  const { setActiveScreen } = useAppStore();
  const domains = useMemo(() => computeDomainScores(stats), [stats]);
  const globalScore = Math.round(domains.reduce((a, d) => a + d.score, 0) / domains.length);
  const criticalDomains = domains.filter(d => d.score < 40);
  const warningDomains = domains.filter(d => d.score >= 40 && d.score < 70);
  const okDomains = domains.filter(d => d.score >= 70);

  // Sort: critiques first, then warnings, then OK
  const sortedDomains = [...criticalDomains, ...warningDomains, ...okDomains];

  return (
    <div className="space-y-4 h-full flex flex-col">
      {/* ── Score Global ── */}
      <div className="text-center py-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
          Santé Globale ANSUT
        </p>
        <p className={cn('text-5xl font-black leading-none', globalScoreColor(globalScore))}>
          {globalScore}<span className="text-2xl font-bold text-muted-foreground">/100</span>
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          {criticalDomains.length > 0
            ? `${criticalDomains.length} domaine${criticalDomains.length > 1 ? 's' : ''} en situation critique`
            : warningDomains.length > 0
              ? `${warningDomains.length} domaine${warningDomains.length > 1 ? 's' : ''} sous tension`
              : 'Tous les domaines sont sous contrôle'}
        </p>
      </div>

      {/* ── Domaines — Barres de progression ── */}
      <div className="flex-1 space-y-2 overflow-y-auto">
        {sortedDomains.map((domain) => {
          const colors = statusColors(domain.score);
          const isActive = activeDomain === domain.id;
          const insight = getInsight(domain.id, domain.score);

          return (
            <button
              key={domain.id}
              onClick={() => {
                onDomainClick(domain.id);
                const screen = SCREEN_MAP[domain.id];
                if (screen) setActiveScreen(screen as any);
              }}
              className={cn(
                'w-full text-left rounded-xl border px-4 py-3 transition-all duration-200 group',
                'hover:shadow-md hover:border-primary/30',
                isActive ? 'ring-2 ring-primary/40 shadow-md' : '',
                colors.bg, colors.border
              )}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-base">{domain.icon}</span>
                  <span className="text-sm font-semibold text-foreground">{domain.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full', colors.badge)}>
                    {statusLabel(domain.score)}
                  </span>
                  <span className={cn('text-lg font-black', colors.text)}>{domain.score}%</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>

              {/* Barre de progression */}
              <div className="h-2 rounded-full bg-muted/60 overflow-hidden mb-1.5">
                <div
                  className={cn('h-full rounded-full transition-all duration-700 ease-out', colors.bar)}
                  style={{ width: `${Math.min(domain.score, 100)}%` }}
                />
              </div>

              {/* Insight court */}
              <p className="text-xs text-muted-foreground leading-relaxed line-clamp-1">
                {insight}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
