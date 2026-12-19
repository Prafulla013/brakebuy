import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { createJSONStorage, persist } from 'zustand/middleware';
import { envelopeAmount, hourlyRate, workTime } from '../lib/calc';
import { DATA_KEYS, emptyData } from '../lib/defaults';
import { uid } from '../lib/id';
import { convert } from '../lib/rates';
import { safeStorage } from '../lib/storage';
import { CURRENCIES, type ChallengeKind, type Currency, type Data, type SavingsEntry } from '../lib/types';

interface Actions {
  start: (name: string, baseCurrency: Currency) => void;
  rename: (name: string) => void;
  setIncome: (monthly: number, hoursPerWeek: number) => void;
  addTx: (t: { type: 'INCOME' | 'EXPENSE'; amount: number; currency: Currency; categoryId: string | null; note: string; date: string }) => void;
  deleteTx: (id: string) => void;
  setLimit: (categoryId: string, limit: number | null) => void;
  addBill: (b: { name: string; amount: number; currency: Currency; dueDay: number }) => void;
  toggleBill: (id: string) => void;
  deleteBill: (id: string) => void;
  addVaultItem: (v: { name: string; amount: number; currency: Currency; hours: number }) => void;
  removeVaultItem: (id: string) => void;
  bye: (id: string, milestoneId?: string) => string | null;
  bought: (id: string) => void;
  deposit: (amount: number, note: string, milestoneId?: string) => string | null;
  allocate: (milestoneId: string, amount: number) => string | null;
  addMilestone: (title: string, target: number) => void;
  deleteMilestone: (id: string) => void;
  addChallenge: (c: { title: string; kind: ChallengeKind; unit: number; milestoneId?: string }) => void;
  toggleEnvelope: (challengeId: string, number: number) => void;
  deleteChallenge: (id: string) => void;
  exportData: () => string;
  importData: (raw: string) => string | null;
  resetAll: () => void;
}

export type AppState = Data & Actions;

const pickData = (s: AppState): Data =>
  Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]])) as unknown as Data;

const entry = (source: SavingsEntry['source'], amountBase: number, note: string, milestoneId: string | null): SavingsEntry => ({
  id: uid(), source, amountBase, note, milestoneId, createdAt: Date.now(),
});

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      ...emptyData(),

      start: (name, baseCurrency) => set({ ...emptyData(), name: name.trim(), baseCurrency }),
      rename: (name) => set({ name: name.trim() }),
      setIncome: (monthly, hoursPerWeek) => set({ income: { monthly, hoursPerWeek } }),

      addTx: (t) => {
        const { baseCurrency, transactions } = get();
        const fx = convert(t.amount, t.currency, baseCurrency);
        set({
          transactions: [{ id: uid(), ...t, rate: fx.rate, amountBase: fx.result }, ...transactions],
        });
      },
      deleteTx: (id) => set({ transactions: get().transactions.filter((t) => t.id !== id) }),
      setLimit: (categoryId, limit) =>
        set({ categories: get().categories.map((c) => (c.id === categoryId ? { ...c, limit } : c)) }),

      addBill: (b) => set({ bills: [...get().bills, { id: uid(), active: true, ...b }] }),
      toggleBill: (id) => set({ bills: get().bills.map((b) => (b.id === id ? { ...b, active: !b.active } : b)) }),
      deleteBill: (id) => set({ bills: get().bills.filter((b) => b.id !== id) }),

      addVaultItem: (v) => {
        const { baseCurrency, income, vault } = get();
        const fx = convert(v.amount, v.currency, baseCurrency);
        const hourly = hourlyRate(income);
        const now = Date.now();
        set({
          vault: [
            {
              id: uid(), name: v.name.trim(), amount: v.amount, currency: v.currency, amountBase: fx.result,
              workMinutes: hourly ? workTime(fx.result, hourly).totalMinutes : null, status: 'WAITING',
              createdAt: now, unlockAt: now + v.hours * 3600000, resolvedAt: null,
            },
            ...vault,
          ],
        });
      },
      removeVaultItem: (id) => set({ vault: get().vault.filter((v) => !(v.id === id && v.status === 'WAITING')) }),

      bye: (id, milestoneId) => {
        const s = get();
        const item = s.vault.find((v) => v.id === id);
        if (!item) return 'Item not found.';
        if (item.status !== 'WAITING') return 'This item has already been decided.';
        if (item.unlockAt > Date.now()) return 'Still cooling down. Come back when the timer ends.';
        if (milestoneId && !s.milestones.some((m) => m.id === milestoneId)) return 'Milestone not found.';
        const current = s.streak.current + 1;
        set({
          vault: s.vault.map((v) => (v.id === id ? { ...v, status: 'BYE', resolvedAt: Date.now() } : v)),
          savings: [entry('BYE', item.amountBase, `Said bye to ${item.name}`, milestoneId ?? null), ...s.savings],
          streak: { current, longest: Math.max(s.streak.longest, current) },
        });
        return null;
      },
      bought: (id) => {
        const s = get();
        const item = s.vault.find((v) => v.id === id);
        if (!item || item.status !== 'WAITING') return;
        set({
          vault: s.vault.map((v) => (v.id === id ? { ...v, status: 'BOUGHT', resolvedAt: Date.now() } : v)),
          streak: { ...s.streak, current: 0 },
        });
      },

      deposit: (amount, note, milestoneId) => {
        const s = get();
        if (!(amount > 0)) return 'Enter an amount above zero.';
        if (milestoneId && !s.milestones.some((m) => m.id === milestoneId)) return 'Milestone not found.';
        set({ savings: [entry('MANUAL', amount, note, milestoneId ?? null), ...s.savings] });
        return null;
      },
      allocate: (milestoneId, amount) => {
        const s = get();
        const milestone = s.milestones.find((m) => m.id === milestoneId);
        if (!milestone) return 'Milestone not found.';
        const general = s.savings.filter((e) => e.milestoneId === null).reduce((sum, e) => sum + e.amountBase, 0);
        if (!(amount > 0)) return 'Enter an amount above zero.';
        if (amount > general) return 'There is not that much in general savings.';
        set({
          savings: [
            entry('MANUAL', amount, 'Moved from general savings', milestoneId),
            entry('MANUAL', -amount, `Moved to ${milestone.title}`, null),
            ...s.savings,
          ],
        });
        return null;
      },

      addMilestone: (title, target) => set({ milestones: [...get().milestones, { id: uid(), title: title.trim(), target }] }),
      deleteMilestone: (id) => {
        const s = get();
        set({
          milestones: s.milestones.filter((m) => m.id !== id),
          savings: s.savings.map((e) => (e.milestoneId === id ? { ...e, milestoneId: null } : e)),
          challenges: s.challenges.map((c) => (c.milestoneId === id ? { ...c, milestoneId: null } : c)),
        });
      },

      addChallenge: (c) =>
        set({
          challenges: [
            { id: uid(), title: c.title.trim(), kind: c.kind, unit: c.unit, milestoneId: c.milestoneId ?? null, filled: [], createdAt: Date.now() },
            ...get().challenges,
          ],
        }),
      toggleEnvelope: (challengeId, number) => {
        const s = get();
        const c = s.challenges.find((x) => x.id === challengeId);
        if (!c || number < 1 || number > 100) return;
        const on = !c.filled.includes(number);
        const amount = envelopeAmount(c.kind, c.unit, number);
        set({
          challenges: s.challenges.map((x) =>
            x.id === challengeId
              ? { ...x, filled: on ? [...x.filled, number].sort((a, b) => a - b) : x.filled.filter((n) => n !== number) }
              : x,
          ),
          savings: [
            entry('ENVELOPE', on ? amount : -amount, `${on ? 'Envelope' : 'Undid envelope'} #${number} (${c.title})`, c.milestoneId),
            ...s.savings,
          ],
        });
      },
      deleteChallenge: (id) => set({ challenges: get().challenges.filter((c) => c.id !== id) }),

      exportData: () => JSON.stringify({ app: 'brakebuy', version: 1, exportedAt: new Date().toISOString(), data: pickData(get()) }, null, 2),
      importData: (raw) => {
        let parsed: { app?: string; data?: Partial<Data> };
        try {
          parsed = JSON.parse(raw);
        } catch {
          return 'That file is not valid JSON.';
        }
        const d = parsed.data;
        if ((parsed.app !== 'brakebuy' && parsed.app !== 'skipwise') || !d || typeof d.name !== 'string') return 'That is not a BrakeBuy backup.';
        if (!CURRENCIES.some((c) => c.code === d.baseCurrency)) return 'The backup has an unknown base currency.';
        const lists = ['categories', 'transactions', 'bills', 'vault', 'savings', 'milestones', 'challenges'] as const;
        if (lists.some((k) => !Array.isArray(d[k]))) return 'The backup is missing some data.';
        set({ ...emptyData(), ...d });
        return null;
      },
      resetAll: () => set({ ...emptyData() }),
    }),
    {
      name: 'brakebuy-data',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => pickData(s as AppState),
    },
  ),
);

export const dataOf = (s: AppState): Data => pickData(s);

export const useData = () => useApp(useShallow(dataOf));
