import type { Preview } from '@storybook/react';

const preview: Preview = {
  parameters: { layout: 'padded', a11y: { test: 'error' } },
  tags: ['autodocs'],
};
export default preview;
