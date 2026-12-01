import type { CSSProperties } from 'react';
import { loadFont as loadCairo } from '@remotion/google-fonts/Cairo';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';
import { loadFont as loadTajawal } from '@remotion/google-fonts/Tajawal';
import { loadFont as loadVazirmatn } from '@remotion/google-fonts/Vazirmatn';

// Load all brand fonts at module scope so Remotion handles font readiness cleanly.
export const cairoFont = loadCairo('normal', {
  weights: ['400', '600', '700', '800', '900'],
  subsets: ['arabic', 'latin'],
});

export const vazirmatnFont = loadVazirmatn('normal', {
  weights: ['400', '600', '700', '800', '900'],
  subsets: ['arabic', 'latin'],
});

// Tajawal strictly loads valid Google Fonts weights only (never 600 or synthetic 750/850).
export const tajawalFont = loadTajawal('normal', {
  weights: ['400', '500', '700', '800'],
  subsets: ['arabic', 'latin'],
});

export const interFont = loadInter('normal', {
  weights: ['400', '500', '600', '700', '800', '900'],
  subsets: ['latin', 'latin-ext'],
});

export const jetBrainsMonoFont = loadJetBrainsMono('normal', {
  weights: ['400', '500', '600', '700', '800'],
  subsets: ['latin', 'latin-ext'],
});

export const MONO_FONT_FAMILY = `${jetBrainsMonoFont.fontFamily}, monospace`;

export function resolveMonoFontFamily(configured?: string): string {
  if (!configured) {
    return MONO_FONT_FAMILY;
  }
  const lower = configured.trim().toLowerCase();
  if (!lower || lower.includes('jetbrains')) {
    return MONO_FONT_FAMILY;
  }
  return `${configured.trim()}, ${MONO_FONT_FAMILY}`;
}

export function isTajawalBrandFont(configured?: string): boolean {
  return typeof configured === 'string' && configured.toLowerCase().includes('tajawal');
}

/**
 * Clamps CSS font-weight values strictly to valid loaded Tajawal weights [400, 500, 700, 800]
 * so Chromium never requests weight 600 or synthesizes 750/850/900.
 */
export function normalizeTajawalWeight(
  weight: CSSProperties['fontWeight']
): CSSProperties['fontWeight'] {
  if (weight === undefined) {
    return undefined;
  }
  if (weight === 'normal') {
    return 400;
  }
  if (weight === 'bold') {
    return 700;
  }
  const numeric = typeof weight === 'number' ? weight : Number.parseInt(String(weight), 10);
  if (!Number.isFinite(numeric)) {
    return 400;
  }
  if (numeric <= 400) {
    return 400;
  }
  if (numeric <= 600) {
    return 500;
  }
  if (numeric < 800) {
    return 700;
  }
  return 800;
}

export function resolveBrandFontFamily(
  configured?: string,
  latinConfigured?: string,
  arabicConfigured?: string
): string {
  const raw = (configured || 'Cairo').trim();
  const lower = raw.toLowerCase();
  const latinFallback =
    latinConfigured && !latinConfigured.toLowerCase().includes('inter')
      ? `${latinConfigured.trim()}, ${interFont.fontFamily}`
      : interFont.fontFamily;
  const arabicFallback = isTajawalBrandFont(arabicConfigured)
    ? tajawalFont.fontFamily
    : cairoFont.fontFamily;

  if (lower.includes('vazirmatn') && lower.includes('cairo')) {
    return `${vazirmatnFont.fontFamily}, ${cairoFont.fontFamily}, ${interFont.fontFamily}, sans-serif`;
  }
  if (lower.includes('vazirmatn')) {
    return `${vazirmatnFont.fontFamily}, ${cairoFont.fontFamily}, ${interFont.fontFamily}, sans-serif`;
  }
  if (lower.includes('tajawal')) {
    return `${tajawalFont.fontFamily}, ${latinFallback}, sans-serif`;
  }
  if (lower.includes('cairo')) {
    return `${cairoFont.fontFamily}, ${interFont.fontFamily}, sans-serif`;
  }
  if (lower.includes('jetbrains')) {
    return `${jetBrainsMonoFont.fontFamily}, ${interFont.fontFamily}, monospace`;
  }
  if (lower.includes('inter')) {
    return `${interFont.fontFamily}, ${arabicFallback}, sans-serif`;
  }

  return `${raw}, ${arabicFallback}, ${latinFallback}, sans-serif`;
}
