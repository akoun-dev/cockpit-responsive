import type { KpiStatus, KpiValue } from '@/types';
import { LOWER_IS_BETTER_PREFIXES } from './constants';

export function computeKpiStatus(
  kpi: Pick<KpiValue, 'valueNum' | 'targetNum' | 'kpiCode'>
): KpiStatus {
  if (kpi.valueNum === null || kpi.targetNum === null) return 'neutral';
  const lowerIsBetter = LOWER_IS_BETTER_PREFIXES.some((p) =>
    kpi.kpiCode.startsWith(p)
  );
  const ratio = kpi.valueNum / kpi.targetNum;
  if (lowerIsBetter) {
    return ratio <= 1 ? 'green' : ratio <= 1.2 ? 'orange' : 'red';
  }
  return ratio >= 1 ? 'green' : ratio >= 0.8 ? 'orange' : 'red';
}

export function formatKpiValue(value: number | null, unit: string): string {
  if (value === null) return 'N/D';
  if (unit === '%') return value.toFixed(1) + ' %';
  if (unit === 'FCFA') return value.toLocaleString('fr-CI') + ' FCFA';
  if (unit === 'km') return value.toLocaleString('fr-CI') + ' km';
  return value.toLocaleString('fr-CI') + (unit ? ' ' + unit : '');
}

export function statusToTailwind(status: KpiStatus): {
  bg: string;
  text: string;
  border: string;
} {
  const map: Record<KpiStatus, { bg: string; text: string; border: string }> = {
    green: {
      bg: 'bg-ansut-success/10',
      text: 'text-ansut-success',
      border: 'border-ansut-success',
    },
    orange: {
      bg: 'bg-ansut-warning/10',
      text: 'text-ansut-warning',
      border: 'border-ansut-warning',
    },
    red: {
      bg: 'bg-ansut-danger-light',
      text: 'text-ansut-danger',
      border: 'border-ansut-danger',
    },
    neutral: {
      bg: 'bg-ansut-gray-light',
      text: 'text-ansut-gray',
      border: 'border-ansut-gray',
    },
  };
  return map[status];
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// ── SEC-06 / SEC-07: Sensitive data masking by role ──

/** KPI code prefixes containing sensitive financial data */
const SENSITIVE_KPI_PREFIXES = ['FIN_', 'GOV_18', 'GOV_19', 'GOV_20'];

/** Roles allowed to see sensitive financial KPIs */
const SENSITIVE_ALLOWED_ROLES = ['dg', 'admin', 'pmo'];

export function isSensitiveKpi(kpiCode: string): boolean {
  return SENSITIVE_KPI_PREFIXES.some((p) => kpiCode.startsWith(p));
}

export function canViewSensitiveData(role: string | undefined): boolean {
  return !!role && SENSITIVE_ALLOWED_ROLES.includes(role);
}

/** Mask a numeric value for unauthorized roles */
export function maskValue(
  value: number | null,
  unit: string,
  kpiCode: string,
  role: string | undefined
): string {
  if (isSensitiveKpi(kpiCode) && !canViewSensitiveData(role)) {
    return '••••••';
  }
  return formatKpiValue(value, unit);
}

/** Filter out sensitive KPIs a role should not see at all */
export function filterKpisByRole<T extends { kpiCode: string }>(
  kpis: T[],
  role: string | undefined
): T[] {
  if (canViewSensitiveData(role)) return kpis;
  return kpis.filter((k) => !isSensitiveKpi(k.kpiCode));
}
