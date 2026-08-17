import { describe, expect, it } from 'vitest';
import { loadBundle, loadTopics } from '../lib/content';

/**
 * Completeness and quality gates for the generated asset sets.
 *
 * These assert full coverage of the topic spine. A failure here means a
 * generation run did not finish — which is exactly what we want surfaced,
 * rather than silently shipping a partial content drop.
 */

const topics = loadTopics().topics;
const slugs = topics.map((t) => t.slug);
const bundle = loadBundle();

describe('thumbnail prompts', () => {
  const thumbs = bundle.thumbnails;

  it('is present', () => {
    expect(thumbs).not.toBeNull();
  });

  it('covers every topic exactly once', () => {
    const covered = thumbs!.prompts.map((p) => p.topicSlug);
    expect(new Set(covered).size).toBe(covered.length);
    expect(covered.sort()).toEqual([...slugs].sort());
  });

  it('matches aspect ratio to the topic format', () => {
    const formatBySlug = Object.fromEntries(topics.map((t) => [t.slug, t.format]));
    for (const p of thumbs!.prompts) {
      const expected = formatBySlug[p.topicSlug] === 'short' ? '9:16' : '16:9';
      expect(p.aspectRatio, p.topicSlug).toBe(expected);
    }
  });

  it('references a template that exists', () => {
    const ids = new Set(thumbs!.templates.map((t) => t.id));
    for (const p of thumbs!.prompts) {
      expect(ids, p.topicSlug).toContain(p.templateId);
    }
  });

  it('keeps captions short enough to survive mobile downscaling', () => {
    for (const p of thumbs!.prompts) {
      expect(p.captionText.split(/\s+/).length, p.topicSlug).toBeLessThanOrEqual(5);
    }
  });

  it('carries a substantive prompt and a negative prompt', () => {
    for (const p of thumbs!.prompts) {
      expect(p.prompt.length, p.topicSlug).toBeGreaterThan(200);
      expect(p.negativePrompt, p.topicSlug).toBeTruthy();
    }
  });

  it('brands every thumbnail consistently', () => {
    for (const p of thumbs!.prompts) {
      expect(p.badgeText, p.topicSlug).toContain('JAM-A-LOT');
    }
  });
});

describe('video packages', () => {
  const videos = bundle.videos;

  it('is present', () => {
    expect(videos, 'content/videos.json has not been generated').not.toBeNull();
  });

  it('covers every topic exactly once', () => {
    const covered = videos!.videos.map((v) => v.topicSlug);
    expect(new Set(covered).size).toBe(covered.length);
    expect(covered.sort()).toEqual([...slugs].sort());
  });

  it('offers a search title plus three browse variants', () => {
    for (const v of videos!.videos) {
      expect(v.titles.searchExact, v.slug).toBeTruthy();
      expect(v.titles.browseCtr.length, v.slug).toBeGreaterThanOrEqual(3);
    }
  });

  it('starts every chapter list at 0:00', () => {
    for (const v of videos!.videos) {
      expect(v.description.timestamps.length, v.slug).toBeGreaterThan(0);
      expect(v.description.timestamps[0].time, v.slug).toBe('0:00');
    }
  });

  it('links back to the app in every description', () => {
    for (const v of videos!.videos) {
      expect(v.description.full, v.slug).toContain('jamalong.vercel.app');
    }
  });

  it('scales beat count to the format', () => {
    for (const v of videos!.videos) {
      const beats = v.outline.beats.length;
      if (v.format === 'short') expect(beats, v.slug).toBeGreaterThanOrEqual(4);
      else expect(beats, v.slug).toBeGreaterThanOrEqual(7);
    }
  });

  it('writes a real script, not a stub', () => {
    for (const v of videos!.videos) {
      expect(v.script.length, v.slug).toBeGreaterThan(200);
    }
  });

  it('fills every beat field', () => {
    for (const v of videos!.videos) {
      for (const b of v.outline.beats) {
        expect(b.t, v.slug).toBeTruthy();
        expect(b.title, v.slug).toBeTruthy();
        expect(b.vo, v.slug).toBeTruthy();
      }
    }
  });
});

describe('social packs', () => {
  const social = bundle.social;

  it('is present', () => {
    expect(social, 'content/social.json has not been generated').not.toBeNull();
  });

  it('covers every topic exactly once', () => {
    const covered = social!.packs.map((p) => p.topicSlug);
    expect(new Set(covered).size).toBe(covered.length);
    expect(covered.sort()).toEqual([...slugs].sort());
  });

  it('provides all three short-form platforms per pack', () => {
    for (const p of social!.packs) {
      const platforms = p.shortForm.map((s) => s.platform).sort();
      expect(platforms, p.topicSlug).toEqual(['reels', 'shorts', 'tiktok']);
    }
  });

  it('writes distinct scripts per platform rather than duplicating one', () => {
    for (const p of social!.packs) {
      const scripts = new Set(p.shortForm.map((s) => s.script.trim()));
      expect(scripts.size, `${p.topicSlug} reuses the same script across platforms`).toBe(3);
    }
  });

  it('includes a poll with at least three options', () => {
    for (const p of social!.packs) {
      expect(p.youtubeCommunity.poll.question, p.topicSlug).toBeTruthy();
      expect(p.youtubeCommunity.poll.options.length, p.topicSlug).toBeGreaterThanOrEqual(3);
    }
  });

  it('carries at least two forum posts per pack', () => {
    for (const p of social!.packs) {
      expect(p.forumPosts.length, p.topicSlug).toBeGreaterThanOrEqual(2);
    }
  });

  /**
   * The important one: outreach copy must never pose as an unaffiliated user.
   * Every forum post carries an explicit affiliation disclosure.
   */
  it('discloses affiliation on every single forum post', () => {
    for (const p of social!.packs) {
      for (const f of p.forumPosts) {
        expect(f.disclosure, `${p.topicSlug} / ${f.venue}`).toBeTruthy();
        expect(f.disclosure.length, `${p.topicSlug} / ${f.venue}`).toBeGreaterThan(20);
        expect(
          /jam-a-lot|jamalot|jamalong/i.test(f.disclosure),
          `${p.topicSlug} / ${f.venue}: disclosure must name the product`,
        ).toBe(true);
      }
    }
  });

  it('leads forum posts with value rather than a bare link drop', () => {
    for (const p of social!.packs) {
      for (const f of p.forumPosts) {
        expect(f.body.length, `${p.topicSlug} / ${f.venue}`).toBeGreaterThan(400);
        expect(f.painPointAddressed, `${p.topicSlug} / ${f.venue}`).toBeTruthy();
      }
    }
  });

  it('records venue self-promotion rules and posting hygiene', () => {
    for (const p of social!.packs) {
      for (const f of p.forumPosts) {
        expect(f.subredditRules, `${p.topicSlug} / ${f.venue}`).toBeTruthy();
        expect(f.postingGuidance, `${p.topicSlug} / ${f.venue}`).toBeTruthy();
      }
    }
  });
});

describe('cross-asset consistency', () => {
  it('uses no slug outside the topic spine anywhere', () => {
    const known = new Set(slugs);
    for (const v of bundle.videos?.videos ?? []) expect(known, `video ${v.topicSlug}`).toContain(v.topicSlug);
    for (const p of bundle.social?.packs ?? []) expect(known, `social ${p.topicSlug}`).toContain(p.topicSlug);
    for (const t of bundle.thumbnails?.prompts ?? []) expect(known, `thumb ${t.topicSlug}`).toContain(t.topicSlug);
    for (const p of bundle.posts) expect(known, `post ${p.frontmatter.topicSlug}`).toContain(p.frontmatter.topicSlug);
  });

  it('never invents pricing figures in generated copy', () => {
    // Dollar amounts would be unverifiable claims about real competitors.
    const corpus = [
      JSON.stringify(bundle.videos ?? {}),
      JSON.stringify(bundle.social ?? {}),
      ...bundle.posts.map((p) => p.body),
    ].join(' ');
    const priceClaims = corpus.match(/\$\s?\d+(\.\d{2})?/g) ?? [];
    expect(priceClaims, `found price claims: ${priceClaims.join(', ')}`).toHaveLength(0);
  });
});
