import test from 'node:test';
import assert from 'node:assert/strict';
import { createPrefetchTracker, getEnginePreloadUrls } from './preloadAssets';

test('getEnginePreloadUrls returns relative runtime URLs for portal builds', () => {
  const urls = getEnginePreloadUrls('./');
  assert.ok(urls.includes('./vendor/three.min.js'));
  assert.ok(urls.includes('./voxel-shared.js'));
  assert.ok(urls.includes('./bridge.js'));
  assert.ok(urls.includes('./game-common.css'));
  assert.ok(urls.includes('./fonts/fonts.css'));
  assert.ok(urls.includes('./podium.html'));
  for (const url of urls) {
    assert.equal(url.startsWith('/'), false);
  }
});

test('createPrefetchTracker deduplicates repeated document requests', () => {
  const tracker = createPrefetchTracker();
  assert.equal(tracker.claim('./games/cake-fight.html'), true);
  assert.equal(tracker.claim('./games/cake-fight.html'), false);
  assert.equal(tracker.claim(''), false);
  assert.equal(tracker.has('./games/cake-fight.html'), true);
  assert.equal(tracker.size(), 1);
});
