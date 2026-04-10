import type { KpiStatus } from '@/types';

/* ─── Ratios OHADA ─── */

/** Écart en points entre valeur actuelle et cible */
export function calculateRatioDeviation(current: number, target: number): number {
  return Math.round((current - target) * 100) / 100;
}

/**
 * Statut d'un ratio OHADA:
 * Conforme si écart ≤ 20% de la cible
 * Attention si écart 20-40%
 * Non-conforme si écart > 40%
 */
export function getRatioStatus(
  current: number | null,
  target: number | null,
  lowerIsBetter = false,
): KpiStatus {
  if (current == null || target == null) return 'neutral';
  if (target === 0) return current === 0 ? 'green' : 'red';

  const ratio = current / target;
  if (lowerIsBetter) {
    if (ratio <= 1) return 'green';
    if (ratio <= 1.2) return 'orange';
    return 'red';
  }
  if (ratio >= 1) return 'green';
  if (ratio >= 0.8) return 'orange';
  return 'red';
}

export function getRatioStatusLabel(status: KpiStatus): string {
  switch (status) {
    case 'green': return 'Conforme';
    case 'orange': return 'Vigilance';
    case 'red': return 'Non-conforme';
    default: return 'N/A';
  }
}

/* ─── Calendrier de gouvernance ─── */

/**
 * Taux de réalisation du calendrier
 * Vert ≥ 80%, Orange 50-80%, Rouge < 50%
 */
export function calculateCompletionRate(completed: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100 * 100) / 100;
}

export function getCompletionStatus(rate: number): KpiStatus {
  if (rate >= 80) return 'green';
  if (rate >= 50) return 'orange';
  return 'red';
}

export function getCompletionLabel(rate: number): string {
  if (rate >= 80) return 'En bonne voie';
  if (rate >= 50) return 'Retard modéré';
  return 'Retard critique';
}

export function calculateOverdueRate(overdue: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((overdue / total) * 100 * 100) / 100;
}

export function getOverdueStatus(rate: number): KpiStatus {
  if (rate < 10) return 'green';
  if (rate <= 25) return 'orange';
  return 'red';
}

/* ─── Cycle P2P / SLA ─── */

/**
 * Conformité moyenne SLA P2P
 * Vert ≥ 90%, Orange 70-90%, Rouge < 70%
 */
export function getSlaStatus(compliance: number): KpiStatus {
  if (compliance >= 90) return 'green';
  if (compliance >= 70) return 'orange';
  return 'red';
}

export function getSlaStatusLabel(compliance: number): string {
  if (compliance >= 90) return 'Conforme';
  if (compliance >= 70) return 'Vigilance';
  return 'Non-conforme';
}

export function calculateAvgSlaCompliance(
  pipelines: { sla_compliance: number | null }[],
): number {
  if (pipelines.length === 0) return 100;
  const sum = pipelines.reduce((s, p) => s + (p.sla_compliance ?? 100), 0);
  return Math.round(sum / pipelines.length);
}

/* ─── Marchés publics ─── */

export function calculateMarketConformity(conforme: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((conforme / total) * 100 * 100) / 100;
}

export function getMarketConformityStatus(rate: number): KpiStatus {
  if (rate >= 90) return 'green';
  if (rate >= 70) return 'orange';
  return 'red';
}

/* ─── Taux de conformité global gouvernance ─── */

export interface GovernanceScorecard {
  ratioOHADA: KpiStatus;
  calendrier: KpiStatus;
  slaP2P: KpiStatus;
  global: KpiStatus;
}

/**
 * Compute overall governance compliance scorecard
 */
export function computeGovernanceScorecard(
  ratioOHADACompliance: number,
  calendarCompletionRate: number,
  avgSlaCompliance: number
): GovernanceScorecard {
  const ratioOHADA = ratioOHADACompliance >= 80 ? 'green' : ratioOHADACompliance >= 60 ? 'orange' : 'red';
  const calendrier = getCompletionStatus(calendarCompletionRate);
  const slaP2P = getSlaStatus(avgSlaCompliance);

  // Global = worst status
  const statuses = [ratioOHADA, calendrier, slaP2P];
  let global: KpiStatus = 'green';
  if (statuses.includes('red')) global = 'red';
  else if (statuses.includes('orange')) global = 'orange';

  return { ratioOHADA, calendrier, slaP2P, global };
}
