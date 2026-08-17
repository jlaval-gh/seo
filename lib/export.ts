import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import matter from 'gray-matter';
import { BLOG_DIR, buildRollups, loadBundle } from './content';
import { GENERATED_DIR } from './nano-banana';
import { auditPost } from './seo';
import type { ContentBundle, TopicRollup } from './types';

/**
 * Export pipeline.
 *
 * Produces a single downloadable bundle containing structured JSON, the raw
 * markdown posts, ready-to-paste text files for every video and social asset,
 * and any generated image assets — so a full content drop can be handed to a
 * human editor without opening this app.
 */

export type ExportScope = 'all' | 'videos' | 'social' | 'blog' | 'thumbnails' | 'keywords';

function safe(name: string): string {
  return name.replace(/[^a-z0-9._-]/gi, '-').slice(0, 120);
}

/** Renders one video package as a paste-ready plain text brief. */
function videoBrief(rollup: TopicRollup): string {
  const v = rollup.video;
  if (!v) return '';
  const lines: string[] = [
    `# ${v.titles.searchExact}`,
    '',
    `Topic slug : ${v.topicSlug}`,
    `Format     : ${v.format} (${v.outline.durationTarget})`,
    `Intent     : ${v.intent}`,
    `Keyword    : ${v.primaryKeyword}`,
    `Secondary  : ${v.secondaryKeywords.join(', ')}`,
    '',
    '## TITLE OPTIONS',
    `Search-exact : ${v.titles.searchExact}`,
    ...v.titles.browseCtr.map((t, i) => `Browse #${i + 1}     : ${t}`),
    '',
    '## DESCRIPTION (paste as-is)',
    v.description.full,
    '',
    '## OUTLINE',
    ...v.outline.beats.map(
      (b) => `[${b.t}] ${b.title}\n   ACTION: ${b.action}\n   ON-SCREEN: ${b.onScreen}\n   VO: ${b.vo}`,
    ),
    '',
    '## SCRIPT',
    v.script,
    '',
    '## TAGS',
    v.tags.join(', '),
  ];
  return lines.join('\n');
}

function socialBrief(rollup: TopicRollup): string {
  const s = rollup.social;
  if (!s) return '';
  const lines: string[] = [`# Social pack — ${rollup.topic.workingTitle}`, ''];

  lines.push('## YOUTUBE COMMUNITY POST', s.youtubeCommunity.post, '');
  lines.push(`POLL: ${s.youtubeCommunity.poll.question}`);
  s.youtubeCommunity.poll.options.forEach((o) => lines.push(`  - ${o}`));
  lines.push('', `LINK: ${s.youtubeCommunity.link}`, '');

  for (const sf of s.shortForm) {
    lines.push(
      `## ${sf.platform.toUpperCase()} (${sf.durationTarget})`,
      `HOOK: ${sf.hook}`,
      '',
      sf.script,
      '',
      `ON-SCREEN: ${sf.onScreenText.join(' | ')}`,
      `CAPTION: ${sf.caption}`,
      `HASHTAGS: ${sf.hashtags.join(' ')}`,
      '',
    );
  }

  for (const fp of s.forumPosts) {
    lines.push(
      `## ${fp.venue} — ${fp.title}`,
      '',
      fp.body,
      '',
      `DISCLOSURE: ${fp.disclosure}`,
      `PAIN POINT: ${fp.painPointAddressed}`,
      `VENUE RULES: ${fp.subredditRules}`,
      `POSTING GUIDANCE: ${fp.postingGuidance}`,
      '',
    );
  }
  return lines.join('\n');
}

/** A CSV of every keyword, for import into a tracker or spreadsheet. */
function keywordsCsv(bundle: ContentBundle): string {
  const rows = [
    [
      'cluster',
      'term',
      'intent',
      'volume_estimate',
      'difficulty',
      'opportunity',
      'confidence',
      'method',
      'mapped_topic',
      'content_angle',
    ].join(','),
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  for (const cluster of bundle.keywords?.clusters ?? []) {
    for (const k of cluster.keywords) {
      rows.push(
        [
          esc(cluster.name),
          esc(k.term),
          esc(k.intent),
          k.monthlyVolumeEstimate,
          k.difficulty,
          k.opportunityScore,
          esc(k.confidence),
          esc(k.method),
          esc(k.mappedTopicSlug),
          esc(k.contentAngle),
        ].join(','),
      );
    }
  }
  return rows.join('\n');
}

function auditReport(bundle: ContentBundle): string {
  const lines = ['# On-page SEO audit', '', `Generated ${new Date().toISOString()}`, ''];
  for (const post of bundle.posts) {
    const issues = auditPost(post);
    lines.push(`## ${post.frontmatter.slug} — ${post.actualWordCount} words`);
    if (!issues.length) {
      lines.push('- No issues found.');
    } else {
      issues.forEach((i) => lines.push(`- [${i.severity}] ${i.field}: ${i.message}`));
    }
    lines.push('');
  }
  return lines.join('\n');
}

export async function buildExportZip(scope: ExportScope = 'all'): Promise<Buffer> {
  const bundle = loadBundle();
  const rollups = buildRollups(bundle);
  const zip = new JSZip();
  const want = (s: ExportScope) => scope === 'all' || scope === s;

  zip.file(
    'README.txt',
    [
      'Jam-a-Lot content bundle',
      `Exported: ${new Date().toISOString()}`,
      `Scope: ${scope}`,
      '',
      'json/      structured source data',
      'blog/      markdown posts with SEO frontmatter',
      'videos/    paste-ready YouTube briefs',
      'social/    per-topic multi-platform promo packs',
      'thumbnails/ image prompts and any generated assets',
      'reports/   coverage matrix and on-page SEO audit',
      '',
      'NOTE: keyword volume and difficulty figures are directional estimates,',
      'not data from a paid keyword tool. See json/keywords.json > methodology.',
    ].join('\n'),
  );

  const json = zip.folder('json')!;
  json.file('topics.json', JSON.stringify(bundle.topics, null, 2));
  if (want('keywords') && bundle.keywords) {
    json.file('keywords.json', JSON.stringify(bundle.keywords, null, 2));
    zip.folder('reports')!.file('keywords.csv', keywordsCsv(bundle));
  }
  if (want('videos') && bundle.videos) json.file('videos.json', JSON.stringify(bundle.videos, null, 2));
  if (want('social') && bundle.social) json.file('social.json', JSON.stringify(bundle.social, null, 2));
  if (want('thumbnails') && bundle.thumbnails) {
    json.file('thumbnails.json', JSON.stringify(bundle.thumbnails, null, 2));
  }

  if (want('blog')) {
    const blog = zip.folder('blog')!;
    for (const post of bundle.posts) {
      const file = path.join(BLOG_DIR, `${post.frontmatter.slug}.md`);
      if (fs.existsSync(file)) blog.file(`${safe(post.frontmatter.slug)}.md`, fs.readFileSync(file, 'utf8'));
    }
    zip.folder('reports')!.file('seo-audit.md', auditReport(bundle));
  }

  if (want('videos')) {
    const vids = zip.folder('videos')!;
    for (const r of rollups) {
      if (r.video) vids.file(`${safe(r.topic.slug)}.txt`, videoBrief(r));
    }
  }

  if (want('social')) {
    const soc = zip.folder('social')!;
    for (const r of rollups) {
      if (r.social) soc.file(`${safe(r.topic.slug)}.txt`, socialBrief(r));
    }
  }

  if (want('thumbnails')) {
    const thumbs = zip.folder('thumbnails')!;
    for (const r of rollups) {
      if (!r.thumbnail) continue;
      thumbs.file(
        `${safe(r.topic.slug)}.prompt.txt`,
        [
          `TOPIC: ${r.topic.slug}`,
          `CONCEPT: ${r.thumbnail.concept}`,
          `ASPECT: ${r.thumbnail.aspectRatio}`,
          `CAPTION: ${r.thumbnail.captionText}`,
          `BADGE: ${r.thumbnail.badgeText}`,
          `CASTING: ${r.thumbnail.casting}`,
          `SEED: ${r.thumbnail.seed}`,
          '',
          'PROMPT:',
          r.thumbnail.prompt,
          '',
          'NEGATIVE PROMPT:',
          r.thumbnail.negativePrompt,
        ].join('\n'),
      );
    }
    // Include any rendered assets (live PNGs or mock SVGs) that exist on disk.
    if (fs.existsSync(GENERATED_DIR)) {
      const assets = zip.folder('thumbnails')!.folder('rendered')!;
      for (const f of fs.readdirSync(GENERATED_DIR)) {
        if (/\.(svg|png|jpg)$/i.test(f)) {
          assets.file(f, fs.readFileSync(path.join(GENERATED_DIR, f)));
        }
      }
    }
  }

  zip.folder('reports')!.file('coverage.json', JSON.stringify(buildCoverageReport(rollups), null, 2));

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

export interface CoverageReport {
  totalTopics: number;
  complete: number;
  byAsset: Record<string, number>;
  /** Denominator per asset — blog posts are scoped to a subset of topics. */
  expectedByAsset: Record<string, number>;
  missing: { slug: string; missing: string[] }[];
  /** Topics deliberately excluded from blog coverage. Not outstanding work. */
  blogOutOfScope: string[];
}

export function buildCoverageReport(rollups: TopicRollup[]): CoverageReport {
  const byAsset = { video: 0, social: 0, thumbnail: 0, post: 0 };
  const expectedByAsset = { video: 0, social: 0, thumbnail: 0, post: 0 };
  const missing: { slug: string; missing: string[] }[] = [];
  const blogOutOfScope: string[] = [];
  let complete = 0;

  for (const r of rollups) {
    // A topic is only expected to have a post when the spine says so.
    const blogPlanned = r.topic.blogPlanned !== false;
    if (!blogPlanned) blogOutOfScope.push(r.topic.slug);

    const gaps: string[] = [];
    (Object.keys(byAsset) as (keyof typeof byAsset)[]).forEach((key) => {
      const expected = key === 'post' ? blogPlanned : true;
      if (expected) expectedByAsset[key] += 1;
      if (r.coverage[key]) byAsset[key] += 1;
      else if (expected) gaps.push(key);
    });

    if (!gaps.length) complete += 1;
    else missing.push({ slug: r.topic.slug, missing: gaps });
  }

  return { totalTopics: rollups.length, complete, byAsset, expectedByAsset, missing, blogOutOfScope };
}

/** Raw markdown for a single post, used by the per-post download button. */
export function rawPostMarkdown(slug: string): string | null {
  const file = path.join(BLOG_DIR, `${slug}.md`);
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file, 'utf8');
}

/** Re-serializes a post after an in-dashboard edit, preserving frontmatter. */
export function writePostBody(slug: string, newBody: string): boolean {
  const file = path.join(BLOG_DIR, `${slug}.md`);
  if (!fs.existsSync(file)) return false;
  const parsed = matter(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, matter.stringify(newBody, parsed.data), 'utf8');
  return true;
}
