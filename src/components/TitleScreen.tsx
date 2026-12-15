import { Play, Trophy, Volume2, VolumeX } from 'lucide-react';
import { ChunkyButton } from './ChunkyButton';
import { FullscreenButton } from './FullscreenButton';
import { VoxelAvatar } from './VoxelAvatar';
import { publicUrl } from '../platform/publicUrl';
import type { CharacterSelection } from '../utils/characters';
import type { LayoutTier } from '../utils/orientation';

interface TitleScreenProps {
  layoutTier: LayoutTier;
  isMuted: boolean;
  muteLocked: boolean;
  fullscreenSupported?: boolean;
  isFullscreen?: boolean;
  characterSelection: CharacterSelection;
  onToggleMute: () => void;
  onToggleFullscreen?: () => void;
  onQuickGame: () => void;
  onChooseGame?: () => void;
  onTournament: () => void;
  onOpenCharacters: () => void;
}

export function TitleScreen({
  layoutTier,
  isMuted,
  muteLocked,
  fullscreenSupported = false,
  isFullscreen = false,
  characterSelection,
  onToggleMute,
  onToggleFullscreen,
  onQuickGame,
  onChooseGame,
  onTournament,
  onOpenCharacters,
}: TitleScreenProps) {
  const isCompact = layoutTier === 'compact-landscape';

  return (
    <main
      data-testid="title-screen"
      className="relative h-dvh w-full overflow-hidden bg-radial from-[#0E69FF] via-[#043AC4] to-[#02237E]"
    >
      {/* Background artwork anchored left so all voxel characters remain clearly visible */}
      <img
        src={publicUrl('assets/title-bg.webp')}
        alt="Voxel Party characters on a rainbow platform"
        referrerPolicy="no-referrer"
        loading="eager"
        decoding="sync"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[left_42%] max-[1180px]:object-[14%_42%] select-none"
      />

      <div
        className={[
          'absolute z-20 flex items-center gap-2 sm:gap-3',
          isCompact ? 'top-3 right-3.5' : 'top-5 right-6 sm:top-6 sm:right-8',
        ].join(' ')}
      >
        <ChunkyButton
          variant="emerald"
          size="sm"
          aria-label="Characters"
          title="Characters"
          onClick={onOpenCharacters}
          className={isCompact ? '!h-10 !px-2.5 !rounded-2xl !border-[3.5px]' : '!h-11 sm:!h-13 !px-3 !rounded-2xl !border-[3.5px]'}
        >
          <span className="flex items-center -space-x-1.5" aria-hidden="true">
            <VoxelAvatar
              animalIndex={characterSelection.p1Animal}
              className={isCompact ? 'h-6 w-6' : 'h-7 w-7 sm:h-8 sm:w-8'}
            />
            <VoxelAvatar
              animalIndex={characterSelection.p2Animal}
              className={isCompact ? 'h-6 w-6' : 'h-7 w-7 sm:h-8 sm:w-8'}
            />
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
          title={muteLocked ? 'Sound is muted by the platform' : isMuted ? 'Unmute sound' : 'Mute sound'}
          disabled={muteLocked}
          onClick={onToggleMute}
          className={[
            isCompact ? '!h-10 !w-10' : '',
            isMuted ? '!bg-gradient-to-b !from-[#CBD5E1] !via-[#94A3B8] !to-[#64748B] !text-[#0F172A]' : '',
          ].join(' ')}
        >
          {isMuted ? (
            <VolumeX className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.75} aria-hidden="true" />
          ) : (
            <Volume2 className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.75} aria-hidden="true" />
          )}
        </ChunkyButton>
      </div>

      {/* Right-side open-space menu stack (keeps left character illustration unobstructed) */}
      <section
        aria-label="Game modes"
        className={[
          'absolute z-10 flex flex-col items-center justify-center',
          isCompact
            ? 'right-4 bottom-0 top-12 w-[224px]'
            : 'right-6 sm:right-10 lg:right-14 xl:right-20 inset-y-0 w-[240px] sm:w-[270px] lg:w-[310px]',
        ].join(' ')}
      >
        {/* Voxel Party Title Lockup */}
        <div
          className={[
            'flex flex-col items-center text-center animate-float-gentle',
            isCompact ? 'mb-3' : 'mb-6 sm:mb-7',
          ].join(' ')}
        >
          <h1
            className={[
              'font-display font-bold leading-[0.98] tracking-tight text-white text-stroke-dark text-balance',
              isCompact ? 'text-[26px]' : 'text-[40px] sm:text-[48px] lg:text-[54px]',
            ].join(' ')}
          >
            <span className="text-[#FFD93D]">VOXEL</span>{' '}
            <span className="text-white">PARTY</span>
          </h1>
        </div>

        {/* Focused Primary & Secondary Actions */}
        <div
          className={[
            'flex w-full flex-col items-stretch',
            isCompact ? 'gap-2.5' : 'gap-3.5 sm:gap-4',
          ].join(' ')}
        >
          <ChunkyButton
            variant="primary"
            size={isCompact ? 'md' : 'lg'}
            data-start="true"
            onClick={onQuickGame}
            className={isCompact ? '!py-2.5 !text-base' : '!py-4 !text-xl sm:!text-[22px]'}
          >
            <Play
              className={isCompact ? 'h-5 w-5 fill-current' : 'h-6 w-6 fill-current'}
              strokeWidth={2.5}
              aria-hidden="true"
            />
            <span>Quick Game</span>
          </ChunkyButton>

          {onChooseGame && (
            <ChunkyButton
              variant="ghost"
              size={isCompact ? 'sm' : 'md'}
              onClick={onChooseGame}
              className={isCompact ? '!py-1.5 !text-sm' : '!py-2.5 !text-base'}
            >
              <span>Choose Game</span>
            </ChunkyButton>
          )}

          <ChunkyButton
            variant="secondary"
            size={isCompact ? 'md' : 'lg'}
            onClick={onTournament}
            className={isCompact ? '!py-2.5 !text-base' : '!py-3.5 !text-lg sm:!text-xl'}
          >
            <Trophy
              className={isCompact ? 'h-4.5 w-4.5' : 'h-5.5 w-5.5'}
              strokeWidth={2.75}
              aria-hidden="true"
            />
            <span className="text-stroke-sm">Tournament</span>
          </ChunkyButton>
        </div>
      </section>
    </main>
  );
}
