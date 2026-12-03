# PROGRESS – TIDEBREAK: 2189

**Spela:** https://mattiasvonfeilitzen.github.io/tidebreak/ (publiceras från `main` via GitHub Actions)

Läs också `DECISIONS.md` och `docs/GAME_DESIGN.md` (originaluppdraget).

## Status per fas

| Fas | Status |
|-----|--------|
| 0 – Grund | ✅ Klar |
| 1 – Vertikal skiva | ⏳ Nästa |
| 2 – RPG-system | ☐ |
| 3 – Värld | ☐ |
| 4 – Innehåll | ☐ |
| 5 – Bosättningar | ☐ |
| 6 – Polish | ☐ |
| 7 – Leverans | ☐ |

## Fas 0 – klart
- Vite + TypeScript (strict) + Three.js, ESLint (typescript-eslint), Vitest, Playwright.
- PWA: `manifest.webmanifest` (fullscreen, landscape), egengenererad service worker med precache (offline), procedurella ikoner.
- Spelloop med fast steg + `timeScale` (`core/Loop.ts`), enkel ECS, EventBus, objektpool, seedad RNG.
- Renderare med Låg/Medel/Hög (`render/Renderer.ts`), procedurell himmel (sol, dis, stjärnor), vattenshader med vågor/fresnel/skum/undervattensvy, dygnsljus och stormblandning (`render/Environment.ts`), procedurella canvas-texturer.
- Inmatning: tangentbord, mus med Pointer Lock, touch (flytande joystick, dra-för-att-sikta, 11 knappar som kan flyttas och storleksändras), gamepad (Gamepad API).
- Kollision (AABB-spatial hash, karaktärsförflyttning med trappsteg, raycast) och förstapersonsrörelse: gå, springa, huka, hoppa (coyote time + buffert), vada, simma, dyka.
- Tidvatten och klocka (`game/time.ts`) med tidvattentabell.
- Tillstånd (`state/GameState.ts`), sparsystem i IndexedDB med flera platser, export/import av JSON, versionsnummer och migrering.
- i18n (`src/i18n/sv.ts`, `en.ts`) med typade nycklar.
- UI: huvudmeny, nytt spel (enkel), ladda/spara-platser, inställningar (grafik, ljud, kontroller, spel, tillgänglighet inkl. textstorlek och färgblindläge), laddningsskärm med tips, pausmeny, toast-notiser.
- GitHub Actions: `ci.yml` (lint, test, build, Playwright) och `deploy.yml` (GitHub Pages från `main`).
- Tester: 29 enhetstester (kärna, sparning/migrering, i18n, fysik, tidvatten). Playwright-röktest (meny → nytt spel → rörelse → skott → spara, plus mobil 20:9/16:9-layout).

## Återstår (nästa steg)
- Fas 1: riktig zon (Kransjön), vapen, fiender, loot/förråd, HUD, handdatorn Vågen, prologen, Takbyn + byggläge, ljud.
- Röktestet öppnar ännu inte handdatorn (finns från fas 1).

## Kända buggar / begränsningar
- Testarenan i fas 0 är en platshållare som ersätts av Kransjön i fas 1.
- iOS Safari saknar Fullscreen API för element och orienteringslås – spelet fungerar i fönsterläge där.
