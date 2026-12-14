import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PARTY_GAMES,
  matchControls,
  pickRandomGameIds,
  pickRandomGameIndex,
  toggleSelectedGameId,
} from './games';

test('catalog contains exactly 10 real games with unique ids and webp/html paths', () => {
  assert.equal(PARTY_GAMES.length, 10);
  const uniqueIds = new Set(PARTY_GAMES.map((g) => g.id));
  assert.equal(uniqueIds.size, 10);

  for (const game of PARTY_GAMES) {
    assert.ok(game.gameUrl.startsWith('/games/') && game.gameUrl.endsWith('.html'));
    assert.ok(game.thumbnailUrl.startsWith('/assets/games/') && game.thumbnailUrl.endsWith('.webp'));
    assert.ok(game.goal.length > 20, `${game.id} needs a goal`);
    assert.ok(game.controlsHint1P.length > 0 && game.controlsHint2P.includes('P2'));
    assert.ok(game.touchControlsHint1P.length > 0 && game.touchControlsHint2P.includes('P2'));
  }
});

test('matchControls uses desktop or touch hints based on player count and pointer type', () => {
  const game = PARTY_GAMES[0];
  assert.equal(matchControls(game, 1, false), game.controlsHint1P);
  assert.equal(matchControls(game, 2, false), game.controlsHint2P);
  assert.equal(matchControls(game, 1, true), game.touchControlsHint1P);
  assert.equal(matchControls(game, 2, true), game.touchControlsHint2P);
});

test('pickRandomGameIndex avoids excluded index when possible', () => {
  const idx = pickRandomGameIndex(9, 4, () => 4 / 9);
  assert.notEqual(idx, 4);
  assert.ok(idx >= 0 && idx < 9);
});

test('pickRandomGameIds returns requested count of unique game IDs', () => {
  const ids3 = pickRandomGameIds(3);
  assert.equal(ids3.length, 3);
  assert.equal(new Set(ids3).size, 3);

  const ids5 = pickRandomGameIds(5);
  assert.equal(ids5.length, 5);
  assert.equal(new Set(ids5).size, 5);
});

test('toggleSelectedGameId adds up to maxCount and allows deselection', () => {
  let list: string[] = [];
  list = toggleSelectedGameId(list, 'tank-battle', 3);
  list = toggleSelectedGameId(list, 'hot-potato', 3);
  list = toggleSelectedGameId(list, 'cake-fight', 3);
  assert.deepEqual(list, ['tank-battle', 'hot-potato', 'cake-fight']);

  // Cannot exceed maxCount of 3
  list = toggleSelectedGameId(list, 'ice-sumo', 3);
  assert.equal(list.length, 3);

  // Can deselect an existing item and pick a new one
  list = toggleSelectedGameId(list, 'hot-potato', 3);
  list = toggleSelectedGameId(list, 'ice-sumo', 3);
  assert.deepEqual(list, ['tank-battle', 'cake-fight', 'ice-sumo']);
});
