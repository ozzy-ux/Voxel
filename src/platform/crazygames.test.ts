import test from 'node:test';
import assert from 'node:assert/strict';
import { readSdkMute, requestMidgameAd, type CrazyGamesAdCallbacks } from './crazygames';

test('readSdkMute follows muteAudio only', () => {
  assert.equal(readSdkMute(undefined), false);
  assert.equal(readSdkMute({}), false);
  assert.equal(readSdkMute({ muteAudio: true }), true);
  assert.equal(readSdkMute({ muteAudio: false, disableChat: true }), false);
});

test('requestMidgameAd continues immediately when ads are unavailable', () => {
  let started = 0;
  let settled = 0;
  requestMidgameAd(null, {
    onStarted: () => {
      started += 1;
    },
    onSettled: () => {
      settled += 1;
    },
  });
  assert.equal(started, 0);
  assert.equal(settled, 1);
});

test('requestMidgameAd mutes only after the ad starts and always settles', () => {
  const events: string[] = [];
  let callbacks: CrazyGamesAdCallbacks | undefined;
  requestMidgameAd((_type, next) => {
    callbacks = next;
    events.push('requested');
  }, {
    onStarted: () => events.push('started'),
    onSettled: () => events.push('settled'),
  });

  assert.deepEqual(events, ['requested']);
  callbacks?.adStarted?.();
  callbacks?.adError?.({ code: 'adCooldown', message: 'too soon' });
  callbacks?.adFinished?.();
  assert.deepEqual(events, ['requested', 'started', 'settled']);
});

test('requestMidgameAd settles when the portal call throws', () => {
  let settled = false;
  requestMidgameAd(() => {
    throw new Error('sdk down');
  }, {
    onStarted: () => {},
    onSettled: () => {
      settled = true;
    },
  });
  assert.equal(settled, true);
});
