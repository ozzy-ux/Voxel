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
    thumbnailUrl: publicUrl('assets/games/night-museum-heist.webp'),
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
    thumbnailUrl: publicUrl('assets/games/tank-battle.webp'),
    accentBg: '#3F6212',
    primaryColor: '#84CC16',
    controlsHint1P: 'WASD / Arrows & Space to fire',
    controlsHint2P: 'P1: WASD + Space · P2: Arrows + Enter',
    touchControlsHint1P: 'Drag to steer · Tap Fire to shoot',
    touchControlsHint2P: 'P1: Left stick + Fire · P2: Right stick + Fire',
  },
  {
    id: 'cake-fight',
    name: 'Cake Fight',
    tagline: 'Frosting Throwdown',
    goal: 'Grab cakes and throw them. Most hits in 60 seconds wins.',
    gameUrl: publicUrl('games/cake-fight.html'),
    thumbnailUrl: publicUrl('assets/games/cake-fight.webp'),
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
    tagline: '2v2 Voxel Soccer',
    goal: 'Dribble, tackle, and kick the ball in. First to the goal target wins.',
    gameUrl: publicUrl('games/goal-rush.html'),
    thumbnailUrl: publicUrl('assets/games/goal-rush.webp'),
    accentBg: '#15803D',
    primaryColor: '#4ADE80',
    controlsHint1P: 'WASD / Arrows & Space to kick',
    controlsHint2P: 'P1: WASD + Space · P2: Arrows + Enter',
    touchControlsHint1P: 'Drag to move · Release finger to kick',
    touchControlsHint2P: 'P1: Left drag + release · P2: Right drag + release',
  },
  {
    id: 'hot-potato',
    name: 'Hot Potato',
    tagline: 'Pass the Ticking Bomb',
    goal: 'Run into someone to pass the bomb. Last one standing wins.',
    gameUrl: publicUrl('games/hot-potato.html'),
    thumbnailUrl: publicUrl('assets/games/hot-potato.webp'),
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
    thumbnailUrl: publicUrl('assets/games/bull-rush.webp'),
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
    thumbnailUrl: publicUrl('assets/games/road-rush.webp'),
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
    thumbnailUrl: publicUrl('assets/games/ice-sumo.webp'),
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
    thumbnailUrl: publicUrl('assets/games/phantom-manor.webp'),
    accentBg: '#6D28D9',
    primaryColor: '#C084FC',
    controlsHint1P: 'WASD / Arrows & Space to jump',
    controlsHint2P: 'P1: WASD + Space · P2: Arrows + Enter',
    touchControlsHint1P: 'Drag to move · Release finger to jump',
    touchControlsHint2P: 'P1: Left drag + release · P2: Right drag + release',
  },
  {
    id: 'sky-stack',
    name: 'Sky Stack',
    tagline: 'Jump & Stack Floating Tiles',
    goal: 'Time your jumps as blocks slide to your tower. Stay high as the camera rises.',
    gameUrl: publicUrl('games/sky-stack.html'),
    thumbnailUrl: publicUrl('assets/games/sky-stack.webp'),
    accentBg: '#0284C7',
    primaryColor: '#38BDF8',
    controlsHint1P: 'Space / W / Up / Click to jump',
    controlsHint2P: 'P1: Space / W · P2: Enter / Up',
    touchControlsHint1P: 'Tap anywhere to jump',
    touchControlsHint2P: 'P1: Tap left side · P2: Tap right side',
  },
  {
    id: 'hex-drop',
    name: 'Hex Drop',
    tagline: 'Outlast Crumbling Hex Tiles',
    goal: 'Keep moving as tiles crumble beneath your feet. Leap gaps and be the last one up.',
    gameUrl: publicUrl('games/hex-drop.html'),
    thumbnailUrl: publicUrl('assets/games/hex-drop.webp'),
    accentBg: '#0369A1',
    primaryColor: '#22D3EE',
    controlsHint1P: 'WASD / Arrows & Space to jump',
    controlsHint2P: 'P1: WASD + Space · P2: Arrows + Enter',
    touchControlsHint1P: 'Drag to move · Release finger to jump',
    touchControlsHint2P: 'P1: Left drag + release · P2: Right drag + release',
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
