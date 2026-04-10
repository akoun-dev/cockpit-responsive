import { describe, it, expect } from 'vitest';
import {
  computeKpiStatus,
  formatKpiValue,
  isSensitiveKpi,
  canViewSensitiveData,
  maskValue,
  filterKpisByRole,
} from '@/lib/kpi-utils';

describe('computeKpiStatus', () => {
  it('returns green when value meets target', () => {
    expect(computeKpiStatus({ valueNum: 100, targetNum: 90, kpiCode: 'OPE_01' })).toBe('green');
  });

  it('returns orange when value is 80-100% of target', () => {
    expect(computeKpiStatus({ valueNum: 85, targetNum: 100, kpiCode: 'OPE_01' })).toBe('orange');
  });

  it('returns red when value is below 80% of target', () => {
    expect(computeKpiStatus({ valueNum: 50, targetNum: 100, kpiCode: 'OPE_01' })).toBe('red');
  });

  it('returns neutral when values are null', () => {
    expect(computeKpiStatus({ valueNum: null, targetNum: 100, kpiCode: 'OPE_01' })).toBe('neutral');
    expect(computeKpiStatus({ valueNum: 100, targetNum: null, kpiCode: 'OPE_01' })).toBe('neutral');
  });
});

describe('formatKpiValue', () => {
  it('formats percentages', () => {
    expect(formatKpiValue(85.5, '%')).toBe('85.5 %');
  });

  it('formats FCFA', () => {
    expect(formatKpiValue(1000000, 'FCFA')).toContain('FCFA');
  });

  it('handles null', () => {
    expect(formatKpiValue(null, '%')).toBe('N/D');
  });
});

describe('Sensitive Data Masking', () => {
  it('identifies sensitive KPIs', () => {
    expect(isSensitiveKpi('FIN_01')).toBe(true);
    expect(isSensitiveKpi('OPE_01')).toBe(false);
    expect(isSensitiveKpi('GOV_18_ratio')).toBe(true);
  });

  it('allows DG/admin/PMO to view sensitive data', () => {
    expect(canViewSensitiveData('dg')).toBe(true);
    expect(canViewSensitiveData('admin')).toBe(true);
    expect(canViewSensitiveData('pmo')).toBe(true);
    expect(canViewSensitiveData('ct')).toBe(false);
    expect(canViewSensitiveData(undefined)).toBe(false);
  });

  it('masks values for unauthorized roles', () => {
    expect(maskValue(1000000, 'FCFA', 'FIN_01', 'ct')).toBe('••••••');
    expect(maskValue(1000000, 'FCFA', 'FIN_01', 'dg')).toContain('FCFA');
    expect(maskValue(85, '%', 'OPE_01', 'ct')).toBe('85.0 %'); // non-sensitive
  });

  it('filters KPIs by role', () => {
    const kpis = [
      { kpiCode: 'FIN_01', label: 'Budget' },
      { kpiCode: 'OPE_01', label: 'Coverage' },
    ];
    expect(filterKpisByRole(kpis, 'ct')).toHaveLength(1);
    expect(filterKpisByRole(kpis, 'dg')).toHaveLength(2);
  });
});
