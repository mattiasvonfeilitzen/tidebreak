/**
 * Smoke test: main menu → new game → world → move → shoot → save.
 * Screenshots go to e2e/screenshots/ for visual review.
 * (The handheld "Vågen" step is added when the handheld exists, phase 1.)
 */
import { test, expect, type Page } from '@playwright/test';

const shot = (page: Page, name: string) => page.screenshot({ path: `e2e/screenshots/${name}.png` });

interface TbWindow {
  __tb?: { screen: string; game: { player: { body: { x: number; y: number; z: number } }; state: { stats: { shots: number } } } | null };
}

test('boots, plays and saves', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await page.goto('./');
  await expect(page.locator('#main-menu')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  await shot(page, '01-main-menu');

  // Settings screen opens and closes
  await page.click('#btn-settings');
  await expect(page.locator('#settings-screen')).toBeVisible();
  await shot(page, '02-settings');
  await page.click('#btn-settings-back');

  // New game
  await page.click('#btn-new');
  await page.fill('#new-name', 'Testdykare');
  await page.click('#btn-start');
  await expect(page.locator('#hud')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => (window as unknown as TbWindow).__tb?.screen === 'playing');
  await page.waitForTimeout(800);
  await shot(page, '03-world');

  // Move forward
  const pos0 = await page.evaluate(() => ({ ...(window as unknown as TbWindow).__tb!.game!.player.body }));
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(900);
  await page.keyboard.up('KeyW');
  const pos1 = await page.evaluate(() => ({ ...(window as unknown as TbWindow).__tb!.game!.player.body }));
  expect(Math.hypot(pos1.x - pos0.x, pos1.z - pos0.z)).toBeGreaterThan(1);
  await shot(page, '04-moved');

  // Shoot (left mouse) – the canvas receives the click even without pointer lock in headless.
  await page.mouse.click(640, 360);
  await page.waitForTimeout(300);
  await shot(page, '05-shoot');

  // Save via pause menu
  await page.keyboard.press('Escape');
  await expect(page.locator('#pause-menu')).toBeVisible();
  await page.click('#btn-save');
  await expect(page.locator('#slots-screen')).toBeVisible();
  await page.locator('#slots-screen .slot .btn.primary').first().click();
  await expect(page.locator('.toast.good')).toBeVisible();
  await shot(page, '06-saved');

  expect(errors.filter((e) => !/pointer ?lock/i.test(e))).toEqual([]);
});

test('touch layout renders on a 20:9 phone', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto('./');
  await expect(page.locator('#main-menu')).toBeVisible({ timeout: 30_000 });
  await shot(page, '10-mobile-menu');
  await page.tap('#btn-new');
  await page.tap('#btn-start');
  await page.waitForFunction(() => (window as unknown as TbWindow).__tb?.screen === 'playing', null, { timeout: 30_000 });
  // First touch switches the device to touch and shows the controls.
  await page.touchscreen.tap(400, 180);
  await page.waitForTimeout(600);
  await expect(page.locator('.touch-layer')).toBeVisible();
  await shot(page, '11-mobile-touch-20x9');
  await page.setViewportSize({ width: 640, height: 360 });
  await page.waitForTimeout(300);
  await shot(page, '12-mobile-touch-16x9');
  await ctx.close();
});
