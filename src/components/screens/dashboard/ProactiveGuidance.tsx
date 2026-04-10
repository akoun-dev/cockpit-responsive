import { useMemo } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { computeDomainScores, getInsight } from './StrategicRadar';
import type { DashboardStats } from '@/hooks/useDashboardStats';
import { cn } from '@/lib/utils';
import { Sparkles, ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProactiveGuidanceProps {
  stats: DashboardStats;
}

interface GuidanceAction {
  title: string;
  description: string;
  buttonLabel: string;
  screen: string;
  severity: 'critical' | 'warning' | 'info';
  icon: string;
}

function computeNextBestAction(stats: DashboardStats): GuidanceAction {
  const domains = computeDomainScores(stats);
  const sorted = [...domains].sort((a, b) => a.score - b.score);
  const worst = sorted[0];

  // Finance bloquée
  if (worst.id === 'finance' && worst.score < 20) {
    return {
      title: 'Blocage budgétaire critique',
      description: `L'exécution budgétaire est à ${worst.score}%. Des fonds importants sont en attente de décaissement. Une note d'arbitrage DG-DFC est nécessaire pour débloquer la situation.`,
      buttonLabel: 'Générer la note d\'arbitrage',
      screen: 'finance',
      severity: 'critical',
      icon: '💰',
    };
  }

  // PTA bloqué
  if (worst.id === 'pta' && worst.score < 20) {
    return {
      title: 'Plan de Travail Annuel à l\'arrêt',
      description: `Le PTA affiche ${worst.score}% d'avancement. Aucune activité n'est en progression. Un plan de relance immédiat est requis.`,
      buttonLabel: 'Voir le PTA et relancer',
      screen: 'pta',
      severity: 'critical',
      icon: '🎯',
    };
  }

  // Innovation faible
  if (worst.id === 'innovation' && worst.score < 30) {
    return {
      title: 'Indice Service Universel faible',
      description: `L'indice d'innovation et de service universel est à ${worst.score}/100. Des actions de renforcement sont recommandées.`,
      buttonLabel: 'Explorer les recommandations',
      screen: 'innovation',
      severity: 'warning',
      icon: '🚀',
    };
  }

  // Risques critiques
  if (stats.risquesCritiques > 0) {
    return {
      title: `${stats.risquesCritiques} risque${stats.risquesCritiques > 1 ? 's' : ''} critique${stats.risquesCritiques > 1 ? 's' : ''} identifié${stats.risquesCritiques > 1 ? 's' : ''}`,
      description: `Des risques critiques nécessitent une attention immédiate. Consultez la matrice des risques pour prioriser les actions de mitigation.`,
      buttonLabel: 'Voir la matrice des risques',
      screen: 'risque',
      severity: 'critical',
      icon: '🛡',
    };
  }

  // Projets en retard
  if (stats.projectsEnRetard > 3) {
    return {
      title: `${stats.projectsEnRetard} projets en retard`,
      description: `Plusieurs projets dépassent les délais prévus. Une revue opérationnelle est recommandée pour identifier les blocages.`,
      buttonLabel: 'Voir les projets en retard',
      screen: 'operationnel',
      severity: 'warning',
      icon: '⚙️',
    };
  }

  // Domaine le plus faible (générique)
  if (worst.score < 40) {
    return {
      title: `${worst.label} en situation critique`,
      description: getInsight(worst.id, worst.score),
      buttonLabel: `Consulter ${worst.label}`,
      screen: worst.id === 'operations' ? 'operationnel' : worst.id === 'risques' ? 'risque' : worst.id,
      severity: 'critical',
      icon: worst.icon,
    };
  }

  if (worst.score < 70) {
    return {
      title: `${worst.label} nécessite votre attention`,
      description: getInsight(worst.id, worst.score),
      buttonLabel: `Consulter ${worst.label}`,
      screen: worst.id === 'operations' ? 'operationnel' : worst.id === 'risques' ? 'risque' : worst.id,
      severity: 'warning',
      icon: worst.icon,
    };
  }

  // Tout va bien
  return {
    title: 'Situation sous contrôle',
    description: 'Tous les domaines sont dans les seuils acceptables. Continuez le suivi régulier.',
    buttonLabel: 'Voir le détail',
    screen: 'gouvernance',
    severity: 'info',
    icon: '✅',
  };
}

export function ProactiveGuidance({ stats }: ProactiveGuidanceProps) {
  const { setActiveScreen } = useAppStore();
  const action = useMemo(() => computeNextBestAction(stats), [stats]);

  const severityStyles = {
    critical: {
      container: 'bg-red-500/5 border-red-500/20',
      accent: 'bg-red-500',
      icon: <AlertTriangle className="h-5 w-5 text-red-500" />,
      button: 'bg-red-600 hover:bg-red-700 text-white',
      label: 'Action immédiate requise',
      labelColor: 'text-red-600 dark:text-red-400',
    },
    warning: {
      container: 'bg-amber-500/5 border-amber-500/20',
      accent: 'bg-amber-500',
      icon: <AlertTriangle className="h-5 w-5 text-amber-500" />,
      button: 'bg-amber-600 hover:bg-amber-700 text-white',
      label: 'Attention requise',
      labelColor: 'text-amber-600 dark:text-amber-400',
    },
    info: {
      container: 'bg-emerald-500/5 border-emerald-500/20',
      accent: 'bg-emerald-500',
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
      button: 'bg-primary hover:bg-primary/90 text-white',
      label: 'Situation nominale',
      labelColor: 'text-emerald-600 dark:text-emerald-400',
    },
  };

  const styles = severityStyles[action.severity];

  return (
    <div className={cn(
      'rounded-xl border-2 p-5 relative overflow-hidden transition-all',
      styles.container
    )}>
      {/* Accent bar */}
      <div className={cn('absolute left-0 top-0 bottom-0 w-1.5 rounded-l-xl', styles.accent)} />

      <div className="pl-3">
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="h-4 w-4 text-[hsl(var(--suta-purple))]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[hsl(var(--suta-purple))]">
            Recommandation SUTA
          </span>
          <span className={cn('text-xs font-bold uppercase tracking-wider ml-auto', styles.labelColor)}>
            {styles.label}
          </span>
        </div>

        {/* Content */}
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            {styles.icon}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold text-foreground mb-1">
              {action.icon} {action.title}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed mb-3">
              {action.description}
            </p>
            <Button
              onClick={() => setActiveScreen(action.screen as any)}
              className={cn(
                'gap-2 font-semibold',
                styles.button,
                action.severity === 'critical' && 'animate-pulse'
              )}
            >
              {action.buttonLabel}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
