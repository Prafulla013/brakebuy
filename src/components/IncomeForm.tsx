import { useState } from 'react';
import { useApp } from '../store/app';
import { hourlyRate } from '../lib/calc';
import { money } from '../lib/format';

export default function IncomeForm() {
  const income = useApp((s) => s.income);
  const base = useApp((s) => s.baseCurrency);
  const setIncome = useApp((s) => s.setIncome);
  const [monthly, setMonthly] = useState(income.monthly ? String(income.monthly) : '');
  const [hours, setHours] = useState(String(income.hoursPerWeek));
  const [saved, setSaved] = useState(false);

  const hourly = hourlyRate({ monthly: Number(monthly) || 0, hoursPerWeek: Number(hours) || 0 });

  const edit = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    set(e.target.value.replace(/[^\d.]/g, ''));
    setSaved(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setIncome(Number(monthly), Math.round(Number(hours)) || 48);
    setSaved(true);
  };

  return (
    <form onSubmit={submit} className="card space-y-4" id="income">
      <div>
        <h2 className="text-lg font-bold">Your income</h2>
        <p className="text-sm text-ink/60">Type what you earn in a month. Change it any time.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="inc-main">Monthly income ({base})</label>
          <input id="inc-main" className="input num" inputMode="decimal" required value={monthly} onChange={edit(setMonthly)} />
        </div>
        <div>
          <label className="label" htmlFor="inc-hours">Work hours per week</label>
          <input id="inc-hours" className="input num" inputMode="numeric" required value={hours} onChange={edit(setHours)} />
        </div>
      </div>
      {hourly && <p className="text-sm text-ink/70 num">That is about {money(hourly, base)} an hour.</p>}
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={!Number(monthly)}>Save income</button>
        {saved && <span className="text-sm font-semibold text-saved" role="status">Saved</span>}
      </div>
    </form>
  );
}
