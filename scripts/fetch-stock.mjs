#!/usr/bin/env node
/**
 * Multi-Provider Auto-Stock Media Fetcher (Pixabay Primary + Optional Unsplash & Pexels)
 *
 * Usage:
 *   node scripts/fetch-stock.mjs <slug> [videoId] [--dry-run] [--strict]
 *
 * Architecture & Safety:
 *   1. Cache-First Priority (Google Flow / Drive Always Wins):
 *      If `clients/<slug>/<videoPath|imagePath>` already exists locally, skips immediately (`[SKIP - EXISTS]`).
 *   2. Provider Waterfall (Zero extra HTTP dependencies — Node native `fetch`):
 *      - `broll_text` (video):  Pixabay Video API (portrait HD <= 1920 preferred, medium HD <= 1920 fallback)
 *                               -> Pexels Video API (if `PEXELS_API_KEY` set).
 *      - `image_text` (image):  Unsplash API (`w=1080&q=85`, if `UNSPLASH_ACCESS_KEY` set)
 *                               -> Pixabay Image API (if `PIXABAY_API_KEY` set)
 *                               -> Pexels Photo API (if `PEXELS_API_KEY` set).
 *   3. Brand-Safe Content Filter across all providers & atomic `.tmp` -> rename writes.
 *   4. Zero Secrets in Git: reads `PIXABAY_API_KEY`, `UNSPLASH_ACCESS_KEY`, and `PEXELS_API_KEY`
 *      exclusively from `process.env` at runtime and redacts them from any error logs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { CLIENTS_DIR, OUTPUT_DIR, ROOT_DIR, normalizeAssetPath } from './lib/factory-utils.mjs';
import {
  SUPPORTED_STOCK_ORIENTATIONS,
  findBlockedStockKeyword,
} from './lib/stock-safety.mjs';

const REQUEST_TIMEOUT_MS = 30_000;
const DOWNLOAD_TIMEOUT_MS = 60_000;
const MAX_VIDEO_DIMENSION = 1920;
const MIN_PREFERRED_VIDEO_EDGE = 720;

function parseArgs(argv) {
  const flags = new Set(argv.filter((arg) => arg.startsWith('-')));
  const positional = argv.filter((arg) => !arg.startsWith('-'));
  return {
    slugArg: positional[0]?.trim() || '',
    videoIdArg: positional[1]?.trim() || '',
    dryRun: flags.has('--dry-run'),
    strict: flags.has('--strict'),
    help: flags.has('--help') || flags.has('-h'),
  };
}

function printUsage() {
  console.log(
    'Usage: node scripts/fetch-stock.mjs <slug> [videoId] [--dry-run] [--strict]\n' +
      'Examples:\n' +
      '  node scripts/fetch-stock.mjs khidmatyar --dry-run\n' +
      '  node scripts/fetch-stock.mjs tekviyo demo_001\n' +
      '  npm run fetch:stock -- khidmatyar reel_01_dari_launch --strict'
  );
}

function getEnvKeys() {
  return {
    pixabay: (process.env.PIXABAY_API_KEY || '').trim(),
    unsplash: (process.env.UNSPLASH_ACCESS_KEY || '').trim(),
    pexels: (process.env.PEXELS_API_KEY || '').trim(),
  };
}

function redactSecrets(message, keys) {
  let text = String(message || '');
  for (const secret of [keys.pixabay, keys.unsplash, keys.pexels]) {
    if (secret && secret.length >= 4) {
      text = text.split(secret).join('[REDACTED]');
      text = text.split(encodeURIComponent(secret)).join('[REDACTED]');
    }
  }
  return text;
}

function getActiveProviders(mediaType, keys) {
  if (mediaType === 'video') {
    const list = [];
    if (keys.pixabay) list.push('pixabay');
    if (keys.pexels) list.push('pexels');
    return list;
  }
  const list = [];
  if (keys.unsplash) list.push('unsplash');
  if (keys.pixabay) list.push('pixabay');
  if (keys.pexels) list.push('pexels');
  return list;
}

function resolveSafeClientTarget(slug, rawRelPath) {
  if (!rawRelPath || typeof rawRelPath !== 'string') {
    return { error: 'missing asset path' };
  }
  if (rawRelPath.includes('\\')) {
    return { error: `backslashes forbidden in asset path "${rawRelPath}"` };
  }
  if (rawRelPath.startsWith('/') || /^[A-Za-z]:/.test(rawRelPath)) {
    return { error: `absolute paths forbidden in asset path "${rawRelPath}"` };
  }
  const normalized = normalizeAssetPath(rawRelPath);
  if (!normalized || normalized.split('/').includes('..')) {
    return { error: `unsafe relative path "${rawRelPath}"` };
  }
  const clientDir = path.resolve(CLIENTS_DIR, slug);
  const fullPath = path.resolve(clientDir, normalized);
  if (!fullPath.startsWith(clientDir + path.sep)) {
    return { error: `path escapes client workspace "${rawRelPath}"` };
  }
  return {
    normalized,
    fullPath,
    displayPath: `clients/${slug}/${normalized}`,
  };
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      'User-Agent': 'VideoFactory-StockFetcher/1.0',
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }
  return res.json();
}

function matchesOrientation(width, height, orientation) {
  if (!width || !height) return false;
  if (orientation === 'landscape') return width > height;
  if (orientation === 'square') return Math.abs(width - height) <= Math.round(Math.max(width, height) * 0.08);
  return height > width; // default 'portrait'
}

function withinSafeVideoBounds(width, height, requireMinEdge = true) {
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  if (w <= 0 || h <= 0) return false;
  const maxEdge = Math.max(w, h);
  if (maxEdge > MAX_VIDEO_DIMENSION) return false;
  if (requireMinEdge && maxEdge < MIN_PREFERRED_VIDEO_EDGE) return false;
  return true;
}

async function searchPixabayVideo(query, orientation, apiKey) {
  const url =
    `https://pixabay.com/api/videos/?key=${encodeURIComponent(apiKey)}` +
    `&q=${encodeURIComponent(query)}&safesearch=true&per_page=20`;

  const data = await fetchJson(url);
  const hits = Array.isArray(data?.hits) ? data.hits : [];

  const safeHits = hits.filter((hit) => {
    const blocked = findBlockedStockKeyword([
      hit?.tags,
      hit?.pageURL,
      hit?.user,
      hit?.videos?.large?.url,
      hit?.videos?.medium?.url,
    ]);
    return blocked === null;
  });

  // Pass 1: Strictly prefer requested orientation (portrait: height > width, 720 <= height <= 1920)
  for (const hit of safeHits) {
    for (const tier of ['large', 'medium']) {
      const variant = hit?.videos?.[tier];
      if (
        variant?.url &&
        matchesOrientation(variant.width, variant.height, orientation) &&
        withinSafeVideoBounds(variant.width, variant.height, true)
      ) {
        return {
          provider: 'pixabay',
          assetId: String(hit.id),
          author: hit.user || 'Pixabay Contributor',
          url: hit.pageURL || `https://pixabay.com/videos/id-${hit.id}/`,
          downloadUrl: variant.url,
          width: variant.width,
          height: variant.height,
        };
      }
    }
  }

  // Pass 2: Fallback to clean `medium` HD (<= 1920) since Remotion objectFit: 'cover' crops cleanly
  for (const hit of safeHits) {
    for (const tier of ['medium', 'large']) {
      const variant = hit?.videos?.[tier];
      if (variant?.url && withinSafeVideoBounds(variant.width, variant.height, true)) {
        return {
          provider: 'pixabay',
          assetId: String(hit.id),
          author: hit.user || 'Pixabay Contributor',
          url: hit.pageURL || `https://pixabay.com/videos/id-${hit.id}/`,
          downloadUrl: variant.url,
          width: variant.width,
          height: variant.height,
        };
      }
    }
  }

  return null;
}

async function searchPexelsVideo(query, orientation, apiKey) {
  const url =
    `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}` +
    `&orientation=${encodeURIComponent(orientation)}&size=medium&per_page=15`;

  const data = await fetchJson(url, {
    headers: { Authorization: apiKey },
  });
  const videos = Array.isArray(data?.videos) ? data.videos : [];

  const safeVideos = videos.filter((vid) => {
    const blocked = findBlockedStockKeyword([
      vid?.url,
      vid?.user?.name,
      ...(Array.isArray(vid?.tags) ? vid.tags.map(String) : []),
    ]);
    return blocked === null;
  });

  // Pass 1: Strict orientation match within <= 1920
  for (const vid of safeVideos) {
    const files = Array.isArray(vid?.video_files) ? vid.video_files : [];
    const mp4s = files.filter((f) => f?.link && (!f.file_type || f.file_type === 'video/mp4'));
    for (const file of mp4s) {
      if (
        matchesOrientation(file.width, file.height, orientation) &&
        withinSafeVideoBounds(file.width, file.height, true)
      ) {
        return {
          provider: 'pexels',
          assetId: String(vid.id),
          author: vid?.user?.name || 'Pexels Contributor',
          url: vid.url || `https://www.pexels.com/video/${vid.id}/`,
          downloadUrl: file.link,
          width: file.width,
          height: file.height,
        };
      }
    }
  }

  // Pass 2: Clean HD MP4 <= 1920
  for (const vid of safeVideos) {
    const files = Array.isArray(vid?.video_files) ? vid.video_files : [];
    const mp4s = files.filter((f) => f?.link && (!f.file_type || f.file_type === 'video/mp4'));
    for (const file of mp4s) {
      if (withinSafeVideoBounds(file.width, file.height, true)) {
        return {
          provider: 'pexels',
          assetId: String(vid.id),
          author: vid?.user?.name || 'Pexels Contributor',
          url: vid.url || `https://www.pexels.com/video/${vid.id}/`,
          downloadUrl: file.link,
          width: file.width,
          height: file.height,
        };
      }
    }
  }

  return null;
}

function buildUnsplashSizedUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.set('w', '1080');
    parsed.searchParams.set('q', '85');
    return parsed.toString();
  } catch {
    const sep = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${sep}w=1080&q=85`;
  }
}

async function searchUnsplashPhoto(query, orientation, accessKey) {
  const unsplashOrientation = orientation === 'square' ? 'squarish' : orientation;
  const url =
    `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}` +
    `&orientation=${encodeURIComponent(unsplashOrientation)}&content_filter=high&per_page=10`;

  const data = await fetchJson(url, {
    headers: {
      Authorization: `Client-ID ${accessKey}`,
      'Accept-Version': 'v1',
    },
  });
  const results = Array.isArray(data?.results) ? data.results : [];

  for (const photo of results) {
    const tagTitles = Array.isArray(photo?.tags)
      ? photo.tags.map((t) => (typeof t === 'string' ? t : t?.title || ''))
      : [];
    const blocked = findBlockedStockKeyword([
      photo?.description,
      photo?.alt_description,
      photo?.slug,
      photo?.links?.html,
      ...tagTitles,
    ]);
    if (blocked !== null) {
      continue;
    }

    const baseUrl = photo?.urls?.regular || photo?.urls?.full;
    if (!baseUrl) {
      continue;
    }

    return {
      provider: 'unsplash',
      assetId: String(photo.id),
      author: photo?.user?.name || photo?.user?.username || 'Unsplash Photographer',
      url: photo?.links?.html || `https://unsplash.com/photos/${photo.id}`,
      downloadUrl: buildUnsplashSizedUrl(baseUrl),
      width: photo?.width,
      height: photo?.height,
    };
  }

  return null;
}

async function searchPixabayPhoto(query, orientation, apiKey) {
  const pixabayOrientation =
    orientation === 'portrait' ? 'vertical' : orientation === 'landscape' ? 'horizontal' : 'all';
  const url =
    `https://pixabay.com/api/?key=${encodeURIComponent(apiKey)}` +
    `&q=${encodeURIComponent(query)}&image_type=photo` +
    `&orientation=${encodeURIComponent(pixabayOrientation)}&safesearch=true&per_page=15`;

  const data = await fetchJson(url);
  const hits = Array.isArray(data?.hits) ? data.hits : [];

  for (const hit of hits) {
    const blocked = findBlockedStockKeyword([
      hit?.tags,
      hit?.pageURL,
      hit?.user,
      hit?.largeImageURL,
    ]);
    if (blocked !== null) {
      continue;
    }

    const imageUrl = hit?.largeImageURL || hit?.webformatURL;
    if (!imageUrl) {
      continue;
    }

    return {
      provider: 'pixabay',
      assetId: String(hit.id),
      author: hit.user || 'Pixabay Contributor',
      url: hit.pageURL || `https://pixabay.com/photos/id-${hit.id}/`,
      downloadUrl: imageUrl,
      width: hit?.imageWidth,
      height: hit?.imageHeight,
    };
  }

  return null;
}

async function searchPexelsPhoto(query, orientation, apiKey) {
  const url =
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}` +
    `&orientation=${encodeURIComponent(orientation)}&per_page=15`;

  const data = await fetchJson(url, {
    headers: { Authorization: apiKey },
  });
  const photos = Array.isArray(data?.photos) ? data.photos : [];

  for (const photo of photos) {
    const blocked = findBlockedStockKeyword([photo?.alt, photo?.url, photo?.photographer]);
    if (blocked !== null) {
      continue;
    }

    const imageUrl = photo?.src?.large2x || photo?.src?.portrait || photo?.src?.large;
    if (!imageUrl) {
      continue;
    }

    return {
      provider: 'pexels',
      assetId: String(photo.id),
      author: photo?.photographer || 'Pexels Photographer',
      url: photo?.url || `https://www.pexels.com/photo/${photo.id}/`,
      downloadUrl: imageUrl,
      width: photo?.width,
      height: photo?.height,
    };
  }

  return null;
}

async function resolveFromWaterfall({ mediaType, query, orientation, keys }) {
  const errors = [];

  if (mediaType === 'video') {
    if (keys.pixabay) {
      try {
        const hit = await searchPixabayVideo(query, orientation, keys.pixabay);
        if (hit) return { candidate: hit, errors };
      } catch (err) {
        errors.push(`pixabay: ${redactSecrets(err?.message || err, keys)}`);
      }
    }
    if (keys.pexels) {
      try {
        const hit = await searchPexelsVideo(query, orientation, keys.pexels);
        if (hit) return { candidate: hit, errors };
      } catch (err) {
        errors.push(`pexels: ${redactSecrets(err?.message || err, keys)}`);
      }
    }
    return { candidate: null, errors };
  }

  // Image waterfall: Unsplash -> Pixabay -> Pexels
  if (keys.unsplash) {
    try {
      const hit = await searchUnsplashPhoto(query, orientation, keys.unsplash);
      if (hit) return { candidate: hit, errors };
    } catch (err) {
      errors.push(`unsplash: ${redactSecrets(err?.message || err, keys)}`);
    }
  }
  if (keys.pixabay) {
    try {
      const hit = await searchPixabayPhoto(query, orientation, keys.pixabay);
      if (hit) return { candidate: hit, errors };
    } catch (err) {
      errors.push(`pixabay: ${redactSecrets(err?.message || err, keys)}`);
    }
  }
  if (keys.pexels) {
    try {
      const hit = await searchPexelsPhoto(query, orientation, keys.pexels);
      if (hit) return { candidate: hit, errors };
    } catch (err) {
      errors.push(`pexels: ${redactSecrets(err?.message || err, keys)}`);
    }
  }

  return { candidate: null, errors };
}

async function downloadAtomically(downloadUrl, targetFullPath, keys) {
  const dir = path.dirname(targetFullPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${targetFullPath}.${process.pid}.tmp`;

  try {
    const res = await fetch(downloadUrl, {
      headers: {
        'User-Agent': 'VideoFactory-StockFetcher/1.0',
      },
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });

    if (!res.ok || !res.body) {
      throw new Error(`Download failed with HTTP ${res.status} ${res.statusText}`);
    }

    const fileStream = fs.createWriteStream(tmpPath);
    await pipeline(Readable.fromWeb(res.body), fileStream);

    const stat = fs.statSync(tmpPath);
    if (!stat.isFile() || stat.size < 512) {
      throw new Error(`Downloaded payload unexpectedly small (${stat.size} bytes)`);
    }

    fs.renameSync(tmpPath, targetFullPath);
    return stat.size;
  } catch (err) {
    if (fs.existsSync(tmpPath)) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        // ignore cleanup error
      }
    }
    throw new Error(redactSecrets(err?.message || err, keys));
  }
}

function writeAttributionManifest(slug, newEntries) {
  if (!Array.isArray(newEntries) || newEntries.length === 0) {
    return null;
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const manifestPath = path.join(OUTPUT_DIR, `stock-manifest-${slug}.json`);

  let existingItems = [];
  if (fs.existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (Array.isArray(parsed?.items)) {
        existingItems = parsed.items;
      }
    } catch {
      existingItems = [];
    }
  }

  const byTarget = new Map();
  for (const item of existingItems) {
    if (item?.targetPath) {
      byTarget.set(item.targetPath, item);
    }
  }
  for (const item of newEntries) {
    byTarget.set(item.targetPath, item);
  }

  const payload = {
    slug,
    updatedAt: new Date().toISOString(),
    items: Array.from(byTarget.values()),
  };

  fs.writeFileSync(manifestPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return path.relative(ROOT_DIR, manifestPath);
}

function resolveTargetSlugs(slugArg) {
  if (slugArg === 'all') {
    if (!fs.existsSync(CLIENTS_DIR)) return [];
    return fs
      .readdirSync(CLIENTS_DIR, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith('.') && e.name !== '_template')
      .map((e) => e.name)
      .sort();
  }
  return [slugArg];
}

async function processClient(slug, videoIdArg, { dryRun, strict, keys }) {
  const batchPath = path.join(CLIENTS_DIR, slug, 'batch.json');
  if (!fs.existsSync(batchPath)) {
    throw new Error(`Missing clients/${slug}/batch.json`);
  }

  const batch = JSON.parse(fs.readFileSync(batchPath, 'utf8'));
  const allVideos = Array.isArray(batch?.videos) ? batch.videos : [];
  let jobs;

  if (videoIdArg) {
    const found = allVideos.find((v) => v && v.id === videoIdArg);
    if (!found) {
      throw new Error(`Video job "${videoIdArg}" not found in clients/${slug}/batch.json`);
    }
    jobs = [found];
  } else {
    jobs = allVideos.filter((v) => v && v.enabled !== false);
  }

  const hasAnyKey = Boolean(keys.pixabay || keys.unsplash || keys.pexels);
  const configuredProviders = [
    ...(keys.pixabay ? ['pixabay'] : []),
    ...(keys.unsplash ? ['unsplash'] : []),
    ...(keys.pexels ? ['pexels'] : []),
  ];

  console.log(`\n=== VideoFactory Auto-Stock Fetcher: ${slug}${videoIdArg ? `/${videoIdArg}` : ''} ===`);
  console.log(
    `Mode: ${dryRun ? 'DRY-RUN' : strict ? 'LIVE (strict)' : 'LIVE'} | Configured keys: ${
      configuredProviders.length > 0 ? configuredProviders.join(', ') : 'none'
    }`
  );

  const pendingTasks = [];
  let skippedExists = 0;
  let skippedNoQuery = 0;
  let strictFailures = 0;

  for (const job of jobs) {
    const scenes = Array.isArray(job?.scenes) ? job.scenes : [];
    for (let idx = 0; idx < scenes.length; idx++) {
      const scene = scenes[idx];
      if (!scene || (scene.type !== 'broll_text' && scene.type !== 'image_text')) {
        continue;
      }

      const isVideo = scene.type === 'broll_text';
      const mediaType = isVideo ? 'video' : 'image';
      const rawPath = isVideo ? scene.videoPath : scene.imagePath;
      const rawQuery = typeof scene.stockQuery === 'string' ? scene.stockQuery.trim() : '';
      const orientation = SUPPORTED_STOCK_ORIENTATIONS.has(scene.stockOrientation)
        ? scene.stockOrientation
        : 'portrait';

      if (!rawPath) {
        if (rawQuery) {
          console.warn(
            `  [WARN] [${job.id} scene#${idx}] stockQuery="${rawQuery}" specified without ${
              isVideo ? 'videoPath' : 'imagePath'
            } — skipping`
          );
          if (strict) strictFailures++;
        }
        continue;
      }

      const target = resolveSafeClientTarget(slug, rawPath);
      if (target.error) {
        console.warn(`  [WARN] [${job.id} scene#${idx}] ${target.error}`);
        if (strict) strictFailures++;
        continue;
      }

      // 1. Cache-First Priority: Google Flow / Google Drive local asset always wins
      if (fs.existsSync(target.fullPath) && fs.statSync(target.fullPath).isFile() && fs.statSync(target.fullPath).size > 0) {
        console.log(`  [SKIP - EXISTS] ${target.displayPath}`);
        skippedExists++;
        continue;
      }

      // 2. Missing locally, no stockQuery configured
      if (!rawQuery) {
        console.log(
          `  [SKIP - NO QUERY] ${target.displayPath} (no stockQuery; Remotion styled fallback will be used)`
        );
        skippedNoQuery++;
        continue;
      }

      // 3. Brand-Safe Content Filter on query itself
      const blockedTerm = findBlockedStockKeyword(rawQuery);
      if (blockedTerm) {
        console.warn(
          `  [BLOCKED] ${target.displayPath} — stockQuery "${rawQuery}" contains off-brand keyword "${blockedTerm}"`
        );
        if (strict) strictFailures++;
        continue;
      }

      pendingTasks.push({
        jobId: job.id,
        sceneIdx: idx,
        sceneType: scene.type,
        mediaType,
        orientation,
        query: rawQuery,
        target,
      });
    }
  }

  // Dry-run mode: report exact plan without making any network requests
  if (dryRun) {
    if (pendingTasks.length === 0) {
      console.log(
        `  [DRY-RUN] 0 pending stockQuery downloads (exists=${skippedExists}, noQuery=${skippedNoQuery}).`
      );
    } else {
      for (const task of pendingTasks) {
        const providers = getActiveProviders(task.mediaType, keys);
        console.log(
          `  [DRY-RUN] type=${task.mediaType} orientation=${task.orientation} target="${
            task.target.displayPath
          }" query="${task.query}" providers=[${
            providers.length > 0 ? providers.join(' -> ') : 'none (set PIXABAY_API_KEY / UNSPLASH_ACCESS_KEY / PEXELS_API_KEY)'
          }]`
        );
      }
    }
    return { downloaded: 0, strictFailures: 0 };
  }

  // Graceful no-key handling
  if (!hasAnyKey) {
    console.warn(
      '[WARN] No stock API key set (PIXABAY_API_KEY / UNSPLASH_ACCESS_KEY / PEXELS_API_KEY) — skipping auto-fetch; styled fallback will be used'
    );
    if (strict && pendingTasks.length > 0) {
      strictFailures += pendingTasks.length;
    }
    return { downloaded: 0, strictFailures };
  }

  if (pendingTasks.length === 0) {
    console.log(
      `  [DONE] Nothing to fetch for ${slug} (exists=${skippedExists}, noQuery=${skippedNoQuery}).`
    );
    return { downloaded: 0, strictFailures };
  }

  // Deduplicate identical target paths within the same client batch
  const seenTargets = new Set();
  const manifestEntries = [];
  let downloaded = 0;

  for (const task of pendingTasks) {
    if (seenTargets.has(task.target.fullPath) && fs.existsSync(task.target.fullPath)) {
      console.log(`  [SKIP - EXISTS] ${task.target.displayPath}`);
      continue;
    }

    const providers = getActiveProviders(task.mediaType, keys);
    if (providers.length === 0) {
      console.warn(
        `  [WARN] No compatible ${task.mediaType} provider key set for ${task.target.displayPath} — skipping; styled fallback will be used`
      );
      if (strict) strictFailures++;
      continue;
    }

    console.log(
      `  [FETCH] ${task.target.displayPath} (${task.mediaType}, ${task.orientation}) <- query="${
        task.query
      }" via [${providers.join(' -> ')}]`
    );

    const { candidate, errors } = await resolveFromWaterfall({
      mediaType: task.mediaType,
      query: task.query,
      orientation: task.orientation,
      keys,
    });

    if (!candidate) {
      const errDetail = errors.length > 0 ? ` (${errors.join('; ')})` : '';
      console.warn(
        `  [MISS] No brand-safe ${task.mediaType} match found for "${task.query}"${errDetail} — Remotion styled fallback will be used`
      );
      if (strict) strictFailures++;
      continue;
    }

    try {
      const bytes = await downloadAtomically(candidate.downloadUrl, task.target.fullPath, keys);
      const kb = (bytes / 1024).toFixed(1);
      seenTargets.add(task.target.fullPath);
      downloaded++;

      console.log(
        `  [SAVED] ${task.target.displayPath} (${kb} KB) from ${candidate.provider} #${candidate.assetId} by ${candidate.author}`
      );

      manifestEntries.push({
        videoId: task.jobId,
        sceneType: task.sceneType,
        targetPath: task.target.displayPath,
        query: task.query,
        orientation: task.orientation,
        provider: candidate.provider,
        assetId: candidate.assetId,
        author: candidate.author,
        url: candidate.url,
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn(
        `  [WARN] Failed downloading ${task.target.displayPath} from ${candidate.provider}: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
      if (strict) strictFailures++;
    }
  }

  const manifestRelPath = writeAttributionManifest(slug, manifestEntries);
  if (manifestRelPath) {
    console.log(`  [MANIFEST] Attribution saved -> ${manifestRelPath}`);
  }

  return { downloaded, strictFailures };
}

async function main() {
  const { slugArg, videoIdArg, dryRun, strict, help } = parseArgs(process.argv.slice(2));

  if (help) {
    printUsage();
    process.exit(0);
  }

  if (!slugArg) {
    printUsage();
    process.exit(1);
  }

  const keys = getEnvKeys();
  const slugs = resolveTargetSlugs(slugArg);

  if (slugs.length === 0) {
    console.error(`No client workspaces found for "${slugArg}".`);
    process.exit(1);
  }

  let totalDownloaded = 0;
  let totalStrictFailures = 0;

  for (const slug of slugs) {
    const { downloaded, strictFailures } = await processClient(
      slug,
      slugArg === 'all' ? '' : videoIdArg,
      { dryRun, strict, keys }
    );
    totalDownloaded += downloaded;
    totalStrictFailures += strictFailures;
  }

  if (totalStrictFailures > 0) {
    console.error(
      `\n[FAIL] Auto-stock fetch completed with ${totalStrictFailures} unresolved strict item(s).`
    );
    process.exit(1);
  }

  if (totalDownloaded > 0) {
    console.log(`\n[OK] Auto-stock fetch complete (${totalDownloaded} asset(s) downloaded).\n`);
  } else {
    console.log('');
  }
}

main().catch((err) => {
  const keys = getEnvKeys();
  console.error(`Auto-stock fetch error: ${redactSecrets(err?.message || err, keys)}`);
  process.exit(1);
});
