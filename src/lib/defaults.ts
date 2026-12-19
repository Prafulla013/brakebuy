import { uid } from './id';
import type { Category, Data } from './types';

export const defaultCategories = (): Category[] =>
  [
    { name: 'Groceries', kind: 'EXPENSE', color: '#E8A23B' },
    { name: 'Household', kind: 'EXPENSE', color: '#4E8FB5' },
    { name: 'Eating out', kind: 'EXPENSE', color: '#D9627B' },
    { name: 'Transport', kind: 'EXPENSE', color: '#8C6BB1' },
    { name: 'Health', kind: 'EXPENSE', color: '#2E9E6B' },
    { name: 'Other', kind: 'EXPENSE', color: '#8A8F98' },
    { name: 'Salary', kind: 'INCOME', color: '#2E9E6B' },
    { name: 'Side income', kind: 'INCOME', color: '#C8581F' },
  ].map((c) => ({ id: uid(), limit: null, ...c }) as Category);

export const emptyData = (): Data => ({
  name: null,
  baseCurrency: 'NPR',
  income: { monthly: 0, hoursPerWeek: 48 },
  categories: defaultCategories(),
  transactions: [],
  bills: [],
  vault: [],
  savings: [],
  milestones: [],
  challenges: [],
  streak: { current: 0, longest: 0 },
});

export const DATA_KEYS = [
  'name', 'baseCurrency', 'income', 'categories', 'transactions', 'bills', 'vault', 'savings',
  'milestones', 'challenges', 'streak',
] as const;
