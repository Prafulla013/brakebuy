# BrakeBuy

Free budgeting and impulse-control web app that runs fully in the browser. Check what a purchase costs in work hours, put it in the vault, and move the money to savings when you decide not to buy.

There is no server, no database and no login. You type your name and start. Everything is saved in the browser's local storage on your own device, so every visitor of a deployed copy has their own private data.

Stack: React (Vite), Tailwind, Recharts, Zustand, React Router.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5173.

## Tests and build

```
npm test
npm run build
```

## Features

- Name and base currency on first start. NPR, USD, AUD, JPY and EUR.
- Live exchange rates from open.er-api.com, kept for six hours. Built-in rough rates are used until the first fetch works.
- Worth it: price in any currency, work time at your hourly rate, share of monthly income, and a compound interest projection.
- Cooldown vault: timers from 24 hours to 30 days. Bye moves the money to savings and adds to the streak. Bought it resets the streak.
- Budget: income, fixed bills, category limits, ledger, burn rate chart, CSV export.
- Insights: six-month income and outgoings, share of income kept, category split with change against last month, weekday spending, repeat purchases, spending in work hours, vault results, savings growth, currency split and short written findings.
- Savings: milestones, general savings, move money between them, and 100-envelope boards with same-amount or growing envelopes.

## How the numbers work

- Hourly rate is monthly income divided by `hours per week x 52 / 12`.
- Every logged item keeps its original amount, currency and the rate used, plus the value in your base currency.
- Money saved is either inside a milestone or in general savings. Deleting a milestone returns its money to general savings.
- Outgoings in Insights are logged spending plus your active fixed bills, for months that have any entries.
- The investment figure compounds monthly at the yearly return you type. It is an illustration, not a forecast.

