import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Nano Banana image generation client.
 *
 * Nano Banana is Google's Gemini image model family; the client speaks the
 * Generative Language `generateContent` protocol and returns inline base64
 * image data. Both the model id and base URL are overridable so the module can
 * be pointed at a compatible gateway without a code change.
 *
 * When NANO_BANANA_API_KEY is absent the client does NOT throw. It renders a
 * deterministic SVG mock that lays out the real composition (A/B split, caption
 * band, branding badge) and logs the full prompt parameter set to disk. That
 * keeps the Thumbnail Studio reviewable end-to-end with no credentials, and
 * makes the eventual switch to live generation a pure config change.
 */

export const GENERATED_DIR = path.join(process.cwd(), 'public', 'generated');
export const PROMPT_LOG = path.join(GENERATED_DIR, 'prompt-log.jsonl');

const DEFAULT_MODEL = 'gemini-2.5-flash-image';
const DEFAULT_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

export interface GenerateImageParams {
  topicSlug: string;
  prompt: string;
  negativePrompt?: string;
  captionText?: string;
  badgeText?: string;
  secondaryText?: string;
  palette?: string[];
  aspectRatio?: '16:9' | '9:16';
  seed?: number;
}

export interface GenerateImageResult {
  ok: boolean;
  /** 'live' when the API produced the image, 'mock' when rendered locally. */
  mode: 'live' | 'mock';
  topicSlug: string;
  /** Web-servable path under /generated, or null on hard failure. */
  imagePath: string | null;
  mimeType: string;
  model: string;
  seed: number;
  /** Populated in mock mode and on error so the UI can explain itself. */
  note?: string;
  error?: string;
  promptHash: string;
  durationMs: number;
}

export function hasApiKey(): boolean {
  return Boolean(process.env.NANO_BANANA_API_KEY?.trim());
}

export function getModel(): string {
  return process.env.NANO_BANANA_MODEL?.trim() || DEFAULT_MODEL;
}

function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

function hashPrompt(params: GenerateImageParams): string {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify([params.prompt, params.negativePrompt, params.seed, params.aspectRatio]))
    .digest('hex')
    .slice(0, 12);
}

/** Deterministic seed so a given prompt reproduces the same mock every time. */
function resolveSeed(params: GenerateImageParams): number {
  if (typeof params.seed === 'number' && Number.isFinite(params.seed)) return params.seed;
  return parseInt(hashPrompt(params).slice(0, 8), 16);
}

export function logPrompt(record: Record<string, unknown>): void {
  try {
    ensureDir(GENERATED_DIR);
    fs.appendFileSync(PROMPT_LOG, `${JSON.stringify({ ts: new Date().toISOString(), ...record })}\n`);
  } catch (err) {
    console.error('[nano-banana] prompt log write failed:', (err as Error).message);
  }
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Wraps text to a max character width so long captions do not overflow. */
function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
    if (lines.length === maxLines) break;
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

/**
 * Renders the channel's A/B split composition as SVG: desaturated mechanical
 * side on the left, warm live-trio side on the right, caption band and brand
 * badge on top. This is a layout proof, not art — it exists so caption length,
 * badge placement and safe margins can be judged before spending API calls.
 */
export function renderMockThumbnail(params: GenerateImageParams): string {
  const seed = resolveSeed(params);
  const portrait = params.aspectRatio === '9:16';
  const w = portrait ? 720 : 1280;
  const h = portrait ? 1280 : 720;
  const mid = w / 2;

  // Defaults mirror the live app's actual CSS custom properties
  // (--bg #14161a, --accent #3b82f6) rather than an invented scheme, so the
  // mock layout reads as the same brand even before a real image is rendered.
  // Palette arrays run cold-to-warm with an occasional white/black accent at
  // the ends, so ignore those and take the first/last of what remains.
  const palette = (params.palette ?? []).filter((c) => !/^#(fff|000|111214)/i.test(c));
  const cold = palette[0] ?? '#22262d';
  const coldDeep = '#14161a';
  const warm = palette[palette.length - 1] ?? '#3b82f6';
  const warmDeep = '#1d4ed8';
  // The badge is a fixed brand pastel rather than a palette slot: prompt
  // palettes are not ordered consistently, and a dark badge defeats its purpose.
  const badgeColor = '#93c5fd';

  // Deterministic pseudo-random from the seed drives the figure placement so a
  // given prompt always renders identically.
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };

  const caption = wrap((params.captionText ?? 'CAPTION').toUpperCase(), portrait ? 14 : 20, 2);
  const captionSize = portrait ? 62 : 76;
  // Caption sits in the lower third with the badge below it; figures are
  // anchored above the band so nothing important is covered by the text.
  const captionY = h * 0.8;
  const figureBaseY = h * 0.54;

  const gridLines: string[] = [];
  for (let i = 1; i < 12; i += 1) {
    const y = (h / 12) * i;
    gridLines.push(`<line x1="0" y1="${y}" x2="${mid}" y2="${y}" stroke="#8fa3bf" stroke-opacity="0.18" stroke-width="2"/>`);
  }

  // Left: rigid metronome. Right: three stylized players in the brand's
  // electric-blue rim light. Skin tones vary deliberately, matching the
  // channel's casting policy.
  const skinTones = ['#8d5524', '#c68642', '#f1c27d'];
  const shirtTones = ['#1d4ed8', '#3b82f6', '#1e3a8a'];
  const figures: string[] = [];
  for (let i = 0; i < 3; i += 1) {
    const cx = mid + (w - mid) * (0.22 + i * 0.28) + (rand() - 0.5) * 10;
    const scale = (portrait ? 0.72 : 0.9) * (0.9 + rand() * 0.2);
    const headR = 26 * scale;
    const torsoH = 96 * scale;
    const shoulderW = 44 * scale;
    const headY = figureBaseY - torsoH - headR * 1.4;

    figures.push(`
      <g opacity="0.96">
        <ellipse cx="${cx.toFixed(1)}" cy="${(figureBaseY + 6).toFixed(1)}" rx="${(shoulderW * 1.15).toFixed(1)}" ry="${(10 * scale).toFixed(1)}" fill="#000" opacity="0.3"/>
        <path d="M ${(cx - shoulderW).toFixed(1)} ${figureBaseY.toFixed(1)}
                 L ${(cx - shoulderW * 0.78).toFixed(1)} ${(figureBaseY - torsoH).toFixed(1)}
                 Q ${cx.toFixed(1)} ${(figureBaseY - torsoH - 16 * scale).toFixed(1)} ${(cx + shoulderW * 0.78).toFixed(1)} ${(figureBaseY - torsoH).toFixed(1)}
                 L ${(cx + shoulderW).toFixed(1)} ${figureBaseY.toFixed(1)} Z"
              fill="${shirtTones[i]}" stroke="#14161a" stroke-width="${(2.5 * scale).toFixed(1)}"/>
        <circle cx="${cx.toFixed(1)}" cy="${headY.toFixed(1)}" r="${headR.toFixed(1)}" fill="${skinTones[i]}" stroke="#14161a" stroke-width="${(2.5 * scale).toFixed(1)}"/>
        <path d="M ${(cx - shoulderW * 0.7).toFixed(1)} ${(figureBaseY - torsoH * 0.72).toFixed(1)}
                 q ${(shoulderW * 0.7).toFixed(1)} ${(30 * scale).toFixed(1)} ${(shoulderW * 1.4).toFixed(1)} 0"
              fill="none" stroke="${skinTones[i]}" stroke-width="${(11 * scale).toFixed(1)}" stroke-linecap="round"/>
      </g>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Mock thumbnail for ${escapeXml(params.topicSlug)}">
  <defs>
    <linearGradient id="coldGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${cold}"/><stop offset="100%" stop-color="${coldDeep}"/>
    </linearGradient>
    <linearGradient id="warmGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${warm}"/><stop offset="100%" stop-color="${warmDeep}"/>
    </linearGradient>
    <radialGradient id="spot" cx="70%" cy="35%" r="60%">
      <stop offset="0%" stop-color="#fff" stop-opacity="0.42"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect x="0" y="0" width="${mid}" height="${h}" fill="url(#coldGrad)"/>
  ${gridLines.join('')}
  <g transform="translate(${mid * 0.5}, ${h * 0.44})">
    <polygon points="0,-130 62,120 -62,120" fill="#39414f" stroke="#8fa3bf" stroke-width="4"/>
    <line x1="0" y1="100" x2="34" y2="-96" stroke="#c9d4e4" stroke-width="9" stroke-linecap="round"/>
    <circle cx="26" cy="-46" r="14" fill="#c9d4e4"/>
  </g>

  <rect x="${mid}" y="0" width="${w - mid}" height="${h}" fill="url(#warmGrad)"/>
  <rect x="${mid}" y="0" width="${w - mid}" height="${h}" fill="url(#spot)"/>
  ${figures.join('')}
  <line x1="${mid}" y1="0" x2="${mid}" y2="${h}" stroke="#0a0c10" stroke-width="8"/>

  <g>
    <rect x="0" y="${captionY - captionSize * caption.length - 26}" width="${w}" height="${captionSize * caption.length + 44}" fill="#0a0c10" opacity="0.66"/>
    ${caption
      .map(
        (line, i) =>
          `<text x="${w / 2}" y="${captionY - captionSize * (caption.length - 1 - i)}" font-family="Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif" font-size="${captionSize}" font-weight="900" fill="#ffffff" stroke="#0a0c10" stroke-width="6" paint-order="stroke" text-anchor="middle" letter-spacing="1.5">${escapeXml(line)}</text>`,
      )
      .join('')}
  </g>

  <g transform="translate(${w - (portrait ? 250 : 300)}, ${h - 92})">
    <rect x="0" y="0" width="${portrait ? 226 : 272}" height="62" rx="12" fill="${badgeColor}" stroke="#0a0c10" stroke-width="5"/>
    <text x="${(portrait ? 226 : 272) / 2}" y="42" font-family="Arial Black, Arial, sans-serif" font-size="${portrait ? 26 : 31}" font-weight="900" fill="#0a0c10" text-anchor="middle" letter-spacing="1">${escapeXml(params.badgeText ?? 'JAM-A-LOT APP')}</text>
  </g>

  ${
    params.secondaryText
      ? `<text x="34" y="${h - 44}" font-family="Arial, sans-serif" font-size="26" font-weight="700" fill="#ffffff" opacity="0.9">${escapeXml(params.secondaryText)}</text>`
      : ''
  }

  <text x="24" y="40" font-family="ui-monospace, monospace" font-size="20" fill="#ffffff" opacity="0.55">MOCK · ${escapeXml(params.topicSlug)} · seed ${seed}</text>
</svg>`;
}

async function callNanoBanana(
  params: GenerateImageParams,
  apiKey: string,
): Promise<{ base64: string; mimeType: string }> {
  const baseUrl = process.env.NANO_BANANA_BASE_URL?.trim() || DEFAULT_BASE_URL;
  const model = getModel();
  const timeoutMs = Number(process.env.NANO_BANANA_TIMEOUT_MS ?? 60_000);

  const fullPrompt = [
    params.prompt,
    params.negativePrompt ? `\n\nAvoid: ${params.negativePrompt}` : '',
    params.captionText ? `\n\nRender the caption text exactly: "${params.captionText}"` : '',
    params.badgeText ? `\n\nRender a branding badge reading exactly: "${params.badgeText}"` : '',
    params.aspectRatio ? `\n\nAspect ratio: ${params.aspectRatio}.` : '',
  ].join('');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl}/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: {
          responseModalities: ['IMAGE'],
          ...(typeof params.seed === 'number' ? { seed: params.seed } : {}),
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Nano Banana API ${res.status}: ${body.slice(0, 400)}`);
    }

    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { inlineData?: { data: string; mimeType: string } }[] } }[];
    };
    const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
    if (!part?.inlineData?.data) {
      throw new Error('Nano Banana API returned no inline image data.');
    }
    return { base64: part.inlineData.data, mimeType: part.inlineData.mimeType || 'image/png' };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generates one thumbnail. Never throws — every failure path resolves to a
 * result object so a single bad prompt cannot take down a batch run.
 */
export async function generateImage(params: GenerateImageParams): Promise<GenerateImageResult> {
  const started = Date.now();
  const seed = resolveSeed(params);
  const promptHash = hashPrompt(params);
  const model = getModel();
  const apiKey = process.env.NANO_BANANA_API_KEY?.trim();

  const logBase = {
    topicSlug: params.topicSlug,
    model,
    seed,
    promptHash,
    aspectRatio: params.aspectRatio ?? '16:9',
    captionText: params.captionText,
    badgeText: params.badgeText,
    palette: params.palette,
    promptChars: params.prompt.length,
    prompt: params.prompt,
    negativePrompt: params.negativePrompt,
  };

  ensureDir(GENERATED_DIR);

  // ---- Mock path: no credentials configured. -----------------------------
  if (!apiKey) {
    const svg = renderMockThumbnail({ ...params, seed });
    const file = `${params.topicSlug}-${promptHash}.svg`;
    fs.writeFileSync(path.join(GENERATED_DIR, file), svg, 'utf8');
    logPrompt({ ...logBase, mode: 'mock', reason: 'NANO_BANANA_API_KEY not set' });
    return {
      ok: true,
      mode: 'mock',
      topicSlug: params.topicSlug,
      imagePath: `/generated/${file}`,
      mimeType: 'image/svg+xml',
      model,
      seed,
      note: 'NANO_BANANA_API_KEY is not set — rendered a local layout mock and logged the prompt parameters. Set the key in .env.local for live generation.',
      promptHash,
      durationMs: Date.now() - started,
    };
  }

  // ---- Live path, with bounded retry on transient failures. ---------------
  const maxAttempts = 3;
  let lastError = '';
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const { base64, mimeType } = await callNanoBanana({ ...params, seed }, apiKey);
      const ext = mimeType.includes('jpeg') ? 'jpg' : 'png';
      const file = `${params.topicSlug}-${promptHash}.${ext}`;
      fs.writeFileSync(path.join(GENERATED_DIR, file), Buffer.from(base64, 'base64'));
      logPrompt({ ...logBase, mode: 'live', attempt, bytes: base64.length });
      return {
        ok: true,
        mode: 'live',
        topicSlug: params.topicSlug,
        imagePath: `/generated/${file}`,
        mimeType,
        model,
        seed,
        promptHash,
        durationMs: Date.now() - started,
      };
    } catch (err) {
      lastError = (err as Error).message;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 2 ** attempt * 500));
      }
    }
  }

  // ---- Live path exhausted: fall back to a mock so the UI stays usable. ---
  const svg = renderMockThumbnail({ ...params, seed });
  const file = `${params.topicSlug}-${promptHash}.svg`;
  fs.writeFileSync(path.join(GENERATED_DIR, file), svg, 'utf8');
  logPrompt({ ...logBase, mode: 'mock', reason: `live generation failed: ${lastError}` });
  return {
    ok: false,
    mode: 'mock',
    topicSlug: params.topicSlug,
    imagePath: `/generated/${file}`,
    mimeType: 'image/svg+xml',
    model,
    seed,
    error: lastError,
    note: 'Live generation failed after 3 attempts; showing a layout mock instead.',
    promptHash,
    durationMs: Date.now() - started,
  };
}

/** Runs a batch with bounded concurrency so a full 24-prompt run is one click. */
export async function generateBatch(
  items: GenerateImageParams[],
  concurrency = 3,
): Promise<GenerateImageResult[]> {
  const results: GenerateImageResult[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await generateImage(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}
