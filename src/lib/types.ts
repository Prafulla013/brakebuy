export type Currency = 'NPR' | 'USD' | 'AUD' | 'JPY' | 'EUR';

export const CURRENCIES: { code: Currency; name: string }[] = [
  { code: 'NPR', name: 'Nepalese rupee' },
  { code: 'USD', name: 'US dollar' },
  { code: 'AUD', name: 'Australian dollar' },
  { code: 'JPY', name: 'Japanese yen' },
  { code: 'EUR', name: 'Euro' },
];

export interface Income { monthly: number; hoursPerWeek: number }

export interface Category { id: string; name: string; kind: 'EXPENSE' | 'INCOME'; limit: number | null; color: string }

export interface Tx {
  id: string; type: 'INCOME' | 'EXPENSE'; amount: number; currency: Currency; rate: number;
  amountBase: number; categoryId: string | null; note: string; date: string;
}

export interface Bill { id: string; name: string; amount: number; currency: Currency; dueDay: number; active: boolean }

export interface VaultItem {
  id: string; name: string; amount: number; currency: Currency; amountBase: number; workMinutes: number | null;
  status: 'WAITING' | 'BYE' | 'BOUGHT'; createdAt: number; unlockAt: number; resolvedAt: number | null;
}

export interface SavingsEntry {
  id: string; source: 'BYE' | 'ENVELOPE' | 'MANUAL'; amountBase: number; note: string;
  milestoneId: string | null; createdAt: number;
}

export interface Milestone { id: string; title: string; target: number }

export type ChallengeKind = 'FLAT' | 'INCREASING';

export interface Challenge {
  id: string; title: string; kind: ChallengeKind; unit: number; milestoneId: string | null;
  filled: number[]; createdAt: number;
}

export interface Data {
  name: string | null;
  baseCurrency: Currency;
  income: Income;
  categories: Category[];
  transactions: Tx[];
  bills: Bill[];
  vault: VaultItem[];
  savings: SavingsEntry[];
  milestones: Milestone[];
  challenges: Challenge[];
  streak: { current: number; longest: number };
}
