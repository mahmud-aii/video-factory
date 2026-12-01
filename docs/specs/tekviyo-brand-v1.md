# Spec: TEKVIYO | تيك فيو Brand Identity v1.0 & `Tajawal` Font Loader

## 1. Goal & Context
Upgrade the `clients/tekviyo` workspace to strictly match the approved **TEKVIYO | تيك فيو Brand Identity v1.0** (`tekviyo-brand-identity`) while registering the `Tajawal` Google Font at module scope in Remotion v4 without altering font or visual defaults for `24ofis`, `24wats`, `khidmatyar`, or `_template`.

## 2. Schema Contract (`src/types.ts`, `brand.json`, `style-rules.json`)
All core `BrandConfig` and `StyleRules` fields remain 100% backward-compatible with `scripts/qa-preflight.mjs` and all 10 Lego scenes, with optional v1.0 governance extensions:

- **`src/lib/fonts.ts`:**
  - Registers `@remotion/google-fonts/Tajawal` at module scope using **only** valid Google Fonts weights `['400', '500', '700', '800']` and subsets `['arabic', 'latin']` (never requesting unsupported `600` or synthetic `750`/`850`).
  - Resolves `"Tajawal"` for Arabic RTL (`letterSpacing: '0px'`), `"Inter"` for EN/TR LTR copy, and `"JetBrains Mono"` (`tabular-nums`) for prices, metrics, and LTR-isolated phone numbers.
- **`BrandConfig` (`clients/tekviyo/brand.json`):**
  - Core tokens: `name: "Tekviyo | تيك فيو"`, `dir: "rtl"`, `fontFamily: "Tajawal"`, `bg: "#071126"`, `surface: "#111F36"`, `primary: "#36D4FF"`, `accent: "#9766FF"`, `text: "#E8EFFB"`, `mutedText: "#B7C5DA"`, `logoPath: "logos/logo.png"` (forward-slash path relative to `clients/tekviyo/`), `handle: "@tekviyo"`.
  - Extended v1.0 tokens: `arabicName: "تيك فيو"`, `copyName: "TEKVIYO"`, `logoWordmark: "Tekviyo"`, `bilingualName: "Tekviyo | تيك فيو"`, `domain: "tekviyo.com"`, `phone` / `whatsapp`: `"+90 582 553 52 52"`, `taglineAr`, `descriptorAr`, `fontArabic: "Tajawal"`, `fontLatin: "Inter"`, `fontMono: "JetBrains Mono"`, `letterSpacing: "0px"`, `ctaGradient` (WCAG-safe Aurora gradient `>= 5.19:1` with `ctaTextColor: "#FFFFFF"`), `whatsappGreen: "#12A878"`, and full `palette` swatches (`tierBadges`, `calmPurpleCampaign`, light/dark signal & violet tokens).
- **`StyleRules` (`clients/tekviyo/style-rules.json`):**
  - Enforces strict two-word Arabic spelling (`تيك فيو`), `auroraMaxAreaPct: 5` (restricted to CTA buttons, reading/progress bar, and logo mark — never full-frame backgrounds), `noWhiteBoxBehindLogo: true`, `noTinySloganInSmallLockups: true`, `noCircularLogoCrop: true`, `noFuzzyLogoGlow: true`, `rtlLetterSpacing: "0px"`, valid `Tajawal` weights `[400, 500, 700, 800]`, `<bdi dir="ltr">` phone isolation, modest realistic editorial photography / faceless English `stockQuery` rules, and the 3 approved campaign presets (`obsidian_core`, `reel_direct_offer`, `calm_purple_edu`).

## 3. RTL, Safe-Zone & Brand Compliance
- **Strict RTL Typography:** `rtlSafeTextStyle` enforces `direction: brand.dir` and `letterSpacing: '0px'` on all Arabic text and normalizes `Tajawal` font weights strictly into `[400, 500, 700, 800]`.
- **LTR Token & Phone Isolation:** Compound LTR tokens (`tekviyo.com`, `@tekviyo`, `24/7`) are isolated via `formatBidiText`, and phone numbers (`+90 582 553 52 52`) render inside `<bdi dir="ltr">` with `JetBrains Mono` (`tabular-nums`).
- **Safe Zones:** Preserves `top: 220px`, `bottom: 340px`, `horizontal: 72px` (`>= 64px`) across `1080x1920` (`60fps`) vertical reels.

## 4. Missing-Asset Fallback
- When `clients/tekviyo/logos/logo.png` or B-roll/image assets are absent in the cloud sandbox (`resolvedAssets`), `CtaSceneView` cleanly omits `<Img>` and `BrollTextSceneView` / `ImageTextSceneView` render the animated `#071126` + `#36D4FF` dot-grid fallback with zero crashes.
- `demo_001` in `clients/tekviyo/batch.json` remains `"enabled": false` so `all` matrix runs never consume GitHub Actions minutes unintentionally.

## 5. Verification Plan
- `npm run verify` — Validates JSON schemas, `tekviyo` naming/phone/weight governance, forward-slash asset paths, static RTL `letterSpacing` guard, and `tsc --noEmit`.
- `npm run qa:stills && rm -rf output` — Renders 3 headless `1080x1920` stills (`start`, `mid`, `end`) for `tekviyo` verifying `Tajawal` Arabic ligatures, `#071126` + `#36D4FF` contrast, Aurora CTA pill, and `<bdi dir="ltr">` phone formatting, then removes temporary `output/`.
