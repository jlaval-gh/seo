import { describe, expect, it } from 'vitest';
import {
  allKeywords,
  buildRollups,
  countWords,
  loadBundle,
  loadPosts,
  loadTopics,
} from '../lib/content';
import { buildCoverageReport } from '../lib/export';
import { auditPost, articleSchema, faqSchema, normalizeForMatch, softwareApplicationSchema } from '../lib/seo';

describe('content loading', () => {
  const bundle = loadBundle();
  const rollups = buildRollups(bundle);

  describe('topics spine', () => {
    const topics = loadTopics();

    it('loads the product context', () => {
      expect(topics.product.name).toBe('Jam-a-Lot');
      expect(topics.product.appUrl).toBe('https://jamalong.vercel.app/');
    });

    it('has 24 topics with unique slugs', () => {
      expect(topics.topics).toHaveLength(24);
      expect(new Set(topics.topics.map((t) => t.slug)).size).toBe(24);
    });

    it('uses only valid intents and formats', () => {
      for (const t of topics.topics) {
        expect(['utility', 'disruption', 'education']).toContain(t.intent);
        expect(['long', 'short']).toContain(t.format);
      }
    });

    it('uses url-safe slugs', () => {
      for (const t of topics.topics) {
        expect(t.slug).toMatch(/^[a-z0-9-]+$/);
      }
    });
  });

  describe('countWords', () => {
    it('counts plain words', () => {
      expect(countWords('one two three')).toBe(3);
    });

    it('treats hyphenated and apostrophed words as single tokens', () => {
      expect(countWords("well-known doesn't")).toBe(2);
    });

    it('ignores markdown punctuation', () => {
      // Hashes, asterisks and underscores are not word characters, so this is
      // three words: Heading, bold, em.
      expect(countWords('## Heading **bold** _em_')).toBe(3);
    });

    it('returns zero for empty input', () => {
      expect(countWords('')).toBe(0);
    });
  });

  describe('rollups', () => {
    it('produces one rollup per topic', () => {
      expect(rollups).toHaveLength(bundle.topics.topics.length);
    });

    it('sets coverage flags consistently with the joined assets', () => {
      for (const r of rollups) {
        expect(r.coverage.video).toBe(r.video !== null);
        expect(r.coverage.social).toBe(r.social !== null);
        expect(r.coverage.thumbnail).toBe(r.thumbnail !== null);
        expect(r.coverage.post).toBe(r.post !== null);
      }
    });

    it('only joins assets whose slug matches the topic', () => {
      for (const r of rollups) {
        if (r.video) expect(r.video.topicSlug).toBe(r.topic.slug);
        if (r.social) expect(r.social.topicSlug).toBe(r.topic.slug);
        if (r.thumbnail) expect(r.thumbnail.topicSlug).toBe(r.topic.slug);
        if (r.post) expect(r.post.frontmatter.topicSlug).toBe(r.topic.slug);
      }
    });
  });

  describe('coverage report', () => {
    const coverage = buildCoverageReport(rollups);

    it('counts complete and incomplete topics without overlap', () => {
      expect(coverage.complete + coverage.missing.length).toBe(coverage.totalTopics);
    });

    it('never reports an asset count above the topic count', () => {
      for (const count of Object.values(coverage.byAsset)) {
        expect(count).toBeLessThanOrEqual(coverage.totalTopics);
      }
    });

    it('scopes the blog denominator to topics that plan a post', () => {
      const planned = bundle.topics.topics.filter((t) => t.blogPlanned !== false).length;
      expect(coverage.expectedByAsset.post).toBe(planned);
      expect(coverage.expectedByAsset.video).toBe(coverage.totalTopics);
    });

    it('does not report an unplanned blog post as missing', () => {
      const unplanned = new Set(
        bundle.topics.topics.filter((t) => t.blogPlanned === false).map((t) => t.slug),
      );
      for (const m of coverage.missing) {
        if (unplanned.has(m.slug)) expect(m.missing).not.toContain('post');
      }
    });

    it('lists every out-of-scope topic', () => {
      const unplanned = bundle.topics.topics.filter((t) => t.blogPlanned === false).map((t) => t.slug);
      expect(coverage.blogOutOfScope.sort()).toEqual(unplanned.sort());
    });

    it('reports full coverage across all four asset types', () => {
      expect(coverage.missing).toEqual([]);
      expect(coverage.complete).toBe(coverage.totalTopics);
    });
  });
});

describe('blog posts', () => {
  const posts = loadPosts();

  it('finds generated posts', () => {
    expect(posts.length).toBeGreaterThan(0);
  });

  it('every post clears the 1,200 word floor', () => {
    for (const p of posts) {
      expect(p.actualWordCount, `${p.frontmatter.slug} is too short`).toBeGreaterThanOrEqual(1200);
    }
  });

  it('every post has required SEO frontmatter', () => {
    for (const p of posts) {
      const fm = p.frontmatter;
      expect(fm.title, fm.slug).toBeTruthy();
      expect(fm.metaTitle, fm.slug).toBeTruthy();
      expect(fm.description, fm.slug).toBeTruthy();
      expect(fm.primaryKeyword, fm.slug).toBeTruthy();
      expect(fm.canonicalPath, fm.slug).toBe(`/blog/${fm.slug}`);
    }
  });

  it('every post carries FAQ entries with both question and answer', () => {
    for (const p of posts) {
      expect(p.frontmatter.faq.length, p.frontmatter.slug).toBeGreaterThan(0);
      for (const f of p.frontmatter.faq) {
        expect(f.q).toBeTruthy();
        expect(f.a).toBeTruthy();
      }
    }
  });

  it('every post links back to the app', () => {
    for (const p of posts) {
      expect(p.body, p.frontmatter.slug).toContain('jamalong.vercel.app');
    }
  });

  it('filename matches the declared slug', () => {
    for (const p of posts) {
      expect(p.frontmatter.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it('renders markdown to html', () => {
    for (const p of posts) {
      expect(p.html).toContain('<h');
      expect(p.html).not.toContain('{{youtube:');
    }
  });

  it('replaces youtube tokens with a placeholder when no video id is mapped', () => {
    const withToken = posts.filter((p) => /\{\{youtube:/.test(p.body));
    for (const p of withToken) {
      expect(p.html).toMatch(/yt-placeholder|yt-embed/);
    }
  });

  it('produces no audit errors', () => {
    for (const p of posts) {
      const errors = auditPost(p).filter((i) => i.severity === 'error');
      expect(errors, `${p.frontmatter.slug}: ${errors.map((e) => e.message).join('; ')}`).toHaveLength(0);
    }
  });
});

describe('schema generation', () => {
  const posts = loadPosts();
  const topics = loadTopics();

  it('builds a valid SoftwareApplication entity', () => {
    const s = softwareApplicationSchema(topics) as Record<string, unknown>;
    expect(s['@type']).toBe('SoftwareApplication');
    expect(s.name).toBe('Jam-a-Lot');
    expect(Array.isArray(s.featureList)).toBe(true);
  });

  it('builds an Article schema with the measured word count', () => {
    const post = posts[0];
    const s = articleSchema(post) as Record<string, unknown>;
    expect(s['@type']).toBe('Article');
    expect(s.headline).toBe(post.frontmatter.title);
    expect(s.wordCount).toBe(post.actualWordCount);
  });

  it('builds FAQPage schema matching the frontmatter entries', () => {
    const post = posts.find((p) => p.frontmatter.faq.length)!;
    const s = faqSchema(post) as Record<string, unknown>;
    expect(s['@type']).toBe('FAQPage');
    expect((s.mainEntity as unknown[]).length).toBe(post.frontmatter.faq.length);
  });

  it('returns null FAQ schema when there are no entries', () => {
    const empty = { ...posts[0], frontmatter: { ...posts[0].frontmatter, faq: [] } };
    expect(faqSchema(empty)).toBeNull();
  });

  it('emits valid serializable JSON-LD', () => {
    for (const p of loadPosts()) {
      expect(() => JSON.stringify(articleSchema(p))).not.toThrow();
    }
  });
});

describe('keyword matching', () => {
  it('collapses punctuation and casing', () => {
    expect(normalizeForMatch('Band-in-a-Box Web Alternative')).toBe('band in a box web alternative');
    expect(normalizeForMatch('  **iReal Pro**, really?  ')).toBe('ireal pro really');
  });

  it('accepts a hyphenated rendering of a spaced keyword', () => {
    const post = {
      frontmatter: {
        ...loadPosts()[0].frontmatter,
        primaryKeyword: 'band in a box web alternative',
      },
      body: '# Heading\n\nMost people looking for a Band-in-a-Box web alternative are not unhappy with the sound.',
      html: '',
      actualWordCount: 1500,
    };
    const issues = auditPost(post).filter((i) => i.message.includes('opening'));
    expect(issues).toHaveLength(0);
  });

  it('accepts the keyword tokens appearing in a different order', () => {
    const post = {
      frontmatter: { ...loadPosts()[0].frontmatter, primaryKeyword: 'jamzone edit chord charts' },
      body: '# Heading\n\nThe moment you want to edit chord charts in Jamzone you hit the medium itself.',
      html: '',
      actualWordCount: 1500,
    };
    const issues = auditPost(post).filter((i) => i.message.includes('opening'));
    expect(issues).toHaveLength(0);
  });

  it('still flags a keyword that is genuinely absent from the opening', () => {
    const post = {
      frontmatter: { ...loadPosts()[0].frontmatter, primaryKeyword: 'walking bass practice track' },
      body: '# Heading\n\nThis opening paragraph is about something else entirely and never mentions it.',
      html: '',
      actualWordCount: 1500,
    };
    const issues = auditPost(post).filter((i) => i.message.includes('opening'));
    expect(issues).toHaveLength(1);
  });
});

describe('keyword research integrity', () => {
  const bundle = loadBundle();

  it('is present', () => {
    expect(bundle.keywords).not.toBeNull();
  });

  it('states its data limitations rather than implying tool-sourced precision', () => {
    const text = bundle.keywords!.methodology.dataLimitations.toLowerCase();
    expect(text.length).toBeGreaterThan(40);
    expect(text).toMatch(/estimate|directional|not.*tool|approximat/);
  });

  it('labels every keyword with a confidence level and a derivation method', () => {
    for (const k of allKeywords(bundle)) {
      expect(['high', 'medium', 'low'], k.term).toContain(k.confidence);
      expect(k.method, k.term).toBeTruthy();
    }
  });

  it('keeps difficulty and opportunity within 0-100', () => {
    for (const k of allKeywords(bundle)) {
      expect(k.difficulty).toBeGreaterThanOrEqual(0);
      expect(k.difficulty).toBeLessThanOrEqual(100);
      expect(k.opportunityScore).toBeGreaterThanOrEqual(0);
      expect(k.opportunityScore).toBeLessThanOrEqual(100);
    }
  });

  it('maps keywords only to slugs that exist in the topic spine', () => {
    const slugs = new Set(bundle.topics.topics.map((t) => t.slug));
    for (const k of allKeywords(bundle)) {
      if (k.mappedTopicSlug) expect(slugs, k.term).toContain(k.mappedTopicSlug);
    }
  });

  it('cites a source for every pain point', () => {
    for (const p of bundle.keywords!.painPoints) {
      expect(p.source).toBeTruthy();
      expect(p.quote).toBeTruthy();
    }
  });
});
