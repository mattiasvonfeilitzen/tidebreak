# TIDEBREAK: 2189

**Spela i webbläsaren eller på mobilen:** https://mattiasvonfeilitzen.github.io/tidebreak/

Ett FPS-RPG i den sjunkna megastaden Meridian. Du är en bärgare
vars syster har förts bort, i en stad där tidvattnet två gånger om dygnet bestämmer
vart man kan gå. Arkitekturen, figurerna, ljudet och musiken genereras av kod; material,
himlar och en del föremål är CC0 från Poly Haven och ambientCG (se `ASSETS.md`).
Byggt med TypeScript, Vite och Three.js, och installerbart som app (PWA).

## Krav

- Node.js 22 (eller senare) och npm.
- En webbläsare med WebGL 2 (Chrome, Edge, Firefox, Safari 15+).

## Kör lokalt

```bash
npm install
```

```bash
npm run dev
```

Öppna adressen som Vite skriver ut (t.ex. `http://localhost:5173/tidebreak/`). Vill du
prova på mobilen i samma nätverk:

```bash
npm run dev -- --host
```

## Bygg och förhandsgranska

```bash
npm run build
```

```bash
npm run preview
```

`build` typkontrollerar och lägger det färdiga spelet i `dist/`. `preview` serverar det på
`http://localhost:4173/tidebreak/`, med service worker och offlinestöd som i produktion.

## Tillgångar (texturer, modeller, HDRI)

Bearbetade filer ligger incheckade i `public/assets/`, så bygget behöver inte nätet.
För att lägga till eller ändra: redigera `assets/manifest.json` och kör

```bash
npm run assets
```

Det hämtar från Poly Haven och ambientCG, komprimerar till KTX2 och glTF med Meshopt, delar
upp de uppladdade vapenpaketen (`assets/source/`) i vapendelar och uppdaterar `ASSETS.md`.
Licenser och regler står i `ASSETS.md`.

Möblernas och föremålens bakade atlassidor byggs från spelets egen modellkod. Kör om dem
när en modell i `src/render/models/` ändras (tar några minuter):

```bash
npm run assets:bake
```

Allt i `public/assets/` är valfritt: saknas en fil använder spelet sina procedurella
modeller och material. `?nobake` i adressen stänger av de bakade sidorna.

## Tester och verktyg

```bash
npm test
```

```bash
npm run lint
```

```bash
npm run e2e
```

```bash
npm run balance
```

- `npm test` kör Vitest för spellogiken: strid, crafting, statistik, uppdrag, bosättningar,
  sparning, balanskurvor med mera.
- `npm run e2e` kör Playwright-röktestet mot `dist/`, så kör `npm run build` först.
  Skärmdumpar hamnar i `e2e/screenshots/`. `SWEEP=1 npm run e2e -- placements` kontrollerar
  dessutom att varje placerad NPC, sak och fiende står på något (tar ett par minuter).
- `npm run balance` skriver en balansrapport: DPS per vapennivå, tid att döda och överleva per
  fiende, lootvärde, inkomst per zon, XP-takt och om det finns pengaloopar i crafting.

## Publicera

### GitHub Pages

1. Pusha till `main`. Arbetsflödet `.github/workflows/deploy.yml` bygger och publicerar.
2. Första gången: under *Settings → Pages* i repot, välj källan **GitHub Actions**.
3. Spelet hamnar på `https://<användare>.github.io/<repo>/`. Heter ditt repo något annat än
   `tidebreak`, ändra `BASE: /tidebreak/` i `deploy.yml` till `/<repo>/`.

### Annan värd (Netlify, Vercel, egen server)

```bash
BASE=/ npm run build
```

Publicera sedan mappen `dist/` som statiska filer. Ligger spelet i en undermapp, sätt `BASE`
till den (med snedstreck före och efter).

## Installera som app på mobilen

- **Android (Chrome):** öppna spelets adress, tryck på menyn ⋮ och välj *Installera app*
  (eller tryck på bannern som dyker upp).
- **iPhone/iPad (Safari):** öppna adressen, tryck på dela-knappen och välj
  *Lägg till på hemskärmen*.
- **Dator (Chrome/Edge):** installationsikonen längst till höger i adressfältet.

Appen startar i helskärm och liggande läge och fungerar offline när den har laddats en gång.
En ny version hämtas i bakgrunden och används nästa gång du startar spelet. Grafiken sätts
automatiskt till Låg på mobil och kan ändras under *Inställningar → Grafik*.

## Skrot och loot

Allt som ligger i världen – burkar, verktyg, skrivmaskiner, mat, ammunition – kan plockas upp
med E. Skräp skrotas vid arbetsbänken till komponenter (stål, skruvar, fjädrar, kugghjul, olja …)
som vapenmoddar, recept och byggen kräver. Klicka på en komponent som fattas vid bänken så
märks allt skräp som innehåller den med ⌕. Skrivbord, skåp, kylskåp, soptunnor och andra
möbler går att söka igenom, och vanlig loot fylls på efter en vecka. 21 samlartidskrifter i sju
serier ger bestående bonusar.

## Grafikinställningar

| | Låg | Medel | Hög |
|---|---|---|---|
| Material med djup (normal- och grovhetskartor) | ja, enklare | ja | ja |
| Fönster med rum bakom glaset | nej | ja | ja |
| Avfasade kanter, runda former, fasaddetaljer | nej | ja | ja |
| Möbler och lösa föremål ritas inom | 56 m / 32 m | 80 m / 44 m | 104 m / 56 m |
| Skuggor | nej | ja | ja, större skuggkarta |
| Bloom, färggradering, kantutjämning | nej | ja | ja |
| Ambient occlusion (mörka hörn) | nej | nej | ja |
| Siktavstånd | kort | medel | långt |

Låg är gjord för telefoner. Hög kräver ett dedikerat grafikkort för jämn bildtakt.

## Kontroller

**Tangentbord och mus**

| Tangent | Gör |
|---|---|
| WASD / pilar | Gå |
| Mus | Titta och sikta |
| Vänsterklick / högerklick | Skjut / sikta |
| Shift | Spring |
| Mellanslag | Hoppa, simma uppåt |
| C / Ctrl | Huka, dyk |
| E | Använd, prata, plocka upp |
| R | Ladda om |
| 1–4 / mushjul | Byt vapen |
| Z | Vapenhjulet (allt du bär, världen väntar) |
| G | Kasta granat |
| Q | Fokus (stanna tiden och sikta på kroppsdelar) |
| F | Lampa |
| V | Ge order till följeslagaren |
| B / X | Bygg / riv i en bosättning |
| H | Kliv ur djuphavsdräkten |
| Tab / I | Vågen (handdatorn: status, packning, uppdrag, karta, byar) |
| Esc | Paus |
| F5 / F8 | Snabbspara / snabbladda |
| F9 | Felsökningspanelen |

**Touch:** vänster tumme går, dra på höger sida för att titta. Knapparna på skärmen
skjuter, siktar, hoppar, dyker och använder. Tryck på vapenknappen för nästa vapen, eller håll
den för vapenhjulet. Layouten kan flyttas under *Inställningar → Kontroller*. **Handkontroll** fungerar också (standardlayout).

## Spara

Spelet sparar i webbläsarens IndexedDB, i flera sparplatser. Det autosparar vid zonbyte,
snabbresa och sömn. Under *Ladda* kan en sparfil exporteras och importeras som JSON, för att
flytta den mellan enheter eller ta en backup.

## Felsökningsläge

Tryck **F9**, eller tryck snabbt **tre gånger på klockan** uppe till höger på en
pekskärm. Panelen kan:

- Göra dig odödlig: ingen skada, inget syre som tar slut, inget toxin.
- Teleportera dig till valfri plats.
- Ge dig föremål. Skriv id:t (t.ex. `w_smg`) eller det svenska namnet.
- Ge kapsyler och XP, och läka dig helt.
- Hoppa till nästa ebb eller flod, eller framåt i tiden, och slå på eller av storm.
- Sätta valfritt uppdrag på valfritt steg, eller slutföra det.

## Projektstruktur

| Mapp | Innehåll |
|---|---|
| `src/data/` | Allt innehåll som typade data: vapen, föremål, fiender, uppdrag, dialoger, perks, byggobjekt, recept, zoner, platser, bosättningar. |
| `src/i18n/` | All text. `sv.ts` och `sv/*` är svenska; lägg till `en.ts` för engelska. |
| `src/game/` | Spellogiken. Den mesta är rena funktioner med tester. `Game.ts` knyter ihop allt. |
| `src/world/` | Procedurell stad, chunk-streaming, interiörer. |
| `src/render/` | Renderare, vatten, himmel, effekter, modeller. |
| `src/ui/` | HUD och menyer (DOM). |
| `src/audio/` | Syntetiserat ljud och musik (Web Audio). |
| `src/tools/` | Balansanalysen bakom `npm run balance`. |
| `tests/`, `e2e/` | Vitest- och Playwright-tester. |

Nytt innehåll, som ett vapen, en fiende eller ett uppdrag, läggs till i `src/data/` med
text i `src/i18n/`. Testerna kontrollerar att alla id:n och texter finns.

Läs också `PROGRESS.md` (status per fas), `DECISIONS.md` (designval med motivering),
`docs/GAME_DESIGN.md` (originaluppdraget) och `docs/PERFORMANCE.md` (prestandamätningar).
