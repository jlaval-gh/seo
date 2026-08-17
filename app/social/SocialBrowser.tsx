'use client';

import { useMemo, useState } from 'react';
import type { SocialPack } from '@/lib/types';
import { CopyButton } from '@/components/CopyButton';

type Channel = 'community' | 'shortform' | 'forum';

const CHANNEL_LABELS: Record<Channel, string> = {
  community: 'YouTube Community',
  shortform: 'Short-form scripts',
  forum: 'Forum & Reddit',
};

export function SocialBrowser({
  packs,
  titleBySlug,
}: {
  packs: SocialPack[];
  titleBySlug: Record<string, string>;
}) {
  const [query, setQuery] = useState('');
  const [channel, setChannel] = useState<Channel>('shortform');
  const [venue, setVenue] = useState('all');
  const [selectedSlug, setSelectedSlug] = useState(packs[0]?.topicSlug ?? '');

  const venues = useMemo(
    () => Array.from(new Set(packs.flatMap((p) => p.forumPosts.map((f) => f.venue)))).sort(),
    [packs],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return packs.filter((p) => {
      if (venue !== 'all' && !p.forumPosts.some((f) => f.venue === venue)) return false;
      if (!q) return true;
      const haystack = [
        p.topicSlug,
        titleBySlug[p.topicSlug] ?? '',
        p.youtubeCommunity.post,
        ...p.shortForm.map((s) => `${s.hook} ${s.script} ${s.caption}`),
        ...p.forumPosts.map((f) => `${f.venue} ${f.title} ${f.body}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [packs, query, venue, titleBySlug]);

  const selected = packs.find((p) => p.topicSlug === selectedSlug) ?? filtered[0] ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="space-y-3">
        <div className="card space-y-3">
          <input
            className="input"
            placeholder="Search all social copy…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select className="input" value={venue} onChange={(e) => setVenue(e.target.value)}>
            <option value="all">All venues</option>
            {venues.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
          <div className="text-xs tabular-nums text-slate-500">
            {filtered.length} of {packs.length} packs
          </div>
        </div>

        <div className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
          {filtered.map((p) => (
            <button
              key={p.topicSlug}
              type="button"
              onClick={() => setSelectedSlug(p.topicSlug)}
              className={`w-full rounded-lg border p-3 text-left transition ${
                selected?.topicSlug === p.topicSlug
                  ? 'border-warm-500/60 bg-ink-800'
                  : 'border-ink-700 bg-ink-900 hover:border-ink-600 hover:bg-ink-800/60'
              }`}
            >
              <div className="line-clamp-2 text-sm font-medium text-slate-200">
                {titleBySlug[p.topicSlug] ?? p.topicSlug}
              </div>
              <div className="mt-1.5 font-mono text-[11px] text-slate-500">{p.topicSlug}</div>
            </button>
          ))}
        </div>
      </div>

      {selected ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1 border-b border-ink-700">
            {(Object.keys(CHANNEL_LABELS) as Channel[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setChannel(c)}
                className={`rounded-t-lg px-4 py-2 text-sm font-medium transition ${
                  channel === c ? 'bg-ink-800 text-warm-300' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {CHANNEL_LABELS[c]}
              </button>
            ))}
          </div>

          {channel === 'community' ? (
            <div className="space-y-4">
              <div className="card">
                <div className="mb-2 flex items-center justify-between">
                  <div className="label mb-0">Community post</div>
                  <CopyButton text={selected.youtubeCommunity.post} />
                </div>
                <p className="whitespace-pre-wrap text-sm leading-7 text-slate-300">
                  {selected.youtubeCommunity.post}
                </p>
              </div>
              <div className="card">
                <div className="label">Poll</div>
                <p className="text-sm font-medium text-slate-200">{selected.youtubeCommunity.poll.question}</p>
                <ul className="mt-3 space-y-2">
                  {selected.youtubeCommunity.poll.options.map((o, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-slate-300"
                    >
                      {o}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          {channel === 'shortform' ? (
            <div className="grid gap-4 xl:grid-cols-3">
              {selected.shortForm.map((s, i) => (
                <div key={i} className="card flex flex-col">
                  <div className="flex items-center justify-between">
                    <span className="chip chip-disruption uppercase">{s.platform}</span>
                    <span className="text-xs text-slate-500">{s.durationTarget}</span>
                  </div>
                  <div className="mt-3">
                    <div className="label">Hook (first 2s)</div>
                    <p className="rounded-lg border border-warm-500/30 bg-warm-500/5 p-2.5 text-sm font-medium leading-6 text-warm-200">
                      {s.hook}
                    </p>
                  </div>
                  <div className="mt-3 flex-1">
                    <div className="label">Script</div>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">{s.script}</p>
                  </div>
                  <div className="mt-3">
                    <div className="label">On-screen beats</div>
                    <ol className="space-y-1">
                      {s.onScreenText.map((t, j) => (
                        <li key={j} className="flex gap-2 text-xs text-slate-400">
                          <span className="text-slate-600">{j + 1}.</span>
                          {t}
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="mt-3">
                    <div className="label">Caption</div>
                    <p className="text-xs leading-5 text-slate-400">{s.caption}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {s.hashtags.map((h) => (
                        <span key={h} className="chip chip-muted text-[10px]">
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4">
                    <CopyButton
                      className="w-full"
                      text={`${s.hook}\n\n${s.script}\n\nON-SCREEN: ${s.onScreenText.join(' | ')}\n\n${s.caption}\n${s.hashtags.join(' ')}`}
                      label="Copy full script"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {channel === 'forum' ? (
            <div className="space-y-4">
              {selected.forumPosts.map((f, i) => (
                <div key={i} className="card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="chip chip-education">{f.venue}</span>
                      <h3 className="font-semibold text-slate-100">{f.title}</h3>
                    </div>
                    <CopyButton text={`${f.title}\n\n${f.body}\n\n${f.disclosure}`} label="Copy post" />
                  </div>

                  <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-300">{f.body}</p>

                  <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                    <div className="text-xs font-bold uppercase tracking-wide text-emerald-300">
                      Required disclosure
                    </div>
                    <p className="mt-1 text-sm text-slate-300">{f.disclosure}</p>
                  </div>

                  <dl className="mt-4 grid gap-3 text-xs md:grid-cols-3">
                    <div>
                      <dt className="label">Pain point</dt>
                      <dd className="leading-5 text-slate-400">{f.painPointAddressed}</dd>
                    </div>
                    <div>
                      <dt className="label">Venue rules</dt>
                      <dd className="leading-5 text-slate-400">{f.subredditRules}</dd>
                    </div>
                    <div>
                      <dt className="label">Posting guidance</dt>
                      <dd className="leading-5 text-slate-400">{f.postingGuidance}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="card text-sm text-slate-500">No pack matches these filters.</div>
      )}
    </div>
  );
}
