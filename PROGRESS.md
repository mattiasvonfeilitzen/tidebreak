# PROGRESS – TIDEBREAK: 2189

**Spela:** https://mattiasvonfeilitzen.github.io/tidebreak/ (publiceras från `main` via GitHub Actions)

Läs också `DECISIONS.md` och `docs/GAME_DESIGN.md` (originaluppdraget).

## Status per fas

| Fas | Status |
|-----|--------|
| 0 – Grund | ✅ Klar |
| 1 – Vertikal skiva | ✅ Spelbar |
| 2 – RPG-system | ⏳ Nästa |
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

## Fas 1 – klart (vertikal skiva)
- **Kransjön** genereras deterministiskt (kvarter på 44 m-rutnät, 64 m-chunkar med full/LOD-ring) med 6 platser: Familjeflotten, Bussvraket, Takbyn, Rostkrokens utkik, Sjunkna Konsum m.fl. Flytande prefabs (flotten) följer tidvattnet; spelaren åker med.
- **Rörelse:** gå/springa/huka/hoppa, klättra upp på kanter (mantle), simma, dyka med syre (45 s + 5 s/Uthållighet), drunkning, giftvatten, fallskada, fotstegsljud per underlag.
- **3 vapen:** rörpistol (hitscan), harpungevär (projektil som fastnar), båtshake (närstrid) + nävar. Rekyl, sikte (ADS), svaj, mynningsflamma, träffeffekter (gnistor/damm/ichor/stänk), kroppsdelsträffar, träffmarkör, kameraskak, ljud.
- **3 fiendetyper med AI:** lerkrabba (bakhåll under vatten, närstrid), plundrare (eldskurar, sidsteg, koppel till sitt område), spaningsdrönare (cirklar, energiskott). Tillstånd: vila/bakhåll/larm/strid/sök/fly; syn­kon med siktlinje, hörsel (buller från skott/steg), larm sprids inom fraktionen.
- **Loot och förråd:** containrar och lik med seedad loot, vikt/belastning, skrota till komponenter, snabbplatser.
- **HUD:** HP/gift/O₂/XP, djup, vapen + ammo, fokusmätare, kompass med markörer, klocka + tidvatten, uppdragsspårare, fiendemätare, upptäcktsindikator, skadeindikatorer, låg-HP-vinjett.
- **Vågen (handdatorn):** status, förråd (filter, använd/utrusta/släpp/skrota), dagbok, karta (zoom, markörer), tidvattentabell + kurva, radio, data.
- **Prologen (mq01 "Flotten"):** prata med Ilse → dyk efter verktygsväskan i bussvraket → tillbaka till flotten → skriptad drönarattack där Ilse förs bort → resa till Takbyn. Därefter **mq02 "Takbyn"** (Hedda, bygg säng + regnsamlare), sidouppdragen **Utkiken** och **Konsum**.
- **Dialog** med förgreningar och attributkontroller (chans visas), redirect-noder, effekter (ge föremål, starta/avancera uppdrag, flaggor).
- **Takbyn + byggläge:** 25 byggbara objekt (golv, väggar, säng, regnsamlare, belysning m.m.), rutnät 2 m med kantfäste, rotation, kostnad i komponenter, ta bort med återbetalning, lycka/säng/vatten-statistik.
- **Sömn/vänta:** till ebb, flod, 1 timme eller morgon; läker; autosparar.
- **Sparformat v2** (magasin, containrar, bosättningar) med migrering från v1 (test).
- **Touch:** Vågen/paus-knappar, interagera/ladda/sikta/skjuta; spåraren flyttas till vänster på touch så tummarna inte täcker den.
- Röktestet pratar med Ilse, öppnar Vågen (förråd + karta), går, skjuter och sparar; plus mobil 20:9/16:9.

## Återstår (nästa steg)
- Fas 2: full rollpersonsskapare (attribut/bakgrund/utseende), färdigheter/perks, nivåer, Fokus-läget (slow-mo med kroppsdelssikte), crafting-bänkar, handel, fraktionsrykte i UI, kamrater.
- Granater (G) och Fokus-läget (F) är bundna till tangenter men saknar effekt ännu; touchknapparna för dem är borttagna tills de finns (fas 2).
- Vapenhjul: touch-knappen "Vapen" och mushjulet växlar till nästa vapen; ett riktigt hjul kommer i fas 2.

## Kända buggar / begränsningar
- **Prestanda:** LOD-ringen laddar många chunkar (≈350 på Hög); 80–250 draw calls. Ska batchas/instansieras i fas 6. Headless-testet (SwiftShader) kör ~5 fps och säger inget om riktig prestanda.
- Kollision är bara axelparallella lådor – roterade objekt får en omslutande låda (lite osynlig kant runt snedställda flottar).
- Världen fryses (tid, fiender) när Vågen, loot, dialog eller sömn är öppna – medvetet val (se DECISIONS D25).
- iOS Safari saknar Fullscreen API för element och orienteringslås – spelet fungerar i fönsterläge där.
