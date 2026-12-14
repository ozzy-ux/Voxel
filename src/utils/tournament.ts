import type { PartyGame, PlayerCount, TournamentGameCount } from './games';

export type HubParticipantId = 'p1' | 'p2' | 'bot1' | 'bot2';

export interface RankedParticipant {
  hubId: string;
  label: string;
  rank: number;
  points: number;
  isHuman: boolean;
}

export interface MatchOutcome {
  ranks: string[];
  standings: RankedParticipant[];
  p1Rank: number;
  p2Rank: number | null;
  p1Points: number;
  p2Points: number;
  winnerLabel: string;
  headToHeadWinner: 'p1' | 'p2' | 'tie' | 'bot';
}

export interface TournamentMatchResult {
  gameId: string;
  outcome: MatchOutcome;
}

export interface TournamentSeriesState {
  playerCount: PlayerCount;
  gameCount: TournamentGameCount;
  selectedGameIds: string[];
  currentIndex: number;
  results: TournamentMatchResult[];
  p1Wins: number;
  p2Wins: number;
  p1Points: number;
  p2Points: number;
}

const PLACEMENT_POINTS = [3, 2, 1, 0];

export function getPlacementPoints(zeroBasedRank: number): number {
  if (zeroBasedRank < 0 || zeroBasedRank >= PLACEMENT_POINTS.length) return 0;
  return PLACEMENT_POINTS[zeroBasedRank];
}

export function formatHubParticipantLabel(hubId: string, playerCount: PlayerCount): string {
  if (hubId === 'p1') return playerCount === 1 ? 'You (P1)' : 'Player 1';
  if (hubId === 'p2') return playerCount === 2 ? 'Player 2' : 'Bot 1';
  if (hubId === 'bot1') return playerCount === 2 ? 'Bot 1' : 'Bot 2';
  if (hubId === 'bot2') return playerCount === 2 ? 'Bot 2' : 'Bot 3';
  return hubId.toUpperCase();
}

export function normalizeRanks(rawRanks: readonly string[]): string[] {
  const defaults: HubParticipantId[] = ['p1', 'p2', 'bot1', 'bot2'];
  const unique: string[] = [];
  for (const id of rawRanks) {
    if (typeof id === 'string' && !unique.includes(id)) {
      unique.push(id);
    }
  }
  for (const fallback of defaults) {
    if (!unique.includes(fallback)) {
      unique.push(fallback);
    }
  }
  return unique.slice(0, 4);
}

export function resolveMatchOutcome(
  playerCount: PlayerCount,
  rawRanks: readonly string[]
): MatchOutcome {
  const ranks = normalizeRanks(rawRanks);

  const standings: RankedParticipant[] = ranks.map((hubId, index) => {
    const isHuman = hubId === 'p1' || (playerCount === 2 && hubId === 'p2');
    return {
      hubId,
      label: formatHubParticipantLabel(hubId, playerCount),
      rank: index + 1,
      points: getPlacementPoints(index),
      isHuman,
    };
  });

  const p1Idx = ranks.indexOf('p1');
  const p2Idx = playerCount === 2 ? ranks.indexOf('p2') : -1;
  const p1Points = getPlacementPoints(p1Idx);
  const p2Points = playerCount === 2 ? getPlacementPoints(p2Idx) : 0;

  let headToHeadWinner: MatchOutcome['headToHeadWinner'] = 'bot';
  if (playerCount === 2) {
    if (p1Idx >= 0 && p2Idx >= 0) {
      headToHeadWinner = p1Idx < p2Idx ? 'p1' : p2Idx < p1Idx ? 'p2' : 'tie';
    }
  } else if (p1Idx === 0) {
    headToHeadWinner = 'p1';
  }

  return {
    ranks,
    standings,
    p1Rank: p1Idx >= 0 ? p1Idx + 1 : 4,
    p2Rank: playerCount === 2 ? (p2Idx >= 0 ? p2Idx + 1 : 4) : null,
    p1Points,
    p2Points,
    winnerLabel: standings[0]?.label ?? 'Player 1',
    headToHeadWinner,
  };
}

export function createTournamentSeries(
  playerCount: PlayerCount,
  gameCount: TournamentGameCount,
  selectedGameIds: string[]
): TournamentSeriesState {
  return {
    playerCount,
    gameCount,
    selectedGameIds: [...selectedGameIds],
    currentIndex: 0,
    results: [],
    p1Wins: 0,
    p2Wins: 0,
    p1Points: 0,
    p2Points: 0,
  };
}

export function recordTournamentMatchResult(
  series: TournamentSeriesState,
  rawRanks: readonly string[]
): TournamentSeriesState {
  const gameId = series.selectedGameIds[series.currentIndex];
  if (!gameId) return series;

  const outcome = resolveMatchOutcome(series.playerCount, rawRanks);
  let p1Wins = series.p1Wins;
  let p2Wins = series.p2Wins;

  if (series.playerCount === 2) {
    if (outcome.headToHeadWinner === 'p1') p1Wins += 1;
    else if (outcome.headToHeadWinner === 'p2') p2Wins += 1;
  } else if (outcome.p1Rank === 1) {
    p1Wins += 1;
  }

  return {
    ...series,
    currentIndex: series.currentIndex + 1,
    results: [...series.results, { gameId, outcome }],
    p1Wins,
    p2Wins,
    p1Points: series.p1Points + outcome.p1Points,
    p2Points: series.p2Points + outcome.p2Points,
  };
}

export function isTournamentComplete(series: TournamentSeriesState): boolean {
  return series.currentIndex >= series.selectedGameIds.length;
}

export function getTournamentCurrentGame(
  series: TournamentSeriesState,
  games: readonly PartyGame[]
): PartyGame | null {
  const id = series.selectedGameIds[series.currentIndex];
  return games.find((g) => g.id === id) ?? null;
}
