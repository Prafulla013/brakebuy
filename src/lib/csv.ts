import type { Data } from './types';

const cell = (value: string | number) => {
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function transactionsCsv(d: Data, month: string) {
  const rows = d.transactions
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date));
  const lines = rows.map((t) =>
    [
      t.date,
      t.type.toLowerCase(),
      d.categories.find((c) => c.id === t.categoryId)?.name ?? '',
      t.note,
      t.amount,
      t.currency,
      t.rate,
      t.amountBase,
    ]
      .map(cell)
      .join(','),
  );
  return '\uFEFF' + ['date,type,category,note,amount,currency,rate,amount_base', ...lines].join('\n');
}
