import { publicUrl, withBase } from '../platform/publicUrl';
import { PARTY_GAMES } from './games';

const decodedImageCache = new Map<string, HTMLImageElement>();
let preloadStarted = false;
let engineWarmupStarted = false;

export const ENGINE_ASSET_PATHS = [
  'fonts/fonts.css',
  'game-common.css',
  'bridge.js',
  'vendor/three.min.js',
  'voxel-shared.js',
  'podium.html',
] as const;

export function getEnginePreloadUrls(base = './'): string[] {
  return ENGINE_ASSET_PATHS.map((assetPath) => withBase(base, assetPath));
}

export function createPrefetchTracker() {
  const seen = new Set<string>();
  return {
    claim(url: string): boolean {
      if (!url || seen.has(url)) return false;
      seen.add(url);
      return true;
    },
    has(url: string): boolean {
      return seen.has(url);
    },
    size(): number {
      return seen.size;
    },
  };
}

const documentPrefetchTracker = createPrefetchTracker();

export function prefetchDocument(url: string): void {
  if (typeof window === 'undefined' || !documentPrefetchTracker.claim(url)) return;
  if (typeof fetch === 'function') {
    fetch(url, { credentials: 'same-origin' }).catch(() => {
      // Ignore network cancellation during navigation
    });
  }
}

export function preloadSingleImage(url: string): void {
  if (typeof window === 'undefined' || decodedImageCache.has(url)) return;
  const img = new Image();
  img.decoding = 'sync';
  img.referrerPolicy = 'no-referrer';
  img.src = url;
  decodedImageCache.set(url, img);
  if (typeof img.decode === 'function') {
    img.decode().catch(() => {
      // Ignore decode interruption; browser cache still retains fetched asset
    });
  }
}

function scheduleIdle(cb: () => void, delayMs = 120): void {
  if (typeof window === 'undefined') return;
  const win = window as Window & {
    requestIdleCallback?: (callback: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(cb, { timeout: delayMs + 250 });
  } else {
    window.setTimeout(cb, delayMs);
  }
}

export function warmUpThreeEngine(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || engineWarmupStarted) {
    return;
  }
  engineWarmupStarted = true;

  scheduleIdle(() => {
    for (const assetPath of ENGINE_ASSET_PATHS) {
      prefetchDocument(publicUrl(assetPath));
    }

    if (!document.body) return;
    const iframe = document.createElement('iframe');
    iframe.src = publicUrl('warmup.html');
    iframe.title = '3D engine warmup';
    iframe.tabIndex = -1;
    iframe.setAttribute('aria-hidden', 'true');
    iframe.className =
      'fixed -left-[9999px] -top-[9999px] h-px w-px opacity-0 pointer-events-none border-0';

    let cleaned = false;
    let fallbackTimer = 0;

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      window.removeEventListener('message', onMessage);
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      iframe.remove();
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      if (event.data?.source === 'voxel-party-warmup' && event.data?.type === 'warmup:done') {
        cleanup();
      }
    };

    window.addEventListener('message', onMessage);
    fallbackTimer = window.setTimeout(cleanup, 4000);
    document.body.appendChild(iframe);
  }, 120);
}

export interface PreloadHubOptions {
  skipEngineWarmup?: boolean;
}

export function preloadHubAssets(options: PreloadHubOptions = {}): void {
  if (typeof window === 'undefined' || preloadStarted) return;
  preloadStarted = true;
  preloadSingleImage(publicUrl('assets/title-bg.webp'));
  for (const game of PARTY_GAMES) {
    preloadSingleImage(game.thumbnailUrl);
  }
  if (!options.skipEngineWarmup) {
    warmUpThreeEngine();
  }
}
