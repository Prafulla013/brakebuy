import { describe, expect, it } from 'vitest';
import { challengeTarget, envelopeAmount, futureValue, hourlyRate, projectionSeries, round, workTime } from '../lib/calc';

describe('hourlyRate', () => {
  it('turns monthly income into an hourly rate', () => {
    expect(hourlyRate({ monthly: 55000, hoursPerWeek: 48 })).toBeCloseTo(264.42, 2);
  });

  it('is null without income or hours', () => {
    expect(hourlyRate({ monthly: 0, hoursPerWeek: 48 })).toBeNull();
    expect(hourlyRate({ monthly: 40000, hoursPerWeek: 0 })).toBeNull();
  });
});

describe('workTime', () => {
  it('splits minutes into hours and minutes', () => {
    const t = workTime(1000, 250);
    expect(t.totalMinutes).toBe(240);
    expect(t.hours).toBe(4);
    expect(t.minutes).toBe(0);
    expect(t.workDays).toBe(0.5);
  });

  it('keeps part hours', () => {
    const t = workTime(500, 200);
    expect(t.hours).toBe(2);
    expect(t.minutes).toBe(30);
  });
});

describe('investment', () => {
  it('returns the principal at zero return', () => {
    expect(futureValue(1000, 0, 5)).toBe(1000);
  });

  it('compounds monthly', () => {
    expect(round(futureValue(1000, 12, 1))).toBe(1126.83);
  });

  it('gives one point per year plus the start', () => {
    const series = projectionSeries(5000, 8, 10);
    expect(series).toHaveLength(11);
    expect(series[0]).toEqual({ year: 0, value: 5000 });
    expect(series[10].value).toBeGreaterThan(series[9].value);
  });
});

describe('envelope challenges', () => {
  it('flat: every envelope holds the same amount', () => {
    expect(envelopeAmount('FLAT', 50, 1)).toBe(50);
    expect(envelopeAmount('FLAT', 50, 100)).toBe(50);
    expect(challengeTarget('FLAT', 50)).toBe(5000);
  });

  it('growing: envelope N holds N times the step', () => {
    expect(envelopeAmount('INCREASING', 1, 100)).toBe(100);
    expect(envelopeAmount('INCREASING', 10, 7)).toBe(70);
    expect(challengeTarget('INCREASING', 1)).toBe(5050);
    expect(challengeTarget('INCREASING', 50)).toBe(252500);
  });
});
