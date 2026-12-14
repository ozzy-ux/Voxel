export interface MuteInputs {
  userMuted: boolean;
  /** CrazyGames `settings.muteAudio`. This wins over the in-game toggle. */
  sdkMuted: boolean;
  /** True only while a video ad is actually playing. */
  adMuted: boolean;
  pageHidden: boolean;
}

/**
 * Audio plays only when the player, the portal, the ad break, and the tab
 * all allow it. Portal mute cannot be overridden from inside the game.
 */
export function isEffectivelyMuted(input: MuteInputs): boolean {
  return input.userMuted || input.sdkMuted || input.adMuted || input.pageHidden;
}

export function canToggleUserMute(sdkMuted: boolean): boolean {
  return !sdkMuted;
}
