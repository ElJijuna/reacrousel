import { createEslintConfig } from 'super-configs/eslint';
export default createEslintConfig({
  react: true,
  language: 'ts',
  testFramework: 'jest',
  ignores: [
    'dist/**',
    'coverage/**',
    'storybook-static/**',
    'test-results/**',
    'playwright-report/**',
    '*.config.*',
    '.storybook/**',
    'scripts/**',
  ],
});
