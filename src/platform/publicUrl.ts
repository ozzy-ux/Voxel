/** Join a Vite `base` with a path inside `public/`. */
export function withBase(base: string, assetPath: string): string {
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${assetPath.replace(/^\/+/, '')}`;
}

/**
 * URL for a file in `public/`. Uses Vite's base so the CrazyGames build,
 * which is served from a subfolder, still resolves assets.
 */
export function publicUrl(assetPath: string): string {
  return withBase(readViteBase(), assetPath);
}

function readViteBase(): string {
  try {
    const base = import.meta.env?.BASE_URL;
    if (typeof base === 'string' && base.length > 0) {
      return base;
    }
  } catch {
    // The Node test runner has no Vite env object.
  }
  return '/';
}
