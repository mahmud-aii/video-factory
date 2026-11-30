/**
 * Shared Brand-Safety Stock Filter & Curated Lucide Icon Registry Constants
 * Used by both `scripts/fetch-stock.mjs` and `scripts/qa-preflight.mjs` to
 * keep validation and runtime filtering 100% synchronized.
 */

export const BLOCKED_STOCK_KEYWORDS = Object.freeze([
  'bikini',
  'swimwear',
  'lingerie',
  'alcohol',
  'wine',
  'beer',
  'bar',
  'nightclub',
  'casino',
  'gambling',
  'tattoo',
  'cigarette',
  'smoking',
  'sexy',
]);

// Matches blocked terms on non-alphanumeric token boundaries (plus optional plural 's')
// so substrings like "sidebar", "toolbar", or "barista" are never false-positived.
const BLOCKED_TOKEN_PATTERNS = BLOCKED_STOCK_KEYWORDS.map((keyword) => ({
  keyword,
  regex: new RegExp(
    `(?:^|[^a-z0-9])(${keyword}${
      keyword.endsWith('s') || keyword.endsWith('g') || keyword.endsWith('y') ? '' : 's?'
    })(?:[^a-z0-9]|$)`,
    'i'
  ),
}));

/**
 * Inspects a string or list of metadata strings (query, tags, alt, URL, etc.)
 * and returns the first matched blocked keyword, or `null` when brand-safe.
 */
export function findBlockedStockKeyword(input) {
  const values = Array.isArray(input) ? input : [input];
  for (const val of values) {
    if (typeof val !== 'string' || !val) {
      continue;
    }
    for (const { keyword, regex } of BLOCKED_TOKEN_PATTERNS) {
      if (regex.test(val)) {
        return keyword;
      }
    }
  }
  return null;
}

export const SUPPORTED_STOCK_ORIENTATIONS = new Set(['portrait', 'landscape', 'square']);

// Synchronized 1-to-1 with `ICON_REGISTRY` in `src/components/DynamicIcon.tsx`
export const SUPPORTED_ICON_NAMES = new Set([
  'shield-check',
  'check-circle',
  'trending-up',
  'bar-chart-3',
  'clock',
  'zap',
  'globe',
  'map-pin',
  'building-2',
  'phone',
  'message-circle',
  'users',
  'award',
  'star',
  'sparkles',
  'lock',
  'rocket',
  'layers',
  'cpu',
  'briefcase',
  'search',
  'file-check',
  'arrow-left',
  'arrow-right',
  'alert-triangle',
  'x-circle',
  'calendar',
  'wallet',
  'headphones',
  'compass',
  'check',
  'badge-check',
  'graduation-cap',
  'heart-pulse',
  'landmark',
  'mail',
  'send',
  'target',
]);
