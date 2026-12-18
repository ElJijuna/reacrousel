import { useEffect, useMemo, useRef, useState } from 'react';
import type { CarouselAutoPlayState } from '../types';
export function useAutoPlay(
  enabled: boolean,
  interval: number,
  suspended: boolean,
  page: number,
  next: () => void,
) {
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const callback = useRef(next);
  callback.current = next;
  const duration = Number.isFinite(interval) && interval > 0 ? interval : 0;
  const clock = useMemo(() => {
    let value = 0;
    const listeners = new Set<() => void>();
    return {
      getSnapshot: () => value,
      subscribe: (listener: () => void) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      set: (nextValue: number) => {
        if (value === nextValue) {
          return;
        }
        value = nextValue;
        for (const listener of listeners) {
          listener();
        }
      },
    };
  }, []);
  const elapsed = useRef(0);
  const isPlaying = enabled && !paused;
  const running = isPlaying && !hidden && !suspended && duration > 0;
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: A new page or interval explicitly resets the visible-time clock.
  useEffect(() => {
    elapsed.current = 0;
    clock.set(0);
  }, [page, duration, clock]);
  useEffect(() => {
    if (!running) {
      return;
    }
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - last;
      last = now;
      clock.set(Math.min(1, elapsed.current / duration));
      if (elapsed.current >= duration) {
        elapsed.current = 0;
        clock.set(0);
        callback.current();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, duration, clock]);
  const autoPlayState: CarouselAutoPlayState = {
    enabled,
    isPlaying: running,
    duration,
    progress: clock,
  };
  return { autoPlayState, isPlaying, play: () => setPaused(false), pause: () => setPaused(true) };
}
