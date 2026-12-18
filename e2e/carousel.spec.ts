import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

async function open(page: Page, story: string) {
  await page.goto(`/iframe.html?id=carousel--${story}&viewMode=story`);
  await expect(page.getByRole('region', { name: 'Carousel' })).toBeVisible();
}
const current = (page: Page, number: number) =>
  expect(page.getByRole('button', { name: `Page ${number}`, exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  );
test('mouse drag, keyboard and native scroll settle on a page', async ({ page }) => {
  await open(page, 'basic');
  const track = page.locator('[tabindex="0"]');
  await track.focus();
  await page.keyboard.press('ArrowRight');
  await current(page, 2);
  await expect
    .poll(() => track.evaluate((element) => Math.round(element.scrollLeft - element.clientWidth)))
    .toBe(0);
  const box = (await track.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.8, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.1, box.y + 100, { steps: 15 });
  await page.mouse.up();
  await current(page, 3);
  await page.waitForTimeout(500);
  await track.evaluate((element) => {
    element.scrollLeft = 0;
  });
  await current(page, 1);
});
test('infinite crosses both boundaries and reanchors', async ({ page }) => {
  await open(page, 'rtl');
  await page.getByRole('button', { name: 'Previous slide' }).click();
  await current(page, 7);
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: 'Next slide' }).click();
  await current(page, 1);
  await page.waitForTimeout(900);
  const offset = await page
    .locator('[tabindex="0"]')
    .evaluate((element) => Math.abs(element.scrollLeft));
  expect(offset).toBeGreaterThan(0);
});
test('responsive container updates page count', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  await open(page, 'responsive');
  await expect(page.getByRole('button', { name: /^Page \d+$/ })).toHaveCount(3);
  await page.setViewportSize({ width: 390, height: 700 });
  await expect(page.getByRole('button', { name: /^Page \d+$/ })).toHaveCount(7);
});
test('card press flips and nested controls retain clicks', async ({ page }) => {
  await open(page, 'card-press');
  await page.getByText('Front — click to flip').click();
  await expect(page.getByText('Back — click to flip')).toBeVisible();
  await page.waitForTimeout(500);
  await page.getByText('Back — click to flip').click();
  await expect(page.getByText('Front — click to flip')).toBeVisible();
  await open(page, 'interactive-content');
  await page.getByRole('textbox').fill('Still front');
  await page.getByRole('button', { name: 'Nested action' }).click();
  await expect(page.getByRole('textbox')).toHaveValue('Still front');
});
test('reduced motion disables automatic rotation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'auto-play');
  await page.waitForTimeout(3000);
  await current(page, 1);
  await page.getByRole('button', { name: 'Next slide' }).click();
  await current(page, 2);
});
test('virtual data mounts only nearby content', async ({ page }) => {
  await open(page, 'virtualized');
  await expect(page.getByRole('heading')).toHaveCount(3);
  await page.locator('[tabindex="0"]').focus();
  await page.keyboard.press('End');
  await expect(page.getByRole('heading', { name: 'Slide 1000', exact: true })).toBeInViewport();
  expect(await page.getByRole('heading').count()).toBeLessThan(10);
});
test('touch swipe navigates without blocking vertical intent', async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 700 },
  });
  const page = await context.newPage();
  await open(page, 'card-swipe');
  const track = page.locator('[tabindex="0"]');
  await track.dispatchEvent('pointerdown', {
    pointerId: 1,
    pointerType: 'touch',
    button: 0,
    clientX: 320,
    clientY: 100,
  });
  await track.dispatchEvent('pointermove', {
    pointerId: 1,
    pointerType: 'touch',
    clientX: 80,
    clientY: 105,
  });
  await track.dispatchEvent('pointerup', {
    pointerId: 1,
    pointerType: 'touch',
    clientX: 80,
    clientY: 105,
  });
  await current(page, 2);
  await context.close();
});
test('a programmatic transition emits one snap pair and one change', async ({ page }) => {
  await open(page, 'events');
  await page.getByRole('button', { name: 'Next slide' }).click();
  await expect(page.getByRole('status', { name: 'Event counts' })).toHaveText('1:1:1');
  await page.waitForTimeout(300);
  await expect(page.getByRole('status', { name: 'Event counts' })).toHaveText('1:1:1');
});
test('partial infinite groups reanchor to the same content', async ({ page }) => {
  await open(page, 'infinite');
  const track = page.locator('[tabindex="0"]');
  await page.getByRole('button', { name: 'Previous slide' }).click();
  await current(page, 4);
  await page.waitForTimeout(900);
  const visible = await track.evaluate((element) => {
    const viewport = element.getBoundingClientRect();
    return Array.from(element.querySelectorAll('[aria-roledescription="slide"]'))
      .filter((slide) => {
        const box = slide.getBoundingClientRect();
        return box.left >= viewport.left && box.right <= viewport.right;
      })
      .map((slide) => slide.querySelector('h2')?.textContent);
  });
  expect(visible).toContain('Slide 7');
  await page.getByRole('button', { name: 'Next slide' }).click();
  await current(page, 1);
  await page.waitForTimeout(900);
  await expect(page.getByRole('heading', { name: 'Slide 1', exact: true })).toBeVisible();
});
test('fill height keeps the viewport and pagination inside the bounded root', async ({
  page,
}, testInfo) => {
  await open(page, 'fill-height');
  const root = page.getByRole('region', { name: 'Carousel' });
  const rootBox = (await root.boundingBox())!;
  const trackBox = (await page.locator('[tabindex="0"]').boundingBox())!;
  const paginationBox = (await page.getByRole('group', { name: 'Carousel pages' }).boundingBox())!;
  expect(Math.round(rootBox.height)).toBe(320);
  expect(trackBox.height).toBeGreaterThan(200);
  expect(paginationBox.y + paginationBox.height).toBeLessThanOrEqual(
    rootBox.y + rootBox.height + 1,
  );
  await page.screenshot({ path: testInfo.outputPath('fill-height.png') });
});
