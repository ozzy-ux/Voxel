import { publicUrl } from '../platform/publicUrl';

export type PlayerCount = 1 | 2;
export type TournamentGameCount = 3 | 5;

export interface PartyGame {
  id: string;
  name: string;
  tagline: string;
  /** One sentence shown before the match: how you win. */
  goal: string;
  gameUrl: string;
  thumbnailUrl: string;
  accentBg: string;
  primaryColor: string;
  controlsHint1P: string;
  controlsHint2P: string;
  touchControlsHint1P: string;
  touchControlsHint2P: string;
}

export function matchControls(
  game: PartyGame,
  players: PlayerCount,
  isTouch = false
): string {
  if (isTouch) {
    return players === 2 ? game.touchControlsHint2P : game.touchControlsHint1P;
  }
  return players === 2 ? game.controlsHint2P : game.controlsHint1P;
}

export const PARTY_GAMES: readonly PartyGame[] = [
  {
    id: 'night-museum-heist',
    name: 'Night Museum Heist',
    tagline: 'Dodge Lasers & Grab Gems',
    goal: 'Steal the most gems. Freeze when the sphinx flashes, or hide in a shadow.',
    gameUrl: publicUrl('games/night-museum-heist.html'),
    thumbnailUrl: publicUrl('assets/games/night-museum-heist-3.webp'),
    accentBg: '#1E3A8A',
    primaryColor: '#38BDF8',
    controlsHint1P: 'WASD / Arrows to sneak',
    controlsHint2P: 'P1: WASD · P2: Arrows',
    touchControlsHint1P: 'Drag anywhere to sneak',
    touchControlsHint2P: 'P1: Drag left side · P2: Drag right side',
  },
  {
    id: 'tank-battle',
    name: 'Tank Battle',
    tagline: '3D Arena Cannon Duel',
    goal: 'Shoot the other tanks. Last tank standing wins.',
    gameUrl: publicUrl('games/tank-battle.html'),
    thumbnailUrl: publicUrl('assets/games/tank-battle-3.webp'),
    accentBg: '#3F6212',
    primaryColor: '#84CC16',
    controlsHint1P: 'Tap Space / Click to shoot · Hold to drive',
    controlsHint2P: 'P1: Space · P2: Enter (Tap shoot, Hold drive)',
    touchControlsHint1P: 'Tap button to shoot · Hold to drive',
    touchControlsHint2P: 'P1: Left · P2: Right (Tap shoot, Hold drive)',
  },
  {
    id: 'cake-fight',
    name: 'Cake Fight',
    tagline: 'Frosting Throwdown',
    goal: 'Grab cakes and throw them. Most hits in 60 seconds wins.',
    gameUrl: publicUrl('games/cake-fight.html'),
    thumbnailUrl: publicUrl('assets/games/cake-fight-2.webp'),
    accentBg: '#BE185D',
    primaryColor: '#F472B6',
    controlsHint1P: 'WASD / Arrows & Space to throw',
    controlsHint2P: 'P1: WASD + Space · P2: Arrows + Enter',
    touchControlsHint1P: 'Drag to move · Release finger to throw',
    touchControlsHint2P: 'P1: Left drag + release · P2: Right drag + release',
  },
  {
    id: 'goal-rush',
    name: 'Goal Rush',
    tagline: '4-Goal Arena Soccer',
    goal: 'Guard your goal and blast balls into rival goals. 3 goals against you and you are out!',
    gameUrl: publicUrl('games/goal-rush.html'),
    thumbnailUrl: publicUrl('assets/games/goal-rush-2.webp'),
    accentBg: '#15803D',
    primaryColor: '#4ADE80',
    controlsHint1P: 'WASD / Arrows to move & strike',
    controlsHint2P: 'P1: WASD · P2: Arrows',
    touchControlsHint1P: 'Drag anywhere to move & strike',
    touchControlsHint2P: 'P1: Drag left side · P2: Drag right side',
  },
  {
    id: 'hot-potato',
    name: 'Hot Potato',
    tagline: 'Pass the Ticking Bomb',
    goal: 'Run into someone to pass the bomb. Last one standing wins.',
    gameUrl: publicUrl('games/hot-potato.html'),
    thumbnailUrl: publicUrl('assets/games/hot-potato-2.webp'),
    accentBg: '#B91C1C',
    primaryColor: '#F87171',
    controlsHint1P: 'WASD / Arrows to pass',
    controlsHint2P: 'P1: WASD · P2: Arrows',
    touchControlsHint1P: 'Drag anywhere to pass',
    touchControlsHint2P: 'P1: Drag left side · P2: Drag right side',
  },
  {
    id: 'bull-rush',
    name: 'Bull Rush',
    tagline: 'Survive Charging Bulls',
    goal: 'Sidestep the charges. Last runner still in the pen wins.',
    gameUrl: publicUrl('games/bull-rush.html'),
    thumbnailUrl: publicUrl('assets/games/bull-rush-2.webp'),
    accentBg: '#C2410C',
    primaryColor: '#FB923C',
    controlsHint1P: 'WASD / Arrows to dodge',
    controlsHint2P: 'P1: WASD · P2: Arrows',
    touchControlsHint1P: 'Drag anywhere to dodge',
    touchControlsHint2P: 'P1: Drag left side · P2: Drag right side',
  },
  {
    id: 'road-rush',
    name: 'Road Rush',
    tagline: 'Cross Busy Lanes Fast',
    goal: 'Dash across the traffic. First to the other side wins.',
    gameUrl: publicUrl('games/road-rush.html'),
    thumbnailUrl: publicUrl('assets/games/road-rush-2.webp'),
    accentBg: '#B45309',
    primaryColor: '#FACC15',
    controlsHint1P: 'WASD / Arrows to sprint',
    controlsHint2P: 'P1: WASD · P2: Arrows',
    touchControlsHint1P: 'Drag anywhere to sprint',
    touchControlsHint2P: 'P1: Drag left side · P2: Drag right side',
  },
  {
    id: 'ice-sumo',
    name: 'Ice Sumo',
    tagline: 'Knock Rivals Off Ice',
    goal: 'Shove the others off the ice. Last one on the rink wins.',
    gameUrl: publicUrl('games/ice-sumo.html'),
    thumbnailUrl: publicUrl('assets/games/ice-sumo-2.webp'),
    accentBg: '#0369A1',
    primaryColor: '#38BDF8',
    controlsHint1P: 'WASD / Arrows to push',
    controlsHint2P: 'P1: WASD · P2: Arrows',
    touchControlsHint1P: 'Drag anywhere to push',
    touchControlsHint2P: 'P1: Drag left side · P2: Drag right side',
  },
  {
    id: 'phantom-manor',
    name: 'Phantom Manor',
    tagline: 'Outrun Spooky Ghosts',
    goal: 'Dodge the ghosts. If one catches you, you become a ghost too.',
    gameUrl: publicUrl('games/phantom-manor.html'),
    thumbnailUrl: publicUrl('assets/games/phantom-manor-2.webp'),
    accentBg: '#6D28D9',
    primaryColor: '#C084FC',
    controlsHint1P: 'WASD / Arrows · Space to dash (ghost)',
    controlsHint2P: 'P1: WASD + Space · P2: Arrows + Enter',
    touchControlsHint1P: 'Drag to dodge · Release to dash (ghost)',
    touchControlsHint2P: 'P1: Left drag · P2: Right drag',
  },
  {
    id: 'sky-stack',
    name: 'Sky Stack',
    tagline: 'Jump & Stack Floating Tiles',
    goal: 'Time your jumps as blocks slide to your tower. Stay high as the camera rises.',
    gameUrl: publicUrl('games/sky-stack.html'),
    thumbnailUrl: publicUrl('assets/games/sky-stack-2.webp'),
    accentBg: '#0284C7',
    primaryColor: '#38BDF8',
    controlsHint1P: 'Space / W / Up / Click to jump',
    controlsHint2P: 'P1: Space / W · P2: Enter / Up',
    touchControlsHint1P: 'Tap anywhere to jump',
    touchControlsHint2P: 'P1: Tap left side · P2: Tap right side',
  },
];

export function pickRandomGameIndex(
  totalGames = PARTY_GAMES.length,
  excludeIndex?: number,
  rng: () => number = Math.random
): number {
  if (totalGames <= 1) return 0;
  let idx = Math.floor(rng() * totalGames);
  if (typeof excludeIndex === 'number' && idx === excludeIndex) {
    idx = (idx + 1) % totalGames;
  }
  return Math.max(0, Math.min(totalGames - 1, idx));
}

export function pickRandomGameIds(
  count: number,
  games: readonly PartyGame[] = PARTY_GAMES,
  rng: () => number = Math.random
): string[] {
  const pool = games.map((g) => g.id);
  const clamped = Math.max(0, Math.min(count, pool.length));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, clamped);
}

export function toggleSelectedGameId(
  selectedIds: readonly string[],
  gameId: string,
  maxCount: number
): string[] {
  if (selectedIds.includes(gameId)) {
    return selectedIds.filter((id) => id !== gameId);
  }
  if (selectedIds.length >= maxCount) {
    return [...selectedIds];
  }
  return [...selectedIds, gameId];
}
