/**
 * Business rules and calculation formulas from documentation (Feb 2026)
 * Source: DOCUMENTATION_REGLES_METIER.md
 */

// ============= RISK SCORING =============

/** Score = Probabilité × Impact (1-5 each, max 25) */
export function computeRiskScore(probability: number, impact: number): number {
  return Math.max(0, Math.min(25, probability * impact));
}

/**
 * Risk severity from score (5-level scale per doc)
 * 1-5: Faible, 6-10: Moyen, 12-15: Élevé, 16-20: Très élevé, 25: Critique
 */
export type RiskSeverity = 'critical' | 'very_high' | 'high' | 'medium' | 'low';

export function getRiskSeverity(score: number): RiskSeverity {
  if (score >= 25) return 'critical';
  if (score >= 16) return 'very_high';
  if (score >= 12) return 'high';
  if (score >= 6) return 'medium';
  return 'low';
}

/** Risk severity label in French */
export function getRiskSeverityLabel(severity: RiskSeverity): string {
  const labels: Record<RiskSeverity, string> = {
    critical: 'Critique',
    very_high: 'Très élevé',
    high: 'Élevé',
    medium: 'Moyen',
    low: 'Faible',
  };
  return labels[severity];
}

/** Risk severity color */
export function getRiskSeverityColor(severity: string): string {
  switch (severity) {
    case 'critical': return 'bg-red-900/20 text-red-900';
    case 'very_high': return 'bg-red-100 text-red-700';
    case 'high': return 'bg-orange-100 text-orange-700';
    case 'medium': return 'bg-yellow-100 text-yellow-700';
    case 'low': return 'bg-green-100 text-green-700';
    default: return 'bg-muted text-muted-foreground';
  }
}

/**
 * Generate 5×5 risk matrix with scores and severities
 */
export function generateRiskMatrix(): { probability: number; impact: number; score: number; severity: RiskSeverity }[][] {
  const matrix: { probability: number; impact: number; score: number; severity: RiskSeverity }[][] = [];
  for (let p = 5; p >= 1; p--) {
    const row: typeof matrix[0] = [];
    for (let i = 1; i <= 5; i++) {
      const score = computeRiskScore(p, i);
      row.push({ probability: p, impact: i, score, severity: getRiskSeverity(score) });
    }
    matrix.push(row);
  }
  return matrix;
}

/** Degré de Maîtrise des Risques (DMR) */
export function computeDMR(controlledRisks: number, totalRisks: number): number {
  if (totalRisks === 0) return 0;
  return Math.round((controlledRisks / totalRisks) * 100 * 100) / 100;
}

/** DMR interpretation per doc thresholds */
export function getDMRInterpretation(dmr: number): { label: string; status: 'green' | 'orange' | 'red' } {
  if (dmr >= 70) return { label: 'Bonne maîtrise', status: 'green' };
  if (dmr >= 50) return { label: 'Maîtrise acceptable', status: 'orange' };
  if (dmr >= 30) return { label: 'Maîtrise insuffisante', status: 'red' };
  return { label: 'Maîtrise faible', status: 'red' };
}

/** Risk resolution rate */
export function computeRiskResolutionRate(resolved: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((resolved / total) * 100 * 100) / 100;
}

/** Project risk indicator: Critiques×3 + Élevés×2 + Moyens×1 */
export function computeProjectRiskIndicator(
  criticalCount: number,
  highCount: number,
  mediumCount: number
): number {
  return criticalCount * 3 + highCount * 2 + mediumCount * 1;
}

export function getProjectRiskLevel(indicator: number): { label: string; status: 'green' | 'orange' | 'red' } {
  if (indicator > 20) return { label: 'Critique', status: 'red' };
  if (indicator >= 11) return { label: 'Élevé', status: 'red' };
  if (indicator >= 6) return { label: 'Moyen', status: 'orange' };
  return { label: 'Faible', status: 'green' };
}

// ============= PROJECTS =============

/**
 * Project Health Index (Indice de Santé)
 * = 40% Avancement + 40% Exécution budgétaire + 20% Respect calendaire
 */
export function computeProjectHealthIndex(
  progressRate: number,
  budgetExecutionRate: number,
  scheduleComplianceRate: number
): number {
  return Math.round(
    (progressRate * 0.4 + budgetExecutionRate * 0.4 + scheduleComplianceRate * 0.2) * 100
  ) / 100;
}

export function getProjectHealthStatus(index: number): { label: string; status: 'green' | 'orange' | 'red' } {
  if (index >= 75) return { label: 'Bon', status: 'green' };
  if (index >= 50) return { label: 'Attention', status: 'orange' };
  return { label: 'Critique', status: 'red' };
}

/** Schedule variance in days */
export function computeScheduleVariance(plannedEnd: Date, actualEnd: Date): number {
  return Math.round((actualEnd.getTime() - plannedEnd.getTime()) / (1000 * 60 * 60 * 24));
}

export function getScheduleVarianceStatus(days: number): { label: string; status: 'green' | 'orange' | 'red' } {
  if (days <= 0) return { label: `${Math.abs(days)}j d'avance`, status: 'green' };
  if (days <= 7) return { label: `${days}j de retard`, status: 'orange' };
  return { label: `${days}j de retard`, status: 'red' };
}

/** Project advancement rate */
export function computeAdvancementRate(completedTasks: number, totalTasks: number): number {
  if (totalTasks === 0) return 0;
  return Math.round((completedTasks / totalTasks) * 100 * 100) / 100;
}

// ============= P2P SLA =============

/** SLA targets in hours per step (from doc table) */
export const P2P_SLA_TARGETS: Record<string, number> = {
  DA: 24,
  VAL: 24,
  REC: 24,
  BC: 48,
  LIVR: 120,
  SF: 48,
  PAY: 72,
};

/** P2P steps in order */
export const P2P_STEPS = ['DA', 'VAL', 'REC', 'BC', 'LIVR', 'SF', 'PAY'] as const;
export type P2PStep = typeof P2P_STEPS[number];

/** P2P step labels */
export const P2P_STEP_LABELS: Record<P2PStep, string> = {
  DA: 'Demande d\'Achat',
  VAL: 'Validation',
  REC: 'Réception',
  BC: 'Bon de Commande',
  LIVR: 'Livraison',
  SF: 'Saisie Facture',
  PAY: 'Paiement',
};

/** P2P SLA status calculation (from doc) */
export function computeSLAStatus(
  stepCreatedAt: Date,
  step: string,
  now: Date = new Date()
): 'on_track' | 'warning' | 'overdue' | 'critical' {
  const slaHours = P2P_SLA_TARGETS[step] || 24;
  const elapsedMs = now.getTime() - stepCreatedAt.getTime();
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  const remainingHours = slaHours - elapsedHours;

  if (remainingHours <= 0) {
    return Math.abs(remainingHours) > slaHours * 0.5 ? 'critical' : 'overdue';
  }
  if (remainingHours < slaHours * 0.25) return 'warning';
  return 'on_track';
}

/** SLA status color */
export function getSLAStatusColor(status: string): string {
  switch (status) {
    case 'on_track': return 'bg-green-100 text-green-700';
    case 'warning': return 'bg-yellow-100 text-yellow-700';
    case 'overdue': return 'bg-orange-100 text-orange-700';
    case 'critical': return 'bg-red-100 text-red-700';
    default: return 'bg-muted text-muted-foreground';
  }
}

/** SLA status label */
export function getSLAStatusLabel(status: string): string {
  switch (status) {
    case 'on_track': return 'Dans les temps';
    case 'warning': return 'Attention';
    case 'overdue': return 'En retard';
    case 'critical': return 'Critique';
    default: return 'Inconnu';
  }
}

/** P2P escalation levels (from doc) */
export const P2P_ESCALATION_LEVELS = [
  { level: 'N1', delayHours: 48, recipient: 'Chef de service', description: '48h de retard' },
  { level: 'N2', delayHours: 72, recipient: 'Directeur', description: '72h de retard' },
  { level: 'N3', delayHours: 96, recipient: 'DG', description: '96h de retard' },
] as const;

/** Determine escalation level from delay hours */
export function getEscalationLevel(delayHours: number): typeof P2P_ESCALATION_LEVELS[number] | null {
  if (delayHours >= 96) return P2P_ESCALATION_LEVELS[2];
  if (delayHours >= 72) return P2P_ESCALATION_LEVELS[1];
  if (delayHours >= 48) return P2P_ESCALATION_LEVELS[0];
  return null;
}

/**
 * Determine current P2P step using FORWARD logic (from doc):
 * Si DA existe ET VAL n'existe pas → DA
 * Si VAL existe ET REC n'existe pas → VAL
 * etc.
 */
export function determineCurrentStep(stepDates: Record<string, string | null>): P2PStep {
  for (let i = 0; i < P2P_STEPS.length; i++) {
    const step = P2P_STEPS[i];
    const nextStep = P2P_STEPS[i + 1];
    if (stepDates[step] && (!nextStep || !stepDates[nextStep])) {
      return step;
    }
  }
  return 'DA';
}

/** Check if P2P pipeline is completed */
export function isP2PCompleted(stepDates: Record<string, string | null>): boolean {
  return !!stepDates['PAY'];
}

/** P2P conformity rate */
export function computeP2PConformityRate(conformBCs: number, totalBCs: number): number {
  if (totalBCs === 0) return 0;
  return Math.round((conformBCs / totalBCs) * 100 * 100) / 100;
}

/** SMS cost calculation (Azure rate ~0.05 USD/SMS) */
export function computeSMSCost(smsCount: number, unitRate: number = 0.05): number {
  return Math.round(smsCount * unitRate * 100) / 100;
}

// ============= DECISION PRIORITY =============

/** Decision priority = Urgency × Impact (1-5 each) */
export function computeDecisionPriority(urgency: number, impact: number): number {
  return urgency * impact;
}

/** Decision priority label */
export function getDecisionPriorityLabel(score: number): 'critical' | 'high' | 'medium' | 'low' {
  if (score >= 20) return 'critical';
  if (score >= 12) return 'high';
  if (score >= 6) return 'medium';
  return 'low';
}

export function getDecisionPriorityColor(priority: string): string {
  switch (priority) {
    case 'critical': return 'bg-red-100 text-red-700';
    case 'high': return 'bg-orange-100 text-orange-700';
    case 'medium': return 'bg-yellow-100 text-yellow-700';
    case 'low': return 'bg-green-100 text-green-700';
    default: return 'bg-muted text-muted-foreground';
  }
}

/** Decision deadline status (from doc thresholds) */
export function getDecisionDeadlineStatus(deadline: Date, now: Date = new Date()): {
  label: string;
  status: 'green' | 'orange' | 'red';
} {
  const diffDays = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return { label: 'En retard', status: 'red' };
  if (diffDays < 1) return { label: 'Priorité critique', status: 'red' };
  if (diffDays < 3) return { label: 'Priorité haute', status: 'orange' };
  if (diffDays < 7) return { label: 'Priorité moyenne', status: 'orange' };
  return { label: 'Basse priorité', status: 'green' };
}

// ============= PLAN STRATEGIQUE =============

/** Axis progression = average of objective progressions */
export function computeAxisProgression(objectiveProgressions: number[]): number {
  if (objectiveProgressions.length === 0) return 0;
  return Math.round(
    objectiveProgressions.reduce((sum, p) => sum + p, 0) / objectiveProgressions.length * 100
  ) / 100;
}

/** Global strategic plan progression = average of 4 axes */
export function computeGlobalProgression(axisProgressions: number[]): number {
  return computeAxisProgression(axisProgressions);
}

/** KPI trend calculation */
export function computeKpiTrend(currentValue: number, previousValue: number): {
  percentage: number;
  direction: 'up' | 'down' | 'stable';
  label: string;
} {
  if (previousValue === 0) return { percentage: 0, direction: 'stable', label: '→ Stable' };
  const pct = Math.round(((currentValue - previousValue) / previousValue) * 100 * 100) / 100;
  const direction = pct > 0 ? 'up' as const : pct < 0 ? 'down' as const : 'stable' as const;
  const label = direction === 'up' ? `↑ ${pct}%` : direction === 'down' ? `↓ ${Math.abs(pct)}%` : '→ Stable';
  return { percentage: pct, direction, label };
}

// ============= CARTOGRAPHIE =============

/** Haversine distance between two GPS points (km) */
export function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

/** Validate GPS coordinates for Côte d'Ivoire */
export function isValidCICoordinates(lat: number, lng: number): boolean {
  return lat >= 4.0 && lat <= 10.7 && lng >= -8.6 && lng <= -2.5;
}

/** Centroid of polygon */
export function computeCentroid(coordinates: { lat: number; lng: number }[]): { lat: number; lng: number } {
  if (coordinates.length === 0) return { lat: 0, lng: 0 };
  const lat = coordinates.reduce((s, c) => s + c.lat, 0) / coordinates.length;
  const lng = coordinates.reduce((s, c) => s + c.lng, 0) / coordinates.length;
  return { lat, lng };
}

/** Polygon area using Shoelace formula (approximate for small surfaces, in km²) */
export function computePolygonArea(coordinates: { lat: number; lng: number }[]): number {
  if (coordinates.length < 3) return 0;
  const degToKm = 111.32; // approximate km per degree at equator
  let area = 0;
  const n = coordinates.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const xi = coordinates[i].lng * degToKm * Math.cos((coordinates[i].lat * Math.PI) / 180);
    const yi = coordinates[i].lat * degToKm;
    const xj = coordinates[j].lng * degToKm * Math.cos((coordinates[j].lat * Math.PI) / 180);
    const yj = coordinates[j].lat * degToKm;
    area += xi * yj - xj * yi;
  }
  return Math.round(Math.abs(area / 2) * 100) / 100;
}

// ============= RH =============

/** Gender ratio */
export function computeGenderRatio(males: number, females: number): number {
  if (females === 0) return males > 0 ? Infinity : 0;
  return Math.round((males / females) * 100) / 100;
}

/** Gender ratio interpretation */
export function getGenderRatioInterpretation(ratio: number): string {
  if (ratio > 1) return 'Plus d\'hommes';
  if (ratio === 1) return 'Parité';
  return 'Plus de femmes';
}

/** Gender percentage */
export function computeGenderPercentage(count: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((count / total) * 100 * 10) / 10;
}

/** Direction share */
export function computeDirectionShare(directionCount: number, totalCount: number): number {
  if (totalCount === 0) return 0;
  return Math.round((directionCount / totalCount) * 100);
}

// ============= OPERATIONNEL =============

/** Network coverage */
export function computeNetworkCoverage(coveredPopulation: number, totalPopulation: number): number {
  if (totalPopulation === 0) return 0;
  return Math.round((coveredPopulation / totalPopulation) * 100 * 100) / 100;
}

/** Service availability */
export function computeAvailability(activeTime: number, totalTime: number): number {
  if (totalTime === 0) return 0;
  return Math.round((activeTime / totalTime) * 100 * 100) / 100;
}

/** Availability level per doc thresholds */
export function getAvailabilityLevel(availability: number): { label: string; status: 'green' | 'orange' | 'red' } {
  if (availability >= 99.9) return { label: 'Excellent', status: 'green' };
  if (availability >= 99) return { label: 'Bon', status: 'green' };
  if (availability >= 95) return { label: 'Acceptable', status: 'orange' };
  return { label: 'Faible', status: 'red' };
}

/** Fiber deployment rate */
export function computeFiberDeploymentRate(deployed: number, planned: number): number {
  if (planned === 0) return 0;
  return Math.round((deployed / planned) * 100);
}
