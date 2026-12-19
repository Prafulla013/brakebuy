import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { round } from './calc';
import { safeStorage } from './storage';
import { CURRENCIES, type Currency } from './types';

type PerUsd = Record<Currency, number>;

const FALLBACK: PerUsd = { USD: 1, NPR: 140, AUD: 1.52, JPY: 150, EUR: 0.92 };
const DECIMALS: Record<Currency, number> = { NPR: 2, USD: 2, AUD: 2, JPY: 0, EUR: 2 };
const URL = 'https://open.er-api.com/v6/latest/USD';
const MAX_AGE = 6 * 60 * 60 * 1000;

interface RatesState {
  perUsd: PerUsd;
  fetchedAt: number;
}

export const useRates = create<RatesState>()(
  persist(() => ({ perUsd: FALLBACK, fetchedAt: 0 }), {
    name: 'brakebuy-rates',
    storage: createJSONStorage(() => safeStorage),
  }),
);

export async function refreshRates(force = false) {
  if (!force && Date.now() - useRates.getState().fetchedAt < MAX_AGE) return;
  try {
    const res = await fetch(URL);
    if (!res.ok) return;
    const data = (await res.json()) as { result?: string; rates?: Record<string, number> };
    if (data.result !== 'success' || !data.rates) return;
    const next = {} as PerUsd;
    for (const c of CURRENCIES) {
      const v = data.rates[c.code];
      if (!v || v <= 0) return;
      next[c.code] = v;
    }
    useRates.setState({ perUsd: next, fetchedAt: Date.now() });
  } catch {
    return;
  }
}

export const crossRate = (from: Currency, to: Currency, perUsd: PerUsd = useRates.getState().perUsd) =>
  from === to ? 1 : perUsd[to] / perUsd[from];

export function convert(amount: number, from: Currency, to: Currency) {
  const rate = crossRate(from, to);
  return { rate, result: round(amount * rate, DECIMALS[to]) };
}
