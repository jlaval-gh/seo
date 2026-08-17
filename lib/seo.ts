import type { BlogPost, TopicsFile } from './types';

/**
 * Schema.org JSON-LD builders.
 *
 * Emitted into blog pages so Google can parse article metadata, FAQ rich
 * results, and the SoftwareApplication entity for Jam-a-Lot itself.
 */

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://jamalong.vercel.app';

export function softwareApplicationSchema(topics: TopicsFile) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: topics.product.name,
    url: topics.product.appUrl,
    applicationCategory: 'MultimediaApplication',
    applicationSubCategory: 'Music Practice & Play-Along',
    operatingSystem: 'Web browser (Chrome, Safari, Firefox, Edge)',
    browserRequirements: 'Requires JavaScript and microphone access for the Listening Band features.',
    description:
      'Browser-based interactive jazz play-along app with a real-time listening band that responds to your dynamics, phrasing and note density, plus trading 4s and 8s with responsive drummer avatars.',
    featureList: [
      'Real-Time Listening Band (L0–L4) driven by microphone input',
      'Interactive trading of 4s and 8s with drummer avatars',
      'Two-hand piano comping with voice-leading connectors',
      'Authentic Latin and Bossa clave and montuno voicings',
      'Instant text-to-chart editing',
      'Artifact-free transposition',
      '1,000+ catalog standards',
    ],
    sameAs: [topics.product.youtubeChannel],
  };
}

export function articleSchema(post: BlogPost) {
  const { frontmatter: fm } = post;
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: fm.title,
    description: fm.description,
    datePublished: fm.publishDate,
    dateModified: fm.publishDate,
    author: { '@type': 'Organization', name: fm.author, url: SITE_URL },
    publisher: {
      '@type': 'Organization',
      name: 'Jam-a-Lot',
      url: SITE_URL,
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}${fm.canonicalPath}` },
    keywords: [fm.primaryKeyword, ...fm.secondaryKeywords].join(', '),
    wordCount: post.actualWordCount,
  };
}

export function faqSchema(post: BlogPost) {
  if (!post.frontmatter.faq.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: post.frontmatter.faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

/** Assembles every schema block a post declares in its frontmatter. */
export function schemasForPost(post: BlogPost, topics: TopicsFile): object[] {
  const wanted = new Set(post.frontmatter.schemaTypes);
  const out: object[] = [];
  if (wanted.has('Article')) out.push(articleSchema(post));
  if (wanted.has('FAQPage')) {
    const faq = faqSchema(post);
    if (faq) out.push(faq);
  }
  if (wanted.has('SoftwareApplication')) out.push(softwareApplicationSchema(topics));
  return out;
}

/* ------------------------------------------------------------- audit rules */

export interface SeoIssue {
  severity: 'error' | 'warning';
  field: string;
  message: string;
}

/**
 * Collapses punctuation and casing so keyword matching survives the way real
 * prose renders a term — hyphens, possessives, and surrounding markup.
 */
export function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * On-page checks run against every post and surfaced in the dashboard, so a
 * regression in generated content is visible without reading 15 markdown files.
 */
export function auditPost(post: BlogPost): SeoIssue[] {
  const issues: SeoIssue[] = [];
  const fm = post.frontmatter;
  const body = post.body;

  if (!fm.metaTitle) {
    issues.push({ severity: 'error', field: 'metaTitle', message: 'Missing meta title.' });
  } else if (fm.metaTitle.length > 60) {
    issues.push({
      severity: 'warning',
      field: 'metaTitle',
      message: `Meta title is ${fm.metaTitle.length} chars; Google truncates around 60.`,
    });
  }

  if (!fm.description) {
    issues.push({ severity: 'error', field: 'description', message: 'Missing meta description.' });
  } else if (fm.description.length < 120 || fm.description.length > 165) {
    issues.push({
      severity: 'warning',
      field: 'description',
      message: `Meta description is ${fm.description.length} chars; aim for 150–160.`,
    });
  }

  if (post.actualWordCount < 1200) {
    issues.push({
      severity: 'error',
      field: 'wordCount',
      message: `Body is ${post.actualWordCount} words; target is 1,200+.`,
    });
  }

  // Frontmatter word counts are self-reported by the generator; flag drift so a
  // stale number never gets trusted in reporting.
  if (fm.wordCount && Math.abs(fm.wordCount - post.actualWordCount) / post.actualWordCount > 0.15) {
    issues.push({
      severity: 'warning',
      field: 'wordCount',
      message: `Declared ${fm.wordCount} words but body measures ${post.actualWordCount}.`,
    });
  }

  const h1s = body.match(/^# .+$/gm) ?? [];
  if (h1s.length !== 1) {
    issues.push({
      severity: h1s.length === 0 ? 'error' : 'warning',
      field: 'headings',
      message: `Found ${h1s.length} H1 headings; there should be exactly 1.`,
    });
  }

  if ((body.match(/^## .+$/gm) ?? []).length < 3) {
    issues.push({ severity: 'warning', field: 'headings', message: 'Fewer than 3 H2 sections.' });
  }

  const kw = normalizeForMatch(fm.primaryKeyword);
  if (kw) {
    // Match on normalized text so "Band-in-a-Box web alternative" satisfies the
    // keyword "band in a box web alternative". Natural prose rarely reproduces
    // a keyword verbatim, and search engines do not require it to.
    const firstChunk = normalizeForMatch(body.slice(0, 900));
    const kwTokens = kw.split(' ');
    const phrasePresent = firstChunk.includes(kw);
    const allTokensPresent = kwTokens.every((t) => firstChunk.includes(t));

    if (!phrasePresent && !allTokensPresent) {
      issues.push({
        severity: 'warning',
        field: 'primaryKeyword',
        message: 'Primary keyword does not appear in the opening ~100 words.',
      });
    }

    const normalizedBody = normalizeForMatch(body);
    const occurrences = normalizedBody.split(kw).length - 1;
    const density = post.actualWordCount ? (occurrences * kwTokens.length) / post.actualWordCount : 0;
    if (density > 0.03) {
      issues.push({
        severity: 'warning',
        field: 'primaryKeyword',
        message: `Keyword density ~${(density * 100).toFixed(1)}% looks like stuffing.`,
      });
    }
  }

  if (!fm.faq.length) {
    issues.push({ severity: 'warning', field: 'faq', message: 'No FAQ entries — losing FAQPage rich results.' });
  }

  if (!body.includes('jamalong.vercel.app')) {
    issues.push({ severity: 'error', field: 'links', message: 'No link back to the app.' });
  }

  const internal = body.match(/\]\(\/blog\/[a-z0-9-]+\)/g) ?? [];
  if (internal.length < 3) {
    issues.push({
      severity: 'warning',
      field: 'internalLinks',
      message: `Only ${internal.length} internal blog links; target 3+.`,
    });
  }

  if (!/\{\{youtube:[a-z0-9-]+\}\}/.test(body)) {
    issues.push({ severity: 'warning', field: 'video', message: 'No embedded video token.' });
  }

  return issues;
}
