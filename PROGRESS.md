# PROGRESS – TIDEBREAK: 2189

**Spela:** https://mattiasvonfeilitzen.github.io/tidebreak/ (publiceras från `main` via GitHub Actions)

Läs också `DECISIONS.md` och `docs/GAME_DESIGN.md` (originaluppdraget).

## Status per fas

| Fas | Status |
|-----|--------|
| 0 – Grund | ✅ Klar |
| 1 – Vertikal skiva | ✅ Spelbar |
| 2 – RPG-system | ✅ Klar |
| 3 – Värld | ⏳ Nästa |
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

## Fas 2 – klart (RPG-system)
- **Rollpersonsskapare:** namn, utseende (hy, frisyr, hårfärg, ärr med porträtt), 21 attributpoäng (1–10 per attribut, validerat), svårighetsgrad.
- **Perk-tavla 6×6** (36 perks, 2–4 rangers, nivåkrav per rang) i Vågen → Status → Perks; perk-poäng kan också höja ett attribut. Alla perks har text per rang och mekanisk effekt via ett gemensamt stat-system (`game/stats.ts`: perks + kläder + rustningsmods + buffar summeras).
- **XP och nivåer:** XP från strid, upptäckter, uppdrag, crafting, mods, hackning och dyrkning; nivå ger perk-poäng och full HP.
- **Fokus-läge (Q / mittenklick / touch ◎ / gamepad RB):** världen saktar in, välj mål och kroppsdel med träffchans (Precision, avstånd, perks), köa skott för Fokus-poäng, utför i slow motion. Avbryt återbetalar poängen.
- **Kroppsdelar:** fiender får skadat huvud (sämre syn), arm (svagare attacker) och ben (långsammare). Spelaren kan få skadade lemmar (ben: långsammare, armar: sämre precision, huvud: långsammare Fokus, bål: kortare andning); medicin och sömn lagar.
- **Granater (G / touch ✹):** rörgranat (splitter) och EMP (bedövar maskiner, dubbel skada mot dem). Studsande fysik, täckning dämpar, spelaren kan skada sig själv.
- **Rustning och kläder:** underlager, ytterplagg, hjälm, bröst, armar och ben per sida; skydd per skadetyp (ballistisk/energi/toxin/elektrisk). 3 rustningsserier × 4 delar + 6 klädesplagg.
- **Crafting – alla fem bänkar:** vapen-, rustnings-, kemi-, elektronikbänk och kokplats i Takbyn; alla fem (plus avgiftningsstation) kan också byggas i bosättningar. Komponenter tas först från lösa delar, sedan skrotas skräp automatiskt.
- **Vapen- och rustningsmods:** 30 mods (mekanism, pipa, grepp/kolv, magasin, sikte, mynning, huvud/skaft; material/foder) som ändrar statistik och syns på vapenmodellen. Mods följer den exakta vapeninstansen.
- **Handel:** Bosse Kran i Takbyn – priser efter Karisma och Förhandlare, handlarens kapsyler begränsar, lager fylls på var 48:e speltimme, övertalningsrabatt i dialog.
- **Hackning:** ordspel (5–8 bokstäver, 4 försök, spärr 10 min), spårningar från Hackare, Kodbrytare låter dig försöka en nivå över din rang. 4 terminaler med 11 loggar som sparas i Vågen → Data; terminaler kan låsa upp kassaskåp på distans.
- **Dyrkning:** vinkla dyrken (dra/tangenter), vrid (håll knapp); sötpunktens storlek beror på låsnivå och Låssmed; dyrkar går av.
- **Toxin:** sänker max-HP; kommer från förorenat vatten, mat, fiender och giftskada; motverkas av perks, skydd, Filterpiller/Antitox och avgiftningsstationen.
- **Buffar:** Saltrus, Djupandning, Kitinskal, Mätt (mat/kemikalier) med varaktighet som visas i Vågen.
- **Sparformat v3** (buffar, handlare, upplåsta lås, utrustade instanser) med migrering från v2 (test).
- Tester: 64 enhetstester (stats, perks, rollpersonsskapare, utrustning, crafting/mods, handel, hackning, dyrkning, sparning v3, att all RPG-text finns). Röktestet går igenom rollpersonsskaparen och perk-tavlan.

## Återstår (nästa steg)
- Fas 3: hela Meridian (fler zoner, båt, dykzoner med tryck, fler fiender och bosättningar), fast travel.
- Perk-effekter som väntar på senare system (finns i data, visas i texten, men har ingen effekt ännu): `safeDepth` (Djupdykare – dykzoner i fas 3), `boatSpeed`/`boatArmor` (Sjöbjörn – båten i fas 3), `coreDrain` (Kärnfysiker – energikärnor/dräkt i fas 3–4), `companionDmg` (Föregångare – kamrater i fas 4), `settlementSupply` (Kvartermästare – försörjningslinjer i fas 5).
- Vapenhjul: touch-knappen "Vapen" och mushjulet växlar till nästa vapen; ett riktigt hjul kommer senare.
- Endast en handlare (Bosse) än så länge; fler i fas 3–4.

## Kända buggar / begränsningar
- **Prestanda:** LOD-ringen laddar många chunkar (≈350 på Hög); 80–250 draw calls. Ska batchas/instansieras i fas 6. Headless-testet (SwiftShader) kör ~5 fps och säger inget om riktig prestanda.
- Kollision är bara axelparallella lådor – roterade objekt får en omslutande låda (lite osynlig kant runt snedställda flottar).
- Världen fryses (tid, fiender) när Vågen, loot, dialog, sömn, bänkar, handel, hackning eller dyrkning är öppna – medvetet val (se DECISIONS D25).
- iOS Safari saknar Fullscreen API för element och orienteringslås – spelet fungerar i fönsterläge där.
