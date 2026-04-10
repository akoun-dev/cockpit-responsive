import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/stores/useAppStore';
import type { DashboardStats } from '@/hooks/useDashboardStats';
import type { ScreenId } from '@/types';
import { AlertTriangle, ArrowRight, TrendingUp, ShieldAlert, Target, FileText, X } from 'lucide-react';
import { DOMAIN_CONFIG, getInsight, scoreColor } from './StrategicRadar';

interface RadarDetailPanelProps {
  domainId: string | null;
  stats: DashboardStats;
  onClose: () => void;
}

interface DomainMeta {
  screenId: ScreenId;
  kpis: { label: string; value: string; status: 'ok' | 'warn' | 'danger' }[];
  causes: string[];
  alerts: string[];
  recommendations: string[];
  blockingDossiers: { name: string; amount: string }[];
}

function buildDomainMeta(id: string, s: DashboardStats): DomainMeta {
  const fmt = (n: number) => Math.round(n).toLocaleString('fr-FR');

  const base: DomainMeta = {
    screenId: 'gouvernance',
    kpis: [],
    causes: [],
    alerts: [],
    recommendations: [],
    blockingDossiers: [],
  };

  const map: Record<string, DomainMeta> = {
    gouvernance: {
      screenId: 'gouvernance',
      kpis: [
        { label: 'Health Score', value: `${fmt(s.healthScore)}/100`, status: s.healthScore >= 60 ? 'ok' : s.healthScore >= 30 ? 'warn' : 'danger' },
        { label: 'Décisions en attente', value: `${s.pendingDecisionsCount}`, status: s.pendingDecisionsCount > 5 ? 'danger' : 'ok' },
      ],
      causes: s.healthScore < 50 ? ['Score santé dégradé par les dimensions Finance et PTA'] : [],
      alerts: s.pendingDecisionsCount > 3 ? [`${s.pendingDecisionsCount} décisions en attente`] : [],
      recommendations: s.healthScore < 50
        ? ['Convoquer un comité de direction extraordinaire', 'Prioriser les décisions bloquantes']
        : ['Maintenir la cadence actuelle'],
      blockingDossiers: [],
    },
    finance: {
      screenId: 'finance',
      kpis: [
        { label: 'Exécution budgétaire', value: `${fmt(s.budgetExecution)}%`, status: s.budgetExecution >= 50 ? 'ok' : s.budgetExecution >= 20 ? 'warn' : 'danger' },
        { label: 'Budget engagé', value: `${fmt(s.budgetEngage)} FCFA`, status: 'ok' },
        { label: 'Budget disponible', value: `${fmt(s.budgetDisponible)} FCFA`, status: s.budgetDisponible < 0 ? 'danger' : 'ok' },
      ],
      causes: s.budgetExecution < 20
        ? [`${fmt(s.budgetTotal)} FCFA indisponibles à court terme`, 'Suspens validé retardé de plus de 5 jours']
        : [],
      alerts: s.budgetExecution === 0 ? ['ALERTE CRITIQUE : Exécution à 0%'] : [],
      recommendations: s.budgetExecution < 20
        ? ['Émettre une note d\'arbitrage DG-DFC', 'Débloquer les fonds à très courte échéance']
        : ['Poursuivre le rythme d\'exécution'],
      blockingDossiers: s.budgetExecution < 30
        ? [
            { name: 'Projet IvoirCloud', amount: `-${fmt(15000000)}` },
            { name: 'Lot 01 Centre Accès Numérique', amount: `${fmt(17574099)}` },
          ]
        : [],
    },
    operations: {
      screenId: 'operationnel',
      kpis: [
        { label: 'Projets total', value: `${s.projectsTotal}`, status: 'ok' },
        { label: 'En cours', value: `${s.projectsEnCours}`, status: 'ok' },
        { label: 'En retard', value: `${s.projectsEnRetard}`, status: s.projectsEnRetard > 3 ? 'danger' : s.projectsEnRetard > 0 ? 'warn' : 'ok' },
        { label: 'Critiques', value: `${s.projectsCritiques}`, status: s.projectsCritiques > 0 ? 'danger' : 'ok' },
      ],
      causes: s.projectsEnRetard > 3 ? ['Plusieurs projets structurants en dépassement de délai'] : [],
      alerts: s.projectsCritiques > 0 ? [`${s.projectsCritiques} projets à risque critique`] : [],
      recommendations: s.projectsEnRetard > 3
        ? ['Activer le plan de rattrapage', 'Réallouer les ressources disponibles']
        : ['Maintenir le suivi hebdomadaire'],
      blockingDossiers: [],
    },
    rh: {
      screenId: 'rh',
      kpis: [{ label: 'Effectifs suivis', value: 'Actifs', status: 'ok' }],
      causes: [],
      alerts: [],
      recommendations: ['Compléter la synchronisation RH depuis D365'],
      blockingDossiers: [],
    },
    risques: {
      screenId: 'risque',
      kpis: [
        { label: 'Risques total', value: `${s.risquesTotal}`, status: 'ok' },
        { label: 'Critiques', value: `${s.risquesCritiques}`, status: s.risquesCritiques > 0 ? 'danger' : 'ok' },
        { label: 'Modérés', value: `${s.risquesModeres}`, status: s.risquesModeres > 5 ? 'warn' : 'ok' },
      ],
      causes: s.risquesCritiques > 2 ? ['Exposition accrue sur les marchés critiques'] : [],
      alerts: s.risquesCritiques > 0 ? [`${s.risquesCritiques} risques au-dessus du seuil`] : [],
      recommendations: s.risquesCritiques > 2
        ? ['Activer le plan de mitigation', 'Mettre à jour la matrice des risques']
        : ['Risques sous contrôle — maintenir la veille'],
      blockingDossiers: [],
    },
    pta: {
      screenId: 'pta',
      kpis: [
        { label: 'Objectifs PTA', value: `${s.ptaObjectifs}`, status: 'ok' },
        { label: 'Avancement', value: `${fmt(s.ptaAvancement)}%`, status: s.ptaAvancement >= 50 ? 'ok' : s.ptaAvancement >= 20 ? 'warn' : 'danger' },
      ],
      causes: s.ptaAvancement < 20 ? ['Avancement PTA quasi nul — blocage exécution'] : [],
      alerts: s.ptaAvancement === 0 ? ['PTA à 0% d\'avancement'] : [],
      recommendations: s.ptaAvancement < 30
        ? ['Lancer un plan de relance PTA immédiat', 'Identifier les objectifs bloqués']
        : ['Continuer le suivi trimestriel'],
      blockingDossiers: [],
    },
    innovation: {
      screenId: 'operationnel',
      kpis: [
        { label: 'ISU', value: `${fmt(s.serviceUniverselIndex)}/100`, status: s.serviceUniverselIndex >= 50 ? 'ok' : 'warn' },
        { label: 'Zones couvertes', value: `${s.coverageZones}`, status: 'ok' },
        { label: 'Sites actifs', value: `${s.sitesActifs}`, status: 'ok' },
      ],
      causes: s.serviceUniverselIndex < 40 ? ['Couverture numérique insuffisante'] : [],
      alerts: [],
      recommendations: ['Accélérer le déploiement des sites en construction'],
      blockingDossiers: [],
    },
  };

  return map[id] ?? base;
}

const statusDot = (s: 'ok' | 'warn' | 'danger') => {
  if (s === 'ok') return 'bg-emerald-400';
  if (s === 'warn') return 'bg-orange-400';
  return 'bg-red-400';
};

export function RadarDetailPanel({ domainId, stats, onClose }: RadarDetailPanelProps) {
  const { setActiveScreen } = useAppStore();
  if (!domainId) return null;

  const config = DOMAIN_CONFIG.find((d) => d.id === domainId);
  const meta = buildDomainMeta(domainId, stats);
  const scores: Record<string, number> = {
    gouvernance: Math.min(stats.healthScore, 100),
    finance: Math.min(stats.budgetExecution, 100),
    operations: stats.projectsTotal > 0 ? (stats.projectsEnCours / stats.projectsTotal) * 100 : 0,
    rh: 65,
    risques: stats.risquesTotal > 0 ? Math.max(0, 100 - (stats.risquesCritiques / stats.risquesTotal) * 100) : 100,
    pta: Math.min(stats.ptaAvancement, 100),
    innovation: Math.min(stats.serviceUniverselIndex, 100),
  };
  const score = Math.round(scores[domainId] ?? 0);
  const isCrisis = score < 30;

  return (
    <div className="h-full flex flex-col overflow-y-auto rounded-xl border border-white/10 bg-[#0B132B]/80 backdrop-blur-xl animate-fade-in">
      {/* Crisis header */}
      <div className={`px-5 py-4 border-b border-white/10 flex items-start justify-between gap-3 ${isCrisis ? 'bg-red-500/10' : 'bg-white/5'}`}>
        <div className="flex-1">
          {isCrisis && (
            <p className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-1 flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" /> Secteur en crise. Arbitrage immédiat requis
            </p>
          )}
          <div className="flex items-center gap-2">
            <span className="text-xl">{config?.icon}</span>
            <span className="text-white font-bold text-lg">{config?.label}</span>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-3xl font-black" style={{ color: scoreColor(score) }}>
              {score}%
            </span>
            {isCrisis && (
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500/20 ml-1">
                <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
              </div>
            )}
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Micro-insight */}
        <div>
          <p className="text-xs font-semibold text-[hsl(25,87%,54%)] uppercase tracking-wider mb-2">Micro-insight :</p>
          <p className="text-sm font-bold text-white/90 leading-snug">
            {getInsight(domainId, score)}
          </p>
          {meta.causes.length > 0 && (
            <ul className="mt-2 space-y-1">
              {meta.causes.map((c, i) => (
                <li key={i} className="text-xs text-white/60 flex items-start gap-1.5">
                  <span className="text-red-400 mt-0.5">▼</span> {c}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* KPIs */}
        <div className="space-y-1.5">
          {meta.kpis.map((k) => (
            <div key={k.label} className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5">
              <div className="flex items-center gap-2">
                <div className={`h-1.5 w-1.5 rounded-full ${statusDot(k.status)}`} />
                <span className="text-xs text-white/70">{k.label}</span>
              </div>
              <span className="text-xs font-bold text-white/90">{k.value}</span>
            </div>
          ))}
        </div>

        {/* Recommendations */}
        {meta.recommendations.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-[hsl(25,87%,54%)] uppercase tracking-wider mb-2">
              Recommandations d'arbitrage :
            </p>
            <ul className="space-y-2">
              {meta.recommendations.map((r, i) => (
                <li key={i} className="text-xs text-white/80 flex items-start gap-2">
                  <span className="flex-shrink-0 mt-0.5 h-4 w-4 rounded-full bg-red-500/20 flex items-center justify-center">
                    <Target className="h-2.5 w-2.5 text-red-400" />
                  </span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Action button */}
        {isCrisis && (
          <Button
            size="sm"
            className="w-full bg-[hsl(211,65%,39%)] hover:bg-[hsl(211,65%,45%)] text-white border border-white/10"
            onClick={() => {
              onClose();
              setActiveScreen(meta.screenId);
            }}
          >
            <FileText className="h-3.5 w-3.5 mr-2" />
            Générer note d'arbitrage
          </Button>
        )}

        {/* Blocking dossiers */}
        {meta.blockingDossiers.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">
              DOSSIERS BLOQUANTS
            </p>
            <div className="space-y-1.5">
              {meta.blockingDossiers.map((d, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-red-400" />
                    <span className="text-xs text-white/80">{d.name}</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-white/70">{d.amount}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* See module */}
        <Button
          variant="outline"
          size="sm"
          className="w-full border-white/15 bg-white/5 hover:bg-white/10 text-white/80"
          onClick={() => {
            onClose();
            setActiveScreen(meta.screenId);
          }}
        >
          Voir le module {config?.shortLabel}
          <ArrowRight className="ml-2 h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
