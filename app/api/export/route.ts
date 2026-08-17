import { NextResponse } from 'next/server';
import { buildExportZip, type ExportScope } from '@/lib/export';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SCOPES: ExportScope[] = ['all', 'videos', 'social', 'blog', 'thumbnails', 'keywords'];

/** GET /api/export?scope=all — streams the content bundle as a zip. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const requested = url.searchParams.get('scope') ?? 'all';
  const scope = (SCOPES.includes(requested as ExportScope) ? requested : 'all') as ExportScope;

  try {
    const zip = await buildExportZip(scope);
    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(new Uint8Array(zip), {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="jamalot-content-${scope}-${stamp}.zip"`,
        'Content-Length': String(zip.length),
      },
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: (err as Error).message }, { status: 500 });
  }
}
