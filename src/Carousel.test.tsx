import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, StrictMode, useState, useSyncExternalStore } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import type { CarouselArrowSlotProps, CarouselHandle, CarouselPlayPauseSlotProps } from './index';
import { Carousel, DefaultDot, useCarousel, useCarouselOptional, useCarouselSlide } from './index';

const Arrow = ({ direction, onPress, disabled }: CarouselArrowSlotProps) => (
  <button type="button" disabled={disabled} onClick={onPress}>
    {direction}
  </button>
);
const PlayPause = ({ onPress, isPlaying }: CarouselPlayPauseSlotProps) => (
  <button type="button" onClick={onPress}>
    {isPlaying ? 'pause' : 'play'}
  </button>
);
const slides = ['Alpha', 'Beta', 'Gamma'].map((text) => <div key={text}>{text}</div>);
const components = { Arrow, Dot: DefaultDot, PlayPauseControl: PlayPause };
beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});
it('navigates through controls and fires one event per change', () => {
  const changed = jest.fn();
  render(
    <Carousel components={components} onPageChanged={changed}>
      {slides}
    </Carousel>,
  );
  expect(screen.getByRole('button', { name: 'previous' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'next' }));
  expect(changed).toHaveBeenCalledWith(1, {
    page: 1,
    previousPage: 0,
    source: 'next',
    userInitiated: true,
  });
  expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'true');
  act(() => jest.advanceTimersByTime(700));
  expect(changed).toHaveBeenCalledTimes(1);
});
it('keeps a controlled page until its parent accepts the request', () => {
  const changed = jest.fn();
  const { rerender } = render(
    <Carousel page={0} components={components} onPageChanged={changed}>
      {slides}
    </Carousel>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'next' }));
  expect(changed).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'true');
  rerender(
    <Carousel page={1} components={components} onPageChanged={changed}>
      {slides}
    </Carousel>,
  );
  expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'true');
  expect(changed).toHaveBeenCalledTimes(1);
});
it('supports controlled feedback without duplicate events', () => {
  const changed = jest.fn();
  const Demo = () => {
    const [page, setPage] = useState(0);
    return (
      <Carousel
        page={page}
        onPageChanged={(value, event) => {
          changed(value, event);
          setPage(value);
        }}
        components={components}
      >
        {slides}
      </Carousel>
    );
  };
  render(<Demo />);
  fireEvent.click(screen.getByRole('button', { name: 'next' }));
  expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'true');
  expect(changed).toHaveBeenCalledTimes(1);
});
it('exposes live imperative getters, grouped navigation and clamped jumps', () => {
  const ref = createRef<CarouselHandle>();
  const changed = jest.fn();
  render(
    <Carousel ref={ref} visibleSlides={2} onPageChanged={changed}>
      {slides}
    </Carousel>,
  );
  act(() => {
    ref.current!.goToSlide(2, { animated: false });
    expect(ref.current!.page).toBe(1);
  });
  expect(ref.current!.pageCount).toBe(2);
  expect(changed.mock.calls[0][1].source).toBe('imperative');
  act(() => ref.current!.goTo(999, { animated: false }));
  expect(changed).toHaveBeenCalledTimes(1);
});
it('handles looping, infinite clones and excludes clones from accessibility', () => {
  const ref = createRef<CarouselHandle>();
  const { container } = render(
    <Carousel ref={ref} infinite components={components}>
      {slides}
    </Carousel>,
  );
  expect(container.querySelectorAll('[inert]')).toHaveLength(2);
  act(() => ref.current!.previous({ animated: false }));
  expect(ref.current!.page).toBe(2);
  act(() => ref.current!.next({ animated: false }));
  expect(ref.current!.page).toBe(0);
});
it('resolves responsive maps using container width and supports late defaultPage', () => {
  const ref = createRef<CarouselHandle>();
  const { rerender } = render(
    <Carousel
      ref={ref}
      defaultPage={2}
      data={[]}
      renderItem={({ item }) => <div>{String(item)}</div>}
    />,
  );
  rerender(
    <Carousel
      ref={ref}
      defaultPage={2}
      data={[1, 2, 3]}
      renderItem={({ item }) => <div>{item}</div>}
    />,
  );
  expect(ref.current!.page).toBe(2);
  rerender(
    <Carousel ref={ref} visibleSlides={{ base: 3, 700: 2 }}>
      {slides}
    </Carousel>,
  );
  expect(ref.current!.pageCount).toBe(2);
  expect(ref.current!.page).toBe(1);
});
it('virtualizes data and can jump to an unmounted page', () => {
  const ref = createRef<CarouselHandle>();
  const { container } = render(
    <Carousel
      ref={ref}
      data={Array.from({ length: 1000 }, (_, i) => i)}
      renderItem={({ item }) => <div data-slide>{item}</div>}
    />,
  );
  expect(container.querySelectorAll('[data-slide]').length).toBeLessThan(10);
  act(() => ref.current!.goTo(900, { animated: false }));
  expect(screen.getByText('900')).toBeInTheDocument();
  expect(container.querySelectorAll('[data-slide]').length).toBeLessThan(10);
});
it('supports keyboard and RTL while leaving input keys alone', () => {
  const ref = createRef<CarouselHandle>();
  render(
    <Carousel ref={ref} dir="rtl" data-testid="deck">
      <input aria-label="Input" />
      {slides}
    </Carousel>,
  );
  fireEvent.keyDown(screen.getByTestId('deck-track'), { key: 'ArrowLeft' });
  expect(ref.current!.page).toBe(1);
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'End' });
  expect(ref.current!.page).toBe(1);
  fireEvent.keyDown(screen.getByTestId('deck-track'), { key: 'End' });
  expect(ref.current!.page).toBe(3);
});
it('flips cards by press without swallowing nested buttons', () => {
  const ref = createRef<CarouselHandle>();
  render(
    <Carousel ref={ref} mode="card" flipTrigger="press" data-testid="card">
      <div>
        Front<button type="button">Action</button>
      </div>
      <div>Back</div>
    </Carousel>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Action' }));
  expect(ref.current!.page).toBe(0);
  fireEvent.click(screen.getByText('Front'));
  act(() => jest.advanceTimersByTime(450));
  expect(ref.current!.page).toBe(1);
  expect(screen.getByText('Back')).toBeVisible();
  fireEvent.click(screen.getByText('Back'));
  act(() => jest.advanceTimersByTime(450));
  expect(ref.current!.page).toBe(0);
});
it('pauses autoplay on hover and manual pause and resumes remaining time', () => {
  const ref = createRef<CarouselHandle>();
  render(
    <Carousel ref={ref} autoPlay interval={1000} loop data-testid="auto" components={components}>
      {slides}
    </Carousel>,
  );
  act(() => jest.advanceTimersByTime(500));
  fireEvent.mouseEnter(screen.getByTestId('auto'));
  act(() => jest.advanceTimersByTime(2000));
  expect(ref.current!.page).toBe(0);
  fireEvent.mouseLeave(screen.getByTestId('auto'));
  act(() => jest.advanceTimersByTime(550));
  expect(ref.current!.page).toBe(1);
  act(() => ref.current!.pause());
  act(() => jest.advanceTimersByTime(3000));
  expect(ref.current!.page).toBe(1);
});
it('shares slide and autoplay progress through hooks', () => {
  const Slide = () => {
    const state = useCarouselSlide(0);
    const { autoPlayState } = useCarousel();
    const time = useSyncExternalStore(
      autoPlayState.progress.subscribe,
      autoPlayState.progress.getSnapshot,
      () => 0,
    );
    return (
      <span>
        {String(state.isActive)}:{time.toFixed(1)}
      </span>
    );
  };
  render(
    <Carousel autoPlay interval={1000}>
      <Slide />
      <div>Second</div>
    </Carousel>,
  );
  expect(screen.getByText('true:0.0')).toBeInTheDocument();
  act(() => jest.advanceTimersByTime(400));
  expect(screen.getByText('true:0.4')).toBeInTheDocument();
});
it('returns null for optional context outside a carousel', () => {
  const Probe = () => {
    return <p>{String(useCarouselOptional())}</p>;
  };
  render(<Probe />);
  expect(screen.getByText('null')).toBeInTheDocument();
});
it('renders and hydrates under StrictMode without mismatch', async () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  const tree = (
    <StrictMode>
      <Carousel components={components}>{slides}</Carousel>
    </StrictMode>
  );
  const container = document.createElement('div');
  container.innerHTML = renderToString(tree);
  document.body.append(container);
  let hydrated: ReturnType<typeof hydrateRoot>;
  await act(async () => {
    hydrated = hydrateRoot(container, tree);
  });
  expect(error).not.toHaveBeenCalled();
  act(() => hydrated.unmount());
  container.remove();
  error.mockRestore();
});
it('cleans timers when unmounted mid-transition', () => {
  const ref = createRef<CarouselHandle>();
  const changed = jest.fn();
  const { unmount } = render(
    <Carousel ref={ref} mode="card" autoPlay loop interval={100} onPageChanged={changed}>
      {slides}
    </Carousel>,
  );
  act(() => ref.current!.next());
  unmount();
  act(() => jest.advanceTimersByTime(5000));
  expect(changed).toHaveBeenCalledTimes(1);
});
it('keeps partial infinite groups aligned and never renders missing data', () => {
  const ref = createRef<CarouselHandle>();
  const renderItem = jest.fn(({ item }: { item: number }) => <div>{item}</div>);
  render(
    <Carousel
      ref={ref}
      infinite
      visibleSlides={2}
      data={[10, 20, 30, 40, 50]}
      keyExtractor={(item) => String(item)}
      renderItem={renderItem}
    />,
  );
  expect(ref.current!.pageCount).toBe(3);
  act(() => ref.current!.previous({ animated: false }));
  expect(ref.current!.page).toBe(2);
  expect(renderItem.mock.calls.every(([info]) => info.item !== undefined)).toBe(true);
});
it('does not rerender memoized data slides when only autoplay playback changes', () => {
  const ref = createRef<CarouselHandle>();
  const renderItem = jest.fn(({ item }: { item: number }) => <div>{item}</div>);
  render(<Carousel ref={ref} data={[1, 2, 3]} renderItem={renderItem} autoPlay loop />);
  renderItem.mockClear();
  act(() => ref.current!.pause());
  expect(renderItem).not.toHaveBeenCalled();
});
it('suspends the visible-time autoplay clock while the document is hidden', () => {
  const ref = createRef<CarouselHandle>();
  render(
    <Carousel ref={ref} autoPlay interval={1000} loop>
      {slides}
    </Carousel>,
  );
  act(() => jest.advanceTimersByTime(400));
  act(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  act(() => jest.advanceTimersByTime(2000));
  expect(ref.current!.page).toBe(0);
  act(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  act(() => jest.advanceTimersByTime(650));
  expect(ref.current!.page).toBe(1);
});
it('reduced motion suspends autoplay and makes ref navigation immediate', () => {
  jest.mocked(window.matchMedia).mockImplementationOnce(() => ({
    matches: true,
    media: '',
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
  const ref = createRef<CarouselHandle>();
  const ended = jest.fn();
  render(
    <Carousel ref={ref} autoPlay loop mode="card" interval={1000} onSnapEnd={ended}>
      {slides}
    </Carousel>,
  );
  act(() => jest.advanceTimersByTime(2000));
  expect(ref.current!.page).toBe(0);
  act(() => ref.current!.next());
  expect(ref.current!.page).toBe(1);
  expect(ended).toHaveBeenCalledTimes(1);
});
it('focus pauses autoplay and leaving the carousel resumes it', () => {
  const ref = createRef<CarouselHandle>();
  render(
    <Carousel ref={ref} data-testid="focus" autoPlay loop interval={1000}>
      {slides}
    </Carousel>,
  );
  fireEvent.focus(screen.getByTestId('focus-track'));
  act(() => jest.advanceTimersByTime(2000));
  expect(ref.current!.page).toBe(0);
  fireEvent.blur(screen.getByTestId('focus-track'), { relatedTarget: document.body });
  act(() => jest.advanceTimersByTime(1050));
  expect(ref.current!.page).toBe(1);
});
