import { useState } from 'react';
import {
  ArrowLeft,
  Gamepad2,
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
import {
  PARTY_GAMES,
  pickRandomGameIndex,
  type PartyGame,
  type PlayerCount,
} from '../utils/games';
import type { LayoutTier } from '../utils/orientation';
import { soundEngine } from '../utils/sound';

type QuickSetupStep = 'players' | 'game';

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
  const [step, setStep] = useState<QuickSetupStep>('players');
  const [playerCount, setPlayerCount] = useState<PlayerCount>(1);

  const p1Animal = VOXEL_ANIMALS[characterSelection.p1Animal] ?? VOXEL_ANIMALS[0];
  const p2Animal = VOXEL_ANIMALS[characterSelection.p2Animal] ?? VOXEL_ANIMALS[1];

  const handleBack = () => {
    if (step === 'game') {
      soundEngine.playPop(0.85);
      setStep('players');
    } else {
      onBack();
    }
  };

  const handleSelectPlayers = (count: PlayerCount) => {
    soundEngine.playPop(count === 1 ? 1.0 : 1.15);
    setPlayerCount(count);
    setStep('game');
  };

  const handlePickRandom = () => {
    const randomGame = PARTY_GAMES[pickRandomGameIndex()];
    onStart(randomGame, playerCount);
  };

  return (
    <main
      data-testid="quick-game-setup"
      className="relative flex h-dvh w-full flex-col justify-between overflow-hidden bg-radial from-[#1674FF] via-[#043EC8] to-[#02237E] p-3.5 sm:p-6 text-white"
    >
      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <ChunkyButton
            variant="ghost"
            size="sm"
            onClick={handleBack}
            aria-label={step === 'game' ? 'Back to player selection' : 'Back to title'}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            <span>Back</span>
          </ChunkyButton>

          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="font-display text-stroke-sm text-xl sm:text-3xl font-bold tracking-wide text-[#FFD426] whitespace-nowrap">
              Quick Game
            </h1>
            <span className="hidden sm:inline text-xs font-extrabold text-blue-200 whitespace-nowrap">
              {step === 'players'
                ? 'Step 1 of 2 · Players'
                : `Step 2 of 2 · ${playerCount === 1 ? '1 Player' : '2 Players'}`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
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

      {/* Step 1: Players (1 or 2) */}
      {step === 'players' && (
        <section
          aria-label="Select number of players"
          className="mx-auto flex w-full max-w-2xl flex-col items-center my-auto"
        >
          <h2
            className={[
              'font-display text-stroke-sm font-bold text-white text-center',
              isCompact ? 'text-2xl mb-4' : 'text-3xl sm:text-4xl mb-7',
            ].join(' ')}
          >
            How Many Players?
          </h2>

          <div className="grid w-full grid-cols-2 gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => handleSelectPlayers(1)}
              className={[
                'group flex flex-col items-center justify-center rounded-[26px] border-[4px] border-[#07193D] bg-gradient-to-b from-[#FFE14D] via-[#FFC917] to-[#F59E0B] text-[#241100] cursor-pointer',
                'shadow-[inset_0_4px_0_rgba(255,255,255,0.65),0_8px_0_#07193D] transition-transform duration-150 hover:-translate-y-1 active:translate-y-[4px]',
                'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white',
                isCompact ? 'py-5 px-4 gap-2' : 'py-9 px-6 gap-3',
              ].join(' ')}
            >
              <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border-[3px] border-[#07193D] bg-white/80">
                <User className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.75} aria-hidden="true" />
              </div>
              <span className="font-display text-xl sm:text-2xl font-bold">1 Player</span>
              <span className="text-xs sm:text-sm font-extrabold opacity-80">
                Play Solo vs Bots
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectPlayers(2)}
              className={[
                'group flex flex-col items-center justify-center rounded-[26px] border-[4px] border-[#07193D] bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#159947] text-white cursor-pointer',
                'shadow-[inset_0_4px_0_rgba(255,255,255,0.45),0_8px_0_#07193D] transition-transform duration-150 hover:-translate-y-1 active:translate-y-[4px]',
                'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white',
                isCompact ? 'py-5 px-4 gap-2' : 'py-9 px-6 gap-3',
              ].join(' ')}
            >
              <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border-[3px] border-[#07193D] bg-[#072B8A]/35">
                <Users className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={2.75} aria-hidden="true" />
              </div>
              <span className="font-display text-stroke-sm text-xl sm:text-2xl font-bold">
                2 Players
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-white/90">
                Head-to-Head Duel
              </span>
            </button>
          </div>
        </section>
      )}

      {/* Step 2: Choose 1 Game from the 10-Game Roster */}
      {step === 'game' && (
        <section
          aria-label="Choose a game"
          className={[
            'mx-auto flex w-full flex-1 flex-col min-h-0',
            isCompact ? 'max-w-[660px] justify-start pt-1' : 'max-w-[min(940px,135dvh)] justify-center py-1',
          ].join(' ')}
        >
          {/* Header Row */}
          <div
            className={
              isCompact
                ? 'mb-1.5 flex items-center justify-between gap-2'
                : 'mb-3 flex items-center justify-between gap-3'
            }
          >
            <div className="flex items-center gap-3 min-w-0">
              <h2 className="font-display text-stroke-sm text-base sm:text-2xl font-bold text-white whitespace-nowrap">
                Choose a Game
              </h2>
              <div className="hidden sm:flex items-center gap-2.5 text-xs font-bold text-blue-100">
                <span className="inline-flex items-center gap-1">
                  <VoxelAvatar animalIndex={p1Animal.index} className="h-4.5 w-4.5" />
                  <span>P1: {p1Animal.name}</span>
                </span>
                {playerCount === 2 && (
                  <span className="inline-flex items-center gap-1">
                    <VoxelAvatar animalIndex={p2Animal.index} className="h-4.5 w-4.5" />
                    <span>P2: {p2Animal.name}</span>
                  </span>
                )}
              </div>
            </div>

            <ChunkyButton
              variant="ghost"
              size="sm"
              onClick={handlePickRandom}
              aria-label="Pick a random game"
            >
              <Shuffle className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.75} aria-hidden="true" />
              <span>Random</span>
            </ChunkyButton>
          </div>

          {/* 10-Game Poster Grid (5x2) */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-2 pt-1">
            <div
              data-testid="quick-game-grid"
              className={[
                'grid grid-cols-5 auto-rows-max',
                isCompact ? 'gap-2' : 'gap-3 sm:gap-4',
              ].join(' ')}
            >
              {PARTY_GAMES.map((game) => (
                <button
                  key={game.id}
                  type="button"
                  data-testid={`game-card-${game.id}`}
                  onClick={() => onStart(game, playerCount)}
                  style={{ backgroundColor: game.accentBg }}
                  className={[
                    'group relative aspect-square w-full overflow-hidden text-left transition-transform duration-150 cursor-pointer',
                    'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white',
                    'hover:-translate-y-1 hover:ring-4 hover:ring-[#FFD426] active:translate-y-0.5',
                    isCompact
                      ? 'rounded-2xl border-[2.5px] border-[#07193D] shadow-[0_3px_0_#07193D]'
                      : 'rounded-[22px] border-[3.5px] border-[#07193D] shadow-[0_6px_0_#07193D]',
                  ].join(' ')}
                >
                  <GameThumbnail
                    game={game}
                    className="h-full w-full border-0 transition-transform duration-200 group-hover:scale-105"
                  />

                  {/* Subtle top sheen */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-white/25 to-transparent"
                  />

                  {/* Bottom Title Overlay */}
                  <div
                    className={[
                      'absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#041033]/95 via-[#041033]/75 to-transparent',
                      isCompact ? 'px-1.5 pt-4 pb-1' : 'px-2.5 pt-6 pb-2',
                    ].join(' ')}
                  >
                    <div
                      className={[
                        'font-display text-stroke-sm font-bold leading-tight text-white truncate',
                        isCompact ? 'text-[11px]' : 'text-sm sm:text-base',
                      ].join(' ')}
                    >
                      {game.name}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Subtle Bottom Helper */}
      {!(isCompact && step === 'game') && (
        <footer className="flex items-center justify-center">
          <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-blue-100 drop-shadow-[0_2px_0_#07193D]">
            <Gamepad2 className="h-4 w-4 text-[#FFD426]" strokeWidth={2.75} aria-hidden="true" />
            <span>
              {step === 'players'
                ? 'Choose 1-Player or 2-Player mode'
                : 'Tap any game to jump straight in'}
            </span>
          </p>
        </footer>
      )}
    </main>
  );
}
