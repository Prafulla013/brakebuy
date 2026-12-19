import { challengeTarget, envelopeAmount, round } from './calc';
import type { Challenge, Data } from './types';

export function savingsOverview(d: Data) {
  const sumFor = (id: string | null) =>
    round(d.savings.filter((e) => e.milestoneId === id).reduce((s, e) => s + e.amountBase, 0));

  return {
    total: round(d.savings.reduce((s, e) => s + e.amountBase, 0)),
    unassigned: sumFor(null),
    milestones: d.milestones.map((m) => {
      const saved = sumFor(m.id);
      return {
        ...m,
        saved,
        progressPct: Math.min(100, Math.max(0, round((saved / m.target) * 100, 0))),
        achieved: saved >= m.target,
      };
    }),
  };
}

export function challengeBoard(c: Challenge, milestones: Data['milestones']) {
  const envelopes = Array.from({ length: 100 }, (_, i) => ({
    number: i + 1,
    amount: envelopeAmount(c.kind, c.unit, i + 1),
    filled: c.filled.includes(i + 1),
  }));
  return {
    ...c,
    envelopes,
    target: challengeTarget(c.kind, c.unit),
    saved: round(envelopes.filter((e) => e.filled).reduce((s, e) => s + e.amount, 0)),
    filledCount: c.filled.length,
    milestoneTitle: milestones.find((m) => m.id === c.milestoneId)?.title ?? null,
  };
}
