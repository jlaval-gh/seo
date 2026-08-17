import { NextResponse } from 'next/server';
import { generateImage, type GenerateImageParams } from '@/lib/nano-banana';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/images/generate
 *
 * Generates one thumbnail. Always returns 200 with a result body — the client
 * distinguishes live from mock via `mode`, and hard failures via `ok`, so a
 * single bad prompt never surfaces as an unhandled fetch error in the studio.
 */
export async function POST(request: Request) {
  let body: Partial<GenerateImageParams>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.topicSlug || typeof body.topicSlug !== 'string') {
    return NextResponse.json({ ok: false, error: 'topicSlug is required.' }, { status: 400 });
  }
  if (!body.prompt || typeof body.prompt !== 'string') {
    return NextResponse.json({ ok: false, error: 'prompt is required.' }, { status: 400 });
  }
  // topicSlug becomes part of a filename — reject anything that could escape
  // the generated assets directory.
  if (!/^[a-z0-9-]+$/.test(body.topicSlug)) {
    return NextResponse.json(
      { ok: false, error: 'topicSlug must be lowercase alphanumeric with hyphens only.' },
      { status: 400 },
    );
  }

  const result = await generateImage({
    topicSlug: body.topicSlug,
    prompt: body.prompt,
    negativePrompt: body.negativePrompt,
    captionText: body.captionText,
    badgeText: body.badgeText,
    secondaryText: body.secondaryText,
    palette: body.palette,
    aspectRatio: body.aspectRatio === '9:16' ? '9:16' : '16:9',
    seed: typeof body.seed === 'number' ? body.seed : undefined,
  });

  return NextResponse.json(result);
}
