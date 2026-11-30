# Spec: Multi-Provider Auto-Stock Fetcher & `lucide-react` Vector Icons

## 1. Goal & Context
Enable hands-free cloud batch rendering across all VideoFactory brands (`tekviyo`, `24ofis`, `24wats`, `khidmatyar`, and future clients) by adding:
1. **Provider-Agnostic Auto-Stock Media Fetcher (`scripts/fetch-stock.mjs`):** Automatically resolves missing `broll_text` videos and `image_text` photos using a cache-first waterfall (**Pixabay** primary for video, **Unsplash -> Pixabay** primary for photos, **Pexels** optional fallback) while preserving Google Drive / Google Flow priority.
2. **Deterministic Vector Icons (`src/components/DynamicIcon.tsx`):** Renders a curated set of 30+ crisp `lucide-react` business/SaaS/directory/analytics icons at `60fps` using brand palette colors without bundle bloat or external network requests.

## 2. Schema Contract (`src/types.ts`)
All new fields are strictly optional and backward-compatible with existing `clients/*/batch.json` files:

- `StockOrientation`: `'portrait' | 'landscape' | 'square'` (defaults to `'portrait'`).
- `BrollTextScene`:
  - `stockQuery?: string` — English faceless search query (e.g., `"modern office workspace desk"`).
  - `stockOrientation?: StockOrientation`
  - `icon?: string` — Optional kebab-case Lucide icon name inside the tag/card header.
- `ImageTextScene`:
  - `stockQuery?: string`
  - `stockOrientation?: StockOrientation`
  - `icon?: string`
- Optional `icon?: string` (kebab-case Lucide icon name) added to:
  - `HookScene` (`icon?: string`)
  - `StatScene` (`icon?: string`)
  - `UiCardScene` (`icon?: string`) and `UiCardItem` (`icon?: string`)
  - `TimelineStepsScene` (`icon?: string`) and `TimelineStepItem` (`icon?: string`)
  - `CtaScene` (`icon?: string`)

## 3. RTL, Safe-Zone & Brand Compliance
- **Strict RTL Typography:** `DynamicIcon` renders pure inline SVG (`flexShrink: 0`) inside existing `SafeStage` (`top >= 220px`, `bottom >= 340px`, `horizontal >= 64px`) and never introduces non-zero `letterSpacing`.
- **`khidmatyar` Guardrail (`noIconRotation` & Restrained Gold):**
  - `DynamicIcon` **never** applies continuous rotation or tilted transforms (`rotate(...)` is stripped/disallowed).
  - Icons use restrained `brand.primary` / contrast ink strokes (`<= 5%` gold frame budget, zero neon glow).
- **Brand-Safe Content Filter:** Both `scripts/fetch-stock.mjs` and `scripts/qa-preflight.mjs` enforce a shared blocklist (`bikini`, `swimwear`, `lingerie`, `alcohol`, `wine`, `beer`, `bar`, `nightclub`, `casino`, `gambling`, `tattoo`, `cigarette`, `smoking`, `sexy`) across `stockQuery` strings and provider candidate metadata (`tags`, `alt`, `description`, `url`).
- **4K OOM Protection:** Video candidates strictly prefer portrait HD (`height > width`, `720 <= height <= 1920`) and cap fallback HD variants at `<= 1920px` so GitHub Actions runners never hit Chromium/FFmpeg OOM crashes.

## 4. Missing-Asset & Cache-First Fallback
1. **Google Drive / Local Cache Always Wins:** If `clients/{slug}/{videoPath|imagePath}` already exists locally (e.g., pulled via `rclone copy` from Google Drive), `fetch-stock.mjs` logs `[SKIP - EXISTS]` and makes zero network requests.
2. **Graceful No-Key Fallback:** When `PIXABAY_API_KEY`, `UNSPLASH_ACCESS_KEY`, and `PEXELS_API_KEY` are all unset in `process.env`, `fetch-stock.mjs` logs a non-blocking warning and exits `0` (unless `--strict` is explicitly passed).
3. **Remotion Zero-Crash Guarantee:** If an asset remains absent at render time, `resolvedAssets` (`validVideos`, `validImages`) keeps `<OffthreadVideo>` / `<Img>` unmounted and renders the animated brand dot-grid fallback. Unknown `icon` names in `DynamicIcon` return `null` cleanly (with an advisory warning in `qa-preflight.mjs`).

## 5. Verification Plan
- `npm run verify` — Validates client JSON schemas, `stockQuery` blocklist, `icon` name support, RTL `letterSpacing` static guard, and `tsc --noEmit`.
- `npm run qa:stills` — Bundles `DynamicIcon` (`lucide-react`) and renders 3 headless `1080x1920` PNG frames (`start`, `mid`, `end`) with 0 errors.
- `node scripts/fetch-stock.mjs khidmatyar --dry-run` & no-key run — Verifies zero-network dry-run inspection and graceful `exit 0` fallback when keys are absent.
