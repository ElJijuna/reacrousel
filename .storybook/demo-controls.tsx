import { useSyncExternalStore } from 'react';
import type {
  CarouselArrowSlotProps,
  CarouselDotSlotProps,
  CarouselPlayPauseSlotProps,
} from '../src';

const subscribeNothing = () => () => {};
const zero = () => 0;
export const useDemoProgress = (state: CarouselDotSlotProps['autoPlayState'], selected = true) =>
  useSyncExternalStore(
    selected && state ? state.progress.subscribe : subscribeNothing,
    selected && state ? state.progress.getSnapshot : zero,
    zero,
  );

export const DemoArrow = ({
  direction,
  onPress,
  disabled,
  accessibilityLabel,
}: CarouselArrowSlotProps) => (
  <button
    type="button"
    className="sb-arrow"
    aria-label={accessibilityLabel}
    disabled={disabled}
    onClick={onPress}
  >
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
      style={direction === 'previous' ? { transform: 'rotate(180deg)' } : undefined}
    >
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  </button>
);
export const DemoDot = ({ selected, onPress, accessibilityLabel }: CarouselDotSlotProps) => (
  <button
    type="button"
    className="sb-dot"
    aria-label={accessibilityLabel}
    aria-current={selected ? 'true' : undefined}
    onClick={onPress}
  >
    <span />
  </button>
);
export const TimedDot = ({
  selected,
  onPress,
  accessibilityLabel,
  autoPlayState,
}: CarouselDotSlotProps) => {
  const progress = useDemoProgress(autoPlayState, selected);
  return (
    <button
      type="button"
      className="sb-dot sb-dot--timed"
      aria-label={accessibilityLabel}
      aria-current={selected ? 'true' : undefined}
      onClick={onPress}
      data-progress={selected ? progress.toFixed(3) : undefined}
    >
      <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
        <circle className="sb-dot__track" cx="16" cy="16" r="12" />
        <circle
          className="sb-dot__time"
          cx="16"
          cy="16"
          r="12"
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset={selected ? 1 - progress : 1}
        />
      </svg>
      <span />
    </button>
  );
};
export const DemoPlayPause = ({
  onPress,
  isPlaying,
  accessibilityLabel,
}: CarouselPlayPauseSlotProps) => (
  <button type="button" className="sb-playback" onClick={onPress} aria-label={accessibilityLabel}>
    <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
      {isPlaying ? <path d="M5 4h3v12H5zm7 0h3v12h-3z" /> : <path d="m6 3 11 7-11 7z" />}
    </svg>
    <span>{isPlaying ? 'Pause' : 'Play'}</span>
  </button>
);
