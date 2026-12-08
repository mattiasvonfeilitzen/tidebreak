# Prestanda

Mätt i headless Chromium (mjukvaru-GL), så bildtider säger lite om en riktig
GPU. Draw calls, trianglar och CPU-tid per steg går däremot att jämföra.
Skripten ligger i sessionens anteckningar; mätningen är `renderer.info`,
`performance.now()` runt `Game.update` och runt `ChunkManager.update`.

## Låg (mobil), efter fas 6

| Plats | Draw calls | Trianglar | Chunks |
|---|---|---|---|
| Takbyn | 77 | 35 k | 97 |
| Sänkan (tätast) | 175 | 63 k | 97 |
| Övriga zoner | 66–110 | 30–50 k | 97 |

- Simuleringssteg (60 Hz): median 0,1–0,3 ms, p95 ≤ 3 ms.
- Världsströmning när man färdas snabbt: median 4 ms, p95 8 ms, max 14 ms per bildruta
  (före: p95 16 ms, max 26–40 ms).
- Hög: 100–440 draw calls, 115–190 k trianglar, upp till 350 chunks (skuggor och reflektioner på).

## Efter fas 8 (grafik)

Räknat över alla pass i en bildruta (skuggor, AO-djuppass och huvudpass), med spelet
startat på respektive kvalitet.

| Plats | Låg | Medel | Hög |
|---|---|---|---|
| Takbyn | 170 / 67 k | 398 / 328 k | 790 / 767 k |
| Gamla stan | 170 / 72 k | 246 / 352 k | 728 / 1 177 k |
| Glasrevet | 78 / 31 k | 186 / 169 k | 342 / 424 k |
| Rostkrokarna | 82 / 38 k | 142 / 253 k | 262 / 581 k |

(draw calls / trianglar)

- **Låg** har samma världsgeometri som förut. Ökningen kommer från figurerna, som nu har
  3–5 k trianglar var på Låg (halva segmentantalet, `GeoBuilder.segScale`) mot 8–10 k på Hög.
  Ingen efterbehandling, inga skuggor, texturer i 256².
- **Medel och Hög** ritar avfasade kanter, runda former, fasadrelief och detaljerade figurer,
  plus skuggpass och (Hög) GTAO:s djup- och normalpass, så geometrin räknas två till tre
  gånger. Fasadreliefen (`trim`) följer inte med i fjärr-LOD.
- Texturerna genereras när de används första gången: 11 ytor à 512² (256² på Låg) tar
  några hundra ms totalt vid start.

## Efter fas 9 (möbler, lösa föremål, NPC-avatarer)

Samma platser och mätmetod som fas 8 (alla pass, 30 bildrutor, spelet startat på respektive kvalitet).
"Staden" är samma punkt som fas 8:s Gamla stan.

| Plats | Låg | Medel | Hög |
|---|---|---|---|
| Takbyn | 179 / 65 k | 446 / 364 k | 920 / 1 049 k |
| Gamla stan | 196 / 79 k | 308 / 460 k | 894 / 1 730 k |
| Glasrevet | 77 / 31 k | 189 / 162 k | 356 / 427 k |
| Rostkrokarna | 86 / 39 k | 176 / 276 k | 350 / 779 k |

(draw calls / trianglar)

- **Utan avståndsgräns** gav möbleringen och de lösa föremålen nästan dubbla trianglar:
  Gamla stan 139 k på Låg, 720 k på Medel och 2,7 M på Hög. De lösa föremålen stod för
  hälften av Låg-siffran. Med gränsen (D112) ligger Låg och Medel inom 10–30 % av fas 8.
- **Hög** är 35–45 % tyngre i de tätaste områdena. Det kommer från möbler inom 104 m i
  skuggpasset och från de detaljerade figurerna (15–18 k trianglar var på Hög, 4–5 k på Låg).
- **Lösa föremål:** ett lager per chunk med en mesh per yta (högst 8 draw calls). Att plocka
  upp ett föremål bygger om lagret på under en millisekund.
- **Interiörer:** ungefär 3,2 k trianglar per rum på Hög (var 0,8 k) och 435 på Låg.
- **NPC-modeller** byggs på 22–50 ms första gången per utseende (300 ms för den allra första,
  inklusive uppvärmning) och cachas sedan.

## Efter fas 10 (realistisk grafik)

Fas 9 (main) och fas 10 byggdes och mättes med samma skript och vy: samma fyra platser
som tidigare, alla pass, medel över 30–60 bildrutor, spelet startat på respektive kvalitet.
Låg mättes två gånger med alla 97 chunks laddade; Medel och Hög en gång.

| Plats | Låg fas 9 | Låg fas 10 | Medel fas 9 | Medel fas 10 | Hög fas 9 | Hög fas 10 |
|---|---|---|---|---|---|---|
| Takbyn | 191 / 70 k | 192 / 67 k | 443 / 359 k | 469 / 340 k | 876 / 992 k | 507 / 508 k |
| Gamla stan | 201 / 82 k | 205 / 80 k | 312 / 465 k | 317 / 411 k | 841 / 1 619 k | 483 / 843 k |
| Glasrevet | 86 / 34 k | 85 / 34 k | 176 / 153 k | 173 / 137 k | 321 / 390 k | 197 / 205 k |
| Rostkrokarna | 107 / 48 k | 108 / 49 k | 177 / 273 k | 194 / 261 k | 375 / 801 k | 235 / 412 k |

(draw calls / trianglar)

- **Hög** har 40 % färre draw calls och ungefär hälften så många trianglar. Möbler och
  föremål är prototyper som batchas per chunk med bakade detaljer (D132–D134), och SSAO
  ritar inte längre om scenen för normaler (D130).
- **Medel** ligger inom ±10 % i draw calls och har 4–12 % färre trianglar.
- **Låg** har samma draw calls och trianglar som fas 9. Fotoytorna kostar däremot per pixel:
  i mjukvaru-GL tog en bildruta först 10–37 % längre tid än i fas 9. Efter att Låg slutade
  läsa ORM-kartan och en brusoktav (D136) är skillnaden 0–16 % (Takbyn 655 → 674 ms,
  Gamla stan 249 → 276, Glasrevet 280 → 329, Rostkrokarna 257 → 258; mjukvaru-GL, så bara
  förhållandet säger något). Två texturläsningar per pixel (färg och brus) plus en 1×1-mip
  är billigt på en mobil-GPU, och bildtakten är fortfarande låst till 30 på mobil (D118).
- **Nedladdning:** `core` (allt som behövs före första scenen) är 18,1 MB på Hög och 7,2 MB
  på Låg; JavaScript, CSS och Basis-avkodaren är 3,2 MB. Totalt 21,3 MB på Hög, under 25 MB.
  Inga zongrupper används ännu, så totalen är densamma (budget 200 MB).
- **Låg hämtar bara det Låg använder:** Poly Haven-möblerna (bara Medel/Hög) och
  fotodetaljatlasen hoppas över, och texturerna är högst 1024 px.

## Vad som ändrades (fas 6)

- **Vattenytans rutnät byggs om när kvaliteten ändras.** Tidigare låg Hög-rutnätet
  (192² rutor, 74 k trianglar) kvar om man bytte till Låg under spel. Ensamt halverade det
  trianglarna på Låg.
- **Strömningen har en tidsbudget per bildruta** (Låg 3 ms, Medel 5 ms, Hög 6 ms) utöver
  antalsbudgeten. Minst en chunk byggs varje bildruta. En LOD-chunk kostar ungefär lika
  mycket att bygga som en nära chunk (median 1,2–1,5 ms), så att räkna dem som en tredjedel
  gav ryck när man åkte båt.

## Kvar att göra (inte nödvändigt för målen)

- Möbler och skräp på Hög skulle kunna instansieras eller få en egen kortare skuggradie.

- Figurer har en mesh per material och led (för animationen). Avståndsbaserad LOD för
  figurer och instansierade fasaddetaljer skulle sänka Hög ytterligare.
- LOD-chunks genererar hela chunkens innehåll innan de förenklas. Ett eget LOD-pass skulle
  halvera kostnaden.
