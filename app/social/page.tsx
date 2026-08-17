import { loadBundle, loadTopics } from '@/lib/content';
import { EmptyState } from '@/components/ui';
import { SocialBrowser } from './SocialBrowser';

export const dynamic = 'force-dynamic';

export default function SocialPage() {
  const bundle = loadBundle();
  const social = bundle.social;

  if (!social) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-slate-100">Social distribution</h1>
        <EmptyState what="social packs" hint="Run the distribution agent to populate content/social.json." />
      </div>
    );
  }

  const titleBySlug = Object.fromEntries(loadTopics().topics.map((t) => [t.slug, t.workingTitle]));

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">Social distribution</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">{social.voiceGuide.tone}</p>
      </section>

      <section className="card border-amber-500/30 bg-amber-500/5">
        <h3 className="text-sm font-bold uppercase tracking-wide text-amber-300">Disclosure policy</h3>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-300">{social.voiceGuide.disclosurePolicy}</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <div className="label">Do</div>
            <ul className="space-y-1 text-xs text-slate-400">
              {social.voiceGuide.doList.map((d, i) => (
                <li key={i}>· {d}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="label">Don&apos;t</div>
            <ul className="space-y-1 text-xs text-slate-400">
              {social.voiceGuide.dontList.map((d, i) => (
                <li key={i}>· {d}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <SocialBrowser packs={social.packs} titleBySlug={titleBySlug} />
    </div>
  );
}
