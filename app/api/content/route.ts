import { NextResponse } from 'next/server';
import { buildRollups, loadBundle } from '@/lib/content';
import { buildCoverageReport } from '@/lib/export';
import { auditPost } from '@/lib/seo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/content — the whole generated corpus as one JSON document.
 *
 * `?view=summary` returns just counts and audit status, which is what CI or a
 * status check wants; the default returns everything for programmatic export.
 */
export async function GET(request: Request) {
  const view = new URL(request.url).searchParams.get('view');
  const bundle = loadBundle();
  const rollups = buildRollups(bundle);
  const coverage = buildCoverageReport(rollups);

  const audits = bundle.posts.map((p) => ({
    slug: p.frontmatter.slug,
    words: p.actualWordCount,
    issues: auditPost(p),
  }));

  if (view === 'summary') {
    return NextResponse.json({
      coverage,
      posts: {
        count: bundle.posts.length,
        totalWords: bundle.posts.reduce((s, p) => s + p.actualWordCount, 0),
        errors: audits.reduce((s, a) => s + a.issues.filter((i) => i.severity === 'error').length, 0),
        warnings: audits.reduce((s, a) => s + a.issues.filter((i) => i.severity === 'warning').length, 0),
      },
      keywords: {
        clusters: bundle.keywords?.clusters.length ?? 0,
        terms: (bundle.keywords?.clusters ?? []).reduce((s, c) => s + c.keywords.length, 0),
      },
      videos: bundle.videos?.videos.length ?? 0,
      socialPacks: bundle.social?.packs.length ?? 0,
      thumbnailPrompts: bundle.thumbnails?.prompts.length ?? 0,
    });
  }

  return NextResponse.json({
    topics: bundle.topics,
    keywords: bundle.keywords,
    videos: bundle.videos,
    social: bundle.social,
    thumbnails: bundle.thumbnails,
    posts: bundle.posts.map((p) => ({
      frontmatter: p.frontmatter,
      body: p.body,
      actualWordCount: p.actualWordCount,
    })),
    coverage,
    audits,
  });
}
