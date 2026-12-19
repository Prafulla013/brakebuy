import { BRAND_NAME } from '../lib/brand';

export default function Logo({ size = 40, stacked = false }: { size?: number; stacked?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-3 ${stacked ? 'flex-col' : ''}`}>
      <img src="/logo.png" alt="" width={size} height={size} style={{ width: size, height: size }} />
      <span className="font-display font-extrabold text-ink" style={{ fontSize: Math.round(size * 0.55) }}>
        {BRAND_NAME}
      </span>
    </span>
  );
}
