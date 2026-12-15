import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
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
import {
  PARTY_GAMES,
  pickRandomGameIds,
  toggleSelectedGameId,
  type PlayerCount,
  type TournamentGameCount,
} from '../utils/games';
import type { LayoutTier } from '../utils/orientation';
import { prefetchDocument } from '../utils/preloadAssets';
import { soundEngine } from '../utils/sound';

type TournamentStep = 'setup' | 'lineup';

interface TournamentSetupViewProps {
  layoutTier: LayoutTier;
  characterSelection: CharacterSelection;
  isMuted: boolean;
  muteLocked: boolean;
  fullscreenSupported?: boolean;
  isFullscreen?: boolean;
  onToggleMute: () => void;
  onToggleFullscreen?: () => void;
  onOpenCharacters: (player?: 1 | 2) => void;
  onBackToTitle: () => void;
  onStartTournament: (
    playerCount: PlayerCount,
    gameCount: TournamentGameCount,
    selectedGameIds: string[]
  ) => void;
}

export function TournamentSetupView({
  layoutTier,
  characterSelection,
  isMuted,
  muteLocked,
  fullscreenSupported = false,
  isFullscreen = false,
  onToggleMute,
  onToggleFullscreen,
  onOpenCharacters,
  onBackToTitle,
  onStartTournament,
}: TournamentSetupViewProps) {
  const isCompact = layoutTier === 'compact-landscape';
  const [step, setStep] = useState<TournamentStep>('setup');
  const [playerCount, setPlayerCount] = useState<PlayerCount>(1);
  const [gameCount, setGameCount] = useState<TournamentGameCount>(3);
  const [selectedGameIds, setSelectedGameIds] = useState<string[]>([]);
  const p1Animal = VOXEL_ANIMALS[characterSelection.p1Animal] ?? VOXEL_ANIMALS[0];
  const p2Animal = VOXEL_ANIMALS[characterSelection.p2Animal] ?? VOXEL_ANIMALS[1];

  const handleBack = () => {
    soundEngine.playPop(0.85);
    if (step === 'lineup') {
      setStep('setup');
    } else {
      onBackToTitle();
    }
  };

  const handleContinue = () => {
    soundEngine.playPop(1.1);
    setSelectedGameIds((prev) => prev.slice(0, gameCount));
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

  useEffect(() => {
    for (const id of selectedGameIds) {
      const game = PARTY_GAMES.find((g) => g.id === id);
      if (game) prefetchDocument(game.gameUrl);
    }
  }, [selectedGameIds]);

  return (
    <main
      data-testid="tournament-setup"
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-radial from-[#1674FF] via-[#043EC8] to-[#02237E] p-4 sm:p-6 text-white"
    >
      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 shrink-0">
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

          <h1 className="font-display text-stroke-sm text-xl sm:text-3xl font-bold tracking-wide text-[#FFD426] whitespace-nowrap">
            Tournament
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <ChunkyButton
            variant="emerald"
            size="sm"
            aria-label={`Customize characters (P1 ${p1Animal.name}, P2 ${p2Animal.name})`}
            title="Characters"
            onClick={() => onOpenCharacters(1)}
            className={
              isCompact
                ? '!h-10 !px-2.5 !rounded-2xl !border-[3.5px]'
                : '!h-11 sm:!h-13 !px-3 !rounded-2xl !border-[3.5px]'
            }
          >
            <span className="flex items-center -space-x-1.5" aria-hidden="true">
              <VoxelAvatar
                animalIndex={p1Animal.index}
                className={isCompact ? 'h-6 w-6' : 'h-7 w-7 sm:h-8 sm:w-8'}
              />
              {playerCount === 2 && (
                <VoxelAvatar
                  animalIndex={p2Animal.index}
                  className={isCompact ? 'h-6 w-6' : 'h-7 w-7 sm:h-8 sm:w-8'}
                />
              )}
            </span>
          </ChunkyButton>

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

      {/* Step 1: Combined Players & Cup Length Setup */}
      {step === 'setup' && (
        <section
          aria-label="Tournament options"
          className={[
            'mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center',
            isCompact ? 'gap-4' : 'gap-6 sm:gap-8',
          ].join(' ')}
        >
          {/* Players */}
          <div className="grid w-full grid-cols-2 gap-4 sm:gap-6">
            <button
              type="button"
              aria-pressed={playerCount === 1}
              onClick={() => {
                soundEngine.playPop(1.0);
                setPlayerCount(1);
              }}
              className={[
                'flex items-center justify-center gap-3 rounded-[24px] border-[4px] cursor-pointer transition-[transform,filter,box-shadow,border-color] duration-150 active:translate-y-[2px]',
                'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white',
                isCompact ? 'py-3.5 px-4' : 'py-5 px-5',
                playerCount === 1
                  ? 'border-white bg-gradient-to-b from-[#FFE14D] via-[#FFC917] to-[#F59E0B] text-[#241100] shadow-[inset_0_4px_0_rgba(255,255,255,0.65),0_6px_0_#07193D]'
                  : 'border-[#07193D] bg-[#09359E] text-blue-100 opacity-85 hover:opacity-100 shadow-[0_6px_0_#07193D]',
              ].join(' ')}
            >
              <User className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.75} aria-hidden="true" />
              <span className="font-display text-lg sm:text-2xl font-bold">1 Player</span>
            </button>

            <button
              type="button"
              aria-pressed={playerCount === 2}
              onClick={() => {
                soundEngine.playPop(1.1);
                setPlayerCount(2);
              }}
              className={[
                'flex items-center justify-center gap-3 rounded-[24px] border-[4px] cursor-pointer transition-[transform,filter,box-shadow,border-color] duration-150 active:translate-y-[2px]',
                'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white',
                isCompact ? 'py-3.5 px-4' : 'py-5 px-5',
                playerCount === 2
                  ? 'border-white bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#159947] text-white shadow-[inset_0_4px_0_rgba(255,255,255,0.45),0_6px_0_#07193D]'
                  : 'border-[#07193D] bg-[#09359E] text-blue-100 opacity-85 hover:opacity-100 shadow-[0_6px_0_#07193D]',
              ].join(' ')}
            >
              <Users className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.75} aria-hidden="true" />
              <span className="font-display text-lg sm:text-2xl font-bold">2 Players</span>
            </button>
          </div>

          {/* Games Count */}
          <div className="grid w-full grid-cols-2 gap-4 sm:gap-6">
            <button
              type="button"
              aria-pressed={gameCount === 3}
              onClick={() => {
                soundEngine.playPop(1.05);
                setGameCount(3);
              }}
              className={[
                'flex items-center justify-center gap-3 rounded-[24px] border-[4px] cursor-pointer transition-[transform,filter,box-shadow,border-color] duration-150 active:translate-y-[2px]',
                'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white',
                isCompact ? 'py-3.5 px-4' : 'py-5 px-5',
                gameCount === 3
                  ? 'border-white bg-gradient-to-b from-[#38BDF8] via-[#0EA5E9] to-[#0284C7] text-white shadow-[inset_0_4px_0_rgba(255,255,255,0.45),0_6px_0_#07193D]'
                  : 'border-[#07193D] bg-[#09359E] text-blue-100 opacity-85 hover:opacity-100 shadow-[0_6px_0_#07193D]',
              ].join(' ')}
            >
              <span className="font-display text-2xl sm:text-3xl font-bold text-[#FFD426] tabular-nums">
                3
              </span>
              <span className="font-display text-lg sm:text-2xl font-bold">Games</span>
            </button>

            <button
              type="button"
              aria-pressed={gameCount === 5}
              onClick={() => {
                soundEngine.playPop(1.12);
                setGameCount(5);
              }}
              className={[
                'flex items-center justify-center gap-3 rounded-[24px] border-[4px] cursor-pointer transition-[transform,filter,box-shadow,border-color] duration-150 active:translate-y-[2px]',
                'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white',
                isCompact ? 'py-3.5 px-4' : 'py-5 px-5',
                gameCount === 5
                  ? 'border-white bg-gradient-to-b from-[#FF6B81] via-[#F43F5E] to-[#D91E41] text-white shadow-[inset_0_4px_0_rgba(255,255,255,0.45),0_6px_0_#07193D]'
                  : 'border-[#07193D] bg-[#09359E] text-blue-100 opacity-85 hover:opacity-100 shadow-[0_6px_0_#07193D]',
              ].join(' ')}
            >
              <span className="font-display text-2xl sm:text-3xl font-bold text-[#FFD426] tabular-nums">
                5
              </span>
              <span className="font-display text-lg sm:text-2xl font-bold">Games</span>
            </button>
          </div>

          <ChunkyButton
            variant="primary"
            size={isCompact ? 'md' : 'lg'}
            onClick={handleContinue}
            className={isCompact ? 'w-52 !py-2.5' : 'w-64 !py-3.5'}
          >
            <span>Next</span>
            <ArrowRight className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
          </ChunkyButton>
        </section>
      )}

      {/* Step 2: Select 3 or 5 Games from the 10-Game Lineup */}
      {step === 'lineup' && (
        <section
          aria-label="Choose tournament games"
          className={[
            'mx-auto flex w-full flex-1 flex-col min-h-0',
            isCompact ? 'max-w-[680px] justify-start pt-2' : 'max-w-[min(960px,135dvh)] justify-center py-2',
          ].join(' ')}
        >
          {/* Header Row */}
          <div className={isCompact ? 'mb-2 flex items-center justify-between gap-2' : 'mb-4 flex items-center justify-between gap-3'}>
            <div className="flex items-baseline gap-2.5">
              <h2 className="font-display text-stroke-sm text-base sm:text-2xl font-bold text-white">
                Select Games
              </h2>
              <span
                data-testid="selected-count"
                className="font-display text-sm sm:text-lg font-bold text-[#FFD426] tabular-nums"
              >
                {selectedGameIds.length} / {gameCount}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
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

          {/* 10-Game Poster Grid */}
          <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3">
            <div
              className={[
                'grid grid-cols-5 auto-rows-max',
                isCompact ? 'gap-3' : 'gap-4 sm:gap-5',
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
                    onMouseEnter={() => prefetchDocument(game.gameUrl)}
                    onFocus={() => prefetchDocument(game.gameUrl)}
                    onPointerDown={() => prefetchDocument(game.gameUrl)}
                    onClick={() => handleToggleGame(game.id)}
                    style={{ backgroundColor: game.accentBg }}
                    className={[
                      'group relative aspect-square w-full overflow-hidden text-left transition-[transform,filter,opacity,border-color,box-shadow] duration-150',
                      'focus-visible:outline-none focus-visible:border-white',
                      isCompact
                        ? 'rounded-2xl border-[3px]'
                        : 'rounded-[22px] border-[3.5px]',
                      isSelected
                        ? 'border-[#FFD426] shadow-[inset_0_0_0_2.5px_#FFD426,0_6px_0_#07193D] active:translate-y-[2px] cursor-pointer'
                        : isLockedOut
                          ? 'border-[#07193D] opacity-40 grayscale-[35%] shadow-[0_6px_0_#07193D] cursor-not-allowed'
                          : 'border-[#07193D] hover:border-white/90 hover:brightness-105 active:translate-y-[2px] shadow-[0_6px_0_#07193D] cursor-pointer',
                    ].join(' ')}
                  >
                    <GameThumbnail
                      game={game}
                      className="h-full w-full border-0 transition-transform duration-200 group-hover:scale-105"
                    />

                    {/* Selected Number Badge Only */}
                    {isSelected && (
                      <span
                        className={[
                          'absolute flex items-center justify-center rounded-xl border-[2.5px] border-[#07193D] bg-[#FFD426] font-display font-bold text-[#241100] shadow-[0_3px_0_#07193D] tabular-nums',
                          isCompact ? 'top-2 right-2 h-6 w-6 text-xs' : 'top-2.5 right-2.5 h-8 w-8 text-base',
                        ].join(' ')}
                      >
                        {orderIndex + 1}
                      </span>
                    )}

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
                );
              })}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
