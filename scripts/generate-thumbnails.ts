/**
 * Batch thumbnail generation: `npx tsx scripts/generate-thumbnails.ts [slug]`
 *
 * Renders every prompt in content/thumbnails.json (or one topic if a slug is
 * given) into public/generated. Works with or without NANO_BANANA_API_KEY —
 * without one it produces layout mocks and logs the prompt parameters.
 */
import { loadThumbnails } from '../lib/content';
import { generateBatch, hasApiKey, getModel } from '../lib/nano-banana';

async function main() {
  const thumbs = loadThumbnails();
  if (!thumbs) {
    console.error('content/thumbnails.json not found.');
    process.exit(1);
  }

  const only = process.argv[2];
  const prompts = only ? thumbs.prompts.filter((p) => p.topicSlug === only) : thumbs.prompts;
  if (!prompts.length) {
    console.error(only ? `No prompt for topic "${only}".` : 'No prompts found.');
    process.exit(1);
  }

  console.log(
    `${hasApiKey() ? `Live generation via ${getModel()}` : 'Mock mode (NANO_BANANA_API_KEY not set)'} — ${prompts.length} prompt(s)\n`,
  );

  const results = await generateBatch(
    prompts.map((p) => ({
      topicSlug: p.topicSlug,
      prompt: p.prompt,
      negativePrompt: p.negativePrompt,
      captionText: p.captionText,
      badgeText: p.badgeText,
      secondaryText: p.secondaryText,
      palette: p.palette,
      aspectRatio: p.aspectRatio,
      seed: p.seed,
    })),
    3,
  );

  for (const r of results) {
    const mark = r.ok ? '✓' : '✗';
    console.log(`  ${mark} ${r.topicSlug.padEnd(34)} ${r.mode.padEnd(5)} ${String(r.durationMs).padStart(5)}ms  ${r.imagePath ?? ''}`);
    if (r.error) console.log(`      ${r.error}`);
  }

  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} succeeded.`);
  if (failed) process.exit(1);
}

main();
