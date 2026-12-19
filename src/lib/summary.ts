import { round } from './calc';
import { todayLocal } from './format';
import { crossRate } from './rates';
import type { Data } from './types';

export function buildSummary(d: Data, month: string) {
  const [y, m] = month.split('-').map(Number);
  const days = new Date(y, m, 0).getDate();
  const today = todayLocal();
  const thisMonth = today.slice(0, 7);

  const txs = d.transactions.filter((t) => t.date.startsWith(month));
  const expenses = txs.filter((t) => t.type === 'EXPENSE');
  const received = txs.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amountBase, 0);
  const spent = expenses.reduce((s, t) => s + t.amountBase, 0);
  const planned = d.income.monthly;

  const fixedBills = d.bills
    .filter((b) => b.active)
    .reduce((s, b) => s + b.amount * crossRate(b.currency, d.baseCurrency), 0);
  const cats = d.categories.filter((c) => c.kind === 'EXPENSE');
  const flexibleBudget = cats.reduce((s, c) => s + (c.limit ?? 0), 0);

  const byCategory = cats.map((c) => {
    const cSpent = expenses.filter((t) => t.categoryId === c.id).reduce((s, t) => s + t.amountBase, 0);
    return {
      id: c.id,
      name: c.name,
      color: c.color,
      limit: c.limit,
      spent: round(cSpent),
      pct: c.limit ? round((cSpent / c.limit) * 100, 0) : null,
    };
  });
  const loose = expenses.filter((t) => !t.categoryId).reduce((s, t) => s + t.amountBase, 0);
  if (loose > 0) byCategory.push({ id: 'none', name: 'Uncategorised', color: '#94A3B8', limit: null, spent: round(loose), pct: null });

  const totalBudget = fixedBills + flexibleBudget > 0 ? fixedBills + flexibleBudget : planned;
  const isCurrent = month === thisMonth;
  const todayDay = Number(today.slice(8, 10));
  const lastDay = isCurrent ? todayDay : month < thisMonth ? days : 0;

  const daily = Array<number>(days).fill(0);
  for (const t of expenses) daily[Number(t.date.slice(8, 10)) - 1] += t.amountBase;
  let running = 0;
  const burn = daily.map((v, i) => {
    running += v;
    return { day: i + 1, spent: i + 1 <= lastDay ? round(running) : null, pace: round((totalBudget * (i + 1)) / days) };
  });

  const available = (received || planned) - fixedBills - spent;
  const daysLeft = isCurrent ? Math.max(days - todayDay + 1, 1) : 0;

  return {
    month,
    plannedIncome: round(planned),
    receivedIncome: round(received),
    fixedBills: round(fixedBills),
    flexibleBudget: round(flexibleBudget),
    spent: round(spent),
    available: round(available),
    dailyAllowance: isCurrent ? round(Math.max(available, 0) / daysLeft) : null,
    projectedSpend: isCurrent && lastDay > 0 ? round((spent / lastDay) * days) : null,
    totalBudget: round(totalBudget),
    byCategory,
    burn,
  };
}
