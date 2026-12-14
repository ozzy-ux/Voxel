import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Play,
  Shuffle,
  User,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChunkyButton } from './ChunkyButton';
import { FullscreenButton } from './FullscreenButton';
import { GameThumbnail } from './GameThumbnail';
import { VoxelAvatar } from './VoxelAvatar';
import { VOXEL_ANIMALS, type CharacterSelection } from '../utils/characters';
import { PARTY_GAMES, pickRandomGameIndex, type PartyGame, type PlayerCount } from '../utils/games';
import type { LayoutTier } from '../utils/orientation';
import { soundEngine } from '../utils/sound';

interface QuickGameSetupViewProps {
  layoutTier: LayoutTier;
  isMuted: boolean;
  muteLocked: boolean;
  fullscreenSupported?: boolean;
  isFullscreen?: boolean;
  characterSelection: CharacterSelection;
  onToggleMute: () => void;
  onToggleFullscreen?: () => void;
  onBack: () => void;
  onStart: (game: PartyGame, playerCount: PlayerCount) => void;
}

export function QuickGameSetupView({
  layoutTier,
  isMuted,
  muteLocked,
  fullscreenSupported = false,
  isFullscreen = false,
  characterSelection,
  onToggleMute,
  onToggleFullscreen,
  onBack,
  onStart,
}: QuickGameSetupViewProps) {
  const isCompact = layoutTier === 'compact-landscape';
  const [playerCount, setPlayerCount] = useState<PlayerCount>(1);
  const [displayIndex, setDisplayIndex] = useState<number>(() => pickRandomGameIndex());
  const [isSpinning, setIsSpinning] = useState<boolean>(true);
  const timerRef = useRef<number | null>(null);
  const currentIndexRef = useRef<number>(displayIndex);
  currentIndexRef.current = displayIndex;

  const runRoulette = useCallback((excludeIdx?: number) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const finalIdx = pickRandomGameIndex(PARTY_GAMES.length, excludeIdx);

    if (prefersReducedMotion) {
      setDisplayIndex(finalIdx);
      setIsSpinning(false);
      return;
    }

    setIsSpinning(true);

    const delays = [55, 60, 65, 75, 85, 95, 110, 125, 145, 170, 200, 235];
    let step = 0;

    const tick = () => {
      if (step < delays.length) {
        setDisplayIndex((prev) => (prev + 1 + Math.floor(Math.random() * 2)) % PARTY_GAMES.length);
        soundEngine.playPop(0.85 + step * 0.03);
        const delay = delays[step];
        step += 1;
        timerRef.current = window.setTimeout(tick, delay);
      } else {
        setDisplayIndex(finalIdx);
        setIsSpinning(false);
        soundEngine.playStart();
      }
    };

    timerRef.current = window.setTimeout(tick, 60);
  }, []);

  useEffect(() => {
    runRoulette();
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [runRoulette]);

  const activeGame = PARTY_GAMES[displayIndex];
  const prevGame = PARTY_GAMES[(displayIndex - 1 + PARTY_GAMES.length) % PARTY_GAMES.length];
  const nextGame = PARTY_GAMES[(displayIndex + 1) % PARTY_GAMES.length];
  const p1Animal = VOXEL_ANIMALS[characterSelection.p1Animal] ?? VOXEL_ANIMALS[0];
  const p2Animal = VOXEL_ANIMALS[characterSelection.p2Animal] ?? VOXEL_ANIMALS[1];

  return (
    <main
      data-testid="quick-game-setup"
      className="relative flex h-dvh w-full flex-col justify-between overflow-hidden bg-radial from-[#1674FF] via-[#043EC8] to-[#02237E] p-3.5 sm:p-6 text-white"
    >
      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ChunkyButton variant="ghost" size="sm" onClick={onBack} aria-label="Back to title">
            <ArrowLeft className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            <span>Back</span>
          </ChunkyButton>

          <h1 className="font-display text-stroke-sm text-xl sm:text-3xl font-bold tracking-wide text-[#FFD426]">
            Quick Game
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {onToggleFullscreen && (
            <FullscreenButton
              supported={fullscreenSupported}
              isFullscreen={isFullscreen}
              compact={isCompact}
              onToggle={onToggleFullscreen}
            />
          )}

          <ChunkyButton
            variant="icon"
            aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
            aria-pressed={isMuted}
            disabled={muteLocked}
            onClick={onToggleMute}
            className={isMuted ? '!bg-gradient-to-b !from-[#CBD5E1] !to-[#64748B]' : ''}
          >
            {isMuted ? (
              <VolumeX className="h-5 w-5" strokeWidth={2.75} aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" strokeWidth={2.75} aria-hidden="true" />
            )}
          </ChunkyButton>
        </div>
      </header>

      {/* Center Clean 2-Column Showcase Layout */}
      <section
        aria-label="Random game and player selection"
        className={[
          'mx-auto grid w-full max-w-5xl grid-cols-12 items-center',
          isCompact ? 'gap-4 my-auto' : 'gap-6 sm:gap-8 my-auto',
        ].join(' ')}
      >
        {/* Left: Large Visual Random Game Roulette Stage */}
        <div className="col-span-7 flex flex-col">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-blue-200">
              {isSpinning ? 'Picking Random Game...' : 'Selected Game'}
            </span>
            <button
              type="button"
              onClick={() => runRoulette(currentIndexRef.current)}
              disabled={isSpinning}
              aria-label="Spin another random game"
              className="inline-flex items-center gap-1.5 rounded-xl border-[2.5px] border-[#07193D] bg-[#0B35A0] px-3 py-1 text-xs font-bold text-white shadow-[0_3px_0_#07193D] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Shuffle className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden="true" />
              <span>Respin</span>
            </button>
          </div>

          <div
            data-testid="roulette-stage"
            data-spinning={isSpinning ? 'true' : 'false'}
            className={[
              'relative overflow-hidden rounded-[28px] border-[4px] border-[#07193D] bg-[#072B8A] shadow-[inset_0_4px_0_rgba(255,255,255,0.16),0_8px_0_#07193D]',
              isCompact ? 'p-2.5' : 'p-4 sm:p-5',
            ].join(' ')}
          >
            {/* Neighboring Reel Preview (Top) */}
            <div
              aria-hidden="true"
              className="mb-2 flex items-center justify-center gap-2 opacity-45 text-xs sm:text-sm font-bold text-blue-100 truncate"
            >
              <GameThumbnail
                game={prevGame}
                className={isCompact ? 'h-5 w-5 rounded-md border' : 'h-7 w-7 rounded-lg border-[1.5px]'}
              />
              <span>{prevGame.name}</span>
            </div>

            {/* Active Huge Full-Bleed Poster Card */}
            <div
              style={{ backgroundColor: activeGame.accentBg }}
              className={[
                'relative mx-auto overflow-hidden rounded-[24px] border-[4px] border-[#07193D] transition-transform duration-150',
                isCompact ? 'h-[168px] w-[168px]' : 'h-[248px] w-[248px] sm:h-[276px] sm:w-[276px]',
                isSpinning
                  ? 'scale-[0.98] shadow-[0_4px_0_#07193D]'
                  : 'scale-100 ring-3 ring-[#FFD426] shadow-[0_8px_0_#07193D]',
              ].join(' ')}
            >
              <GameThumbnail
                game={activeGame}
                className="h-full w-full border-0"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-white/25 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#041033]/95 via-[#041033]/75 to-transparent px-3.5 pt-8 pb-3 text-center">
                <h2
                  data-testid="selected-game-name"
                  className={[
                    'font-display text-stroke-sm font-bold text-white leading-tight',
                    isCompact ? 'text-base' : 'text-xl sm:text-2xl',
                  ].join(' ')}
                >
                  {activeGame.name}
                </h2>
                {!isCompact && (
                  <p className="mt-0.5 text-xs font-bold text-blue-100 truncate">
                    {activeGame.tagline}
                  </p>
                )}
              </div>
            </div>

            {/* Neighboring Reel Preview (Bottom) */}
            <div
              aria-hidden="true"
              className="mt-2 flex items-center justify-center gap-2 opacity-45 text-xs sm:text-sm font-bold text-blue-100 truncate"
            >
              <GameThumbnail
                game={nextGame}
                className={isCompact ? 'h-5 w-5 rounded-md border' : 'h-7 w-7 rounded-lg border-[1.5px]'}
              />
              <span>{nextGame.name}</span>
            </div>
          </div>
        </div>

        {/* Right: Players (1 or 2) + Hero Preview + Start Button */}
        <div className="col-span-5 flex flex-col">
          <span className="mb-2 px-1 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-blue-200">
            Players
          </span>

          <div
            role="radiogroup"
            aria-label="Number of players"
            className="grid grid-cols-2 gap-2.5 sm:gap-3"
          >
            {([1, 2] as const).map((count) => {
              const selected = playerCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    soundEngine.playPop(count === 1 ? 0.95 : 1.15);
                    setPlayerCount(count);
                  }}
                  className={[
                    'flex flex-col items-center justify-center rounded-2xl border-[3.5px] border-[#07193D] font-display font-bold transition-[transform,filter] duration-150 cursor-pointer',
                    'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white',
                    'hover:-translate-y-0.5 active:translate-y-[3px]',
                    isCompact ? 'py-2.5 px-2 gap-1' : 'py-5 px-3 gap-2',
                    selected
                      ? 'bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#159947] text-white ring-3 ring-[#FFD426] shadow-[inset_0_4px_0_rgba(255,255,255,0.45),0_6px_0_#07193D]'
                      : 'bg-[#09339C] text-blue-100 shadow-[inset_0_3px_0_rgba(255,255,255,0.18),0_5px_0_#07193D]',
                  ].join(' ')}
                >
                  {count === 1 ? (
                    <User className={isCompact ? 'h-5 w-5' : 'h-7 w-7'} strokeWidth={2.75} aria-hidden="true" />
                  ) : (
                    <Users className={isCompact ? 'h-5 w-5' : 'h-7 w-7'} strokeWidth={2.75} aria-hidden="true" />
                  )}
                  <span className={isCompact ? 'text-sm' : 'text-base sm:text-lg'}>
                    {count === 1 ? '1 Player' : '2 Players'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Hero Roster Line */}
          <div className="mt-3 flex items-center justify-center gap-3 text-xs sm:text-sm font-bold text-blue-100">
            <span className="inline-flex items-center gap-1.5">
              <VoxelAvatar animalIndex={p1Animal.index} className="h-5 w-5" />
              <span>P1: {p1Animal.name}</span>
            </span>
            {playerCount === 2 && (
              <span className="inline-flex items-center gap-1.5">
                <VoxelAvatar animalIndex={p2Animal.index} className="h-5 w-5" />
                <span>P2: {p2Animal.name}</span>
              </span>
            )}
          </div>

          <div className={isCompact ? 'mt-3' : 'mt-5'}>
            <ChunkyButton
              variant="primary"
              size={isCompact ? 'md' : 'lg'}
              data-start="true"
              disabled={isSpinning}
              onClick={() => onStart(activeGame, playerCount)}
              className="w-full"
            >
              <Play className="h-5 w-5 fill-current" strokeWidth={2.5} aria-hidden="true" />
              <span>{isSpinning ? 'Picking...' : 'Start'}</span>
            </ChunkyButton>
          </div>
        </div>
      </section>

      <div aria-hidden="true" className="h-1" />
    </main>
  );
}
