import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isDocumentFullscreen,
  isFullscreenSupported,
  shouldAutoEnterFullscreen,
} from './fullscreen.ts';

test('isFullscreenSupported detects standard and webkit fullscreen support safely', () => {
  assert.equal(isFullscreenSupported(undefined), false);
  assert.equal(
    isFullscreenSupported({
      fullscreenEnabled: true,
      documentElement: { requestFullscreen: async () => {} },
    } as never),
    true
  );
  assert.equal(
    isFullscreenSupported({
      webkitFullscreenEnabled: true,
      documentElement: { webkitRequestFullscreen: async () => {} },
    } as never),
    true
  );
  assert.equal(
    isFullscreenSupported({
      fullscreenEnabled: false,
      documentElement: { requestFullscreen: async () => {} },
    } as never),
    false
  );
});

test('isDocumentFullscreen reads standard and webkit active elements', () => {
  assert.equal(isDocumentFullscreen(undefined), false);
  assert.equal(isDocumentFullscreen({ fullscreenElement: null } as never), false);
  assert.equal(isDocumentFullscreen({ fullscreenElement: {} } as never), true);
  assert.equal(isDocumentFullscreen({ webkitFullscreenElement: {} } as never), true);
});

test('shouldAutoEnterFullscreen respects support, active state, and user opt-out', () => {
  assert.equal(
    shouldAutoEnterFullscreen({ supported: true, isFullscreen: false, userOptedOut: false }),
    true
  );
  assert.equal(
    shouldAutoEnterFullscreen({ supported: false, isFullscreen: false, userOptedOut: false }),
    false
  );
  assert.equal(
    shouldAutoEnterFullscreen({ supported: true, isFullscreen: true, userOptedOut: false }),
    false
  );
  assert.equal(
    shouldAutoEnterFullscreen({ supported: true, isFullscreen: false, userOptedOut: true }),
    false
  );
});
