import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  GENERATED_DIR,
  PROMPT_LOG,
  generateBatch,
  generateImage,
  getModel,
  hasApiKey,
  renderMockThumbnail,
} from '../lib/nano-banana';

const BASE = {
  topicSlug: 'test-topic',
  prompt: 'A split screen: cold metronome left, warm jazz trio right.',
  negativePrompt: 'garbled text, extra fingers',
  captionText: 'IT ACTUALLY LISTENS',
  badgeText: 'JAM-A-LOT APP',
  palette: ['#5c6b80', '#f59027', '#ffd08a'],
  aspectRatio: '16:9' as const,
  seed: 4242,
};

function cleanup() {
  if (!fs.existsSync(GENERATED_DIR)) return;
  for (const f of fs.readdirSync(GENERATED_DIR)) {
    if (f.startsWith('test-topic') || f.startsWith('batch-')) {
      fs.unlinkSync(path.join(GENERATED_DIR, f));
    }
  }
}

describe('nano-banana client', () => {
  beforeEach(() => {
    delete process.env.NANO_BANANA_API_KEY;
    delete process.env.NANO_BANANA_MODEL;
    cleanup();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
  });

  describe('configuration', () => {
    it('reports no API key when the env var is absent', () => {
      expect(hasApiKey()).toBe(false);
    });

    it('treats a whitespace-only key as absent', () => {
      process.env.NANO_BANANA_API_KEY = '   ';
      expect(hasApiKey()).toBe(false);
    });

    it('falls back to the default model and honours an override', () => {
      expect(getModel()).toBe('gemini-2.5-flash-image');
      process.env.NANO_BANANA_MODEL = 'custom-model';
      expect(getModel()).toBe('custom-model');
    });
  });

  describe('mock rendering', () => {
    it('produces valid SVG containing the caption and badge', () => {
      const svg = renderMockThumbnail(BASE);
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).toContain('IT ACTUALLY LISTENS');
      expect(svg).toContain('JAM-A-LOT APP');
      expect(svg).toContain('</svg>');
    });

    it('uses portrait dimensions for 9:16', () => {
      const svg = renderMockThumbnail({ ...BASE, aspectRatio: '9:16' });
      expect(svg).toContain('width="720"');
      expect(svg).toContain('height="1280"');
    });

    it('is deterministic for a given seed', () => {
      expect(renderMockThumbnail(BASE)).toBe(renderMockThumbnail(BASE));
    });

    it('escapes XML metacharacters in caption text', () => {
      const svg = renderMockThumbnail({ ...BASE, captionText: 'A & B <script>' });
      expect(svg).not.toContain('<script>');
      expect(svg).toContain('&amp;');
    });

    it('wraps long captions instead of overflowing a single line', () => {
      const svg = renderMockThumbnail({
        ...BASE,
        captionText: 'this is a very long caption that must wrap onto another line',
      });
      // Two <text> elements in the caption band means the wrap happened.
      const captionLines = svg.match(/font-weight="900" fill="#ffffff"/g) ?? [];
      expect(captionLines.length).toBeGreaterThan(1);
    });
  });

  describe('generateImage without an API key', () => {
    it('succeeds in mock mode and writes an SVG asset', async () => {
      const result = await generateImage(BASE);
      expect(result.ok).toBe(true);
      expect(result.mode).toBe('mock');
      expect(result.imagePath).toMatch(/^\/generated\/test-topic-[a-f0-9]{12}\.svg$/);
      expect(result.note).toContain('NANO_BANANA_API_KEY');
      expect(fs.existsSync(path.join(process.cwd(), 'public', result.imagePath!))).toBe(true);
    });

    it('logs prompt parameters to the prompt log', async () => {
      await generateImage(BASE);
      const log = fs.readFileSync(PROMPT_LOG, 'utf8').trim().split('\n');
      const last = JSON.parse(log[log.length - 1]);
      expect(last.mode).toBe('mock');
      expect(last.topicSlug).toBe('test-topic');
      expect(last.prompt).toBe(BASE.prompt);
      expect(last.reason).toContain('not set');
    });

    it('derives a stable seed when none is supplied', async () => {
      const a = await generateImage({ ...BASE, seed: undefined });
      const b = await generateImage({ ...BASE, seed: undefined });
      expect(a.seed).toBe(b.seed);
    });
  });

  describe('generateImage with an API key', () => {
    it('returns a live result when the API responds with image data', async () => {
      process.env.NANO_BANANA_API_KEY = 'test-key';
      const png = Buffer.from('fake-png-bytes').toString('base64');
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            candidates: [{ content: { parts: [{ inlineData: { data: png, mimeType: 'image/png' } }] } }],
          }),
        }),
      );

      const result = await generateImage(BASE);
      expect(result.ok).toBe(true);
      expect(result.mode).toBe('live');
      expect(result.imagePath).toMatch(/\.png$/);
      expect(fetch).toHaveBeenCalledOnce();
    });

    it('sends the API key as a header and includes the negative prompt in the body', async () => {
      process.env.NANO_BANANA_API_KEY = 'secret-key';
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ inlineData: { data: 'AAA', mimeType: 'image/png' } }] } }],
        }),
      });
      vi.stubGlobal('fetch', fetchMock);

      await generateImage(BASE);
      const [, init] = fetchMock.mock.calls[0];
      expect(init.headers['x-goog-api-key']).toBe('secret-key');
      expect(init.body).toContain('garbled text');
      expect(init.body).toContain('JAM-A-LOT APP');
    });

    it('retries transient failures before giving up', async () => {
      process.env.NANO_BANANA_API_KEY = 'test-key';
      const fetchMock = vi
        .fn()
        .mockRejectedValueOnce(new Error('network blip'))
        .mockResolvedValue({
          ok: true,
          json: async () => ({
            candidates: [{ content: { parts: [{ inlineData: { data: 'AAA', mimeType: 'image/png' } }] } }],
          }),
        });
      vi.stubGlobal('fetch', fetchMock);

      const result = await generateImage(BASE);
      expect(result.mode).toBe('live');
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('falls back to a mock after exhausting retries, without throwing', async () => {
      process.env.NANO_BANANA_API_KEY = 'test-key';
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('upstream down')));

      const result = await generateImage(BASE);
      expect(result.ok).toBe(false);
      expect(result.mode).toBe('mock');
      expect(result.error).toContain('upstream down');
      expect(result.imagePath).toMatch(/\.svg$/);
    });

    it('falls back when the API returns a non-OK status', async () => {
      process.env.NANO_BANANA_API_KEY = 'test-key';
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ ok: false, status: 429, text: async () => 'rate limited' }),
      );

      const result = await generateImage(BASE);
      expect(result.ok).toBe(false);
      expect(result.error).toContain('429');
    });

    it('falls back when the API returns no inline image data', async () => {
      process.env.NANO_BANANA_API_KEY = 'test-key';
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ ok: true, json: async () => ({ candidates: [] }) }),
      );

      const result = await generateImage(BASE);
      expect(result.ok).toBe(false);
      expect(result.error).toContain('no inline image data');
    });
  });

  describe('generateBatch', () => {
    it('preserves input order and generates every item', async () => {
      const items = ['batch-a', 'batch-b', 'batch-c', 'batch-d'].map((slug) => ({ ...BASE, topicSlug: slug }));
      const results = await generateBatch(items, 2);
      expect(results).toHaveLength(4);
      expect(results.map((r) => r.topicSlug)).toEqual(['batch-a', 'batch-b', 'batch-c', 'batch-d']);
      expect(results.every((r) => r.ok)).toBe(true);
    });

    it('handles a batch smaller than the concurrency limit', async () => {
      const results = await generateBatch([{ ...BASE, topicSlug: 'batch-solo' }], 5);
      expect(results).toHaveLength(1);
    });

    it('returns an empty array for an empty batch', async () => {
      expect(await generateBatch([], 3)).toEqual([]);
    });
  });
});
