import type { ThumbnailPrompt, ThumbnailsFile } from './types';

/**
 * Builds one self-contained block of text for pasting into a chat-based image
 * model (Gemini web/app, ChatGPT, etc.) instead of calling the Nano Banana API.
 * Everything the model needs — brand style, the topic-specific scene, caption
 * text, negative prompt and aspect ratio — is folded into a single prompt so
 * nothing is lost by not having access to this app's structured fields.
 *
 * The brand style guide is pinned to the live app's actual CSS custom
 * properties (pulled from https://jamalong.vercel.app/) rather than the
 * per-topic `palette` field, so it stays correct even if a topic's palette
 * drifts from the current brand.
 */
export function buildGeminiPrompt(prompt: ThumbnailPrompt, designSystem: ThumbnailsFile['designSystem']): string {
  const sections: string[] = [];

  sections.push(
    [
      'Generate one polished YouTube thumbnail image. Output the image only — no caption, no explanation.',
      '',
      `Aspect ratio: ${prompt.aspectRatio} (${prompt.aspectRatio === '9:16' ? 'vertical Shorts thumbnail' : 'widescreen long-form thumbnail'}).`,
    ].join('\n'),
  );

  sections.push(
    [
      'BRAND STYLE GUIDE — Jam-a-Lot (a browser-based jazz play-along app):',
      '- Base palette pulled directly from the live app UI: near-black navy background (#14161a, panel #1d2026, sidebar #181b20), soft off-white text (#e8e8ea), muted gray-blue borders (#2a2e36, #4a5060).',
      '- Primary brand accent is electric blue (#3b82f6, ranging to a paler #93c5fd highlight and a deeper #1d4ed8/#1e3a8a shade) — this is the "alive, swinging, listening" color throughout the composition.',
      '- Secondary accent pastels, used sparingly for texture/variety, never as the dominant color: mint #6ee7b4, lavender #c4b5fd, amber #fcd34d, pink #fda4af.',
      '- The app itself renders its virtual band as minimal, geometric wireframe figures (simple circles, lines and outlines in blue and gray) rather than photorealistic people — deliberately schematic, like a diagram brought to life. The joke and the promise is that despite the geometric look, this band actually swings and listens to you, unlike a stiff quantized MIDI backing track. Thumbnails should feel like they belong to that same product, not a generic stock-photo band.',
      '- Overall mood: dark, high-contrast, poster-grade, legible at small size. Clean vector-adjacent illustration with cel shading, not photorealistic, not childish cartoon, not anime.',
    ].join('\n'),
  );

  sections.push(['SCENE (topic-specific):', prompt.prompt].join('\n'));

  sections.push(
    [
      'TEXT TO RENDER EXACTLY:',
      `- Caption (largest element, ultra-heavy condensed all-caps): "${prompt.captionText}"`,
      prompt.secondaryText ? `- Secondary line (smaller, single accent color): "${prompt.secondaryText}"` : '',
      `- Branding badge (bottom-right, rounded chip): "${prompt.badgeText}"`,
    ]
      .filter(Boolean)
      .join('\n'),
  );

  sections.push(['THIS TOPIC\'S PALETTE (hex reference):', prompt.palette.join(', ')].join('\n'));

  sections.push(['AVOID:', prompt.negativePrompt].join('\n'));

  sections.push(
    [
      'CASTING:',
      prompt.casting,
      '',
      designSystem.diversityPolicy,
    ].join('\n'),
  );

  return sections.join('\n\n');
}
