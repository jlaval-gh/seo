import { loadBundle, loadTopics } from '@/lib/content';
import { hasApiKey, getModel } from '@/lib/nano-banana';
import { EmptyState } from '@/components/ui';
import { ThumbnailStudio } from './ThumbnailStudio';

export const dynamic = 'force-dynamic';

export default function ThumbnailsPage() {
  const bundle = loadBundle();
  const thumbs = bundle.thumbnails;

  if (!thumbs) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-slate-100">Thumbnail studio</h1>
        <EmptyState what="thumbnail prompts" hint="Run the image prompt agent to populate content/thumbnails.json." />
      </div>
    );
  }

  const titleBySlug = Object.fromEntries(loadTopics().topics.map((t) => [t.slug, t.workingTitle]));

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">Thumbnail studio</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
          {thumbs.prompts.length} prompts across {thumbs.templates.length} templates. Refine a prompt and
          re-generate against the Nano Banana endpoint, or copy the self-contained Gemini prompt from any
          topic (below the prompt editor) to generate it for free in the Gemini app instead.
        </p>
      </section>

      <section
        className={`card ${hasApiKey() ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-amber-500/30 bg-amber-500/5'}`}
      >
        <h3
          className={`text-sm font-bold uppercase tracking-wide ${hasApiKey() ? 'text-emerald-300' : 'text-amber-300'}`}
        >
          {hasApiKey() ? 'Live generation enabled' : 'Mock mode — no API key configured'}
        </h3>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-300">
          {hasApiKey() ? (
            <>
              <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-xs">NANO_BANANA_API_KEY</code> is
              set. Requests go to model{' '}
              <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-xs">{getModel()}</code>. If a call
              fails after three attempts the studio falls back to a layout mock rather than erroring out.
            </>
          ) : (
            <>
              <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-xs">NANO_BANANA_API_KEY</code> is
              not set, so generation renders a deterministic SVG layout mock and logs the full prompt parameter
              set to <code className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-xs">public/generated/prompt-log.jsonl</code>.
              The mock reproduces the real composition — A/B split, caption band, branding badge — so framing and
              caption length can be judged now and the switch to live generation is a pure config change.
            </>
          )}
        </p>
      </section>

      <section className="card">
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-400">Design system</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="label">Palette</div>
            {Object.entries(thumbs.designSystem.palette).map(([name, colors]) => (
              <div key={name} className="mb-2 flex items-center gap-2">
                <span className="w-20 shrink-0 text-xs text-slate-500">{name}</span>
                <div className="flex gap-1">
                  {colors.map((c) => (
                    <span
                      key={c}
                      title={c}
                      className="h-6 w-6 rounded border border-ink-600"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div>
            <div className="label">Layout rules</div>
            <ul className="space-y-1 text-xs leading-5 text-slate-400">
              {thumbs.designSystem.layoutRules.slice(0, 6).map((r, i) => (
                <li key={i}>· {r}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-4 border-t border-ink-700 pt-3">
          <div className="label">Casting policy</div>
          <p className="text-xs leading-6 text-slate-400">{thumbs.designSystem.diversityPolicy}</p>
        </div>
      </section>

      <ThumbnailStudio
        prompts={thumbs.prompts}
        templates={thumbs.templates}
        titleBySlug={titleBySlug}
        liveMode={hasApiKey()}
        designSystem={thumbs.designSystem}
      />
    </div>
  );
}
