import { Play } from 'lucide-react';
import { ChunkyButton } from './ChunkyButton';
import { GameThumbnail } from './GameThumbnail';
import { matchControls, type PartyGame, type PlayerCount } from '../utils/games';
import type { LayoutTier } from '../utils/orientation';

/** How long the card stays up before the match starts on its own. */
export const MATCH_BRIEF_SECONDS = 5;

interface MatchBriefProps {
  game: PartyGame;
  playerCount: PlayerCount;
  layoutTier: LayoutTier;
  isTouch?: boolean;
  ready: boolean;
  countdown: number | null;
  onPlay: () => void;
  onBrowseGames?: () => void;
}

export function MatchBrief({
  game,
  playerCount,
  layoutTier,
  isTouch = false,
  ready,
  countdown,
  onPlay,
  onBrowseGames,
}: MatchBriefProps) {
  const compact = layoutTier === 'compact-landscape';
  const playLabel = !ready ? 'Loading...' : countdown === null ? 'Play' : `Play · ${countdown}`;

  return (
    <div
      data-testid="match-brief"
      className="fixed inset-0 z-[15] flex items-center justify-center bg-[#021242]/70 p-3 sm:p-4"
    >
      <div
        role="dialog"
        aria-labelledby="match-brief-title"
        className={[
          'flex w-full max-w-md flex-col items-center rounded-[28px] border-[4px] border-[#07193D] bg-[#0B46D4] text-center text-white shadow-[inset_0_4px_0_rgba(255,255,255,0.25),0_10px_0_#07193D]',
          compact ? 'gap-2 p-3.5' : 'gap-3 p-5 sm:p-6',
        ].join(' ')}
      >
        <div className="flex items-center gap-3">
          <GameThumbnail
            game={game}
            className={[
              'rounded-xl border-[3px] shadow-[0_3px_0_#07193D]',
              compact ? 'h-11 w-11' : 'h-14 w-14',
            ].join(' ')}
          />
          <h2
            id="match-brief-title"
            className={[
              'font-display text-stroke-sm font-bold text-[#FFD426]',
              compact ? 'text-xl' : 'text-2xl sm:text-3xl',
            ].join(' ')}
          >
            {game.name}
          </h2>
        </div>

        <div className="w-full rounded-2xl border-[2.5px] border-[#07193D] bg-[#0938A8] px-3 py-2 text-left">
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#FFD426]">Goal</p>
          <p className={compact ? 'text-sm font-bold leading-snug' : 'text-base font-bold leading-snug'}>
            {game.goal}
          </p>
        </div>

        <div className="w-full rounded-2xl border-[2.5px] border-[#07193D] bg-[#0938A8] px-3 py-2 text-left">
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#FFD426]">Controls</p>
          <p className={compact ? 'text-sm font-bold leading-snug' : 'text-base font-bold leading-snug'}>
            {matchControls(game, playerCount, isTouch)}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2">
          <ChunkyButton
            variant="primary"
            size={compact ? 'md' : 'lg'}
            aria-label="Start match"
            disabled={!ready}
            onClick={onPlay}
            className="w-full"
          >
            <Play className="h-5 w-5 fill-current" strokeWidth={2.5} aria-hidden="true" />
            <span>{playLabel}</span>
          </ChunkyButton>

          {onBrowseGames && (
            <ChunkyButton
              variant="ghost"
              size="sm"
              onClick={onBrowseGames}
              className="w-full"
            >
              <span>All 9 Games &amp; 2P Mode</span>
            </ChunkyButton>
          )}
        </div>
      </div>
    </div>
  );
}
