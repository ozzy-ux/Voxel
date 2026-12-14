import { Maximize2, Minimize2 } from 'lucide-react';
import { ChunkyButton } from './ChunkyButton';

interface FullscreenButtonProps {
  supported: boolean;
  isFullscreen: boolean;
  compact?: boolean;
  disabled?: boolean;
  onToggle: () => void;
  className?: string;
}

export function FullscreenButton({
  supported,
  isFullscreen,
  compact = false,
  disabled = false,
  onToggle,
  className = '',
}: FullscreenButtonProps) {
  if (!supported) return null;

  const label = isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen';

  return (
    <ChunkyButton
      variant="icon"
      aria-label={label}
      aria-pressed={isFullscreen}
      title={label}
      disabled={disabled}
      onClick={onToggle}
      className={[compact ? '!h-10 !w-10' : '', className].filter(Boolean).join(' ')}
    >
      {isFullscreen ? (
        <Minimize2 className="h-5 w-5" strokeWidth={2.75} aria-hidden="true" />
      ) : (
        <Maximize2 className="h-5 w-5" strokeWidth={2.75} aria-hidden="true" />
      )}
    </ChunkyButton>
  );
}
