import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import type {
  BlogPost,
  ContentBundle,
  Keyword,
  KeywordsFile,
  SocialFile,
  ThumbnailsFile,
  Topic,
  TopicRollup,
  TopicsFile,
  VideosFile,
} from './types';

export const CONTENT_DIR = path.join(process.cwd(), 'content');
export const BLOG_DIR = path.join(CONTENT_DIR, 'blog');

/**
 * Content is produced by generation agents and can legitimately be missing or
 * partially written while a run is in flight. Every loader degrades to null
 * rather than throwing, so the dashboard renders an honest "not generated yet"
 * state instead of a 500.
 */
function readJson<T>(file: string): T | null {
  const full = path.join(CONTENT_DIR, file);
  try {
    if (!fs.existsSync(full)) return null;
    const raw = fs.readFileSync(full, 'utf8');
    if (!raw.trim()) return null;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`[content] failed to load ${file}:`, (err as Error).message);
    return null;
  }
}

export function loadTopics(): TopicsFile {
  const data = readJson<TopicsFile>('topics.json');
  if (!data) {
    throw new Error(
      'content/topics.json is required and could not be read. It is the spine every other asset keys off.',
    );
  }
  return data;
}

export function loadKeywords(): KeywordsFile | null {
  return readJson<KeywordsFile>('keywords.json');
}

export function loadVideos(): VideosFile | null {
  return readJson<VideosFile>('videos.json');
}

export function loadSocial(): SocialFile | null {
  return readJson<SocialFile>('social.json');
}

export function loadThumbnails(): ThumbnailsFile | null {
  return readJson<ThumbnailsFile>('thumbnails.json');
}

/**
 * Maps a topic slug to a real YouTube video ID. Populated by hand as videos go
 * live; until then {{youtube:slug}} tokens render as an unpublished placeholder.
 */
export function loadVideoIdMap(): Record<string, string> {
  return readJson<Record<string, string>>('video-ids.json') ?? {};
}

const WORD_RE = /[A-Za-z0-9'’-]+/g;

export function countWords(text: string): number {
  return (text.match(WORD_RE) ?? []).length;
}

/**
 * Replaces {{youtube:<slug>}} tokens with a responsive embed when a real video
 * ID is known, and with a labelled placeholder when it is not. Runs before
 * markdown rendering so the emitted HTML survives the markdown pass intact.
 */
function replaceYoutubeTokens(markdown: string, idMap: Record<string, string>): string {
  return markdown.replace(/\{\{youtube:([a-z0-9-]+)\}\}/gi, (_match, slug: string) => {
    const id = idMap[slug];
    if (!id) {
      return `<div class="yt-placeholder" data-slug="${slug}">Video not yet published — <code>${slug}</code>. Add its ID to <code>content/video-ids.json</code> to embed.</div>`;
    }
    return `<div class="yt-embed"><iframe src="https://www.youtube.com/embed/${id}" title="${slug}" loading="lazy" allowfullscreen></iframe></div>`;
  });
}

function normalizeFrontmatter(data: Record<string, unknown>, slug: string) {
  const asArray = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
  return {
    title: String(data.title ?? slug),
    slug: String(data.slug ?? slug),
    metaTitle: String(data.metaTitle ?? data.title ?? slug),
    description: String(data.description ?? ''),
    topicSlug: String(data.topicSlug ?? slug),
    primaryKeyword: String(data.primaryKeyword ?? ''),
    secondaryKeywords: asArray(data.secondaryKeywords),
    intent: (data.intent as BlogPost['frontmatter']['intent']) ?? 'utility',
    pageType: String(data.pageType ?? 'article'),
    publishDate: String(data.publishDate ?? ''),
    author: String(data.author ?? 'Jam-a-Lot'),
    readingTimeMinutes: Number(data.readingTimeMinutes ?? 0),
    wordCount: Number(data.wordCount ?? 0),
    youtubeVideoSlug: String(data.youtubeVideoSlug ?? slug),
    canonicalPath: String(data.canonicalPath ?? `/blog/${slug}`),
    schemaTypes: asArray(data.schemaTypes),
    faq: Array.isArray(data.faq)
      ? (data.faq as Record<string, unknown>[]).map((f) => ({
          q: String(f.q ?? ''),
          a: String(f.a ?? ''),
        }))
      : [],
    internalLinks: Array.isArray(data.internalLinks)
      ? (data.internalLinks as Record<string, unknown>[]).map((l) => ({
          slug: String(l.slug ?? ''),
          anchor: String(l.anchor ?? ''),
        }))
      : [],
  };
}

export function loadPosts(): BlogPost[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  const idMap = loadVideoIdMap();

  const files = fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort();

  const posts: BlogPost[] = [];
  for (const file of files) {
    const slug = file.replace(/\.md$/, '');
    try {
      const raw = fs.readFileSync(path.join(BLOG_DIR, file), 'utf8');
      const parsed = matter(raw);
      const frontmatter = normalizeFrontmatter(parsed.data as Record<string, unknown>, slug);
      const body = parsed.content;
      const html = marked.parse(replaceYoutubeTokens(body, idMap), {
        async: false,
        gfm: true,
      }) as string;
      posts.push({
        frontmatter,
        body,
        html,
        actualWordCount: countWords(body),
      });
    } catch (err) {
      console.error(`[content] failed to parse blog/${file}:`, (err as Error).message);
    }
  }
  return posts;
}

export function loadBundle(): ContentBundle {
  return {
    topics: loadTopics(),
    keywords: loadKeywords(),
    videos: loadVideos(),
    social: loadSocial(),
    thumbnails: loadThumbnails(),
    posts: loadPosts(),
  };
}

/** Flattens every keyword across every cluster. */
export function allKeywords(bundle: ContentBundle): Keyword[] {
  return (bundle.keywords?.clusters ?? []).flatMap((c) => c.keywords);
}

/**
 * Joins each topic to the assets generated for it. This is the core view model
 * for the dashboard and drives the coverage matrix on the home page.
 */
export function buildRollups(bundle: ContentBundle): TopicRollup[] {
  const videoBySlug = new Map((bundle.videos?.videos ?? []).map((v) => [v.topicSlug, v]));
  const socialBySlug = new Map((bundle.social?.packs ?? []).map((p) => [p.topicSlug, p]));
  const thumbBySlug = new Map((bundle.thumbnails?.prompts ?? []).map((t) => [t.topicSlug, t]));
  const postBySlug = new Map(bundle.posts.map((p) => [p.frontmatter.topicSlug, p]));

  const keywordsBySlug = new Map<string, Keyword[]>();
  for (const kw of allKeywords(bundle)) {
    if (!kw.mappedTopicSlug) continue;
    const list = keywordsBySlug.get(kw.mappedTopicSlug) ?? [];
    list.push(kw);
    keywordsBySlug.set(kw.mappedTopicSlug, list);
  }

  return bundle.topics.topics.map((topic: Topic) => {
    const video = videoBySlug.get(topic.slug) ?? null;
    const social = socialBySlug.get(topic.slug) ?? null;
    const thumbnail = thumbBySlug.get(topic.slug) ?? null;
    const post = postBySlug.get(topic.slug) ?? null;
    return {
      topic,
      video,
      social,
      thumbnail,
      post,
      keywords: keywordsBySlug.get(topic.slug) ?? [],
      coverage: {
        video: video !== null,
        social: social !== null,
        thumbnail: thumbnail !== null,
        post: post !== null,
      },
    };
  });
}

export function getRollup(slug: string): TopicRollup | null {
  return buildRollups(loadBundle()).find((r) => r.topic.slug === slug) ?? null;
}

export function getPost(slug: string): BlogPost | null {
  return loadPosts().find((p) => p.frontmatter.slug === slug) ?? null;
}
