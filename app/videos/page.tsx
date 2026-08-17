import { buildRollups, loadBundle } from '@/lib/content';
import { EmptyState } from '@/components/ui';
import { VideoBrowser } from './VideoBrowser';

export const dynamic = 'force-dynamic';

export default function VideosPage() {
  const bundle = loadBundle();
  const rollups = buildRollups(bundle);
  const videos = rollups.filter((r) => r.video).map((r) => r.video!);

  if (!videos.length) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-slate-100">Video packages</h1>
        <EmptyState what="video packages" hint="Run the YouTube production agent to populate content/videos.json." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">Video packages</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
          {videos.length} production-ready packages — titles for both browse and search surfaces, timestamped
          descriptions, beat-by-beat outlines and scripts. Every field is copyable.
        </p>
      </section>
      <VideoBrowser videos={videos} />
    </div>
  );
}
