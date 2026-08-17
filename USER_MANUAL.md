# Jam-a-Lot Content Engine — User Manual

This is the internal dashboard for producing and managing the SEO/content corpus for
[Jam-a-Lot](https://jamalong.vercel.app/) (the browser-based jazz play-along app). It is **not**
Jam-a-Lot itself — it's the workshop where keyword research, YouTube video packages, social
copy, thumbnail prompts and blog posts for *marketing* Jam-a-Lot get produced, reviewed, edited
and exported.

This manual exists because the dashboard packs a lot of interlinked screens into a small nav bar
and doesn't explain itself in the UI. Read this once and the rest should click.

---

## 1. The one idea that makes everything else make sense

Every piece of content is tagged with a **topic slug** (e.g. `backing-track-that-listens`,
`ireal-pro-alternative`). There are 24 topics, defined once in `content/topics.json`. Every other
file — the keyword research, the video package, the social pack, the thumbnail prompt, the blog
post — references a topic by that same slug.

That's why the same 24 rows keep reappearing across every screen: the Overview's coverage matrix,
the Topics page, the Thumbnail Studio's sidebar list, the Videos list. **They're all views onto
the same 24 topics**, just showing a different asset type for each. If you're ever confused about
where something "lives," ask: which of the 24 topics is this, and which asset type am I looking
at?

```
content/topics.json ──┬── keywords.json    (research)
                      ├── videos.json      (one video package per topic)
                      ├── social.json      (community/short-form/forum copy per topic)
                      ├── thumbnails.json  (image prompts + design system)
                      ├── video-ids.json   (topic slug → real YouTube ID, once published)
                      └── blog/*.md        (long-form posts, 15 of the 24 topics)
```

Blog posts only cover 15 of the 24 topics — that's intentional (the other 9 are short-form
video/social plays where a full article would be padding), not a gap. The dashboard shows those
as a dash, not a warning.

---

## 2. What's on each screen

### Overview (`/`)
The home page. A **coverage matrix** — one row per topic, one column per asset type (Video /
Social / Thumbnail / Blog) — shows what's been produced and what's missing at a glance. Click
"Open →" on any row to jump to that topic's single-page view (see §2.6). Below the matrix: the
intent mix (how the 24 topics split across "someone wants a practice tool right now" /
"someone's frustrated with a competitor" / "someone wants to learn a technique"), and a permanent
reminder that keyword numbers are estimates, not measurements (see §4).

### Search Crawler (`/keywords`)
Despite the nav label, this is the **keyword research explorer** — search, filter by intent,
filter by cluster, filter by minimum confidence, sort by opportunity score / volume / difficulty.
Every keyword carries a `confidence` (low/medium/high) and a `method` string explaining how the
number was estimated — no paid keyword tool was used, so treat these as a prioritization aid, not
a forecast.

### Videos (`/videos`)
Browse the 24 video packages. Each one has a search-optimized title, three alternate
click-through titles, a full YouTube description with timestamps, an outline with beats, a full
script, and tags. Filter by intent or format (long-form vs. Shorts). Everything has a copy
button — this screen is meant to be pasted straight into YouTube Studio.

### Social (`/social`)
Community posts, platform-specific short-form scripts (TikTok / Reels / Shorts — each one is a
genuinely different script, not the same text three times), and forum/Reddit outreach posts.
**Every forum post carries an explicit disclosure** naming Jam-a-Lot — none of this content is
written to pose as an unaffiliated user. Filter by venue to see outreach posts for a specific
subreddit/forum.

### Blog (`/blog`)
The 15 long-form posts, each with a live on-page SEO audit (meta title/description length, word
count, heading structure, keyword placement, internal links, FAQ presence). Click into a post
(`/blog/[slug]`) to see it rendered with its JSON-LD schema and a meta preview alongside the
audit sidebar. Video tokens (`{{youtube:slug}}`) render as a labeled placeholder until a real
YouTube ID is added to `content/video-ids.json`.

### Topics (`/topics/[slug]`)
Click into any single topic from the Overview matrix and you get every asset produced for it —
video, social, thumbnail, blog post — side by side on one page. This is the fastest way to review
"is this topic done?" without hopping between four different screens.

### Thumbnail Studio (`/thumbnails`)
The most interactive screen — see §3 below, it gets its own section.

### Export (`/export`)
One-click zip downloads: everything, or scoped to just blog / videos / social / thumbnails /
keywords. Also lists the raw JSON API endpoints if you'd rather script against the data than
click through the UI.

---

## 3. Thumbnail Studio, in detail

This screen designs YouTube thumbnails for all 24 topics using a shared **design system**
(palette, typography rules, layout rules, casting policy — shown at the top of the page) plus
per-topic prompts built from one of 7 reusable templates.

**Left panel:** search/filter the 24 prompts, see status dots (● generating, ✓ done, ! error),
and a "Generate all" button for a batch run.

**Main panel**, top to bottom, for whichever prompt is selected:
1. **Preview** — the rendered image (or a "not generated yet" placeholder). Shows whether the
   render was `live` (a real model call) or `mock` (a local layout proof — see below), timing,
   and seed.
2. **Prompt refinement** — edit the caption, badge text, seed, full prompt and negative prompt
   inline. Edits are held in memory per-topic (switching topics doesn't lose your draft); a
   "Reset" button appears once you've changed something. Copy buttons let you grab the raw
   prompt, negative prompt, or the whole record as JSON.
3. **Generate with Gemini instead** — see §3.2, this is the free alternative to API generation.
4. **Casting / palette swatches** and **why it earns the click** — the reasoning behind the shot,
   for editorial review.

### 3.1 Live generation vs. mock mode

Whether "Generate" calls a real image model depends entirely on whether `NANO_BANANA_API_KEY` is
set in `.env.local`:

- **Not set (default):** every "Generate" click renders a deterministic SVG layout mock instead
  of calling an API — same composition, same caption placement, same badge, just not photoreal
  art. This costs nothing and lets you judge caption length and layout before spending a single
  API call. The full prompt parameters are still logged to
  `public/generated/prompt-log.jsonl` every time.
- **Set:** requests go to the live model (Nano Banana / Gemini image model) with automatic retry
  (3 attempts). If all three fail, it silently falls back to the mock rather than erroring the
  whole batch out.

A banner at the top of the page tells you which mode you're in.

### 3.2 The Gemini-copy-paste alternative (no API cost)

If you'd rather not spend Nano Banana API credits, every prompt has a **"Copy self-contained
Gemini prompt"** button (under the prompt editor, in its own card). This copies one block of text
that bundles together:

- the brand style guide (Jam-a-Lot's actual dark-navy/electric-blue look, pulled from the live
  app's own CSS, not an invented color scheme),
- the topic's specific scene description,
- the exact caption / secondary line / badge text to render,
- that topic's palette hex codes,
- the negative prompt (what to avoid),
- the casting/diversity guidance.

Paste that whole block into the Gemini web app or mobile app under your own subscription, and it
will generate the thumbnail without touching this app's API key or its usage costs at all. This
is the recommended path if you don't have `NANO_BANANA_API_KEY` configured or want to avoid
per-image API charges.

### 3.3 The design system

Shown at the top of `/thumbnails`: the shared palette (cold/mechanical side vs. the brand's
electric-blue "alive" side), layout rules, and the casting/diversity policy that's applied
consistently across all 24 prompts (rotating ethnicity and gender across soloist and
rhythm-section roles; instrument assignment is deliberately non-stereotyped). Every template and
prompt draws its colors from the same palette so a viewer scrolling YouTube sees one consistent
brand across all 24 thumbnails.

---

## 4. Editing content

Everything the dashboard shows comes from JSON files (and markdown for blog posts) in
`content/`. There is no database and no in-app "save" — **you edit the files directly**, and the
dashboard reflects whatever is on disk (pages are server-rendered fresh on every request, no
caching to fight with).

A few things worth knowing before you touch `content/*.json`:

- **Renaming a `slug` in `topics.json` orphans every asset that references it.** The test suite
  (`npm test`) catches this — run it after any topic-spine edit.
- Missing files degrade gracefully: the dashboard shows an empty state ("run the agent to
  populate this") rather than crashing, for every file except `topics.json`, which is required.
- `npm run validate:content` runs the full coverage + on-page SEO audit and exits non-zero on
  errors — use it as a pre-flight check before exporting or publishing.
- Keyword numbers, forum disclosures, and competitor comparisons all have explicit editorial
  rules baked in and tested (see `README.md` → "Editorial standards baked into the content" for
  the full list). If you're editing that content by hand, keep those constraints intact —
  the tests will tell you if you break one.

---

## 5. Quick reference

```bash
npm run dev               # start the dashboard at http://localhost:3000
npm test                  # run the test suite (87+ tests, catches broken slugs/coverage)
npm run typecheck         # tsc --noEmit
npm run validate:content  # coverage + on-page SEO audit, exits non-zero on errors
npx tsx scripts/generate-thumbnails.ts                # batch-generate all 24 thumbnails
npx tsx scripts/generate-thumbnails.ts <topic-slug>    # generate just one
```

| Route | What it does |
|---|---|
| `/` | Coverage matrix, intent mix, outstanding work |
| `/keywords` | Keyword research explorer |
| `/videos` | Video packages — titles, descriptions, scripts |
| `/social` | Community posts, short-form scripts, forum outreach |
| `/blog` | Post index with live SEO audit |
| `/blog/[slug]` | One rendered post + audit sidebar |
| `/topics/[slug]` | Every asset for one topic, side by side |
| `/thumbnails` | Thumbnail Studio |
| `/export` | Zip downloads + API reference |

If something looks broken rather than just empty, check the terminal running `npm run dev` first —
content loaders return `null` on malformed JSON rather than throwing, so a typo in a JSON file
usually shows up as a quiet empty state, not an error page.
