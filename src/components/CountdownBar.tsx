import { useNow } from '../hooks';
import { countdown } from '../lib/format';
import type { VaultItem } from '../lib/types';

export default function CountdownBar({ item }: { item: VaultItem }) {
  const now = useNow();
  const remaining = Math.max(item.unlockAt - now, 0);
  const total = item.unlockAt - item.createdAt;
  const pct = Math.min(100, Math.max(0, ((total - remaining) / total) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className={`font-display text-lg font-bold num ${remaining === 0 ? 'text-saved' : ''}`}>
          {remaining === 0 ? 'Cooled down' : countdown(remaining)}
        </span>
        <span className="text-xs text-ink/50">{Math.round(pct)}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-peach-200/60" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${remaining === 0 ? 'bg-saved' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
