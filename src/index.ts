/**
 * `reacrousel` — a headless, dependency-free horizontal carousel for
 * React 18 and 19 on the web.
 *
 * The {@link Carousel} owns every behaviour and draws no chrome; you supply the
 * arrows, dots and controls through its `components` slots, or build your own
 * from {@link useCarousel}.
 *
 * @packageDocumentation
 */

export { Carousel } from './Carousel';
export { useCarousel, useCarouselOptional } from './CarouselContext';
export { useCarouselSlide } from './CarouselSlideContext';
export { DefaultDot, type DefaultDotProps } from './DefaultDot';
export type {
  CarouselActions,
  CarouselArrowSlotProps,
  CarouselAutoPlayState,
  CarouselComponents,
  CarouselContextValue,
  CarouselDotSlotProps,
  CarouselHandle,
  CarouselNavigateOptions,
  CarouselPageChangeEvent,
  CarouselPageChangeSource,
  CarouselPaginationSlotProps,
  CarouselPlayPauseSlotProps,
  CarouselProgressEvent,
  CarouselProgressValue,
  CarouselProps,
  CarouselRenderItem,
  CarouselRenderItemInfo,
  CarouselSlideState,
  CarouselSlotLayout,
  CarouselState,
  ResponsiveMap,
  ResponsiveValue,
} from './types';

import './style.css';
