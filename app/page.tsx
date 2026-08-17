import Link from 'next/link';
import { allKeywords, buildRollups, loadBundle } from '@/lib/content';
import { buildCoverageReport } from '@/lib/export';
import { auditPost } from '@/lib/seo';
import { CoverageDots, IntentChip, SectionTitle, Stat } from '@/components/ui';
import { INTENTS, INTENT_LABELS } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default function OverviewPage() {
  const bundle = loadBundle();
  const rollups = buildRollups(bundle);
  const coverage = buildCoverageReport(rollups);
  const keywords = allKeywords(bundle);

  const totalWords = bundle.posts.reduce((sum, p) => sum + p.actualWordCount, 0);
  const shortPosts = bundle.posts.filter((p) => p.actualWordCount < 1200).length;
  const errors = bundle.posts.flatMap((p) => auditPost(p)).filter((i) => i.severity === 'error').length;
  const shortFormCount = (bundle.social?.packs ?? []).reduce((n, p) => n + p.shortForm.length, 0);
  const forumCount = (bundle.social?.packs ?? []).reduce((n, p) => n + p.forumPosts.length, 0);

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">Content production overview</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
          Every asset below is keyed to a topic slug in{' '}
          <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-xs text-warm-200">
            content/topics.json
          </code>
          . The coverage matrix shows which of the four asset types exist for each topic, so a partial
          generation run is visible at a glance rather than discovered later.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Topics" value={coverage.totalTopics} sub={`${coverage.complete} fully covered`} />
        <Stat
          label="Video packages"
          value={coverage.byAsset.video}
          sub={`${(bundle.videos?.videos ?? []).filter((v) => v.format === 'short').length} shorts`}
        />
        <Stat label="Keywords mapped" value={keywords.length} sub={`${bundle.keywords?.clusters.length ?? 0} clusters`} />
        <Stat
          label="Blog words"
          value={totalWords.toLocaleString()}
          sub={`${bundle.posts.length} posts · ${coverage.blogOutOfScope.length} topics not scoped`}
          tone={shortPosts > 0 ? 'warn' : 'good'}
        />
        <Stat label="Short-form scripts" value={shortFormCount} sub="TikTok / Reels / Shorts" />
        <Stat label="Forum & Reddit posts" value={forumCount} sub="value-first, disclosed" />
        <Stat label="Thumbnail prompts" value={coverage.byAsset.thumbnail} sub={`${bundle.thumbnails?.templates.length ?? 0} templates`} />
        <Stat
          label="SEO errors"
          value={errors}
          sub={errors ? 'see Blog tab' : 'all posts pass'}
          tone={errors ? 'warn' : 'good'}
        />
      </section>

      <section>
        <SectionTitle sub="V = video package · S = social pack · T = thumbnail prompt · B = blog post. A dash means that asset is deliberately not scoped for the topic.">
          Coverage matrix
        </SectionTitle>
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead className="bg-ink-800 text-left text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3">Topic</th>
                <th className="px-4 py-3">Intent</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Primary keyword</th>
                <th className="px-4 py-3">Coverage</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-700">
              {rollups.map((r) => (
                <tr key={r.topic.slug} className="hover:bg-ink-900/60">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-200">{r.topic.workingTitle}</div>
                    <div className="font-mono text-xs text-slate-500">{r.topic.slug}</div>
                  </td>
                  <td className="px-4 py-3">
                    <IntentChip intent={r.topic.intent} />
                  </td>
                  <td className="px-4 py-3">
                    <span className="chip chip-muted">{r.topic.format}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-400">{r.topic.primaryKeyword}</td>
                  <td className="px-4 py-3">
                    <CoverageDots coverage={r.coverage} blogPlanned={r.topic.blogPlanned !== false} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link className="text-xs font-medium text-warm-300 hover:underline" href={`/topics/${r.topic.slug}`}>
                      Open →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <SectionTitle sub="How the 24 topics distribute across the three search intents.">
          Intent mix
        </SectionTitle>
        <div className="grid gap-4 md:grid-cols-3">
          {INTENTS.map((intent) => {
            const inIntent = rollups.filter((r) => r.topic.intent === intent);
            const pct = rollups.length ? Math.round((inIntent.length / rollups.length) * 100) : 0;
            return (
              <div key={intent} className="card">
                <IntentChip intent={intent} />
                <div className="mt-3 text-2xl font-bold text-slate-100">
                  {inIntent.length} <span className="text-sm font-normal text-slate-500">topics · {pct}%</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-500">{bundle.topics.intents[intent]}</p>
                <ul className="mt-3 space-y-1">
                  {inIntent.slice(0, 4).map((r) => (
                    <li key={r.topic.slug} className="truncate text-xs text-slate-400">
                      · {r.topic.workingTitle}
                    </li>
                  ))}
                  {inIntent.length > 4 ? (
                    <li className="text-xs text-slate-600">+{inIntent.length - 4} more</li>
                  ) : null}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {coverage.missing.length ? (
        <section>
          <SectionTitle sub="Topics still missing at least one asset type.">Outstanding work</SectionTitle>
          <div className="card">
            <ul className="space-y-2 text-sm">
              {coverage.missing.map((m) => (
                <li key={m.slug} className="flex flex-wrap items-center gap-2">
                  <Link href={`/topics/${m.slug}`} className="font-mono text-xs text-warm-300 hover:underline">
                    {m.slug}
                  </Link>
                  {m.missing.map((x) => (
                    <span key={x} className="chip chip-muted">
                      missing {x}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="card border-warm-500/30 bg-warm-500/5">
        <h3 className="text-sm font-bold uppercase tracking-wide text-warm-300">Data honesty note</h3>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
          {bundle.keywords?.methodology.dataLimitations ??
            'Keyword research has not been generated yet. When it is, volume and difficulty values are directional estimates derived from qualitative signals — not measurements from a paid keyword tool. Treat them as a prioritisation aid, not as forecasts.'}
        </p>
      </section>
    </div>
  );
}
