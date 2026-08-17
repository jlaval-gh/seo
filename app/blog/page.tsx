import Link from 'next/link';
import { loadPosts } from '@/lib/content';
import { auditPost } from '@/lib/seo';
import { EmptyState, IntentChip, SectionTitle, Stat } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default function BlogIndexPage() {
  const posts = loadPosts();

  if (!posts.length) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-slate-100">Blog & pillar pages</h1>
        <EmptyState what="blog posts" hint="Run the programmatic SEO agents to populate content/blog/." />
      </div>
    );
  }

  const audits = posts.map((p) => ({ post: p, issues: auditPost(p) }));
  const totalWords = posts.reduce((s, p) => s + p.actualWordCount, 0);
  const errorCount = audits.reduce((s, a) => s + a.issues.filter((i) => i.severity === 'error').length, 0);
  const warnCount = audits.reduce((s, a) => s + a.issues.filter((i) => i.severity === 'warning').length, 0);

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">Blog & pillar pages</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
          Long-form articles with full frontmatter, Schema.org JSON-LD, and an on-page audit run against every
          post on load — so content regressions show up here rather than in Search Console three weeks later.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Posts" value={posts.length} />
        <Stat label="Total words" value={totalWords.toLocaleString()} sub={`avg ${Math.round(totalWords / posts.length).toLocaleString()}`} />
        <Stat label="Audit errors" value={errorCount} tone={errorCount ? 'warn' : 'good'} />
        <Stat label="Audit warnings" value={warnCount} tone={warnCount ? 'warn' : 'good'} />
      </section>

      <section>
        <SectionTitle>All posts</SectionTitle>
        <div className="space-y-3">
          {audits.map(({ post, issues }) => {
            const errs = issues.filter((i) => i.severity === 'error');
            const warns = issues.filter((i) => i.severity === 'warning');
            return (
              <div key={post.frontmatter.slug} className="card">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/blog/${post.frontmatter.slug}`}
                      className="text-lg font-bold text-slate-100 hover:text-warm-300"
                    >
                      {post.frontmatter.title}
                    </Link>
                    <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-400">
                      {post.frontmatter.description}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <IntentChip intent={post.frontmatter.intent} />
                      <span className="chip chip-muted">{post.frontmatter.pageType}</span>
                      <span className="chip chip-muted">{post.actualWordCount.toLocaleString()} words</span>
                      <span className="chip chip-muted">{post.frontmatter.readingTimeMinutes} min read</span>
                      <span className="chip chip-muted">{post.frontmatter.faq.length} FAQs</span>
                      <code className="font-mono text-xs text-slate-500">{post.frontmatter.primaryKeyword}</code>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {errs.length ? (
                      <span className="chip border-red-500/40 bg-red-500/10 text-red-300">
                        {errs.length} error{errs.length === 1 ? '' : 's'}
                      </span>
                    ) : (
                      <span className="chip chip-utility">clean</span>
                    )}
                    {warns.length ? (
                      <div className="mt-1.5">
                        <span className="chip border-amber-500/40 bg-amber-500/10 text-amber-300">
                          {warns.length} warning{warns.length === 1 ? '' : 's'}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>

                {issues.length ? (
                  <details className="mt-4 border-t border-ink-700 pt-3">
                    <summary className="cursor-pointer text-xs font-medium text-slate-400 hover:text-slate-200">
                      Audit detail
                    </summary>
                    <ul className="mt-2 space-y-1.5">
                      {issues.map((i, idx) => (
                        <li key={idx} className="flex gap-2 text-xs">
                          <span
                            className={`shrink-0 font-bold uppercase ${
                              i.severity === 'error' ? 'text-red-400' : 'text-amber-400'
                            }`}
                          >
                            {i.severity}
                          </span>
                          <span className="shrink-0 font-mono text-slate-500">{i.field}</span>
                          <span className="text-slate-400">{i.message}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
