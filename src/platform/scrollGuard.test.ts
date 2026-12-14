import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldBlockScrollKey } from './scrollGuard';

test('arrow keys never scroll the portal page', () => {
  for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
    assert.equal(shouldBlockScrollKey(code, 'BODY'), true);
    assert.equal(shouldBlockScrollKey(code, 'BUTTON'), true);
  }
});

test('Space is blocked on the page but still presses a focused button', () => {
  assert.equal(shouldBlockScrollKey('Space', 'BODY'), true);
  assert.equal(shouldBlockScrollKey('Space', 'CANVAS'), true);
  assert.equal(shouldBlockScrollKey('Space', 'BUTTON'), false);
  assert.equal(shouldBlockScrollKey('Space', 'button'), false);
});

test('game keys that do not scroll pass through', () => {
  assert.equal(shouldBlockScrollKey('KeyW', 'BODY'), false);
  assert.equal(shouldBlockScrollKey('Enter', 'BODY'), false);
  assert.equal(shouldBlockScrollKey('ShiftRight', 'BODY'), false);
});
