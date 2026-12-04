# Bosättningar – kontrakt (fas 5)

Läs också `docs/GAME_DESIGN.md` §2.7 och `docs/STORY.md` (ton, format för uppdrag/dialoger/placeringar).
Ton: mörk och melankolisk med torr humor. Inga befintliga spel eller varumärken.

## Platser
| id (settlement) | location | Zon | Hur den blir spelarens |
|---|---|---|---|
| `takbyn` | `takbyn` | Kransjön | från start |
| `pontonen` | `pontonen` | Kransjön/Sänkan (öppet vatten) | uppdrag `st_pontonen` sätter flaggan `settlement:pontonen` |
| `sigrid` | `sigrid` | Rostbukten (öppet vatten) | uppdrag `st_sigrid` → `settlement:sigrid` |
| `vattentornet` | `vattentornet` | Sänkan eller Kelpskogen | uppdrag `st_vattentornet` → `settlement:vattentornet` |
| `observationsdacket` | `observationsdacket` | Glasrevet, sent (nivå 15+) | uppdrag `st_observationsdacket` → `settlement:observationsdacket` |

`SettlementDef` (`src/data/types.ts`) i `src/data/settlements.ts`:
`claim: { flag: 'settlement:<id>' }` och `maxSettlers` (8–14). `danger` 0–1 styr räder och varelser vid högvatten.
`dock` är förtöjning i fritt vatten, offset från platsen. `spots` är 5–8 ståplatser på byggytan, offset från platsen.
`half`/`minY`/`maxY` är byggytan; den ska vara plan och gångbar, och flottörer (`pier_floater`) ska kunna läggas utåt på vattnet där det passar.

Platserna läggs i `src/data/zoneLocations.ts` med `kind: 'settlement'`, `fastTravel: true` och en ny prefab i `src/world/zonePrefabs.ts`.
Varje plats ska ha en gångbar, plan yta (byggyta) med kollision.
Platsnamn: `locations.<id>.name` och `locations.<id>.desc`, i samma fil som de andra platsnamnen.

## Uppdrag för att ta över en plats
Ett storymodul-par: `src/data/story/settlements.ts` och `src/i18n/sv/story/settlements.ts`, i samma format som de andra modulerna (se `docs/STORY.md`).
Ett uppdrag per plats (`type: 'side'`). Det sista steget eller valet sätter `settlement:<id>` (`{ setFlag: 'settlement:<id>' }`).
Det ska finnas en NPC eller en anteckning som startar det, och olika lösningar där det passar.
`validateContent` och `tests/story.test.ts` ska vara gröna.

## Byggobjekt (minst 50 totalt; i dag 31)
`src/data/buildables.ts`, modeller i `src/render/models/buildables.ts` (`drawBuildable`, ett `case` per `model`), namn i `build.<id>.name` (samma ställe som `floor_wood`).
Nya fält i `BuildableDef`:
* `work`: kräver en bosättare med jobbet för att producera (`'food'` grödor, `'defense'` vaktposter, `'shop'` stånd, `'clinic'` sjukbädd).
* `tidal`: el skalas med hur snabbt tidvattnet ändras (tidvattenturbin).
* `beacon`: rekryteringsradio.
* `needsSpec`: kräver en bosättare med specialiseringen.
* `power`: elbehov.
* `provides`: resurser.

Elnätet är gemensamt för hela bosättningen (ingen kabeldragning); ledningsstolpar är dekor som ger lite lycka.
Ge befintliga grödor `work: 'food'` och vaktposten `work: 'defense'`.
Behövs minst: fönstervägg, dörr, metalltrappa, stege, stor flottör, plåttak, svampodling, vattenpump (vid vatten), solpanel, tidvattenturbin (`tidal`), vindsnurra, ledningsstolpe, harpuntorn och automatkanontorn (`provides.defense`, `power`), larmsiren, rekryteringsradio (`beacon`), våningssäng, marknadsstånd (`work: 'shop'`), sjukbädd (`work: 'clinic'`, `needsSpec: 'doctor'`), bar, strålkastare, lykta, matta, hylla, krukväxt, bänk och banderoll.
Kostnader i komponenter (`Component` i types.ts); sällsynta komponenter (sällsynt legering, kärnceller, fiberoptik) bara till de bästa objekten.

## Texter för bosättare och händelser
`src/i18n/sv/settlements.ts`, exporterar `settlementsText` (läggs in under nyckeln `settlement` i sv.ts):
* `names.first` (minst 60, blandade svenska och nordiska förnamn), `names.last` (minst 40, efternamn och binamn som "Tångnäve").
* `traits.<id>.name/desc` för alla `SettlerTrait`, `specs.<id>.name/desc` för alla `SettlerSpec`, `jobs.<id>` för alla `SettlerJob`.
* `barks.<trait>`: 3–4 korta repliker per egenskap, som bosättaren säger när man pratar med hen. `barks.unhappy`, `barks.happy` likaså.
* `events`, med parametrarna `{s}` = bosättningens namn, `{n}` = bosättarens namn, `{item}` = föremål, `{x}` = antal:
  * `raid.incoming`, `raid.won`, `raid.lost`
  * `creatures.incoming`, `creatures.won`, `creatures.lost`
  * `storm.damage`
  * `conflict.start`, `conflict.resolved`
  * `request.ask`, `request.done`
  * `arrive`, `leave`, `hungry`, `thirsty`, `caravan.arrived`, `caravan.lost`

## Kontroll
`npx tsc --noEmit && npx vitest run && npx eslint <dina filer>`. Kör inte prettier.
