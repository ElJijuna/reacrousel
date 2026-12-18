import type { Preview } from '@storybook/react';
import { createElement } from 'react';
import './theme.css';

const preview: Preview = {
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
  globalTypes: {
    demoTheme: {
      description: 'Consumer demo theme (Storybook only)',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
  },
  initialGlobals: { demoTheme: 'light' },
  decorators: [
    (Story, context) =>
      createElement(
        'div',
        { className: 'sb-demo', 'data-demo-theme': context.globals.demoTheme },
        createElement(Story),
      ),
  ],
  tags: ['autodocs'],
};
export default preview;
