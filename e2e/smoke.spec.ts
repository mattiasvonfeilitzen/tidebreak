/**
 * Smoke test: main menu → new game → talk to Ilse → Vågen (handheld) →
 * move → shoot → save. Screenshots go to e2e/screenshots/ for visual review.
 */
import { test, expect, type Page } from '@playwright/test';

const shot = (page: Page, name: string) => page.screenshot({ path: `e2e/screenshots/${name}.png` });

interface TbWindow {
  __tb?: { screen: string; game: { realTime: number; player: { body: { x: number; y: number; z: number } }; state: { stats: { shots: number } } } | null };
}

// CI runners render WebGL in software at a few fps: use the Low preset so the
// game advances at a usable rate (the mobile test covers Low anyway).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      const k = 'tidebreak.settings.v1';
      const cur = JSON.parse(localStorage.getItem(k) ?? '{}') as Record<string, unknown>;
      localStorage.setItem(k, JSON.stringify({ ...cur, quality: 'low' }));
    } catch {
      /* ignore */
    }
  });
});

test('boots, plays and saves', async ({ page }) => {
  // Software WebGL on CI runners is slow (a few fps); give the full flow room.
  test.setTimeout(360_000);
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
  // Character creation: move a point from Styrka to Instinkt (still 21 in total).
  await page.click('#btn-new');
  await page.fill('#new-name', 'Testdykare');
  await page.click('#cc-str-dec');
  await expect(page.locator('#btn-start')).toBeDisabled();
  await page.click('#cc-ins-inc');
  await expect(page.locator('#btn-start')).toBeEnabled();
  await shot(page, '02b-create');
  await page.click('#btn-start');
  await expect(page.locator('#hud')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => (window as unknown as TbWindow).__tb?.screen === 'playing');
  // Let a few seconds of game time pass (chunks, floaters and interactions settle).
  await page.waitForFunction(() => ((window as unknown as TbWindow).__tb?.game?.realTime ?? 0) > 3, null, { timeout: 120_000 });
  await shot(page, '03-world');

  // Talk to Ilse (she stands in front of you on the raft) and accept the dive.
  // Wait for the interaction prompt first – software-rendered CI can take a while to settle.
  try {
    await expect(page.locator('#hud .prompt')).toContainText('Ilse', { timeout: 90_000 });
  } catch (err) {
    // Diagnostics for CI-only failures.
    const info = await page.evaluate(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const tb = (window as any).__tb;
      const g = tb?.game;
      const b = g?.player.body;
      const near = g ? [...g.interactions.items.values()].map((i: { id: string; pos: { x: number; y: number; z: number }; anchor: { getWorldPosition(v: unknown): { x: number; y: number; z: number } } | null }) => {
        const p = i.anchor ? i.anchor.getWorldPosition(new (g.camera.position.constructor)()) : i.pos;
        return { id: i.id, d: Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z).toFixed(1), y: p.y.toFixed(2) };
      }).filter((x: { d: string }) => Number(x.d) < 12) : [];
      return { screen: tb?.screen, dbg: g?.debugInfo(), yaw: g?.player.yaw, pitch: g?.player.pitch, frozen: g?.player.frozen, realTime: g?.realTime, near, device: g?.input?.lastDevice, lock: !!document.pointerLockElement };
    });
    console.log('DIAG', JSON.stringify(info));
    throw err;
  }
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible({ timeout: 10_000 });
  await shot(page, '03b-dialogue');
  await page.click('#dlg-opt-0');
  await page.click('#dlg-opt-0');
  await expect(page.locator('#dialogue')).toHaveCount(0);

  // Open the handheld (Vågen), look at the inventory and the map, close it.
  await page.keyboard.press('Tab');
  await expect(page.locator('#pip')).toBeVisible();
  await page.click('#pip-tab-inventory');
  await expect(page.locator('.inv-row[data-item="w_harpoon_gun"]')).toBeVisible();
  await shot(page, '03c-pip-inventory');
  await page.click('#pip-tab-map');
  await page.waitForTimeout(200);
  await shot(page, '03d-pip-map');
  await page.click('#pip-tab-status');
  await page.click('#pip-st-perks');
  await expect(page.locator('.perk-board .perk')).toHaveCount(36);
  await shot(page, '03e-pip-perks');
  await page.keyboard.press('Tab');
  await expect(page.locator('#pip')).toHaveCount(0);

  // Move forward
  // The camera still faces whoever we talked to, so forward can be blocked by them; try other directions too.
  const pos0 = await page.evaluate(() => ({ ...(window as unknown as TbWindow).__tb!.game!.player.body }));
  let moved = 0;
  for (const key of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) {
    await page.keyboard.down(key);
    // Software-rendered CI browsers run at a few fps; the fixed-step loop caps catch-up, so hold longer.
    await page.waitForTimeout(2000);
    await page.keyboard.up(key);
    const pos1 = await page.evaluate(() => ({ ...(window as unknown as TbWindow).__tb!.game!.player.body }));
    moved = Math.hypot(pos1.x - pos0.x, pos1.z - pos0.z);
    if (moved > 1) break;
  }
  expect(moved).toBeGreaterThan(1);
  await shot(page, '04-moved');

  // Shoot the (loaded) harpoon – the canvas receives the click even without pointer lock in headless.
  await page.mouse.click(640, 360);
  await page.waitForTimeout(300);
  await shot(page, '05-shoot');
  const shots = await page.evaluate(() => (window as unknown as TbWindow).__tb!.game!.state.stats.shots);
  expect(shots).toBeGreaterThan(0);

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

test('world: Skärvan, an interior and fast travel', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await expect(page.locator('#main-menu')).toBeVisible({ timeout: 30_000 });
  await page.click('#btn-new');
  await page.click('#btn-start');
  await page.waitForFunction(() => (window as unknown as TbWindow).__tb?.screen === 'playing', null, { timeout: 60_000 });
  await page.waitForFunction(() => ((window as unknown as TbWindow).__tb?.game?.realTime ?? 0) > 2, null, { timeout: 120_000 });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g = (fn: (game: any) => unknown) => page.evaluate(`(${fn.toString()})(window.__tb.game)`);

  // Board Skärvan and drive forward.
  await g((game) => {
    game.boats.board();
    game.player.yaw = game.state.boat.yaw;
  });
  await expect(page.locator('#hud .prompt')).toContainText('kliv av');
  const start = (await g((game) => [game.state.boat.x, game.state.boat.z])) as number[];
  await page.keyboard.down('KeyW');
  await page.waitForFunction(
    ([x, z]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const s = (window as any).__tb.game.state.boat;
      return Math.hypot(s.x - x!, s.z - z!) > 2;
    },
    start,
    { timeout: 120_000 },
  );
  await page.keyboard.up('KeyW');
  await shot(page, '20-boat');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => !(window as any).__tb.game.boats.driving, null, { timeout: 30_000 }); // eslint-disable-line @typescript-eslint/no-explicit-any

  // An interior loads with its own water and exits back outside.
  await g((game) => game.enterInterior('konsum_storage'));
  await page.waitForFunction(() => !!(window as any).__tb.game.indoors && (window as any).__tb.game.modal === 'none', null, { timeout: 60_000 }); // eslint-disable-line @typescript-eslint/no-explicit-any
  await shot(page, '21-interior');
  await g((game) => game.leaveInterior());
  await page.waitForFunction(() => !(window as any).__tb.game.indoors && (window as any).__tb.game.modal === 'none', null, { timeout: 60_000 }); // eslint-disable-line @typescript-eslint/no-explicit-any

  // Fast travel from the map, aboard Skärvan (the boat comes too).
  await g((game) => {
    game.boats.board();
    game.state.world.discovered.push('djupet_rig');
    game.openPip('map');
  });
  const before = (await g((game) => [game.player.body.x, game.player.body.z])) as number[];
  await page.click('#map-world');
  await shot(page, '22-map');
  await page.click('#ft-djupet_rig');
  await page.waitForFunction(
    ([x, z]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const game = (window as any).__tb.game;
      return game.modal === 'none' && Math.hypot(game.player.body.x - x!, game.player.body.z - z!) > 300 && game.boats.driving;
    },
    before,
    { timeout: 60_000 },
  );
  await shot(page, '23-travel');
  expect(errors).toEqual([]);
});

test('debug panel and weapon wheel', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await expect(page.locator('#main-menu')).toBeVisible({ timeout: 30_000 });
  await page.click('#btn-new');
  await page.click('#btn-start');
  await page.waitForFunction(() => (window as unknown as TbWindow).__tb?.screen === 'playing', null, { timeout: 60_000 });
  await page.waitForFunction(() => ((window as unknown as TbWindow).__tb?.game?.realTime ?? 0) > 2, null, { timeout: 120_000 });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g = (fn: (game: any) => unknown) => page.evaluate(`(${fn.toString()})(window.__tb.game)`);

  await page.keyboard.press('F9');
  await expect(page.locator('#debug')).toBeVisible();
  await shot(page, '30-debug');
  await page.fill('#debug-item', 'w_smg');
  await page.click('#debug-give');
  await page.click('#debug-caps');
  await page.selectOption('#debug-quest', 'mq03_sankan');
  await page.selectOption('#debug-stage', '20');
  await page.click('#debug-stage-go');
  await page.selectOption('#debug-loc', 'rost_yard');
  await page.click('#debug-go');
  await expect(page.locator('#debug')).toHaveCount(0);
  const r = (await g((game) => ({
    smg: game.state.inventory.some((x: { id: string }) => x.id === 'w_smg'),
    caps: game.state.caps,
    stage: game.state.quests.mq03_sankan?.stage,
    far: Math.hypot(game.player.body.x + 720, game.player.body.z + 336) < 60,
  }))) as { smg: boolean; caps: number; stage: number; far: boolean };
  expect(r).toEqual({ smg: true, caps: expect.any(Number), stage: 20, far: true });
  expect(r.caps).toBeGreaterThanOrEqual(1000);

  // The weapon wheel picks the SMG the panel just gave.
  await page.keyboard.press('KeyZ');
  await expect(page.locator('#weapon-wheel')).toBeVisible();
  await shot(page, '31-weapon-wheel');
  await page.click('#wheel-w_smg');
  await expect(page.locator('#weapon-wheel')).toHaveCount(0);
  expect(await g((game) => game.state.equipped.weapon)).toBe('w_smg');
  expect(errors).toEqual([]);
});
