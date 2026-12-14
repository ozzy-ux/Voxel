import test from 'node:test';
import assert from 'node:assert/strict';
import { canToggleUserMute, isEffectivelyMuted } from './mute';

const audible = {
  userMuted: false,
  sdkMuted: false,
  adMuted: false,
  pageHidden: false,
};

test('sound stays on only when every mute source is off', () => {
  assert.equal(isEffectivelyMuted(audible), false);
});

test('CrazyGames muteAudio overrides an in-game unmute', () => {
  assert.equal(isEffectivelyMuted({ ...audible, sdkMuted: true }), true);
  assert.equal(canToggleUserMute(true), false);
  assert.equal(canToggleUserMute(false), true);
});

test('an ad and a hidden tab each silence the game', () => {
  assert.equal(isEffectivelyMuted({ ...audible, adMuted: true }), true);
  assert.equal(isEffectivelyMuted({ ...audible, pageHidden: true }), true);
});
