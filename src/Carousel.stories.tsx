// biome-ignore-all lint/suspicious/noArrayIndexKey: Demo slides have fixed positional identities.

import type { Meta, StoryObj } from '@storybook/react';
import type { CSSProperties } from 'react';
import { useRef, useState, useSyncExternalStore } from 'react';
import {
  DemoArrow as Arrow,
  DemoDot,
  DemoPlayPause as PlayPause,
  TimedDot,
} from '../.storybook/demo-controls';
import type { CarouselHandle, CarouselPaginationSlotProps } from './index';
import { Carousel, useCarouselSlide } from './index';

const Progress = ({ autoPlayState, page, pageCount }: CarouselPaginationSlotProps) => {
  const value = useSyncExternalStore(
    autoPlayState?.progress.subscribe ?? (() => () => {}),
    autoPlayState?.progress.getSnapshot ?? (() => 0),
    () => 0,
  );
  return (
    <label className="sb-progress">
      Page {page + 1} / {pageCount}{' '}
      <progress aria-label="Time before next page" value={value} max={1} />
    </label>
  );
};
const Panel = ({ index, title }: { index: number; title?: string }) => (
  <div
    className="sb-panel"
    style={{ '--sb-panel-background': `var(--sb-panel-${index % 6})` } as CSSProperties}
  >
    <span className="sb-panel__number" aria-hidden="true">
      {String(index + 1).padStart(2, '0')}
    </span>
    <span className="sb-panel__eyebrow">REACROUSEL / PLAYGROUND</span>
    <h2>{title ?? `Slide ${index + 1}`}</h2>
    <p>Your content. Your design system.</p>
  </div>
);
const slides = Array.from({ length: 7 }, (_, index) => <Panel key={index} index={index} />);
const meta = {
  title: 'Carousel',
  component: Carousel,
  args: { children: slides, components: { Arrow, Dot: DemoDot }, style: { maxWidth: 900 } },
  parameters: {
    docs: {
      description: {
        component:
          'Headless DOM carousel for React 18 and 19. Provide controls through components or useCarousel; responsive breakpoints measure the container.',
      },
    },
  },
} satisfies Meta<typeof Carousel>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Basic: Story = {};
export const Responsive: Story = {
  args: { visibleSlides: { base: 3, 700: 2, 400: 1 }, peek: 24, spacing: 16 },
};
export const Loop: Story = { args: { loop: true } };
export const Infinite: Story = {
  args: { infinite: true, visibleSlides: 2, spacing: 12, peek: 20 },
};
export const RTL: Story = { args: { dir: 'rtl', infinite: true } };
export const AutoPlay: Story = {
  args: {
    autoPlay: true,
    loop: true,
    components: { Arrow, Dot: DemoDot, PlayPauseControl: PlayPause },
    interval: 2500,
  },
};
export const AutoPlayProgress: Story = {
  args: {
    ...AutoPlay.args,
    components: { Arrow, Pagination: Progress, PlayPauseControl: PlayPause },
  },
};
export const AutoPlayTimedDots: Story = {
  args: { ...AutoPlay.args, components: { Arrow, Dot: TimedDot, PlayPauseControl: PlayPause } },
  parameters: {
    docs: {
      description: {
        story:
          'Each selected dot displays the actual remaining autoplay time. Hover or focus pauses the clock; leaving resumes it.',
      },
    },
  },
};
export const CardSwipe: Story = { args: { mode: 'card', loop: true } };
export const CardPress: Story = {
  args: {
    mode: 'card',
    flipTrigger: 'press',
    children: [
      <Panel key="front" index={0} title="Front — click to flip" />,
      <Panel key="back" index={1} title="Back — click to flip" />,
    ],
  },
};
export const Virtualized: Story = {
  args: {
    children: undefined,
    data: Array.from({ length: 1000 }, (_, i) => i),
    renderItem: ({ item }) => <Panel index={item as number} />,
  },
};
export const Slots: Story = {
  args: {
    slots: { arrows: 'above', pagination: 'overlay', playPause: 'below' },
    paginationInset: 16,
    paginationPlacement: 'top',
    components: { Arrow, Dot: DemoDot, PlayPauseControl: PlayPause },
    autoPlay: true,
    loop: true,
  },
};
export const Bleed: Story = {
  render: (args) => (
    <div style={{ padding: 32, background: 'var(--sb-surface-soft)' }}>
      <Carousel {...args} bleed={32} peek={32} />
    </div>
  ),
};
export const FillHeight: Story = {
  args: {
    style: { height: 320 },
    slideHeight: 'fill',
    slideStyle: { background: 'var(--sb-surface-soft)' },
    children: [<p key="one">Short content fills its slide</p>, <p key="two">Second page</p>],
  },
};
export const Controlled: Story = {
  render: function ControlledDemo(args) {
    const [page, setPage] = useState(0);
    return (
      <>
        <p>Controlled page: {page + 1}</p>
        <Carousel {...args} page={page} onPageChanged={setPage} />
      </>
    );
  },
};
export const Imperative: Story = {
  render: function ImperativeDemo(args) {
    const ref = useRef<CarouselHandle>(null);
    return (
      <>
        <button type="button" onClick={() => ref.current?.goTo(4)}>
          Go to page 5
        </button>
        <Carousel {...args} ref={ref} />
      </>
    );
  },
};
export const Gallery: Story = {
  render: function GalleryDemo(args) {
    const [page, setPage] = useState(0);
    return (
      <>
        <Carousel {...args} page={page} onPageChanged={setPage} />
        <div style={{ display: 'flex', gap: 8 }}>
          {slides.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={index === page}
              onClick={() => setPage(index)}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </>
    );
  },
};
const AnimatedPanel = ({ index }: { index: number }) => {
  const { progress } = useCarouselSlide(index);
  return (
    <div
      style={{
        transform: `scale(${1 - Math.abs(progress) * 0.15}) rotateY(${progress * 30}deg)`,
        opacity: 1 - Math.abs(progress) * 0.4,
      }}
    >
      <Panel index={index} />
    </div>
  );
};
export const Coverflow: Story = {
  args: {
    peek: 60,
    spacing: 12,
    children: slides.map((_, index) => <AnimatedPanel key={index} index={index} />),
  },
};
export const Calendar: Story = {
  args: {
    visibleSlides: { base: 7, 700: 3 },
    spacing: 8,
    children: Array.from({ length: 31 }, (_, index) => (
      <Panel key={index} index={index} title={`December ${index + 1}`} />
    )),
  },
};
export const CreditCards: Story = {
  args: {
    mode: 'card',
    flipTrigger: 'press',
    children: [
      <Panel key="front" index={0} title="•••• 1234" />,
      <Panel key="back" index={1} title="Security code: 123" />,
    ],
  },
};
export const SplitCards: Story = { args: { visibleSlides: 2, peek: 32, spacing: 16 } };
export const PageLayout: Story = {
  args: {
    slideHeight: 'fill',
    style: { height: 400 },
    children: slides.map((_, index) => (
      <article
        key={index}
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--sb-surface-soft)',
        }}
      >
        <Panel index={index} />
        <footer style={{ marginTop: 'auto' }}>Page footer {index + 1}</footer>
      </article>
    )),
  },
};
export const Empty: Story = { args: { children: [] } };
export const InteractiveContent: Story = {
  args: {
    mode: 'card',
    flipTrigger: 'press',
    children: [
      <div key="form" style={{ padding: 40 }}>
        <label className="sb-progress">
          Name <input defaultValue="Edit without flipping" />
        </label>
        <button type="button">Nested action</button>
      </div>,
      <Panel key="back" index={1} />,
    ],
  },
};
export const Events: Story = {
  render: function EventsDemo(args) {
    const [events, setEvents] = useState({ changes: 0, starts: 0, ends: 0 });
    return (
      <>
        <output aria-label="Event counts">
          {events.changes}:{events.starts}:{events.ends}
        </output>
        <Carousel
          {...args}
          onPageChanged={() => setEvents((value) => ({ ...value, changes: value.changes + 1 }))}
          onSnapStart={() => setEvents((value) => ({ ...value, starts: value.starts + 1 }))}
          onSnapEnd={() => setEvents((value) => ({ ...value, ends: value.ends + 1 }))}
        />
      </>
    );
  },
};
