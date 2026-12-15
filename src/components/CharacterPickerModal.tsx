import { useEffect, useState } from 'react';
import { ArrowUpDown, Check, Lock, X } from 'lucide-react';
import { ChunkyButton } from './ChunkyButton';
import { VoxelAvatar } from './VoxelAvatar';
import { VoxelCharacterStage } from './VoxelCharacterStage';
import {
  VOXEL_ANIMALS,
  type CharacterSelection,
} from '../utils/characters';
import type { LayoutTier } from '../utils/orientation';
import { soundEngine } from '../utils/sound';

interface CharacterPickerModalProps {
  layoutTier: LayoutTier;
  selection: CharacterSelection;
  initialPlayer?: 1 | 2;
  onSelect: (player: 1 | 2, animalIndex: number) => void;
  onSwap: () => void;
  onClose: () => void;
}

export function CharacterPickerModal({
  layoutTier,
  selection,
  initialPlayer = 1,
  onSelect,
  onSwap,
  onClose,
}: CharacterPickerModalProps) {
  const isCompact = layoutTier === 'compact-landscape';
  const [activePlayer, setActivePlayer] = useState<1 | 2>(initialPlayer);

  const p1Animal = VOXEL_ANIMALS[selection.p1Animal] ?? VOXEL_ANIMALS[0];
  const p2Animal = VOXEL_ANIMALS[selection.p2Animal] ?? VOXEL_ANIMALS[1];
  const activeAnimal = activePlayer === 1 ? p1Animal : p2Animal;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        soundEngine.playPop(0.85);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="character-picker-title"
      data-testid="character-picker-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#021242]/85 p-2.5 sm:p-5"
    >
      <div
        className={[
          'flex w-full max-w-5xl flex-col rounded-[28px] border-[4px] border-[#07193D] bg-[#0B46D4] text-white shadow-[inset_0_4px_0_rgba(255,255,255,0.25),0_12px_0_#07193D]',
          isCompact ? 'p-3 max-h-[96dvh]' : 'p-4 sm:p-6 max-h-[92dvh]',
        ].join(' ')}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 shrink-0">
          <h2
            id="character-picker-title"
            className={[
              'font-display text-stroke-sm font-bold text-[#FFD426] leading-tight whitespace-nowrap',
              isCompact ? 'text-lg' : 'text-2xl sm:text-3xl',
            ].join(' ')}
          >
            Characters
          </h2>

          <button
            type="button"
            onClick={() => {
              soundEngine.playPop(0.85);
              onClose();
            }}
            aria-label="Close character picker"
            className={[
              'flex shrink-0 items-center justify-center rounded-xl border-[3px] border-[#07193D] bg-[#083095] text-white shadow-[0_4px_0_#07193D] transition-[transform,filter] duration-150 hover:brightness-110 active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white cursor-pointer',
              isCompact ? 'h-8 w-8' : 'h-10 w-10',
            ].join(' ')}
          >
            <X className={isCompact ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={3} aria-hidden="true" />
          </button>
        </div>

        {/* Main Split: P1/P2 + 3D Stage (Left) & 10-Character Roster (Right) */}
        <div
          className={[
            'min-h-0 flex-1 overflow-y-auto md:overflow-hidden',
            isCompact
              ? 'mt-2 grid grid-cols-[minmax(240px,0.9fr)_minmax(0,1.1fr)] items-stretch gap-3 pb-1'
              : 'mt-4 grid grid-cols-1 md:grid-cols-[minmax(300px,0.92fr)_minmax(0,1.08fr)] items-stretch gap-4 sm:gap-5 pb-1',
          ].join(' ')}
        >
          {/* Left Column: P1/P2 Slot Switcher + Live 3D Preview */}
          <div className="flex min-h-0 flex-col gap-2.5">
            <div
              role="tablist"
              aria-label="Select which player to customize"
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2 shrink-0"
            >
              {/* Player 1 Slot */}
              <button
                type="button"
                role="tab"
                aria-selected={activePlayer === 1}
                onClick={() => {
                  soundEngine.playPop(1.0);
                  setActivePlayer(1);
                }}
                className={[
                  'flex items-center gap-2 rounded-2xl border-[3px] text-left transition-[transform,filter,border-color,box-shadow,opacity] duration-150 active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white cursor-pointer min-w-0',
                  isCompact ? 'px-2 py-1.5' : 'px-2.5 py-2',
                  activePlayer === 1
                    ? 'border-[#FFD426] bg-gradient-to-br from-[#1D64F2] to-[#0C3CAD] shadow-[inset_0_0_0_1.5px_#FFD426,0_4px_0_#07193D]'
                    : 'border-[#07193D] bg-[#072B8A] opacity-80 hover:opacity-100 hover:border-white/50 shadow-[0_4px_0_#07193D]',
                ].join(' ')}
              >
                <div
                  style={{ backgroundColor: p1Animal.bgTint }}
                  className={[
                    'flex shrink-0 items-center justify-center overflow-hidden rounded-xl border-[2px] border-[#07193D]',
                    isCompact ? 'h-8 w-8' : 'h-10 w-10',
                  ].join(' ')}
                >
                  <VoxelAvatar
                    animalIndex={p1Animal.index}
                    className={isCompact ? 'h-7 w-7' : 'h-9 w-9'}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-extrabold tracking-wide text-[#FFD426] leading-none">
                    P1
                  </div>
                  <div
                    className={[
                      'font-display font-bold text-white truncate leading-tight mt-0.5',
                      isCompact ? 'text-xs' : 'text-sm sm:text-base',
                    ].join(' ')}
                  >
                    {p1Animal.name}
                  </div>
                </div>
              </button>

              {/* Swap P1 / P2 */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPop(1.2);
                  onSwap();
                }}
                title="Swap Player 1 and Player 2"
                aria-label="Swap Player 1 and Player 2 characters"
                className={[
                  'flex items-center justify-center rounded-xl border-[3px] border-[#07193D] bg-[#083095] text-[#FFD426] shadow-[0_4px_0_#07193D] transition-[transform,filter] duration-150 hover:brightness-115 active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white cursor-pointer shrink-0',
                  isCompact ? 'h-9 w-9' : 'h-10 w-10',
                ].join(' ')}
              >
                <ArrowUpDown className="h-4 w-4 rotate-90" strokeWidth={2.75} aria-hidden="true" />
              </button>

              {/* Player 2 Slot */}
              <button
                type="button"
                role="tab"
                aria-selected={activePlayer === 2}
                onClick={() => {
                  soundEngine.playPop(1.1);
                  setActivePlayer(2);
                }}
                className={[
                  'flex items-center gap-2 rounded-2xl border-[3px] text-left transition-[transform,filter,border-color,box-shadow,opacity] duration-150 active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white cursor-pointer min-w-0',
                  isCompact ? 'px-2 py-1.5' : 'px-2.5 py-2',
                  activePlayer === 2
                    ? 'border-[#4ADE80] bg-gradient-to-br from-[#16A34A] to-[#0D6E32] shadow-[inset_0_0_0_1.5px_#4ADE80,0_4px_0_#07193D]'
                    : 'border-[#07193D] bg-[#072B8A] opacity-80 hover:opacity-100 hover:border-white/50 shadow-[0_4px_0_#07193D]',
                ].join(' ')}
              >
                <div
                  style={{ backgroundColor: p2Animal.bgTint }}
                  className={[
                    'flex shrink-0 items-center justify-center overflow-hidden rounded-xl border-[2px] border-[#07193D]',
                    isCompact ? 'h-8 w-8' : 'h-10 w-10',
                  ].join(' ')}
                >
                  <VoxelAvatar
                    animalIndex={p2Animal.index}
                    className={isCompact ? 'h-7 w-7' : 'h-9 w-9'}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-extrabold tracking-wide text-[#86EFAC] leading-none">
                    P2
                  </div>
                  <div
                    className={[
                      'font-display font-bold text-white truncate leading-tight mt-0.5',
                      isCompact ? 'text-xs' : 'text-sm sm:text-base',
                    ].join(' ')}
                  >
                    {p2Animal.name}
                  </div>
                </div>
              </button>
            </div>

            {/* Clean 3D Character Preview */}
            <div
              className={[
                'relative flex-1 overflow-hidden rounded-2xl border-[3.5px] border-[#07193D] bg-radial from-[#1D5AE0] via-[#0B2E8A] to-[#041442] shadow-[inset_0_4px_16px_rgba(0,0,0,0.35),0_5px_0_#07193D]',
                isCompact ? 'min-h-[180px]' : 'min-h-[250px] sm:min-h-[290px]',
              ].join(' ')}
            >
              <VoxelCharacterStage
                p1Animal={selection.p1Animal}
                p2Animal={selection.p2Animal}
                activePlayer={activePlayer}
                isCompact={isCompact}
                onFocusPlayer={(player) => {
                  soundEngine.playPop(player === 1 ? 1.0 : 1.1);
                  setActivePlayer(player);
                }}
                onCharacterHop={() => soundEngine.playPop(1.25)}
              />

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-baseline gap-2 bg-gradient-to-t from-[#030E2E]/90 via-[#030E2E]/45 to-transparent px-3.5 pt-6 pb-2.5">
                <span
                  className={[
                    'font-display text-stroke-sm font-bold text-white truncate',
                    isCompact ? 'text-base' : 'text-xl sm:text-2xl',
                  ].join(' ')}
                >
                  {activeAnimal.name}
                </span>
                <span
                  className={[
                    'font-display text-xs font-bold whitespace-nowrap',
                    activePlayer === 1 ? 'text-[#FFD426]' : 'text-[#4ADE80]',
                  ].join(' ')}
                >
                  P{activePlayer}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: 10-Animal 5x2 3D Roster */}
          <div className="flex min-h-0 flex-col justify-center">
            <div
              className={[
                'grid grid-cols-5 content-center',
                isCompact ? 'gap-1.5' : 'gap-2.5 sm:gap-3',
              ].join(' ')}
            >
              {VOXEL_ANIMALS.map((animal) => {
                const isSelectedByActive =
                  activePlayer === 1
                    ? selection.p1Animal === animal.index
                    : selection.p2Animal === animal.index;
                const takenByOther =
                  activePlayer === 1
                    ? selection.p2Animal === animal.index
                    : selection.p1Animal === animal.index;
                const ownerTag =
                  selection.p1Animal === animal.index
                    ? 'P1'
                    : selection.p2Animal === animal.index
                      ? 'P2'
                      : null;

                const activeClass = isSelectedByActive
                  ? activePlayer === 1
                    ? 'border-[#FFD426] bg-[#08246E] shadow-[inset_0_0_0_2px_#FFD426,0_5px_0_#07193D] cursor-pointer'
                    : 'border-[#4ADE80] bg-[#08246E] shadow-[inset_0_0_0_2px_#4ADE80,0_5px_0_#07193D] cursor-pointer'
                  : takenByOther
                    ? 'border-[#07193D] bg-[#061D5E] opacity-55 grayscale-[25%] shadow-[0_4px_0_#07193D] cursor-not-allowed'
                    : 'border-[#07193D] bg-[#061D5E] hover:border-white/90 hover:brightness-110 active:translate-y-[2px] shadow-[0_4px_0_#07193D] cursor-pointer';

                return (
                  <button
                    key={animal.id}
                    type="button"
                    disabled={takenByOther}
                    aria-pressed={isSelectedByActive}
                    aria-label={`${animal.name}${takenByOther ? ` (taken by ${ownerTag})` : ''}`}
                    onClick={() => {
                      soundEngine.playPop(1.15);
                      onSelect(activePlayer, animal.index);
                    }}
                    className={[
                      'group relative flex flex-col overflow-hidden rounded-2xl border-[3px] transition-[transform,filter,opacity,border-color,box-shadow] duration-150',
                      'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white',
                      activeClass,
                    ].join(' ')}
                  >
                    {ownerTag && (
                      <span
                        className={[
                          'absolute top-1.5 right-1.5 z-10 flex items-center gap-0.5 rounded-md border-[2px] border-[#07193D] px-1.5 py-0.5 font-display text-[10px] font-bold leading-none tabular-nums',
                          ownerTag === 'P1'
                            ? 'bg-[#FFD426] text-[#241100]'
                            : 'bg-[#4ADE80] text-[#052E16]',
                        ].join(' ')}
                      >
                        {isSelectedByActive ? (
                          <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <Lock className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
                        )}
                        <span>{ownerTag}</span>
                      </span>
                    )}

                    <div
                      style={{ backgroundColor: animal.bgTint }}
                      className={[
                        'relative flex w-full items-center justify-center overflow-hidden bg-gradient-to-b from-white/18 via-transparent to-black/30',
                        isCompact ? 'py-1.5 px-1' : 'py-2.5 sm:py-3.5 px-1.5',
                      ].join(' ')}
                    >
                      <VoxelAvatar
                        animalIndex={animal.index}
                        className={[
                          'transition-transform duration-150',
                          !takenByOther ? 'group-hover:scale-108' : '',
                          isCompact ? 'h-11 w-11' : 'h-14 w-14 sm:h-17 sm:w-17',
                        ].join(' ')}
                      />
                    </div>

                    <div
                      className={[
                        'w-full border-t-[2.5px] border-[#07193D] bg-[#061D5E] px-1 text-center',
                        isCompact ? 'py-1' : 'py-1.5',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'block font-display font-bold text-white truncate',
                          isCompact ? 'text-[10px]' : 'text-xs sm:text-sm',
                        ].join(' ')}
                      >
                        {animal.name}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className={[
            'flex items-center justify-end shrink-0',
            isCompact ? 'mt-2 pb-0.5' : 'mt-4',
          ].join(' ')}
        >
          <ChunkyButton
            variant="primary"
            size={isCompact ? 'sm' : 'md'}
            onClick={() => {
              soundEngine.playStart();
              onClose();
            }}
          >
            <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            <span>Done</span>
          </ChunkyButton>
        </div>
      </div>
    </div>
  );
}
