import { RotateCw } from 'lucide-react';

export function RotatePromptOverlay() {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rotate-prompt-title"
      aria-describedby="rotate-prompt-desc"
      data-testid="rotate-prompt-overlay"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-radial from-[#156EFF] via-[#043FC9] to-[#02227A] px-6 text-center text-white"
    >
      <div className="relative flex flex-col items-center max-w-sm rounded-[28px] border-[4px] border-[#07193D] bg-[#0B46D4]/90 px-7 py-8 shadow-[inset_0_4px_0_rgba(255,255,255,0.22),0_10px_0_#07193D,0_20px_36px_rgba(3,12,40,0.55)]">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border-[3.5px] border-[#07193D] bg-[#FFD426] text-[#241100] shadow-[inset_0_4px_0_rgba(255,255,255,0.6),0_6px_0_#07193D]">
          <svg
            viewBox="0 0 64 64"
            className="h-14 w-14 animate-phone-rotate"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="19"
              y="8"
              width="26"
              height="48"
              rx="6"
              fill="#FFFFFF"
              stroke="#07193D"
              strokeWidth="4"
            />
            <rect x="24" y="15" width="16" height="30" rx="2" fill="#2563EB" />
            <circle cx="32" cy="50" r="2.2" fill="#07193D" />
          </svg>
        </div>

        <h2
          id="rotate-prompt-title"
          className="font-display text-stroke-sm text-2xl font-bold tracking-wide text-white"
        >
          Rotate to Landscape
        </h2>

        <p
          id="rotate-prompt-desc"
          className="mt-3 text-sm font-bold leading-relaxed text-blue-100"
        >
          Please turn your phone sideways to play in landscape mode.
        </p>

        <div className="mt-5 inline-flex items-center gap-2 text-xs font-extrabold tracking-wide text-[#FFD426]">
          <RotateCw className="h-4 w-4" strokeWidth={2.75} aria-hidden="true" />
          <span>Landscape mode required</span>
        </div>
      </div>
    </div>
  );
}
