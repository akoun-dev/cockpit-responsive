import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/stores/useAppStore';
import type { DashboardStats } from '@/hooks/useDashboardStats';
import type { ScreenId } from '@/types';
import { AlertTriangle, FileText, FolderOpen, ArrowUpRight, ArrowLeft, Zap } from 'lucide-react';
import { computeDomainScores, getInsight, scoreColor, type RadarDomain } from './StrategicRadar';
import { RadarDetailPanel } from './RadarDetailPanel';

interface DgRightPanelProps {
  stats: DashboardStats;
  selectedDomain: string | null;
  onClearDomain: () => void;
}

function AlertCenterContent({ stats, domains }: { stats: DashboardStats; domains: RadarDomain[] }) {
  const { setActiveScreen } = useAppStore();
  const critical = domains.filter(d => d.score < 40).sort((a, b) => a.score - b.score);
  const topInsights = domains
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map(d => ({ ...d, insight: getInsight(d.id, d.score) }));

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
      {/* Critical domains */}
      {critical.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-destructive uppercase tracking-wider mb-2 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" /> Domaines critiques
          </p>
          <div className="space-y-2">
            {critical.map(d => (
              <div key={d.id} className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-destructive/10 border border-destructive/20">
                <div className="flex items-center gap-2">
                  <span className="text-base">{d.icon}</span>
                  <span className="text-xs font-semibold text-foreground">{d.label}</span>
                </div>
                <span className="text-sm font-black " style={{ color: scoreColor(d.score) }}>
                  {d.score}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {critical.length === 0 && (
        <div className="px-3 py-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-center">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">✓ Aucun domaine critique</p>
          <p className="text-xs text-muted-foreground mt-1">Tous les indicateurs sont au-dessus du seuil</p>
        </div>
      )}

      {/* Top insights */}
      <div>
        <p className="text-xs font-semibold text-secondary uppercase tracking-wider mb-2 flex items-center gap-1">
          <Zap className="h-3 w-3" /> Micro-insights IA
        </p>
        <div className="space-y-2">
          {topInsights.map(d => {
            const screenMap: Record<string, string> = {
              gouvernance: 'gouvernance', finance: 'finance', operations: 'operationnel',
              rh: 'rh', risques: 'risque', pta: 'pta', innovation: 'ia_suta',
            } as const;
            return (
              <div key={d.id} className="px-3 py-2.5 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-xs">{d.icon}</span>
                  <span className="text-xs font-bold text-muted-foreground uppercase">{d.shortLabel}</span>
                </div>
                <p className="text-xs text-foreground/80 leading-relaxed">{d.insight}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <button onClick={() => setActiveScreen('ia_suta')} className="text-xs text-primary hover:text-primary/80 font-semibold transition-colors flex items-center gap-0.5">
                    <FileText className="h-2.5 w-2.5" /> Note
                  </button>
                  <button onClick={() => setActiveScreen((screenMap[d.id] || 'accueil') as ScreenId)} className="text-xs text-secondary hover:text-secondary/80 font-semibold transition-colors flex items-center gap-0.5">
                    <FolderOpen className="h-2.5 w-2.5" /> Dossier
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Root causes */}
      {critical.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Écarts majeurs</p>
          <ul className="space-y-1.5">
            {stats.budgetExecution < 20 && (
              <li className="text-xs text-foreground/70 flex items-start gap-1.5">
                <span className="text-destructive mt-0.5">▼</span> Budget : exécution à {Math.round(stats.budgetExecution)}% — blocage total
              </li>
            )}
            {stats.projectsEnRetard > 3 && (
              <li className="text-xs text-foreground/70 flex items-start gap-1.5">
                <span className="text-destructive mt-0.5">▼</span> {stats.projectsEnRetard} projets en retard significatif
              </li>
            )}
            {stats.ptaAvancement < 30 && (
              <li className="text-xs text-foreground/70 flex items-start gap-1.5">
                <span className="text-destructive mt-0.5">▼</span> PTA en arrêt — {Math.round(stats.ptaAvancement)}% d'avancement
              </li>
            )}
            {stats.risquesCritiques > 2 && (
              <li className="text-xs text-foreground/70 flex items-start gap-1.5">
                <span className="text-destructive mt-0.5">▼</span> {stats.risquesCritiques} risques au-dessus du seuil d'appétence
              </li>
            )}
          </ul>
        </div>
      )}

      {/* Action buttons */}
      <div className="space-y-2 pt-2">
        <Button
          size="sm"
          className="w-full"
          onClick={() => setActiveScreen('ia_suta')}
        >
          <FileText className="h-3.5 w-3.5 mr-2" />
          Générer note DG
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setActiveScreen('alertes_strategiques')}
        >
          <FolderOpen className="h-3.5 w-3.5 mr-2" />
          Voir dossiers bloquants
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setActiveScreen('gouvernance')}
        >
          <ArrowUpRight className="h-3.5 w-3.5 mr-2" />
          Escalader
        </Button>
      </div>
    </div>
  );
}

export function DgRightPanel({ stats, selectedDomain, onClearDomain }: DgRightPanelProps) {
  const domains = computeDomainScores(stats);

  return (
    <div className="h-full flex flex-col rounded-xl border border-border bg-card/80 backdrop-blur-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border bg-muted/50">
        {selectedDomain ? (
          <button
            onClick={onClearDomain}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3 w-3" />
            Retour aux alertes
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-destructive " />
            <span className="text-xs font-bold text-foreground uppercase tracking-wider">Centre d'Alerte DG</span>
          </div>
        )}
      </div>

      {/* Content */}
      {selectedDomain ? (
        <RadarDetailPanel domainId={selectedDomain} stats={stats} onClose={onClearDomain} />
      ) : (
        <AlertCenterContent stats={stats} domains={domains} />
      )}
    </div>
  );
}
