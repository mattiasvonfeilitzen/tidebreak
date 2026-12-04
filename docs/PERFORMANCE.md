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

## Vad som ändrades

- **Vattenytans rutnät byggs om när kvaliteten ändras.** Tidigare låg Hög-rutnätet
  (192² rutor, 74 k trianglar) kvar om man bytte till Låg under spel. Ensamt halverade det
  trianglarna på Låg.
- **Strömningen har en tidsbudget per bildruta** (Låg 3 ms, Medel 5 ms, Hög 6 ms) utöver
  antalsbudgeten. Minst en chunk byggs varje bildruta. En LOD-chunk kostar ungefär lika
  mycket att bygga som en nära chunk (median 1,2–1,5 ms), så att räkna dem som en tredjedel
  gav ryck när man åkte båt.

## Kvar att göra (inte nödvändigt för målen)

- Figurer (fiender, NPC:er) är byggda av separata lådor per lem för animationen, ungefär
  9 meshar var. Att slå ihop dem skulle kräva skinning. Med 10–15 synliga figurer är det
  inte flaskhalsen.
- LOD-chunks genererar hela chunkens innehåll innan de förenklas. Ett eget LOD-pass skulle
  halvera kostnaden.
