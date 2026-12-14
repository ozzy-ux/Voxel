import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import type { PartyGame } from '../utils/games';

interface GameThumbnailProps {
  game: PartyGame;
  className?: string;
}

export function GameThumbnail({ game, className = 'h-12 w-12' }: GameThumbnailProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      style={{ backgroundColor: game.accentBg }}
      className={[
        'relative shrink-0 overflow-hidden border-[#07193D] bg-[#0B2D82]',
        className,
      ].join(' ')}
    >
      {!hasError ? (
        <img
          src={game.thumbnailUrl}
          alt={game.name}
          referrerPolicy="no-referrer"
          loading="eager"
          decoding="sync"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover object-center select-none"
        />
      ) : (
        <div
          style={{ backgroundColor: game.primaryColor }}
          className="flex h-full w-full items-center justify-center text-[#07193D]"
        >
          <Gamepad2 className="h-1/2 w-1/2" strokeWidth={2.75} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
