# reacrousel

Headless carousel for **React 18 and 19**, implemented with DOM APIs. No React Native,
react-native-web or animation library is required at runtime.

## Install

```sh
npm install reacrousel
```

```tsx
import { Carousel, DefaultDot } from 'reacrousel';
import type { CarouselArrowSlotProps } from 'reacrousel';
import 'reacrousel/style.css'; // optional control reset; layout works without it

const Arrow = ({ direction, disabled, onPress, accessibilityLabel }: CarouselArrowSlotProps) => (
  <button type="button" disabled={disabled} onClick={onPress} aria-label={accessibilityLabel}>
    {direction === 'next' ? 'Next' : 'Previous'}
  </button>
);

export const Example = () => (
  <Carousel
    components={{ Arrow, Dot: DefaultDot }}
    visibleSlides={{ base: 3, 700: 2, 400: 1 }}
    spacing={16}
    peek={24}
    accessibilityLabel="Featured products"
  >
    <article>First product</article>
    <article>Second product</article>
    <article>Third product</article>
    <article>Fourth product</article>
  </Carousel>
);
```

The carousel supplies behavior; controls are opt-in through `components`. `DefaultDot`
is a small accessible button. Supply your own arrows and play/pause control.

## Features

- Classic horizontal scroll with touch, trackpad, mouse drag and keyboard navigation.
- Card flip with `mode="card"` and `flipTrigger="swipe"` or `"press"`.
- Children for small decks, windowed `data`/`renderItem` for large collections.
- Groups via `visibleSlides`, container-based responsive maps, `peek`, `spacing`,
  `bleed` and `slideHeight="fill"`.
- `loop` rewinds at the ends; `infinite` uses clone pages for seamless wrapping.
- Controlled and uncontrolled pages, imperative ref, custom slots and slide hooks.
- Autoplay progress, remaining-time pauses, RTL, reduced motion, SSR and StrictMode.

## Data and navigation

```tsx
import { useRef } from 'react';
import { Carousel } from 'reacrousel';
import type { CarouselHandle } from 'reacrousel';

export const LargeDeck = () => {
  const carousel = useRef<CarouselHandle>(null);
  return (
    <>
      <button type="button" onClick={() => carousel.current?.goToSlide(500)}>
        Show item 501
      </button>
      <Carousel
        ref={carousel}
        data={Array.from({ length: 1000 }, (_, id) => ({ id }))}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item, slideWidth }) => (
          <article style={{ minHeight: 200 }}>
            Item {item.id + 1}, width {slideWidth}
          </article>
        )}
      />
    </>
  );
};
```

`next`, `previous`, `goTo(page)` and `goToSlide(index)` accept `{ animated: false }`.
The ref also exposes `play`, `pause` and live `page`, `pageCount`, `isPlaying` getters.
Indices are zero-based; page navigation advances one full group. Absolute jumps clamp
into range. `data` takes precedence over children and requires `renderItem`.

Use `page` and `onPageChanged` together for controlled state. User requests report the
new page, but the displayed page follows the supplied prop. `defaultPage` initializes
uncontrolled state and waits for enough data/layout to resolve the requested page.

`onPageChanged(page, event)` reports `previousPage`, `source` and `userInitiated`.
Sources are `drag`, `next`, `previous`, `pagination`, `autoplay`, `imperative` and `press`.
`onProgress` receives `page`, `absoluteProgress` and logical pixel `offset`. Drag and
snap callbacks mark interaction and settling boundaries.

## Slots and hooks

`components` supports `Arrow`, `PreviousArrow`, `NextArrow`, `Dot`, `Pagination` and
`PlayPauseControl`. Slots receive actions, state and accessibility labels. Keep
controls mounted when disabled so keyboard focus is preserved.

`slots` places `arrows`, `pagination` and `playPause` `above`, `below` or `overlay`.
Defaults are overlay arrows/play-pause and below pagination. Overlay pagination
supports `paginationPlacement` and numeric or per-edge `paginationInset`.

`useCarousel()` reads state/actions inside a slide or slot; `useCarouselOptional()`
returns null outside the carousel. `useCarouselSlide(index)` subscribes to a slide's
`isActive`, `isVisible` and continuous `progress`. Call hooks inside components rendered
by `renderItem`, rather than calling hooks directly in the render callback.

```tsx
import { useSyncExternalStore } from 'react';
import { useCarousel } from 'reacrousel';

export const RotationProgress = () => {
  const { autoPlayState } = useCarousel();
  const progress = useSyncExternalStore(
    autoPlayState.progress.subscribe,
    autoPlayState.progress.getSnapshot,
    () => 0,
  );
  return <progress aria-label="Time before next slide" value={progress} max={1} />;
};
```

## Autoplay and accessibility

Enable `autoPlay` and set `interval` (default 3000ms). Supply a `PlayPauseControl` or
an equivalent control using `useCarousel`; automatic rotation needs an accessible
way to stop. Pauses preserve remaining time. The interval resets after a page change
and runs once the transition finishes. Invalid intervals disable the clock.

Rotation suspends during dragging, transitions, hover, focus inside the carousel,
hidden tabs and reduced motion. A manual pause persists until `play()` is called.
Reduced motion also disables animated navigation.

The viewport accepts Left/Right, Home and End; RTL mirrors Left/Right. Keys originating
from inputs and other interactive controls keep their native behavior. Card press
ignores nested buttons, links and inputs. Clones are inert and hidden from assistive
technology. Customize all control labels, `pageLabel`, `slideLabel`, `statusLabel`,
`paginationLabel` and `accessibilityLabel`; standard ARIA naming attributes are supported.
Set `statusLabel={null}` to silence announcements.

## Layout and styling

Widths, gaps, peek, bleed and insets use CSS pixels. Responsive maps use **maximum
container widths**, not window widths: `{ base: 3, 700: 2, 400: 1 }` means one slide
up to 400px, two up to 700px, three above that. Card mode fixes the group size to one
and ignores peek/spacing. Fill height requires a bounded carousel height.

Use `style`, `trackStyle`, `slideStyle`, `paginationStyle`, `arrowsStyle` and the
matching `className`, `trackClassName`, `slideClassName`, `paginationClassName`,
`arrowsClassName` props. Consumers can override computed styles; preserve dimensions
and scrolling styles unless intentionally customizing layout.

`infinite` mounts duplicate content at the boundaries. Its final partial group keeps
empty space for missing slides so every clone page has the same width. Avoid it for slides with
uncloneable effects such as autoplaying media or independent fetches; use `loop`.

## Migration from @real-native/carousel

| Native interface                                   | Web equivalent                                |
| -------------------------------------------------- | --------------------------------------------- |
| `Carousel`, slots, navigation, callbacks and hooks | Same exported names and behavior              |
| `StyleProp<ViewStyle>`                             | React `CSSProperties` and class props         |
| Layout units in dp                                 | CSS pixels                                    |
| `Animated.Value` autoplay progress                 | `getSnapshot()` / `subscribe()` observable    |
| `ScrollView` / `FlatList`                          | Native DOM scrolling / windowed DOM content   |
| Card animated views                                | CSS 3D transforms and Pointer Events          |
| App background state                               | Document visibility                           |
| OS reduced-motion setting                          | `prefers-reduced-motion` media query          |
| `testID`                                           | `data-testid` (legacy `testID` also accepted) |
| `I18nManager`                                      | `dir="rtl"` or inherited DOM direction        |

Root test IDs also produce a `${id}-track` viewport ID. SSR imports do not access
browser globals; measurement and motion preferences initialize after hydration.
The build preserves `use client` for React Server Component consumers.

## Storybook themes and recipes

Storybook owns its demo design system in `.storybook/theme.css`: semantic color,
spacing, typography and radius tokens, with a Light/Dark toolbar selector. None of
these tokens, controls or branded assets ship in the npm package.

- **Carousel → Auto Play Timed Dots** shows a dot ring driven by the actual autoplay clock.
- **Recipes → Wrapped → Titulo** recreates the banking-app Wrapped flow with
  eight categories, segmented progress, amount privacy, replay and an SVG summary download.
  It uses local sample data, typography and geometric decoration, without external images,
  app services or React Native dependencies. Hover and focus pause autoplay, as in every carousel.

## Development

Node 22.13+ and npm are supported. Configuration extends `super-configs` for Biome,
ESLint, TypeScript, Jest, commitlint, markdownlint and semantic-release.

```sh
npm ci
npm run dev                 # Storybook, port 6006
npm run typecheck
npm run lint
npm test -- --runInBand
npm run build
npm run test:package
npm run build:storybook
npx playwright install chromium firefox webkit
npm run test:e2e
```

CI runs React 18 and 19 with their matching React DOM and TypeScript declarations.
Playwright checks Chromium, Firefox and WebKit. The release workflow is manually
triggered and repeats validation before semantic-release publishes from `main`.
Configure npm trusted publishing or `NPM_TOKEN` and repository release permissions.

MIT. Ported from [@real-native/carousel](https://github.com/ElJijuna/carousel),
by pilmee. See [LICENSE](LICENSE).
