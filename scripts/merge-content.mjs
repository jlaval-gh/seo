/**
 * Merges generated items into a content collection file.
 *
 *   node scripts/merge-content.mjs videos  batch.json
 *   node scripts/merge-content.mjs social  batch.json
 *
 * Items are keyed by topicSlug: an existing entry with the same slug is
 * replaced, a new one is appended, and the result is re-sorted to match the
 * order of content/topics.json so the file stays stable across runs.
 *
 * Written so a generation run can proceed in small batches without ever
 * leaving the target file in a partial or invalid state.
 */
import fs from 'node:fs';
import path from 'node:path';

const COLLECTIONS = {
  videos: { file: 'content/videos.json', key: 'videos' },
  social: { file: 'content/social.json', key: 'packs' },
};

const [, , name, batchPath] = process.argv;
const config = COLLECTIONS[name];

if (!config) {
  console.error(`Unknown collection "${name}". Expected one of: ${Object.keys(COLLECTIONS).join(', ')}`);
  process.exit(1);
}
if (!batchPath || !fs.existsSync(batchPath)) {
  console.error(`Batch file not found: ${batchPath}`);
  process.exit(1);
}

const order = JSON.parse(fs.readFileSync('content/topics.json', 'utf8')).topics.map((t) => t.slug);
const rank = new Map(order.map((slug, i) => [slug, i]));

const target = path.resolve(config.file);
const existing = fs.existsSync(target)
  ? JSON.parse(fs.readFileSync(target, 'utf8'))
  : { generatedAt: new Date().toISOString(), [config.key]: [] };

const incoming = JSON.parse(fs.readFileSync(batchPath, 'utf8'));
const items = Array.isArray(incoming) ? incoming : incoming[config.key];

if (!Array.isArray(items)) {
  console.error('Batch file must be an array, or an object containing the collection array.');
  process.exit(1);
}

const unknown = items.filter((i) => !rank.has(i.topicSlug));
if (unknown.length) {
  console.error(`Batch references slugs not in topics.json: ${unknown.map((u) => u.topicSlug).join(', ')}`);
  process.exit(1);
}

const merged = new Map((existing[config.key] ?? []).map((i) => [i.topicSlug, i]));
for (const item of items) merged.set(item.topicSlug, item);

const sorted = [...merged.values()].sort((a, b) => rank.get(a.topicSlug) - rank.get(b.topicSlug));

// Carry forward any top-level metadata (voiceGuide, methodology, …) untouched.
const output = { ...existing, generatedAt: existing.generatedAt, [config.key]: sorted };
fs.writeFileSync(target, `${JSON.stringify(output, null, 2)}\n`);

console.log(`${config.file}: ${sorted.length}/${order.length} (added or replaced ${items.length})`);
const missing = order.filter((s) => !merged.has(s));
if (missing.length) console.log(`  still missing: ${missing.join(', ')}`);
