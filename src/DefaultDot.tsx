import type { CSSProperties } from 'react';
import type { CarouselDotSlotProps } from './types';
export interface DefaultDotProps extends CarouselDotSlotProps {
  style?: CSSProperties;
  className?: string;
}
export const DefaultDot = ({
  selected,
  onPress,
  accessibilityLabel,
  style,
  className,
}: DefaultDotProps) => {
  return (
    <button
      type="button"
      className={className}
      aria-label={accessibilityLabel}
      aria-current={selected ? 'true' : undefined}
      onClick={onPress}
      style={{
        width: 12,
        height: 12,
        borderRadius: '50%',
        border: 0,
        padding: 0,
        background: 'currentColor',
        opacity: selected ? 1 : 0.35,
        cursor: 'pointer',
        ...style,
      }}
    />
  );
};
