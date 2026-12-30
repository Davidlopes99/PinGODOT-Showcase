import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('Coin Rush loads on demand, records a real gameplay event and downloads it from the Godot Manager', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 980 });
  const errors = [];
  const wasmRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (req.url().includes('.wasm')) wasmRequests.push(req.url()); });

  const response = await page.goto('coin-rush/?lang=pt');
  expect(response.status()).toBe(200);
  await expect(page.locator('#launch-panel')).toBeVisible();
  expect(wasmRequests).toHaveLength(0);

  await page.getByRole('button', { name: 'Iniciar Coin Rush' }).click();
  await expect(page.locator('#runtime')).toHaveAttribute('data-state', 'ready', { timeout: 50_000 });
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#runtime-toolbar')).toBeVisible();
  expect(wasmRequests.length).toBeGreaterThan(0);

  const canvas = page.frameLocator('iframe').locator('canvas');
  await canvas.click({ position: { x: 543, y: 497 } });
  await page.keyboard.press('r');
  await page.keyboard.down('d');
  await page.waitForTimeout(570);
  await page.keyboard.up('d');
  await canvas.click({ position: { x: 150, y: 892 } });
  await expect(page.locator('.runtime')).toHaveAttribute('data-view', 'graph');
  await canvas.click({ position: { x: 217, y: 892 } });
  await expect(page.locator('.runtime')).toHaveAttribute('data-view', 'statistics');
  await page.keyboard.press('r');
  const downloading = page.waitForEvent('download');
  await canvas.click({ position: { x: 60, y: 855 } });
  const download = await downloading;
  const trace = JSON.parse(await readFile(await download.path(), 'utf8'));
  const collected = trace.vertices.find(vertex =>
    vertex.attributes.some(({ name, value }) => name === 'signal' && value === 'coin_collected')
  );
  expect(trace.metadata.format).toBe('PinGODOT');
  expect(collected?.attributes).toContainEqual({ name: 'argument_1', value: '80' });
  expect(trace.edges).toEqual(expect.arrayContaining([
    expect.objectContaining({ source: collected.id, relation: 'WasAssociatedWith' }),
  ]));
  await canvas.click({ position: { x: 168, y: 855 } });
  const afterReset = page.waitForEvent('download');
  await canvas.click({ position: { x: 60, y: 855 } });
  const resetTrace = JSON.parse(await readFile(await (await afterReset).path(), 'utf8'));
  const resetEvents = resetTrace.vertices.filter(vertex => vertex.attributes.some(({ name }) => name === 'signal'));
  // Hazards keep moving while the Manager has focus. New events may arrive after reset.
  expect(resetEvents.every(vertex => Number(vertex.date) > Number(collected.date))).toBe(true);
  expect(errors).toEqual([]);
});

test('Coin Rush launcher and instructions fit a narrow viewport without auto-loading WASM', async ({ page }) => {
  const wasmRequests = [];
  page.on('request', req => { if (req.url().includes('.wasm')) wasmRequests.push(req.url()); });
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('coin-rush/');
  await expect(page.getByRole('heading', { name: 'Coin Rush' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Launch Coin Rush' })).toBeVisible();
  expect(wasmRequests).toHaveLength(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('link', { name: 'Português' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('button', { name: 'Iniciar Coin Rush' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
