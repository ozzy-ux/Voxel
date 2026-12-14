type FullscreenDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function isFullscreenSupported(doc: FullscreenDocument | undefined = typeof document !== 'undefined' ? (document as FullscreenDocument) : undefined): boolean {
  if (!doc) return false;
  const el = doc.documentElement as FullscreenElement | null;
  if (!el) return false;
  const enabled = Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
  const hasMethod = typeof el.requestFullscreen === 'function' || typeof el.webkitRequestFullscreen === 'function';
  return enabled && hasMethod;
}

export function isDocumentFullscreen(doc: FullscreenDocument | undefined = typeof document !== 'undefined' ? (document as FullscreenDocument) : undefined): boolean {
  if (!doc) return false;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function enterFullscreen(lockLandscape = false): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  if (!isFullscreenSupported(doc)) return false;
  if (isDocumentFullscreen(doc)) return true;

  const el = doc.documentElement as FullscreenElement;
  try {
    if (typeof el.requestFullscreen === 'function') {
      await el.requestFullscreen();
    } else if (typeof el.webkitRequestFullscreen === 'function') {
      await el.webkitRequestFullscreen();
    }
    if (lockLandscape && typeof screen !== 'undefined') {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        orientation.lock('landscape').catch(() => {});
      }
    }
    return true;
  } catch {
    return false;
  }
}

export async function exitFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  const doc = document as FullscreenDocument;
  if (!isDocumentFullscreen(doc)) return;
  try {
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore exit failures when browser already left fullscreen
  }
}

export function shouldAutoEnterFullscreen(opts: {
  supported: boolean;
  isFullscreen: boolean;
  userOptedOut: boolean;
}): boolean {
  return opts.supported && !opts.isFullscreen && !opts.userOptedOut;
}
