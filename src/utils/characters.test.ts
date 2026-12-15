import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignPlayerCharacter,
  DEFAULT_CHARACTER_SELECTION,
  normalizeCharacterSelection,
  pickRandomAvailableAnimal,
  swapPlayerCharacters,
  VOXEL_ANIMALS,
} from './characters';

test('VOXEL_ANIMALS matches all 10 game animal slots cleanly', () => {
  assert.equal(VOXEL_ANIMALS.length, 10);
  const ids = new Set(VOXEL_ANIMALS.map((a) => a.id));
  assert.equal(ids.size, 10);
});

test('assignPlayerCharacter updates free character and blocks duplicate character across players', () => {
  let sel = DEFAULT_CHARACTER_SELECTION; // p1=0 (Fox), p2=1 (Penguin)
  sel = assignPlayerCharacter(sel, 1, 4); // Frog
  assert.deepEqual(sel, { p1Animal: 4, p2Animal: 1 });

  // P2 cannot pick Frog while P1 owns Frog
  const blocked = assignPlayerCharacter(sel, 2, 4);
  assert.deepEqual(blocked, { p1Animal: 4, p2Animal: 1 });

  // P1 cannot pick Penguin while P2 owns Penguin
  const blockedP1 = assignPlayerCharacter(sel, 1, 1);
  assert.deepEqual(blockedP1, { p1Animal: 4, p2Animal: 1 });

  // P2 can pick Bear (9)
  sel = assignPlayerCharacter(sel, 2, 9);
  assert.deepEqual(sel, { p1Animal: 4, p2Animal: 9 });
});

test('swapPlayerCharacters swaps P1 and P2 cleanly without duplicates', () => {
  const swapped = swapPlayerCharacters({ p1Animal: 4, p2Animal: 9 });
  assert.deepEqual(swapped, { p1Animal: 9, p2Animal: 4 });
});

test('normalizeCharacterSelection prevents invalid indices and duplicate players', () => {
  assert.deepEqual(normalizeCharacterSelection({ p1Animal: 5, p2Animal: 5 }), {
    p1Animal: 5,
    p2Animal: 6,
  });
  assert.deepEqual(normalizeCharacterSelection({ p1Animal: 99, p2Animal: -2 }), {
    p1Animal: 0,
    p2Animal: 1,
  });
});

test('pickRandomAvailableAnimal avoids taken and current animal indices', () => {
  for (let i = 0; i < 30; i++) {
    const picked = pickRandomAvailableAnimal(1, 0);
    assert.notEqual(picked, 1);
    assert.notEqual(picked, 0);
    assert.ok(picked >= 0 && picked < VOXEL_ANIMALS.length);
  }
});
