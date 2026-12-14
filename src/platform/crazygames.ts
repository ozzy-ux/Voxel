export interface CrazyGamesSettings {
  muteAudio?: boolean;
  disableChat?: boolean;
}

export interface CrazyGamesAdError {
  code?: string;
  message?: string;
}

export interface CrazyGamesAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: CrazyGamesAdError) => void;
}

export interface CrazyGamesAdModule {
  requestAd: (type: 'midgame' | 'rewarded', callbacks?: CrazyGamesAdCallbacks) => void;
}

export interface CrazyGamesSdk {
  init: () => Promise<void>;
  game: {
    loadingStart: () => void;
    loadingStop: () => void;
    gameplayStart: () => void;
    gameplayStop: () => void;
    happytime?: () => void;
    settings?: CrazyGamesSettings;
    addSettingsChangeListener?: (listener: (settings: CrazyGamesSettings) => void) => void;
    removeSettingsChangeListener?: (listener: (settings: CrazyGamesSettings) => void) => void;
  };
  ad?: CrazyGamesAdModule;
}

export interface CrazyGamesBoot {
  available: boolean;
}

declare global {
  interface Window {
    CrazyGames?: { SDK: CrazyGamesSdk };
    voxelPartyCrazyGames?: Promise<CrazyGamesBoot>;
  }
}

/** Production builds set this so the game opens straight into a match. */
export const isCrazyGamesBuild = readPlatform() === 'crazygames';

function readPlatform(): string | undefined {
  try {
    return import.meta.env?.VITE_PLATFORM;
  } catch {
    return undefined;
  }
}

export function readSdkMute(settings: CrazyGamesSettings | null | undefined): boolean {
  return Boolean(settings?.muteAudio);
}

export async function whenCrazyGamesReady(): Promise<CrazyGamesSdk | null> {
  if (typeof window === 'undefined') return null;
  try {
    if (window.voxelPartyCrazyGames) {
      const boot = await Promise.race([
        window.voxelPartyCrazyGames,
        new Promise<CrazyGamesBoot>((resolve) => {
          globalThis.setTimeout(() => resolve({ available: false }), 8000);
        }),
      ]);
      // Init failed outside the portal. Skip every SDK call so a results
      // screen is not left waiting on an ad request that never returns.
      if (!boot.available) return null;
    }
  } catch {
    return null;
  }
  return window.CrazyGames?.SDK ?? null;
}

let loadingStopped = false;

/** Tell CrazyGames the player can interact. Safe to call more than once. */
export async function signalLoadingComplete(): Promise<void> {
  if (loadingStopped) return;
  const sdk = await whenCrazyGamesReady();
  if (!sdk) return;
  loadingStopped = true;
  try {
    sdk.game.loadingStop();
  } catch {
    loadingStopped = false;
  }
}

export async function reportGameplayStart(): Promise<void> {
  const sdk = await whenCrazyGamesReady();
  try {
    sdk?.game.gameplayStart();
  } catch {
    // The SDK is absent in local play.
  }
}

export async function reportGameplayStop(): Promise<void> {
  const sdk = await whenCrazyGamesReady();
  try {
    sdk?.game.gameplayStop();
  } catch {
    // The SDK is absent in local play.
  }
}

export async function reportHappytime(): Promise<void> {
  const sdk = await whenCrazyGamesReady();
  try {
    sdk?.game.happytime?.();
  } catch {
    // Optional celebratory hook; ignore if unavailable.
  }
}

export async function listenForSdkMute(onChange: (muted: boolean) => void): Promise<() => void> {
  const sdk = await whenCrazyGamesReady();
  if (!sdk) {
    onChange(false);
    return () => {};
  }
  const listener = (settings: CrazyGamesSettings) => {
    onChange(readSdkMute(settings));
  };
  onChange(readSdkMute(sdk.game.settings));
  try {
    sdk.game.addSettingsChangeListener?.(listener);
  } catch {
    // Local SDK builds can omit the listener.
  }
  return () => {
    try {
      sdk.game.removeSettingsChangeListener?.(listener);
    } catch {
      // Ignore a missing listener during teardown.
    }
  };
}

export interface MidgameAdHooks {
  onStarted: () => void;
  onSettled: () => void;
}

const AD_TIMEOUT_MS = 90_000;

/**
 * Request a midgame ad. `onSettled` always runs, including when no ad is
 * available, so a cooldown or Basic Launch `adsDisabled` error never traps
 * the player on the results screen.
 */
export function requestMidgameAd(
  requestAd: CrazyGamesAdModule['requestAd'] | null | undefined,
  hooks: MidgameAdHooks,
  timeoutMs = AD_TIMEOUT_MS
): void {
  if (!requestAd) {
    hooks.onSettled();
    return;
  }

  let settled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const settle = () => {
    if (settled) return;
    settled = true;
    if (timer !== undefined) globalThis.clearTimeout(timer);
    hooks.onSettled();
  };
  timer = globalThis.setTimeout(settle, timeoutMs);

  try {
    requestAd('midgame', {
      adStarted: () => {
        if (!settled) hooks.onStarted();
      },
      adFinished: settle,
      adError: settle,
    });
  } catch {
    settle();
  }
}

export async function requestPortalMidgameAd(hooks: MidgameAdHooks): Promise<void> {
  const sdk = await whenCrazyGamesReady();
  const requestAd = sdk?.ad?.requestAd;
  requestMidgameAd(requestAd ? requestAd.bind(sdk.ad) : null, hooks);
}
