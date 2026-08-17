import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getRollup, loadTopics } from '@/lib/content';
import { CopyButton } from '@/components/CopyButton';
import { IntentChip, Meter, SectionTitle } from '@/components/ui';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return loadTopics().topics.map((t) => ({ slug: t.slug }));
}

/** Single-topic view: every asset produced for one topic, side by side. */
export default function TopicPage({ params }: { params: { slug: string } }) {
  const rollup = getRollup(params.slug);
  if (!rollup) notFound();

  const { topic, video, social, thumbnail, post, keywords } = rollup;

  return (
    <div className="space-y-8">
      <section>
        <Link href="/" className="text-xs text-slate-500 hover:text-warm-300">
          ← Overview
        </Link>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-100">{topic.workingTitle}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <IntentChip intent={topic.intent} />
          <span className="chip chip-muted">{topic.format}</span>
          <span className="chip chip-muted">{topic.feature}</span>
          <span className="chip chip-muted">priority {topic.priority}</span>
          <code className="font-mono text-xs text-slate-500">{topic.slug}</code>
        </div>
        <p className="mt-3 text-sm text-slate-400">
          Target keyword: <span className="font-medium text-warm-300">{topic.primaryKeyword}</span>
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {(
          [
            ['Video package', video, '/videos'],
            ['Social pack', social, '/social'],
            ['Thumbnail prompt', thumbnail, '/thumbnails'],
            ['Blog post', post, post ? `/blog/${topic.slug}` : '/blog'],
          ] as const
        ).map(([label, asset, href]) => (
          <div key={label} className={`card ${asset ? 'border-emerald-500/30' : 'border-dashed'}`}>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
            <div className={`mt-2 text-sm font-bold ${asset ? 'text-emerald-300' : 'text-slate-600'}`}>
              {asset
                ? 'Generated'
                : label === 'Blog post' && topic.blogPlanned === false
                  ? 'Not scoped'
                  : 'Not generated'}
            </div>
            {!asset && label === 'Blog post' && topic.blogPlanned === false ? (
              <p className="mt-1 text-[11px] leading-4 text-slate-600">
                Short-form topic — a long-form post would be padding.
              </p>
            ) : null}
            {asset ? (
              <Link href={href} className="mt-2 inline-block text-xs text-warm-300 hover:underline">
                Open →
              </Link>
            ) : null}
          </div>
        ))}
      </section>

      {keywords.length ? (
        <section>
          <SectionTitle sub="Keywords the research pass mapped to this topic.">Mapped keywords</SectionTitle>
          <div className="table-wrap">
            <table className="w-full text-sm">
              <thead className="bg-ink-800 text-left text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3">Term</th>
                  <th className="px-4 py-3">Vol. est.</th>
                  <th className="px-4 py-3">Difficulty</th>
                  <th className="px-4 py-3">Opportunity</th>
                  <th className="px-4 py-3">Angle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-700">
                {keywords.map((k, i) => (
                  <tr key={i} className="align-top">
                    <td className="px-4 py-3 font-medium text-slate-200">{k.term}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-400">
                      ~{k.monthlyVolumeEstimate.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <Meter value={k.difficulty} tone="cold" />
                    </td>
                    <td className="px-4 py-3">
                      <Meter value={k.opportunityScore} />
                    </td>
                    <td className="max-w-md px-4 py-3 text-xs text-slate-400">{k.contentAngle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {video ? (
        <section>
          <SectionTitle>Video package</SectionTitle>
          <div className="card space-y-4">
            <div>
              <div className="label">Search title</div>
              <p className="text-sm font-medium text-slate-200">{video.titles.searchExact}</p>
            </div>
            <div>
              <div className="label">Browse variants</div>
              <ul className="space-y-1 text-sm text-slate-400">
                {video.titles.browseCtr.map((t, i) => (
                  <li key={i}>· {t}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <div className="label mb-0">Description</div>
                <CopyButton text={video.description.full} />
              </div>
              <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-ink-950 p-4 text-xs leading-6 text-slate-300">
                {video.description.full}
              </pre>
            </div>
          </div>
        </section>
      ) : null}

      {thumbnail ? (
        <section>
          <SectionTitle>Thumbnail prompt</SectionTitle>
          <div className="card space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip chip-disruption">{thumbnail.captionText}</span>
              <span className="chip chip-muted">{thumbnail.aspectRatio}</span>
              <span className="chip chip-muted">{thumbnail.templateId}</span>
            </div>
            <p className="text-sm text-slate-400">{thumbnail.concept}</p>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <div className="label mb-0">Prompt</div>
                <CopyButton text={thumbnail.prompt} />
              </div>
              <p className="rounded-lg bg-ink-950 p-4 font-mono text-xs leading-6 text-slate-400">
                {thumbnail.prompt}
              </p>
            </div>
            <Link href="/thumbnails" className="text-xs text-warm-300 hover:underline">
              Refine and generate in the studio →
            </Link>
          </div>
        </section>
      ) : null}

      {post ? (
        <section>
          <SectionTitle>Blog post</SectionTitle>
          <div className="card">
            <Link href={`/blog/${post.frontmatter.slug}`} className="text-lg font-bold text-slate-100 hover:text-warm-300">
              {post.frontmatter.title}
            </Link>
            <p className="mt-2 text-sm leading-6 text-slate-400">{post.frontmatter.description}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="chip chip-muted">{post.actualWordCount.toLocaleString()} words</span>
              <span className="chip chip-muted">{post.frontmatter.faq.length} FAQs</span>
              <span className="chip chip-muted">{post.frontmatter.pageType}</span>
            </div>
          </div>
        </section>
      ) : null}

      {social ? (
        <section>
          <SectionTitle>Social pack</SectionTitle>
          <div className="grid gap-4 md:grid-cols-3">
            {social.shortForm.map((s, i) => (
              <div key={i} className="card">
                <span className="chip chip-disruption uppercase">{s.platform}</span>
                <p className="mt-3 text-sm font-medium leading-6 text-warm-200">{s.hook}</p>
                <p className="mt-2 line-clamp-6 text-xs leading-5 text-slate-400">{s.script}</p>
              </div>
            ))}
          </div>
          <Link href="/social" className="mt-3 inline-block text-xs text-warm-300 hover:underline">
            Full pack including forum outreach →
          </Link>
        </section>
      ) : null}
    </div>
  );
}
