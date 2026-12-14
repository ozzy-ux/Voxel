import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTY_GAMES } from './games';
import {
  createTournamentSeries,
  getTournamentCurrentGame,
  isTournamentComplete,
  recordTournamentMatchResult,
  resolveMatchOutcome,
} from './tournament';

test('resolveMatchOutcome maps 1P placements and labels bots properly', () => {
  const outcome = resolveMatchOutcome(1, ['bot1', 'p1', 'p2', 'bot2']);
  assert.equal(outcome.p1Rank, 2);
  assert.equal(outcome.p2Rank, null);
  assert.equal(outcome.p1Points, 2);
  assert.equal(outcome.winnerLabel, 'Bot 2');
  assert.equal(outcome.standings[1].label, 'You (P1)');
  assert.equal(outcome.standings[1].isHuman, true);
  assert.equal(outcome.standings[2].isHuman, false);
});

test('1-player 3-game tournament tracks cumulative points and 1st-place wins', () => {
  let series = createTournamentSeries(1, 3, ['tank-battle', 'cake-fight', 'ice-sumo']);
  assert.equal(isTournamentComplete(series), false);
  assert.equal(getTournamentCurrentGame(series, PARTY_GAMES)?.id, 'tank-battle');

  series = recordTournamentMatchResult(series, ['p1', 'bot1', 'p2', 'bot2']); // 1st -> 3 pts, win
  series = recordTournamentMatchResult(series, ['bot1', 'p1', 'bot2', 'p2']); // 2nd -> 2 pts
  assert.equal(isTournamentComplete(series), false);

  series = recordTournamentMatchResult(series, ['p1', 'bot2', 'bot1', 'p2']); // 1st -> 3 pts, win
  assert.equal(isTournamentComplete(series), true);
  assert.equal(series.p1Wins, 2);
  assert.equal(series.p1Points, 8);
  assert.equal(series.results.length, 3);
});

test('2-player 5-game tournament counts head-to-head wins and points accurately', () => {
  let series = createTournamentSeries(2, 5, [
    'tank-battle',
    'hot-potato',
    'cake-fight',
    'goal-rush',
    'bull-rush',
  ]);

  series = recordTournamentMatchResult(series, ['p1', 'p2', 'bot1', 'bot2']); // p1 3, p2 2 -> p1
  series = recordTournamentMatchResult(series, ['bot1', 'p2', 'bot2', 'p1']); // p2 2, p1 0 -> p2
  series = recordTournamentMatchResult(series, ['p1', 'bot1', 'p2', 'bot2']); // p1 3, p2 1 -> p1
  series = recordTournamentMatchResult(series, ['p2', 'bot2', 'p1', 'bot1']); // p2 3, p1 1 -> p2
  series = recordTournamentMatchResult(series, ['p1', 'p2', 'bot1', 'bot2']); // p1 3, p2 2 -> p1

  assert.equal(isTournamentComplete(series), true);
  assert.equal(series.p1Wins, 3);
  assert.equal(series.p2Wins, 2);
  assert.equal(series.p1Points, 10);
  assert.equal(series.p2Points, 10);
});

import { buildTournamentCast, computeTournamentStandings } from './tournament';

test('buildTournamentCast produces 4 unique animal indices honoring P1 and P2', () => {
  const cast = buildTournamentCast(2, { p1Animal: 4, p2Animal: 7 }, 10, () => 0.25);
  assert.equal(cast.p1, 4);
  assert.equal(cast.p2, 7);
  assert.equal(new Set([cast.p1, cast.p2, cast.bot1, cast.bot2]).size, 4);
});

test('computeTournamentStandings tracks prevPoints, roundPoints, and rank climbs', () => {
  let series = createTournamentSeries(1, 3, ['tank-battle', 'cake-fight', 'ice-sumo'], {
    p1: 2,
    p2: 5,
    bot1: 8,
    bot2: 1,
  });
  series = recordTournamentMatchResult(series, ['bot1', 'p1', 'p2', 'bot2']);
  series = recordTournamentMatchResult(series, ['p1', 'p2', 'bot2', 'bot1']);

  const standings = computeTournamentStandings(series);
  assert.equal(standings[0].hubId, 'p1');
  assert.equal(standings[0].prevPoints, 2);
  assert.equal(standings[0].roundPoints, 3);
  assert.equal(standings[0].totalPoints, 5);
  assert.equal(standings[0].prevTotalRank, 2);
  assert.equal(standings[0].totalRank, 1);
  assert.equal(standings[0].animalIndex, 2);
});
