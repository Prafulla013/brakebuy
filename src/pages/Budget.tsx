import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Trash2 } from 'lucide-react';
import { useApp, useData } from '../store/app';
import { buildSummary } from '../lib/summary';
import { transactionsCsv } from '../lib/csv';
import { saveFile } from '../lib/download';
import { compactNumber, currentMonth, money, shortDate, todayLocal } from '../lib/format';
import { CURRENCIES, type Bill, type Currency, type Tx } from '../lib/types';
import IncomeForm from '../components/IncomeForm';

export default function Budget() {
  const d = useData();
  const base = d.baseCurrency;
  const [month, setMonth] = useState(currentMonth());
  const s = useMemo(() => buildSummary(d, month), [d, month]);
  const txs = useMemo(
    () => d.transactions.filter((t) => t.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date)),
    [d.transactions, month],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
        <div>
          <h1 className="text-3xl font-extrabold">Budget</h1>
          <p className="mt-1 text-ink/70">Income, bills and spending limits. Everything is free.</p>
        </div>
        <div>
          <label className="label" htmlFor="b-month">Month</label>
          <input id="b-month" type="month" className="input" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </div>
      </div>

      <IncomeForm />

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Income" value={money(s.receivedIncome || s.plannedIncome, base)} sub={s.receivedIncome ? 'logged' : 'planned'} />
        <Tile label="Fixed bills" value={money(s.fixedBills, base)} />
        <Tile label="Spent" value={money(s.spent, base)} />
        <Tile label="Available" value={money(s.available, base)} tone={s.available < 0 ? 'text-alarm' : 'text-saved'} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="text-lg font-bold">Burn rate</h2>
          <div className="mt-3 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={s.burn} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid stroke="#EBCFB9" vertical={false} />
                <XAxis dataKey="day" tickLine={false} fontSize={12} />
                <YAxis width={56} tickLine={false} axisLine={false} fontSize={12} tickFormatter={compactNumber} />
                <Tooltip formatter={(v: number) => money(v, base)} labelFormatter={(day) => `Day ${day}`} />
                <Line isAnimationActive={false} type="monotone" dataKey="pace" name="Even pace" stroke="#2B344099" strokeDasharray="5 5" dot={false} />
                <Line isAnimationActive={false} type="monotone" dataKey="spent" name="Spent" stroke="#C8581F" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <h2 className="text-lg font-bold">Spent vs limit by category</h2>
          <div className="mt-3 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.byCategory.map((c) => ({ name: c.name, Spent: c.spent, Limit: c.limit ?? 0 }))} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid stroke="#EBCFB9" vertical={false} />
                <XAxis dataKey="name" tickLine={false} fontSize={11} />
                <YAxis width={56} tickLine={false} axisLine={false} fontSize={12} tickFormatter={compactNumber} />
                <Tooltip formatter={(v: number) => money(v, base)} />
                <Legend />
                <Bar isAnimationActive={false} dataKey="Spent" fill="#C8581F" radius={[4, 4, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="Limit" fill="#F7A072" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="card">
        <h2 className="text-lg font-bold">Monthly limits</h2>
        <p className="text-sm text-ink/60">Set a limit per category in {base}. Leave empty for no limit.</p>
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {s.byCategory.filter((c) => c.id !== 'none').map((c) => <LimitRow key={c.id} row={c} base={base} />)}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <TxForm />
        <BillsCard />
      </div>

      <section className="card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Ledger</h2>
          <button className="btn-ghost" onClick={() => saveFile(`brakebuy-${month}.csv`, transactionsCsv(d, month), 'text/csv;charset=utf-8')}>
            <Download size={16} /> Export CSV
          </button>
        </div>
        <TxList txs={txs} />
      </section>
    </div>
  );
}

function Tile({ label, value, sub, tone = '' }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="card !p-4">
      <div className="text-xs font-semibold text-ink/60">{label}{sub && ` (${sub})`}</div>
      <div className={`mt-1 font-display text-xl font-extrabold num ${tone}`}>{value}</div>
    </div>
  );
}

function LimitRow({ row, base }: { row: { id: string; name: string; color: string; limit: number | null; spent: number; pct: number | null }; base: Currency }) {
  const setLimit = useApp((s) => s.setLimit);
  const [val, setVal] = useState(row.limit?.toString() ?? '');
  const over = row.pct != null && row.pct > 100;
  return (
    <li>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: row.color }} />{row.name}</span>
        <label className="flex items-center gap-1 text-xs text-ink/50">
          <span className="sr-only">Limit for {row.name}</span>
          <input className="input num !w-28 !py-1.5 text-right" inputMode="decimal" placeholder="No limit" value={val}
            onChange={(e) => setVal(e.target.value.replace(/[^\d.]/g, ''))}
            onBlur={() => setLimit(row.id, val === '' ? null : Number(val))} />
        </label>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-peach-200/60">
        <div className={`h-full rounded-full ${over ? 'bg-alarm' : 'bg-brand'}`} style={{ width: `${Math.min(row.pct ?? 0, 100)}%` }} />
      </div>
      <div className={`mt-1 text-xs num ${over ? 'text-alarm' : 'text-ink/50'}`}>
        {money(row.spent, base)}{row.limit ? ` of ${money(row.limit, base)}` : ' spent'}
      </div>
    </li>
  );
}

function TxForm() {
  const base = useApp((s) => s.baseCurrency);
  const categories = useApp((s) => s.categories);
  const addTx = useApp((s) => s.addTx);
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(base);
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayLocal());

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    addTx({ type, amount: Number(amount), currency, categoryId: categoryId || null, note: note.trim(), date });
    setAmount('');
    setNote('');
  };

  return (
    <form onSubmit={submit} className="card space-y-3">
      <h2 className="text-lg font-bold">Log a transaction</h2>
      <div className="inline-flex rounded-xl border border-line p-1" role="group" aria-label="Type">
        {(['EXPENSE', 'INCOME'] as const).map((t) => (
          <button type="button" key={t} aria-pressed={type === t} onClick={() => { setType(t); setCategoryId(''); }}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${type === t ? 'bg-ink text-white' : 'text-ink/60'}`}>
            {t === 'EXPENSE' ? 'Expense' : 'Income'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div><label className="label" htmlFor="t-amt">Amount</label><input id="t-amt" className="input num" required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} /></div>
        <div><label className="label" htmlFor="t-cur">Currency</label>
          <select id="t-cur" className="input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>{CURRENCIES.map((c) => <option key={c.code}>{c.code}</option>)}</select></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label" htmlFor="t-cat">Category</label>
          <select id="t-cat" className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">None</option>
            {categories.filter((c) => c.kind === type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div><label className="label" htmlFor="t-date">Date</label><input id="t-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      </div>
      <div><label className="label" htmlFor="t-note">Note</label><input id="t-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
      <button className="btn-primary" disabled={!Number(amount) || !date}>Add</button>
    </form>
  );
}

function BillsCard() {
  const base = useApp((s) => s.baseCurrency);
  const bills = useApp((s) => s.bills);
  const addBill = useApp((s) => s.addBill);
  const toggleBill = useApp((s) => s.toggleBill);
  const deleteBill = useApp((s) => s.deleteBill);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(base);
  const [dueDay, setDueDay] = useState('1');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    addBill({ name: name.trim(), amount: Number(amount), currency, dueDay: Math.min(31, Math.max(1, Number(dueDay) || 1)) });
    setName('');
    setAmount('');
  };

  return (
    <section className="card">
      <h2 className="text-lg font-bold">Fixed bills</h2>
      <ul className="mt-3 divide-y divide-line">
        {bills.length === 0 && <li className="py-2 text-sm text-ink/60">No bills yet. Rent, internet and subscriptions go here.</li>}
        {bills.map((b: Bill) => (
          <li key={b.id} className="flex items-center gap-3 py-2 text-sm">
            <input type="checkbox" checked={b.active} onChange={() => toggleBill(b.id)} aria-label={`${b.name} is active`} />
            <span className={`flex-1 truncate font-semibold ${b.active ? '' : 'text-ink/40 line-through'}`}>{b.name}</span>
            <span className="text-xs text-ink/50">day {b.dueDay}</span>
            <span className="num">{money(b.amount, b.currency)}</span>
            <button className="btn-danger !p-1.5" aria-label={`Delete ${b.name}`} onClick={() => deleteBill(b.id)}><Trash2 size={14} /></button>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="mt-4 grid grid-cols-[1.4fr_1fr_auto_4rem_auto] items-end gap-2">
        <div><label className="label" htmlFor="bl-name">Bill</label><input id="bl-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label className="label" htmlFor="bl-amt">Amount</label><input id="bl-amt" className="input num" required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} /></div>
        <div><label className="label" htmlFor="bl-cur">Cur.</label>
          <select id="bl-cur" className="input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>{CURRENCIES.map((c) => <option key={c.code}>{c.code}</option>)}</select></div>
        <div><label className="label" htmlFor="bl-day">Day</label><input id="bl-day" className="input num" inputMode="numeric" value={dueDay} onChange={(e) => setDueDay(e.target.value.replace(/\D/g, ''))} /></div>
        <button className="btn-ink" disabled={!Number(amount)}>Add</button>
      </form>
    </section>
  );
}

function TxList({ txs }: { txs: Tx[] }) {
  const base = useApp((s) => s.baseCurrency);
  const categories = useApp((s) => s.categories);
  const deleteTx = useApp((s) => s.deleteTx);
  if (txs.length === 0) return <p className="mt-2 text-sm text-ink/60">Nothing logged this month.</p>;
  return (
    <ul className="mt-3 divide-y divide-line">
      {txs.map((t) => {
        const cat = categories.find((c) => c.id === t.categoryId);
        return (
          <li key={t.id} className="flex items-center gap-3 py-2 text-sm">
            <span className="w-14 shrink-0 text-xs text-ink/50">{shortDate(t.date)}</span>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: cat?.color ?? '#94A3B8' }} />
            <span className="flex-1 truncate">{t.note || cat?.name || 'Uncategorised'}</span>
            {t.currency !== base && <span className="hidden text-xs text-ink/50 num sm:inline">{money(t.amount, t.currency)}</span>}
            <span className={`font-semibold num ${t.type === 'INCOME' ? 'text-saved' : ''}`}>{t.type === 'INCOME' ? '+' : '-'}{money(t.amountBase, base)}</span>
            <button className="btn-danger !p-1.5" aria-label="Delete transaction" onClick={() => deleteTx(t.id)}><Trash2 size={14} /></button>
          </li>
        );
      })}
    </ul>
  );
}
