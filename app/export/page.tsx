import { buildRollups, loadBundle } from '@/lib/content';
import { buildCoverageReport } from '@/lib/export';
import { SectionTitle, Stat } from '@/components/ui';

export const dynamic = 'force-dynamic';

const SCOPES = [
  {
    scope: 'all',
    label: 'Everything',
    detail: 'JSON, markdown, paste-ready briefs, rendered thumbnails and reports.',
  },
  { scope: 'blog', label: 'Blog posts', detail: 'Markdown with frontmatter, plus the on-page SEO audit.' },
  { scope: 'videos', label: 'Video packages', detail: 'One paste-ready text brief per video, plus videos.json.' },
  { scope: 'social', label: 'Social packs', detail: 'Community posts, short-form scripts and forum outreach.' },
  { scope: 'thumbnails', label: 'Thumbnails', detail: 'Prompt text files and any rendered image assets.' },
  { scope: 'keywords', label: 'Keyword research', detail: 'keywords.json plus a flat CSV for spreadsheets.' },
];

export default function ExportPage() {
  const bundle = loadBundle();
  const rollups = buildRollups(bundle);
  const coverage = buildCoverageReport(rollups);

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">Export</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
          One click produces a zip containing structured JSON, raw markdown, paste-ready briefs and any
          generated image assets — enough for an editor to work from without opening this dashboard.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Topics" value={coverage.totalTopics} />
        <Stat label="Fully covered" value={coverage.complete} tone={coverage.complete === coverage.totalTopics ? 'good' : 'warn'} />
        <Stat label="Blog posts" value={bundle.posts.length} />
        <Stat label="Thumbnail prompts" value={coverage.byAsset.thumbnail} />
      </section>

      <section>
        <SectionTitle sub="Each bundle is generated on request from the current contents of /content.">
          Download bundles
        </SectionTitle>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {SCOPES.map((s) => (
            <div key={s.scope} className="card flex flex-col">
              <h3 className="font-bold text-slate-100">{s.label}</h3>
              <p className="mt-1.5 flex-1 text-xs leading-5 text-slate-400">{s.detail}</p>
              <a className={`btn mt-4 ${s.scope === 'all' ? 'btn-primary' : ''}`} href={`/api/export?scope=${s.scope}`}>
                Download .zip
              </a>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle sub="Machine-readable endpoints for scripting or CI.">API</SectionTitle>
        <div className="card space-y-3 font-mono text-xs">
          {[
            ['GET /api/content', 'the full corpus as one JSON document'],
            ['GET /api/content?view=summary', 'counts, coverage and audit status only'],
            ['GET /api/export?scope=all', 'the zip bundle'],
            ['GET /api/export/post/<slug>', 'one post as raw markdown'],
            ['POST /api/images/generate', 'generate a single thumbnail'],
          ].map(([route, desc]) => (
            <div key={route} className="flex flex-wrap items-baseline gap-3">
              <a href={route.split(' ')[1]} className="text-warm-300 hover:underline">
                {route}
              </a>
              <span className="text-slate-500">{desc}</span>
            </div>
          ))}
        </div>
      </section>

      {coverage.missing.length ? (
        <section className="card border-amber-500/30 bg-amber-500/5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-amber-300">Incomplete topics</h3>
          <p className="mt-1 text-xs text-slate-400">
            These will export with whatever exists; the gaps are listed in reports/coverage.json.
          </p>
          <ul className="mt-3 space-y-1 text-xs">
            {coverage.missing.map((m) => (
              <li key={m.slug} className="text-slate-400">
                <code className="font-mono text-slate-300">{m.slug}</code> — missing {m.missing.join(', ')}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
