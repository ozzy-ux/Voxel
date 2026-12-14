import { useState } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { ChunkyButton } from './ChunkyButton';
import { VoxelAvatar } from './VoxelAvatar';
import {
  VOXEL_ANIMALS,
  type CharacterSelection,
} from '../utils/characters';
import type { LayoutTier } from '../utils/orientation';
import { soundEngine } from '../utils/sound';

interface CharacterPickerModalProps {
  layoutTier: LayoutTier;
  selection: CharacterSelection;
  onSelect: (player: 1 | 2, animalIndex: number) => void;
  onClose: () => void;
}

export function CharacterPickerModal({
  layoutTier,
  selection,
  onSelect,
  onClose,
}: CharacterPickerModalProps) {
  const isCompact = layoutTier === 'compact-landscape';
  const [activePlayer, setActivePlayer] = useState<1 | 2>(1);

  const p1Animal = VOXEL_ANIMALS[selection.p1Animal] ?? VOXEL_ANIMALS[0];
  const p2Animal = VOXEL_ANIMALS[selection.p2Animal] ?? VOXEL_ANIMALS[1];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="character-picker-title"
      data-testid="character-picker-modal"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#021242]/80 p-3 sm:p-5"
    >
      <div
        className={[
          'flex w-full max-w-3xl flex-col rounded-[28px] border-[4px] border-[#07193D] bg-[#0B46D4] text-white shadow-[inset_0_4px_0_rgba(255,255,255,0.28),0_12px_0_#07193D]',
          isCompact ? 'p-3.5 max-h-[95dvh]' : 'p-5 sm:p-6',
        ].join(' ')}
      >
        {/* Header + Player Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2
              id="character-picker-title"
              className={[
                'font-display text-stroke-sm font-bold text-[#FFD426]',
                isCompact ? 'text-xl' : 'text-2xl sm:text-3xl',
              ].join(' ')}
            >
              Pick Characters
            </h2>
            {!isCompact && (
              <p className="text-xs sm:text-sm font-bold text-blue-100">
                Unique hero per player — no duplicates allowed in a match
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playPop(0.85);
              onClose();
            }}
            aria-label="Close character picker"
            className="flex h-10 w-10 items-center justify-center rounded-xl border-[3px] border-[#07193D] bg-[#083095] text-white shadow-[0_3px_0_#07193D] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
          </button>
        </div>

        {/* P1 vs P2 Selector Tabs */}
        <div
          role="tablist"
          aria-label="Select which player to customize"
          className={[
            'grid grid-cols-2 gap-2.5 sm:gap-3',
            isCompact ? 'mt-2.5 mb-2.5' : 'mt-4 mb-4',
          ].join(' ')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activePlayer === 1}
            onClick={() => {
              soundEngine.playPop(1.0);
              setActivePlayer(1);
            }}
            className={[
              'flex items-center gap-2.5 rounded-2xl border-[3px] border-[#07193D] text-left transition-transform duration-150 cursor-pointer',
              isCompact ? 'px-3 py-1.5' : 'px-4 py-2.5',
              activePlayer === 1
                ? 'bg-[#1D64F2] ring-3 ring-[#FFD426] shadow-[inset_0_3px_0_rgba(255,255,255,0.35),0_5px_0_#07193D]'
                : 'bg-[#083095] opacity-80 hover:opacity-100 shadow-[0_3px_0_#07193D]',
            ].join(' ')}
          >
            <div
              style={{ backgroundColor: p1Animal.bgTint }}
              className="flex shrink-0 items-center justify-center rounded-xl border-2 border-[#07193D] p-1"
            >
              <VoxelAvatar animalIndex={p1Animal.index} className={isCompact ? 'h-8 w-8' : 'h-10 w-10'} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD426]">
                Player 1
              </div>
              <div className="font-display text-sm sm:text-base font-bold truncate">
                {p1Animal.name}
              </div>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activePlayer === 2}
            onClick={() => {
              soundEngine.playPop(1.1);
              setActivePlayer(2);
            }}
            className={[
              'flex items-center gap-2.5 rounded-2xl border-[3px] border-[#07193D] text-left transition-transform duration-150 cursor-pointer',
              isCompact ? 'px-3 py-1.5' : 'px-4 py-2.5',
              activePlayer === 2
                ? 'bg-[#16A34A] ring-3 ring-[#FFD426] shadow-[inset_0_3px_0_rgba(255,255,255,0.35),0_5px_0_#07193D]'
                : 'bg-[#083095] opacity-80 hover:opacity-100 shadow-[0_3px_0_#07193D]',
            ].join(' ')}
          >
            <div
              style={{ backgroundColor: p2Animal.bgTint }}
              className="flex shrink-0 items-center justify-center rounded-xl border-2 border-[#07193D] p-1"
            >
              <VoxelAvatar animalIndex={p2Animal.index} className={isCompact ? 'h-8 w-8' : 'h-10 w-10'} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFD426]">
                Player 2
              </div>
              <div className="font-display text-sm sm:text-base font-bold truncate">
                {p2Animal.name}
              </div>
            </div>
          </button>
        </div>

        {/* 10-Animal 5x2 Roster */}
        <div
          className={[
            'grid grid-cols-5',
            isCompact ? 'gap-2' : 'gap-2.5 sm:gap-3',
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
                  'relative flex flex-col items-center justify-center rounded-2xl border-[3px] border-[#07193D] transition-[transform,filter,opacity] duration-150',
                  'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white',
                  isCompact ? 'py-1.5 px-1' : 'py-2.5 sm:py-3 px-2',
                  isSelectedByActive
                    ? 'bg-[#1D64F2] ring-3 ring-[#FFD426] shadow-[inset_0_3px_0_rgba(255,255,255,0.4),0_5px_0_#07193D] -translate-y-0.5 cursor-pointer'
                    : takenByOther
                      ? 'bg-[#072675]/75 opacity-55 shadow-[0_2px_0_#07193D] cursor-not-allowed'
                      : 'bg-[#083095] hover:bg-[#0E42C2] hover:-translate-y-0.5 active:translate-y-0.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.18),0_4px_0_#07193D] cursor-pointer',
                ].join(' ')}
              >
                {ownerTag && (
                  <span
                    className={[
                      'absolute -top-2 -right-1.5 flex items-center gap-0.5 rounded-lg border-2 border-[#07193D] px-1.5 py-0.5 font-display text-[10px] font-bold leading-none tabular-nums',
                      isSelectedByActive
                        ? 'bg-[#FFD426] text-[#241100]'
                        : 'bg-[#334155] text-white',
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
                    'flex items-center justify-center rounded-xl border-2 border-[#07193D] shadow-[inset_0_2px_0_rgba(255,255,255,0.28)]',
                    isCompact ? 'h-10 w-10' : 'h-12 w-12 sm:h-14 sm:w-14',
                  ].join(' ')}
                >
                  <VoxelAvatar
                    animalIndex={animal.index}
                    className={isCompact ? 'h-8 w-8' : 'h-10 w-10 sm:h-12 sm:w-12'}
                  />
                </div>

                <span
                  className={[
                    'mt-1 font-display font-bold text-white truncate max-w-full',
                    isCompact ? 'text-[11px]' : 'text-xs sm:text-sm',
                  ].join(' ')}
                >
                  {animal.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom Confirm Row */}
        <div
          className={[
            'flex items-center justify-between gap-3',
            isCompact ? 'mt-2.5' : 'mt-4',
          ].join(' ')}
        >
          <span className="text-xs font-bold text-blue-100">
            P1: {p1Animal.name} · P2: {p2Animal.name}
          </span>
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
