import type { ChallengeKind, Income } from './types';

export const round = (n: number, decimals = 2) => {
  const f = 10 ** decimals;
  return Math.round((n + Number.EPSILON) * f) / f;
};

export const hourlyRate = (income: Income) =>
  income.monthly > 0 && income.hoursPerWeek > 0 ? income.monthly / ((income.hoursPerWeek * 52) / 12) : null;

export function workTime(amountBase: number, hourly: number) {
  const totalMinutes = Math.round((amountBase / hourly) * 60);
  return {
    totalMinutes,
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
    workDays: round(totalMinutes / 60 / 8, 1),
  };
}

export const futureValue = (principal: number, annualPct: number, years: number) => {
  const m = annualPct / 100 / 12;
  return m === 0 ? principal : principal * Math.pow(1 + m, years * 12);
};

export const projectionSeries = (principal: number, annualPct: number, years: number) =>
  Array.from({ length: years + 1 }, (_, year) => ({ year, value: round(futureValue(principal, annualPct, year)) }));

export const envelopeAmount = (kind: ChallengeKind, unit: number, number: number) =>
  round(kind === 'FLAT' ? unit : unit * number);

export const challengeTarget = (kind: ChallengeKind, unit: number) =>
  round(kind === 'FLAT' ? unit * 100 : unit * 5050);
