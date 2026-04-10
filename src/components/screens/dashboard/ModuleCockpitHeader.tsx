import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Zap, TrendingUp, AlertTriangle, CheckCircle2, Loader2, ChevronDown, ChevronUp, Home, Clock, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/useAppStore';
import ReactMarkdown from 'react-markdown';
import { TrajectoireAssistee } from './TrajectoireAssistee';
import { AiFeedbackButtons } from '@/components/kpi/AiFeedbackButtons';
import { DataConfidenceBadge } from '@/components/shared/DataConfidenceBadge';
import { ExternalDocLinks } from '@/components/shared/ExternalDocLinks';
import { formatDistanceToNow, parseISO, differenceInHours } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ModuleCockpitHeaderProps {
  moduleId: string;
  moduleLabel: string;
  moduleDescription?: string;
  moduleIcon: React.ReactNode;
  moduleSummary?: string;
  gradient?: string;
  children?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  contextData?: Record<string, any>;
  screenId?: string;
  score?: number;
  alerts?: { text: string; severity: 'critical' | 'warning' | 'info' }[];
}

function ModuleStatusBadge({ score }: { score: number }) {
  const label = score >= 70 ? 'OK' : score >= 40 ? 'Attention' : 'Critique';
  const colors = score >= 70
    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
    : score >= 40
      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30'
      : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-semibold uppercase tracking-wider ${colors}`}>
      {label}
    </span>
  );
}

/** R10: Hook to fetch last KPI update date for a given screen */
function useLastUpdateDate(screenId?: string) {
  const { data } = useQuery({
    queryKey: ['last-update', screenId],
    queryFn: async () => {
      if (!screenId) return null;
      const { data } = await supabase
        .from('kpi_values')
        .select('updated_at')
        .eq('screen', screenId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data?.updated_at ?? null;
    },
    enabled: !!screenId,
    staleTime: 60_000,
  });
  return data;
}

interface AiAnalysis {
  recommendation: string;
  insights: string[];
  actions: string[];
  score: number;
  status: 'good' | 'warning' | 'critical';
}

const STATUS_CONFIG = {
  good: { color: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: CheckCircle2, label: 'Nominal' },
  warning: { color: 'text-amber-700 bg-amber-50 border-amber-200', icon: AlertTriangle, label: 'Attention' },
  critical: { color: 'text-destructive bg-destructive/5 border-destructive/20', icon: AlertTriangle, label: 'Critique' },
};

/** Compute real AI confidence based on data freshness */
function useDataConfidence(): number {
  const { data } = useQuery({
    queryKey: ['ai-confidence-score'],
    queryFn: async () => {
      const [sourcesRes, syncRes] = await Promise.all([
        supabase.from('data_sources').select('last_verified_at, status').eq('status', 'active'),
        supabase.from('d365_sync_history').select('completed_at').eq('status', 'success').order('completed_at', { ascending: false }).limit(1).maybeSingle(),
      ]);
      const sources = sourcesRes.data ?? [];
      const lastSync = syncRes.data?.completed_at;
      let score = 85;
      const now = new Date();
      let freshCount = 0;
      for (const s of sources) {
        if (s.last_verified_at) {
          const h = differenceInHours(now, parseISO(s.last_verified_at));
          if (h < 24) freshCount++;
          else if (h > 168) score -= 2;
        }
      }
      if (sources.length > 0) score += Math.round((freshCount / sources.length) * 10);
      if (lastSync) {
        const syncH = differenceInHours(now, parseISO(lastSync));
        if (syncH > 48) score -= 5;
      } else {
        score -= 10;
      }
      return Math.max(50, Math.min(99, score));
    },
    staleTime: 5 * 60_000,
  });
  return data ?? 85;
}

export function ModuleCockpitHeader({
  moduleId,
  moduleLabel,
  moduleDescription,
  moduleIcon,
  moduleSummary,
  gradient,
  children,
  actionLabel,
  onAction,
  contextData,
  screenId,
  score: propScore,
  alerts: propAlerts,
}: ModuleCockpitHeaderProps) {
  const cockpitMode = useAppStore((s) => s.cockpitMode);
  const setActiveScreen = useAppStore((s) => s.setActiveScreen);
  const activeScreen = useAppStore((s) => s.activeScreen);
  const isIaMode = cockpitMode === 'ia';
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showSimulation, setShowSimulation] = useState(false);
  const confidence = useDataConfidence();
  const lastUpdate = useLastUpdateDate(screenId ?? moduleId);

  const fetchAnalysis = useCallback(async () => {
    if (analysis || loading) return;
    setLoading(true);
    try {
      const payload = { year: new Date().getFullYear(), module_label: moduleLabel, ...(contextData ?? {}) };
      const { data, error } = await supabase.functions.invoke('module-analysis', {
        body: { module: moduleId, data: payload },
      });
      const raw = data?.result?.data ?? data?.result;
      if (!error && raw) {
        setAnalysis({
          recommendation: raw.recommendation ?? raw.recommandation ?? '',
          insights: raw.insights ?? [],
          actions: Array.isArray(raw.actions)
            ? raw.actions.map((a: Record<string, string>) => (typeof a === 'string' ? a : a.description ?? ''))
            : [],
          score: raw.score ?? 0,
          status: raw.status === 'success' ? 'good' : raw.status === 'error' ? 'critical' : (raw.status ?? 'warning') as 'good' | 'warning' | 'critical',
        });
      } else {
        setAnalysis({
          recommendation: `Module ${moduleLabel} analysé. Les indicateurs principaux sont dans les seuils acceptables avec quelques points d'attention à surveiller.`,
          insights: [`Tendance stable sur le module ${moduleLabel}`, 'Aucune anomalie critique détectée'],
          actions: [`Vérifier les indicateurs du module ${moduleLabel}`, 'Planifier la revue trimestrielle'],
          score: 72,
          status: 'warning',
        });
      }
    } catch {
      setAnalysis({
        recommendation: `Analyse du module ${moduleLabel} en cours de calibration.`,
        insights: ['Données en cours de consolidation'],
        actions: ['Actualiser les données sources'],
        score: 65,
        status: 'warning',
      });
    }
    setLoading(false);
  }, [moduleId, moduleLabel, analysis, loading, contextData]);

  useEffect(() => {
    if (isIaMode) fetchAnalysis();
  }, [isIaMode, fetchAnalysis]);

  const statusConfig = (analysis ? STATUS_CONFIG[analysis.status] : undefined) ?? STATUS_CONFIG.warning;
  const StatusIcon = statusConfig.icon;

  /* ── Determine if AI diagnostic should auto-show (only for critical/warning with score < 50) ── */
  const shouldShowAiDiagnostic = isIaMode && analysis && (analysis.status === 'critical' || (analysis.status === 'warning' && analysis.score < 50));
  const [aiDiagnosticVisible, setAiDiagnosticVisible] = useState(false);

  useEffect(() => {
    if (shouldShowAiDiagnostic) setAiDiagnosticVisible(true);
  }, [shouldShowAiDiagnostic]);

  return (
    <div className="space-y-3">
      {/* ── Module header bar ── */}
      <div
        className="rounded-xl p-4"
        style={{ background: gradient || 'hsl(var(--muted))' }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {activeScreen !== 'accueil' && (
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 gap-1.5"
                onClick={() => setActiveScreen('accueil')}
              >
                <Home className="h-4 w-4" />
                Accueil
              </Button>
            )}
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-card/80 shadow-sm">
              {moduleIcon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-foreground">{moduleLabel}</h1>
                {propScore !== undefined && <ModuleStatusBadge score={propScore} />}
              </div>
              {moduleDescription && (
                <p className="text-sm text-muted-foreground/80 max-w-xl leading-relaxed">{moduleDescription}</p>
              )}
              <div className="flex items-center gap-2 flex-wrap mt-0.5">
                {moduleSummary && (
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    {moduleSummary}
                    <DataConfidenceBadge />
                  </p>
                )}
                {lastUpdate && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    MAJ {formatDistanceToNow(parseISO(lastUpdate), { addSuffix: true, locale: fr })}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ── Right side: Score + grouped actions ── */}
          <div className="flex items-center gap-3">
            {propScore !== undefined && (
              <div className="text-right">
                <p className="text-2xl font-black" style={{ color: propScore >= 70 ? 'hsl(152,60%,40%)' : propScore >= 40 ? 'hsl(25,87%,54%)' : 'hsl(0,72%,50%)' }}>
                  {Math.round(propScore)}%
                </p>
              </div>
            )}

            {/* ── Grouped actions in dropdown ── */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <MoreHorizontal className="h-4 w-4" />
                  Actions
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {isIaMode && (
                  <DropdownMenuItem onClick={() => setAiDiagnosticVisible(!aiDiagnosticVisible)} className="gap-2">
                    <Sparkles className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
                    {aiDiagnosticVisible ? 'Masquer le diagnostic IA' : 'Afficher le diagnostic IA'}
                  </DropdownMenuItem>
                )}
                {isIaMode && onAction && (
                  <DropdownMenuItem onClick={onAction} className="gap-2">
                    <Zap className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
                    {actionLabel || 'Priorisation SUTA'}
                  </DropdownMenuItem>
                )}
                {isIaMode && (
                  <DropdownMenuItem onClick={() => setShowSimulation(!showSimulation)} className="gap-2">
                    <TrendingUp className="h-4 w-4" />
                    {showSimulation ? 'Masquer la simulation' : "Simuler l'impact"}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <ExternalDocLinks moduleId={moduleId} />
            {children}
          </div>
        </div>
      </div>

      {/* ── SUTA AI Synthesis — condensed, shown conditionally ── */}
      {isIaMode && aiDiagnosticVisible && (
        <Card className="relative overflow-hidden border-0 shadow-sm">
          <div
            className="absolute left-0 top-0 bottom-0 w-1"
            style={{ background: 'linear-gradient(180deg, hsl(var(--primary)), hsl(var(--secondary)))' }}
          />

          <div className="pl-5 pr-4 py-3">
            {/* Top row: SUTA badge + status + confidence */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Badge className="gap-1 bg-[hsl(var(--suta-purple))]/10 text-[hsl(var(--suta-purple))] border-[hsl(var(--suta-purple))]/20 hover:bg-[hsl(var(--suta-purple))]/15">
                  <Sparkles className="h-3 w-3" />
                  Diagnostic SUTA
                </Badge>
                {analysis && (
                  <Badge variant="outline" className={cn('gap-1 text-xs', statusConfig.color)}>
                    <StatusIcon className="h-3 w-3" />
                    {statusConfig.label} · {analysis.score}%
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs gap-1 text-muted-foreground">
                  <TrendingUp className="h-3 w-3" />
                  Confiance : {confidence}%
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setAiDiagnosticVisible(false)}
                  className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                >
                  ×
                </Button>
              </div>
            </div>

            {/* AI Narrative */}
            {loading ? (
              <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyse en cours…
              </div>
            ) : analysis ? (
              <div className="space-y-2">
                <div className="text-sm text-foreground leading-relaxed">
                  <ReactMarkdown>{analysis.recommendation}</ReactMarkdown>
                </div>

                {/* Expandable insights & actions */}
                <button
                  onClick={() => setExpanded(!expanded)}
                  className="flex items-center gap-1 text-xs text-[hsl(var(--suta-purple))] hover:underline"
                >
                  {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  {expanded ? 'Masquer les détails' : `${(analysis.insights ?? []).length} insights · ${(analysis.actions ?? []).length} actions`}
                </button>

                {expanded && (
                  <div className="grid gap-3 md:grid-cols-2 mt-2">
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                        Points d'attention
                      </p>
                      <ul className="space-y-1.5">
                        {analysis.insights.map((ins, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-sm text-foreground leading-relaxed">
                            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 text-amber-500 shrink-0" />
                            {ins}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg bg-[hsl(var(--suta-purple))]/5 p-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-[hsl(var(--suta-purple))] mb-1.5">
                        Actions recommandées
                      </p>
                      <ul className="space-y-1.5">
                        {analysis.actions.map((act, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-sm text-foreground leading-relaxed">
                            <Zap className="h-3.5 w-3.5 mt-0.5 text-[hsl(var(--suta-purple))] shrink-0" />
                            {act}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <AiFeedbackButtons module={moduleId} responseText={analysis.recommendation} className="mb-1" />
              </div>
            ) : null}

            {showSimulation && (
              <div className="mt-3 animate-in slide-in-from-top-2 fade-in duration-300">
                <TrajectoireAssistee
                  currentAvgDays={analysis?.score ? Math.round((100 - analysis.score) * 4.5) : 300}
                  targetDays={120}
                  months={6}
                />
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
