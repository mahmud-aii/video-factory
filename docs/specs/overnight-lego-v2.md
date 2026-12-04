# Spec: Lego Scene Engine v2 (5 Pure-Code Kinetic Scenes & Multi-Brand Batch)

## 1. Goal & Context
Expand the VideoFactory Remotion v4 scene engine (`1080x1920`, `60fps`) with **5 agency-grade, zero-media-dependency motion scenes** designed for high retention across SaaS, consulting, WhatsApp automation, and verified directory reels (`tekviyo`, `24ofis`, `24wats`, `khidmatyar`). Every new scene renders deterministically from JSON props with zero external binary dependencies while remaining 100% compatible with word-level captions, audio tracks, and brand themes.

## 2. Schema Contract (`src/types.ts`)
All existing 10 core scene types (`hook`, `stat`, `broll_text`, `image_text`, `comparison`, `ui_card`, `whatsapp_chat`, `bar_chart`, `timeline_steps`, `cta`) remain 100% backward-compatible. Five new discriminated union members are added to `SceneItem`:

1. **`metric_grid` (`src/scenes/MetricGridScene.tsx`)**
   - `type: 'metric_grid'`
   - `weight: number`
   - `title: string`
   - `badge?: string`
   - `icon?: string`
   - `metrics: Array<{ value: number; prefix?: string; suffix?: string; decimals?: number; label: string; icon?: string; highlight?: boolean }>`
   - **Motion:** Header entrance spring + staggered 2x2 (or 2+1 bento for 3 items) KPI cards (`delay = 6 + idx * 7` frames) + cubic-out counting numbers in `JetBrains Mono` (`tabular-nums`, isolated `direction: 'ltr'`).

2. **`process_flow` (`src/scenes/ProcessFlowScene.tsx`)**
   - `type: 'process_flow'`
   - `weight: number`
   - `title: string`
   - `badge?: string`
   - `icon?: string`
   - `nodes: Array<{ label: string; detail?: string; icon?: string }>` (3–4 nodes)
   - **Motion:** Vertical step-by-step workflow rail with an `<svg>` connector path (`pathLength={100}`, `strokeDasharray` / `strokeDashoffset`) drawing progressively between nodes alongside staggered spring node reveals and sequential active node highlights.

3. **`quote_spotlight` (`src/scenes/QuoteSpotlightScene.tsx`)**
   - `type: 'quote_spotlight'`
   - `weight: number`
   - `quote: string`
   - `author: string`
   - `role?: string`
   - `rating?: number` (`1–5`)
   - `icon?: string`
   - **Motion:** High-contrast proof/insight card with a spring-growing inline-start accent border bar (`6px` width), sequential spring-popping star rating icons (`1–5`), RTL-safe quote headline, and author/role footer lockup.

4. **`split_reveal` (`src/scenes/SplitRevealScene.tsx`)**
   - `type: 'split_reveal'`
   - `weight: number`
   - `title?: string`
   - `beforeLabel: string`
   - `beforeText: string`
   - `afterLabel: string`
   - `afterText: string`
   - `icon?: string`
   - **Motion:** Dynamic Before/After contrast stage where the initial friction state (`Before`) dominates early frames, followed by a smooth mid-scene sweeping divider beam (`Easing.bezier(0.22, 1, 0.36, 1)`) carrying a central `DynamicIcon` medallion that reveals and illuminates the upgraded `After` state.

5. **`feature_checklist` (`src/scenes/FeatureChecklistScene.tsx`)**
   - `type: 'feature_checklist'`
   - `weight: number`
   - `title: string`
   - `badge?: string`
   - `icon?: string`
   - `items: Array<{ text: string; subtext?: string; icon?: string }>` (3–4 items)
   - **Motion:** Kinetic headline + staggered checklist cards (`delay = 8 + idx * 10` frames) where each `DynamicIcon` check badge pops in sequentially accompanied by a single directional light-sheen highlight sweep across the row.

## 3. Safe Zones, RTL Typography & Brand Guardrails
- **Mobile Vertical Safe Zones (`1080x1920`):** All 5 scenes mount inside `SafeStage` (`top >= 220px`, `bottom >= 340px`, `horizontal >= 64px`) leaving the lower `340px` unobstructed for captions and platform UI.
- **Strict RTL & Bidi Isolation:**
  - Every Arabic, Dari, Persian, and Pashto text element uses `rtlSafeTextStyle(brand, ...)` locking `direction: brand.dir` and `letterSpacing: '0px'`.
  - Compound LTR tokens (`tekviyo.com`, `24.ofis`, `@24wats`, `khidmatyar.com`, `+90 582 553 52 52`, `+93 76 584 3613`, `24/7`, `CRM`, `API`) are isolated via `formatBidiText` in `formatSceneForBidi` and `renderMonoLtrIsolatedText`.
- **Brand-Specific Guardrails:**
  - **`khidmatyar`:** Unified spelling `خدمت يار`, restrained gold `#D4AF37` strictly `<= 5%` of frame area (cards use dark `brand.surface` with thin borders/strokes, never solid primary fills), and `noIconRotation: true` (zero icon/logo rotation).
  - **`tekviyo`:** Strict two-word Arabic spelling `تيك فيو`, `Tajawal` valid weights `[400, 500, 700, 800]`, canonical `+90 582 553 52 52` / `tekviyo.com`, and aurora gradient `<= 5%` frame area.
  - **`24ofis` & `24wats`:** Executive navy/amber (`Cairo`) and dark forest/WhatsApp green (`Cairo`) palettes with crisp contrast.

## 4. Hands-Free Production Batch (`clients/*/batch.json`)
- Author 2 enabled pure-motion-ready production reels per brand (`8` new reels total) with `sum(weight) === 100`, `voicePath: ""`, `bgmPath: ""`, `fallbackSeconds: 16`, and `captions: { "enabled": false }`.
- Preserve existing client entries (`demo_001` kept `"enabled": false`; existing user production jobs preserved intact).
- Any `broll_text` or `image_text` scene includes a modest, faceless 4–7 word English `stockQuery` + `"stockOrientation": "portrait"` validated by `stock-safety.mjs` and degrades cleanly to branded kinetic fallbacks when offline.

## 5. Verification Criteria
1. `npm run verify` — Passes client schema validation (including the 5 new scene types and nested `icon` names), `tekviyo` & `khidmatyar` rules, static RTL `letterSpacing` guard across all `src/**/*.tsx` modules, and `tsc --noEmit` with 0 errors.
2. `npm run qa:stills` — Bundles Remotion v4 and renders headless `1080x1920` PNG frames verifying all new Lego scenes with 0 runtime errors.
3. `npm run fetch:stock -- tekviyo --dry-run` — Confirms 0 stock-safety violations.
4. Clean `output/` (`rm -rf output/`) before committing to `feat/overnight-lego-v2-batch`.
