import { beforeEach, describe, expect, it } from 'vitest';
import { useApp } from '../store/app';
import { savingsOverview } from '../lib/savings';
import { transactionsCsv } from '../lib/csv';
import { buildSummary } from '../lib/summary';
import { todayLocal } from '../lib/format';

const state = () => useApp.getState();
const hour = 3600000;

beforeEach(() => {
  state().start('Tester', 'NPR');
  state().setIncome(55000, 48);
});

describe('vault', () => {
  it('refuses Bye while the timer is running', () => {
    state().addVaultItem({ name: 'Shoes', amount: 6500, currency: 'NPR', hours: 24 });
    const id = state().vault[0].id;
    expect(state().bye(id)).toMatch(/cooling/i);
    expect(state().savings).toHaveLength(0);
    expect(state().streak.current).toBe(0);
  });

  it('moves the money to general savings and adds to the streak after the timer', () => {
    state().addVaultItem({ name: 'Shoes', amount: 6500, currency: 'NPR', hours: 24 });
    const item = state().vault[0];
    useApp.setState({ vault: [{ ...item, unlockAt: Date.now() - hour }] });
    expect(state().bye(item.id)).toBeNull();
    expect(state().vault[0].status).toBe('BYE');
    expect(savingsOverview(state()).unassigned).toBe(6500);
    expect(state().streak).toEqual({ current: 1, longest: 1 });
  });

  it('sends the money to the chosen milestone', () => {
    state().addMilestone('New phone', 20000);
    const milestone = state().milestones[0];
    state().addVaultItem({ name: 'Watch', amount: 9500, currency: 'NPR', hours: 1 });
    const item = state().vault[0];
    useApp.setState({ vault: [{ ...item, unlockAt: Date.now() - hour }] });
    state().bye(item.id, milestone.id);
    const overview = savingsOverview(state());
    expect(overview.unassigned).toBe(0);
    expect(overview.milestones[0].saved).toBe(9500);
  });

  it('cannot decide the same item twice', () => {
    state().addVaultItem({ name: 'Mouse', amount: 2800, currency: 'NPR', hours: 1 });
    const item = state().vault[0];
    useApp.setState({ vault: [{ ...item, unlockAt: Date.now() - hour }] });
    expect(state().bye(item.id)).toBeNull();
    expect(state().bye(item.id)).toMatch(/already/i);
    expect(state().streak.current).toBe(1);
  });

  it('resets the streak when the item is bought', () => {
    useApp.setState({ streak: { current: 4, longest: 4 } });
    state().addVaultItem({ name: 'Power bank', amount: 1900, currency: 'NPR', hours: 1 });
    state().bought(state().vault[0].id);
    expect(state().streak).toEqual({ current: 0, longest: 4 });
    expect(state().savings).toHaveLength(0);
  });
});

describe('savings', () => {
  it('keeps unassigned money separate from milestones', () => {
    state().addMilestone('Trek', 100000);
    state().deposit(3000, 'Gift', undefined);
    state().deposit(2000, 'Bonus', state().milestones[0].id);
    const o = savingsOverview(state());
    expect(o.total).toBe(5000);
    expect(o.unassigned).toBe(3000);
    expect(o.milestones[0].saved).toBe(2000);
  });

  it('moves money from general savings into a milestone without changing the total', () => {
    state().addMilestone('Trek', 100000);
    state().deposit(3000, 'Gift', undefined);
    expect(state().allocate(state().milestones[0].id, 1200)).toBeNull();
    const o = savingsOverview(state());
    expect(o.total).toBe(3000);
    expect(o.unassigned).toBe(1800);
    expect(o.milestones[0].saved).toBe(1200);
  });

  it('refuses to move more than general savings holds', () => {
    state().addMilestone('Trek', 100000);
    state().deposit(500, 'Gift', undefined);
    expect(state().allocate(state().milestones[0].id, 900)).toMatch(/not that much/i);
  });

  it('returns a deleted milestone money to general savings', () => {
    state().addMilestone('Trek', 100000);
    state().deposit(2000, 'Bonus', state().milestones[0].id);
    state().deleteMilestone(state().milestones[0].id);
    const o = savingsOverview(state());
    expect(o.unassigned).toBe(2000);
    expect(o.milestones).toHaveLength(0);
  });

  it('ticks and unticks envelopes and keeps the total in step', () => {
    state().addMilestone('Fund', 50000);
    state().addChallenge({ title: 'Rs 50 a day', kind: 'FLAT', unit: 50, milestoneId: state().milestones[0].id });
    const id = state().challenges[0].id;
    state().toggleEnvelope(id, 1);
    state().toggleEnvelope(id, 2);
    expect(savingsOverview(state()).milestones[0].saved).toBe(100);
    state().toggleEnvelope(id, 2);
    expect(savingsOverview(state()).milestones[0].saved).toBe(50);
    expect(state().challenges[0].filled).toEqual([1]);
  });
});

describe('budget', () => {
  it('converts other currencies into the base currency when logging', () => {
    state().addTx({ type: 'EXPENSE', amount: 10, currency: 'USD', categoryId: null, note: 'Book', date: todayLocal() });
    const tx = state().transactions[0];
    expect(tx.amountBase).toBeGreaterThan(10);
    expect(tx.rate).toBeCloseTo(tx.amountBase / 10, 1);
  });

  it('adds up this month into the summary', () => {
    state().addTx({ type: 'EXPENSE', amount: 700, currency: 'NPR', categoryId: null, note: 'Momo', date: todayLocal() });
    state().addBill({ name: 'Rent', amount: 15000, currency: 'NPR', dueDay: 1 });
    const s = buildSummary(state(), todayLocal().slice(0, 7));
    expect(s.spent).toBe(700);
    expect(s.fixedBills).toBe(15000);
    expect(s.available).toBe(55000 - 15000 - 700);
  });

  it('writes a csv and defuses formulas', () => {
    state().addTx({ type: 'EXPENSE', amount: 180, currency: 'NPR', categoryId: null, note: 'Rice, dal', date: todayLocal() });
    state().addTx({ type: 'EXPENSE', amount: 50, currency: 'NPR', categoryId: null, note: '=SUM(A1)', date: todayLocal() });
    const csv = transactionsCsv(state(), todayLocal().slice(0, 7));
    expect(csv).toContain('"Rice, dal"');
    expect(csv).toContain("'=SUM(A1)");
    expect(csv.split('\n')[0]).toContain('amount_base');
  });
});

describe('backup', () => {
  it('exports and restores everything', () => {
    state().addMilestone('Trek', 100000);
    state().deposit(2500, 'Gift', undefined);
    const backup = state().exportData();
    state().resetAll();
    expect(state().name).toBeNull();
    expect(state().importData(backup)).toBeNull();
    expect(state().name).toBe('Tester');
    expect(savingsOverview(state()).total).toBe(2500);
  });

  it('rejects files that are not backups', () => {
    expect(state().importData('not json')).toMatch(/JSON/);
    expect(state().importData('{"app":"other"}')).toMatch(/not a BrakeBuy backup/);
  });
});

