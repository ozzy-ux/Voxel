import test from 'node:test';
import assert from 'node:assert/strict';
import { withBase } from './publicUrl';

test('withBase keeps portal-relative and site-root bases', () => {
  assert.equal(withBase('./', 'games/tank-battle.html'), './games/tank-battle.html');
  assert.equal(withBase('/', 'assets/title-bg.webp'), '/assets/title-bg.webp');
  assert.equal(withBase('./', '/assets/games/ice-sumo.webp'), './assets/games/ice-sumo.webp');
});
