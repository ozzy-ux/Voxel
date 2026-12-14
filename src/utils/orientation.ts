export type LayoutTier = 'compact-landscape' | 'standard';

export interface ViewportMetrics {
  width: number;
  height: number;
  isCoarsePointer: boolean;
}

/**
 * Mobile devices in portrait orientation must prompt the user to rotate
 * their phone to landscape. Desktop viewports (and mobile already in landscape)
 * proceed directly to the game UI.
 */
export function shouldShowRotatePrompt({
  width,
  height,
  isCoarsePointer,
}: ViewportMetrics): boolean {
  if (width <= 0 || height <= 0) {
    return false;
  }
  const isPortrait = height > width;
  if (!isPortrait) {
    return false;
  }
  return isCoarsePointer || width <= 768;
}

/**
 * Distinguishes compact mobile landscape screens (e.g. 844x390 or 667x375)
 * from spacious desktop/tablet landscape viewports.
 */
export function getResponsiveLayoutTier(width: number, height: number): LayoutTier {
  if (height <= 520 || width <= 920) {
    return 'compact-landscape';
  }
  return 'standard';
}
