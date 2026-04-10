import { useState } from 'react';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import { Sparkles, ArrowRight, AlertTriangle, X, Zap, Eye, Target } from 'lucide-react';
import { cn } from '@/lib/utils';
import { differenceInHours, parseISO, format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

const ANALYSIS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/module-analysis`;

function scoreColor(score: number) {
  if (score >= 70) return 'hsl(var(--signal-ok))';
  if (score >= 40) return 'hsl(var(--signal-warning))';
  return 'hsl(var(--signal-critical))';
}

function ScoreRing({ score, size = 150 }: { score: number; size?: number }) {
  const strokeWidth = 9;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (Math.min(score, 100) / 100) * circumference;
  const color = scoreColor(score);

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--border))" strokeWidth={strokeWidth} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={strokeWidth} strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-5xl font-black text-foreground leading-none">{score.toFixed(0)}</span>
        <span className="text-xs text-muted-foreground mt-0.5">/100</span>
      </div>
    </div>
  );
}

function SubScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
  const isCritical = value <= 5;
  const effectiveColor = isCritical ? 'hsl(var(--signal-critical))' : color;
  const clampedWidth = Math.max(Math.min(value, 100), 2);

  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-muted-foreground w-16 text-right shrink-0">{label}</span>
      <div className="flex-1 h-3.5 rounded-full overflow-hidden relative" style={{
        background: isCritical
          ? 'repeating-linear-gradient(45deg, hsl(var(--muted)), hsl(var(--muted)) 3px, hsl(var(--signal-critical) / 0.15) 3px, hsl(var(--signal-critical) / 0.15) 6px)'
          : 'hsl(var(--muted))',
      }}>
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${clampedWidth}%`, backgroundColor: effectiveColor }}
        />
        <span className={cn(
          'absolute inset-y-0 flex items-center text-xs font-bold leading-none',
          clampedWidth > 15
            ? 'text-primary-foreground right-1.5'
            : 'text-primary-foreground/70 left-[calc(var(--bar-w)+6px)]',
        )} style={{ '--bar-w': `${clampedWidth}%` } as React.CSSProperties}>
          {value.toFixed(0)}%
        </span>
      </div>
      {isCritical && <AlertTriangle className="h-3.5 w-3.5 text-signal-critical shrink-0" />}
    </div>
  );
}

interface AttentionItem {
  level: 'critical' | 'warning';
  text: string;
}

function buildAttentionItems(stats: ReturnType<typeof useDashboardStats>['data']): AttentionItem[] {
  if (!stats) return [];
  const items: AttentionItem[] = [];
  if (stats.budgetExecution < 50)
    items.push({ level: 'critical', text: `Budget : Exécution ${stats.budgetExecution < 5 ? 'bloquée' : 'en retard'} (${stats.budgetExecution.toFixed(0)}%)` });
  if (stats.risquesCritiques > 0)
    items.push({ level: stats.risquesCritiques > 5 ? 'critical' : 'warning', text: `${stats.risquesCritiques} Risques Critiques Actifs` });
  if (stats.pendingDecisionsCount > 0)
    items.push({ level: stats.pendingDecisionsCount > 5 ? 'warning' : 'warning', text: `${stats.pendingDecisionsCount} Décisions en attente` });
  if (stats.projectsCritiques > 0)
    items.push({ level: 'critical', text: `${stats.projectsCritiques} Projets critiques` });
  return items.slice(0, 4);
}

interface DiagnosticAction {
  type: string;
  description: string;
  impact: string;
  priority: string;
}

interface DiagnosticResult {
  recommandation: string;
  actions: DiagnosticAction[];
  score: number;
}

function sanitizeDiagnostic(result: DiagnosticResult, budgetExecution: number): DiagnosticResult {
  if (budgetExecution > 0) return result;
  const pattern = /(progression|démarre|avancement|en cours|84[.,]6|517[.,]?7|progresse|faible exécution)/i;
  const sanitized = { ...result };
  if (pattern.test(sanitized.recommandation)) {
    sanitized.recommandation = "ALERTE BLOQUANTE : Exécution budgétaire à 0% — aucun engagement enregistré. Action immédiate requise auprès de la DFC.";
  }
  if (sanitized.actions) {
    sanitized.actions = sanitized.actions.map(a => {
      if (pattern.test(a.description)) return { ...a, description: a.description.replace(pattern, 'BLOCAGE TOTAL') };
      return a;
    });
  }
  return sanitized;
}

function formatFcfa(v: number) {
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)} Mrd FCFA`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(0)} M FCFA`;
  return `${v.toLocaleString('fr-FR')} FCFA`;
}

function buildDataPayload(stats: NonNullable<ReturnType<typeof useDashboardStats>['data']>): string {
  const today = new Date();
  return [
    `⚠️ DONNÉES RÉELLES MESURÉES AUJOURD'HUI (${today.toLocaleDateString('fr-FR')}) :`,
    `- DATE_DU_JOUR : ${today.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    `- BUDGET_TOTAL_ANNUEL : ${formatFcfa(stats.budgetTotal)}`,
    `- BUDGET_ENGAGE_REEL : ${formatFcfa(stats.budgetEngage)}`,
    stats.budgetExecution === 0
      ? `- Budget exécution : 0% (ZÉRO POURCENT — BLOCAGE RÉEL, AUCUNE EXÉCUTION)`
      : `- Budget exécution : ${stats.budgetExecution.toFixed(1)}%`,
    `- Projets total : ${stats.projectsTotal}, en cours : ${stats.projectsEnCours}, critiques : ${stats.projectsCritiques}`,
    `- Risques critiques : ${stats.risquesCritiques} sur ${stats.risquesTotal} total`,
    stats.ptaAvancement === 0
      ? `- PTA avancement : 0% (ZÉRO POURCENT — AUCUN AVANCEMENT)`
      : `- PTA avancement : ${stats.ptaAvancement.toFixed(1)}%`,
    `- Décisions en attente : ${stats.pendingDecisionsCount}`,
    `- Health Score : ${stats.healthScore.toFixed(0)}/100`,
    ...(stats.budgetExecution === 0 || stats.ptaAvancement === 0
      ? [`\n⚠️ VALEURS CRITIQUES À 0 IDENTIFIÉES — ces zéros sont des BLOCAGES RÉELS, pas des données manquantes.`]
      : []),
  ].join('\n');
}

const priorityBorderColors: Record<string, string> = {
  high: 'border-l-[hsl(var(--signal-critical))]',
  medium: 'border-l-[hsl(var(--signal-warning))]',
  low: 'border-l-[hsl(var(--signal-ok))]',
};

const priorityBgColors: Record<string, string> = {
  high: 'bg-[hsl(var(--signal-critical)/.08)]',
  medium: 'bg-[hsl(var(--signal-warning)/.08)]',
  low: 'bg-[hsl(var(--signal-ok)/.08)]',
};

const priorityTextColors: Record<string, string> = {
  high: 'text-[hsl(var(--signal-critical))]',
  medium: 'text-[hsl(var(--signal-warning))]',
  low: 'text-[hsl(var(--signal-ok))]',
};

const actionIcons: Record<string, React.ReactNode> = {
  accelerate: <Zap className="h-3.5 w-3.5" />,
  escalate: <AlertTriangle className="h-3.5 w-3.5" />,
  investigate: <Eye className="h-3.5 w-3.5" />,
};

function InlineDiagnostic({ stats, onClose }: {
  stats: NonNullable<ReturnType<typeof useDashboardStats>['data']>;
  onClose: () => void;
}) {
  const { setActiveScreen } = useAppStore();

  const { data: diagnostic, isLoading } = useQuery<DiagnosticResult | null>({
    queryKey: ['hero-diagnostic-inline', stats.healthScore],
    queryFn: async () => {
      const resp = await fetch(ANALYSIS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          module: 'accueil_strategique',
          data: buildDataPayload(stats),
        }),
      });
      if (!resp.ok) return null;
      const json = await resp.json();
      const raw = json?.result?.data ?? null;
      return raw ? sanitizeDiagnostic(raw, stats.budgetExecution) : null;
    },
    staleTime: 5 * 60_000,
  });

  return (
    <div className="animate-in slide-in-from-top-4 duration-500 rounded-2xl border border-border bg-card/95 backdrop-blur-md p-6 space-y-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[hsl(var(--suta-purple))]">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
          <h3 className="text-sm font-bold text-foreground">Diagnostic SUTA — Source : BDD temps réel</h3>
        </div>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-3 py-6 justify-center">
          <Sparkles className="h-5 w-5 text-[hsl(var(--suta-purple))] " />
          <span className="text-sm text-muted-foreground ">
            SUTA synchronise les données en temps réel…
          </span>
        </div>
      ) : diagnostic ? (
        <div className="space-y-3">
          {/* Recommandation principale */}
          <p className="text-xs font-medium text-foreground leading-relaxed border-l-2 border-[hsl(var(--suta-purple))] pl-3">
            {diagnostic.recommandation}
          </p>

          {/* Action cards */}
          <div className="grid gap-2 sm:grid-cols-2">
            {(diagnostic.actions ?? []).slice(0, 4).map((action, i) => (
              <div
                key={i}
                className={cn(
                  'p-3 rounded-lg border-l-4 space-y-1',
                  priorityBorderColors[action.priority] ?? priorityBorderColors.medium,
                  priorityBgColors[action.priority] ?? priorityBgColors.medium,
                )}
              >
                <div className="flex items-center gap-1.5">
                  <span className={priorityTextColors[action.priority] ?? priorityTextColors.medium}>
                    {actionIcons[action.type] ?? <Target className="h-3.5 w-3.5" />}
                  </span>
                  <span className={cn('text-xs font-bold uppercase', priorityTextColors[action.priority] ?? priorityTextColors.medium)}>
                    {action.priority === 'high' ? 'Priorité haute' : action.priority === 'low' ? 'Suivi' : 'Attention'}
                  </span>
                </div>
                <p className="text-xs text-foreground leading-snug">{action.description}</p>
                <p className="text-xs text-muted-foreground italic">Impact : {action.impact}</p>
              </div>
            ))}
          </div>

          {/* Footer actions */}
          <div className="flex items-center gap-2 pt-2">
            <Button
              size="sm"
              className="h-8 rounded-full text-xs bg-[hsl(var(--suta-purple))] hover:bg-[hsl(var(--suta-purple-dark))] text-white flex-1"
              onClick={() => setActiveScreen('ia_suta')}
            >
              <Sparkles className="h-3 w-3 mr-1" />
              Approfondir avec SUTA
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 rounded-full text-xs"
              onClick={onClose}
            >
              Fermer
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground py-4 text-center">
          Analyse indisponible pour le moment.
        </p>
      )}
    </div>
  );
}

export function StrategicHero() {
  const { data: stats, isLoading } = useDashboardStats();
  const [showDiagnostic, setShowDiagnostic] = useState(false);

  const { data: lastSync } = useQuery({
    queryKey: ['data-confidence-hero'],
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

  if (isLoading || !stats) {
    return (
      <div className="rounded-2xl glass card-elevated p-8">
        <div className="flex items-center gap-6">
          <Skeleton className="h-[150px] w-[150px] rounded-full" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-full max-w-lg" />
            <Skeleton className="h-3 w-full max-w-md" />
          </div>
        </div>
      </div>
    );
  }

  const { healthScore } = stats;
  const hoursAgo = lastSync?.completed_at
    ? differenceInHours(new Date(), parseISO(lastSync.completed_at))
    : null;
  const syncLabel = hoursAgo !== null
    ? `Sync ${format(parseISO(lastSync!.completed_at!), 'HH:mm', { locale: fr })}`
    : 'Sync indisponible';

  const isuValue = stats.serviceUniverselIndex;
  const isuCritical = isuValue < 40;

  const budgetSubScore = Math.min(stats.budgetExecution, 100);
  const projetsSubScore = stats.projectsTotal > 0 ? (stats.projectsEnCours / stats.projectsTotal) * 100 : 0;
  const reseauSubScore = Math.min((stats.coverageZones / 100) * 100, 100);
  const risqueSubScore = stats.risquesTotal > 0 ? Math.max(0, 100 - (stats.risquesCritiques / stats.risquesTotal) * 100) : 100;

  const attentionItems = buildAttentionItems(stats);
  const hasCritical = attentionItems.some(i => i.level === 'critical');

  return (
    <div className="space-y-4">
      <div className="rounded-2xl overflow-hidden animate-fade-in" style={{ background: 'var(--gradient-kpi-hero)' }}>
        <div className="p-8 flex flex-col md:flex-row items-center gap-10">

          {/* LEFT — Score Ring + ISU */}
          <div className="shrink-0 flex flex-col items-center gap-3 relative">
            <ScoreRing score={healthScore} size={150} />
            {isuCritical && (
              <span className="absolute -top-2 -right-2 text-xs font-bold uppercase tracking-wider bg-[hsl(var(--signal-critical))] text-white px-2 py-1 rounded-full shadow-[0_0_12px_hsl(var(--signal-critical)/.4)] z-10">
                Critique
              </span>
            )}
            {isuValue > 0 && (
              <div className={cn(
                'text-sm font-bold text-center px-3 py-1 rounded-full',
                isuCritical
                  ? 'text-[hsl(var(--signal-critical))] bg-[hsl(var(--signal-critical)/.15)] animate-[pulse_2s_ease-in-out_infinite] shadow-[0_0_20px_hsl(var(--signal-critical)/.3)]'
                  : 'text-primary-foreground/70',
              )}>
                ISU : {isuValue.toFixed(0)}/100
              </div>
            )}
          </div>

          {/* CENTER — Attention Items + CTA */}
          <div className="flex-1 min-w-0 text-center md:text-left space-y-4">
            <h2 className="text-xs font-bold text-primary-foreground/80 tracking-widest uppercase">
              Points d'attention immédiate
            </h2>

            {attentionItems.length > 0 ? (
              <ul className="space-y-2">
                {attentionItems.map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-primary-foreground/90">
                    <span className={cn(
                      'h-2 w-2 rounded-full shrink-0',
                      item.level === 'critical' ? 'bg-[hsl(var(--signal-critical))]' : 'bg-[hsl(var(--signal-warning))]',
                    )} />
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-primary-foreground/70 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[hsl(var(--signal-ok))] shrink-0" />
                Tous les indicateurs sont dans les seuils.
              </p>
            )}

            <Button
              onClick={() => setShowDiagnostic(true)}
              disabled={showDiagnostic}
              className={cn(
                'rounded-full text-sm border backdrop-blur-sm mt-2',
                hasCritical
                  ? 'suta-border-animated bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground border-primary-foreground/30 shadow-[0_0_20px_hsl(var(--signal-critical)/.2)]'
                  : 'bg-primary-foreground/15 hover:bg-primary-foreground/25 text-primary-foreground border-primary-foreground/20',
              )}
            >
              <Sparkles className="h-4 w-4 mr-1" />
              {hasCritical ? 'Débloquer avec l\'IA Copilote' : 'Voir recommandations'}
              <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Button>
          </div>

          {/* RIGHT — Sub-score bars + sync */}
          <div className="shrink-0 w-full md:w-64 space-y-4">
            <div className="space-y-2.5 [&_span]:text-primary-foreground/70 [&_.text-foreground]:text-primary-foreground [&_.text-muted-foreground]:text-primary-foreground/50">
              <SubScoreBar label="Budget" value={budgetSubScore} color={scoreColor(budgetSubScore)} />
              <SubScoreBar label="Projets" value={projetsSubScore} color={scoreColor(projetsSubScore)} />
              <SubScoreBar label="Réseau" value={reseauSubScore} color={scoreColor(reseauSubScore)} />
              <SubScoreBar label="Risques" value={risqueSubScore} color={scoreColor(risqueSubScore)} />
            </div>

            <div className="flex justify-end">
              <div className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium',
                hoursAgo !== null && hoursAgo <= 6
                  ? 'bg-signal-ok/10 text-signal-ok'
                  : 'bg-signal-warning/10 text-signal-warning',
              )}>
                <span className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  hoursAgo !== null && hoursAgo <= 6 ? 'bg-signal-ok' : 'bg-signal-warning',
                )} />
                {syncLabel}
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Inline SUTA Diagnostic — slide down on CTA click */}
      {showDiagnostic && (
        <InlineDiagnostic stats={stats} onClose={() => setShowDiagnostic(false)} />
      )}
    </div>
  );
}
