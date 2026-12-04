/**
 * Placement sweep (opt-in, ~3 min): visits every place a story placement
 * points at and checks that each NPC, object, note and item gets a spot to
 * stand on (or a pontoon in open water). Run after editing src/data/story/*:
 *   SWEEP=1 npm run e2e -- placements
 */
import { test, expect } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-explicit-any -- drives the game's internals from the page */
test.skip(!process.env.SWEEP, 'set SWEEP=1 to run the placement sweep');

test('every story placement finds a spot', async ({ page }) => {
  test.setTimeout(900_000);
  await page.goto('./');
  await expect(page.locator('#main-menu')).toBeVisible({ timeout: 30_000 });
  await page.click('text=Nytt spel');
  await page.click('#btn-start');
  await expect(page.locator('#hud')).toBeVisible({ timeout: 60_000 });

  const groups = await page.evaluate(() => {
    const g = (window as any).__tb.game;
    const m: Record<string, string[]> = {};
    for (const p of g.placements.list()) if (!p.at.startsWith('$') && p.kind !== 'enemy') (m[p.at] ??= []).push(p.id);
    return m;
  });
  const bad: string[] = [];
  for (const [at, ids] of Object.entries(groups)) {
    await page.evaluate(async (at) => {
      const g = (window as any).__tb.game;
      g.state.player.hp = 5000;
      if (g.state.world.interior) await g.leaveInterior();
      const p = g.resolvePos(at);
      if (p) g.player.setPosition(p[0], p[1] + 30, p[2]);
      else await g.enterInterior(at);
    }, at);
    await page.waitForTimeout(2500);
    bad.push(
      ...(await page.evaluate(
        ([at, ids]) => {
          const g = (window as any).__tb.game;
          const pl = g.placements;
          return ids
            .filter((id: string) => {
              const d = pl.get(id);
              if (pl.spot(d, at)) return false;
              if (g.state.world.interior) return true;
              const r = pl.pontoon(d, at);
              if (r) pl.dropRaft(r);
              return !r;
            })
            .map((id: string) => `${at}: ${id}`);
        },
        [at, ids] as const,
      )),
    );
  }
  expect(bad).toEqual([]);
});
