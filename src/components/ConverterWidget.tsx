import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { useApp } from '../store/app';
import { convert, crossRate, useRates } from '../lib/rates';
import { CURRENCIES, type Currency } from '../lib/types';
import { money, timeAgo } from '../lib/format';

export default function ConverterWidget() {
  const base = useApp((s) => s.baseCurrency);
  const fetchedAt = useRates((s) => s.fetchedAt);
  const perUsd = useRates((s) => s.perUsd);
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState<Currency>(base);
  const [to, setTo] = useState<Currency>(base === 'USD' ? 'NPR' : 'USD');

  const n = Number(amount) || 0;
  const result = convert(n, from, to);

  return (
    <section className="card" aria-labelledby="conv-title">
      <h2 id="conv-title" className="text-lg font-bold">Currency converter</h2>
      <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
        <div>
          <label className="label" htmlFor="conv-amount">Amount</label>
          <input id="conv-amount" className="input num" inputMode="decimal" value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
        </div>
        <div>
          <label className="label" htmlFor="conv-from">From</label>
          <select id="conv-from" className="input" value={from} onChange={(e) => setFrom(e.target.value as Currency)}>
            {CURRENCIES.map((c) => <option key={c.code}>{c.code}</option>)}
          </select>
        </div>
      </div>

      <div className="my-2 flex justify-center">
        <button onClick={() => { setFrom(to); setTo(from); }} className="btn-ghost !rounded-full !p-2" aria-label="Swap currencies">
          <ArrowLeftRight size={16} className="rotate-90" />
        </button>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div className="rounded-xl bg-ink px-4 py-2.5 text-white" aria-live="polite">
          <span className="font-display text-2xl font-bold num">{money(result.result, to)}</span>
        </div>
        <select aria-label="To currency" className="input" value={to} onChange={(e) => setTo(e.target.value as Currency)}>
          {CURRENCIES.map((c) => <option key={c.code}>{c.code}</option>)}
        </select>
      </div>

      <p className="mt-3 text-xs text-ink/60 num">
        1 {from} = {result.rate.toFixed(4)} {to}. {fetchedAt ? `Rates updated ${timeAgo(fetchedAt)}.` : 'Using approximate rates until the live rates load.'}
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-ink/70 num">
        {CURRENCIES.filter((c) => c.code !== from).map((c) => (
          <li key={c.code} className="flex justify-between">
            <span>1 {from}</span>
            <span>{crossRate(from, c.code, perUsd).toFixed(c.code === 'JPY' || c.code === 'NPR' ? 2 : 4)} {c.code}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
