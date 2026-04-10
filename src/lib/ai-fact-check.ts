import type { DashboardStats } from '@/hooks/useDashboardStats';

export interface FactCheckResult {
  claim: string;
  claimedValue: number;
  actualValue: number;
  match: boolean;
  source: string;
  sourceTable: string;
  updatedLabel: string;
}

interface KnownMetric {
  patterns: RegExp[];
  extract: (stats: DashboardStats) => number;
  source: string;
  sourceTable: string;
}

const KNOWN_METRICS: KnownMetric[] = [
  {
    patterns: [/health\s*score[^\d]*(\d+(?:[.,]\d+)?)/gi, /score\s*(?:de\s*)?santé[^\d]*(\d+(?:[.,]\d+)?)/gi],
    extract: (s) => Math.round(s.healthScore),
    source: 'Health Score (composite)',
    sourceTable: 'projects, risks, pta_objectives, direction_budgets',
  },
  {
    patterns: [/(\d+)\s*projets?\s*(?:au\s*total|total|identifié|répertorié)/gi, /(?:portefeuille|total)[^\d]*(\d+)\s*projets?/gi],
    extract: (s) => s.projectsTotal,
    source: 'Nombre total de projets',
    sourceTable: 'projects',
  },
  {
    patterns: [/(\d+)\s*projets?\s*en\s*cours/gi],
    extract: (s) => s.projectsEnCours,
    source: 'Projets en cours',
    sourceTable: 'projects (status=en_cours)',
  },
  {
    patterns: [/(\d+)\s*risques?\s*critiques?/gi],
    extract: (s) => s.risquesCritiques,
    source: 'Risques critiques',
    sourceTable: 'risks (residual_risk_score≥9)',
  },
  {
    patterns: [/PTA[^\d]*(\d+(?:[.,]\d+)?)\s*%/gi, /avancement[^\d]*(\d+(?:[.,]\d+)?)\s*%/gi],
    extract: (s) => Math.round(s.ptaAvancement * 10) / 10,
    source: 'Avancement PTA',
    sourceTable: 'pta_objectives',
  },
  {
    patterns: [/budget[^\d]*(\d+(?:[.,]\d+)?)\s*%/gi, /exécution\s*(?:budgétaire)?[^\d]*(\d+(?:[.,]\d+)?)\s*%/gi],
    extract: (s) => Math.round(s.budgetExecution * 10) / 10,
    source: 'Exécution budgétaire',
    sourceTable: 'direction_budgets',
  },
  {
    patterns: [/(\d+)\s*décisions?\s*(?:en\s*attente|pending)/gi],
    extract: (s) => s.pendingDecisionsCount,
    source: 'Décisions en attente',
    sourceTable: 'pending_decisions (status=pending)',
  },
];

function parseNumber(raw: string): number {
  return parseFloat(raw.replace(',', '.'));
}

export function factCheckAiText(text: string, stats: DashboardStats): FactCheckResult[] {
  const results: FactCheckResult[] = [];
  const seen = new Set<string>();

  for (const metric of KNOWN_METRICS) {
    for (const pattern of metric.patterns) {
      const re = new RegExp(pattern.source, pattern.flags);
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        const claimedValue = parseNumber(m[1]);
        if (isNaN(claimedValue)) continue;
        const key = `${metric.source}:${claimedValue}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const actualValue = metric.extract(stats);
        const tolerance = actualValue === 0 ? 0.5 : Math.max(1, actualValue * 0.05);
        const match = Math.abs(claimedValue - actualValue) <= tolerance;

        results.push({
          claim: m[0],
          claimedValue,
          actualValue,
          match,
          source: metric.source,
          sourceTable: metric.sourceTable,
          updatedLabel: 'Temps réel',
        });
      }
    }
  }

  return results;
}

export function getFactCheckSummary(results: FactCheckResult[]): {
  total: number;
  verified: number;
  mismatches: number;
  label: string;
  status: 'verified' | 'warning' | 'none';
} {
  if (results.length === 0) return { total: 0, verified: 0, mismatches: 0, label: 'Aucun chiffre détecté', status: 'none' };
  const verified = results.filter((r) => r.match).length;
  const mismatches = results.length - verified;
  const status = mismatches > 0 ? 'warning' : 'verified';
  const label = mismatches > 0
    ? `${verified}/${results.length} vérifiés · ${mismatches} écart${mismatches > 1 ? 's' : ''}`
    : `${verified}/${results.length} chiffres vérifiés ✓`;
  return { total: results.length, verified, mismatches, label, status };
}
