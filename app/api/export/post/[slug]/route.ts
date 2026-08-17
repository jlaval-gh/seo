import { NextResponse } from 'next/server';
import { rawPostMarkdown } from '@/lib/export';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/export/post/<slug> — downloads a single post as raw markdown. */
export async function GET(_request: Request, { params }: { params: { slug: string } }) {
  // The slug is interpolated into a filesystem path; constrain it strictly.
  if (!/^[a-z0-9-]+$/.test(params.slug)) {
    return NextResponse.json({ ok: false, error: 'Invalid slug.' }, { status: 400 });
  }

  const md = rawPostMarkdown(params.slug);
  if (md === null) {
    return NextResponse.json({ ok: false, error: 'Post not found.' }, { status: 404 });
  }

  return new NextResponse(md, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${params.slug}.md"`,
    },
  });
}
