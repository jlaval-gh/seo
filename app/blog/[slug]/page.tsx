import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPost, loadPosts, loadTopics } from '@/lib/content';
import { auditPost, schemasForPost } from '@/lib/seo';
import { CopyButton } from '@/components/CopyButton';
import { IntentChip } from '@/components/ui';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return loadPosts().map((p) => ({ slug: p.frontmatter.slug }));
}

export default function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = getPost(params.slug);
  if (!post) notFound();

  const topics = loadTopics();
  const schemas = schemasForPost(post, topics);
  const issues = auditPost(post);
  const fm = post.frontmatter;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <article className="min-w-0">
        <Link href="/blog" className="text-xs text-slate-500 hover:text-warm-300">
          ← All posts
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <IntentChip intent={fm.intent} />
          <span className="chip chip-muted">{fm.pageType}</span>
          <span className="chip chip-muted">{post.actualWordCount.toLocaleString()} words</span>
          <span className="chip chip-muted">{fm.publishDate}</span>
        </div>

        <div
          className="prose-jam mt-6 max-w-none"
          // Content is generated locally by our own agents and rendered from
          // trusted markdown in the repo, not from user input.
          dangerouslySetInnerHTML={{ __html: post.html }}
        />

        {fm.faq.length ? (
          <section className="mt-10">
            <h2 className="mb-4 text-2xl font-semibold text-slate-100">FAQ schema entries</h2>
            <div className="space-y-2">
              {fm.faq.map((f, i) => (
                <details key={i} className="card">
                  <summary className="cursor-pointer text-sm font-medium text-slate-200">{f.q}</summary>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        {schemas.map((s, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }}
          />
        ))}
      </article>

      {/* ------------------------------------------------------------ aside */}
      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <div className="card">
          <div className="label">Meta title ({fm.metaTitle.length} chars)</div>
          <p className="text-sm text-slate-200">{fm.metaTitle}</p>
          <div className="label mt-4">Meta description ({fm.description.length} chars)</div>
          <p className="text-sm leading-6 text-slate-400">{fm.description}</p>
          <div className="label mt-4">Canonical</div>
          <code className="font-mono text-xs text-warm-300">{fm.canonicalPath}</code>
        </div>

        <div className="card">
          <div className="label">Keywords</div>
          <p className="text-sm font-medium text-warm-300">{fm.primaryKeyword}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {fm.secondaryKeywords.map((k) => (
              <span key={k} className="chip chip-muted text-[10px]">
                {k}
              </span>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="mb-2 flex items-center justify-between">
            <div className="label mb-0">JSON-LD ({schemas.length})</div>
            <CopyButton text={JSON.stringify(schemas, null, 2)} />
          </div>
          <div className="flex flex-wrap gap-1">
            {fm.schemaTypes.map((t) => (
              <span key={t} className="chip chip-education text-[10px]">
                {t}
              </span>
            ))}
          </div>
          <pre className="mt-3 max-h-60 overflow-auto rounded-lg bg-ink-950 p-3 text-[10px] leading-4 text-slate-400">
            {JSON.stringify(schemas, null, 2)}
          </pre>
        </div>

        <div className={`card ${issues.length ? 'border-amber-500/30' : 'border-emerald-500/30'}`}>
          <div className="label">On-page audit</div>
          {issues.length ? (
            <ul className="space-y-2">
              {issues.map((i, idx) => (
                <li key={idx} className="text-xs leading-5">
                  <span
                    className={`font-bold uppercase ${i.severity === 'error' ? 'text-red-400' : 'text-amber-400'}`}
                  >
                    {i.severity}
                  </span>{' '}
                  <span className="font-mono text-slate-500">{i.field}</span>
                  <div className="text-slate-400">{i.message}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-emerald-300">All checks pass.</p>
          )}
        </div>

        <div className="card">
          <div className="label">Export</div>
          <div className="flex flex-wrap gap-2">
            <a className="btn text-xs" href={`/api/export/post/${fm.slug}`}>
              Download .md
            </a>
            <CopyButton text={post.body} label="Copy markdown" />
          </div>
        </div>

        {fm.internalLinks.length ? (
          <div className="card">
            <div className="label">Declared internal links</div>
            <ul className="space-y-1.5">
              {fm.internalLinks.map((l, i) => (
                <li key={i}>
                  <Link href={`/blog/${l.slug}`} className="text-xs text-warm-300 hover:underline">
                    {l.anchor}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
