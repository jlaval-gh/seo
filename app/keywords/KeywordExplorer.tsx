'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { KeywordCluster } from '@/lib/types';
import { INTENTS, INTENT_LABELS } from '@/lib/types';
import { IntentChip, Meter } from '@/components/ui';

type SortKey = 'opportunityScore' | 'monthlyVolumeEstimate' | 'difficulty' | 'term';

export function KeywordExplorer({ clusters }: { clusters: KeywordCluster[] }) {
  const [query, setQuery] = useState('');
  const [intent, setIntent] = useState<string>('all');
  const [clusterId, setClusterId] = useState<string>('all');
  const [sort, setSort] = useState<SortKey>('opportunityScore');
  const [minConfidence, setMinConfidence] = useState<string>('all');

  const rows = useMemo(() => {
    const confidenceRank = { low: 0, medium: 1, high: 2 } as const;
    const flat = clusters.flatMap((c) => c.keywords.map((k) => ({ ...k, clusterName: c.name, clusterId: c.id })));
    const q = query.trim().toLowerCase();

    const filtered = flat.filter((k) => {
      if (intent !== 'all' && k.intent !== intent) return false;
      if (clusterId !== 'all' && k.clusterId !== clusterId) return false;
      if (minConfidence !== 'all') {
        const need = confidenceRank[minConfidence as keyof typeof confidenceRank];
        if ((confidenceRank[k.confidence] ?? 0) < need) return false;
      }
      if (!q) return true;
      return (
        k.term.toLowerCase().includes(q) ||
        k.contentAngle?.toLowerCase().includes(q) ||
        k.serpNotes?.toLowerCase().includes(q) ||
        k.mappedTopicSlug?.toLowerCase().includes(q)
      );
    });

    return filtered.sort((a, b) => {
      if (sort === 'term') return a.term.localeCompare(b.term);
      if (sort === 'difficulty') return a.difficulty - b.difficulty;
      return (b[sort] as number) - (a[sort] as number);
    });
  }, [clusters, query, intent, clusterId, sort, minConfidence]);

  return (
    <section className="space-y-4">
      <div className="card">
        <div className="grid gap-3 md:grid-cols-5">
          <div className="md:col-span-2">
            <label className="label" htmlFor="kw-search">
              Search
            </label>
            <input
              id="kw-search"
              className="input"
              placeholder="term, angle, SERP note, topic slug…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="kw-intent">
              Intent
            </label>
            <select id="kw-intent" className="input" value={intent} onChange={(e) => setIntent(e.target.value)}>
              <option value="all">All intents</option>
              {INTENTS.map((i) => (
                <option key={i} value={i}>
                  {INTENT_LABELS[i]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="kw-cluster">
              Cluster
            </label>
            <select id="kw-cluster" className="input" value={clusterId} onChange={(e) => setClusterId(e.target.value)}>
              <option value="all">All clusters</option>
              {clusters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="kw-sort">
              Sort
            </label>
            <select id="kw-sort" className="input" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="opportunityScore">Opportunity ↓</option>
              <option value="monthlyVolumeEstimate">Volume est. ↓</option>
              <option value="difficulty">Difficulty ↑</option>
              <option value="term">A–Z</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="text-xs text-slate-500">Min confidence:</span>
          {['all', 'low', 'medium', 'high'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setMinConfidence(c)}
              className={`chip ${minConfidence === c ? 'chip-disruption' : 'chip-muted'}`}
            >
              {c}
            </button>
          ))}
          <span className="ml-auto text-xs tabular-nums text-slate-500">
            {rows.length} keyword{rows.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <div className="table-wrap">
        <table className="w-full text-sm">
          <thead className="bg-ink-800 text-left text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-4 py-3">Keyword</th>
              <th className="px-4 py-3">Intent</th>
              <th className="px-4 py-3">Vol. est.</th>
              <th className="px-4 py-3">Difficulty</th>
              <th className="px-4 py-3">Opportunity</th>
              <th className="px-4 py-3">Conf.</th>
              <th className="px-4 py-3">Angle</th>
              <th className="px-4 py-3">Topic</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-700">
            {rows.map((k, i) => (
              <tr key={`${k.term}-${i}`} className="align-top hover:bg-ink-900/60">
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-200">{k.term}</div>
                  <div className="mt-0.5 text-xs text-slate-500">{k.clusterName}</div>
                </td>
                <td className="px-4 py-3">
                  <IntentChip intent={k.intent} />
                </td>
                <td className="px-4 py-3 tabular-nums text-slate-300">
                  ~{k.monthlyVolumeEstimate.toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  <Meter value={k.difficulty} tone="cold" />
                </td>
                <td className="px-4 py-3">
                  <Meter value={k.opportunityScore} tone="warm" />
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`chip ${
                      k.confidence === 'high'
                        ? 'chip-utility'
                        : k.confidence === 'medium'
                          ? 'chip-muted'
                          : 'chip-disruption'
                    }`}
                    title={k.method}
                  >
                    {k.confidence}
                  </span>
                </td>
                <td className="max-w-sm px-4 py-3 text-xs leading-5 text-slate-400">{k.contentAngle}</td>
                <td className="px-4 py-3">
                  {k.mappedTopicSlug ? (
                    <Link
                      href={`/topics/${k.mappedTopicSlug}`}
                      className="font-mono text-xs text-warm-300 hover:underline"
                    >
                      {k.mappedTopicSlug}
                    </Link>
                  ) : (
                    <span className="text-xs text-slate-600">unmapped</span>
                  )}
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                  No keywords match these filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
