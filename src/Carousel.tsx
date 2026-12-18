// biome-ignore-all lint/a11y/useSemanticElements: ARIA carousel groups contain arbitrary slide content, not form fields.
// biome-ignore-all lint/a11y/noStaticElementInteractions: The focusable scroll viewport handles keyboard and pointer navigation.
// biome-ignore-all lint/a11y/noNoninteractiveTabindex: Keyboard users need to focus the scroll viewport.
// biome-ignore-all lint/suspicious/noArrayIndexKey: Page numbers, snap units and arrow positions are stable positional identities.
import type {
  AriaAttributes,
  CSSProperties,
  ReactElement,
  PointerEvent as ReactPointerEvent,
  Ref,
} from 'react';
import {
  Children,
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CarouselProvider } from './CarouselContext';
import { SlideStoreProvider } from './CarouselSlideContext';
import { useAutoPlay } from './hooks/useAutoPlay';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useSlideStore } from './hooks/useSlideStore';
import type {
  CarouselContextValue,
  CarouselHandle,
  CarouselNavigateOptions,
  CarouselPageChangeSource,
  CarouselProps,
  CarouselRenderItem,
} from './types';
import type { NavigationTarget } from './utils/geometry';
import {
  clamp,
  computeGeometry,
  goToTarget,
  offsetForPage,
  offsetForUnit,
  pageForSlide,
  pageFromOffset,
  sourceIndexFor,
  stepTarget,
} from './utils/geometry';
import { runKeyAction } from './utils/keyboard';

const interactive = (target: EventTarget | null) =>
  target instanceof Element &&
  Boolean(
    target.closest(
      'button,a,input,textarea,select,summary,video,audio,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="textbox"],[role="slider"],[role="spinbutton"]',
    ),
  );
const finite = (n: number | undefined, fallback = 0) =>
  Number.isFinite(n) ? Math.max(0, n ?? fallback) : fallback;

import { resolveResponsive } from './utils/responsive';

interface DataContentProps<T> {
  item: T;
  index: number;
  slideWidth: number;
  isActive: boolean;
  renderItem: CarouselRenderItem<T>;
}
const DataContent = memo(<T,>({ renderItem, ...info }: DataContentProps<T>) =>
  renderItem(info),
) as <T>(props: DataContentProps<T>) => ReactElement | null;

const CarouselImpl = <TItem,>(
  props: CarouselProps<TItem>,
  ref: Ref<CarouselHandle>,
): ReactElement => {
  const {
    mode = 'classic',
    flipTrigger = 'swipe',
    components = {},
    slots = {},
    data,
    renderItem,
    style,
    trackStyle,
    slideStyle,
    spacing = 0,
    autoPlay = false,
    interval = 3000,
  } = props;
  if (data && !renderItem) {
    throw new Error('Carousel data requires renderItem');
  }
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [rtl, setRtl] = useState(props.dir === 'rtl');
  const [internalPage, setInternalPage] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [windowPage, setWindowPage] = useState(0);
  const [card, setCard] = useState<{
    from: number;
    to: number;
    progress: number;
    direction: number;
  } | null>(null);
  const children = useMemo(() => Children.toArray(props.children), [props.children]);
  const count = data ? data.length : children.length;
  const cardMode = mode === 'card';
  const bleed = finite(props.bleed);
  const measuredWidth = width + 2 * bleed;
  const visible = cardMode ? 1 : resolveResponsive(props.visibleSlides, measuredWidth, 1);
  const peek = cardMode ? 0 : finite(resolveResponsive(props.peek, measuredWidth, 0));
  const gap = cardMode ? 0 : finite(spacing);
  const groupSize = Math.max(1, Math.floor(Number.isFinite(visible) ? visible : 1) || 1);
  // Full physical groups keep clone pages aligned when the final logical group is partial.
  const physicalCount =
    !cardMode && props.infinite && count > groupSize
      ? Math.ceil(count / groupSize) * groupSize
      : count;
  const geometry = useMemo(
    () =>
      computeGeometry({
        containerWidth: measuredWidth,
        slideCount: physicalCount,
        visibleSlides: Number.isFinite(visible) ? visible : 1,
        peek,
        spacing: gap,
        infinite: !cardMode && Boolean(props.infinite),
      }),
    [measuredWidth, physicalCount, visible, peek, gap, props.infinite, cardMode],
  );
  const reduced = useReducedMotion();
  const initialized = useRef(false);
  const requestedDefault = useRef(props.defaultPage ?? 0);
  const { page } = goToTarget(
    props.page ?? (initialized.current ? internalPage : requestedDefault.current),
    geometry,
  );
  const currentPage = useRef(page);
  currentPage.current = page;
  const store = useSlideStore();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const frame = useRef(0);
  const operation = useRef<{ target: number; source: CarouselPageChangeSource } | null>(null);
  const requestedControlled = useRef<{
    target: NavigationTarget;
    source: CarouselPageChangeSource;
    options?: CarouselNavigateOptions;
  } | null>(null);
  const lastControlledPage = useRef(page);
  const actions = useRef({ next: () => {}, settle: () => {}, accept: (_from: number) => {} });
  const snapping = useRef(false);
  const progress = (absoluteProgress: number, offset: number) => {
    store.update({
      page: currentPage.current,
      visibleSlides: geometry.visibleSlides,
      absoluteProgress,
      hasPeek: peek > 0,
    });
    props.onProgress?.({
      page: clamp(Math.round(absoluteProgress), 0, geometry.pageCount - 1),
      absoluteProgress,
      offset,
    });
  };
  const readOffset = () => Math.abs(track.current?.scrollLeft ?? 0);
  const position = useCallback(
    (offset: number, animated = false) => {
      const node = track.current;
      if (!node) {
        return;
      }
      if (animated && node.scrollTo) {
        node.scrollTo({ left: rtl ? -offset : offset, behavior: 'smooth' });
      } else {
        node.scrollLeft = rtl ? -offset : offset;
      }
    },
    [rtl],
  );
  const begin = () => {
    if (!snapping.current) {
      snapping.current = true;
      setBusy(true);
      props.onSnapStart?.();
    }
  };
  const end = () => {
    clearTimeout(timer.current);
    operation.current = null;
    if (snapping.current) {
      snapping.current = false;
      setBusy(false);
      props.onSnapEnd?.();
    }
  };
  const commit = (target: number, source: CarouselPageChangeSource) => {
    const previousPage = currentPage.current;
    if (target === previousPage) {
      return;
    }
    if (props.page === undefined) {
      currentPage.current = target;
      setInternalPage(target);
      initialized.current = true;
    }
    props.onPageChanged?.(target, {
      page: target,
      previousPage,
      source,
      userInitiated: source !== 'autoplay',
    });
  };
  const settle = () => {
    if (cardMode || !track.current || dragging) {
      return;
    }
    const resolved = pageFromOffset(readOffset(), geometry);
    const pending = operation.current;
    const target = pending?.target ?? resolved.page;
    if (!pending) {
      commit(target, 'drag');
    }
    const accepted = props.page === undefined ? target : currentPage.current;
    position(offsetForPage(accepted, geometry));
    setWindowPage(accepted + geometry.leadUnits);
    progress(accepted, offsetForPage(accepted, geometry));
    end();
  };
  actions.current.settle = settle;
  const navigate = (
    target: NavigationTarget | null,
    source: CarouselPageChangeSource,
    options?: CarouselNavigateOptions,
    fromOverride?: number,
  ) => {
    if (!target || (fromOverride === undefined && target.page === currentPage.current)) {
      return;
    }
    if (props.page !== undefined && fromOverride === undefined) {
      requestedControlled.current = { target, source, options };
      commit(target.page, source);
      return;
    }
    cancelAnimationFrame(frame.current);
    clearTimeout(timer.current);
    begin();
    const from = fromOverride ?? currentPage.current;
    const animated = options?.animated !== false && !reduced;
    const direction = target.unit < from + geometry.leadUnits ? -1 : 1;
    if (fromOverride === undefined) {
      commit(target.page, source);
    }
    const accepted = target.page;
    operation.current = { target: accepted, source };
    if (cardMode) {
      if (!animated) {
        setCard(null);
        progress(accepted, accepted * geometry.pageStride);
        end();
        return;
      }
      setCard({ from, to: accepted, progress: 0, direction });
      const start = performance.now();
      const tick = (now: number) => {
        const fraction = Math.min(1, (now - start) / 400);
        setCard({ from, to: accepted, progress: fraction, direction });
        progress(from + direction * fraction, (from + direction * fraction) * geometry.pageStride);
        if (fraction < 1) {
          frame.current = requestAnimationFrame(tick);
        } else {
          setCard(null);
          progress(accepted, accepted * geometry.pageStride);
          end();
        }
      };
      frame.current = requestAnimationFrame(tick);
    } else {
      setWindowPage(target.unit);
      position(offsetForUnit(target.unit, geometry), animated);
      if (!animated) {
        position(offsetForPage(accepted, geometry));
        progress(accepted, offsetForPage(accepted, geometry));
        end();
      } else {
        timer.current = setTimeout(() => actions.current.settle(), 650);
      }
    }
  };
  const step = (
    delta: number,
    source: CarouselPageChangeSource,
    options?: CarouselNavigateOptions,
  ) =>
    navigate(
      stepTarget(
        currentPage.current,
        delta,
        geometry,
        Boolean(props.loop || props.infinite || (cardMode && flipTrigger === 'press')),
      ),
      source,
      options,
    );
  const next = (options?: CarouselNavigateOptions) => step(1, 'next', options);
  const previous = (options?: CarouselNavigateOptions) => step(-1, 'previous', options);
  const goTo = (value: number, options?: CarouselNavigateOptions) =>
    navigate(goToTarget(value, geometry), 'pagination', options);
  actions.current.next = () => step(1, 'autoplay');
  actions.current.accept = (from) => {
    const requested = requestedControlled.current;
    requestedControlled.current = null;
    const target = requested?.target.page === page ? requested.target : goToTarget(page, geometry);
    navigate(target, requested?.source ?? 'imperative', requested?.options, from);
  };
  const playback = useAutoPlay(
    autoPlay,
    interval,
    dragging || busy || hover || focus || reduced || geometry.pageCount < 2,
    page,
    () => actions.current.next(),
  );
  const wraps = Boolean(props.loop || props.infinite || (cardMode && flipTrigger === 'press'));
  const context: CarouselContextValue = {
    ...playback,
    page,
    pageCount: geometry.pageCount,
    slideCount: count,
    visibleSlides: geometry.visibleSlides,
    slideWidth: geometry.slideWidth,
    canGoPrevious: count > 0 && (wraps || page > 0),
    canGoNext: count > 0 && (wraps || page < geometry.pageCount - 1),
    isDragging: dragging,
    next,
    previous,
    goTo,
    goToSlide: (slide, options) => goTo(pageForSlide(slide, geometry, count), options),
  };
  const live = useRef(context);
  live.current = context;
  useImperativeHandle(ref, () => ({
    next: (options) => step(1, 'imperative', options),
    previous: (options) => step(-1, 'imperative', options),
    goTo: (value, options) => navigate(goToTarget(value, geometry), 'imperative', options),
    goToSlide: (slide, options) =>
      navigate(goToTarget(pageForSlide(slide, geometry, count), geometry), 'imperative', options),
    play: playback.play,
    pause: playback.pause,
    get page() {
      return currentPage.current;
    },
    get pageCount() {
      return live.current.pageCount;
    },
    get isPlaying() {
      return live.current.isPlaying;
    },
  }));
  useEffect(() => {
    const node = root.current;
    if (!node) {
      return;
    }
    const measure = () => {
      setWidth(node.getBoundingClientRect().width);
      setRtl(props.dir ? props.dir === 'rtl' : getComputedStyle(node).direction === 'rtl');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [props.dir]);
  useEffect(() => {
    if (!width || !count) {
      return;
    }
    if (!initialized.current && page === requestedDefault.current) {
      initialized.current = true;
    }
    setInternalPage(page);
    if (props.page !== undefined && lastControlledPage.current !== page) {
      const from = lastControlledPage.current;
      lastControlledPage.current = page;
      actions.current.accept(from);
    } else if (!operation.current && !cardMode) {
      position(offsetForPage(page, geometry));
    }
    lastControlledPage.current = page;
    setWindowPage(page + geometry.leadUnits);
    store.update({
      page,
      visibleSlides: geometry.visibleSlides,
      absoluteProgress: page,
      hasPeek: peek > 0,
    });
  }, [page, geometry, width, count, cardMode, store, peek, position, props.page]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
    },
    [],
  );
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    offset: number;
    moved: boolean;
    type: string;
  } | null>(null);
  const suppressClick = useRef(false);
  const pointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || interactive(event.target) || (cardMode && flipTrigger === 'press')) {
      return;
    }
    clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    operation.current = null;
    end();
    pointer.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      offset: readOffset(),
      moved: false,
      type: event.pointerType,
    };
    suppressClick.current = false;
  };
  const pointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = pointer.current;
    if (!drag || drag.id !== event.pointerId) {
      return;
    }
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(event.clientY - drag.y)) {
      drag.moved = true;
      setDragging(true);
      props.onDragStart?.();
      if (cardMode || drag.type === 'mouse') {
        if (event.currentTarget.hasPointerCapture(event.pointerId) || event.nativeEvent.isTrusted) {
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      }
    }
    if (!drag.moved) {
      return;
    }
    suppressClick.current = true;
    const logicalDelta = dx * (rtl ? 1 : -1);
    if (cardMode) {
      event.preventDefault();
      const direction = logicalDelta >= 0 ? 1 : -1;
      const target = stepTarget(page, direction, geometry, wraps);
      if (target) {
        const fraction = Math.min(1, Math.abs(dx) / Math.max(width, 1));
        setCard({ from: page, to: target.page, direction, progress: fraction });
        progress(page + direction * fraction, (page + direction * fraction) * geometry.pageStride);
      }
    } else if (drag.type === 'mouse') {
      event.preventDefault();
      position(drag.offset + logicalDelta);
    }
  };
  const pointerUp = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const drag = pointer.current;
    if (!drag || drag.id !== event.pointerId) {
      return;
    }
    pointer.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!drag.moved) {
      return;
    }
    setDragging(false);
    props.onDragEnd?.();
    if (cardMode) {
      const dx = (event.clientX - drag.x) * (rtl ? 1 : -1);
      setCard(null);
      if (!cancelled && Math.abs(dx) > width * 0.25) {
        step(dx > 0 ? 1 : -1, 'drag');
      } else {
        progress(page, page * geometry.pageStride);
      }
    } else {
      begin();
      timer.current = setTimeout(() => actions.current.settle(), 150);
    }
  };
  const pageLabel = props.pageLabel ?? ((index: number) => `Page ${index + 1}`);
  const ariaProps = Object.fromEntries(
    Object.entries(props).filter(([key]) => key.startsWith('aria-')),
  ) as AriaAttributes;
  const label = props['aria-label'] ?? props.accessibilityLabel ?? 'Carousel';
  const testId = props['data-testid'] ?? props.testID;
  const { Dot } = components;
  const pagination = components.Pagination ? (
    <components.Pagination
      {...{
        page,
        pageCount: geometry.pageCount,
        goTo,
        pageLabel,
        autoPlayState: playback.autoPlayState,
        accessibilityLabel: props.paginationLabel ?? 'Carousel pages',
      }}
    />
  ) : Dot ? (
    Array.from({ length: geometry.pageCount }, (_, index) => (
      <Dot
        key={index}
        index={index}
        total={geometry.pageCount}
        selected={index === page}
        onPress={() => goTo(index)}
        accessibilityLabel={pageLabel(index, geometry.pageCount)}
        autoPlayState={playback.autoPlayState}
      />
    ))
  ) : null;
  const arrows = (['previous', 'next'] as const).map((direction) => {
    const Arrow =
      direction === 'previous'
        ? (components.PreviousArrow ?? components.Arrow)
        : (components.NextArrow ?? components.Arrow);
    return Arrow ? (
      <Arrow
        key={direction}
        direction={direction}
        onPress={direction === 'previous' ? () => previous() : () => next()}
        disabled={direction === 'previous' ? !context.canGoPrevious : !context.canGoNext}
        accessibilityLabel={
          direction === 'previous'
            ? (props.previousLabel ?? 'Previous slide')
            : (props.nextLabel ?? 'Next slide')
        }
        page={page}
        pageCount={geometry.pageCount}
      />
    ) : null;
  });
  const chrome = (place: 'above' | 'below' | 'overlay') => (
    <>
      {(slots.arrows ?? 'overlay') === place && (
        <div
          className={props.arrowsClassName}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            ...(place === 'overlay'
              ? { position: 'absolute', insetInline: 0, top: '50%', pointerEvents: 'none' }
              : {}),
            ...props.arrowsStyle,
          }}
        >
          {arrows.map((arrow, index) => (
            <span key={index} style={{ pointerEvents: 'auto' }}>
              {arrow}
            </span>
          ))}
        </div>
      )}
      {(slots.pagination ?? 'below') === place && pagination && (
        <div
          role="group"
          aria-label={props.paginationLabel ?? 'Carousel pages'}
          className={props.paginationClassName}
          style={{
            display: 'flex',
            gap: 8,
            justifyContent: 'center',
            ...(place === 'overlay'
              ? {
                  position: 'absolute',
                  [props.paginationPlacement ?? 'bottom']:
                    typeof props.paginationInset === 'number'
                      ? props.paginationInset
                      : (props.paginationInset?.[props.paginationPlacement ?? 'bottom'] ?? 0),
                  left:
                    typeof props.paginationInset === 'number'
                      ? props.paginationInset
                      : (props.paginationInset?.left ?? 0),
                  right:
                    typeof props.paginationInset === 'number'
                      ? props.paginationInset
                      : (props.paginationInset?.right ?? 0),
                }
              : {}),
            ...props.paginationStyle,
          }}
        >
          {pagination}
        </div>
      )}
      {(slots.playPause ?? 'overlay') === place && components.PlayPauseControl && (
        <div
          style={
            place === 'overlay' ? { position: 'absolute', top: 0, insetInlineEnd: 0 } : undefined
          }
        >
          <components.PlayPauseControl
            isPlaying={playback.isPlaying}
            onPress={playback.isPlaying ? playback.pause : playback.play}
            accessibilityLabel={
              playback.isPlaying
                ? (props.pauseLabel ?? 'Pause automatic rotation')
                : (props.playLabel ?? 'Resume automatic rotation')
            }
          />
        </div>
      )}
    </>
  );
  const content = (index: number) =>
    data && renderItem ? (
      <DataContent
        item={data[index] as TItem}
        index={index}
        slideWidth={geometry.slideWidth}
        renderItem={renderItem}
        isActive={Boolean(
          props.trackActiveSlides &&
            index >= page * geometry.visibleSlides &&
            index < (page + 1) * geometry.visibleSlides,
        )}
      />
    ) : (
      children[index]
    );
  const fill = props.slideHeight === 'fill';
  const rendered = geometry.renderedSlideCount;
  const start =
    data && !cardMode
      ? Math.max(0, windowPage * geometry.visibleSlides - geometry.visibleSlides * 2)
      : 0;
  const stop =
    data && !cardMode ? Math.min(rendered, (windowPage + 3) * geometry.visibleSlides) : rendered;
  const slide = (index: number, key: string, clone: boolean, extra?: CSSProperties) =>
    index >= count ? (
      <div key={key} aria-hidden="true" style={{ flex: `0 0 ${geometry.slideWidth}px` }} />
    ) : (
      <div
        key={key}
        role="group"
        aria-roledescription="slide"
        aria-label={(props.slideLabel ?? ((i, total) => `${i + 1} of ${total}`))(index, count)}
        aria-hidden={clone || undefined}
        ref={(node) => {
          if (node) {
            if (clone) {
              node.setAttribute('inert', '');
            } else {
              node.removeAttribute('inert');
            }
          }
        }}
        className={props.slideClassName}
        style={{
          flex: `0 0 ${geometry.slideWidth}px`,
          width: geometry.slideWidth || '100%',
          minWidth: 0,
          ...(fill ? { height: '100%', alignSelf: 'stretch' } : {}),
          ...extra,
          ...slideStyle,
        }}
      >
        {content(index)}
      </div>
    );
  const faces = card ? [card.from, card.to] : count ? [page] : [];
  return (
    <CarouselProvider value={context}>
      <SlideStoreProvider value={store}>
        <div
          ref={root}
          {...ariaProps}
          id={props.id}
          dir={props.dir}
          className={props.className}
          role="region"
          aria-roledescription="carousel"
          aria-label={label}
          aria-labelledby={props['aria-labelledby']}
          aria-describedby={props['aria-describedby']}
          data-testid={testId}
          style={{
            minWidth: 0,
            position: 'relative',
            ...(fill ? ({ display: 'flex', flexDirection: 'column' } as const) : {}),
            ...style,
          }}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          onFocusCapture={() => setFocus(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setFocus(false);
            }
          }}
        >
          {chrome('above')}
          <div
            style={{
              position: 'relative',
              marginInline: -bleed,
              ...(fill ? { flex: '1 1 0', minHeight: 0 } : {}),
            }}
          >
            <div
              ref={track}
              tabIndex={0}
              data-testid={testId ? `${testId}-track` : undefined}
              className={props.trackClassName}
              style={{
                position: 'relative',
                overflowX: cardMode ? 'hidden' : 'auto',
                overflowY: 'hidden',
                scrollbarWidth: 'none',
                scrollSnapType: dragging ? 'none' : 'x mandatory',
                touchAction: cardMode ? 'pan-y' : 'pan-x pan-y',
                perspective: cardMode ? 1200 : undefined,
                ...(fill ? { height: '100%' } : {}),
                ...trackStyle,
              }}
              onPointerDown={pointerDown}
              onPointerMove={pointerMove}
              onPointerUp={(event) => pointerUp(event)}
              onPointerCancel={(event) => pointerUp(event, true)}
              onLostPointerCapture={(event) => pointerUp(event, true)}
              onWheel={() => {
                if (operation.current) {
                  position(readOffset());
                  end();
                }
              }}
              onClickCapture={(event) => {
                if (suppressClick.current) {
                  event.preventDefault();
                  event.stopPropagation();
                  suppressClick.current = false;
                }
              }}
              onClick={(event) => {
                if (cardMode && flipTrigger === 'press' && !interactive(event.target)) {
                  step(1, 'press');
                }
              }}
              onKeyDown={(event) => {
                if (interactive(event.target) || event.altKey || event.ctrlKey || event.metaKey) {
                  return;
                }
                if (runKeyAction(event.key, rtl, geometry.pageCount, { next, previous, goTo })) {
                  event.preventDefault();
                }
              }}
              onScroll={() => {
                if (cardMode || !geometry.pageStride) {
                  return;
                }
                const offset = readOffset();
                const raw = offset / geometry.pageStride - geometry.leadUnits;
                progress(raw, offset);
                setWindowPage(Math.floor(offset / geometry.pageStride));
                begin();
                clearTimeout(timer.current);
                timer.current = setTimeout(() => actions.current.settle(), 130);
              }}
            >
              {cardMode ? (
                <div
                  style={{
                    display: 'grid',
                    transformStyle: 'preserve-3d',
                    ...(fill ? { height: '100%' } : {}),
                  }}
                >
                  {faces.map((index, face) =>
                    slide(index, String(index), false, {
                      gridArea: '1 / 1',
                      backfaceVisibility: 'hidden',
                      visibility:
                        card &&
                        ((face === 0 && card.progress >= 0.5) ||
                          (face === 1 && card.progress < 0.5))
                          ? 'hidden'
                          : 'visible',
                      transform: card
                        ? `rotateY(${(face === 0 ? -180 * card.progress : 180 * (1 - card.progress)) * card.direction * (rtl ? -1 : 1)}deg)`
                        : undefined,
                    }),
                  )}
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    gap,
                    paddingInline: peek,
                    width: geometry.contentWidth || '100%',
                    boxSizing: 'border-box',
                    alignItems: fill ? 'stretch' : 'start',
                    ...(fill ? { height: '100%' } : {}),
                  }}
                >
                  {start > 0 && (
                    <div
                      aria-hidden="true"
                      style={{ flex: `0 0 ${Math.max(0, start * geometry.slideStride - gap)}px` }}
                    />
                  )}
                  {Array.from({ length: Math.max(0, stop - start) }, (_, offset) => {
                    const renderedIndex = start + offset;
                    const index = sourceIndexFor(renderedIndex, geometry, physicalCount);
                    const clone =
                      renderedIndex < geometry.leadingClones ||
                      renderedIndex >= geometry.leadingClones + physicalCount;
                    return slide(
                      index,
                      `${clone ? 'clone' : 'slide'}-${data && index < count && props.keyExtractor ? props.keyExtractor(data[index] as TItem, index) : index}-${clone ? renderedIndex : ''}`,
                      clone,
                    );
                  })}
                  {stop < rendered && (
                    <div
                      aria-hidden="true"
                      style={{
                        flex: `0 0 ${Math.max(0, (rendered - stop) * geometry.slideStride - gap)}px`,
                      }}
                    />
                  )}
                  <div
                    aria-hidden="true"
                    style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
                  >
                    {Array.from({ length: geometry.unitCount }, (_, unit) => (
                      <i
                        key={unit}
                        style={{
                          position: 'absolute',
                          insetInlineStart: offsetForUnit(unit, geometry),
                          width: 1,
                          height: 1,
                          scrollSnapAlign: 'start',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
            {chrome('overlay')}
          </div>
          {chrome('below')}
          <span
            aria-live={autoPlay && playback.autoPlayState.isPlaying ? 'off' : 'polite'}
            aria-atomic="true"
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              padding: 0,
              margin: -1,
              overflow: 'hidden',
              clipPath: 'inset(50%)',
              whiteSpace: 'nowrap',
            }}
          >
            {props.statusLabel === null
              ? ''
              : (props.statusLabel ?? ((i, total) => `Page ${i + 1} of ${total}`))(
                  page,
                  geometry.pageCount,
                )}
          </span>
        </div>
      </SlideStoreProvider>
    </CarouselProvider>
  );
};
export const Carousel = forwardRef(CarouselImpl) as <TItem = unknown>(
  props: CarouselProps<TItem> & { ref?: Ref<CarouselHandle> },
) => ReactElement;
