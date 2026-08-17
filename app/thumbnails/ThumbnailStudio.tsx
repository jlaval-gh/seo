'use client';

import { useMemo, useState } from 'react';
import type { ThumbnailPrompt, ThumbnailsFile, ThumbnailTemplate } from '@/lib/types';
import { CopyButton } from '@/components/CopyButton';
import { buildGeminiPrompt } from '@/lib/gemini-prompt';

interface GenState {
  status: 'idle' | 'running' | 'done' | 'error';
  imagePath?: string;
  mode?: 'live' | 'mock';
  note?: string;
  error?: string;
  durationMs?: number;
  seed?: number;
}

export function ThumbnailStudio({
  prompts,
  templates,
  titleBySlug,
  liveMode,
  designSystem,
}: {
  prompts: ThumbnailPrompt[];
  templates: ThumbnailTemplate[];
  titleBySlug: Record<string, string>;
  liveMode: boolean;
  designSystem: ThumbnailsFile['designSystem'];
}) {
  const [selectedSlug, setSelectedSlug] = useState(prompts[0]?.topicSlug ?? '');
  const [query, setQuery] = useState('');
  const [ratio, setRatio] = useState('all');

  // Edits are held in component state keyed by slug so switching between
  // prompts does not discard in-progress refinements.
  const [edits, setEdits] = useState<Record<string, Partial<ThumbnailPrompt>>>({});
  const [results, setResults] = useState<Record<string, GenState>>({});
  const [batchRunning, setBatchRunning] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return prompts.filter((p) => {
      if (ratio !== 'all' && p.aspectRatio !== ratio) return false;
      if (!q) return true;
      return (
        p.topicSlug.includes(q) ||
        p.concept.toLowerCase().includes(q) ||
        p.captionText.toLowerCase().includes(q)
      );
    });
  }, [prompts, query, ratio]);

  const base = prompts.find((p) => p.topicSlug === selectedSlug) ?? filtered[0] ?? null;
  const current: ThumbnailPrompt | null = base ? { ...base, ...(edits[base.topicSlug] ?? {}) } : null;
  const result = current ? results[current.topicSlug] : undefined;
  const dirty = current ? Boolean(edits[current.topicSlug]) : false;

  function update(field: keyof ThumbnailPrompt, value: string | number) {
    if (!current) return;
    setEdits((prev) => ({
      ...prev,
      [current.topicSlug]: { ...(prev[current.topicSlug] ?? {}), [field]: value },
    }));
  }

  function resetEdits() {
    if (!current) return;
    setEdits((prev) => {
      const next = { ...prev };
      delete next[current.topicSlug];
      return next;
    });
  }

  async function generate(p: ThumbnailPrompt) {
    setResults((prev) => ({ ...prev, [p.topicSlug]: { status: 'running' } }));
    try {
      const res = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicSlug: p.topicSlug,
          prompt: p.prompt,
          negativePrompt: p.negativePrompt,
          captionText: p.captionText,
          badgeText: p.badgeText,
          secondaryText: p.secondaryText,
          palette: p.palette,
          aspectRatio: p.aspectRatio,
          seed: p.seed,
        }),
      });
      const json = await res.json();
      setResults((prev) => ({
        ...prev,
        [p.topicSlug]: {
          status: json.ok ? 'done' : 'error',
          // Cache-bust so a re-generate with the same seed still repaints.
          imagePath: json.imagePath ? `${json.imagePath}?t=${Date.now()}` : undefined,
          mode: json.mode,
          note: json.note,
          error: json.error,
          durationMs: json.durationMs,
          seed: json.seed,
        },
      }));
    } catch (err) {
      setResults((prev) => ({
        ...prev,
        [p.topicSlug]: { status: 'error', error: (err as Error).message },
      }));
    }
  }

  async function generateAll() {
    setBatchRunning(true);
    try {
      for (const p of filtered) {
        const merged = { ...p, ...(edits[p.topicSlug] ?? {}) };
        // Sequential so the UI fills in progressively and rate limits are respected.
        await generate(merged);
      }
    } finally {
      setBatchRunning(false);
    }
  }

  const template = templates.find((t) => t.id === current?.templateId);

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      <div className="space-y-3">
        <div className="card space-y-3">
          <input
            className="input"
            placeholder="Search prompts…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className="input" value={ratio} onChange={(e) => setRatio(e.target.value)}>
            <option value="all">All ratios</option>
            <option value="16:9">16:9 — long-form</option>
            <option value="9:16">9:16 — shorts</option>
          </select>
          <button
            type="button"
            className="btn btn-primary w-full text-xs"
            onClick={generateAll}
            disabled={batchRunning}
          >
            {batchRunning ? 'Generating…' : `Generate all ${filtered.length}`}
          </button>
          <p className="text-[11px] leading-4 text-slate-500">
            {liveMode ? 'Live calls — may incur API cost.' : 'Mock renders — no API calls, no cost.'}
          </p>
        </div>

        <div className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
          {filtered.map((p) => {
            const r = results[p.topicSlug];
            return (
              <button
                key={p.topicSlug}
                type="button"
                onClick={() => setSelectedSlug(p.topicSlug)}
                className={`w-full rounded-lg border p-3 text-left transition ${
                  current?.topicSlug === p.topicSlug
                    ? 'border-warm-500/60 bg-ink-800'
                    : 'border-ink-700 bg-ink-900 hover:border-ink-600 hover:bg-ink-800/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="line-clamp-2 text-sm font-medium text-slate-200">{p.captionText}</span>
                  {r?.status === 'running' ? (
                    <span className="shrink-0 text-xs text-warm-300">●</span>
                  ) : r?.status === 'done' ? (
                    <span className="shrink-0 text-xs text-emerald-400">✓</span>
                  ) : r?.status === 'error' ? (
                    <span className="shrink-0 text-xs text-red-400">!</span>
                  ) : null}
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="chip chip-muted text-[10px]">{p.aspectRatio}</span>
                  {edits[p.topicSlug] ? <span className="chip chip-disruption text-[10px]">edited</span> : null}
                </div>
                <div className="mt-1 font-mono text-[10px] text-slate-500">{p.topicSlug}</div>
              </button>
            );
          })}
        </div>
      </div>

      {current ? (
        <div className="space-y-4">
          <div className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-100">
                  {titleBySlug[current.topicSlug] ?? current.topicSlug}
                </h2>
                <p className="mt-1 text-sm text-slate-400">{current.concept}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                {dirty ? (
                  <button type="button" className="btn text-xs" onClick={resetEdits}>
                    Reset
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-primary text-xs"
                  onClick={() => generate(current)}
                  disabled={result?.status === 'running'}
                >
                  {result?.status === 'running' ? 'Generating…' : 'Generate'}
                </button>
              </div>
            </div>
          </div>

          {/* ------------------------------------------------------ preview */}
          <div className="card">
            <div className="mb-3 flex items-center justify-between">
              <div className="label mb-0">Preview</div>
              {result?.mode ? (
                <span className={`chip ${result.mode === 'live' ? 'chip-utility' : 'chip-disruption'}`}>
                  {result.mode} · {result.durationMs}ms · seed {result.seed}
                </span>
              ) : null}
            </div>

            <div
              className="flex items-center justify-center overflow-hidden rounded-lg border border-ink-700 bg-ink-950"
              style={{ aspectRatio: current.aspectRatio === '9:16' ? '9 / 16' : '16 / 9', maxHeight: 520 }}
            >
              {result?.status === 'running' ? (
                <span className="animate-pulse text-sm text-slate-500">Rendering…</span>
              ) : result?.imagePath ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={result.imagePath}
                  alt={`Thumbnail for ${current.topicSlug}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="px-6 text-center text-sm text-slate-600">
                  Not generated yet — press Generate.
                </span>
              )}
            </div>

            {result?.note ? (
              <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-amber-200">
                {result.note}
              </p>
            ) : null}
            {result?.error ? (
              <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-xs leading-5 text-red-300">
                {result.error}
              </p>
            ) : null}
            {result?.imagePath ? (
              <div className="mt-3 flex gap-2">
                <a className="btn text-xs" href={result.imagePath.split('?')[0]} download>
                  Download asset
                </a>
                <a className="btn text-xs" href={result.imagePath.split('?')[0]} target="_blank" rel="noreferrer">
                  Open full size ↗
                </a>
              </div>
            ) : null}
          </div>

          {/* -------------------------------------------------------- editor */}
          <div className="card space-y-4">
            <div className="label mb-0">Prompt refinement</div>

            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="label" htmlFor="caption">
                  Caption ({current.captionText.length} chars)
                </label>
                <input
                  id="caption"
                  className="input"
                  value={current.captionText}
                  onChange={(e) => update('captionText', e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="badge">
                  Badge
                </label>
                <input
                  id="badge"
                  className="input"
                  value={current.badgeText}
                  onChange={(e) => update('badgeText', e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="seed">
                  Seed
                </label>
                <input
                  id="seed"
                  type="number"
                  className="input"
                  value={current.seed}
                  onChange={(e) => update('seed', Number(e.target.value))}
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="prompt">
                Prompt ({current.prompt.length} chars)
              </label>
              <textarea
                id="prompt"
                className="input min-h-[220px] font-mono text-xs leading-6"
                value={current.prompt}
                onChange={(e) => update('prompt', e.target.value)}
              />
            </div>

            <div>
              <label className="label" htmlFor="negative">
                Negative prompt
              </label>
              <textarea
                id="negative"
                className="input min-h-[80px] font-mono text-xs leading-6"
                value={current.negativePrompt}
                onChange={(e) => update('negativePrompt', e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <CopyButton text={current.prompt} label="Copy prompt" />
              <CopyButton text={current.negativePrompt} label="Copy negative" />
              <CopyButton text={JSON.stringify(current, null, 2)} label="Copy JSON" />
            </div>
          </div>

          {/* ---------------------------------------------- Gemini alternative */}
          <div className="card space-y-3 border-cold-500/30 bg-cold-600/10">
            <div>
              <div className="label mb-0">Generate with Gemini instead (no API cost)</div>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Copies one self-contained prompt — brand style guide, this scene, exact caption/badge text,
                palette and negative prompt all folded together — so you can paste it straight into the Gemini
                web app or mobile app under your own subscription instead of spending Nano Banana API credits.
              </p>
            </div>
            <CopyButton
              text={buildGeminiPrompt(current, designSystem)}
              label="Copy self-contained Gemini prompt"
              className="btn-primary"
            />
          </div>

          {/* --------------------------------------------------------- meta */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card">
              <div className="label">Casting</div>
              <p className="text-xs leading-6 text-slate-400">{current.casting}</p>
              <div className="label mt-3">Palette</div>
              <div className="flex gap-1">
                {current.palette.map((c) => (
                  <span
                    key={c}
                    title={c}
                    className="h-6 w-6 rounded border border-ink-600"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div className="card">
              <div className="label">Why it earns the click</div>
              <p className="text-xs leading-6 text-slate-400">{current.ctrRationale}</p>
              {template ? (
                <>
                  <div className="label mt-3">Template</div>
                  <p className="text-xs text-slate-400">
                    <span className="font-semibold text-warm-300">{template.name}</span> — {template.whenToUse}
                  </p>
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : (
        <div className="card text-sm text-slate-500">No prompt matches these filters.</div>
      )}
    </div>
  );
}
