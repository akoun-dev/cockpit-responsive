import { useState, useMemo, useCallback } from 'react';
import type { DashboardStats } from '@/hooks/useDashboardStats';

export interface RadarDomain {
  id: string;
  label: string;
  shortLabel: string;
  score: number;
  icon: string;
}

interface StrategicRadarProps {
  stats: DashboardStats;
  onSegmentClick: (domainId: string) => void;
  activeDomain?: string | null;
}

const DOMAIN_CONFIG = [
  { id: 'gouvernance', label: 'Gouvernance', shortLabel: 'GOV', icon: '🏛' },
  { id: 'finance', label: 'Finance', shortLabel: 'FIN', icon: '💰' },
  { id: 'operations', label: 'Opérations', shortLabel: 'OPE', icon: '⚙️' },
  { id: 'rh', label: 'Ressources Humaines', shortLabel: 'RH', icon: '👥' },
  { id: 'risques', label: 'Risques & Conformité', shortLabel: 'RIS', icon: '🛡' },
  { id: 'pta', label: 'PTA / Exécution Stratégique', shortLabel: 'PTA', icon: '🎯' },
  { id: 'innovation', label: 'Innovation / SUTA IA', shortLabel: 'INN', icon: '🚀' },
];

function computeDomainScores(s: DashboardStats): RadarDomain[] {
  const projetScore = s.projectsTotal > 0 ? (s.projectsEnCours / s.projectsTotal) * 100 : 0;
  const risqueScore = s.risquesTotal > 0 ? Math.max(0, 100 - (s.risquesCritiques / s.risquesTotal) * 100) : 100;

  const scores: Record<string, number> = {
    gouvernance: Math.min(s.healthScore, 100),
    finance: Math.min(s.budgetExecution, 100),
    operations: Math.min(projetScore, 100),
    rh: 65,
    risques: risqueScore,
    pta: Math.min(s.ptaAvancement, 100),
    innovation: Math.min(s.serviceUniverselIndex, 100),
  };

  return DOMAIN_CONFIG.map((d) => ({
    ...d,
    score: Math.round(scores[d.id] ?? 0),
  }));
}

function getInsight(id: string, score: number): string {
  if (id === 'finance' && score < 20) return 'Effondrement lié au blocage de 39,9 Mds. Recommandation : générer une note d\'arbitrage.';
  if (id === 'finance') return `Exécution budgétaire à ${score}%. Suivi renforcé recommandé.`;
  if (id === 'operations' && score < 40) return '3 projets structurants dépassent le seuil de retard.';
  if (id === 'operations') return `${score}% des projets en cours. Cadence normale.`;
  if (id === 'risques' && score < 50) return 'Exposition accrue sur les marchés critiques.';
  if (id === 'risques') return 'Risques sous contrôle. Matrice à jour.';
  if (id === 'pta' && score < 30) return 'PTA en arrêt total. Plan de relance requis.';
  if (id === 'pta') return `Avancement PTA à ${score}%. Objectifs en progression.`;
  if (id === 'gouvernance') return `Score santé global : ${score}/100.`;
  if (id === 'rh') return 'Effectifs stables. Taux de présence conforme.';
  if (id === 'innovation') return `Indice Service Universel : ${score}/100.`;
  return `Score : ${score}/100`;
}

function scoreColor(score: number): string {
  if (score >= 70) return 'hsl(152, 60%, 35%)';
  if (score >= 40) return 'hsl(25, 87%, 45%)';
  return 'hsl(0, 72%, 45%)';
}

function scoreGlow(score: number): string {
  if (score >= 70) return '0 0 12px hsl(152, 60%, 35%)';
  if (score >= 40) return '0 0 12px hsl(25, 87%, 45%)';
  return '0 0 18px hsl(0, 72%, 45%)';
}

const CX = 250;
const CY = 250;
const R_MAX = 200;
const LEVELS = [25, 50, 75, 100];
const N = 7;
const CRITICAL_THRESHOLD = 40;

function polarToXY(angle: number, radius: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: CX + radius * Math.cos(rad), y: CY + radius * Math.sin(rad) };
}

export function StrategicRadar({ stats, onSegmentClick, activeDomain }: StrategicRadarProps) {
  const [hoveredDomain, setHoveredDomain] = useState<string | null>(null);
  const domains = useMemo(() => computeDomainScores(stats), [stats]);
  const angleStep = 360 / N;

  const gridPolygons = useMemo(
    () =>
      LEVELS.map((level) => {
        const r = (level / 100) * R_MAX;
        return Array.from({ length: N }, (_, i) => {
          const { x, y } = polarToXY(i * angleStep, r);
          return `${x},${y}`;
        }).join(' ');
      }),
    [angleStep]
  );

  const dataPoints = useMemo(
    () =>
      domains.map((d, i) => {
        const r = Math.max((d.score / 100) * R_MAX, 12);
        return { ...polarToXY(i * angleStep, r), score: d.score, id: d.id };
      }),
    [domains, angleStep]
  );

  const dataPolygon = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');

  const labelPositions = useMemo(
    () =>
      domains.map((d, i) => {
        const { x, y } = polarToXY(i * angleStep, R_MAX + 36);
        return { ...d, x, y };
      }),
    [domains, angleStep]
  );

  const handleClick = useCallback(
    (id: string) => onSegmentClick(id),
    [onSegmentClick]
  );

  // Theme-aware colors using CSS variables
  const gridStroke = 'hsl(var(--muted-foreground))';
  const gridOpacity = 0.25;
  const axisOpacity = 0.2;
  const labelFill = 'hsl(var(--foreground))';
  const centerLabelFill = 'hsl(var(--muted-foreground))';

  return (
    <div className="relative flex items-center justify-center w-full">
      {/* Light background circle for contrast */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[85%] aspect-square rounded-full bg-muted/30" />
      </div>
      <svg viewBox="0 0 500 500" className="w-full max-w-[600px] h-auto select-none relative z-10" role="img" aria-label="Radar stratégique ANSUT">
        <defs>
          <radialGradient id="radarFill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="hsl(211,65%,50%)" stopOpacity="0.25" />
            <stop offset="70%" stopColor="hsl(211,65%,39%)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="hsl(25,87%,54%)" stopOpacity="0.05" />
          </radialGradient>
          <filter id="polyGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="warnGlow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Faint radial rings */}
        {[80, 140, 190].map((r, i) => (
          <circle key={i} cx={CX} cy={CY} r={r} fill="none" stroke={gridStroke} strokeWidth="0.5" opacity={0.1} />
        ))}

        {/* Concentric heptagonal grid */}
        {gridPolygons.map((pts, i) => (
          <polygon
            key={i}
            points={pts}
            fill="none"
            stroke={gridStroke}
            strokeWidth="0.7"
            opacity={gridOpacity}
          />
        ))}

        {/* Axis lines */}
        {domains.map((_, i) => {
          const { x, y } = polarToXY(i * angleStep, R_MAX);
          return (
            <line
              key={i}
              x1={CX} y1={CY} x2={x} y2={y}
              stroke={gridStroke}
              strokeWidth="0.7"
              opacity={axisOpacity}
            />
          );
        })}

        {/* Data polygon */}
        <polygon
          points={dataPolygon}
          fill="url(#radarFill)"
          stroke="hsl(211,80%,55%)"
          strokeWidth="2"
          strokeLinejoin="round"
          filter="url(#polyGlow)"
          className="transition-all duration-1000 ease-out"
        />

        {/* Critical connection lines */}
        {dataPoints.map((p, i) => {
          if (domains[i].score >= CRITICAL_THRESHOLD) return null;
          return (
            <line
              key={`crit-${i}`}
              x1={CX} y1={CY} x2={p.x} y2={p.y}
              stroke="hsl(0,72%,55%)"
              strokeWidth="1.5"
              strokeDasharray="4 3"
              opacity="0.6"
              filter="url(#warnGlow)"
            />
          );
        })}

        {/* Data points */}
        {dataPoints.map((p, i) => {
          const d = domains[i];
          const isCritical = d.score < CRITICAL_THRESHOLD;
          const isActive = activeDomain === d.id || hoveredDomain === d.id;
          const color = scoreColor(d.score);
          return (
            <g key={d.id}>
              <circle
                cx={p.x} cy={p.y} r={24}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredDomain(d.id)}
                onMouseLeave={() => setHoveredDomain(null)}
                onClick={() => handleClick(d.id)}
              />
              {isActive && (
                <circle cx={p.x} cy={p.y} r={14} fill="none" stroke={color} strokeWidth="1" opacity="0.4">
                  <animate attributeName="r" values="10;18;10" dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.5;0;0.5" dur="2s" repeatCount="indefinite" />
                </circle>
              )}
              <circle
                cx={p.x} cy={p.y}
                r={isActive ? 7 : 5}
                fill={color}
                stroke="hsl(var(--background))"
                strokeWidth="1.5"
                style={{ filter: `drop-shadow(${scoreGlow(d.score)})` }}
                className="transition-all duration-300"
              />
              {isCritical && (
                <>
                  <circle cx={p.x} cy={p.y} r="5" fill="hsl(0,72%,55%)" opacity="0.6">
                    <animate attributeName="r" values="5;14;5" dur="2s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.6;0;0.6" dur="2s" repeatCount="indefinite" />
                  </circle>
                  {d.score <= 20 && (
                    <circle cx={p.x} cy={p.y} r="8" fill="hsl(0,72%,45%)" opacity="0.4">
                      <animate attributeName="r" values="8;22;8" dur="2.5s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.4;0;0.4" dur="2.5s" repeatCount="indefinite" />
                    </circle>
                  )}
                  <g transform={`translate(${p.x - 8}, ${p.y - 22})`} filter="url(#warnGlow)">
                    <polygon points="8,0 16,14 0,14" fill="hsl(25,87%,54%)" stroke="hsl(0,72%,55%)" strokeWidth="1" />
                    <text x="8" y="12" textAnchor="middle" fill="white" fontSize="9" fontWeight="800">!</text>
                  </g>
                </>
              )}
            </g>
          );
        })}

        {/* Labels */}
        {labelPositions.map((d) => {
          const isActive = activeDomain === d.id || hoveredDomain === d.id;
          const color = scoreColor(d.score);
          return (
            <g key={d.id + '-label'} className="cursor-pointer" onClick={() => handleClick(d.id)}>
              <text
                x={d.x}
                y={d.y - 10}
                textAnchor="middle"
                fill={labelFill}
                fontSize="12"
                fontWeight="700"
                letterSpacing="0.5"
                opacity={isActive ? 1 : 0.75}
                className="transition-all duration-200"
              >
                {d.label}
              </text>
              <text
                x={d.x}
                y={d.y + 8}
                textAnchor="middle"
                fill={color}
                fontSize="16"
                fontWeight="900"
                style={{ filter: `drop-shadow(${scoreGlow(d.score)})` }}
                className="transition-all duration-200"
              >
                {d.score}%
              </text>
            </g>
          );
        })}

        {/* Center label */}
        <text x={CX} y={CY - 12} textAnchor="middle" fill={centerLabelFill} fontSize="7" fontWeight="600" letterSpacing="2" opacity="0.5">
          ÉTAT SYSTÉMIQUE
        </text>
        <text x={CX} y={CY - 2} textAnchor="middle" fill={centerLabelFill} fontSize="8" fontWeight="700" letterSpacing="1.5" opacity="0.6">
          ANSUT
        </text>
        <text x={CX} y={CY + 16} textAnchor="middle" fill={labelFill} fontSize="24" fontWeight="900">
          {Math.round(domains.reduce((a, d) => a + d.score, 0) / N)}%
        </text>
      </svg>

      {/* Tooltip on hover */}
      {hoveredDomain && !activeDomain && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 max-w-xs px-4 py-3 rounded-xl bg-card/90 backdrop-blur-xl border border-border shadow-2xl text-foreground text-xs leading-relaxed animate-fade-in pointer-events-none z-20">
          <p className="font-bold text-sm mb-1">
            {domains.find((d) => d.id === hoveredDomain)?.icon}{' '}
            {domains.find((d) => d.id === hoveredDomain)?.label}
          </p>
          <p className="text-muted-foreground">
            {getInsight(hoveredDomain, domains.find((d) => d.id === hoveredDomain)?.score ?? 0)}
          </p>
        </div>
      )}
    </div>
  );
}

export { computeDomainScores, DOMAIN_CONFIG, getInsight, scoreColor };
