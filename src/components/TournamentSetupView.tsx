import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Play,
  Shuffle,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChunkyButton } from './ChunkyButton';
import { FullscreenButton } from './FullscreenButton';
import { GameThumbnail } from './GameThumbnail';
import {
  PARTY_GAMES,
  pickRandomGameIds,
  toggleSelectedGameId,
  type PlayerCount,
  type TournamentGameCount,
} from '../utils/games';
import type { LayoutTier } from '../utils/orientation';
import { soundEngine } from '../utils/sound';

type TournamentStep = 'players' | 'count' | 'lineup';

interface TournamentSetupViewProps {
  layoutTier: LayoutTier;
  isMuted: boolean;
  muteLocked: boolean;
  fullscreenSupported?: boolean;
  isFullscreen?: boolean;
  onToggleMute: () => void;
  onToggleFullscreen?: () => void;
  onBackToTitle: () => void;
  onStartTournament: (
    playerCount: PlayerCount,
    gameCount: TournamentGameCount,
    selectedGameIds: string[]
  ) => void;
}

export function TournamentSetupView({
  layoutTier,
  isMuted,
  muteLocked,
  fullscreenSupported = false,
  isFullscreen = false,
  onToggleMute,
  onToggleFullscreen,
  onBackToTitle,
  onStartTournament,
}: TournamentSetupViewProps) {
  const isCompact = layoutTier === 'compact-landscape';
  const [step, setStep] = useState<TournamentStep>('players');
  const [playerCount, setPlayerCount] = useState<PlayerCount>(1);
  const [gameCount, setGameCount] = useState<TournamentGameCount>(3);
  const [selectedGameIds, setSelectedGameIds] = useState<string[]>([]);

  const handleBack = () => {
    soundEngine.playPop(0.85);
    if (step === 'lineup') {
      setStep('count');
    } else if (step === 'count') {
      setStep('players');
    } else {
      onBackToTitle();
    }
  };

  const handleSelectPlayers = (count: PlayerCount) => {
    soundEngine.playPop(1.05);
    setPlayerCount(count);
    setStep('count');
  };

  const handleSelectGameCount = (count: TournamentGameCount) => {
    soundEngine.playPop(1.1);
    setGameCount(count);
    setSelectedGameIds((prev) => prev.slice(0, count));
    setStep('lineup');
  };

  const handleToggleGame = (gameId: string) => {
    soundEngine.playPop(1.0);
    setSelectedGameIds((prev) => toggleSelectedGameId(prev, gameId, gameCount));
  };

  const handleAutoPick = () => {
    soundEngine.playPop(1.2);
    setSelectedGameIds(pickRandomGameIds(gameCount));
  };

  const isLineupReady = selectedGameIds.length === gameCount;

  return (
    <main
      data-testid="tournament-setup"
      className="relative flex h-dvh w-full flex-col justify-between overflow-hidden bg-radial from-[#1674FF] via-[#043EC8] to-[#02237E] p-3.5 sm:p-6 text-white"
    >
      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <ChunkyButton
            variant="ghost"
            size="sm"
            onClick={handleBack}
            aria-label="Go back"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            <span>Back</span>
          </ChunkyButton>

          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="font-display text-stroke-sm text-xl sm:text-3xl font-bold tracking-wide text-[#FFD426] whitespace-nowrap">
              Tournament
            </h1>
            <span className="hidden sm:inline text-xs font-extrabold text-blue-200 whitespace-nowrap">
              {step === 'players' && 'Step 1 of 3 · Players'}
              {step === 'count' && `Step 2 of 3 · ${playerCount === 1 ? '1 Player' : '2 Players'}`}
              {step === 'lineup' &&
                `Step 3 of 3 · ${playerCount === 1 ? '1 Player' : '2 Players'} · ${gameCount} Games`}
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
              <span className="text-xs sm:text-sm font-extrabold opacity-80">Solo Cup Run</span>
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

      {/* Step 2: Game Count (3 or 5) */}
      {step === 'count' && (
        <section
          aria-label="Select number of games"
          className="mx-auto flex w-full max-w-2xl flex-col items-center my-auto"
        >
          <h2
            className={[
              'font-display text-stroke-sm font-bold text-white text-center',
              isCompact ? 'text-2xl mb-4' : 'text-3xl sm:text-4xl mb-7',
            ].join(' ')}
          >
            How Many Games?
          </h2>

          <div className="grid w-full grid-cols-2 gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => handleSelectGameCount(3)}
              className={[
                'flex flex-col items-center justify-center rounded-[26px] border-[4px] border-[#07193D] bg-gradient-to-b from-[#38BDF8] via-[#0EA5E9] to-[#0284C7] text-white cursor-pointer',
                'shadow-[inset_0_4px_0_rgba(255,255,255,0.45),0_8px_0_#07193D] transition-transform duration-150 hover:-translate-y-1 active:translate-y-[4px]',
                'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white',
                isCompact ? 'py-5 px-4 gap-1.5' : 'py-9 px-6 gap-2.5',
              ].join(' ')}
            >
              <span className="font-display text-stroke-dark text-4xl sm:text-5xl font-bold text-[#FFD426] tabular-nums">
                3
              </span>
              <span className="font-display text-stroke-sm text-xl sm:text-2xl font-bold">
                3 Games
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-blue-100">Quick Cup</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectGameCount(5)}
              className={[
                'flex flex-col items-center justify-center rounded-[26px] border-[4px] border-[#07193D] bg-gradient-to-b from-[#FF6B81] via-[#F43F5E] to-[#D91E41] text-white cursor-pointer',
                'shadow-[inset_0_4px_0_rgba(255,255,255,0.45),0_8px_0_#07193D] transition-transform duration-150 hover:-translate-y-1 active:translate-y-[4px]',
                'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white',
                isCompact ? 'py-5 px-4 gap-1.5' : 'py-9 px-6 gap-2.5',
              ].join(' ')}
            >
              <span className="font-display text-stroke-dark text-4xl sm:text-5xl font-bold text-[#FFD426] tabular-nums">
                5
              </span>
              <span className="font-display text-stroke-sm text-xl sm:text-2xl font-bold">
                5 Games
              </span>
              <span className="text-xs sm:text-sm font-extrabold text-rose-100">Grand Cup</span>
            </button>
          </div>
        </section>
      )}

      {/* Step 3: Select 3 or 5 Games from the 9-Game Lineup */}
      {step === 'lineup' && (
        <section
          aria-label="Choose tournament games"
          className={[
            'mx-auto flex w-full flex-1 flex-col min-h-0',
            isCompact ? 'max-w-[540px] justify-start pt-1' : 'max-w-[690px] justify-center py-1',
          ].join(' ')}
        >
          {/* Header Row */}
          <div className={isCompact ? 'mb-1.5 flex items-center justify-between gap-2' : 'mb-3 flex items-center justify-between gap-3'}>
            <div className="flex items-baseline gap-2.5">
              <h2 className="font-display text-stroke-sm text-base sm:text-2xl font-bold text-white">
                Select {gameCount} Games
              </h2>
              <span
                data-testid="selected-count"
                className="font-display text-sm sm:text-lg font-bold text-[#FFD426] tabular-nums"
              >
                {selectedGameIds.length} / {gameCount}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <ChunkyButton
                variant="ghost"
                size="sm"
                onClick={handleAutoPick}
                aria-label={`Auto pick ${gameCount} random games`}
              >
                <Shuffle className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.75} aria-hidden="true" />
                <span>Auto Pick</span>
              </ChunkyButton>

              <ChunkyButton
                variant="primary"
                size={isCompact ? 'sm' : 'md'}
                data-start="true"
                disabled={!isLineupReady}
                onClick={() => onStartTournament(playerCount, gameCount, selectedGameIds)}
              >
                <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-current" strokeWidth={2.5} aria-hidden="true" />
                <span>Start</span>
              </ChunkyButton>
            </div>
          </div>

          {/* 9-Game Large Poster Grid: always 3 per row with clean side offset & bottom-overlaid titles */}
          <div className={isCompact ? 'flex-1 min-h-0 overflow-y-auto pr-1 pb-2 pt-1' : ''}>
            <div
              className={[
                'grid grid-cols-3 auto-rows-max',
                isCompact ? 'gap-2.5' : 'gap-4',
              ].join(' ')}
            >
            {PARTY_GAMES.map((game) => {
              const orderIndex = selectedGameIds.indexOf(game.id);
              const isSelected = orderIndex !== -1;
              const isLockedOut = !isSelected && selectedGameIds.length >= gameCount;

              return (
                <button
                  key={game.id}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={isLockedOut}
                  onClick={() => handleToggleGame(game.id)}
                  style={{ backgroundColor: game.accentBg }}
                  className={[
                    'group relative aspect-square w-full overflow-hidden text-left transition-[transform,filter,opacity] duration-150',
                    'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white',
                    isCompact
                      ? 'rounded-2xl border-[3px] border-[#07193D]'
                      : 'rounded-[24px] border-[4px] border-[#07193D]',
                    isSelected
                      ? 'ring-4 ring-[#FFD426] shadow-[0_7px_0_#07193D] -translate-y-1 cursor-pointer'
                      : isLockedOut
                        ? 'opacity-45 grayscale-[30%] shadow-[0_3px_0_#07193D] cursor-not-allowed'
                        : 'hover:-translate-y-1 active:translate-y-0.5 shadow-[0_6px_0_#07193D] cursor-pointer',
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

                  {/* Selection Order / Checkbox Badge */}
                  {isSelected ? (
                    <span
                      className={[
                        'absolute flex items-center justify-center rounded-xl border-[2.5px] border-[#07193D] bg-[#FFD426] font-display font-bold text-[#241100] shadow-[0_3px_0_#07193D] tabular-nums',
                        isCompact ? 'top-2 right-2 h-6 w-6 text-xs' : 'top-2.5 right-2.5 h-8 w-8 text-base',
                      ].join(' ')}
                    >
                      {orderIndex + 1}
                    </span>
                  ) : (
                    !isLockedOut && (
                      <span
                        aria-hidden="true"
                        className={[
                          'absolute flex items-center justify-center rounded-xl border-2 border-white/45 bg-[#07193D]/45 text-transparent',
                          isCompact ? 'top-2 right-2 h-6 w-6' : 'top-2.5 right-2.5 h-7 w-7',
                        ].join(' ')}
                      >
                        <Check className="h-4 w-4" />
                      </span>
                    )
                  )}

                  {/* Bottom Title Overlay on the Image */}
                  <div
                    className={[
                      'absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#041033]/95 via-[#041033]/75 to-transparent',
                      isCompact ? 'px-2 pt-5 pb-1.5' : 'px-3 pt-8 pb-2.5',
                    ].join(' ')}
                  >
                    <div
                      className={[
                        'font-display text-stroke-sm font-bold leading-tight text-white truncate',
                        isCompact ? 'text-xs' : 'text-base sm:text-lg',
                      ].join(' ')}
                    >
                      {game.name}
                    </div>
                  </div>
                </button>
              );
            })}
            </div>
          </div>
        </section>
      )}

      {/* Subtle Bottom Helper */}
      {!(isCompact && step === 'lineup') && (
        <footer className="flex items-center justify-center">
          <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-blue-100 drop-shadow-[0_2px_0_#07193D]">
            <Trophy className="h-4 w-4 text-[#FFD426]" strokeWidth={2.75} aria-hidden="true" />
            <span>
              {step === 'players' && 'Choose Solo or 2-Player Tournament'}
              {step === 'count' && 'Pick 3 or 5 games for your Tournament cup'}
              {step === 'lineup' && `Pick ${gameCount} games from the 9-game roster to unlock Start`}
            </span>
          </p>
        </footer>
      )}
    </main>
  );
}
