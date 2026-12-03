# Beslut (DECISIONS)

Löpande logg över designval som fattats självständigt. Nyast sist inom varje fas.

## Fas 0 – Grund

| # | Beslut | Motivering |
|---|--------|-----------|
| D1 | **Ingen `vite-plugin-pwa`/Workbox.** Ett eget litet Vite-plugin (i `vite.config.ts`) genererar `sw.js` med en precache-lista över alla byggfiler och ett cachenamn från innehållshash. | Uppdraget förbjuder tunga ramverk; vår offline-strategi är enkel (cache-first för hashade assets, network-first för navigering). |
| D2 | **PWA-ikoner genereras procedurellt** av `scripts/gen-icons.mjs` (ren Node, egen PNG-kodare med zlib) och checkas in. | "Inga externa tillgångar". Skriptet kan köras om (`npm run icons`). |
| D3 | **Fast simuleringssteg 60 Hz**, variabel rendering, `timeScale` på loopen. | Stabil fysik; Fokus-läge (10 % tid) blir en enda multiplikator. |
| D4 | **Enkel ECS (`core/ecs.ts`) + tydliga system-klasser.** Spelaren och stora system (vatten, miljö) är vanliga klasser; fiender/loot/projektiler kommer som entiteter. | Uppdraget tillåter "enkelt ECS eller tydlig system/komponent-uppdelning"; en blandning ger minst friktion. |
| D5 | **Egen kollision: statiska AABB i spatial hash (cell 16 m) + vertikal cylinder för karaktärer + DDA-raycast.** Ingen `three-mesh-bvh`. | Meridians arkitektur är lådformad (tak, väggar, containrar, bryggor). Billigt på mobil, lätt att testa. |
| D6 | **Tidvatten: halvdagligt, exakt 12 h period.** Flod 03:00 & 15:00, ebb 09:00 & 21:00. Medelnivå 0,3 m, amplitud 2,1 m (−1,8 … +2,4 m). | "Två tidvatten per dygn" + förutsägbar tidvattentabell som spelaren kan planera efter. Rena funktioner i `game/time.ts`. |
| D7 | **Vattenytan beräknas identiskt på CPU och GPU** (`WAVES`-tabellen i `render/Water.ts`). | Båtar, flytande skräp och simmande spelare ligger exakt på ytan. |
| D8 | **i18n: nästlat objekt i `sv.ts`, typade punkt-nycklar (`t('menu.newGame')`).** `en.ts` är en `DeepPartial` som faller tillbaka på svenska. Innehållsdata kan registrera egna namnrymder via `registerStrings`. | Typfel vid felstavade nycklar; nya språk kräver ingen motorändring. Test verifierar att `en` inte har okända nycklar. |
| D9 | **Inställningar i `localStorage`, sparfiler i IndexedDB.** | Inställningar är per enhet, sparfiler per spelare och kan exporteras. |
| D10 | **Sparformat `{format, version, meta, game}` med stegvisa migreringar** (`save/schema.ts`). v0 = prototypens platta format (migrering finns och testas). | Krav på versionsnummerad struktur med migrering. |
| D11 | **Sparplatser:** `auto`, `quick` + 6 manuella. | Räcker för autospar vid zonbyte/sömn, F5-snabbspar och manuella platser. |
| D12 | **Touchkontroller i DOM** (inte i WebGL). Positioner lagras som andel av skärmen → fungerar i 16:9 och 20:9. Skjutknappen styr även siktet när man drar på den. | Enkelt att flytta/storleksändra; vanlig mobil-FPS-UX. |
| D13 | **Låg kvalitet väljs automatiskt på mobil** (UA + touch + skärmstorlek), sikthjälp 60 % som standard på mobil. | Krav i uppdraget. |
| D14 | **`three` i egen chunk.** | Bättre cache mellan deployer. |
| D15 | **Vite `base` = `/tidebreak/`** (kan överskridas med env `BASE=/` för Netlify/Vercel). | GitHub Pages på `https://<user>.github.io/tidebreak/`. |
| D16 | **Playwright använder SwiftShader** (`--use-angle=swiftshader`) headless. | Molnmiljön saknar GPU; röktestet ska ändå rendera WebGL. |
| D17 | **Huvudmenyn renderar en levande "attract mode"-session** bakom menyn. | Stämning direkt, och samma renderkod testas. |
| D18 | **Hukning är en växling (toggle)**, även på tangentbord. | Fungerar likadant på touch och tangentbord; blir inte fast i trånga utrymmen (kollar takhöjd). |

## Fas 1 – Vertikal skiva

| # | Beslut | Motivering |
|---|--------|-----------|
| D19 | **All text i `src/i18n/sv/*.ts`-moduler med härledda nycklar** (`quests.<id>.s<n>`, `dlg.<id>.<nod>.<val>`, `items.<id>.name`, `build.<id>.name`). Data i `src/data/` innehåller bara id:n. | Innehållet blir datadrivet och översättningsbart; ett test kan kontrollera att varje id har text. |
| D20 | **Flytande objekt (flottar) har kollisionslådor i världskoordinater** (omslutande låda efter rotation) som flyttas i spatial-hashen när de rör sig. Spelaren åker med via flottens senaste höjdändring. | Behåller den billiga AABB-motorn (D5) och gör tidvattenflottar gångbara. |
| D21 | **Procedurella texturer är nästan neutrala; färgen kommer från vertexfärger.** Tidvattensfläcken läggs bara på statisk betong/fasad/metall, inte på trä, rekvisita eller tyg. | Två mörka färger multiplicerade blev svarta i PBR-ljuset; flytande saker ska inte ha en vattenlinje. |
| D22 | **Halvklotsljuset ×2,2 och nattens omgivningsljus höjt.** | Natten ska vara mörk men läsbar på billiga mobilskärmar. |
| D23 | **Prata-mål avklaras bara av dialogeffekter**, inte av att dialogen öppnas. | Undviker att spelaren slutför mål genom att bara klicka bort en dialog; varje steg är explicit i data. |
| D24 | **Uppdragsmål har ett `at`-fält** (plats) som kompassen/kartan visar när målet saknar en levande position. | Spelaren ska alltid ha en riktning, även för "samla"-mål. |
| D25 | **Världen pausas när modaler är öppna** (Vågen, loot, dialog, sömn, död). | Mobilvänligt (man kan inte trycka och sikta samtidigt) och förlåtande; trade-off: mindre spänning än Fallouts realtids-Pip-Boy. |
| D26 | **Sparformat v2:** `equipped.mags`, `world.containers`, `settlements{objects,nextUid}`. Migrering v1→v2. | Laddade magasin och tömda containrar måste överleva sparning. |
| D27 | **Fiender lever i en egen manager (inte ECS)** med id `plats:grupp:n`; dödade id:n sparas så att fiender inte återuppstår. Spawn inom 115 m, avspawn bortom 190 m. | Enkelt att spara och felsöka; antalet fiender är litet. |
| D28 | **Attributkontroll i dialog:** chans = clamp(0,5 + (attr − svårighet)·0,18; 5–95 %). Chansen visas för spelaren. | Läsbart och Fallout-likt; aldrig garanterat. |
| D29 | **Byggläge: 2 m rutnät med kantfäste för tunna delar, 90° rotation**, validering mot överlapp/område/kostnad; borttagning ger tillbaka lösa komponenter. | Enkelt på touch, förutsägbart för spelaren. |
| D30 | **Ammunition ges före vapnet och laddas automatiskt** när ett vapen förvärvas första gången. | Spelaren ska kunna skjuta direkt efter att ha fått harpungeväret i prologen. |
| D31 | **På touch flyttas uppdragsspåraren till vänster** (`body[data-device]`). Toasts ligger under kompassen. | Höger kant tillhör tumknapparna. |

