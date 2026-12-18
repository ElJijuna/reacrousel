import { expect, test } from '@playwright/test';

test('Wrapped completes a category, downloads its card and can restart', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/iframe.html?id=recipes-wrapped--year-in-review&viewMode=story');
  const deck = page.getByRole('region', { name: 'Titulo: tu año en rubros' });
  await expect(deck).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tu año en rubros.' })).toBeVisible();
  await page.waitForTimeout(900);
  await page.screenshot({ path: testInfo.outputPath('wrapped-desktop.png') });
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('button', { name: 'Siguiente historia' })).toBeDisabled();
  await page.getByRole('button', { name: 'Restaurantes', exact: true }).click();
  await expect(page.getByRole('button', { name: 'El resultado', exact: true })).toHaveAttribute(
    'aria-current',
    'step',
  );
  await page.getByRole('button', { name: 'El ranking', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tu gasto, por rubro.' })).toBeInViewport();
  await page.getByRole('button', { name: 'Tu mes', exact: true }).click();
  await page.getByRole('button', { name: 'Mostrar monto' }).click();
  await expect(page.getByRole('button', { name: 'Ocultar monto' })).toContainText('S/ 18,240');
  await page.getByRole('button', { name: 'Tu perfil', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Paladar viajero' })).toBeInViewport();
  await page.getByRole('button', { name: 'Para compartir', exact: true }).click();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar mi resumen' }).click();
  expect((await downloading).suggestedFilename()).toBe('wrapped-2026-restaurants.svg');
  await page.getByRole('button', { name: 'Elegir otro rubro' }).click();
  await expect(page.getByRole('button', { name: 'Restaurantes', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Viajes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Viajes en tu año…' })).toBeInViewport();
  await page.getByRole('button', { name: 'Cerrar resumen' }).click();
  await expect(deck).not.toBeVisible();
  await page.getByRole('button', { name: 'Volver a empezar' }).click();
  await expect(deck).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tu año', exact: true })).toHaveAttribute(
    'aria-current',
    'step',
  );
});

test('Wrapped fits mobile and supports the Storybook dark theme', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto(
    '/iframe.html?id=recipes-wrapped--year-in-review&viewMode=story&globals=demoTheme:dark',
  );
  await expect(page.locator('.sb-demo')).toHaveAttribute('data-demo-theme', 'dark');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByRole('button', { name: 'Entretenimiento', exact: true })).toBeInViewport();
  await page.waitForTimeout(900);
  await page.screenshot({ path: testInfo.outputPath('wrapped-mobile-menu.png') });
  await page.getByRole('button', { name: 'Compras', exact: true }).click();
  await page.getByRole('button', { name: 'Para compartir', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Descargar mi resumen' })).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Elegir otro rubro' })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.waitForTimeout(900);
  await page.screenshot({ path: testInfo.outputPath('wrapped-mobile-share.png') });
});

test('timed dots use the carousel clock and retain progress while paused', async ({ page }) => {
  await page.goto('/iframe.html?id=carousel--auto-play-timed-dots&viewMode=story');
  const selected = page.locator('.sb-dot--timed[aria-current]');
  await expect
    .poll(async () => Number(await selected.getAttribute('data-progress')))
    .toBeGreaterThan(0.1);
  await page.getByRole('button', { name: 'Pause automatic rotation' }).click();
  const paused = await selected.getAttribute('data-progress');
  await page.waitForTimeout(250);
  await expect(selected).toHaveAttribute('data-progress', paused!);
  await page.getByRole('button', { name: 'Resume automatic rotation' }).click();
  await page.getByRole('button', { name: 'Pause automatic rotation' }).blur();
  await page.mouse.move(0, 0);
  await expect
    .poll(async () => Number(await selected.getAttribute('data-progress')))
    .toBeGreaterThan(Number(paused));
});
