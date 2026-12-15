import { VOXEL_ANIMALS, type CharacterSelection } from './characters';
import type { PartyGame, PlayerCount, TournamentGameCount } from './games';

export type HubParticipantId = 'p1' | 'p2' | 'bot1' | 'bot2';
export type ParticipantRoleTag = 'YOU' | 'P1' | 'P2' | 'BOT';

export interface TournamentParticipantAnimals {
  p1: number;
  p2: number;
  bot1: number;
  bot2: number;
}

export interface RankedParticipant {
  hubId: string;
  label: string;
  roleTag: ParticipantRoleTag;
  animalIndex: number;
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
  participantAnimals?: TournamentParticipantAnimals;
}

export interface TournamentStandingEntry {
  hubId: HubParticipantId;
  label: string;
  roleTag: ParticipantRoleTag;
  isHuman: boolean;
  animalIndex: number;
  prevPoints: number;
  roundPoints: number;
  roundRank: number;
  totalPoints: number;
  prevTotalRank: number;
  totalRank: number;
  firstPlaceWins: number;
}

const PARTICIPANT_ORDER: readonly HubParticipantId[] = ['p1', 'p2', 'bot1', 'bot2'];
const PLACEMENT_POINTS = [3, 2, 1, 0];
const DEFAULT_PARTICIPANT_ANIMALS: TournamentParticipantAnimals = {
  p1: 0,
  p2: 1,
  bot1: 2,
  bot2: 3,
};

export function getPlacementPoints(zeroBasedRank: number): number {
  if (zeroBasedRank < 0 || zeroBasedRank >= PLACEMENT_POINTS.length) return 0;
  return PLACEMENT_POINTS[zeroBasedRank];
}

export function getParticipantRoleTag(
  hubId: string,
  playerCount: PlayerCount
): ParticipantRoleTag {
  if (hubId === 'p1') return playerCount === 1 ? 'YOU' : 'P1';
  if (hubId === 'p2' && playerCount === 2) return 'P2';
  return 'BOT';
}

export function getParticipantAnimalIndex(
  hubId: string,
  participantAnimals?: TournamentParticipantAnimals
): number {
  const animals = participantAnimals ?? DEFAULT_PARTICIPANT_ANIMALS;
  const fallbackIdx = PARTICIPANT_ORDER.indexOf(hubId as HubParticipantId);
  const raw =
    hubId in animals
      ? animals[hubId as HubParticipantId]
      : fallbackIdx >= 0
        ? fallbackIdx
        : 0;
  const total = VOXEL_ANIMALS.length;
  return ((Math.floor(raw) % total) + total) % total;
}

export function formatHubParticipantLabel(
  hubId: string,
  _playerCount: PlayerCount,
  participantAnimals?: TournamentParticipantAnimals
): string {
  const animalIdx = getParticipantAnimalIndex(hubId, participantAnimals);
  return VOXEL_ANIMALS[animalIdx]?.name ?? hubId.toUpperCase();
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
  rawRanks: readonly string[],
  participantAnimals?: TournamentParticipantAnimals
): MatchOutcome {
  const ranks = normalizeRanks(rawRanks);

  const standings: RankedParticipant[] = ranks.map((hubId, index) => {
    const isHuman = hubId === 'p1' || (playerCount === 2 && hubId === 'p2');
    const animalIndex = getParticipantAnimalIndex(hubId, participantAnimals);
    return {
      hubId,
      label: formatHubParticipantLabel(hubId, playerCount, participantAnimals),
      roleTag: getParticipantRoleTag(hubId, playerCount),
      animalIndex,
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
    winnerLabel: standings[0]?.label ?? VOXEL_ANIMALS[0].name,
    headToHeadWinner,
  };
}

export function buildTournamentCast(
  playerCount: PlayerCount,
  selection: CharacterSelection,
  totalAnimals = 10,
  rng: () => number = Math.random
): TournamentParticipantAnimals {
  const used = new Set<number>();
  const norm = (idx: number) => ((Math.floor(idx) % totalAnimals) + totalAnimals) % totalAnimals;
  const p1 = norm(selection.p1Animal);
  used.add(p1);

  const pool: number[] = [];
  for (let i = 0; i < totalAnimals; i++) {
    if (!used.has(i)) pool.push(i);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  let p2: number;
  if (playerCount === 2) {
    const candidate = norm(selection.p2Animal);
    if (!used.has(candidate)) {
      p2 = candidate;
      used.add(candidate);
      const pos = pool.indexOf(candidate);
      if (pos >= 0) pool.splice(pos, 1);
    } else {
      p2 = pool.shift() ?? (p1 + 1) % totalAnimals;
    }
  } else {
    p2 = pool.shift() ?? (p1 + 1) % totalAnimals;
  }

  const bot1 = pool.shift() ?? (p1 + 2) % totalAnimals;
  const bot2 = pool.shift() ?? (p1 + 3) % totalAnimals;
  return { p1, p2, bot1, bot2 };
}

export function createTournamentSeries(
  playerCount: PlayerCount,
  gameCount: TournamentGameCount,
  selectedGameIds: string[],
  participantAnimals?: TournamentParticipantAnimals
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
    participantAnimals: participantAnimals ?? { p1: 0, p2: 1, bot1: 2, bot2: 3 },
  };
}

export function recordTournamentMatchResult(
  series: TournamentSeriesState,
  rawRanks: readonly string[]
): TournamentSeriesState {
  const gameId = series.selectedGameIds[series.currentIndex];
  if (!gameId) return series;

  const outcome = resolveMatchOutcome(
    series.playerCount,
    rawRanks,
    series.participantAnimals
  );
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

export function computeTournamentStandings(
  series: TournamentSeriesState
): TournamentStandingEntry[] {
  const animals = series.participantAnimals ?? { p1: 0, p2: 1, bot1: 2, bot2: 3 };
  const lastIdx = series.results.length - 1;

  const map = new Map<
    HubParticipantId,
    {
      prevPoints: number;
      prevWins: number;
      roundPoints: number;
      roundRank: number;
      totalPoints: number;
      firstPlaceWins: number;
    }
  >();

  PARTICIPANT_ORDER.forEach((id) => {
    map.set(id, {
      prevPoints: 0,
      prevWins: 0,
      roundPoints: 0,
      roundRank: 4,
      totalPoints: 0,
      firstPlaceWins: 0,
    });
  });

  series.results.forEach((res, idx) => {
    const isLast = idx === lastIdx;
    res.outcome.standings.forEach((st) => {
      const id = st.hubId as HubParticipantId;
      const rec = map.get(id);
      if (!rec) return;
      rec.totalPoints += st.points;
      if (st.rank === 1) rec.firstPlaceWins += 1;
      if (!isLast) {
        rec.prevPoints += st.points;
        if (st.rank === 1) rec.prevWins += 1;
      } else {
        rec.roundPoints = st.points;
        rec.roundRank = st.rank;
      }
    });
  });

  const prevSorted = [...PARTICIPANT_ORDER].sort((a, b) => {
    const ra = map.get(a)!;
    const rb = map.get(b)!;
    if (rb.prevPoints !== ra.prevPoints) return rb.prevPoints - ra.prevPoints;
    if (rb.prevWins !== ra.prevWins) return rb.prevWins - ra.prevWins;
    return PARTICIPANT_ORDER.indexOf(a) - PARTICIPANT_ORDER.indexOf(b);
  });

  const totalSorted = [...PARTICIPANT_ORDER].sort((a, b) => {
    const ra = map.get(a)!;
    const rb = map.get(b)!;
    if (rb.totalPoints !== ra.totalPoints) return rb.totalPoints - ra.totalPoints;
    if (rb.firstPlaceWins !== ra.firstPlaceWins) return rb.firstPlaceWins - ra.firstPlaceWins;
    if (ra.roundRank !== rb.roundRank) return ra.roundRank - rb.roundRank;
    return PARTICIPANT_ORDER.indexOf(a) - PARTICIPANT_ORDER.indexOf(b);
  });

  return totalSorted.map((id, idx) => {
    const rec = map.get(id)!;
    const isHuman = id === 'p1' || (series.playerCount === 2 && id === 'p2');
    return {
      hubId: id,
      label: formatHubParticipantLabel(id, series.playerCount, animals),
      roleTag: getParticipantRoleTag(id, series.playerCount),
      isHuman,
      animalIndex: animals[id],
      prevPoints: rec.prevPoints,
      roundPoints: rec.roundPoints,
      roundRank: rec.roundRank,
      totalPoints: rec.totalPoints,
      prevTotalRank: prevSorted.indexOf(id) + 1,
      totalRank: idx + 1,
      firstPlaceWins: rec.firstPlaceWins,
    };
  });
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
