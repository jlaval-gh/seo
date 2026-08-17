'use client';

import { useMemo, useState } from 'react';
import type { VideoPackage } from '@/lib/types';
import { INTENTS, INTENT_LABELS } from '@/lib/types';
import { IntentChip } from '@/components/ui';
import { CopyButton, DownloadButton } from '@/components/CopyButton';

type Tab = 'description' | 'outline' | 'script' | 'meta';

export function VideoBrowser({ videos }: { videos: VideoPackage[] }) {
  const [query, setQuery] = useState('');
  const [intent, setIntent] = useState('all');
  const [format, setFormat] = useState('all');
  const [selectedSlug, setSelectedSlug] = useState(videos[0]?.slug ?? '');
  const [tab, setTab] = useState<Tab>('description');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return videos.filter((v) => {
      if (intent !== 'all' && v.intent !== intent) return false;
      if (format !== 'all' && v.format !== format) return false;
      if (!q) return true;
      return (
        v.titles.searchExact.toLowerCase().includes(q) ||
        v.titles.browseCtr.some((t) => t.toLowerCase().includes(q)) ||
        v.primaryKeyword.toLowerCase().includes(q) ||
        v.slug.includes(q)
      );
    });
  }, [videos, query, intent, format]);

  const selected = videos.find((v) => v.slug === selectedSlug) ?? filtered[0] ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      {/* ---------------------------------------------------------- list */}
      <div className="space-y-3">
        <div className="card space-y-3">
          <input
            className="input"
            placeholder="Search titles and keywords…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <select className="input" value={intent} onChange={(e) => setIntent(e.target.value)}>
              <option value="all">All intents</option>
              {INTENTS.map((i) => (
                <option key={i} value={i}>
                  {INTENT_LABELS[i]}
                </option>
              ))}
            </select>
            <select className="input" value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="all">All formats</option>
              <option value="long">Long-form</option>
              <option value="short">Shorts</option>
            </select>
          </div>
          <div className="text-xs tabular-nums text-slate-500">{filtered.length} of {videos.length}</div>
        </div>

        <div className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
          {filtered.map((v) => (
            <button
              key={v.slug}
              type="button"
              onClick={() => setSelectedSlug(v.slug)}
              className={`w-full rounded-lg border p-3 text-left transition ${
                selected?.slug === v.slug
                  ? 'border-warm-500/60 bg-ink-800'
                  : 'border-ink-700 bg-ink-900 hover:border-ink-600 hover:bg-ink-800/60'
              }`}
            >
              <div className="line-clamp-2 text-sm font-medium text-slate-200">{v.titles.searchExact}</div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <IntentChip intent={v.intent} />
                <span className="chip chip-muted">{v.format}</span>
                <span className="chip chip-muted">{v.outline.durationTarget}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* -------------------------------------------------------- detail */}
      {selected ? (
        <div className="space-y-4">
          <div className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold leading-tight text-slate-100">{selected.titles.searchExact}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <IntentChip intent={selected.intent} />
                  <span className="chip chip-muted">{selected.format}</span>
                  <span className="chip chip-muted">{selected.feature}</span>
                  <span className="chip chip-muted">P{selected.priority}</span>
                  <code className="font-mono text-xs text-slate-500">{selected.slug}</code>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <CopyButton text={selected.description.full} label="Copy description" />
                <DownloadButton
                  filename={`${selected.slug}.json`}
                  mime="application/json"
                  content={JSON.stringify(selected, null, 2)}
                  label="JSON"
                />
              </div>
            </div>

            <div className="mt-4">
              <div className="label">Browse-feed title variants</div>
              <ul className="space-y-2">
                {selected.titles.browseCtr.map((t, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="w-5 shrink-0 text-xs tabular-nums text-slate-600">{i + 1}</span>
                    <span className="flex-1 text-sm text-slate-300">{t}</span>
                    <span className="shrink-0 text-xs tabular-nums text-slate-600">{t.length}c</span>
                    <CopyButton text={t} label="Copy" />
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap gap-1 border-b border-ink-700">
            {(['description', 'outline', 'script', 'meta'] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-t-lg px-4 py-2 text-sm font-medium capitalize transition ${
                  tab === t ? 'bg-ink-800 text-warm-300' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === 'description' ? (
            <div className="space-y-4">
              <div className="card">
                <div className="label">Hook</div>
                <p className="text-sm leading-6 text-slate-300">{selected.description.hook}</p>
              </div>
              <div className="card">
                <div className="label">Body</div>
                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">{selected.description.body}</p>
              </div>
              <div className="card">
                <div className="label">Chapters</div>
                <ul className="space-y-1 font-mono text-sm">
                  {selected.description.timestamps.map((ts, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="w-14 shrink-0 text-warm-300">{ts.time}</span>
                      <span className="text-slate-300">{ts.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card">
                <div className="label">Hashtags</div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.description.hashtags.map((h) => (
                    <span key={h} className="chip chip-muted">
                      {h}
                    </span>
                  ))}
                </div>
              </div>
              <div className="card">
                <div className="mb-2 flex items-center justify-between">
                  <div className="label mb-0">Full description (paste-ready)</div>
                  <CopyButton text={selected.description.full} />
                </div>
                <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-ink-950 p-4 text-xs leading-6 text-slate-300">
                  {selected.description.full}
                </pre>
              </div>
            </div>
          ) : null}

          {tab === 'outline' ? (
            <div className="card">
              <div className="mb-3 flex items-center justify-between">
                <div className="label mb-0">Storyboard — target {selected.outline.durationTarget}</div>
                <span className="text-xs text-slate-500">{selected.outline.beats.length} beats</span>
              </div>
              <ol className="space-y-3">
                {selected.outline.beats.map((b, i) => (
                  <li key={i} className="rounded-lg border border-ink-700 bg-ink-950 p-3">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="font-mono text-xs text-warm-300">{b.t}</span>
                      <span className="font-semibold text-slate-200">{b.title}</span>
                    </div>
                    <dl className="mt-2 space-y-1.5 text-xs leading-5">
                      <div className="flex gap-2">
                        <dt className="w-20 shrink-0 font-semibold uppercase text-slate-500">Action</dt>
                        <dd className="text-slate-400">{b.action}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="w-20 shrink-0 font-semibold uppercase text-slate-500">On-screen</dt>
                        <dd className="text-slate-400">{b.onScreen}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="w-20 shrink-0 font-semibold uppercase text-slate-500">VO</dt>
                        <dd className="text-slate-300">{b.vo}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {tab === 'script' ? (
            <div className="card">
              <div className="mb-3 flex items-center justify-between">
                <div className="label mb-0">Script</div>
                <CopyButton text={selected.script} />
              </div>
              <pre className="whitespace-pre-wrap text-sm leading-7 text-slate-300">{selected.script}</pre>
            </div>
          ) : null}

          {tab === 'meta' ? (
            <div className="space-y-4">
              <div className="card">
                <div className="label">Keywords</div>
                <p className="text-sm text-slate-300">
                  <span className="font-semibold text-warm-300">Primary: </span>
                  {selected.primaryKeyword}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selected.secondaryKeywords.map((k) => (
                    <span key={k} className="chip chip-muted">
                      {k}
                    </span>
                  ))}
                </div>
              </div>
              <div className="card">
                <div className="mb-2 flex items-center justify-between">
                  <div className="label mb-0">Tags ({selected.tags.length})</div>
                  <CopyButton text={selected.tags.join(', ')} />
                </div>
                <p className="text-xs leading-6 text-slate-400">{selected.tags.join(', ')}</p>
              </div>
              <div className="card">
                <div className="label">CTA</div>
                <p className="text-sm leading-6 text-slate-300">{selected.cta}</p>
              </div>
              <div className="card">
                <div className="label">Links</div>
                <ul className="space-y-1 text-sm">
                  {selected.description.links.map((l, i) => (
                    <li key={i}>
                      <span className="text-slate-400">{l.label}: </span>
                      <a className="text-warm-300 hover:underline" href={l.url} target="_blank" rel="noreferrer">
                        {l.url}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="card text-sm text-slate-500">No package matches these filters.</div>
      )}
    </div>
  );
}
