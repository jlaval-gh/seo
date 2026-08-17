/**
 * Shared content contracts.
 *
 * These types describe the JSON/markdown produced by the content generation
 * agents in /content. They are the single source of truth for the dashboard,
 * the export pipeline, and the validation script.
 */

export type Intent = 'utility' | 'disruption' | 'education';
export type VideoFormat = 'long' | 'short';

export const INTENTS: Intent[] = ['utility', 'disruption', 'education'];

export const INTENT_LABELS: Record<Intent, string> = {
  utility: 'High-Utility Practice',
  disruption: 'Competitor Disruption',
  education: 'Technique & Educational',
};

/* ------------------------------------------------------------------ topics */

export interface Topic {
  slug: string;
  workingTitle: string;
  intent: Intent;
  primaryKeyword: string;
  format: VideoFormat;
  feature: string;
  priority: number;
  /**
   * Whether this topic is scoped for a long-form blog post. Short-form video
   * and social plays are deliberately excluded — a missing post on one of those
   * is a decision, not outstanding work. Defaults to true when absent.
   */
  blogPlanned?: boolean;
}

export interface TopicsFile {
  product: {
    name: string;
    appUrl: string;
    youtubeChannel: string;
    channelHandle: string;
    demoTunes: string[];
  };
  intents: Record<string, string>;
  topics: Topic[];
}

/* ---------------------------------------------------------------- keywords */

export interface Keyword {
  term: string;
  intent: Intent;
  monthlyVolumeEstimate: number;
  difficulty: number;
  opportunityScore: number;
  confidence: 'high' | 'medium' | 'low';
  /** How the estimate was derived. These are directional, not tool-sourced. */
  method: string;
  serpNotes: string;
  mappedTopicSlug: string | null;
  contentAngle: string;
}

export interface KeywordCluster {
  id: string;
  name: string;
  intent: Intent;
  summary: string;
  topicSlugs: string[];
  keywords: Keyword[];
}

export interface PainPoint {
  quote: string;
  source: string;
  competitor: string;
  jamalotAnswer: string;
  /**
   * How reliable the wording is. Page-level fetching was blocked during
   * research, so some quotes came from search-result snippets rather than the
   * source page. Anything not "verbatim" must be re-checked against the source
   * before being quoted publicly.
   */
  quoteFidelity?: 'verbatim' | 'close-paraphrase' | string;
}

export interface ContentGap {
  title: string;
  rationale: string;
  suggestedFormat: string;
  targetKeywords: string[];
  priority: number;
}

export interface Competitor {
  name: string;
  url: string;
  positioning: string;
  weaknesses: string[];
  keywordsTheyOwn: string[];
  keywordsTheyLeaveOpen: string[];
}

export interface KeywordsFile {
  generatedAt: string;
  methodology: {
    summary: string;
    dataLimitations: string;
    sourcesConsulted: string[];
  };
  clusters: KeywordCluster[];
  painPoints: PainPoint[];
  gaps: ContentGap[];
  competitors: Competitor[];
}

/* ------------------------------------------------------------------ videos */

export interface VideoBeat {
  t: string;
  title: string;
  action: string;
  onScreen: string;
  vo: string;
}

export interface VideoPackage {
  slug: string;
  topicSlug: string;
  format: VideoFormat;
  intent: Intent;
  feature: string;
  priority: number;
  primaryKeyword: string;
  secondaryKeywords: string[];
  titles: { searchExact: string; browseCtr: string[] };
  description: {
    hook: string;
    body: string;
    timestamps: { time: string; label: string }[];
    links: { label: string; url: string }[];
    hashtags: string[];
    full: string;
  };
  outline: { durationTarget: string; beats: VideoBeat[] };
  script: string;
  cta: string;
  tags: string[];
  chapters: { time: string; title: string }[];
}

export interface VideosFile {
  generatedAt: string;
  videos: VideoPackage[];
}

/* ------------------------------------------------------------------ social */

export interface ShortFormScript {
  platform: 'tiktok' | 'reels' | 'shorts';
  hook: string;
  script: string;
  onScreenText: string[];
  caption: string;
  hashtags: string[];
  durationTarget: string;
}

export interface ForumPost {
  venue: string;
  title: string;
  body: string;
  /** Required. Every outreach post self-identifies its affiliation. */
  disclosure: string;
  painPointAddressed: string;
  subredditRules: string;
  postingGuidance: string;
}

export interface SocialPack {
  topicSlug: string;
  youtubeCommunity: {
    post: string;
    poll: { question: string; options: string[] };
    link: string;
  };
  shortForm: ShortFormScript[];
  forumPosts: ForumPost[];
}

export interface SocialFile {
  generatedAt: string;
  voiceGuide: {
    tone: string;
    doList: string[];
    dontList: string[];
    disclosurePolicy: string;
  };
  packs: SocialPack[];
}

/* -------------------------------------------------------------- thumbnails */

export interface ThumbnailPrompt {
  topicSlug: string;
  templateId: string;
  concept: string;
  layout: string;
  prompt: string;
  negativePrompt: string;
  badgeText: string;
  captionText: string;
  secondaryText: string;
  casting: string;
  palette: string[];
  aspectRatio: '16:9' | '9:16';
  seed: number;
  ctrRationale: string;
}

export interface ThumbnailTemplate {
  id: string;
  name: string;
  whenToUse: string;
  layout: string;
  promptSkeleton: string;
  requiredParams: string[];
}

export interface ThumbnailsFile {
  generatedAt: string;
  designSystem: {
    palette: Record<string, string[]>;
    typography: { captionFont: string; badgeFont: string; rules: string[] };
    layoutRules: string[];
    diversityPolicy: string;
  };
  templates: ThumbnailTemplate[];
  prompts: ThumbnailPrompt[];
}

/* -------------------------------------------------------------------- blog */

export interface FaqEntry {
  q: string;
  a: string;
}

export interface BlogFrontmatter {
  title: string;
  slug: string;
  metaTitle: string;
  description: string;
  topicSlug: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  intent: Intent;
  pageType: string;
  publishDate: string;
  author: string;
  readingTimeMinutes: number;
  wordCount: number;
  youtubeVideoSlug: string;
  canonicalPath: string;
  schemaTypes: string[];
  faq: FaqEntry[];
  internalLinks: { slug: string; anchor: string }[];
}

export interface BlogPost {
  frontmatter: BlogFrontmatter;
  /** Raw markdown body with frontmatter stripped. */
  body: string;
  /** Body rendered to HTML, with {{youtube:slug}} tokens replaced. */
  html: string;
  /** Word count computed from the actual body, not the declared frontmatter. */
  actualWordCount: number;
}

/* ------------------------------------------------------- aggregate bundle */

/** Everything the dashboard needs, assembled once per request. */
export interface ContentBundle {
  topics: TopicsFile;
  keywords: KeywordsFile | null;
  videos: VideosFile | null;
  social: SocialFile | null;
  thumbnails: ThumbnailsFile | null;
  posts: BlogPost[];
}

/** A topic joined with every asset produced for it. */
export interface TopicRollup {
  topic: Topic;
  video: VideoPackage | null;
  social: SocialPack | null;
  thumbnail: ThumbnailPrompt | null;
  post: BlogPost | null;
  keywords: Keyword[];
  /** Which asset types exist for this topic. Drives the coverage matrix. */
  coverage: {
    video: boolean;
    social: boolean;
    thumbnail: boolean;
    post: boolean;
  };
}
