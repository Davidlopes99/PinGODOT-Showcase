import { test, expect } from '@playwright/test';
import { stressFixture } from './fixture.mjs';

const upload = (page, name, text) => page.locator('#import-file').setInputFiles({
  name, mimeType:'application/json', buffer:Buffer.from(text)
});

for (const [width,height,colorScheme] of [[1440,980,'light'],[390,844,'dark'],[320,720,'light'],[1280,900,'dark']]) {
  test('explorer at ' + width + ' pixels in ' + colorScheme, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.setViewportSize({ width,height });
    await page.emulateMedia({ colorScheme });
    await page.goto('./');
    await expect(page.locator('#status')).toHaveText('3 vertices · 2 relationships');
    await page.getByLabel('Trace source').selectOption('round-trace.json');
    await expect(page.locator('#status')).toHaveText('21 vertices · 20 relationships');
    await page.getByRole('button',{ name:'Previous event' }).click();
    await expect(page.locator('#time-summary')).toContainText('Event 20 of 21');
    await page.getByRole('button',{ name:'Next event' }).click();
    await expect(page.locator('#time-summary')).toContainText('Event 21 of 21');
    await page.getByLabel('Filter by label, type, or ID').fill('game won');
    await page.locator('#vertices button').first().click();
    await expect(page.locator('#details')).toContainText('game won emitted');
    await page.locator('#details .relation-list button').first().click();
    await expect(page.locator('#details')).toContainText('Relationship details');
    await expect(page.locator('#details')).toContainText('WasAssociatedWith');
    await page.getByRole('button',{ name:'Inspect Main',exact:true }).click();
    await expect(page.locator('#details h4').first()).toHaveText('Main');
    const graph = page.locator('#graph');
    const initial = await graph.screenshot();
    const zoom = await page.locator('#zoom-level').textContent();
    await page.getByRole('button',{ name:'Zoom in' }).click();
    await expect(page.locator('#zoom-level')).not.toHaveText(zoom);
    const zoomed = await graph.screenshot();
    expect(zoomed.equals(initial)).toBe(false);
    await graph.focus();
    await page.keyboard.press('ArrowLeft');
    expect((await graph.screenshot()).equals(zoomed)).toBe(false);
    await graph.scrollIntoViewIfNeeded();
    const box = await graph.boundingBox();
    const beforeDrag = await graph.screenshot();
    await page.mouse.move(box.x+40, box.y+70);
    await page.mouse.down();
    await page.mouse.move(box.x+95, box.y+92,{steps:5});
    await page.mouse.up();
    expect((await graph.screenshot()).equals(beforeDrag)).toBe(false);
    await page.getByRole('button',{ name:'Fit',exact:true }).click();
    await graph.click({ position:{ x:box.width/2, y:box.height/2 } });
    await expect(page.locator('#details h4').first()).toHaveText('Main');
    await expect(page.locator('#download')).toHaveAttribute('download','round-trace.json');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(errors).toEqual([]);
  });
}

test('imports valid larger graphs and preserves the active trace after an invalid file', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#status')).toContainText('3 vertices');
  await upload(page,'synthetic-test.json',stressFixture(1000,4000));
  await expect(page.locator('#status')).toHaveText('1000 vertices · 4000 relationships');
  await expect(page.locator('#vertices li')).toHaveCount(60);
  await page.getByRole('button',{name:'Show more',exact:true}).click();
  await expect(page.locator('#vertices li')).toHaveCount(120);
  await page.getByLabel('Filter by label, type, or ID').fill('v993');
  await page.locator('#vertices button').first().click();
  await expect(page.locator('#details')).toContainText('Test event 993');
  await upload(page,'invalid.json','{invalid');
  await expect(page.locator('#notice')).toContainText('valid JSON');
  await expect(page.locator('#status')).toContainText('1000 vertices');
});

test('a keyboard-driven coin collection reaches the explorer from actual Godot', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('./');
  await page.getByRole('button',{name:'Load game'}).click();
  const inspect = page.getByRole('button',{name:'Inspect live trace'});
  await expect(inspect).toBeEnabled({timeout:45_000});
  const game = page.frameLocator('#game-frame iframe');
  await game.locator('canvas').click({position:{x:70,y:80}});
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(2750);
  await page.keyboard.up('ArrowRight');
  await inspect.click();
  await page.getByLabel('Filter by label, type, or ID').fill('coin collected');
  await expect(page.locator('#vertices button')).not.toHaveCount(0);
  await page.locator('#vertices button').first().click();
  await expect(page.locator('#details')).toContainText('coin_collected');
  expect(errors).toEqual([]);
});

test('mobile touch drives the Godot sample and produces a real coin event', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
  try {
    const page = await context.newPage();
    await page.goto('./');
    await expect(page.locator('#status')).toContainText('3 vertices');
    const graph = page.locator('#graph');
    await graph.scrollIntoViewIfNeeded();
    const graphBox = await graph.boundingBox();
    const touch = await context.newCDPSession(page);
    const midX = Math.round(graphBox.x + graphBox.width / 2);
    const midY = Math.round(graphBox.y + graphBox.height / 2);
    const zoom = await page.locator('#zoom-level').textContent();
    await touch.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[
      {x:midX-32,y:midY,id:1}, {x:midX+32,y:midY,id:2}
    ] });
    await touch.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[
      {x:midX-66,y:midY,id:1}, {x:midX+66,y:midY,id:2}
    ] });
    await touch.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
    await expect(page.locator('#zoom-level')).not.toHaveText(zoom);
    await page.getByRole('button',{name:'Load game'}).tap();
    const inspect = page.getByRole('button',{name:'Inspect live trace'});
    await expect(inspect).toBeEnabled({timeout:45_000});
    const canvas = page.frameLocator('#game-frame iframe').locator('canvas');
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    await touch.send('Input.dispatchTouchEvent', {
      type:'touchStart', touchPoints:[{ x:Math.round(box.x+box.width*.8), y:Math.round(box.y+box.height*.535), id:1 }]
    });
    await page.waitForTimeout(2900);
    await touch.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
    await inspect.tap();
    await page.getByLabel('Filter by label, type, or ID').fill('coin collected');
    await expect(page.locator('#vertices button')).not.toHaveCount(0);
  } finally {
    await context.close();
  }
});
