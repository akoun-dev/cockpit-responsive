import { describe, it, expect } from 'vitest';
import {
  computeRiskScore,
  getRiskSeverity,
  computeDMR,
  getDMRInterpretation,
  computeProjectHealthIndex,
  getProjectHealthStatus,
  computeSLAStatus,
  getEscalationLevel,
  computeScheduleVariance,
  haversineDistance,
  isValidCICoordinates,
  computePolygonArea,
  computeGenderRatio,
  computeGenderPercentage,
  computeNetworkCoverage,
  computeAvailability,
  getAvailabilityLevel,
  computeDecisionPriority,
  getDecisionPriorityLabel,
  computeAxisProgression,
  computeKpiTrend,
  computeP2PConformityRate,
  computeSMSCost,
} from '@/lib/business-rules';

describe('Risk Scoring', () => {
  it('computes risk score = probability × impact', () => {
    expect(computeRiskScore(3, 4)).toBe(12);
    expect(computeRiskScore(5, 5)).toBe(25);
    expect(computeRiskScore(1, 1)).toBe(1);
  });

  it('clamps score to 0-25', () => {
    expect(computeRiskScore(0, 0)).toBe(0);
    expect(computeRiskScore(-1, 5)).toBe(0);
  });

  it('assigns correct severity levels', () => {
    expect(getRiskSeverity(25)).toBe('critical');
    expect(getRiskSeverity(16)).toBe('very_high');
    expect(getRiskSeverity(12)).toBe('high');
    expect(getRiskSeverity(6)).toBe('medium');
    expect(getRiskSeverity(4)).toBe('low');
  });
});

describe('DMR (Degré de Maîtrise des Risques)', () => {
  it('calculates DMR percentage', () => {
    expect(computeDMR(7, 10)).toBe(70);
    expect(computeDMR(0, 10)).toBe(0);
    expect(computeDMR(0, 0)).toBe(0);
  });

  it('interprets DMR thresholds', () => {
    expect(getDMRInterpretation(75).status).toBe('green');
    expect(getDMRInterpretation(55).status).toBe('orange');
    expect(getDMRInterpretation(25).status).toBe('red');
  });
});

describe('Project Health Index', () => {
  it('computes weighted health index', () => {
    // 40% progress + 40% budget + 20% schedule
    const result = computeProjectHealthIndex(80, 90, 100);
    expect(result).toBe(80 * 0.4 + 90 * 0.4 + 100 * 0.2);
  });

  it('returns correct health status', () => {
    expect(getProjectHealthStatus(80).status).toBe('green');
    expect(getProjectHealthStatus(60).status).toBe('orange');
    expect(getProjectHealthStatus(30).status).toBe('red');
  });
});

describe('P2P SLA', () => {
  it('computes SLA status correctly', () => {
    const now = new Date('2026-01-10T12:00:00Z');
    const recent = new Date('2026-01-10T10:00:00Z'); // 2h ago, DA SLA = 24h
    expect(computeSLAStatus(recent, 'DA', now)).toBe('on_track');

    const old = new Date('2026-01-08T12:00:00Z'); // 48h ago, DA SLA = 24h
    expect(computeSLAStatus(old, 'DA', now)).toBe('critical');
  });

  it('determines escalation level from delay hours', () => {
    expect(getEscalationLevel(24)).toBeNull();
    expect(getEscalationLevel(48)?.level).toBe('N1');
    expect(getEscalationLevel(72)?.level).toBe('N2');
    expect(getEscalationLevel(100)?.level).toBe('N3');
  });
});

describe('Schedule Variance', () => {
  it('calculates variance in days', () => {
    const planned = new Date('2026-06-01');
    const actual = new Date('2026-06-10');
    expect(computeScheduleVariance(planned, actual)).toBe(9);
  });

  it('returns negative for ahead of schedule', () => {
    const planned = new Date('2026-06-10');
    const actual = new Date('2026-06-01');
    expect(computeScheduleVariance(planned, actual)).toBe(-9);
  });
});

describe('Cartography', () => {
  it('calculates haversine distance', () => {
    // Abidjan to Yamoussoukro (~230km)
    const dist = haversineDistance(5.3600, -4.0083, 6.8276, -5.2893);
    expect(dist).toBeGreaterThan(180);
    expect(dist).toBeLessThan(280);
  });

  it('validates CI coordinates', () => {
    expect(isValidCICoordinates(5.36, -4.01)).toBe(true);
    expect(isValidCICoordinates(48.85, 2.35)).toBe(false); // Paris
  });

  it('computes polygon area', () => {
    const triangle = [
      { lat: 5.0, lng: -4.0 },
      { lat: 6.0, lng: -4.0 },
      { lat: 5.5, lng: -3.0 },
    ];
    expect(computePolygonArea(triangle)).toBeGreaterThan(0);
    expect(computePolygonArea([])).toBe(0);
  });
});

describe('RH', () => {
  it('computes gender ratio', () => {
    expect(computeGenderRatio(60, 40)).toBe(1.5);
    expect(computeGenderRatio(50, 50)).toBe(1);
  });

  it('computes gender percentage', () => {
    expect(computeGenderPercentage(40, 100)).toBe(40);
  });
});

describe('Operational', () => {
  it('computes network coverage', () => {
    expect(computeNetworkCoverage(9800, 10000)).toBe(98);
  });

  it('computes availability', () => {
    expect(computeAvailability(999, 1000)).toBe(99.9);
  });

  it('interprets availability levels', () => {
    expect(getAvailabilityLevel(99.95).status).toBe('green');
    expect(getAvailabilityLevel(97).status).toBe('orange');
    expect(getAvailabilityLevel(90).status).toBe('red');
  });
});

describe('Decision Priority', () => {
  it('computes priority score', () => {
    expect(computeDecisionPriority(5, 5)).toBe(25);
  });

  it('assigns priority labels', () => {
    expect(getDecisionPriorityLabel(25)).toBe('critical');
    expect(getDecisionPriorityLabel(15)).toBe('high');
    expect(getDecisionPriorityLabel(8)).toBe('medium');
    expect(getDecisionPriorityLabel(3)).toBe('low');
  });
});

describe('Strategic Plan', () => {
  it('computes axis progression', () => {
    expect(computeAxisProgression([60, 70, 80, 90])).toBe(75);
    expect(computeAxisProgression([])).toBe(0);
  });

  it('computes KPI trend', () => {
    const trend = computeKpiTrend(110, 100);
    expect(trend.direction).toBe('up');
    expect(trend.percentage).toBe(10);
  });
});

describe('P2P', () => {
  it('computes conformity rate', () => {
    expect(computeP2PConformityRate(85, 100)).toBe(85);
  });

  it('computes SMS cost', () => {
    expect(computeSMSCost(100)).toBe(5);
  });
});
