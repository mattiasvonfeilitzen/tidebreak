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

## Vad som ändrades (fas 6)

- **Vattenytans rutnät byggs om när kvaliteten ändras.** Tidigare låg Hög-rutnätet
  (192² rutor, 74 k trianglar) kvar om man bytte till Låg under spel. Ensamt halverade det
  trianglarna på Låg.
- **Strömningen har en tidsbudget per bildruta** (Låg 3 ms, Medel 5 ms, Hög 6 ms) utöver
  antalsbudgeten. Minst en chunk byggs varje bildruta. En LOD-chunk kostar ungefär lika
  mycket att bygga som en nära chunk (median 1,2–1,5 ms), så att räkna dem som en tredjedel
  gav ryck när man åkte båt.

## Kvar att göra (inte nödvändigt för målen)

- Figurer har en mesh per material och led (för animationen). Avståndsbaserad LOD för
  figurer och instansierade fasaddetaljer skulle sänka Hög ytterligare.
- LOD-chunks genererar hela chunkens innehåll innan de förenklas. Ett eget LOD-pass skulle
  halvera kostnaden.
