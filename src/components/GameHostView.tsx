import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChunkyButton } from './ChunkyButton';
import { FullscreenButton } from './FullscreenButton';
import { GameThumbnail } from './GameThumbnail';
import { VoxelAvatar } from './VoxelAvatar';
import {
  reportGameplayStart,
  reportGameplayStop,
  reportHappytime,
  requestPortalMidgameAd,
} from '../platform/crazygames';
import { publicUrl } from '../platform/publicUrl';
import { VOXEL_ANIMALS, type CharacterSelection } from '../utils/characters';
import { matchControls, PARTY_GAMES, type PartyGame, type PlayerCount } from '../utils/games';
import type { LayoutTier } from '../utils/orientation';
import { prefetchDocument } from '../utils/preloadAssets';
import { soundEngine } from '../utils/sound';
import {
  buildTournamentCast,
  computeTournamentStandings,
  isTournamentComplete,
  resolveMatchOutcome,
  type MatchOutcome,
  type TournamentParticipantAnimals,
  type TournamentSeriesState,
} from '../utils/tournament';

interface GameHostViewProps {
  layoutTier: LayoutTier;
  isTouch?: boolean;
  game: PartyGame;
  playerCount: PlayerCount;
  characterSelection: CharacterSelection;
  tournamentSeries?: TournamentSeriesState | null;
  matchNumber?: number;
  isMuted: boolean;
  muteLocked: boolean;
  fullscreenSupported?: boolean;
  isFullscreen?: boolean;
  onToggleMute: () => void;
  onToggleFullscreen?: () => void;
  onAutoFullscreen?: () => void;
  onPlayable: () => void;
  onAdMuteChange: (muted: boolean) => void;
  onExit: () => void;
  onTournamentGameComplete?: (ranks: string[]) => void;
  onNextTournamentGame?: () => void;
  onRestartTournament?: () => void;
}

export function GameHostView({
  layoutTier,
  isTouch = false,
  game,
  playerCount,
  characterSelection,
  tournamentSeries,
  matchNumber = 1,
  isMuted,
  muteLocked,
  fullscreenSupported = false,
  isFullscreen = false,
  onToggleMute,
  onToggleFullscreen,
  onAutoFullscreen,
  onPlayable,
  onAdMuteChange,
  onExit,
  onTournamentGameComplete,
  onNextTournamentGame,
  onRestartTournament,
}: GameHostViewProps) {
  const isCompact = layoutTier === 'compact-landscape';
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const podiumIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [runId, setRunId] = useState(0);
  const [humansOut, setHumansOut] = useState(false);
  const [matchOutcome, setMatchOutcome] = useState<MatchOutcome | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [podiumReady, setPodiumReady] = useState(false);
  const [podiumSettled, setPodiumSettled] = useState(false);
  const [podiumDone, setPodiumDone] = useState(false);
  const [adLock, setAdLock] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [controlsHintState, setControlsHintState] = useState<'hidden' | 'visible' | 'fading'>('hidden');

  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const playerCountRef = useRef(playerCount);
  playerCountRef.current = playerCount;
  const charSelRef = useRef(characterSelection);
  charSelRef.current = characterSelection;
  const tournamentSeriesRef = useRef(tournamentSeries);
  tournamentSeriesRef.current = tournamentSeries;
  const onTournamentCompleteRef = useRef(onTournamentGameComplete);
  onTournamentCompleteRef.current = onTournamentGameComplete;
  const matchOutcomeRef = useRef(matchOutcome);
  matchOutcomeRef.current = matchOutcome;
  const onPlayableRef = useRef(onPlayable);
  onPlayableRef.current = onPlayable;
  const onAdMuteChangeRef = useRef(onAdMuteChange);
  onAdMuteChangeRef.current = onAdMuteChange;
  const gameplayOnRef = useRef(false);
  const simPausedRef = useRef(false);
  const matchStartedRef = useRef(false);
  const podiumInitSentRef = useRef(false);
  const quickCastRef = useRef<TournamentParticipantAnimals | null>(null);
  if (!tournamentSeries && !quickCastRef.current) {
    quickCastRef.current = buildTournamentCast(playerCount, characterSelection);
  }

  const postToGame = (type: string, extra?: Record<string, unknown>) => {
    const target = podiumIframeRef.current?.contentWindow ?? iframeRef.current?.contentWindow;
    if (!target) return;
    target.postMessage({ source: 'voxel-party-hub', type, ...extra }, '*');
  };

  const disposeCurrentGame = () => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { source: 'voxel-party-hub', type: 'party:dispose' },
        '*'
      );
    }
    if (podiumIframeRef.current?.contentWindow) {
      podiumIframeRef.current.contentWindow.postMessage(
        { source: 'voxel-party-hub', type: 'party:dispose' },
        '*'
      );
    }
  };

  const handleExit = () => {
    disposeCurrentGame();
    onExit();
  };

  const setSimulationPaused = (paused: boolean) => {
    if (simPausedRef.current === paused) return;
    simPausedRef.current = paused;
    postToGame(paused ? 'party:pause' : 'party:resume');
  };

  const beginGameplay = () => {
    if (gameplayOnRef.current) return;
    gameplayOnRef.current = true;
    void reportGameplayStart();
  };

  const endGameplay = () => {
    if (!gameplayOnRef.current) return;
    gameplayOnRef.current = false;
    void reportGameplayStop();
  };

  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const isLoadedRef = useRef(isLoaded);
  isLoadedRef.current = isLoaded;
  const adLockRef = useRef(adLock);
  adLockRef.current = adLock;

  const setPausedState = useCallback((paused: boolean) => {
    if (paused) {
      if (!isLoadedRef.current || matchOutcomeRef.current || adLockRef.current) {
        return;
      }
      setIsPaused(true);
      setSimulationPaused(true);
      endGameplay();
      postToGame('party:mute', { muted: true });
      return;
    }
    setIsPaused(false);
    if (!matchOutcomeRef.current) {
      setSimulationPaused(false);
      postToGame('party:mute', { muted: isMutedRef.current });
      if (matchStartedRef.current) {
        beginGameplay();
      }
      try {
        iframeRef.current?.focus();
        iframeRef.current?.contentWindow?.focus();
      } catch {
        // Ignore focus restrictions
      }
    }
  }, []);

  const togglePauseRef = useRef(() => {});
  togglePauseRef.current = () => {
    if (!isLoadedRef.current || matchOutcomeRef.current || adLockRef.current) {
      return;
    }
    soundEngine.playPop(isPausedRef.current ? 1.1 : 0.9);
    setPausedState(!isPausedRef.current);
  };

  useEffect(() => {
    setHumansOut(false);
    setMatchOutcome(null);
    setIsLoaded(false);
    setPodiumReady(false);
    setPodiumSettled(false);
    setPodiumDone(false);
    setIsPaused(false);
    setControlsHintState('hidden');
    setSimulationPaused(false);
    matchStartedRef.current = false;
    podiumInitSentRef.current = false;
    if (!tournamentSeriesRef.current) {
      quickCastRef.current = buildTournamentCast(playerCountRef.current, charSelRef.current);
    }
  }, [game.id, runId]);

  useEffect(() => {
    if (!isLoaded || game.id === 'sky-stack') {
      setControlsHintState('hidden');
      return;
    }
    setControlsHintState('visible');
    const fadeTimer = window.setTimeout(() => setControlsHintState('fading'), 5400);
    const hideTimer = window.setTimeout(() => setControlsHintState('hidden'), 6000);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [isLoaded, game.id, runId]);

  useEffect(() => {
    if (!isLoaded || !tournamentSeries) return;
    prefetchDocument(publicUrl('podium.html'));
    const nextGameId = tournamentSeries.selectedGameIds[matchNumber];
    if (nextGameId) {
      const nextGame = PARTY_GAMES.find((g) => g.id === nextGameId);
      if (nextGame) prefetchDocument(nextGame.gameUrl);
    }
  }, [isLoaded, tournamentSeries, matchNumber]);

  // Keep embedded game or podium mute state synced live
  useEffect(() => {
    const muted = isMuted || isPaused || adLock;
    const gameWin = iframeRef.current?.contentWindow;
    if (gameWin) {
      gameWin.postMessage({ source: 'voxel-party-hub', type: 'party:mute', muted }, '*');
    }
    const podiumWin = podiumIframeRef.current?.contentWindow;
    if (podiumWin) {
      podiumWin.postMessage({ source: 'voxel-party-hub', type: 'party:mute', muted }, '*');
    }
  }, [isMuted, isPaused, adLock, podiumReady]);

  // Handle PartyBridge messages from embedded HTML game or podium scene
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'voxel-party-game') return;

      const isPodiumMsg =
        podiumIframeRef.current && event.source === podiumIframeRef.current.contentWindow;
      const isGameMsg =
        iframeRef.current && event.source === iframeRef.current.contentWindow;

      if (isPodiumMsg) {
        if (data.type === 'party:ready') {
          setPodiumReady(true);
        } else if (data.type === 'party:podium-settled') {
          setPodiumSettled(true);
        } else if (data.type === 'party:podium-done') {
          setPodiumSettled(true);
          setPodiumDone(true);
        }
        return;
      }

      if (iframeRef.current && !isGameMsg) return;

      if (data.type === 'party:ready') {
        setIsLoaded(true);
        onPlayableRef.current();
        launchMatchRef.current();
      } else if (data.type === 'party:humans-out') {
        setHumansOut(Boolean(data.isOut));
      } else if (data.type === 'party:toggle-pause') {
        togglePauseRef.current();
      } else if (data.type === 'party:finish') {
        if (matchOutcomeRef.current) return;
        const ranks = Array.isArray(data.ranks) ? (data.ranks as string[]) : ['p1', 'p2', 'bot1', 'bot2'];
        const activeCast =
          tournamentSeriesRef.current?.participantAnimals ??
          quickCastRef.current ??
          buildTournamentCast(playerCountRef.current, charSelRef.current);
        const outcome = resolveMatchOutcome(playerCountRef.current, ranks, activeCast);
        if (tournamentSeriesRef.current && iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(
            { source: 'voxel-party-hub', type: 'party:dispose' },
            '*'
          );
        }
        setHumansOut(false);
        setIsPaused(false);
        setMatchOutcome(outcome);
        soundEngine.playVictory();
        if (playerCountRef.current === 2 || outcome.standings[0]?.isHuman) {
          void reportHappytime();
        }
        onTournamentCompleteRef.current?.(ranks);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      disposeCurrentGame();
      endGameplay();
      setSimulationPaused(false);
    };
  }, []);

  useEffect(() => {
    const FORWARDED_CODES = new Set([
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
      'Enter',
      'ShiftRight',
    ]);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape' || event.code === 'KeyP') {
        if (event.repeat) return;
        if (!isLoadedRef.current || matchOutcomeRef.current || adLockRef.current) {
          return;
        }
        event.preventDefault();
        togglePauseRef.current();
        return;
      }
      if (
        !isLoadedRef.current ||
        isPausedRef.current ||
        matchOutcomeRef.current ||
        adLockRef.current ||
        !FORWARDED_CODES.has(event.code)
      ) {
        return;
      }
      const targetWin = iframeRef.current?.contentWindow;
      if (!targetWin) return;
      if (event.target instanceof HTMLElement && event.target.tagName === 'BUTTON') {
        event.target.blur();
      }
      event.preventDefault();
      targetWin.postMessage(
        {
          source: 'voxel-party-hub',
          type: 'party:key',
          down: true,
          code: event.code,
          repeat: event.repeat,
        },
        '*'
      );
      try {
        iframeRef.current?.focus();
        targetWin.focus();
      } catch {
        // Ignore focus restrictions
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (!FORWARDED_CODES.has(event.code)) return;
      const targetWin = iframeRef.current?.contentWindow;
      if (!targetWin) return;
      targetWin.postMessage(
        {
          source: 'voxel-party-hub',
          type: 'party:key',
          down: false,
          code: event.code,
          repeat: false,
        },
        '*'
      );
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Midgame ads run on the results screen, after gameplay has stopped.
  useEffect(() => {
    if (!matchOutcome) return;
    let alive = true;
    endGameplay();
    setAdLock(true);
    setSimulationPaused(true);
    void requestPortalMidgameAd({
      onStarted: () => {
        if (!alive) return;
        onAdMuteChangeRef.current(true);
        postToGame('party:mute', { muted: true });
      },
      onSettled: () => {
        if (!alive) return;
        onAdMuteChangeRef.current(false);
        setSimulationPaused(false);
        setAdLock(false);
      },
    });
    return () => {
      alive = false;
      onAdMuteChangeRef.current(false);
      setSimulationPaused(false);
      setAdLock(false);
    };
  }, [matchOutcome]);

  // Initialize 3D Podium scene once tournamentSeries has recorded the finished match
  useEffect(() => {
    if (!podiumReady || !matchOutcome || !tournamentSeries || podiumInitSentRef.current) return;
    const win = podiumIframeRef.current?.contentWindow;
    if (!win) return;
    podiumInitSentRef.current = true;
    const standings = computeTournamentStandings(tournamentSeries);
    win.postMessage(
      {
        source: 'voxel-party-hub',
        type: 'party:init',
        cfg: {
          muted: isMutedRef.current || adLockRef.current,
          standings,
          isFinal: isTournamentComplete(tournamentSeries),
          matchNumber,
          gameCount: tournamentSeries.gameCount,
          playerCount: playerCountRef.current,
          gameName: game.name,
        },
      },
      '*'
    );
    if (simPausedRef.current) {
      win.postMessage({ source: 'voxel-party-hub', type: 'party:pause' }, '*');
    }
  }, [podiumReady, matchOutcome, tournamentSeries, matchNumber, game.name]);

  const launchMatch = () => {
    if (matchStartedRef.current) return;
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    matchStartedRef.current = true;
    const activeCast =
      tournamentSeriesRef.current?.participantAnimals ??
      quickCastRef.current ??
      buildTournamentCast(playerCountRef.current, charSelRef.current);
    quickCastRef.current = activeCast;
    target.postMessage(
      {
        source: 'voxel-party-hub',
        type: 'party:init',
        cfg: {
          humanCount: playerCountRef.current,
          muted: isMutedRef.current,
          p1Animal: charSelRef.current.p1Animal,
          p2Animal: charSelRef.current.p2Animal,
          participantAnimals: activeCast,
        },
      },
      '*'
    );
    beginGameplay();
    try {
      iframeRef.current?.focus();
      target.focus();
      window.requestAnimationFrame(() => {
        try {
          iframeRef.current?.focus();
          iframeRef.current?.contentWindow?.focus();
        } catch {
          // Ignore focus restrictions
        }
      });
    } catch {
      // Ignore focus restrictions
    }
  };
  const launchMatchRef = useRef(launchMatch);
  launchMatchRef.current = launchMatch;

  const handleSkipToWinner = () => {
    soundEngine.playPop(1.1);
    const target = iframeRef.current?.contentWindow;
    if (target) {
      target.postMessage({ source: 'voxel-party-hub', type: 'party:declare-winner' }, '*');
    }
  };

  const tournamentFinished = tournamentSeries ? isTournamentComplete(tournamentSeries) : false;
  const showTournamentPodium = Boolean(tournamentSeries && matchOutcome);

  const onNextGameRef = useRef(onNextTournamentGame);
  onNextGameRef.current = onNextTournamentGame;
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;
  const autoAdvancedRef = useRef(false);

  useEffect(() => {
    autoAdvancedRef.current = false;
  }, [game.id, runId]);

  const handleAdvanceFromPodium = useCallback(() => {
    if (autoAdvancedRef.current) return;
    autoAdvancedRef.current = true;
    if (podiumIframeRef.current?.contentWindow) {
      podiumIframeRef.current.contentWindow.postMessage(
        { source: 'voxel-party-hub', type: 'party:dispose' },
        '*'
      );
    }
    if (!tournamentFinished && onNextGameRef.current) {
      onAutoFullscreen?.();
      onNextGameRef.current();
    } else {
      onExitRef.current();
    }
  }, [tournamentFinished, onAutoFullscreen]);

  // Auto-advance intermediate rounds after the full podium celebration finishes (Final Standings waits for user Continue)
  useEffect(() => {
    if (!showTournamentPodium || !podiumDone || tournamentFinished || adLock) return;
    handleAdvanceFromPodium();
  }, [showTournamentPodium, podiumDone, tournamentFinished, adLock, handleAdvanceFromPodium]);

  const getSummaryHeading = () => {
    if (!matchOutcome) return '';
    const first = matchOutcome.standings[0];
    if (!first) return '';
    if (first.roleTag === 'YOU') return 'You Win!';
    if (first.roleTag === 'P1') return 'Player 1 Wins!';
    if (first.roleTag === 'P2') return 'Player 2 Wins!';
    return `${first.label} Wins!`;
  };

  return (
    <div data-testid="game-host-view" className="relative h-dvh w-full overflow-hidden bg-[#0A2563]">
      {!showTournamentPodium ? (
        <iframe
          key={`${game.id}-${runId}`}
          ref={iframeRef}
          src={`${game.gameUrl}?hub=1`}
          title={game.name}
          allow="fullscreen; autoplay"
          className="block h-full w-full border-0"
        />
      ) : (
        <iframe
          key={`podium-${matchNumber}-${tournamentSeries?.results.length ?? 0}`}
          ref={podiumIframeRef}
          src={publicUrl('podium.html?hub=1')}
          title="Tournament Podium Ceremony"
          allow="autoplay"
          className="block h-full w-full border-0"
        />
      )}

      {!isLoaded && !matchOutcome && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center bg-[#062C94] text-white">
          <GameThumbnail
            game={game}
            className="mb-3 h-20 w-20 rounded-2xl border-[3.5px] shadow-[0_6px_0_#07193D]"
          />
          <h2 className="font-display text-stroke-sm text-2xl font-bold text-[#FFD426]">
            {game.name}
          </h2>
          <p className="mt-1 text-sm font-bold text-blue-100">Loading 3D arena...</p>
        </div>
      )}

      {/* Top-Left Compact Back Button (fits cleanly inside the 64px HUD margin reserved by bridge.js) */}
      <div className="pointer-events-none fixed top-2.5 left-2.5 z-20 flex items-center gap-2">
        <div className="pointer-events-auto">
          <ChunkyButton
            variant="icon"
            disabled={adLock}
            onClick={handleExit}
            aria-label="Back to menu"
            title="Back to menu"
            className={isCompact ? '!h-10 !w-10' : '!h-11 !w-11'}
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
          </ChunkyButton>
        </div>
      </div>

      {/* Top-Right Utility Controls (bridge.js hides each game's duplicate #mu/#fs buttons) */}
      <div className="pointer-events-none fixed top-2.5 right-2.5 sm:top-3 sm:right-3 z-20 flex items-center gap-2">
        {tournamentSeries && !matchOutcome && (
          <div className="hidden sm:flex items-center gap-2 rounded-xl border-[2.5px] border-[#07193D] bg-[#0B2D82]/90 px-3 py-1.5 text-xs font-extrabold text-white shadow-[0_3px_0_#07193D] tabular-nums">
            <Trophy className="h-3.5 w-3.5 text-[#FFD426]" strokeWidth={2.75} aria-hidden="true" />
            <span>
              {matchNumber}/{tournamentSeries.gameCount}
            </span>
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2">
          {isLoaded && !matchOutcome && (
            <ChunkyButton
              variant="icon"
              aria-label={isPaused ? 'Resume game' : 'Pause game'}
              aria-pressed={isPaused}
              title={isPaused ? 'Resume (Esc / P)' : 'Pause (Esc / P)'}
              disabled={adLock}
              onClick={(e) => {
                e.currentTarget.blur();
                togglePauseRef.current();
              }}
              className={isCompact ? '!h-10 !w-10' : '!h-11 !w-11'}
            >
              {isPaused ? (
                <Play className="h-5 w-5 fill-current" strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <Pause className="h-5 w-5" strokeWidth={2.75} aria-hidden="true" />
              )}
            </ChunkyButton>
          )}

          {onToggleFullscreen && (
            <FullscreenButton
              supported={fullscreenSupported}
              isFullscreen={isFullscreen}
              compact={isCompact}
              disabled={adLock}
              onToggle={() => {
                if (document.activeElement instanceof HTMLElement) {
                  document.activeElement.blur();
                }
                onToggleFullscreen();
                if (!matchOutcomeRef.current && !isPausedRef.current) {
                  try {
                    iframeRef.current?.focus();
                    iframeRef.current?.contentWindow?.focus();
                  } catch {
                    // Ignore focus restrictions
                  }
                }
              }}
            />
          )}

          <ChunkyButton
            variant="icon"
            aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
            aria-pressed={isMuted}
            disabled={muteLocked || adLock}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
              if (!matchOutcomeRef.current && !isPausedRef.current) {
                try {
                  iframeRef.current?.focus();
                  iframeRef.current?.contentWindow?.focus();
                } catch {
                  // Ignore focus restrictions
                }
              }
            }}
            className={[
              isCompact ? '!h-10 !w-10' : '!h-11 !w-11',
              isMuted ? '!bg-gradient-to-b !from-[#CBD5E1] !to-[#64748B]' : '',
            ].join(' ')}
          >
            {isMuted ? (
              <VolumeX className="h-5 w-5" strokeWidth={2.75} aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" strokeWidth={2.75} aria-hidden="true" />
            )}
          </ChunkyButton>
        </div>
      </div>

      {/* Auto-fading start-of-match controls reminder */}
      {controlsHintState !== 'hidden' &&
        isLoaded &&
        !matchOutcome &&
        !isPaused &&
        !humansOut &&
        !adLock && (
          <div
            aria-live="polite"
            className={[
              'pointer-events-none fixed inset-x-0 bottom-3 z-20 flex justify-center px-4 transition-opacity duration-500',
              controlsHintState === 'fading' ? 'opacity-0' : 'opacity-100',
            ].join(' ')}
          >
            <div className="flex max-w-full items-center gap-2 rounded-xl border-[2.5px] border-[#07193D] bg-[#0B2D82]/90 px-3.5 py-1.5 text-xs sm:text-sm font-bold text-white shadow-[0_4px_0_#07193D]">
              <span className="font-extrabold uppercase tracking-wide text-[#FFD426]">
                Controls
              </span>
              <span className="truncate">{matchControls(game, playerCount, isTouch)}</span>
            </div>
          </div>
        )}

      {/* Skip / Finish Round button when all humans are eliminated while bots remain */}
      {humansOut && !matchOutcome && !isPaused && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4">
          <div className="pointer-events-auto">
            <ChunkyButton variant="primary" size="md" onClick={handleSkipToWinner}>
              <FastForward className="h-4.5 w-4.5 fill-current" strokeWidth={2.5} aria-hidden="true" />
              <span>Finish Round</span>
            </ChunkyButton>
          </div>
        </div>
      )}

      {/* Podium Continue / Next Match controls once the crown ceremony settles */}
      {showTournamentPodium && podiumSettled && !adLock && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-3">
            {tournamentFinished && onRestartTournament && (
              <ChunkyButton
                variant="secondary"
                size="md"
                onClick={() => {
                  disposeCurrentGame();
                  onRestartTournament();
                }}
              >
                <RotateCcw className="h-4.5 w-4.5" strokeWidth={2.75} aria-hidden="true" />
                <span>Play Again</span>
              </ChunkyButton>
            )}
            <ChunkyButton
              variant="primary"
              size="md"
              onClick={() => {
                soundEngine.playPop(1.1);
                handleAdvanceFromPodium();
              }}
            >
              {tournamentFinished ? (
                <span>Continue</span>
              ) : (
                <>
                  <FastForward className="h-4.5 w-4.5 fill-current" strokeWidth={2.5} aria-hidden="true" />
                  <span>Next Match</span>
                </>
              )}
            </ChunkyButton>
          </div>
        </div>
      )}

      {/* Pause Overlay Modal */}
      {isPaused && !matchOutcome && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#021242]/75 p-4"
        >
          <div className="flex w-full max-w-sm flex-col items-center gap-3 rounded-[28px] border-[4px] border-[#07193D] bg-[#0B46D4] p-5 sm:p-6 text-center text-white shadow-[inset_0_4px_0_rgba(255,255,255,0.25),0_10px_0_#07193D]">
            <div className="flex items-center gap-3">
              <GameThumbnail
                game={game}
                className="h-12 w-12 rounded-xl border-[3px] shadow-[0_3px_0_#07193D]"
              />
              <div className="text-left">
                <h2
                  id="pause-modal-title"
                  className="font-display text-stroke-sm text-2xl sm:text-3xl font-bold text-[#FFD426]"
                >
                  Paused
                </h2>
                <p className="text-xs font-bold text-blue-100">{game.name}</p>
              </div>
            </div>

            <div className="w-full rounded-2xl border-[2.5px] border-[#07193D] bg-[#0938A8] px-3 py-2 text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#FFD426]">Controls</p>
              <p className="text-sm font-bold leading-snug">
                {matchControls(game, playerCount, isTouch)}
              </p>
            </div>

            <div className="flex w-full flex-col gap-2.5 pt-1">
              <ChunkyButton
                variant="primary"
                size="lg"
                onClick={() => {
                  soundEngine.playPop(1.1);
                  setPausedState(false);
                }}
                className="w-full"
              >
                <Play className="h-5 w-5 fill-current" strokeWidth={2.5} aria-hidden="true" />
                <span>Resume</span>
              </ChunkyButton>

              <div className="grid grid-cols-2 gap-2.5">
                <ChunkyButton
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    soundEngine.playStart();
                    setPausedState(false);
                    disposeCurrentGame();
                    setRunId((n) => n + 1);
                  }}
                >
                  <RotateCcw className="h-4.5 w-4.5" strokeWidth={2.75} aria-hidden="true" />
                  <span>Restart</span>
                </ChunkyButton>
                <ChunkyButton
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    setPausedState(false);
                    handleExit();
                  }}
                >
                  <span>Menu</span>
                </ChunkyButton>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick-Match End-of-Round Modal */}
      {matchOutcome && !tournamentSeries && (
        <div
          role="dialog"
          aria-modal="true"
          aria-busy={adLock}
          aria-labelledby="round-summary-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#021242]/75 p-4"
        >
          <div className="flex w-full max-w-md flex-col items-center rounded-[28px] border-[4px] border-[#07193D] bg-[#0B46D4] p-5 sm:p-6 text-center text-white shadow-[inset_0_4px_0_rgba(255,255,255,0.25),0_10px_0_#07193D]">
            <div className="mb-2 flex items-center gap-3">
              <GameThumbnail
                game={game}
                className="h-12 w-12 rounded-xl border-[3px] shadow-[0_3px_0_#07193D]"
              />
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border-[3px] border-[#07193D] bg-[#FFD426] text-[#241100] shadow-[0_3px_0_#07193D]">
                <Trophy className="h-6 w-6" strokeWidth={2.75} aria-hidden="true" />
              </div>
            </div>

            <h2
              id="round-summary-title"
              className="font-display text-stroke-sm text-2xl sm:text-3xl font-bold"
            >
              {getSummaryHeading()}
            </h2>

            {/* Standings List */}
            <ol className="my-4 flex w-full flex-col gap-1.5 text-left">
              {matchOutcome.standings.map((entry) => {
                const animal = VOXEL_ANIMALS[entry.animalIndex] ?? VOXEL_ANIMALS[0];
                const roleBadgeClass =
                  entry.roleTag === 'YOU' || entry.roleTag === 'P1'
                    ? 'bg-[#FFD426] text-[#241100] border-[#07193D]'
                    : entry.roleTag === 'P2'
                      ? 'bg-[#4ADE80] text-[#052E16] border-[#07193D]'
                      : 'bg-[#07193D]/55 text-blue-200/85 border-[#07193D]/80';

                return (
                  <li
                    key={entry.hubId}
                    className={[
                      'flex items-center justify-between rounded-xl border-[2.5px] border-[#07193D] px-3 py-1.5 text-sm font-bold',
                      entry.rank === 1
                        ? 'bg-[#1D64F2] text-white'
                        : entry.isHuman
                          ? 'bg-[#0938A8] text-white'
                          : 'bg-[#072B8A]/80 text-blue-100',
                    ].join(' ')}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={[
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-[#07193D] font-display text-xs font-bold tabular-nums',
                          entry.rank === 1
                            ? 'bg-[#FFD426] text-[#241100]'
                            : 'bg-[#07193D]/40 text-blue-100',
                        ].join(' ')}
                      >
                        #{entry.rank}
                      </span>
                      <span
                        style={{ backgroundColor: animal.bgTint }}
                        className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-[#07193D]"
                      >
                        <VoxelAvatar animalIndex={entry.animalIndex} className="h-6 w-6" />
                      </span>
                      <span className="truncate font-display text-base tracking-wide">
                        {entry.label}
                      </span>
                      <span
                        className={[
                          'shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold leading-none tracking-wide uppercase',
                          roleBadgeClass,
                        ].join(' ')}
                      >
                        {entry.roleTag}
                      </span>
                    </div>
                    <span className="ml-2 shrink-0 font-display text-xs text-[#FFD426] tabular-nums">
                      +{entry.points} pts
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="flex w-full items-center justify-center gap-3">
              <ChunkyButton
                variant="primary"
                size="md"
                data-start="true"
                disabled={adLock}
                onClick={() => {
                  soundEngine.playStart();
                  onAutoFullscreen?.();
                  disposeCurrentGame();
                  setRunId((n) => n + 1);
                }}
              >
                <RotateCcw className="h-4.5 w-4.5" strokeWidth={2.75} aria-hidden="true" />
                <span>Play Again</span>
              </ChunkyButton>

              <ChunkyButton variant="secondary" size="md" disabled={adLock} onClick={handleExit}>
                <span>Menu</span>
              </ChunkyButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
