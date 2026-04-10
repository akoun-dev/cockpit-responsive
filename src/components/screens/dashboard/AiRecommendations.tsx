import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sparkles, Zap, Eye, ArrowRight, Target, TrendingUp, AlertTriangle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore } from '@/stores/useAppStore';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import type { ScreenId } from '@/types';

/** Client-side hallucination filter — catches AI claiming progress when budget is 0 */
function sanitizeSutaResponse(analysis: AnalysisResult, budgetExecution: number): AnalysisResult {
  if (budgetExecution > 0) return analysis;

  const hallucinationPattern = /(progression|démarre|avancement|en cours|84[.,]6|517[.,]?7|progresse|faible exécution)/i;

  const sanitized = { ...analysis };

  if (hallucinationPattern.test(sanitized.recommandation)) {
    sanitized.recommandation = "ALERTE BLOQUANTE : Exécution budgétaire à 0% — aucun engagement enregistré. Action immédiate requise auprès de la DFC.";
  }

  if (sanitized.actions) {
    sanitized.actions = sanitized.actions.map(a => {
      if (typeof a === 'object' && hallucinationPattern.test(a.description)) {
        return { ...a, description: a.description.replace(hallucinationPattern, 'BLOCAGE TOTAL') };
      }
      return a;
    });
  }

  return sanitized;
}

const ANALYSIS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/module-analysis`;

const actionTypeIcons: Record<string, React.ReactNode> = {
  accelerate: <Zap className="h-3.5 w-3.5" />,
  monitor: <Eye className="h-3.5 w-3.5" />,
  investigate: <Search className="h-3.5 w-3.5" />,
  optimize: <TrendingUp className="h-3.5 w-3.5" />,
  escalate: <AlertTriangle className="h-3.5 w-3.5" />,
};

const actionTypeScreens: Record<string, ScreenId> = {
  accelerate: 'pta',
  monitor: 'operationnel',
  investigate: 'finance',
  optimize: 'projets',
  escalate: 'risque',
};

const priorityStyles: Record<string, string> = {
  high: 'bg-destructive/15 text-destructive border-destructive/30',
  medium: 'bg-[hsl(var(--ansut-warning)/.15)] text-[hsl(var(--ansut-warning))] border-[hsl(var(--ansut-warning)/.3)]',
  low: 'bg-primary/15 text-primary border-primary/30',
};

interface AnalysisAction {
  type: string;
  description: string;
  impact: string;
  priority: string;
}

interface AnalysisResult {
  recommandation: string;
  insights: string[];
  actions: AnalysisAction[];
  score: number;
  status: string;
}

export function AiRecommendations() {
  const { data: stats } = useDashboardStats();
  const { setActiveScreen } = useAppStore();

  const { data: analysis, isLoading } = useQuery<AnalysisResult | null>({
    queryKey: ['ai-recommendations', stats?.healthScore],
    queryFn: async () => {
      if (!stats) return null;
      const resp = await fetch(ANALYSIS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          module: 'accueil_strategique',
          data: [
            `⚠️ DONNÉES RÉELLES MESURÉES AUJOURD'HUI (${new Date().toLocaleDateString('fr-FR')}) :`,
            `- DATE_DU_JOUR : ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`,
            `- BUDGET_TOTAL_ANNUEL : ${stats.budgetTotal >= 1e9 ? (stats.budgetTotal / 1e9).toFixed(1) + ' Mrd FCFA' : stats.budgetTotal >= 1e6 ? (stats.budgetTotal / 1e6).toFixed(0) + ' M FCFA' : stats.budgetTotal.toLocaleString('fr-FR') + ' FCFA'}`,
            `- BUDGET_ENGAGE_REEL : ${stats.budgetEngage >= 1e9 ? (stats.budgetEngage / 1e9).toFixed(1) + ' Mrd FCFA' : stats.budgetEngage >= 1e6 ? (stats.budgetEngage / 1e6).toFixed(0) + ' M FCFA' : stats.budgetEngage.toLocaleString('fr-FR') + ' FCFA'}`,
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
          ].join('\n'),
        }),
      });
      if (!resp.ok) return null;
      const json = await resp.json();
      const raw = json?.result?.data ?? null;
      return raw ? sanitizeSutaResponse(raw, stats.budgetExecution) : null;
    },
    enabled: !!stats,
    staleTime: 5 * 60_000,
  });

  if (isLoading || !analysis) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
          <h3 className="text-sm font-semibold">Recommandations SUTA</h3>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const actions = analysis.actions?.slice(0, 4) ?? [];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[hsl(var(--suta-purple))]">
          <Sparkles className="h-3.5 w-3.5 text-white" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">Actions Recommandées par SUTA</h3>
        <Badge variant="outline" className="ml-auto text-xs border-[hsl(var(--suta-purple)/.3)] text-[hsl(var(--suta-purple))]">
          Score {analysis.score}/10
        </Badge>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {actions.map((action, idx) => {
          const sourceLabel = action.type === 'investigate' ? 'Données financières'
            : action.type === 'escalate' ? 'Registre des risques'
            : action.type === 'accelerate' ? 'Historique PTA'
            : 'Règles métier ANSUT';

          return (
            <div
              key={idx}
              className="group relative rounded-xl border bg-card overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5"
              style={{ boxShadow: 'var(--suta-glow)' }}
            >
              {/* Purple accent bar */}
              <div className="h-1 bg-[hsl(var(--suta-purple))]" />

              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[hsl(var(--suta-purple)/.1)] text-[hsl(var(--suta-purple))]">
                      {actionTypeIcons[action.type] ?? <Target className="h-3.5 w-3.5" />}
                    </div>
                    <Badge className={cn('text-xs rounded-full border', priorityStyles[action.priority] ?? priorityStyles.medium)}>
                      {action.priority === 'high' ? 'Haute' : action.priority === 'low' ? 'Basse' : 'Moyenne'}
                    </Badge>
                  </div>
                  {/* AI source indicator */}
                  <Badge variant="outline" className="text-xs rounded-full text-muted-foreground border-muted">
                    <Sparkles className="h-2 w-2 mr-1" />
                    {sourceLabel}
                  </Badge>
                </div>

                <p className="text-xs text-foreground leading-relaxed">{action.description}</p>

                <p className="text-xs text-muted-foreground italic">
                  Impact : {action.impact}
                </p>

                <div className="flex items-center gap-2 pt-1 border-t border-border">
                  <Button
                    size="sm"
                    className="h-7 rounded-full text-xs bg-[hsl(var(--suta-purple))] hover:bg-[hsl(var(--suta-purple-dark))] text-white flex-1"
                    onClick={() => setActiveScreen(actionTypeScreens[action.type] ?? 'operationnel')}
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    Appliquer le conseil
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 rounded-full text-xs border-[hsl(var(--suta-purple)/.3)] text-[hsl(var(--suta-purple))] hover:bg-[hsl(var(--suta-purple)/.1)]"
                    onClick={() => setActiveScreen(actionTypeScreens[action.type] ?? 'operationnel')}
                  >
                    <Eye className="h-3 w-3 mr-1" />
                    Détails
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
