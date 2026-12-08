import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('Coin Rush records a real gameplay event and downloads it from the Godot Manager', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 640 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const ready = page.waitForEvent('console', {
    predicate: message => message.text().includes('ProvenanceController inicializado'),
  });
  const response = await page.goto('/coin-rush/game/index.html');
  expect(response.status()).toBe(200);
  await ready;
  await page.locator('canvas').click({ position: { x: 485, y: 404 } });
  await page.keyboard.press('r');
  await page.keyboard.down('d');
  await page.waitForTimeout(570);
  await page.keyboard.up('d');
  await page.mouse.click(845, 614);
  const downloading = page.waitForEvent('download');
  await page.mouse.click(480, 455);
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
  expect(errors).toEqual([]);
});

test('Coin Rush instructions and game fit a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/coin-rush/');
  await expect(page.getByRole('heading', { name: 'Coin Rush' })).toBeVisible();
  await expect(page.getByTitle('Coin Rush and PinGODOT Manager')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
