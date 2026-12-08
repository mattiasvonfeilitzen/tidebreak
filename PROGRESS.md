# PROGRESS – TIDEBREAK: 2189

**Spela:** https://mattiasvonfeilitzen.github.io/tidebreak/ (publiceras från `main` via GitHub Actions)

Läs också `DECISIONS.md` och `docs/GAME_DESIGN.md` (originaluppdraget).

## Status per fas

| Fas | Status |
|-----|--------|
| 0 – Grund | ✅ Klar |
| 1 – Vertikal skiva | ✅ Spelbar |
| 2 – RPG-system | ✅ Klar |
| 3 – Värld | ✅ Klar |
| 4 – Innehåll | ✅ Klar |
| 5 – Bosättningar | ✅ Klar |
| 6 – Polish | ✅ Klar |
| 7 – Leverans | ✅ Klar |
| 8 – Grafik | ✅ Klar |
| 9 – Detaljer och loot | ✅ Klar |
| 10 – Realistisk grafik | ✅ Klar |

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

## Fas 3 – klart (Värld)
- **Åtta zoner** i Meridian: Kransjön, Glasrevet, Sänkan, Rostbukten, Kelpskogen, Djupet, Arken och Stormranden – var och en med egen bebyggelse, färgsättning, nivåintervall (1–5 … 15–25) och fiendeurval. Djupa zoner sjunker under havsbotten; Stormranden har en stående storm.
- **45 platser** (11 snabbresepunkter), 22 nya prefabs (torn, plattformar, växthus, fyr, luftskeppsvrak m.m.), hissar och gångbroar mellan skyskraporna i Glasrevet. Stora prefabs genereras klippta per chunk.
- **Chunk-strömning** (64 m-celler i en LOD-ring) för hela staden och havet; nedsänkta vrak per chunk.
- **13 interiörer** (lager, tunnelbana, pumpstation, skeppsskrov, laboratorier, krypta, ubåt, kontrollpost, gondol …) som rumskedjor av tema + frö. Vattnet inne följer tidvattnet (tunnelbanan torr vid ebb, översvämmad vid flod), upphöjda rum blir luftfickor. 39 anteckningar för miljöberättande sparas i Vågen.
- **Båten Skärvan:** kör med W/S/A/D, Shift för full fart; flytkraft från vågorna, grundstötning (Kransjöns gator är farbara bara vid medel- till högvatten), krockskador. Sju uppgraderingsspår × 3 nivåer vid tre varv (Takbyn, Kransjöns marknad, Riggen) – skrov, motor, lastrum, fast vapen (harpun/autokanon/däckspjäs med värme), sonar (fiender och sedan bärgningsbart under ytan i kompassen), vinsch (bärgning av vrak ned till 14/24/40 m) och verkstad ombord (1–4 bänkar). Utseendet ändras med uppgraderingarna. Lastrummet delas med bosättningarnas bänkar och byggläget (komponenter tas från lastrummet först). Sjunker båten bogseras den hem mot avgift.
- **Båtstrider:** rostkroksekor (cirklar, skjuter salvor) och tångormar (cirklar under ytan, gör utfall och biter skrovet). Skador på båten tas av skrovet, delvis av föraren.
- **Saltstormar:** väderläge över speltid (lugn 4–16 h, storm 1,5–3,5 h). Dimma och mörker, större vågor som skadar båten i fart, toxin utomhus utan tak, drönare får sensordrift och skjuter ibland sin egen sida.
- **Slumpmöten** var 1–2:a minut utomhus: till sjöss sekor, tångormar eller drivgods; i zoner zonens simmande/flygande fiender eller räder med båt. Aldrig i fristäder.
- **Världskarta** i Vågen (zoom, närområde/hela staden, zonnamn och nivåer, båtens position) och **snabbresa** till upptäckta platser – till fots eller ombord (båten följer med och förtöjer i fritt vatten). Spärras i strid, inomhus och vid övervikt till fots; tar speltid.
- **Dykning:** tryck under säkert djup (18 m + Djupdykare) skadar, djupet mörknar dimman, pannlampa (L / touch) med ljuskägla.
- **Dag/natt-cykel och tidvatten** från fas 1 styr nu även interiörvatten, båtens farleder och vinschdjup.
- Perkeffekter som nu verkar: `safeDepth` (Djupdykare), `boatSpeed`/`boatArmor` (Sjöbjörn).
- Tester: 99 enhetstester (+ båtdata, uppgraderingar, delad lagring, bärgning, båtfysik, väder, slumpmöten, snabbresa). Röktestet kör båten, går in i och ut ur en interiör och snabbreser med båten från kartan.

## Fas 4 – klart (Innehåll)
- **Arsenalen (4a):** 17 vapentyper (närstrid, pistoler, gevär, hagel, harpuner, energi, kastvapen och minor) med moddar, unika vapen och legendariska effekter på föremålsstacken. Sonar som verktyg.
- **Fienderna (4b):** fiendetyper i elva arketyper (närstrid, avstånd, bombare, drönare, kamikaze, torn, båt, orm och svärm, vattenrobot, mek, boss). Bossarna är Kaptenen, Leviatan och meken. Legendariska varianter (4–10 % från nivå 5) släpper vapen eller rustning med legendarisk effekt.
- **Fraktioner och kompanjoner (4c):** anseende i fyra band, där rivaler påverkar varandra och fientliga fraktioner skjuter. Kompanjonerna Rost, Vera Sund, ORCA-7 och Maren kan ta order (följ, gå dit, anfall, vänta, gå hem), har gillande med förmån vid 75 och lämnar en vid −50. ORCA-7 kan uppgraderas. NPC:erna i Takbyn har scheman (sover, äter, arbetar, söker skydd vid storm) och Veras tanker är en snabbresepunkt.
- **Storyn (4d), 48 uppdrag:**
  - **Huvudstory i tio uppdrag (mq01–mq10):** prologen, Sänkans drönarvrak, Vera, HALCYON-labbet och pappas loggar, sex vägar in i Arken, vändningen med Ilse, valet av sida, bossen och EBB. Fem slut: fyra per fraktion och ett hemligt med Ilse, som kräver tillräckligt band med henne och pappas bakdörr.
  - **Fyra fraktionslinjer** med tre uppdrag var, där det tredje låser sidan. Dessutom en muta till Rostkrokarna.
  - **14 sidouppdrag** med flera utfall var (mordgåta på marknaden, hiss-AI:n, pumpen, orkidén, ubåten, kören, krabbkungen …).
  - **Fyra kompanjonsuppdrag**, som öppnas vid gillande 40.
  - **Fem radiantjobb** från anslagstavlan i Takbyn: plats efter nivå, belöning efter nivå.
  - **Miljöberättande:** tolv HALCYON-band och 40 anteckningar och lappar.
- **Storymotorn:**
  - Placeringar sätter in NPC:er, föremål, objekt, anteckningar och fiender när villkor gäller.
  - Mål kan vara flaggor, kan peka på `$variabler` och kan ha egna effekter.
  - Pratmål väntar på dialogens val.
  - Fiender kan ha en dödsflagga (Kaptenen).
  - Där inget går att stå på i öppet vatten läggs en ponton ut, med steg som går att klättra upp på vid alla tidvatten.
- **Epilogen:** ett bildspel med slutet (med villkorade bilder), Takbyn efter antal byggda objekt, en rad per kompanjon, 106 utfallsrader från uppdragen och banden. Efteråt kan man spela vidare.
- **Omfattning:** 92 dialoger, 59 NPC:er, 173 placeringar. `tests/story.test.ts` validerar varje referens och text. Kontraktet för innehåll står i `docs/STORY.md`.
- **Tester:** 144 enhetstester. Placeringssvepet (alla 60 platser i webbläsaren) hittar en plats för varje placering.

## Fas 5 – klart (Bosättningar)
- **Fem bosättningar:** Takbyn är din från start. Pontonen, tankern Sigrid, Vattentornet och Observationsdäcket tas över med var sitt uppdrag (flera lösningar och utfall: muta, utpressning, hot, strid, övertalning, hackning). Utfallen styr vilka story-NPC:er som bor kvar.
- **Simuleringen** körs varje timme:
  - Mat, vatten, el, försvar, sängar, lycka och butikernas kapsyler.
  - Bosättare kommer när det finns sängar och går om de är olyckliga.
  - Räder och varelseattacker (vid högvatten). Om du är där strider du själv, annars räknas försvaret.
  - Stormskador, önskemål om föremål och gräl som du kan medla i med Karisma.
  - Logg över det som hänt.
- **Bosättare:** genererade namn och utseenden, 12 egenskaper, 6 specialiseringar och 7 jobb. De står i byn, säger repliker efter humör och egenskap, och du ger dem jobb, rutter eller flyttar dem i en egen panel.
- **Vågen-fliken Byar:** siffror per bosättning, laga allt, ge önskat föremål, medla, jobb per bosättare och logg.
- **Handelsrutter:** en smugglare (eller perken Kvartermästare) kör en pråm mellan två bosättningar. Förråden jämnas ut, karavanen kan gå förlorad, pråmen syns vid bryggan och rutten och båten syns på kartan.
- **60 byggobjekt:**
  - Grödor och marknadsstånd kräver en bosättare som arbetar.
  - Tidvattenturbinens el följer tidvattnet, och rekryteringsradion drar till sig folk.
  - Sjukbädden kräver en läkare, och pumpen måste stå vid vatten.
  - Flytande objekt läggs på vattnet.
- **Djuphavsdräkten:**
  - Hittas på Rostkrokarnas containergård. Du kliver in och ur (H), och kärncellen räknas ner.
  - Sex delar i tre märken med egen hållbarhet. Träffar tas av delarna.
  - Tät dräkt ger 140 m djup, egen luft och skydd mot toxin. Den bär och slår mer och jetar i vatten.
  - Tio moddar. Lagning och moddar kräver en egen bosättning.
  - Delar finns som loot, och perken Kärnfysiker sänker förbrukningen.
- **Tester:** 165 enhetstester (bosättningssimulering, karavaner och dräkt). Placeringssvepet hittar plats för alla placeringar, även de nya uppdragens. E2E-smoke 3/3.

## Fas 6 – klart (Polish)
- **Tutorialtips:** korta tips första gången något händer (röra sig, använda, Vågen, skjuta, Fokus, dyka, tidvatten, båt, bygga, bosättning, dräkt, toxin, perkpoäng, kompanjon, skadad lem). Visas en gång per sparfil och kan stängas av.
- **Tillgänglighet:** textstorlek, skakning av kameran (0–100 %), tips av/på, färgblindläge, sikthjälp och autoskjut på touch. Notiser flyttas ner när Vågen eller en dialog är öppen.
- **Partiklar:**
  - Regnstreck som följer kameran och lutar med vinden i stormar.
  - Stänk vid vattenytan.
  - Svävande silt under vattnet.
  - Två draw calls totalt, skalat efter grafikinställningen.
- **Ljud:** syntetiserade ljud för djuphavsdräkten (kliva in och ur, kärncell, trasig del). Undervattensfiltret fanns redan.
- **Balansering** (`npm run balance` och `tests/balance.test.ts`):
  - Spelarens pansar räknas som kvot i stället för tröskel. Fiender skalar 3 % per nivå.
  - Två bossar och en elitvariant tonades ned.
  - Inga köp–tillverka–sälj-loopar finns.
  - Story och placerade fiender räcker till ungefär nivå 21.
  - Se D92–D94.
- **Fler handlare:** Vera på tankern och en marknad i varje bosättning (via en bosättare i butiken). "Köp alla" stannar vid det kassan räcker till.
- **Prestanda på Låg:**
  - Vattnets rutnät byggs om när kvaliteten byts. Det halverade trianglarna.
  - Världsströmningen har en tidsbudget per bildruta: p95 16 → 8 ms.
  - Mätningar i `docs/PERFORMANCE.md`.
- **Textgenomgång:** cirka 150 rättelser i alla svenska texter (termer, stavning, citattecken, tangenthänvisningar). Kanon i D91.

## Fas 7 – klart (Leverans)
- **README:** köra lokalt, bygga, testa, publicera på GitHub Pages eller annan värd, installera som app på Android, iOS och dator, kontroller, sparfiler och felsökningsläget.
- **Felsökningsläge** (F9, eller tre snabba tryck på klockan på pekskärm):
  - Odödlighet: ingen skada, syre eller toxin.
  - Teleport till alla platser.
  - Ge föremål via id eller namn, kapsyler, XP och full hälsa.
  - Nästa ebb eller flod, tid framåt, storm av/på.
  - Valfritt uppdrag till valfritt steg, eller slutföra det.
- **Vapenhjulet:** Z, handkontrollens knapp 14 eller ett långt tryck på touch-knappen Vapen. Det visar allt du bär med ammunition, och världen väntar medan du väljer.
- **Tester:** 174 enhetstester. E2E-smoke 4/4, inklusive felsökningspanelen. Placeringssvepet går igenom alla placeringar.

## Fas 8 – klart (Grafik)
- **Renderpipeline** (`render/Renderer.ts`, `render/Environment.ts`): miljöljus från himlen (PMREM, räknas om med tiden på dygnet och vid inne/ute/under vatten). Medel och Hög får bloom, färggradering, vinjett, filmkorn och MSAA; Hög även GTAO. Låg ritar som förut.
- **Material** (`render/pbr.ts`, `render/materials.ts`): procedurella PBR-set (albedo, normal, grovhet) för betong, asfalt med pölar, trä, plåt, rost, korrugerad plåt, tyg, hud, borstad metall m.fl., och `modelMaterial()` för figurer och vapen. Våta ytor vid vattenlinjen och i storm.
- **Fasader:** tegel, paneler, karmar och fönsterbleck i normalkartan; fönster med rum bakom glaset (interior mapping), tända och med persienner.
- **Geometri** (`render/GeoBuilder.ts`, `world/buildings.ts`): avfasade kanter, runda cylindrar, mjuk terräng, gesimser och taklister, balkonger, AC-enheter, stuprör, takprylar, vattentorn, bilvrak, korrugerade containrar och hängande presenningar.
- **Figurer och varelser** (`render/models/characters.ts`, `creatures.ts`, `sculpt.ts`): formade kroppar, ansikten, händer, hår och kläder i lager; krabbor, kelpkrypare, ålar, blåsor, djuphalsar, drönare, robotar och mech i mjuka former.
- **Förstaperson och fordon** (`render/models/weapons.ts`, `boat.ts`, `suit.ts`): handskar med fingrar, Vågen på handleden, alla vapen och nävarna; Skärvan med format skrov och styrhytt, karavanpråmen och dräktramen.
- **Vatten och himmel:** krusningsnormaler, solglitter, ljus genom vågorna, skum i strimmor, vattenkanten smälter in i dimman; två lager drivande moln som tätnar i storm.
- **Tester:** 174 enhetstester, E2E-smoke 4/4. Prestanda per kvalitet i `docs/PERFORMANCE.md`.

## Fas 9 – klart (Detaljer och loot)
- **Lösa föremål i världen** (`world/pickups.ts`, `ChunkCtx.item/decor`): skräp, mat, ammunition och komponenter ligger på bord, hyllor, golv och tak och plockas upp ett och ett med E ("Ta Skruvask · 0,3 kg · 13 ¢"). Alla föremål i en chunk ritas som en sammanslagen mesh per yta. Upplockningar sparas (sparformat v5) och generisk loot fylls på efter sju speldygn (D106–D107).
- **Möbler och miljö** (`world/clutter.ts`, `dressing.ts`, `interiorDress.ts`, `prefabDress.ts`): takscener (läger, odlingar, solpaneler, utkiksposter), gatuskräp och gårdar ute; alla interiörers rum möbleras efter tema (kontor, fikarum, toalett, butik, lager, perrong, pumphall, lastrum, kojer, kabyss, labb, klinik, krypta, kasern, hytt). Vänliga bosättningar har varor som dekor. Allt är deterministiskt och samma på alla kvaliteter.
- **18 containertyper** med egna modeller och loottabeller: skrivbord, arkivskåp, kylskåp, verktygslåda, soptunna, väska, kassaapparat, sjukvårdslåda, ammunitionslåda, resväska, garderob, tunna, brevlåda, varuautomat med flera.
- **Föremålsmodeller** (`render/models/items.ts`): alla 264 föremål har en igenkännbar modell (skrivmaskin, telefon, fläkt, schackbräde, tidskrifter, vapen, rustningsdelar …).
- **Skräpet betyder något:** fem nya komponenter (skruvar, fjädrar, kugghjul, keramik, olja) som vapenmoddar, recept och byggobjekt kräver; 70 nya skräpföremål. **Märk för sökning (⌕)** vid bänken och i Vågen. Skrotbonus från tidskrifter.
- **21 samlartidskrifter** i sju serier med permanenta bonusar, på fasta platser (D110).
- **NPC-avatarer** (`render/models/face.ts`, `body.ts`): skulpterade ansikten med ögon, ögonlock, näsa, läppar och öron; 12 frisyrer, 5 skäggtyper, ålder, hudton och fräknar; kläder i lager med kragar, sömmar, fickor, bälten och remmar; händer med fingrar; hattar, glasögon och andningsmask. Befintliga NPC:er och fiender använder dem utan ändringar.
- **Prestanda:** möbler och lösa föremål ritas bara nära kameran (D112), så Låg och Medel ligger nära fas 8:s siffror. Se `docs/PERFORMANCE.md`.
- **Tester:** 188 enhetstester (13 nya för loot), E2E-smoke 4/4.

## Fas 10 – pågår (Realistisk grafik)
Nya regler för tillgångar och grafik står i `docs/GAME_DESIGN.md` (avsnitt 1), registret i `ASSETS.md`.

| Steg | Innehåll | Status |
|---|---|---|
| 10a | Regler, `ASSETS.md`, tillgångspipeline (Poly Haven, ambientCG, KTX2, Meshopt), laddning per zon, budgettest, gräns för bildtakten | ✅ |
| 10b | Detaljer bakade i normal- och ytkartor på enklare modeller, instansierade möbler och föremål | ✅ |
| 10c | PBR-material, HDRI-ljus, efterbehandling (SSAO, bloom, filmisk tonmappning, volymetrisk dimma), vatten | ✅ |
| 10d | Utvalda CC0-modeller från Poly Haven i miljön | ✅ |
| 10e | Egna vapen av delar ur vapenpaketen, mods som syns, nötta material, LOD | ✅ |
| 10f | Människor med realistiska proportioner, masker och huvor | ✅ |
| 10g | Budget, mobil 30 fps, mätning, dokumentation | ✅ |

- **10a:** `npm run assets` hämtar, skalar ner och komprimerar. Laddaren (`render/assets.ts`) hämtar `core` bakom menyn och zongrupper inom 300 m. Vapenpaket: fyra har licens (CC BY och CC0); FBX-paketen och Flat Guns West saknar licens och används inte. Eftertexterna listar alla tillgångar. Bildtakten är begränsad till 60 (30 på mobil och i menyer).
- **10b:** Möbler, containrar och föremål är prototyper som batchas per chunk; vanliga föremål instansieras för hela regionen. Detaljer bakas från Hög-modellerna till tre atlassidor (färg, normal, ORM) med CC0-fotodetalj ovanpå på Medel och Hög. Hög: cirka 40 % färre draw calls och hälften så många trianglar.
- **10d:** Poly Haven-tunna, däck, bord och två stolar ersätter de procedurella på Medel/Hög (tunna och däck bara på Hög).
- **10c:** Fotograferade PBR-ytor på arkitekturen (tegel, betong, asfalt, plåt, plankor, grus), fyra HDRI-himlar för ljuset, ACES-tonmappning, SSAO, bloom och volymetrisk dimma, och vatten med djupfärg, skum mot väggar och Snells fönster. Låg har ingen efterbehandling och färre draw calls än förut.
- **10e:** 17 vapen och 7 unika byggs av delar ur AR-181, revolvern, hagelgeväret och P35 plus egna procedurella delar (`render/weapons/`). Alla vapenmods har en egen synlig del. Nött yta: rost och saltavlagringar som skuggarlager. Förstaperson hi/lo och en grov tredjepersonsnivå som också används för loot på marken.
- **10f:** Vuxna proportioner (cirka 7,5 huvuden). Masker, huvor, hattar och hjälmar per fraktion (`render/models/headgear.ts`); över 60 % av vanliga figurer har mask eller huva. Kläder med CC0-fototexturer (`wear.ts`). Bosättare kan vara kvinnor och kroppen följer förnamnet.
- **10g:** Allt före första scenen är 21,3 MB på Hög (18,1 MB tillgångar och 3,2 MB kod) och 10,4 MB på Låg. Hög har 40 % färre draw calls och hälften så många trianglar som fas 9; Låg har samma geometri, och ytorna läser färre texturer på Låg (D136). Mätningen finns i `docs/PERFORMANCE.md`.

## Återstår (efter leverans)
- **Engelska texter:** saknas för fas 3–7 (spelet faller tillbaka på svenska).
- **Grafik:** avståndsbaserad LOD för figurer och instansiering av fasaddetaljer skulle sänka kostnaden på Hög.
- **LOD-chunks** genererar hela chunkens innehåll innan de förenklas; ett eget LOD-pass skulle halvera kostnaden (se `docs/PERFORMANCE.md`).

## Kända buggar / begränsningar
- **Dialogformatet:** det har ingen villkorad text i en och samma nod; varianter är separata noder via `redirect`. Våld mot en NPC mitt i ett samtal görs genom att NPC:n försvinner och fiender placeras ut.
- **Kompanjonsuppdragens scener** förutsätter att kompanjonen är med; annars visas en kort "hen borde vara här"-rad.
- **Profeten Hild** står vid kapellet och, medan cq_maren pågår, även i kryptan (två scener, aldrig synliga samtidigt).
- **Prestanda:** se `docs/PERFORMANCE.md`. Headless-testet (SwiftShader) kör några fps och säger inget om riktig bildtakt.
- Kollision är bara axelparallella lådor – roterade objekt får en omslutande låda (lite osynlig kant runt snedställda flottar).
- Världen fryses (tid, fiender) när Vågen, loot, dialog, sömn, bänkar, handel, hackning eller dyrkning är öppna – medvetet val (se DECISIONS D25).
- **Karavanpråmen** syns bara vid bryggorna; ute på vattnet syns den bara på kartan (D87).
- **Flytande byggobjekt** följer inte tidvattnet utan står på högvattenmärket (D88).
- **Hög** ritar upp till ≈1,7 M trianglar per bildruta (alla pass) i den täta staden och kräver ett riktigt grafikkort; Medel är en mellanväg.
- **Flottar** (familjeflotten, flytande marknaden, pontonförrådet) har ingen möblering eller lös loot ännu.
- **Consortium-soldaternas** visir täcker ansiktet helt, så de nya ansiktena syns inte på dem.
- **Skärvans** vindruta och sidofönster har ingen kollision.
- Platsnamn på världskartan kan överlappa zonnamn (t.ex. Riggen/Djupet).
- iOS Safari saknar Fullscreen API för element och orienteringslås – spelet fungerar i fönsterläge där.
