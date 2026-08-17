/**
 * Standalone content validator: `npm run validate:content`
 *
 * Reports coverage, on-page SEO issues and cross-asset consistency without
 * booting Next.js. Exits non-zero when any error-severity issue is found, so
 * it can gate a deploy.
 */
import { allKeywords, buildRollups, loadBundle } from '../lib/content';
import { buildCoverageReport } from '../lib/export';
import { auditPost } from '../lib/seo';

const RESET = '\x1b[0m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const GREEN = '\x1b[32m';
const DIM = '\x1b[2m';
const BOLD = '\x1b[1m';

function heading(text: string): void {
  console.log(`\n${BOLD}${text}${RESET}`);
}

function main(): void {
  const bundle = loadBundle();
  const rollups = buildRollups(bundle);
  const coverage = buildCoverageReport(rollups);
  let errors = 0;
  let warnings = 0;

  heading('Coverage');
  console.log(`  Topics            ${coverage.totalTopics}`);
  console.log(`  Fully covered     ${coverage.complete}`);
  for (const [asset, count] of Object.entries(coverage.byAsset)) {
    const expected = coverage.expectedByAsset[asset] ?? coverage.totalTopics;
    const flag = count >= expected ? `${GREEN}✓${RESET}` : `${YELLOW}!${RESET}`;
    const scoped = expected !== coverage.totalTopics ? ` ${DIM}(scoped)${RESET}` : '';
    console.log(`  ${asset.padEnd(17)} ${count}/${expected} ${flag}${scoped}`);
    if (count < expected) warnings += 1;
  }
  if (coverage.blogOutOfScope.length) {
    console.log(
      `  ${DIM}${coverage.blogOutOfScope.length} topics intentionally have no blog post (short-form plays)${RESET}`,
    );
  }

  if (coverage.missing.length) {
    heading('Incomplete topics');
    for (const m of coverage.missing) {
      console.log(`  ${DIM}${m.slug}${RESET} — missing ${m.missing.join(', ')}`);
    }
  }

  heading('Blog posts');
  const totalWords = bundle.posts.reduce((s, p) => s + p.actualWordCount, 0);
  console.log(`  ${bundle.posts.length} posts, ${totalWords.toLocaleString()} words total`);
  for (const post of bundle.posts) {
    const issues = auditPost(post);
    const errs = issues.filter((i) => i.severity === 'error');
    const warns = issues.filter((i) => i.severity === 'warning');
    errors += errs.length;
    warnings += warns.length;

    const status = errs.length ? `${RED}✗${RESET}` : warns.length ? `${YELLOW}!${RESET}` : `${GREEN}✓${RESET}`;
    console.log(
      `  ${status} ${post.frontmatter.slug.padEnd(34)} ${String(post.actualWordCount).padStart(5)} words`,
    );
    for (const i of issues) {
      const color = i.severity === 'error' ? RED : YELLOW;
      console.log(`      ${color}${i.severity}${RESET} ${DIM}${i.field}${RESET} ${i.message}`);
    }
  }

  heading('Keyword research');
  if (!bundle.keywords) {
    console.log(`  ${YELLOW}!${RESET} not generated`);
    warnings += 1;
  } else {
    const kws = allKeywords(bundle);
    console.log(`  ${bundle.keywords.clusters.length} clusters, ${kws.length} keywords`);
    console.log(`  ${bundle.keywords.painPoints.length} pain points, ${bundle.keywords.gaps.length} gaps`);

    const unlabelled = kws.filter((k) => !k.confidence || !k.method);
    if (unlabelled.length) {
      console.log(`  ${RED}✗${RESET} ${unlabelled.length} keywords missing confidence/method labels`);
      errors += 1;
    } else {
      console.log(`  ${GREEN}✓${RESET} every keyword labelled with confidence and derivation method`);
    }

    const knownSlugs = new Set(bundle.topics.topics.map((t) => t.slug));
    const badMappings = kws.filter((k) => k.mappedTopicSlug && !knownSlugs.has(k.mappedTopicSlug));
    if (badMappings.length) {
      console.log(`  ${RED}✗${RESET} ${badMappings.length} keywords map to unknown topic slugs`);
      errors += 1;
    }

    // Quotes captured from search snippets rather than the source page must be
    // re-checked before they appear in public marketing copy.
    const needsCheck = bundle.keywords.painPoints.filter(
      (p) => p.quoteFidelity && p.quoteFidelity !== 'verbatim',
    );
    if (needsCheck.length) {
      console.log(
        `  ${YELLOW}!${RESET} ${needsCheck.length}/${bundle.keywords.painPoints.length} pain-point quotes are paraphrases — re-verify against the source before quoting publicly`,
      );
      warnings += 1;
    }
  }

  heading('Social outreach integrity');
  if (!bundle.social) {
    console.log(`  ${YELLOW}!${RESET} not generated`);
    warnings += 1;
  } else {
    const forumPosts = bundle.social.packs.flatMap((p) => p.forumPosts);
    const undisclosed = forumPosts.filter((f) => !f.disclosure || f.disclosure.length < 20);
    if (undisclosed.length) {
      console.log(`  ${RED}✗${RESET} ${undisclosed.length} forum posts lack an affiliation disclosure`);
      errors += 1;
    } else {
      console.log(`  ${GREEN}✓${RESET} all ${forumPosts.length} forum posts carry a disclosure`);
    }
  }

  heading('Summary');
  console.log(`  ${errors ? RED : GREEN}${errors} errors${RESET}, ${warnings ? YELLOW : GREEN}${warnings} warnings${RESET}`);

  if (errors) {
    console.log(`\n${RED}Validation failed.${RESET}\n`);
    process.exit(1);
  }
  console.log(`\n${GREEN}Validation passed.${RESET}\n`);
}

main();
