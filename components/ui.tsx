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
  blogPlanned = true,
}: {
  coverage: { video: boolean; social: boolean; thumbnail: boolean; post: boolean };
  /** When false, a missing blog post is a scoping decision rather than a gap. */
  blogPlanned?: boolean;
}) {
  const items: { letter: string; has: boolean; label: string; inScope: boolean }[] = [
    { letter: 'V', has: coverage.video, label: 'Video package', inScope: true },
    { letter: 'S', has: coverage.social, label: 'Social pack', inScope: true },
    { letter: 'T', has: coverage.thumbnail, label: 'Thumbnail prompt', inScope: true },
    { letter: 'B', has: coverage.post, label: 'Blog post', inScope: blogPlanned },
  ];

  return (
    <div className="flex gap-1">
      {items.map(({ letter, has, label, inScope }) => {
        const state = has ? 'generated' : inScope ? 'missing' : 'not scoped — short-form topic';
        const className = has
          ? 'bg-emerald-500/20 text-emerald-300'
          : inScope
            ? 'bg-red-500/20 text-red-300'
            : 'bg-ink-800 text-slate-700';
        return (
          <span
            key={letter}
            title={`${label}: ${state}`}
            className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${className}`}
          >
            {has || inScope ? letter : '–'}
          </span>
        );
      })}
    </div>
  );
}
