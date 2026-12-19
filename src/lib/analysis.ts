import { futureValue, hourlyRate, round } from './calc';
import { currentMonth, money, todayLocal } from './format';
import { crossRate } from './rates';
import type { Data } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

export const lastMonths = (count: number, from = currentMonth()) =>
  Array.from({ length: count }, (_, i) => shiftMonth(from, i - (count - 1)));

export const monthName = (month: string) =>
  new Date(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 1).toLocaleDateString('en-US', { month: 'short' });

const daysIn = (month: string) => new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();

export const fixedBillsTotal = (d: Data) =>
  d.bills.filter((b) => b.active).reduce((s, b) => s + b.amount * crossRate(b.currency, d.baseCurrency), 0);

const expensesOf = (d: Data, month: string) => d.transactions.filter((t) => t.type === 'EXPENSE' && t.date.startsWith(month));

const sum = (list: { amountBase: number }[]) => list.reduce((s, t) => s + t.amountBase, 0);

export function monthlyTotals(d: Data, months: string[]) {
  const bills = fixedBillsTotal(d);
  return months.map((month) => {
    const txs = d.transactions.filter((t) => t.date.startsWith(month));
    const active = txs.length > 0;
    const logged = sum(txs.filter((t) => t.type === 'INCOME'));
    const income = logged > 0 ? logged : active ? d.income.monthly : 0;
    const spent = sum(txs.filter((t) => t.type === 'EXPENSE'));
    const out = spent + (active ? bills : 0);
    const saved = income - out;
    return {
      month,
      label: monthName(month),
      income: round(income),
      spent: round(spent),
      bills: round(active ? bills : 0),
      out: round(out),
      saved: round(saved),
      rate: income > 0 ? round((saved / income) * 100, 0) : null,
    };
  });
}

export function categoryBreakdown(d: Data, month: string) {
  const current = expensesOf(d, month);
  const previous = expensesOf(d, shiftMonth(month, -1));
  const total = sum(current);
  const keys = new Set([...current, ...previous].map((t) => t.categoryId ?? 'none'));
  return [...keys]
    .map((key) => {
      const cat = d.categories.find((c) => c.id === key);
      const spent = sum(current.filter((t) => (t.categoryId ?? 'none') === key));
      const before = sum(previous.filter((t) => (t.categoryId ?? 'none') === key));
      return {
        id: key,
        name: cat?.name ?? 'Uncategorised',
        color: cat?.color ?? '#94A3B8',
        spent: round(spent),
        before: round(before),
        sharePct: total > 0 ? round((spent / total) * 100, 0) : 0,
        changePct: before > 0 ? round(((spent - before) / before) * 100, 0) : null,
      };
    })
    .filter((c) => c.spent > 0)
    .sort((a, b) => b.spent - a.spent);
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function weekdaySpend(d: Data, month: string) {
  const totals = Array<number>(7).fill(0);
  const counts = Array<number>(7).fill(0);
  for (const t of expensesOf(d, month)) {
    const day = (new Date(t.date + 'T12:00:00').getDay() + 6) % 7;
    totals[day] += t.amountBase;
    counts[day] += 1;
  }
  return WEEK.map((name, i) => ({ name, total: round(totals[i]), count: counts[i] }));
}

export function spendingStats(d: Data, month: string) {
  const list = expensesOf(d, month);
  const total = sum(list);
  const thisMonth = currentMonth();
  const today = todayLocal();
  const elapsed = month === thisMonth ? Number(today.slice(8, 10)) : month < thisMonth ? daysIn(month) : 0;
  const spendDays = new Set(list.map((t) => t.date)).size;
  const biggest = list.reduce<(typeof list)[number] | null>((best, t) => (!best || t.amountBase > best.amountBase ? t : best), null);
  return {
    total: round(total),
    count: list.length,
    average: list.length ? round(total / list.length) : 0,
    perDay: elapsed > 0 ? round(total / elapsed) : 0,
    elapsed,
    noSpendDays: Math.max(elapsed - spendDays, 0),
    biggest,
  };
}

export function topItems(d: Data, month: string, limit = 6) {
  const groups = new Map<string, { name: string; count: number; total: number }>();
  for (const t of expensesOf(d, month)) {
    const key = t.note.trim().toLowerCase();
    if (!key) continue;
    const g = groups.get(key) ?? { name: t.note.trim(), count: 0, total: 0 };
    g.count += 1;
    g.total += t.amountBase;
    groups.set(key, g);
  }
  return [...groups.values()]
    .map((g) => ({ ...g, total: round(g.total) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

export function workCost(d: Data, month: string) {
  const hourly = hourlyRate(d.income);
  if (!hourly) return null;
  const rows = categoryBreakdown(d, month).map((c) => ({ ...c, hours: round(c.spent / hourly, 1) }));
  return { hourly, totalHours: round(sum(expensesOf(d, month)) / hourly, 1), rows };
}

export function vaultStats(d: Data, returnPct = 8) {
  const said = d.vault.filter((v) => v.status === 'BYE');
  const bought = d.vault.filter((v) => v.status === 'BOUGHT');
  const decided = said.length + bought.length;
  const avoided = sum(said);
  return {
    byeCount: said.length,
    boughtCount: bought.length,
    waitingCount: d.vault.filter((v) => v.status === 'WAITING').length,
    avoided: round(avoided),
    boughtTotal: round(sum(bought)),
    successRate: decided > 0 ? round((said.length / decided) * 100, 0) : null,
    hoursAvoided: round(said.reduce((s, v) => s + (v.workMinutes ?? 0), 0) / 60, 1),
    investedValue: round(futureValue(avoided, returnPct, 5)),
  };
}

export function savingsTimeline(d: Data, maxPoints = 90) {
  if (d.savings.length === 0) return [];
  const entries = [...d.savings].sort((a, b) => a.createdAt - b.createdAt);
  const dayOf = (ms: number) => {
    const x = new Date(ms);
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
  };
  const first = new Date(entries[0].createdAt);
  const start = new Date(first.getFullYear(), first.getMonth(), first.getDate());
  const end = new Date();
  const spanDays = Math.max(Math.round((end.getTime() - start.getTime()) / 86400000), 1);
  const step = Math.max(Math.ceil(spanDays / maxPoints), 1);
  const points: { date: string; label: string; total: number }[] = [];
  let i = 0;
  let running = 0;
  for (let offset = 0; offset <= spanDays + step - 1; offset += step) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + Math.min(offset, spanDays));
    const key = dayOf(day.getTime());
    while (i < entries.length && dayOf(entries[i].createdAt) <= key) {
      running += entries[i].amountBase;
      i += 1;
    }
    points.push({
      date: key,
      label: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      total: round(running),
    });
    if (offset >= spanDays) break;
  }
  return points;
}

export function currencyMix(d: Data, month: string) {
  const list = expensesOf(d, month);
  const total = sum(list);
  const byCurrency = new Map<string, number>();
  for (const t of list) byCurrency.set(t.currency, (byCurrency.get(t.currency) ?? 0) + t.amountBase);
  return [...byCurrency.entries()]
    .map(([currency, value]) => ({ currency, total: round(value), sharePct: total > 0 ? round((value / total) * 100, 0) : 0 }))
    .sort((a, b) => b.total - a.total);
}

export interface Insight { tone: 'good' | 'warn' | 'info'; text: string }

export function buildInsights(d: Data, month: string): Insight[] {
  const out: Insight[] = [];
  const cur = d.baseCurrency;
  const stats = spendingStats(d, month);
  const prevTotal = sum(expensesOf(d, shiftMonth(month, -1)));
  const cats = categoryBreakdown(d, month);

  if (stats.total > 0 && prevTotal > 0) {
    const change = round(((stats.total - prevTotal) / prevTotal) * 100, 0);
    if (change > 0) out.push({ tone: 'warn', text: `You have spent ${change}% more than in ${monthName(shiftMonth(month, -1))}.` });
    else if (change < 0) out.push({ tone: 'good', text: `You have spent ${Math.abs(change)}% less than in ${monthName(shiftMonth(month, -1))}.` });
  }

  if (cats.length > 0 && cats[0].id === 'none' && cats[0].sharePct >= 50) {
    out.push({ tone: 'info', text: 'Most of your spending has no category. Pick a category when you log it to see where the money goes.' });
  } else if (cats.length > 0) {
    out.push({ tone: 'info', text: `${cats[0].name} is your biggest area: ${cats[0].sharePct}% of spending (${money(cats[0].spent, cur)}).` });
    const rising = cats.filter((c) => c.changePct !== null && c.changePct >= 25 && c.spent - c.before >= 100).sort((a, b) => (b.changePct ?? 0) - (a.changePct ?? 0))[0];
    if (rising) out.push({ tone: 'warn', text: `${rising.name} is up ${rising.changePct}% from last month.` });
  }

  const days = weekdaySpend(d, month);
  const topDay = days.reduce((a, b) => (b.total > a.total ? b : a));
  if (topDay.total > 0 && stats.count >= 5) out.push({ tone: 'info', text: `${topDay.name} is the day you spend the most on.` });

  if (stats.elapsed > 0 && stats.noSpendDays > 0) {
    out.push({ tone: 'good', text: `${stats.noSpendDays} no-spend ${stats.noSpendDays === 1 ? 'day' : 'days'} so far this month.` });
  }

  const totals = monthlyTotals(d, [month])[0];
  if (totals.rate !== null && totals.income > 0) {
    out.push(
      totals.rate >= 20
        ? { tone: 'good', text: `You are keeping ${totals.rate}% of your income. Aim for 20% or more.` }
        : totals.rate >= 0
          ? { tone: 'info', text: `You are keeping ${totals.rate}% of your income so far.` }
          : { tone: 'warn', text: `Spending and bills are ${money(Math.abs(totals.saved), cur)} above your income this month.` },
    );
  }

  const vault = vaultStats(d);
  if (vault.byeCount > 0) {
    out.push({ tone: 'good', text: `Saying bye to ${vault.byeCount} ${vault.byeCount === 1 ? 'item' : 'items'} kept ${money(vault.avoided, cur)} in your pocket.` });
  }
  return out;
}
