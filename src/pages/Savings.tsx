import { useMemo, useState } from 'react';
import { Check, Trash2, Trophy } from 'lucide-react';
import { useApp, useData } from '../store/app';
import { challengeBoard, savingsOverview } from '../lib/savings';
import { money } from '../lib/format';
import type { ChallengeKind, Currency } from '../lib/types';

const DEFAULT_FLAT: Record<Currency, number> = { USD: 1, EUR: 1, AUD: 1, JPY: 100, NPR: 50 };

type Overview = ReturnType<typeof savingsOverview>;
type Board = ReturnType<typeof challengeBoard>;

export default function Savings() {
  const d = useData();
  const base = d.baseCurrency;
  const sv = useMemo(() => savingsOverview(d), [d]);
  const boards = useMemo(() => d.challenges.map((c) => challengeBoard(c, d.milestones)), [d.challenges, d.milestones]);

  return (
    <div className="space-y-6">
      <div className="pt-2">
        <h1 className="text-3xl font-extrabold">Savings</h1>
        <p className="mt-1 text-ink/70">Every rupee is either inside a milestone or in general savings. Nothing is lost in between.</p>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="card">
          <div className="text-xs font-semibold text-ink/60">Total saved</div>
          <div className="font-display text-3xl font-extrabold text-saved num">{money(sv.total, base)}</div>
        </div>
        <div className="card">
          <div className="text-xs font-semibold text-ink/60">General savings (no milestone)</div>
          <div className="font-display text-3xl font-extrabold num">{money(sv.unassigned, base)}</div>
        </div>
        <div className="card">
          <div className="text-xs font-semibold text-ink/60">No-buy streak</div>
          <div className="font-display text-3xl font-extrabold num">{d.streak.current}</div>
          <div className="text-xs text-ink/50">best {d.streak.longest}</div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Milestones sv={sv} base={base} />
        <Deposit sv={sv} base={base} />
      </div>

      <section className="space-y-4" aria-label="Envelope challenges">
        <h2 className="text-xl font-bold">100-envelope challenge</h2>
        <NewChallenge sv={sv} base={base} />
        {boards.map((c) => <BoardCard key={c.id} c={c} base={base} />)}
      </section>

      {d.savings.length > 0 && (
        <section className="card">
          <h2 className="text-lg font-bold">Recent activity</h2>
          <ul className="mt-3 divide-y divide-line text-sm">
            {d.savings.slice(0, 15).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 flex-1 truncate">{e.note}</span>
                <span className="chip shrink-0">{d.milestones.find((m) => m.id === e.milestoneId)?.title ?? 'General'}</span>
                <span className={`w-28 shrink-0 text-right font-semibold num ${e.amountBase < 0 ? 'text-alarm' : 'text-saved'}`}>
                  {e.amountBase < 0 ? '' : '+'}{money(e.amountBase, base)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Milestones({ sv, base }: { sv: Overview; base: Currency }) {
  const addMilestone = useApp((s) => s.addMilestone);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');

  return (
    <section className="card">
      <h2 className="text-lg font-bold">Milestones</h2>
      <ul className="mt-3 space-y-4">
        {sv.milestones.length === 0 && <li className="text-sm text-ink/60">No milestones yet. Add a goal below, like an emergency fund.</li>}
        {sv.milestones.map((m) => <MilestoneRow key={m.id} m={m} base={base} general={sv.unassigned} />)}
      </ul>
      <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); addMilestone(title, Number(target)); setTitle(''); setTarget(''); }}>
        <input aria-label="Milestone name" className="input" placeholder="New laptop" required value={title} onChange={(e) => setTitle(e.target.value)} />
        <input aria-label={`Target in ${base}`} className="input num !w-32" placeholder={`Target ${base}`} inputMode="decimal" required value={target} onChange={(e) => setTarget(e.target.value.replace(/[^\d.]/g, ''))} />
        <button className="btn-ink" disabled={!Number(target)}>Add</button>
      </form>
    </section>
  );
}

function MilestoneRow({ m, base, general }: { m: Overview['milestones'][number]; base: Currency; general: number }) {
  const deleteMilestone = useApp((s) => s.deleteMilestone);
  const allocate = useApp((s) => s.allocate);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  return (
    <li>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-1.5 font-semibold">{m.achieved && <Trophy size={14} className="text-saved" />}{m.title}</span>
        <button className="btn-danger !p-1" aria-label={`Delete ${m.title}`} onClick={() => window.confirm(`Delete ${m.title}? Its money goes back to general savings.`) && deleteMilestone(m.id)}><Trash2 size={13} /></button>
      </div>
      <div className="mt-1 text-xs text-ink/60 num">{money(m.saved, base)} of {money(m.target, base)} ({m.progressPct}%)</div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-peach-200/60" role="progressbar" aria-valuenow={m.progressPct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${m.achieved ? 'bg-saved' : 'bg-brand'}`} style={{ width: `${m.progressPct}%` }} />
      </div>
      {general > 0 && (
        <form className="mt-2 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const err = allocate(m.id, Number(amount)); setError(err); if (!err) setAmount(''); }}>
          <input aria-label={`Amount to move into ${m.title}`} className="input num !w-32 !py-1.5" placeholder="Amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
          <button className="btn-ghost !py-1.5 text-xs" disabled={!Number(amount)}>Move from general</button>
        </form>
      )}
      {error && <p className="mt-1 text-xs text-alarm" role="alert">{error}</p>}
    </li>
  );
}

function Deposit({ sv, base }: { sv: Overview; base: Currency }) {
  const deposit = useApp((s) => s.deposit);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = deposit(Number(amount), note.trim() || 'Added money', to || undefined);
    setError(err);
    if (!err) {
      setAmount('');
      setNote('');
    }
  };

  return (
    <form className="card space-y-3" onSubmit={submit}>
      <h2 className="text-lg font-bold">Add money</h2>
      <p className="text-sm text-ink/60">Choose where it goes. Without a milestone it is kept as general savings and shown separately.</p>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label" htmlFor="d-amt">Amount ({base})</label><input id="d-amt" className="input num" required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} /></div>
        <div><label className="label" htmlFor="d-note">Note</label><input id="d-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
      </div>
      <div>
        <label className="label" htmlFor="d-to">Goes to</label>
        <select id="d-to" className="input" value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">General savings (no milestone)</option>
          {sv.milestones.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
      </div>
      {error && <p className="text-sm text-alarm" role="alert">{error}</p>}
      <button className="btn-primary" disabled={!Number(amount)}>Add</button>
    </form>
  );
}

function NewChallenge({ sv, base }: { sv: Overview; base: Currency }) {
  const addChallenge = useApp((s) => s.addChallenge);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<ChallengeKind>('FLAT');
  const [unit, setUnit] = useState(String(DEFAULT_FLAT[base]));
  const [to, setTo] = useState('');

  const n = Number(unit) || 0;
  const preview =
    kind === 'FLAT'
      ? `100 envelopes of ${money(n, base)} each. Total ${money(n * 100, base)}.`
      : `Envelope 1 holds ${money(n, base)}, envelope 50 holds ${money(n * 50, base)}, envelope 100 holds ${money(n * 100, base)}. Total ${money(n * 5050, base)}.`;

  const pick = (k: ChallengeKind) => {
    setKind(k);
    setUnit(k === 'FLAT' ? String(DEFAULT_FLAT[base]) : '1');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    addChallenge({
      title: title.trim() || (kind === 'FLAT' ? `${money(n, base)} for 100 days` : 'Growing envelopes'),
      kind,
      unit: n,
      milestoneId: to || undefined,
    });
    setTitle('');
  };

  return (
    <form className="card space-y-4" onSubmit={submit}>
      <div className="inline-flex flex-wrap rounded-xl border border-line p-1" role="group" aria-label="Challenge type">
        <button type="button" aria-pressed={kind === 'FLAT'} onClick={() => pick('FLAT')} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${kind === 'FLAT' ? 'bg-ink text-white' : 'text-ink/60'}`}>Same amount every envelope</button>
        <button type="button" aria-pressed={kind === 'INCREASING'} onClick={() => pick('INCREASING')} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${kind === 'INCREASING' ? 'bg-ink text-white' : 'text-ink/60'}`}>Growing (1, 2, 3 ... 100)</button>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <div>
          <label className="label" htmlFor="c-title">Name (optional)</label>
          <input id="c-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="c-unit">{kind === 'FLAT' ? `Each envelope holds (${base})` : `Step (${base}): envelope N holds N x step`}</label>
          <input id="c-unit" className="input num" required inputMode="decimal" value={unit} onChange={(e) => setUnit(e.target.value.replace(/[^\d.]/g, ''))} />
        </div>
        <div>
          <label className="label" htmlFor="c-to">Money goes to</label>
          <select id="c-to" className="input" value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">General savings (no milestone)</option>
            {sv.milestones.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
        </div>
      </div>
      <p className="text-sm text-ink/70 num">{preview}</p>
      <button className="btn-ink" disabled={!n}>Start a board</button>
    </form>
  );
}

function BoardCard({ c, base }: { c: Board; base: Currency }) {
  const toggleEnvelope = useApp((s) => s.toggleEnvelope);
  const deleteChallenge = useApp((s) => s.deleteChallenge);
  const pct = Math.round((c.saved / c.target) * 100);
  return (
    <div className="card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold">{c.title}</h3>
          <p className="text-sm text-ink/60 num">
            {c.filledCount}/100 envelopes, {money(c.saved, base)} of {money(c.target, base)} ({pct}%). Money goes to {c.milestoneTitle ?? 'general savings'}.
          </p>
        </div>
        <button className="btn-danger" onClick={() => window.confirm('Delete this board? Money already saved stays where it is.') && deleteChallenge(c.id)}><Trash2 size={16} /> Delete</button>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-peach-200/60"><div className="h-full rounded-full bg-saved" style={{ width: `${pct}%` }} /></div>
      <div className="mt-4 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
        {c.envelopes.map((e) => (
          <button key={e.number} aria-pressed={e.filled} title={money(e.amount, base)}
            onClick={() => toggleEnvelope(c.id, e.number)}
            className={`flex aspect-square items-center justify-center rounded-lg border text-sm font-bold num transition-colors ${
              e.filled ? 'border-saved bg-saved text-white' : 'border-line bg-surface hover:border-brand hover:text-brand'}`}>
            {e.filled ? <Check size={16} /> : e.number}
          </button>
        ))}
      </div>
    </div>
  );
}
