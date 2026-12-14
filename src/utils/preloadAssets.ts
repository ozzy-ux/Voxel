import { publicUrl } from '../platform/publicUrl';
import { PARTY_GAMES } from './games';

const decodedImageCache = new Map<string, HTMLImageElement>();
let preloadStarted = false;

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

export function preloadHubAssets(): void {
  if (typeof window === 'undefined' || preloadStarted) return;
  preloadStarted = true;
  preloadSingleImage(publicUrl('assets/title-bg.webp'));
  for (const game of PARTY_GAMES) {
    preloadSingleImage(game.thumbnailUrl);
  }
}
