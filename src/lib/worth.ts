import { futureValue, hourlyRate, projectionSeries, round, workTime } from './calc';
import { convert } from './rates';
import type { Currency, Income } from './types';

export interface WorthArgs {
  amount: number;
  currency: Currency;
  base: Currency;
  income: Income;
  years: number;
  returnPct: number;
}

export function analyzeWorth(a: WorthArgs) {
  const hourly = hourlyRate(a.income);
  if (!hourly || a.amount <= 0) return null;
  const fx = convert(a.amount, a.currency, a.base);
  const work = workTime(fx.result, hourly);
  const level = work.totalMinutes < 120 ? 'easy' : work.totalMinutes < 480 ? 'think' : 'hard';
  return {
    amountBase: fx.result,
    rate: fx.rate,
    hourly: round(hourly),
    work,
    sharePct: round((fx.result / a.income.monthly) * 100, 1),
    futureValue: round(futureValue(fx.result, a.returnPct, a.years)),
    series: projectionSeries(fx.result, a.returnPct, a.years),
    level,
  } as const;
}
