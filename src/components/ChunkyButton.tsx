import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ChunkyButtonVariant = 'primary' | 'secondary' | 'emerald' | 'icon' | 'ghost';
export type ChunkyButtonSize = 'sm' | 'md' | 'lg';

interface ChunkyButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ChunkyButtonVariant;
  size?: ChunkyButtonSize;
  active?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ChunkyButtonVariant, string> = {
  primary:
    'bg-gradient-to-b from-[#FFE14D] via-[#FFC917] to-[#F59E0B] text-[#241100] border-[#07193D] shadow-[inset_0_4px_0_rgba(255,255,255,0.65),inset_0_-4px_0_rgba(166,89,0,0.35),0_6px_0_#07193D,0_12px_20px_rgba(4,18,56,0.45)] active:shadow-[inset_0_3px_0_rgba(255,255,255,0.45),0_2px_0_#07193D,0_4px_8px_rgba(4,18,56,0.35)]',
  secondary:
    'bg-gradient-to-b from-[#FF6B81] via-[#F43F5E] to-[#D91E41] text-white border-[#07193D] shadow-[inset_0_4px_0_rgba(255,255,255,0.42),inset_0_-4px_0_rgba(125,8,35,0.4),0_6px_0_#07193D,0_12px_20px_rgba(4,18,56,0.45)] active:shadow-[inset_0_3px_0_rgba(255,255,255,0.3),0_2px_0_#07193D,0_4px_8px_rgba(4,18,56,0.35)]',
  emerald:
    'bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#159947] text-white border-[#07193D] shadow-[inset_0_4px_0_rgba(255,255,255,0.45),inset_0_-4px_0_rgba(10,85,35,0.4),0_6px_0_#07193D,0_12px_20px_rgba(4,18,56,0.45)] active:shadow-[inset_0_3px_0_rgba(255,255,255,0.3),0_2px_0_#07193D,0_4px_8px_rgba(4,18,56,0.35)]',
  icon:
    'bg-gradient-to-b from-[#FFFFFF] via-[#F1F6FF] to-[#DCE8FF] text-[#082256] border-[#07193D] shadow-[inset_0_3px_0_rgba(255,255,255,0.9),inset_0_-3px_0_rgba(120,150,210,0.35),0_5px_0_#07193D,0_8px_14px_rgba(4,18,56,0.35)] active:shadow-[inset_0_2px_0_rgba(255,255,255,0.7),0_1px_0_#07193D,0_3px_6px_rgba(4,18,56,0.3)]',
  ghost:
    'bg-gradient-to-b from-[#1E4FBF] to-[#143993] text-white border-[#07193D] shadow-[inset_0_3px_0_rgba(255,255,255,0.22),0_5px_0_#07193D,0_8px_14px_rgba(4,18,56,0.35)] active:shadow-[0_1px_0_#07193D]',
};

const SIZE_CLASSES: Record<ChunkyButtonSize, string> = {
  sm: 'px-4 py-2 text-sm rounded-xl border-[3px]',
  md: 'px-5 py-2.5 text-base sm:text-lg rounded-2xl border-[3.5px]',
  lg: 'px-6 py-3 sm:py-4 text-lg sm:text-xl rounded-[22px] border-[4px]',
};

export function ChunkyButton({
  variant = 'primary',
  size = 'lg',
  active = false,
  className = '',
  children,
  type = 'button',
  ...rest
}: ChunkyButtonProps) {
  const isIcon = variant === 'icon';
  const sizeStyles = isIcon
    ? 'w-11 h-11 sm:w-13 sm:h-13 rounded-2xl border-[3.5px] p-0'
    : SIZE_CLASSES[size];

  const activeRing = active
    ? 'ring-3 ring-[#FFD93D] ring-offset-2 ring-offset-[#043AC4]'
    : '';

  return (
    <button
      type={type}
      className={[
        'relative inline-flex items-center justify-center gap-2.5 font-display font-bold tracking-wide',
        'whitespace-nowrap shrink-0 cursor-pointer select-none',
        'transition-[transform,filter,box-shadow] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]',
        'hover:-translate-y-0.5 hover:brightness-105 active:translate-y-[4px]',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#043AC4]',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:translate-y-0',
        VARIANT_CLASSES[variant],
        sizeStyles,
        activeRing,
        className,
      ].join(' ')}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 top-1 h-[34%] rounded-full bg-white/30"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2.5">
        {children}
      </span>
    </button>
  );
}
