import { useState } from 'react';
import { ArrowUpDown, Check, Lock, X } from 'lucide-react';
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
  onSwap: () => void;
  onClose: () => void;
}

export function CharacterPickerModal({
  layoutTier,
  selection,
  onSelect,
  onSwap,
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
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#021242]/80 p-3 sm:p-6"
    >
      <div
        className={[
          'flex w-full max-w-4xl flex-col rounded-[28px] border-[4px] border-[#07193D] bg-[#0B46D4] text-white shadow-[inset_0_4px_0_rgba(255,255,255,0.25),0_12px_0_#07193D]',
          isCompact ? 'p-3 max-h-[94dvh]' : 'p-5 sm:p-6 max-h-[92dvh]',
        ].join(' ')}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id="character-picker-title"
              className={[
                'font-display text-stroke-sm font-bold text-[#FFD426] leading-tight',
                isCompact ? 'text-lg' : 'text-2xl sm:text-3xl',
              ].join(' ')}
            >
              Characters
            </h2>
          </div>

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

        {/* Main Split Stage: Player Slots (Left) + 10-Character Roster (Right) */}
        <div
          className={[
            'min-h-0 flex-1 overflow-y-auto',
            isCompact
              ? 'mt-2 grid grid-cols-[205px_1fr] items-center gap-3 pb-1.5'
              : 'mt-4 grid grid-cols-1 md:grid-cols-[260px_1fr] items-stretch gap-5 sm:gap-6 pb-1.5',
          ].join(' ')}
        >
          {/* Left Column: P1 & P2 Stage Cards + Swap */}
          <div
            role="tablist"
            aria-label="Select which player to customize"
            className={[
              'flex flex-col justify-center',
              isCompact ? 'gap-1.5 pb-1' : 'gap-2.5 pb-1',
            ].join(' ')}
          >
            {/* Player 1 Card */}
            <button
              type="button"
              role="tab"
              aria-selected={activePlayer === 1}
              onClick={() => {
                soundEngine.playPop(1.0);
                setActivePlayer(1);
              }}
              className={[
                'flex items-center gap-2.5 rounded-2xl border-[3.5px] text-left transition-[transform,filter,border-color,box-shadow,opacity] duration-150 active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white cursor-pointer',
                isCompact ? 'p-2' : 'p-3.5',
                activePlayer === 1
                  ? 'border-[#FFD426] bg-gradient-to-br from-[#1D64F2] to-[#0C3CAD] shadow-[inset_0_0_0_2px_#FFD426,0_4px_0_#07193D]'
                  : 'border-[#07193D] bg-[#072B8A] opacity-80 hover:opacity-100 hover:border-white/50 shadow-[0_4px_0_#07193D]',
              ].join(' ')}
            >
              <div
                style={{ backgroundColor: p1Animal.bgTint }}
                className={[
                  'relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border-[2.5px] border-[#07193D] shadow-[inset_0_3px_0_rgba(255,255,255,0.28)]',
                  isCompact ? 'h-10 w-10' : 'h-16 w-16',
                ].join(' ')}
              >
                <VoxelAvatar
                  animalIndex={p1Animal.index}
                  className={isCompact ? 'h-8 w-8' : 'h-13 w-13'}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold tracking-wide text-[#FFD426]">
                  <span>PLAYER 1</span>
                  {activePlayer === 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-white">Editing</span>
                    </>
                  )}
                </div>
                <div
                  className={[
                    'font-display font-bold text-white truncate',
                    isCompact ? 'text-sm' : 'text-xl',
                  ].join(' ')}
                >
                  {p1Animal.name}
                </div>
              </div>
            </button>

            {/* Swap Button */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPop(1.2);
                  onSwap();
                }}
                aria-label="Swap Player 1 and Player 2 characters"
                className={[
                  'inline-flex items-center gap-1.5 rounded-xl border-[2.5px] border-[#07193D] bg-[#083095] font-extrabold text-blue-100 shadow-[0_3px_0_#07193D] transition-[transform,filter] duration-150 hover:brightness-115 active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white cursor-pointer',
                  isCompact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3.5 py-1 text-xs',
                ].join(' ')}
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-[#FFD426]" strokeWidth={2.75} aria-hidden="true" />
                <span>Swap P1 / P2</span>
              </button>
            </div>

            {/* Player 2 Card */}
            <button
              type="button"
              role="tab"
              aria-selected={activePlayer === 2}
              onClick={() => {
                soundEngine.playPop(1.1);
                setActivePlayer(2);
              }}
              className={[
                'flex items-center gap-2.5 rounded-2xl border-[3.5px] text-left transition-[transform,filter,border-color,box-shadow,opacity] duration-150 active:translate-y-[2px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white cursor-pointer',
                isCompact ? 'p-2' : 'p-3.5',
                activePlayer === 2
                  ? 'border-[#4ADE80] bg-gradient-to-br from-[#16A34A] to-[#0D6E32] shadow-[inset_0_0_0_2px_#4ADE80,0_4px_0_#07193D]'
                  : 'border-[#07193D] bg-[#072B8A] opacity-80 hover:opacity-100 hover:border-white/50 shadow-[0_4px_0_#07193D]',
              ].join(' ')}
            >
              <div
                style={{ backgroundColor: p2Animal.bgTint }}
                className={[
                  'relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border-[2.5px] border-[#07193D] shadow-[inset_0_3px_0_rgba(255,255,255,0.28)]',
                  isCompact ? 'h-10 w-10' : 'h-16 w-16',
                ].join(' ')}
              >
                <VoxelAvatar
                  animalIndex={p2Animal.index}
                  className={isCompact ? 'h-8 w-8' : 'h-13 w-13'}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold tracking-wide text-[#86EFAC]">
                  <span>PLAYER 2</span>
                  {activePlayer === 2 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-white">Editing</span>
                    </>
                  )}
                </div>
                <div
                  className={[
                    'font-display font-bold text-white truncate',
                    isCompact ? 'text-sm' : 'text-xl',
                  ].join(' ')}
                >
                  {p2Animal.name}
                </div>
              </div>
            </button>
          </div>

          {/* Right Column: 10-Animal 5x2 Roster */}
          <div
            className={[
              'grid grid-cols-5 content-center',
              isCompact ? 'gap-2 p-1 pb-1.5' : 'gap-3 sm:gap-3.5 p-1 pb-1.5',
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
                  ? 'border-[#07193D] bg-[#061D5E] opacity-50 grayscale-[30%] shadow-[0_4px_0_#07193D] cursor-not-allowed'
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
                  {/* Contained corner ownership indicator (never overflows card edges) */}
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

                  {/* Full-bleed character stage window */}
                  <div
                    style={{ backgroundColor: animal.bgTint }}
                    className={[
                      'relative flex w-full items-center justify-center overflow-hidden bg-gradient-to-b from-white/15 via-transparent to-black/25',
                      isCompact ? 'py-1.5' : 'py-3 sm:py-4',
                    ].join(' ')}
                  >
                    <VoxelAvatar
                      animalIndex={animal.index}
                      className={[
                        'transition-transform duration-150',
                        !takenByOther ? 'group-hover:scale-105' : '',
                        isCompact ? 'h-8 w-8' : 'h-11 w-11 sm:h-13 sm:w-13',
                      ].join(' ')}
                    />
                  </div>

                  {/* Crisp name strip */}
                  <div
                    className={[
                      'w-full border-t-[2.5px] border-[#07193D] bg-[#061D5E] px-1.5 text-center',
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

        {/* Footer */}
        <div
          className={[
            'flex items-center justify-between gap-4 shrink-0',
            isCompact ? 'mt-2 pb-0.5' : 'mt-5',
          ].join(' ')}
        >
          <p className="text-xs sm:text-sm font-semibold text-blue-100/80">
            Select a player slot, then pick a character
          </p>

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
