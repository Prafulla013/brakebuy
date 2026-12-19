import { useState } from 'react';
import { useApp } from '../store/app';
import Logo from '../components/Logo';
import { CURRENCIES, type Currency } from '../lib/types';
import { storageWorks } from '../lib/storage';

export default function Welcome() {
  const start = useApp((s) => s.start);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<Currency>('NPR');

  return (
    <div className="mx-auto grid min-h-screen max-w-5xl items-center gap-10 px-5 py-10 md:grid-cols-2">
      <div>
        <Logo size={88} />
        <p className="mt-4 max-w-md text-lg text-ink/70">
          Check what things cost in work hours, wait before you buy, and keep the money when you skip it.
        </p>
        <p className="mt-6 max-w-md text-sm text-ink/60">
          No account and no server. Everything you enter is saved in this browser on this device, and nobody else can see it.
        </p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); start(name, currency); }}
        className="card space-y-4"
      >
        <h1 className="text-2xl font-bold">What should we call you?</h1>
        <div>
          <label className="label" htmlFor="name">Your name</label>
          <input id="name" className="input" required autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <fieldset>
          <legend className="label">Base currency</legend>
          <div className="flex flex-wrap gap-2">
            {CURRENCIES.map((c) => (
              <button type="button" key={c.code} onClick={() => setCurrency(c.code)} aria-pressed={currency === c.code} title={c.name}
                className={`rounded-xl border px-3 py-2 text-sm font-semibold ${currency === c.code ? 'border-ink bg-ink text-white' : 'border-line bg-surface'}`}>
                {c.code}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-ink/50">Totals are shown in this currency. You can still log items in any of the five. This cannot be changed later.</p>
        </fieldset>
        {!storageWorks() && (
          <p className="text-sm text-alarm" role="alert">This browser is blocking storage (private mode?). Your data will be lost when you close the tab.</p>
        )}
        <button className="btn-primary w-full" disabled={!name.trim()}>Start</button>
      </form>
    </div>
  );
}
