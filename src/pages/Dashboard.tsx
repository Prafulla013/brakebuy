import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useData } from '../store/app';
import { buildSummary } from '../lib/summary';
import { savingsOverview } from '../lib/savings';
import { buildInsights } from '../lib/analysis';
import { compactNumber, currentMonth, money } from '../lib/format';
import ConverterWidget from '../components/ConverterWidget';
import CountdownBar from '../components/CountdownBar';

export default function Dashboard() {
  const d = useData();
  const cur = d.baseCurrency;
  const summary = useMemo(() => buildSummary(d, currentMonth()), [d]);
  const savings = useMemo(() => savingsOverview(d), [d]);
  const insights = useMemo(() => buildInsights(d, currentMonth()).slice(0, 3), [d]);
  const waiting = d.vault.filter((i) => i.status === 'WAITING');

  return (
    <div className="space-y-6">
      <section className="pt-2">
        <h1 className="text-3xl font-extrabold md:text-4xl">Hi {d.name}.</h1>
        {!d.income.monthly ? (
          <p className="mt-2 text-lg text-ink/70">
            Add your income in <Link to="/budget" className="font-semibold text-brand underline">Budget</Link> so we can show prices in work hours.
          </p>
        ) : summary.dailyAllowance != null ? (
          <p className="mt-2 text-lg text-ink/70">
            You can spend about <span className="font-display text-2xl font-bold text-ink num">{money(summary.dailyAllowance, cur)}</span> a day for the rest of the month.
          </p>
        ) : null}
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Total saved" value={money(savings.total, cur)} tone="text-saved" />
        <Stat label="No-buy streak" value={String(d.streak.current)} sub={`best ${d.streak.longest}`} />
        <Stat label="Left this month" value={money(summary.available, cur)} tone={summary.available < 0 ? 'text-alarm' : ''} />
        <Stat label="Waiting in vault" value={String(waiting.length)} sub={waiting.length ? money(waiting.reduce((s, i) => s + i.amountBase, 0), cur) : undefined} />
      </section>

      {insights.length > 0 && (
        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">What stands out</h2>
            <Link to="/insights" className="text-sm font-semibold text-brand">See all insights</Link>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-ink/80">
            {insights.map((i) => <li key={i.text}>{i.text}</li>)}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="card" aria-labelledby="burn">
          <h2 id="burn" className="text-lg font-bold">Burn rate this month</h2>
          <p className="text-sm text-ink/60">
            Your spending against an even pace of {money(summary.totalBudget, cur)}.
            {summary.projectedSpend != null && <> At this rate you finish at {money(summary.projectedSpend, cur)}.</>}
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={summary.burn} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid stroke="#EBCFB9" vertical={false} />
                <XAxis dataKey="day" tickLine={false} fontSize={12} />
                <YAxis width={56} tickLine={false} axisLine={false} fontSize={12} tickFormatter={compactNumber} />
                <Tooltip formatter={(v: number) => money(v, cur)} labelFormatter={(day) => `Day ${day}`} />
                <Line isAnimationActive={false} type="monotone" dataKey="pace" name="Even pace" stroke="#2B344099" strokeDasharray="5 5" dot={false} />
                <Line isAnimationActive={false} type="monotone" dataKey="spent" name="Spent" stroke="#C8581F" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
        <ConverterWidget />
      </div>

      <section className="card">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Cooling off</h2>
          <Link to="/vault" className="text-sm font-semibold text-brand">Open vault</Link>
        </div>
        {waiting.length === 0 ? (
          <p className="mt-3 text-sm text-ink/60">Nothing waiting. Next time you want something, park it in the vault first.</p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {waiting.slice(0, 3).map((i) => (
              <li key={i.id} className="rounded-xl border border-line p-3">
                <div className="flex justify-between text-sm font-semibold"><span className="truncate">{i.name}</span><span className="num">{money(i.amountBase, cur)}</span></div>
                <div className="mt-2"><CountdownBar item={i} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, sub, tone = '' }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="card !p-4">
      <div className="text-xs font-semibold text-ink/60">{label}</div>
      <div className={`mt-1 font-display text-2xl font-extrabold num ${tone}`}>{value}</div>
      {sub && <div className="text-xs text-ink/50 num">{sub}</div>}
    </div>
  );
}
