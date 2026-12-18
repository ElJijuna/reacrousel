import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

for (const name of ['reacrousel.js', 'reacrousel.cjs']) {
  const source = await readFile(new URL(`../dist/${name}`, import.meta.url), 'utf8');
  assert.match(source, /^["']use client["'];/);
  assert.doesNotMatch(source, /react-native/);
  assert.doesNotMatch(
    source,
    /--sb-|--wrapped-|sb-demo|Titulo/,
    'Storybook theme must stay out of the package',
  );
}
const esm = await import('../dist/reacrousel.js');
const cjs = createRequire(import.meta.url)('../dist/reacrousel.cjs');
for (const key of [
  'Carousel',
  'DefaultDot',
  'useCarousel',
  'useCarouselOptional',
  'useCarouselSlide',
]) {
  assert.ok(esm[key], `Missing ESM export ${key}`);
  assert.ok(cjs[key], `Missing CommonJS export ${key}`);
}
await readFile(new URL('../dist/index.d.ts', import.meta.url));
const css = await readFile(new URL('../dist/style.css', import.meta.url), 'utf8');
assert.doesNotMatch(css, /--sb-|--wrapped-|sb-demo/);
console.log('ESM, CommonJS, declarations, CSS and client directives verified');
