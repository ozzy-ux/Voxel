import { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterPickerModal } from './components/CharacterPickerModal';
import { GameHostView } from './components/GameHostView';
import { QuickGameSetupView } from './components/QuickGameSetupView';
import { RotatePromptOverlay } from './components/RotatePromptOverlay';
import { TitleScreen } from './components/TitleScreen';
import { TournamentSetupView } from './components/TournamentSetupView';
import {
  assignPlayerCharacter,
  loadCharacterSelection,
  saveCharacterSelection,
  swapPlayerCharacters,
  type CharacterSelection,
} from './utils/characters';
import {
  PARTY_GAMES,
  pickRandomGameIndex,
  type PartyGame,
  type PlayerCount,
  type TournamentGameCount,
} from './utils/games';
import {
  getResponsiveLayoutTier,
  shouldShowRotatePrompt,
  type LayoutTier,
} from './utils/orientation';
import { canToggleUserMute, isEffectivelyMuted } from './platform/mute';
import {
  isCrazyGamesBuild,
  listenForSdkMute,
  signalLoadingComplete,
} from './platform/crazygames';
import {
  enterFullscreen,
  exitFullscreen,
  isDocumentFullscreen,
  isFullscreenSupported,
  shouldAutoEnterFullscreen,
} from './utils/fullscreen';
import { preloadHubAssets } from './utils/preloadAssets';
import { isLobbyMusicScreen, soundEngine } from './utils/sound';
import {
  buildTournamentCast,
  createTournamentSeries,
  recordTournamentMatchResult,
  type TournamentSeriesState,
} from './utils/tournament';

type AppScreen =
  | 'title'
  | 'quick-setup'
  | 'quick-play'
  | 'tournament-setup'
  | 'tournament-play';

function readViewportState(): { showRotate: boolean; layoutTier: LayoutTier; isTouch: boolean } {
  if (typeof window === 'undefined') {
    return { showRotate: false, layoutTier: 'standard', isTouch: false };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const isCoarsePointer =
    window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

  return {
    showRotate: shouldShowRotatePrompt({ width, height, isCoarsePointer }),
    layoutTier: getResponsiveLayoutTier(width, height),
    isTouch: isCoarsePointer,
  };
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (isCrazyGamesBuild) return 'quick-play';
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'quick-setup';
      }
    }
    return 'title';
  });

  const [userMuted, setUserMuted] = useState(false);
  const [sdkMuted, setSdkMuted] = useState(false);
  const [adMuted, setAdMuted] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [viewport, setViewport] = useState(readViewportState);
  const [fullscreenSupported] = useState(() => !isCrazyGamesBuild && isFullscreenSupported());
  const [isFullscreen, setIsFullscreen] = useState(() => isDocumentFullscreen());
  const userOptedOutFullscreenRef = useRef(false);
  const prevFullscreenRef = useRef(isFullscreen);
  const isMuted = isEffectivelyMuted({ userMuted, sdkMuted, adMuted, pageHidden });
  const muteLocked = !canToggleUserMute(sdkMuted) || adMuted;

  const [characterSelection, setCharacterSelection] = useState<CharacterSelection>(() =>
    loadCharacterSelection()
  );
  const [showCharacterModal, setShowCharacterModal] = useState(false);
  const [characterModalPlayer, setCharacterModalPlayer] = useState<1 | 2>(1);

  const openCharacterStudio = useCallback((player: 1 | 2 = 1) => {
    soundEngine.playPop(1.1);
    setCharacterModalPlayer(player);
    setShowCharacterModal(true);
  }, []);

  const [quickGame, setQuickGame] = useState<PartyGame>(
    () => PARTY_GAMES[isCrazyGamesBuild ? pickRandomGameIndex() : 0]
  );
  const [quickPlayers, setQuickPlayers] = useState<PlayerCount>(1);
  const [tournamentSeries, setTournamentSeries] = useState<TournamentSeriesState | null>(null);
  const [tournamentRoundKey, setTournamentRoundKey] = useState(0);

  // Preload hub WebP images and warm up the 3D engine in idle time
  useEffect(() => {
    preloadHubAssets({ skipEngineWarmup: isCrazyGamesBuild });
  }, []);

  useEffect(() => {
    soundEngine.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    soundEngine.setLobbyMusicActive(isLobbyMusicScreen(screen));
  }, [screen]);

  useEffect(() => {
    const syncHidden = () => setPageHidden(document.hidden);
    syncHidden();
    document.addEventListener('visibilitychange', syncHidden);
    return () => document.removeEventListener('visibilitychange', syncHidden);
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      const next = isDocumentFullscreen();
      if (prevFullscreenRef.current && !next) {
        userOptedOutFullscreenRef.current = true;
      }
      prevFullscreenRef.current = next;
      setIsFullscreen(next);
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    let remove = () => {};
    let cancel = false;
    void listenForSdkMute((muted) => {
      if (!cancel) setSdkMuted(muted);
    }).then((off) => {
      remove = off;
      if (cancel) off();
    });
    // The title screen is interactive immediately. A portal build waits until
    // the first match is playable, with this timeout as a backstop.
    if (!isCrazyGamesBuild) {
      void signalLoadingComplete();
    }
    const timeout = window.setTimeout(() => {
      void signalLoadingComplete();
    }, 12000);
    return () => {
      cancel = true;
      remove();
      window.clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    document.body.dataset.state =
      screen === 'title'
        ? 'title'
        : screen === 'quick-setup' || screen === 'tournament-setup'
          ? 'setup'
          : 'playing';
  }, [screen]);

  useEffect(() => {
    const update = () => setViewport(readViewportState());
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  useEffect(() => {
    if (screen !== 'title' || viewport.showRotate || showCharacterModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.tagName === 'BUTTON') {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        soundEngine.playPop(1.1);
        setScreen('quick-setup');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen, viewport.showRotate, showCharacterModal]);

  const handleToggleMute = useCallback(() => {
    if (!canToggleUserMute(sdkMuted) || adMuted) return;
    setUserMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(
        isEffectivelyMuted({ userMuted: next, sdkMuted, adMuted, pageHidden })
      );
      if (!next) soundEngine.playPop(1.1);
      return next;
    });
  }, [adMuted, pageHidden, sdkMuted]);

  const handleSelectCharacter = useCallback((player: 1 | 2, animalIndex: number) => {
    setCharacterSelection((prev) => {
      const next = assignPlayerCharacter(prev, player, animalIndex);
      saveCharacterSelection(next);
      return next;
    });
  }, []);

  const handleSwapCharacters = useCallback(() => {
    setCharacterSelection((prev) => {
      const next = swapPlayerCharacters(prev);
      saveCharacterSelection(next);
      return next;
    });
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!fullscreenSupported) return;
    soundEngine.playPop(1.05);
    if (isDocumentFullscreen()) {
      userOptedOutFullscreenRef.current = true;
      void exitFullscreen();
    } else {
      userOptedOutFullscreenRef.current = false;
      void enterFullscreen(viewport.isTouch);
    }
  }, [fullscreenSupported, viewport.isTouch]);

  const handleAutoFullscreen = useCallback(() => {
    if (
      shouldAutoEnterFullscreen({
        supported: fullscreenSupported,
        isFullscreen: isDocumentFullscreen(),
        userOptedOut: userOptedOutFullscreenRef.current,
      })
    ) {
      void enterFullscreen(viewport.isTouch);
    }
  }, [fullscreenSupported, viewport.isTouch]);

  const handleOpenQuickSetup = useCallback(() => {
    soundEngine.playPop(1.1);
    handleAutoFullscreen();
    setScreen('quick-setup');
  }, [handleAutoFullscreen]);

  const handleStartQuickGame = useCallback(
    (game: PartyGame, players: PlayerCount) => {
      soundEngine.playStart();
      handleAutoFullscreen();
      setQuickGame(game);
      setQuickPlayers(players);
      setTournamentSeries(null);
      setScreen('quick-play');
    },
    [handleAutoFullscreen]
  );

  const handleInstantQuickGame = useCallback(() => {
    const currentIndex = PARTY_GAMES.findIndex((game) => game.id === quickGame.id);
    const next = PARTY_GAMES[pickRandomGameIndex(PARTY_GAMES.length, currentIndex)];
    handleStartQuickGame(next, 1);
  }, [handleStartQuickGame, quickGame.id]);

  const handleOpenTournamentSetup = useCallback(() => {
    soundEngine.playPop(1.15);
    handleAutoFullscreen();
    setScreen('tournament-setup');
  }, [handleAutoFullscreen]);

  const handleStartTournament = useCallback(
    (players: PlayerCount, count: TournamentGameCount, selectedIds: string[]) => {
      soundEngine.playStart();
      handleAutoFullscreen();
      const cast = buildTournamentCast(players, characterSelection);
      setTournamentSeries(createTournamentSeries(players, count, selectedIds, cast));
      setTournamentRoundKey(0);
      setScreen('tournament-play');
    },
    [handleAutoFullscreen, characterSelection]
  );

  const handleTournamentGameComplete = useCallback((ranks: string[]) => {
    setTournamentSeries((prev) => {
      if (!prev) return prev;
      return recordTournamentMatchResult(prev, ranks);
    });
  }, []);

  const activeTournamentGame = tournamentSeries
    ? PARTY_GAMES.find(
        (g) => g.id === tournamentSeries.selectedGameIds[tournamentRoundKey]
      ) ?? PARTY_GAMES[0]
    : PARTY_GAMES[0];

  return (
    <>
      {/* Keep TitleScreen mounted so its background WebP stays decoded in memory across navigation */}
      <div hidden={screen !== 'title'}>
        <TitleScreen
          layoutTier={viewport.layoutTier}
          isMuted={isMuted}
          muteLocked={muteLocked}
          fullscreenSupported={fullscreenSupported}
          isFullscreen={isFullscreen}
          characterSelection={characterSelection}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onQuickGame={isCrazyGamesBuild ? handleInstantQuickGame : handleOpenQuickSetup}
          onChooseGame={isCrazyGamesBuild ? handleOpenQuickSetup : undefined}
          onTournament={handleOpenTournamentSetup}
          onOpenCharacters={() => openCharacterStudio(1)}
        />
      </div>

      {showCharacterModal &&
        (screen === 'title' ||
          screen === 'quick-setup' ||
          screen === 'tournament-setup') && (
          <CharacterPickerModal
            layoutTier={viewport.layoutTier}
            selection={characterSelection}
            initialPlayer={characterModalPlayer}
            onSelect={handleSelectCharacter}
            onSwap={handleSwapCharacters}
            onClose={() => setShowCharacterModal(false)}
          />
        )}

      {screen === 'quick-setup' && (
        <QuickGameSetupView
          layoutTier={viewport.layoutTier}
          characterSelection={characterSelection}
          isMuted={isMuted}
          muteLocked={muteLocked}
          fullscreenSupported={fullscreenSupported}
          isFullscreen={isFullscreen}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onOpenCharacters={openCharacterStudio}
          onBack={() => {
            soundEngine.playPop(0.85);
            setScreen('title');
          }}
          onStart={handleStartQuickGame}
        />
      )}

      {screen === 'quick-play' && (
        <GameHostView
          layoutTier={viewport.layoutTier}
          isTouch={viewport.isTouch}
          game={quickGame}
          playerCount={quickPlayers}
          characterSelection={characterSelection}
          isMuted={isMuted}
          muteLocked={muteLocked}
          fullscreenSupported={fullscreenSupported}
          isFullscreen={isFullscreen}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onAutoFullscreen={handleAutoFullscreen}
          onPlayable={() => {
            void signalLoadingComplete();
          }}
          onAdMuteChange={setAdMuted}
          onExit={() => {
            soundEngine.playPop(0.85);
            setScreen('title');
          }}
        />
      )}

      {screen === 'tournament-setup' && (
        <TournamentSetupView
          layoutTier={viewport.layoutTier}
          characterSelection={characterSelection}
          isMuted={isMuted}
          muteLocked={muteLocked}
          fullscreenSupported={fullscreenSupported}
          isFullscreen={isFullscreen}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onOpenCharacters={openCharacterStudio}
          onBackToTitle={() => setScreen('title')}
          onStartTournament={handleStartTournament}
        />
      )}

      {screen === 'tournament-play' && tournamentSeries && (
        <GameHostView
          key={`t-${tournamentRoundKey}`}
          layoutTier={viewport.layoutTier}
          isTouch={viewport.isTouch}
          game={activeTournamentGame}
          playerCount={tournamentSeries.playerCount}
          characterSelection={characterSelection}
          tournamentSeries={tournamentSeries}
          matchNumber={tournamentRoundKey + 1}
          isMuted={isMuted}
          muteLocked={muteLocked}
          fullscreenSupported={fullscreenSupported}
          isFullscreen={isFullscreen}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onAutoFullscreen={handleAutoFullscreen}
          onPlayable={() => {
            void signalLoadingComplete();
          }}
          onAdMuteChange={setAdMuted}
          onTournamentGameComplete={handleTournamentGameComplete}
          onNextTournamentGame={() => {
            soundEngine.playStart();
            setTournamentRoundKey((k) => k + 1);
          }}
          onRestartTournament={() => {
            soundEngine.playPop(1.0);
            setScreen('tournament-setup');
          }}
          onExit={() => {
            soundEngine.playPop(0.85);
            setTournamentSeries(null);
            setScreen('title');
          }}
        />
      )}

      {viewport.showRotate && <RotatePromptOverlay />}
    </>
  );
}
