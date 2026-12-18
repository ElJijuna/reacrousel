import { TextDecoder, TextEncoder } from 'node:util';

Object.assign(globalThis, { TextEncoder, TextDecoder });

import '@testing-library/jest-dom';

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(() => ({
    matches: false,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  })),
});
class MockResizeObserver {
  observe = jest.fn();
  unobserve = jest.fn();
  disconnect = jest.fn();
}
global.ResizeObserver = MockResizeObserver;
Object.defineProperty(HTMLElement.prototype, 'getBoundingClientRect', {
  value() {
    return {
      width: 600,
      height: 240,
      top: 0,
      left: 0,
      bottom: 240,
      right: 600,
      x: 0,
      y: 0,
      toJSON() {
        return {};
      },
    };
  },
});
Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
  value(options: ScrollToOptions) {
    this.scrollLeft = options.left ?? 0;
  },
});
