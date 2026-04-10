import { describe, it, expect } from 'vitest';
import {
  calculateRatioDeviation,
  getRatioStatus,
  calculateCompletionRate,
  getCompletionStatus,
  calculateOverdueRate,
  getOverdueStatus,
  getSlaStatus,
  calculateAvgSlaCompliance,
  calculateMarketConformity,
  computeGovernanceScorecard,
} from '@/lib/governance-utils';

describe('OHADA Ratio Status', () => {
  it('returns green when value meets target', () => {
    expect(getRatioStatus(1.2, 1.0)).toBe('green');
  });

  it('returns orange when close to target', () => {
    expect(getRatioStatus(0.85, 1.0)).toBe('orange');
  });

  it('returns red when far from target', () => {
    expect(getRatioStatus(0.5, 1.0)).toBe('red');
  });

  it('handles lowerIsBetter', () => {
    expect(getRatioStatus(0.3, 0.5, true)).toBe('green');
    expect(getRatioStatus(0.7, 0.5, true)).toBe('red');
  });

  it('handles null values', () => {
    expect(getRatioStatus(null, 1.0)).toBe('neutral');
    expect(getRatioStatus(1.0, null)).toBe('neutral');
  });
});

describe('Ratio Deviation', () => {
  it('calculates deviation', () => {
    expect(calculateRatioDeviation(1.2, 1.0)).toBe(0.2);
    expect(calculateRatioDeviation(0.8, 1.0)).toBe(-0.2);
  });
});

describe('Calendar Completion', () => {
  it('calculates completion rate', () => {
    expect(calculateCompletionRate(8, 10)).toBe(80);
    expect(calculateCompletionRate(0, 0)).toBe(0);
  });

  it('assigns correct status', () => {
    expect(getCompletionStatus(85)).toBe('green');
    expect(getCompletionStatus(60)).toBe('orange');
    expect(getCompletionStatus(30)).toBe('red');
  });
});

describe('Overdue Rate', () => {
  it('calculates overdue rate', () => {
    expect(calculateOverdueRate(2, 10)).toBe(20);
  });

  it('assigns status', () => {
    expect(getOverdueStatus(5)).toBe('green');
    expect(getOverdueStatus(15)).toBe('orange');
    expect(getOverdueStatus(30)).toBe('red');
  });
});

describe('SLA Compliance', () => {
  it('assigns SLA status', () => {
    expect(getSlaStatus(95)).toBe('green');
    expect(getSlaStatus(80)).toBe('orange');
    expect(getSlaStatus(50)).toBe('red');
  });

  it('calculates average SLA', () => {
    expect(calculateAvgSlaCompliance([{ sla_compliance: 90 }, { sla_compliance: 80 }])).toBe(85);
    expect(calculateAvgSlaCompliance([])).toBe(100);
  });
});

describe('Market Conformity', () => {
  it('calculates conformity rate', () => {
    expect(calculateMarketConformity(9, 10)).toBe(90);
  });
});

describe('Governance Scorecard', () => {
  it('returns green when all metrics are good', () => {
    const card = computeGovernanceScorecard(85, 90, 95);
    expect(card.global).toBe('green');
  });

  it('returns red when any metric is red', () => {
    const card = computeGovernanceScorecard(40, 90, 95);
    expect(card.global).toBe('red');
  });

  it('returns orange when worst is orange', () => {
    const card = computeGovernanceScorecard(65, 60, 75);
    expect(card.global).toBe('orange');
  });
});
