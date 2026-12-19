import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Lock } from 'lucide-react';
import { useApp } from '../store/app';
import { analyzeWorth } from '../lib/worth';
import { compactNumber, money, workLabel } from '../lib/format';
import { CURRENCIES, type Currency } from '../lib/types';
import IncomeForm from '../components/IncomeForm';

const VERDICT = {
  easy: 'Less than two hours of work.',
  think: 'More than two hours of work. Think about it.',
  hard: 'More than a full workday of work.',
} as const;

const WAITS = [
  { label: '24 hours', hours: 24 },
  { label: '3 days', hours: 72 },
  { label: '7 days', hours: 168 },
];

export default function WorthIt() {
  const base = useApp((s) => s.baseCurrency);
  const income = useApp((s) => s.income);
  const addVaultItem = useApp((s) => s.addVaultItem);
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(base);
  const [years, setYears] = useState(5);
  const [rate, setRate] = useState('8');
  const [wait, setWait] = useState(24);

  const result = useMemo(
    () => analyzeWorth({ amount: Number(amount) || 0, currency, base, income, years, returnPct: Number(rate) || 0 }),
    [amount, currency, base, income, years, rate],
  );

  const parkIt = () => {
    addVaultItem({ name: name.trim() || 'Untitled', amount: Number(amount), currency, hours: wait });
    nav('/vault');
  };

  return (
    <div className="space-y-6">
      <div className="pt-2">
        <h1 className="text-3xl font-extrabold">Is it worth it?</h1>
        <p className="mt-1 text-ink/70">Enter a price in any currency to see how long you work to pay for it.</p>
      </div>

      <details className="card" open={!income.monthly}>
        <summary className="cursor-pointer text-sm font-semibold">
          Income used: {income.monthly ? `${money(income.monthly, base)} a month` : 'not set'} (change)
        </summary>
        <div className="mt-4"><IncomeForm /></div>
      </details>

      <section className="card grid gap-3 md:grid-cols-[1.4fr_1fr_auto]">
        <div>
          <label className="label" htmlFor="w-name">What is it?</label>
          <input id="w-name" className="input" placeholder="Headphones" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="w-amt">Price</label>
          <input id="w-amt" className="input num" inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
        </div>
        <div>
          <label className="label" htmlFor="w-cur">Currency</label>
          <select id="w-cur" className="input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            {CURRENCIES.map((c) => <option key={c.code}>{c.code}</option>)}
          </select>
        </div>
      </section>

      {!income.monthly && Number(amount) > 0 && <p className="text-sm text-alarm" role="alert">Enter your monthly income above first.</p>}
      {!result && income.monthly > 0 && <p className="text-ink/50">Enter a price to see the cost in work time.</p>}

      {result && (
        <div className="space-y-6">
          <section className="card" aria-live="polite">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <div className="text-sm text-ink/60">Work time</div>
                <div className="font-display text-5xl font-extrabold num">{workLabel(result.work.totalMinutes)}</div>
                <div className="text-sm text-ink/60 num">
                  at {money(result.hourly, base)} an hour
                  {result.work.workDays >= 1 && <>, {result.work.workDays} workdays</>}
                </div>
              </div>
              <div>
                <div className="text-sm text-ink/60">Share of one month's income</div>
                <div className="font-display text-5xl font-extrabold num">{result.sharePct}%</div>
                <div className="text-sm text-ink/60 num">
                  {money(Number(amount), currency)}
                  {currency !== base && <> = {money(result.amountBase, base)}</>}
                </div>
              </div>
            </div>
            <p className="mt-4 font-semibold">{VERDICT[result.level]}</p>
          </section>

          <section className="card">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-lg font-bold">If you invest it instead</h2>
              <div className="flex gap-2">
                <div>
                  <label className="label" htmlFor="w-rate">Yearly return (%)</label>
                  <input id="w-rate" className="input num !w-24" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ''))} />
                </div>
                <div>
                  <label className="label" htmlFor="w-yrs">Years</label>
                  <select id="w-yrs" className="input" value={years} onChange={(e) => setYears(Number(e.target.value))}>
                    {[1, 3, 5, 10, 20, 30].map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <p className="mt-3 text-ink/70">
              {money(result.amountBase, base)} becomes{' '}
              <span className="font-display text-xl font-bold text-saved num">{money(result.futureValue, base)}</span>{' '}
              in {years} {years === 1 ? 'year' : 'years'}.
            </p>
            <div className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={result.series} margin={{ left: 0, right: 8, top: 8 }}>
                  <CartesianGrid stroke="#EBCFB9" vertical={false} />
                  <XAxis dataKey="year" tickLine={false} fontSize={12} tickFormatter={(y: number) => `${y}y`} />
                  <YAxis width={60} tickLine={false} axisLine={false} fontSize={12} tickFormatter={compactNumber} />
                  <Tooltip formatter={(v: number) => money(v, base)} labelFormatter={(y) => `After ${y} years`} />
                  <Area isAnimationActive={false} type="monotone" dataKey="value" stroke="#2E9E6B" strokeWidth={2.5} fill="#2E9E6B22" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="card flex flex-wrap items-end gap-3">
            <div className="min-w-[14rem] flex-1">
              <h2 className="text-lg font-bold">Not sure?</h2>
              <p className="text-sm text-ink/60">Put it in the vault and decide when the timer ends.</p>
            </div>
            <div>
              <label className="label" htmlFor="w-wait">Wait</label>
              <select id="w-wait" className="input" value={wait} onChange={(e) => setWait(Number(e.target.value))}>
                {WAITS.map((w) => <option key={w.hours} value={w.hours}>{w.label}</option>)}
              </select>
            </div>
            <button className="btn-ink" onClick={parkIt}><Lock size={16} /> Put in vault</button>
          </section>
        </div>
      )}
    </div>
  );
}
