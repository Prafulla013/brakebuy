import { beforeEach, describe, expect, it } from 'vitest';
import { useApp } from '../store/app';
import {
  buildInsights, categoryBreakdown, currencyMix, lastMonths, monthlyTotals, savingsTimeline, shiftMonth,
  spendingStats, topItems, vaultStats, weekdaySpend, workCost,
} from '../lib/analysis';
import type { Tx } from '../lib/types';

const state = () => useApp.getState();

const tx = (over: Partial<Tx>): Tx => ({
  id: Math.random().toString(36).slice(2), type: 'EXPENSE', amount: 100, currency: 'NPR', rate: 1,
  amountBase: 100, categoryId: null, note: '', date: '2025-03-05', ...over,
});

beforeEach(() => {
  state().start('Tester', 'NPR');
  state().setIncome(60000, 48);
});

describe('months', () => {
  it('moves months across year ends', () => {
    expect(shiftMonth('2025-01', -1)).toBe('2024-12');
    expect(shiftMonth('2025-11', 3)).toBe('2026-02');
  });

  it('lists the last months in order', () => {
    expect(lastMonths(3, '2025-02')).toEqual(['2024-12', '2025-01', '2025-02']);
  });
});

describe('monthlyTotals', () => {
  it('uses logged income when there is some and adds bills for active months', () => {
    state().addBill({ name: 'Rent', amount: 15000, currency: 'NPR', dueDay: 1 });
    useApp.setState({
      transactions: [
        tx({ type: 'INCOME', amount: 50000, amountBase: 50000, date: '2025-03-01' }),
        tx({ amount: 5000, amountBase: 5000, date: '2025-03-04' }),
        tx({ amount: 700, amountBase: 700, date: '2025-02-10' }),
      ],
    });
    const [feb, mar, apr] = monthlyTotals(state(), ['2025-02', '2025-03', '2025-04']);
    expect(mar.income).toBe(50000);
    expect(mar.out).toBe(20000);
    expect(mar.saved).toBe(30000);
    expect(mar.rate).toBe(60);
    expect(feb.income).toBe(60000);
    expect(feb.out).toBe(15700);
    expect(apr.income).toBe(0);
    expect(apr.rate).toBeNull();
  });
});

describe('categoryBreakdown', () => {
  it('ranks categories with share and change against the month before', () => {
    const food = state().categories.find((c) => c.name === 'Groceries')!.id;
    const fun = state().categories.find((c) => c.name === 'Transport')!.id;
    useApp.setState({
      transactions: [
        tx({ categoryId: food, amount: 3000, amountBase: 3000, date: '2025-03-02' }),
        tx({ categoryId: fun, amount: 1000, amountBase: 1000, date: '2025-03-03' }),
        tx({ categoryId: food, amount: 2000, amountBase: 2000, date: '2025-02-02' }),
      ],
    });
    const rows = categoryBreakdown(state(), '2025-03');
    expect(rows.map((r) => r.name)).toEqual(['Groceries', 'Transport']);
    expect(rows[0].sharePct).toBe(75);
    expect(rows[0].changePct).toBe(50);
    expect(rows[1].changePct).toBeNull();
  });
});

describe('weekdaySpend', () => {
  it('groups by weekday starting on Monday', () => {
    useApp.setState({
      transactions: [
        tx({ amountBase: 300, date: '2025-03-03' }),
        tx({ amountBase: 200, date: '2025-03-10' }),
        tx({ amountBase: 90, date: '2025-03-09' }),
      ],
    });
    const days = weekdaySpend(state(), '2025-03');
    expect(days[0]).toEqual({ name: 'Mon', total: 500, count: 2 });
    expect(days[6]).toEqual({ name: 'Sun', total: 90, count: 1 });
  });
});

describe('spendingStats', () => {
  it('counts no-spend days for a finished month', () => {
    useApp.setState({
      transactions: [
        tx({ amountBase: 400, date: '2025-03-02' }),
        tx({ amountBase: 600, date: '2025-03-02' }),
        tx({ amountBase: 200, date: '2025-03-20' }),
      ],
    });
    const s = spendingStats(state(), '2025-03');
    expect(s.total).toBe(1200);
    expect(s.count).toBe(3);
    expect(s.noSpendDays).toBe(29);
    expect(s.biggest?.amountBase).toBe(600);
    expect(s.perDay).toBeCloseTo(1200 / 31, 1);
  });
});

describe('topItems', () => {
  it('groups repeat notes ignoring case', () => {
    useApp.setState({
      transactions: [
        tx({ note: 'Momo', amountBase: 180 }),
        tx({ note: 'momo ', amountBase: 200 }),
        tx({ note: 'Chiya', amountBase: 30 }),
        tx({ note: '', amountBase: 999 }),
      ],
    });
    const items = topItems(state(), '2025-03');
    expect(items[0]).toMatchObject({ count: 2, total: 380 });
    expect(items).toHaveLength(2);
  });
});

describe('workCost', () => {
  it('turns spending into work hours', () => {
    useApp.setState({ transactions: [tx({ amountBase: 1250, date: '2025-03-04' })] });
    const w = workCost(state(), '2025-03')!;
    expect(w.hourly).toBeCloseTo(60000 / 208, 3);
    expect(w.totalHours).toBeCloseTo(1250 / (60000 / 208), 1);
  });

  it('is null without income', () => {
    state().setIncome(0, 48);
    expect(workCost(state(), '2025-03')).toBeNull();
  });
});

describe('vaultStats', () => {
  it('adds up what was kept and the bye rate', () => {
    const base = { currency: 'NPR' as const, createdAt: 0, unlockAt: 0, resolvedAt: 1 };
    useApp.setState({
      vault: [
        { id: 'a', name: 'A', amount: 1000, amountBase: 1000, workMinutes: 60, status: 'BYE', ...base },
        { id: 'b', name: 'B', amount: 3000, amountBase: 3000, workMinutes: 120, status: 'BYE', ...base },
        { id: 'c', name: 'C', amount: 500, amountBase: 500, workMinutes: 30, status: 'BOUGHT', ...base },
      ],
    });
    const v = vaultStats(state());
    expect(v.avoided).toBe(4000);
    expect(v.successRate).toBe(67);
    expect(v.hoursAvoided).toBe(3);
    expect(v.boughtTotal).toBe(500);
    expect(v.investedValue).toBeGreaterThan(4000);
  });
});

describe('savingsTimeline', () => {
  it('is empty without savings', () => {
    expect(savingsTimeline(state())).toEqual([]);
  });

  it('builds a running total that ends at the saved amount', () => {
    state().deposit(1000, 'a');
    state().deposit(500, 'b');
    const points = savingsTimeline(state());
    expect(points[points.length - 1].total).toBe(1500);
  });
});

describe('currencyMix and insights', () => {
  it('splits spending by original currency', () => {
    useApp.setState({
      transactions: [
        tx({ currency: 'USD', amountBase: 1400, date: '2025-03-04' }),
        tx({ currency: 'NPR', amountBase: 600, date: '2025-03-05' }),
      ],
    });
    const mix = currencyMix(state(), '2025-03');
    expect(mix[0]).toMatchObject({ currency: 'USD', sharePct: 70 });
  });

  it('writes plain statements', () => {
    const food = state().categories.find((c) => c.name === 'Groceries')!.id;
    useApp.setState({
      transactions: [
        tx({ categoryId: food, amountBase: 4000, date: '2025-03-04' }),
        tx({ categoryId: food, amountBase: 1000, date: '2025-02-04' }),
      ],
    });
    const texts = buildInsights(state(), '2025-03').map((i) => i.text);
    expect(texts.some((t) => t.includes('more than in Feb'))).toBe(true);
    expect(texts.some((t) => t.startsWith('Groceries is your biggest area'))).toBe(true);
  });
});
