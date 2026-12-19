import { useState } from 'react';
import { Check, ShoppingBag, Trash2 } from 'lucide-react';
import { useApp, useData } from '../store/app';
import { useNow } from '../hooks';
import { money, workLabel } from '../lib/format';
import { futureValue, round } from '../lib/calc';
import { CURRENCIES, type Currency, type VaultItem } from '../lib/types';
import CountdownBar from '../components/CountdownBar';

const PRESETS = [
  { label: '24 hours', hours: 24 },
  { label: '3 days', hours: 72 },
  { label: '7 days', hours: 168 },
  { label: '30 days', hours: 720 },
];

export default function Vault() {
  const d = useData();
  const addVaultItem = useApp((s) => s.addVaultItem);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(d.baseCurrency);
  const [hours, setHours] = useState(24);

  const waiting = d.vault.filter((i) => i.status === 'WAITING').sort((a, b) => a.unlockAt - b.unlockAt);
  const done = d.vault.filter((i) => i.status !== 'WAITING').sort((a, b) => (b.resolvedAt ?? 0) - (a.resolvedAt ?? 0));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    addVaultItem({ name, amount: Number(amount), currency, hours });
    setName('');
    setAmount('');
  };

  return (
    <div className="space-y-6">
      <div className="pt-2">
        <h1 className="text-3xl font-extrabold">Cooldown vault</h1>
        <p className="mt-1 text-ink/70">
          Add what you want to buy and wait before paying. Current streak: <span className="font-bold num">{d.streak.current}</span>, best: <span className="font-bold num">{d.streak.longest}</span>.
        </p>
      </div>

      <form onSubmit={submit} className="card grid gap-3 md:grid-cols-[1.5fr_1fr_auto_auto_auto]">
        <div>
          <label className="label" htmlFor="v-name">Item</label>
          <input id="v-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Mechanical keyboard" />
        </div>
        <div>
          <label className="label" htmlFor="v-amt">Price</label>
          <input id="v-amt" className="input num" required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
        </div>
        <div>
          <label className="label" htmlFor="v-cur">Currency</label>
          <select id="v-cur" className="input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            {CURRENCIES.map((c) => <option key={c.code}>{c.code}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="v-dur">Wait</label>
          <select id="v-dur" className="input" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            {PRESETS.map((p) => <option key={p.hours} value={p.hours}>{p.label}</option>)}
          </select>
        </div>
        <div className="flex items-end"><button className="btn-ink w-full" disabled={!Number(amount)}>Add to vault</button></div>
      </form>

      <section aria-label="Waiting items">
        {waiting.length === 0 ? (
          <p className="card text-ink/60">The vault is empty. Add something you are tempted to buy and start the clock.</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {waiting.map((i) => <VaultCard key={i.id} item={i} />)}
          </ul>
        )}
      </section>

      {done.length > 0 && (
        <section className="card">
          <h2 className="text-lg font-bold">History</h2>
          <ul className="mt-3 divide-y divide-line">
            {done.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="truncate font-semibold">{i.name}</span>
                <span className="num text-ink/60">{money(i.amountBase, d.baseCurrency)}</span>
                <span className={`chip ${i.status === 'BYE' ? '!border-saved/30 !text-saved' : '!text-alarm'}`}>{i.status === 'BYE' ? 'Said bye' : 'Bought it'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function VaultCard({ item }: { item: VaultItem }) {
  const now = useNow(1000);
  const base = useApp((s) => s.baseCurrency);
  const milestones = useApp((s) => s.milestones);
  const bye = useApp((s) => s.bye);
  const bought = useApp((s) => s.bought);
  const remove = useApp((s) => s.removeVaultItem);
  const [milestoneId, setMilestoneId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const ready = item.unlockAt <= now;

  return (
    <li className="card space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">{item.name}</h3>
          <div className="text-sm text-ink/60 num">
            {money(item.amount, item.currency)}
            {item.currency !== base && <> = {money(item.amountBase, base)}</>}
          </div>
        </div>
        <button className="btn-danger !p-2" aria-label={`Remove ${item.name}`} onClick={() => remove(item.id)}><Trash2 size={16} /></button>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {item.workMinutes != null && <span className="chip">{workLabel(item.workMinutes)} of work</span>}
        <span className="chip">Invested 5y: {money(round(futureValue(item.amountBase, 8, 5)), base)}</span>
      </div>

      <CountdownBar item={item} />

      <div>
        <label className="label" htmlFor={`save-to-${item.id}`}>If you say bye, save the money to</label>
        <select id={`save-to-${item.id}`} className="input" value={milestoneId} onChange={(e) => setMilestoneId(e.target.value)}>
          <option value="">General savings (no milestone)</option>
          {milestones.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
      </div>

      <div className="flex gap-2">
        <button className="btn-primary flex-1" disabled={!ready} onClick={() => setError(bye(item.id, milestoneId || undefined))}>
          <Check size={16} /> Bye
        </button>
        <button className="btn-ghost" onClick={() => window.confirm('Buying it resets your no-buy streak. Continue?') && bought(item.id)}>
          <ShoppingBag size={16} /> I bought it
        </button>
      </div>
      {!ready && <p className="text-xs text-ink/50">Bye unlocks when the timer ends.</p>}
      {error && <p className="text-sm text-alarm" role="alert">{error}</p>}
    </li>
  );
}
