import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useData } from '../store/app';
import {
  buildInsights, categoryBreakdown, currencyMix, lastMonths, monthlyTotals, monthName, savingsTimeline, shiftMonth,
  spendingStats, topItems, vaultStats, weekdaySpend, workCost,
} from '../lib/analysis';
import { compactNumber, currentMonth, money, shortDate, workLabel } from '../lib/format';

const TONE = {
  good: { icon: CheckCircle2, color: 'text-saved' },
  warn: { icon: AlertTriangle, color: 'text-alarm' },
  info: { icon: Info, color: 'text-brand' },
} as const;

export default function Insights() {
  const d = useData();
  const cur = d.baseCurrency;
  const [month, setMonth] = useState(currentMonth());

  const trend = useMemo(() => monthlyTotals(d, lastMonths(6, month)), [d, month]);
  const cats = useMemo(() => categoryBreakdown(d, month), [d, month]);
  const days = useMemo(() => weekdaySpend(d, month), [d, month]);
  const stats = useMemo(() => spendingStats(d, month), [d, month]);
  const items = useMemo(() => topItems(d, month), [d, month]);
  const work = useMemo(() => workCost(d, month), [d, month]);
  const vault = useMemo(() => vaultStats(d), [d]);
  const growth = useMemo(() => savingsTimeline(d), [d]);
  const mix = useMemo(() => currencyMix(d, month), [d, month]);
  const insights = useMemo(() => buildInsights(d, month), [d, month]);
  const now = trend[trend.length - 1];
  const empty = stats.count === 0 && d.savings.length === 0 && d.vault.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
        <div>
          <h1 className="text-3xl font-extrabold">Insights</h1>
          <p className="mt-1 text-ink/70">Where your money goes, how it changes and what you have kept.</p>
        </div>
        <div>
          <label className="label" htmlFor="i-month">Month</label>
          <input id="i-month" type="month" className="input" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </div>
      </div>

      {empty && (
        <p className="card text-ink/70">
          Nothing to analyse yet. Log expenses in <Link to="/budget" className="font-semibold text-brand underline">Budget</Link> and the charts fill in.
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Spent this month" value={money(stats.total, cur)} sub={`${stats.count} ${stats.count === 1 ? 'purchase' : 'purchases'}`} />
        <Tile label="Kept of income" value={now.rate === null ? 'No income' : `${now.rate}%`} sub={money(now.saved, cur)} tone={now.rate !== null && now.rate < 0 ? 'text-alarm' : 'text-saved'} />
        <Tile label="Average per day" value={money(stats.perDay, cur)} sub={stats.count ? `average purchase ${money(stats.average, cur)}` : undefined} />
        <Tile label="No-spend days" value={String(stats.noSpendDays)} sub={stats.elapsed ? `of ${stats.elapsed} days` : undefined} />
      </section>

      {insights.length > 0 && (
        <section className="card">
          <h2 className="text-lg font-bold">What stands out</h2>
          <ul className="mt-3 space-y-2">
            {insights.map((i) => {
              const Icon = TONE[i.tone].icon;
              return (
                <li key={i.text} className="flex items-start gap-2 text-sm">
                  <Icon size={18} className={`mt-0.5 shrink-0 ${TONE[i.tone].color}`} />
                  <span>{i.text}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="text-lg font-bold">Income and outgoings, 6 months</h2>
          <p className="text-sm text-ink/60">Outgoings are spending plus your active fixed bills.</p>
          <div className="mt-3 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid stroke="#EBCFB9" vertical={false} />
                <XAxis dataKey="label" tickLine={false} fontSize={12} />
                <YAxis width={56} tickLine={false} axisLine={false} fontSize={12} tickFormatter={compactNumber} />
                <Tooltip formatter={(v: number) => money(v, cur)} />
                <Legend />
                <Bar isAnimationActive={false} dataKey="income" name="Income" fill="#2E9E6B" radius={[4, 4, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="out" name="Outgoings" fill="#F7A072" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <h2 className="text-lg font-bold">Share of income kept</h2>
          <p className="text-sm text-ink/60">Income minus spending and bills, as a percentage of income.</p>
          <div className="mt-3 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend.map((t) => ({ label: t.label, rate: t.rate }))} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid stroke="#EBCFB9" vertical={false} />
                <XAxis dataKey="label" tickLine={false} fontSize={12} />
                <YAxis width={44} tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v: number) => `${v}%`} />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Line isAnimationActive={false} type="monotone" dataKey="rate" name="Kept" stroke="#B9501F" strokeWidth={3} dot={{ r: 4 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="card">
        <h2 className="text-lg font-bold">Where it went in {monthName(month)}</h2>
        {cats.length === 0 ? (
          <p className="mt-3 text-sm text-ink/60">No spending logged for this month.</p>
        ) : (
          <div className="mt-4 grid items-center gap-6 md:grid-cols-[260px_1fr]">
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie isAnimationActive={false} data={cats} dataKey="spent" nameKey="name" innerRadius={62} outerRadius={100} paddingAngle={2} stroke="none">
                    {cats.map((c) => <Cell key={c.id} fill={c.color} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => money(v, cur)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-3">
              {cats.map((c) => (
                <li key={c.id}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />{c.name}</span>
                    <span className="num">
                      {money(c.spent, cur)} <span className="text-ink/50">({c.sharePct}%)</span>
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-peach-200/60"><div className="h-full rounded-full" style={{ width: `${c.sharePct}%`, background: c.color }} /></div>
                    <span className={`w-28 text-right text-xs num ${c.changePct === null ? 'text-ink/40' : c.changePct > 0 ? 'text-alarm' : 'text-saved'}`}>
                      {c.changePct === null ? 'new this month' : `${c.changePct > 0 ? '+' : ''}${c.changePct}% vs last`}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="text-lg font-bold">Spending by weekday</h2>
          <div className="mt-3 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={days} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid stroke="#EBCFB9" vertical={false} />
                <XAxis dataKey="name" tickLine={false} fontSize={12} />
                <YAxis width={56} tickLine={false} axisLine={false} fontSize={12} tickFormatter={compactNumber} />
                <Tooltip formatter={(v: number) => money(v, cur)} />
                <Bar isAnimationActive={false} dataKey="total" name="Spent" fill="#B9501F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <h2 className="text-lg font-bold">What you buy most</h2>
          {items.length === 0 ? (
            <p className="mt-3 text-sm text-ink/60">Add notes to your expenses to see repeat purchases here.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line text-sm">
              {items.map((i) => (
                <li key={i.name} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 flex-1 truncate font-semibold">{i.name}</span>
                  <span className="text-xs text-ink/50">{i.count}x</span>
                  <span className="w-24 text-right num">{money(i.total, cur)}</span>
                </li>
              ))}
            </ul>
          )}
          {stats.biggest && (
            <p className="mt-3 text-sm text-ink/70">
              Biggest purchase: <span className="font-semibold">{stats.biggest.note || 'No note'}</span>, {money(stats.biggest.amountBase, cur)} on {shortDate(stats.biggest.date)}.
            </p>
          )}
        </section>
      </div>

      {work && work.rows.length > 0 && (
        <section className="card">
          <h2 className="text-lg font-bold">What it cost in work time</h2>
          <p className="text-sm text-ink/60">
            At {money(work.hourly, cur)} an hour you worked about <span className="font-semibold text-ink">{workLabel(Math.round(work.totalHours * 60))}</span> to pay for this month's spending.
          </p>
          <ul className="mt-4 space-y-2">
            {work.rows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0 truncate font-semibold">{r.name}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-peach-200/60">
                  <div className="h-full rounded-full" style={{ width: `${Math.max((r.hours / work.rows[0].hours) * 100, 3)}%`, background: r.color }} />
                </div>
                <span className="w-20 shrink-0 text-right num">{workLabel(Math.round(r.hours * 60))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h2 className="text-lg font-bold">Vault results</h2>
        {vault.byeCount + vault.boughtCount + vault.waitingCount === 0 ? (
          <p className="mt-3 text-sm text-ink/60">Nothing in the vault yet.</p>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              <Mini label="Kept by saying bye" value={money(vault.avoided, cur)} tone="text-saved" />
              <Mini label="Bye rate" value={vault.successRate === null ? 'None decided' : `${vault.successRate}%`} sub={`${vault.byeCount} bye, ${vault.boughtCount} bought`} />
              <Mini label="Work time saved" value={workLabel(Math.round(vault.hoursAvoided * 60))} />
              <Mini label="If invested 5 years" value={money(vault.investedValue, cur)} sub="at 8% a year" />
            </div>
            {vault.boughtCount > 0 && <p className="mt-3 text-sm text-ink/60">You bought {money(vault.boughtTotal, cur)} worth after waiting.</p>}
          </>
        )}
      </section>

      {growth.length > 1 && (
        <section className="card">
          <h2 className="text-lg font-bold">Savings over time</h2>
          <div className="mt-3 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growth} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid stroke="#EBCFB9" vertical={false} />
                <XAxis dataKey="label" tickLine={false} fontSize={12} minTickGap={32} />
                <YAxis width={56} tickLine={false} axisLine={false} fontSize={12} tickFormatter={compactNumber} />
                <Tooltip formatter={(v: number) => money(v, cur)} />
                <Area isAnimationActive={false} type="monotone" dataKey="total" name="Total saved" stroke="#2E9E6B" strokeWidth={2.5} fill="#2E9E6B22" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {mix.length > 1 && (
        <section className="card">
          <h2 className="text-lg font-bold">Spending by currency</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {mix.map((m) => (
              <li key={m.currency} className="flex justify-between rounded-xl border border-line px-3 py-2 text-sm">
                <span className="font-semibold">{m.currency}</span>
                <span className="num">{money(m.total, cur)} ({m.sharePct}%)</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-ink/50">Compared with {monthName(shiftMonth(month, -1))} where a change is shown.</p>
    </div>
  );
}

function Tile({ label, value, sub, tone = '' }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="card !p-4">
      <div className="text-xs font-semibold text-ink/60">{label}</div>
      <div className={`mt-1 font-display text-2xl font-extrabold num ${tone}`}>{value}</div>
      {sub && <div className="text-xs text-ink/50 num">{sub}</div>}
    </div>
  );
}

function Mini({ label, value, sub, tone = '' }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-peach-100 p-3">
      <div className="text-xs font-semibold text-ink/60">{label}</div>
      <div className={`mt-0.5 font-display text-xl font-extrabold num ${tone}`}>{value}</div>
      {sub && <div className="text-xs text-ink/50">{sub}</div>}
    </div>
  );
}
