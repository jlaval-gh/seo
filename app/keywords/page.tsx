import { loadBundle } from '@/lib/content';
import { EmptyState, SectionTitle } from '@/components/ui';
import { KeywordExplorer } from './KeywordExplorer';

export const dynamic = 'force-dynamic';

export default function KeywordsPage() {
  const bundle = loadBundle();
  const kw = bundle.keywords;

  if (!kw) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-slate-100">Search crawler</h1>
        <EmptyState what="keyword research" hint="Run the SEO intelligence agent to populate content/keywords.json." />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">Search crawler</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">{kw.methodology.summary}</p>
      </section>

      <section className="card border-amber-500/30 bg-amber-500/5">
        <h3 className="text-sm font-bold uppercase tracking-wide text-amber-300">How to read these numbers</h3>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-300">{kw.methodology.dataLimitations}</p>
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-medium text-slate-400 hover:text-slate-200">
            Sources consulted ({kw.methodology.sourcesConsulted.length})
          </summary>
          <ul className="mt-2 space-y-1">
            {kw.methodology.sourcesConsulted.map((s) => (
              <li key={s} className="truncate font-mono text-xs text-slate-500">
                {s}
              </li>
            ))}
          </ul>
        </details>
      </section>

      <KeywordExplorer clusters={kw.clusters} />

      <section>
        <SectionTitle sub="Verbatim frustrations pulled from community research, matched to the feature that answers them.">
          Pain points in the wild
        </SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          {kw.painPoints.map((p, i) => (
            <div key={i} className="card">
              <blockquote className="border-l-2 border-warm-500/50 pl-3 text-sm italic leading-6 text-slate-300">
                “{p.quote}”
              </blockquote>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="chip chip-muted">{p.competitor}</span>
                {p.quoteFidelity ? (
                  <span
                    className={`chip ${p.quoteFidelity === 'verbatim' ? 'chip-utility' : 'chip-disruption'}`}
                    title={
                      p.quoteFidelity === 'verbatim'
                        ? 'Wording returned intact in a search snippet.'
                        : 'Substance is accurate but exact wording needs re-checking against the source before public use.'
                    }
                  >
                    {p.quoteFidelity}
                  </span>
                ) : null}
                <span className="truncate text-slate-500">{p.source}</span>
              </div>
              <p className="mt-3 text-sm text-slate-400">
                <span className="font-semibold text-warm-300">Our answer: </span>
                {p.jamalotAnswer}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle sub="Queries with real demand and no strong incumbent answer.">Content gaps</SectionTitle>
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead className="bg-ink-800 text-left text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3">Gap</th>
                <th className="px-4 py-3">Why it is open</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Targets</th>
                <th className="px-4 py-3">Priority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-700">
              {[...kw.gaps]
                .sort((a, b) => a.priority - b.priority)
                .map((g, i) => (
                  <tr key={i} className="align-top hover:bg-ink-900/60">
                    <td className="px-4 py-3 font-medium text-slate-200">{g.title}</td>
                    <td className="max-w-md px-4 py-3 text-slate-400">{g.rationale}</td>
                    <td className="px-4 py-3">
                      <span className="chip chip-muted">{g.suggestedFormat}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{g.targetKeywords.join(', ')}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-300">P{g.priority}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <SectionTitle sub="Where each incumbent is strong, where it is weak, and what it leaves uncontested.">
          Competitive map
        </SectionTitle>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {kw.competitors.map((c) => (
            <div key={c.name} className="card">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-bold text-slate-100">{c.name}</h3>
                {c.url ? (
                  <a className="text-xs text-warm-300 hover:underline" href={c.url} target="_blank" rel="noreferrer">
                    site ↗
                  </a>
                ) : null}
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-400">{c.positioning}</p>
              <div className="mt-3">
                <div className="label">Weaknesses</div>
                <ul className="space-y-1 text-xs text-slate-400">
                  {c.weaknesses.map((w, i) => (
                    <li key={i}>· {w}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-3">
                <div className="label">Leaves open</div>
                <div className="flex flex-wrap gap-1">
                  {c.keywordsTheyLeaveOpen.map((k) => (
                    <span key={k} className="chip chip-disruption">
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
