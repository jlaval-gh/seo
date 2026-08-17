# Jam-a-Lot — SEO & Content Production Engine

An end-to-end content production system for [Jam-a-Lot](https://jamalong.vercel.app/), the
browser-based interactive jazz play-along app. It holds the generated content corpus —
keyword research, YouTube video packages, multi-platform social copy, thumbnail prompts and
long-form blog posts — and a Next.js dashboard for browsing, filtering, editing, generating
thumbnails and exporting it all.

---

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

No environment configuration is required. Without an API key the Thumbnail Studio renders
deterministic layout mocks instead of calling an image model, so every screen is usable
immediately.

```bash
npm run build            # production build
npm test                 # 87 tests
npm run typecheck        # tsc --noEmit
npm run validate:content # coverage + on-page SEO audit; exits non-zero on errors
```

---

## How it fits together

Everything keys off a single spine file, `content/topics.json`. It defines 24 topics, each
with a `slug`, search `intent`, `primaryKeyword` and `format`. Every other asset references
a topic by that slug, which is what lets the dashboard join a keyword, a video package, a
social pack, a thumbnail prompt and a blog post into one view — and what lets the coverage
matrix show, at a glance, which topics are incompletely produced.

```
content/topics.json ──┬── keywords.json      research, clusters, gaps, competitors
                      ├── videos.json        one production package per topic
                      ├── social.json        community / short-form / forum copy per topic
                      ├── thumbnails.json    image prompts + design system
                      ├── video-ids.json     topic slug → real YouTube ID (fill in as you publish)
                      └── blog/*.md          long-form posts with SEO frontmatter
```

Renaming a slug in `topics.json` orphans every dependent asset. The test suite catches this:
`tests/assets.test.ts` asserts that no asset references a slug outside the spine.

### Coverage scoping

Video packages, social packs and thumbnail prompts cover all 24 topics. Blog posts cover 15.
That is a deliberate scope, not an unfinished run: each topic carries a `blogPlanned` flag, and
the nine topics set to `false` are short-form video and social plays (a 40-second Shorts demo of
motif catching, the transposition demo, the free-tier pitch) where a 1,200-word article would be
padding rather than content. The coverage report scopes the blog denominator accordingly, and the
dashboard renders those as a dash rather than a gap. Flip `blogPlanned` to `true` on any of them
and it immediately shows as outstanding work.

---

## The dashboard

| Route | What it does |
|---|---|
| `/` | Coverage matrix across all 24 topics, intent mix, outstanding work |
| `/keywords` | Filterable keyword explorer, pain points, content gaps, competitive map |
| `/videos` | Video packages: titles, descriptions, storyboards, scripts — all copyable |
| `/social` | Community posts, short-form scripts per platform, forum outreach with disclosures |
| `/blog` | Post index with a live on-page SEO audit per post |
| `/blog/[slug]` | Rendered post with JSON-LD, meta preview and audit sidebar |
| `/topics/[slug]` | Every asset produced for one topic, side by side |
| `/thumbnails` | Thumbnail Studio — preview, refine prompts, regenerate, export |
| `/export` | One-click bundles as zip |

### API

| Endpoint | Purpose |
|---|---|
| `GET /api/content` | The whole corpus as one JSON document |
| `GET /api/content?view=summary` | Counts, coverage and audit status — useful for CI |
| `GET /api/export?scope=all` | Zip bundle (`all`, `blog`, `videos`, `social`, `thumbnails`, `keywords`) |
| `GET /api/export/post/<slug>` | One post as raw markdown |
| `POST /api/images/generate` | Generate a single thumbnail |

---

## Thumbnail generation

`lib/nano-banana.ts` talks to the Nano Banana (Gemini) image model via the Generative
Language `generateContent` protocol. Behaviour depends on configuration:

**Without `NANO_BANANA_API_KEY`** — the client renders a deterministic SVG mock reproducing
the real composition (cold mechanical A-side, warm live-trio B-side, caption band, branding
badge) and appends the full prompt parameter set to `public/generated/prompt-log.jsonl`.
This is a layout proof, not art: it exists so caption length, badge placement and safe
margins can be judged before spending a single API call.

**With a key** — requests go to the live model with bounded retry (3 attempts, exponential
backoff). If all attempts fail it falls back to a mock rather than throwing, so one bad
prompt cannot take down a batch run.

`generateImage` never throws; every failure path resolves to a result object carrying
`ok`, `mode`, `error` and `note`.

```bash
npx tsx scripts/generate-thumbnails.ts                  # all 24 prompts
npx tsx scripts/generate-thumbnails.ts motif-catching   # just one
```

Configuration lives in `.env.example` — copy it to `.env.local`. `NANO_BANANA_MODEL`,
`NANO_BANANA_BASE_URL` and `NANO_BANANA_TIMEOUT_MS` let you point at a compatible gateway
without touching code.

---

## Embedding real videos

Blog posts contain `{{youtube:<topic-slug>}}` tokens. Until a slug has an ID in
`content/video-ids.json`, the token renders as a labelled placeholder. Fill in the ID as
each video goes live and the embed appears — no post edits needed.

---

## Content quality gates

Generated content is checked rather than trusted. `lib/seo.ts` runs an audit against every
post on load, surfaced in the dashboard and enforced in tests:

- meta title ≤ 60 chars, meta description 150–160
- body ≥ 1,200 words, measured from the actual body rather than the declared frontmatter
  (drift between the two is flagged)
- exactly one H1, at least three H2s
- primary keyword present in the opening ~100 words; density above 3% flagged as stuffing
- at least one link to the app and three internal blog links
- FAQ entries present, video token present

`tests/assets.test.ts` adds integrity gates across the corpus: full topic coverage, aspect
ratios matching format, distinct short-form scripts per platform, and a check that no
generated copy contains dollar figures — those would be unverifiable claims about real
competitors.

---

## Editorial standards baked into the content

Three constraints were applied throughout generation and are enforced where testable:

**Keyword figures are estimates, not measurements.** No paid keyword tool was available.
Every keyword carries a `confidence` level and a `method` string describing how the estimate
was derived, and `keywords.json` opens with a `methodology.dataLimitations` statement. The
dashboard repeats that caveat on the overview and search-crawler pages. Treat the numbers as
a prioritisation aid, never as forecasts. A test asserts every keyword is labelled.

**Forum outreach discloses affiliation.** Every post in `social.json` carries an explicit
`disclosure` naming Jam-a-Lot, plus the venue's self-promotion rules and posting hygiene
notes. No post is written to pose as an unaffiliated user who happened to discover the
product. A test asserts the disclosure exists and names the product on every single post.

**Competitor comparisons are fair.** The comparison posts give iReal Pro, Band-in-a-Box and
stem-based play-alongs a genuine "where it wins" section, and describe their limitations as
design tradeoffs rather than defects. No pricing, version numbers, user counts, awards or
benchmark data are stated anywhere, because none of it could be verified.

---

## Project layout

```
app/            Next.js App Router pages and API routes
components/     Shared UI (nav, chips, stats, copy/download buttons)
lib/
  types.ts      Content contracts — the single source of truth for all shapes
  content.ts    Loaders; degrade to null rather than throwing on missing files
  nano-banana.ts Image client with mock failover and prompt logging
  seo.ts        JSON-LD builders and the on-page audit rules
  export.ts     Zip bundle assembly, CSV and report generation
content/        The generated corpus (see spine diagram above)
scripts/        validate-content.ts, generate-thumbnails.ts
tests/          Vitest suites
public/generated/ Rendered thumbnails and prompt-log.jsonl (gitignored)
```

Content loaders return `null` for missing or malformed files rather than throwing, so a
partially complete generation run renders an honest "not generated yet" state instead of a
500. The one exception is `topics.json`, which is required — it is the spine.

---

## Tech

Next.js 14 (App Router) · React 18 · TypeScript (strict) · Tailwind CSS 3 · Vitest ·
gray-matter · marked · JSZip
