import type { Intent } from '@/lib/types';
import { INTENT_LABELS } from '@/lib/types';

export function IntentChip({ intent }: { intent: Intent }) {
  return <span className={`chip chip-${intent}`}>{INTENT_LABELS[intent] ?? intent}</span>;
}

export function Stat({
  label,
  value,
  sub,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  sub?: string;
  tone?: 'default' | 'warn' | 'good';
}) {
  const toneClass =
    tone === 'warn' ? 'text-amber-300' : tone === 'good' ? 'text-emerald-300' : 'text-slate-100';
  return (
    <div className="card">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-2 text-3xl font-bold tabular-nums ${toneClass}`}>{value}</div>
      {sub ? <div className="mt-1 text-xs text-slate-500">{sub}</div> : null}
    </div>
  );
}

export function SectionTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-bold text-slate-100">{children}</h2>
      {sub ? <p className="mt-1 text-sm text-slate-500">{sub}</p> : null}
    </div>
  );
}

export function EmptyState({ what, hint }: { what: string; hint?: string }) {
  return (
    <div className="card border-dashed text-center">
      <p className="text-sm text-slate-400">
        No <span className="font-semibold text-slate-300">{what}</span> generated yet.
      </p>
      {hint ? <p className="mt-2 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

/** Small horizontal bar used for difficulty / opportunity columns. */
export function Meter({ value, max = 100, tone = 'warm' }: { value: number; max?: number; tone?: 'warm' | 'cold' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-700">
        <div
          className={`h-full rounded-full ${tone === 'warm' ? 'bg-warm-500' : 'bg-cold-400'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-7 text-right text-xs tabular-nums text-slate-400">{value}</span>
    </div>
  );
}

export function CoverageDots({
  coverage,
}: {
  coverage: { video: boolean; social: boolean; thumbnail: boolean; post: boolean };
}) {
  const items: [string, boolean][] = [
    ['V', coverage.video],
    ['S', coverage.social],
    ['T', coverage.thumbnail],
    ['B', coverage.post],
  ];
  return (
    <div className="flex gap-1">
      {items.map(([letter, has]) => (
        <span
          key={letter}
          title={`${letter}: ${has ? 'generated' : 'missing'}`}
          className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
            has ? 'bg-emerald-500/20 text-emerald-300' : 'bg-ink-700 text-slate-600'
          }`}
        >
          {letter}
        </span>
      ))}
    </div>
  );
}
