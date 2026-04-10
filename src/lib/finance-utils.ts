import type { KpiStatus } from '@/types';

/* ─── Taux d'exécution budgétaire ─── */
export function calculateExecutionRate(executed: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((executed / total) * 100 * 100) / 100;
}

/**
 * Execution status per doc:
 * Vert: 50-100%, Orange: 30-50%, Rouge: <30% ou >100%
 */
export function getExecutionStatus(rate: number): KpiStatus {
  if (rate > 100) return 'red';
  if (rate >= 50) return 'green';
  if (rate >= 30) return 'orange';
  return 'red';
}

export function getExecutionStatusLabel(rate: number): string {
  if (rate > 100) return 'Dépassement';
  if (rate >= 50) return 'En bonne voie';
  if (rate >= 30) return 'Retard modéré';
  return 'Retard critique';
}

/* ─── Croissance budgétaire N vs N-1 ─── */
export function calculateBudgetGrowth(budgetN: number, budgetN1: number): number {
  if (budgetN1 === 0) return 0;
  return Math.round(((budgetN - budgetN1) / budgetN1) * 100 * 100) / 100;
}

export function getGrowthStatus(growth: number): KpiStatus {
  if (growth >= 0 && growth <= 20) return 'green';
  if (growth > 20 && growth <= 50) return 'orange';
  if (growth < -20) return 'red';
  return 'red'; // > 50%
}

export function getGrowthLabel(growth: number): string {
  if (growth > 0) return 'Augmentation du budget';
  if (growth < 0) return 'Réduction du budget';
  return 'Budget stable';
}

/* ─── Répartition budgétaire par direction ─── */
export interface BudgetAllocation {
  direction: string;
  budget: number;
  percentage: number;
}

export function calculateBudgetAllocation(
  budgets: { direction: string; budget: number }[]
): BudgetAllocation[] {
  const total = budgets.reduce((s, b) => s + b.budget, 0);
  if (total === 0) return [];
  return budgets.map((b) => ({
    direction: b.direction,
    budget: b.budget,
    percentage: Math.round((b.budget / total) * 100 * 100) / 100,
  }));
}

/**
 * Concentration alert: Rouge si une direction dépasse 80% du budget total
 */
export function getConcentrationStatus(maxPct: number): KpiStatus {
  if (maxPct > 80) return 'red';
  if (maxPct >= 50) return 'orange';
  return 'green';
}

export function getConcentrationLabel(maxPct: number): string {
  if (maxPct > 80) return 'Concentration excessive';
  if (maxPct >= 50) return 'Concentration élevée';
  return 'Répartition équilibrée';
}

/* ─── Écart budgétaire ─── */
export interface BudgetVariance {
  absolute: number;
  relative: number;
  status: 'under' | 'over' | 'on-track';
  label: string;
}

/**
 * Budget variance with doc thresholds:
 * Alertes à ±10% et ±20%
 */
export function calculateBudgetVariance(
  planned: number,
  executed: number
): BudgetVariance {
  if (planned === 0) return { absolute: 0, relative: 0, status: 'on-track', label: 'Conforme' };
  const absolute = planned - executed;
  const relative = Math.round((absolute / planned) * 100 * 100) / 100;

  let status: BudgetVariance['status'] = 'on-track';
  let label = 'Conforme';
  if (relative > 10) { status = 'under'; label = 'Sous-exécution'; }
  if (relative < -10) { status = 'over'; label = 'Dépassement'; }

  return { absolute, relative, status, label };
}

export function getVarianceStatus(relativeVariance: number): KpiStatus {
  const abs = Math.abs(relativeVariance);
  if (abs <= 10) return 'green';
  if (abs <= 20) return 'orange';
  return 'red';
}

export function getVarianceAlertLevel(relativeVariance: number): string {
  const abs = Math.abs(relativeVariance);
  if (abs <= 10) return 'Normal';
  if (abs <= 20) return 'Alerte niveau 1 (±10-20%)';
  return 'Alerte niveau 2 (>±20%)';
}

/* ─── Budget trimestriel ─── */
export interface QuarterlyBudget {
  quarter: string;
  period: string;
  budget: number;
  percentage: number;
}

export function calculateQuarterlyBudget(total: number): QuarterlyBudget[] {
  const q = total / 4;
  return [
    { quarter: 'Q1', period: 'Jan-Mar', budget: q, percentage: 25 },
    { quarter: 'Q2', period: 'Avr-Jun', budget: q, percentage: 25 },
    { quarter: 'Q3', period: 'Jul-Sep', budget: q, percentage: 25 },
    { quarter: 'Q4', period: 'Oct-Déc', budget: q, percentage: 25 },
  ];
}

/* ─── Ratios OHADA ─── */

export interface OHADARatioResult {
  value: number;
  status: KpiStatus;
  label: string;
}

/**
 * Ratio Dons/CA: Conforme ≤1%, Vigilance 1-2%, Non-conforme >2%
 */
export function calculateDonsCARatio(dons: number, ca: number): OHADARatioResult {
  if (ca === 0) return { value: 0, status: 'neutral', label: 'N/A' };
  const value = Math.round((dons / ca) * 100 * 100) / 100;
  if (value <= 1) return { value, status: 'green', label: 'Conforme' };
  if (value <= 2) return { value, status: 'orange', label: 'Vigilance' };
  return { value, status: 'red', label: 'Non-conforme' };
}

/**
 * Ratio Honoraires/CA: Conforme ≤4%, Vigilance 4-6%, Non-conforme >6%
 */
export function calculateHonorairesCARatio(honoraires: number, ca: number): OHADARatioResult {
  if (ca === 0) return { value: 0, status: 'neutral', label: 'N/A' };
  const value = Math.round((honoraires / ca) * 100 * 100) / 100;
  if (value <= 4) return { value, status: 'green', label: 'Conforme' };
  if (value <= 6) return { value, status: 'orange', label: 'Vigilance' };
  return { value, status: 'red', label: 'Non-conforme' };
}

/**
 * Ratio Rémunération Président/CA: Conforme ≤0.7%, Vigilance 0.7-1%, Non-conforme >1%
 */
export function calculateRemPresidentCARatio(remuneration: number, ca: number): OHADARatioResult {
  if (ca === 0) return { value: 0, status: 'neutral', label: 'N/A' };
  const value = Math.round((remuneration / ca) * 100 * 1000) / 1000;
  if (value <= 0.7) return { value, status: 'green', label: 'Conforme' };
  if (value <= 1) return { value, status: 'orange', label: 'Vigilance' };
  return { value, status: 'red', label: 'Non-conforme' };
}

/* ─── Formatage FCFA ─── */
export function fmtFCFA(n: number): string {
  if (Math.abs(n) >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + ' Mds';
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(0) + ' M';
  return n.toLocaleString('fr-CI');
}

/** Format with full "FCFA" suffix */
export function fmtFCFAFull(n: number): string {
  return fmtFCFA(n) + ' FCFA';
}
