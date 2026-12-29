import { test, expect } from '@playwright/test';

test.describe('Stage 5 regression checks', () => {
  test('bilingual PT/EN toggle works on root page and preserves scientific links', async ({ page }) => {
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#research')).toContainText('SBGames 2026');
    await expect(page.locator('#research')).toContainText('10.5753/sbgames.2026.25552');
    await expect(page.locator('#research')).toContainText('gems-uff/ping#6');
    await expect(page.locator('#research')).toContainText('PIBIC/CNPq');

    await page.locator('#lang-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.locator('#explorer-title')).toHaveText('Explorador de grafos');
    await expect(page.locator('#status')).toHaveText('3 vértices · 2 relações');
    await expect(page.locator('#research-title')).toContainText('Pesquisa, arquitetura');
    await expect(page.locator('a[data-coin-rush-link]').first()).toHaveAttribute('href', 'coin-rush/?lang=pt');

    // Reload persists PT via URL/localStorage
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.locator('#status')).toHaveText('3 vértices · 2 relações');

    // Switch back to EN cleanly
    await page.locator('#lang-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#status')).toHaveText('3 vertices · 2 relationships');
    expect(errors).toEqual([]);
  });

  test('graph explorer preserves user zoom and pan position across viewport resizes', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('./');
    await expect(page.locator('#status')).toHaveText('3 vertices · 2 relationships');
    await page.getByLabel('Trace source').selectOption('round-trace.json');
    await expect(page.locator('#status')).toHaveText('21 vertices · 20 relationships');

    const initialView = await page.evaluate(() => document.getElementById('graph').__pingodotView());
    expect(initialView.userTransformed).toBe(false);

    // User zooms in twice and pans via keyboard
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    const canvas = page.locator('#graph');
    await canvas.focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(100);

    const beforeResize = await page.evaluate(() => document.getElementById('graph').__pingodotView());
    expect(beforeResize.userTransformed).toBe(true);
    expect(beforeResize.scale).toBeGreaterThan(initialView.scale);

    // Resize viewport — user zoom level must remain intact and center stays aligned
    await page.setViewportSize({ width: 960, height: 780 });
    await page.waitForTimeout(200);
    const afterResize = await page.evaluate(() => document.getElementById('graph').__pingodotView());
    expect(afterResize.userTransformed).toBe(true);
    expect(afterResize.scale).toBeCloseTo(beforeResize.scale, 4);

    // Pressing Home or clicking Fit resets back to auto-fit
    await page.getByRole('button', { name: 'Fit', exact: true }).click();
    const afterFit = await page.evaluate(() => document.getElementById('graph').__pingodotView());
    expect(afterFit.userTransformed).toBe(false);
  });

  test('WebGL 2 fallback activates on Coin Rush and root sample when WebGL 2 is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === 'webgl2') return null;
        return orig.call(this, type, ...args);
      };
    });

    const wasmRequests = [];
    page.on('request', req => { if (req.url().includes('.wasm')) wasmRequests.push(req.url()); });

    await page.goto('coin-rush/?lang=pt');
    await expect(page.locator('#fallback-panel')).toBeVisible();
    await expect(page.locator('#launch-panel')).toBeHidden();
    await expect(page.locator('#fallback-reason')).toContainText('WebGL 2');
    expect(wasmRequests).toHaveLength(0);

    // Clicking the fallback CTA opens the zero-WebGL Trace Explorer in Portuguese
    await page.locator('#fallback-explorer').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.locator('#status')).toHaveText('3 vértices · 2 relações');

    // Root live sample also guards cleanly against missing WebGL 2
    await page.locator('#start-game').click();
    await expect(page.locator('#game-status')).toContainText('WebGL 2');
    await expect(page.locator('#game-frame iframe')).toHaveCount(0);
  });

  test('Coin Rush surfaces timeout/load failure clearly and recovers on retry', async ({ page }) => {
    let blockWasm = true;
    await page.route('**/coin-rush/game/index.wasm', route => {
      if (blockWasm) return route.abort('failed');
      return route.continue();
    });

    await page.goto('coin-rush/?lang=en&timeout=3500');
    await expect(page.locator('#launch-panel')).toBeVisible();
    await page.getByRole('button', { name: 'Launch Coin Rush' }).click();

    // Error alert appears with Retry button
    await expect(page.locator('#error-panel')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();

    // Unblock WASM and retry -> loads real Godot successfully!
    blockWasm = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('#runtime')).toHaveAttribute('data-state', 'ready', { timeout: 50_000 });
    await expect(page.locator('#error-panel')).toBeHidden();
    await expect(page.locator('#runtime-toolbar')).toBeVisible();
  });

  for (const width of [320, 390, 768, 1280, 1440, 1920]) {
    test(`zero horizontal overflow at ${width}px on root and coin-rush (PT & EN)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ['./?lang=en', './?lang=pt', 'coin-rush/?lang=en', 'coin-rush/?lang=pt']) {
        await page.goto(path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `Overflow on ${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }
});
