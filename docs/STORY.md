# TIDEBREAK: 2189 – Storykontrakt (fas 4d)

Det här dokumentet är det gemensamma kontraktet för allt storyinnehåll:
huvudstoryn, fraktionslinjerna, sidouppdragen, kompanjonsuppdragen,
radiantuppdragen, samlarobjekten och de fem sluten. Innehållet ligger i
moduler under `src/data/story/` med texter i `src/i18n/sv/story/`.

## 1. Ton

Mörk, melankolisk, med torr humor. Inga rena hjältar. Varje fraktion har
ett legitimt men problematiskt svar på frågan **vem ska kontrollera EBB?**
Repliker skrivs fullt ut på svenska (spelaren ser hela meningen). Undvik
anglicismer och kopior av befintliga spel, varumärken eller personer.
Spelaren kallas "Bärgaren". Ilse är spelarens syster (ingenjör); pappan
arbetade på HALCYON. Ingen svordomsorgie – en "fan" ibland är okej.

## 2. Bakgrund och huvudlinje

HALCYON var ett geotekniskt projekt som skulle rädda Meridian och i stället
dränkte den. Kvar finns **EBB**: HALCYONs geomotor i Djupet, som kan sänka
havsnivån lokalt – men bara genom att höja den någon annanstans. Ilse bär
åtkomstkoden (kalibreringsnyckeln i pappas verktygsväska, se mq01).
Konsortiet (Arkens elit) förde bort henne för att färdigställa EBB och
torrlägga området kring Arken. Twisten (mq07): Ilse har *frivilligt* gått
med på att hjälpa dem – Konsortiet lovade att Kransjön skulle skonas – men
hon tvekar när hon förstår vart vattnet tar vägen.

| # | id | Titel (förslag) | Kärna |
|---|----|-----------------|-------|
| 1 | mq01_flotten | Flotten | (finns) Prolog, drönarna tar Ilse. |
| 2 | mq02_takbyn | Takbyn | (finns) Hedda, bosättningstutorial. Belöningen startar **mq03_sankan**. |
| 3 | mq03_sankan | Spåret i Sänkan | Transportdrönaren störtade i tunnelbanan. Gå ner vid ebb (`sankan_metro`), hitta vraket, ta drönarkärnan (`drone_core`, finns redan som föremål). Kärnan är krypterad: "Vera Sund på tankern läser allt." |
| 4 | mq04_vera | Den som vet allt | Res till `vera_tanker`. Vera läser kärnan mot en tjänst (flera lösningar: betala, en tjänst åt henne, övertala). Kärnan visar: Ilse fördes till Arken; EBB nämns; HALCYON-labbet i Djupet har sanningen. Vera kan rekryteras som kompanjon (finns i `companionDialogues.ts`). |
| 5 | mq05_halcyon | Sanningen om EBB | Dyk till `halcyon_dome`, gå in i `halcyon_lab`, läs arkivet (objekt). Pappans röst i loggarna. Valfritt: hitta bakdörrskoden till Arkens nät (flagga `ark_backdoor`). |
| 6 | mq06_arken | Vägen in | Ta dig in i Arken. **Minst fyra lösningar** som alla sätter flaggan `ark_access`: fraktionshjälp (vänlig med flottan/tidvakt/barn), smyg (dyk in via `arken_wreck`), hack (objekt vid `arken_pier`, Teknik), våld (döda vakterna vid piren, tagg `pier`). |
| 7 | mq07_ilse | Systern | Inne i `arken_checkpoint`: hitta Ilse (NPC-placering). Twisten. Val i dialogen påverkar `ilse_bond`. Sätter `ilse_found`. Avslutas med att spelaren måste välja sida → startar mq08. |
| 8 | mq08_sidor | Vems vatten? | Prata med fraktionsledarna. Avslutas när flaggan `side_chosen` sätts (av något fraktionsuppdrag nr 3). |
| 9 | mq09_ebb | EBB | Finalen. Beroende på sida: Flottan/Konsortiet går via djupet (Leviatan vid `djupet_buoy`, sätt `boss_leviathan`), Tidvakt/Barn stormar Arken (meken vid `arken_pier`, sätt `boss_mech`). Sedan EBB-konsolen vid `abyss_station`/`abyss_lab` (objekt med dialog) där slutet väljs. |
| 10 | mq10_efter | Efter vattnet | Startas av slutvalet; sätter `ending` och kör `{ event: 'ending' }` → epilogen. |

### Sluten (`src/data/endings.ts`, text `endings.<id>.*`)

Slutvalet sker i EBB-konsolens dialog. Effekterna för ett slut är alltid:
`[{ setFlag: 'ending', value: '<id>' }, { completeQuest: 'mq09_ebb' }, { startQuest: 'mq10_efter' }, { event: 'ending' }]`.

* `flottan` – EBB delas: motorn körs långsamt och rättvist, alla tak får lite. Kräver `side_flottan`.
* `tidvakt` – EBB under Tidvaktarnas lås. Ordning, ransoner, tystnad. Kräver `side_tidvakt`.
* `konsortiet` – Arken torrläggs, resten av staden får vattnet. Kräver `side_konsortiet`.
* `barn` – EBB förstörs; havet får som det vill. Kräver `side_barn`.
* `ilse` (hemligt) – Ilse och spelaren förstör både EBB och Arkens monopol (öppnar Arkens lager och nät för alla). Kräver: `ilse_bond` ≥ 3, `ark_backdoor`, och att spelaren *inte* valt Konsortiet.

Varje slut har 4–6 bilder (slides) med villkor där det passar (t.ex. att en
kompanjon följde med, att Kaptenen dog). Gemensamma bilder om bosättningar
och kompanjoner läggs till av spelmotorn. Sidouppdrag lägger egna
epilograder via `epilogue` i sin modul (text `endings.extra.<id>`).

## 3. Fraktioner

| Fraktion | Hem | Ledare (ny NPC) | Linjens tema |
|---|---|---|---|
| flottan | takbyn | Hedda Varg (finns, `hedda`) | Dela vattnet, bygga, försvara. |
| tidvakt | storm_lighthouse | Kommendör (ny, `tidewatch`-outfit) | Teknik under lås, ordning, säkerhet. |
| konsortiet | arken_pier / Arken | Direktör (ny, `consortium`) – nås först efter `ark_access` | Torrt land för de få, effektivitet. |
| barn | kelp_chapel | Profet/Överstepräst (ny, `deepchild`) | Havet som gud, EBB är hädelse. |
| rostkrok | rost_fortress | Kaptenen (boss, finns som fiende) | Inte valbar. Går att muta/manipulera i sidouppdrag. |

Fraktionslinjer: 3 uppdrag per valbar fraktion, id `fl_<fraktion>_1..3`.
Uppdrag 1–2 kan göras när som helst efter mq04 (fraktionsvillkor ok).
Uppdrag 3 ("åtagandet") kräver flaggan `ilse_found`; när det avslutas:
`setFlag side_<fraktion>`, `setFlag side_chosen`, och `failQuest` på de
andra fraktionernas uppdrag 3 (om de är aktiva) – valet stänger andra
vägar. Anseende ändras med `{ faction: { id, delta } }` (rivaler påverkas
automatiskt vid ökning).

## 4. Moduler och ägarskap

| Modul | Data | Text | Innehåll |
|---|---|---|---|
| main | `src/data/story/main.ts` | `src/i18n/sv/story/main.ts` | mq03–mq10, EBB-konsolen, Ilse i Arken, sluten (`src/data/endings.ts`), Veras mq04-gren (får redigera `vera` i `src/data/companionDialogues.ts` och dess texter i `src/i18n/sv/companions.ts`). |
| factions | `src/data/story/factions.ts` | `src/i18n/sv/story/factions.ts` | 4 × 3 fraktionsuppdrag, nya ledar-NPC:er och deras dialoger, ett Rostkrok-mutuppdrag. |
| sideA | `src/data/story/sideA.ts` | `src/i18n/sv/story/sideA.ts` | 8 handskrivna sidouppdrag (se §6). |
| sideB | `src/data/story/sideB.ts` | `src/i18n/sv/story/sideB.ts` | 6 sidouppdrag, 4 kompanjonsuppdrag (`cq_rost`, `cq_vera`, `cq_orca`, `cq_maren`), 12 HALCYON-band (samlarobjekt) och utomhusanteckningar (miljöberättande). |
| radiant | `src/data/story/radiant.ts` | `src/i18n/sv/story/radiant.ts` | Radiantmallar (spelmotorn). |

Rör **inte** andra moduler eller motorkod. Varje modul exporterar
`story: StoryModule` (`quests`, `dialogues`, `placements`, `npcs`, `items`,
`epilogue`) och texterna `text` (`quests`, `dlg`, `npcs`, `items`, `story`,
och för main även `endings`).

Id-prefix: huvudstory `mq..`, fraktion `fl_..`, sidouppdrag `sq_..`,
kompanjon `cq_..`. Placeringar, NPC:er och föremål prefixas med uppdragets
id (t.ex. `sq_orkide_botanist`) så att inget krockar mellan moduler.

## 5. Format

### Uppdrag (`QuestDef`, se `src/data/types.ts`)
```ts
{ id: 'sq_exempel', type: 'side', giver: 'sq_exempel_anna', level: 6,
  stages: [
    { n: 10, objectives: [{ id: 'talk', kind: 'talk', target: 'sq_exempel_anna', at: 'kransjon_market' }], next: 20 },
    { n: 20, objectives: [
        { id: 'find', kind: 'interact', target: 'sq_exempel_lada', at: 'ferry_wreck' },
        { id: 'kill', kind: 'kill', target: 'sq_exempel_hajar', count: 3, at: 'ferry_wreck', optional: true },
      ], next: 30 },
    { n: 30, objectives: [{ id: 'flag', kind: 'flag', target: 'sq_exempel_beslut' }], next: 'done',
      branches: [{ when: { flag: 'sq_exempel_sanning' }, next: 40 }] },
    { n: 40, objectives: [...], next: 'done' },
  ],
  rewards: [{ xp: 200 }, { caps: 100 }, { faction: { id: 'flottan', delta: 5 } }] }
```
* Mål (`kind`): `talk` (prata med NPC – slutförs när dialogen stängs, eller via `completeObjective` i dialogen), `kill` (tagg på fiender), `collect` (föremål i ryggsäcken), `interact` (placering-id), `goto` (plats-id, `radius`), `flag` (världsflagga satt), `build`.
* `optional: true` för frivilliga mål. Ett steg går vidare när alla icke-frivilliga mål är klara. `branches` väljer nästa steg efter villkor. Varje mål kan ha `effects` (körs när målet klaras).
* Om ett steg bara har valfria vägar: lägg ett icke-frivilligt `flag`-mål och låt varje väg sätta flaggan (via målets `effects`, en dialog eller en placering).
* Text: `quests.<id>.title`, `.desc`, `.s<n>` (dagboksrad per steg), `.done`, `.obj.<målId>`.

### Dialoger (`DialogueDef`)
* Max 4 alternativ per nod. Noder med `redirect` väljer gren efter villkor. Färdighetskontroller: `check: { attr: 'cha'|'str'|'end'|'per'|'tec'|'ins', difficulty: 3..9, fail: '<nod>' }` (spelet lägger själv till "[Karisma 40%]" – skriv inte taggen i texten). `tone`: yes/no/sarcastic/question/neutral.
* Effekter i alternativ eller noder: `setFlag`, `addFlag` (tal), `give`/`take`, `caps`, `xp`, `startQuest`, `setStage`, `completeObjective`, `completeQuest`, `failQuest`, `faction`, `affinity`, `act` (kompanjonsreaktion: `kind`, `cruel`, `greedy`, `bribe`, `steal`, `help`, …), `openTrade`, `heal`, `event`.
* Villkor: `flag` (med `eq`/`gte`), `quest` (`stage`, `status`, `stageGte`), `item`, `attr`, `perk`, `tide`, `level`, `faction` (`gte`/`lte`), `affinity`, `caps`, `companion`, `not`, `any`, `all`.
* Text: `dlg.<dialogId>.<nodId>.text` och `dlg.<dialogId>.<nodId>.<alternativId>`.
* Ett alternativ utan `next` avslutar dialogen.

### NPC:er (`NpcDef`)
`{ id, faction, model: { body: 'm'|'f', skin: 0..4, hair: 0..3, hairColor: 0..4, outfit, height? }, dialogue, essential? }`
Outfits: diver, flottan, fisher, farmer, raider, player, brute, bomber, captain, tidewatch, consortium, deepchild, rost, broker, medic.
Text: `npcs.<id>.name`. NPC:er hamnar i världen genom en **placering** av typen `npc`.

### Placeringar (`PlacementDef`)
```ts
{ id: 'sq_exempel_anna', kind: 'npc', npc: 'sq_exempel_anna', at: 'kransjon_market', offset: [4, 0, -2] }
{ id: 'sq_exempel_lada', kind: 'object', look: 'crate', at: 'ferry_wreck', if: { quest: 'sq_exempel', stage: 20 },
  effects: [{ give: 'sq_exempel_brev' }] }
{ id: 'sq_exempel_hajar', kind: 'enemy', enemy: 'raider', count: 3, tag: 'sq_exempel_hajar', at: 'ferry_wreck', if: { quest: 'sq_exempel', stage: 20 } }
{ id: 'sq_exempel_lapp', kind: 'note', at: 'kranen', offset: [2, 0, 0] }
{ id: 'mq05_arkiv', kind: 'object', look: 'console', at: 'halcyon_lab', dialogue: 'mq05_arkiv' }
```
* NPC-placeringar kan ange `dialogue` för att öppna en annan dialog än NPC:ns vanliga (t.ex. Ilse i Arken: `{ kind: 'npc', npc: 'ilse', dialogue: 'mq07_ilse', ... }`).
* `at` är ett plats-id (utomhus, nära platsens position + `offset`; spelet letar själv upp närmaste fria golv) eller ett interiör-id (placeras i interiörens bortre rum).
* `if` styr när den finns. Föremål och objekt utan `repeat` försvinner när de använts; anteckningar finns kvar.
* Att använda ett objekt/föremål räknas som `interact` med placeringens id i uppdragsmotorn.
* `look`: console, crate, body, radio, relic, beacon, sensor, grave, tape, board.
* Fiendeplaceringar: `enemy` (typ), `count`, `tag` (som kill-mål räknar), valfri `level`. De dyker upp när spelaren är nära och villkoret gäller.
* Text: objekt/föremål `story.<id>.label` (t.ex. "Öppna lådan"), anteckningar `story.<id>.title` + `story.<id>.body`.

### Föremål (`ItemDef`)
Uppdragsföremål: `{ id: 'sq_exempel_brev', category: 'quest', weight: 0.1, value: 0, questItem: true, icon: '✉' }`. Text: `items.<id>.name`, `items.<id>.desc`.

## 6. Sidouppdrag

Minst 15 handskrivna sidouppdrag totalt (två finns redan: `sq_utkiken`,
`sq_konsum`). Varje uppdrag: egna karaktärer, ett moraliskt dilemma och
minst två lösningar (våld, övertalning, list, stöld, att gå därifrån).
Varje uppdrag sätter en utfallsflagga `<id>_utfall` (sträng) som epilogen
kan läsa, och ger en epilograd per utfall i modulens `epilogue`.

**sideA (8):**
1. `sq_fyren` – Fyrvaktarens dotter (`kransjon_lighthouse`): fyren tänds varje kväll, men av vem?
2. `sq_orkide` – Den sista orkidén (`glas_skygarden`): en botaniker och den sista orkidén i ett sjunket växthus/penthouse.
3. `sq_skuld` – Smugglarens skuld (`kransjon_market` → `takbyn`): före detta smugglare vill bli bosättare; hennes gamla gäng följer efter.
4. `sq_ekot` – Ekot i schaktet (`glas_offices`): en AI i en hissmotor tror att det är år 2120.
5. `sq_saltmarknad` – Saltmarknaden (`kransjon_market`): mordgåta på den flytande marknaden; flera misstänkta, ledtrådar, fel anklagelse har följder.
6. `sq_pumpen` – Pumphuset (`sankan_pumphouse`): pumparna håller ett kvarter torrt men dränker ett annat.
7. `sq_kranen` – Kranföraren (`kranen`): vem målade kranen gul igen, och varför?
8. `sq_flykting` – Avhopparen (`arken_wreck`/`ferry_wreck`): en Konsortiet-avhoppare ber om att få gömma sig; Konsortiet utlyser belöning.

**sideB (6):**
9. `sq_luftskepp` – Luftskeppets svarta låda (`storm_airship`/`storm_gondola`).
10. `sq_ubaten` – Tärnans besättning (`djupet_sub`/`djupet_sub_int`): överlevande i en luftficka.
11. `sq_brev` – Brevbäraren (flera zoner): brev som aldrig kom fram; ett av dem är en bekännelse.
12. `sq_tvillingar` – Tvillingarna i torrdockan (`rost_drydock`/`rost_yard`): syskon på var sin sida.
13. `sq_koren` – Den drunknade kören (`kelp_chapel`/`kelp_crypt`): sång som hörs vid ebb.
14. `sq_krabbkung` – Krabbkungen (`crab_flats`): krabbfarmare mot en jättekrabba som håller resten borta.

Kompanjonsuppdragen (sideB) startas av spelmotorn när affiniteten når 40:
* `cq_rost` – Kaptenens skuld: Rost vill göra upp med Kaptenen (`rost_fortress`, tagg `captain`). Rost kan ta hämnd eller välja att låta bli.
* `cq_vera` – Den gamla mappen: Veras förflutna hos Tidvaktarna (`storm_relay`). Ger flaggan `ark_backdoor` som ett möjligt utfall.
* `cq_orca` – Solnedgång 1: ORCA-7:s ursprungliga minne vid `glas_dronehub`; radera Konsortiets kod eller inte.
* `cq_maren` – Flickan i vattnet: Marens skuld till Kapellet (`kelp_chapel`/`kelp_crypt`); konfrontera Profeten eller rädda flickan i tysthet.

**Samlarobjekt (sideB):** 12 HALCYON-band (placeringar `kind: 'note'`, `look: 'tape'`, id `tape_01`..`tape_12`, effekter `[{ addFlag: 'halcyon_tapes', value: 1 }]`) utspridda i alla zoner, som tillsammans berättar HALCYONs historia (pappans kollegor, projektets beslut, kvällen då vattnet kom). Plus 8–10 utomhusanteckningar (miljöberättande) på platser utan uppdrag.

## 7. Världsflaggor (kontrakt mellan moduler)

| Flagga | Sätts av | Används av |
|---|---|---|
| `ilse_taken` | mq01 (finns) | — |
| `ebb_truth` | mq05 | fraktionsledarnas dialoger |
| `ark_backdoor` | mq05 (valfritt) eller cq_vera | hemliga slutet |
| `ark_access` | mq06 | Konsortiet-linjen, mq07 |
| `ilse_found` | mq07 | fraktionsuppdrag 3 |
| `ilse_bond` (tal, `addFlag`) | dialoger med Ilse (mq07, mq09) | hemliga slutet (≥ 3) |
| `side_flottan` / `side_tidvakt` / `side_konsortiet` / `side_barn` | fraktionsuppdrag 3 | mq09, sluten |
| `side_chosen` | fraktionsuppdrag 3 | mq08 |
| `boss_leviathan` / `boss_mech` | mq09 | bossplaceringar (finns) |
| `ending` (sträng) | EBB-konsolen | epilogen |
| `<sq-id>_utfall` (sträng) | sidouppdrag | epilogen |
| `kaptenen_dod` | den som dödar Kaptenen (cq_rost/fl_flottan_3) | epilogen |

## 8. Platser

| id | zon (nivå) | typ | namn – beskrivning | fiender (#tagg) |
|---|---|---|---|---|
| family_raft | kransjon (1–5) | landmark | Familjeflotten – Hem. Fyra tunnor, ett segel och allt du äger. |  |
| bus_wreck | kransjon (1–5) | wreck | Bussvraket – Linje 4 mot Centralen. Slutstation: botten. | 2× mudcrab #bus |
| takbyn | kransjon (1–5) | settlement | Takbyn – Fria Flottans by på taket av ett gammalt varuhus. |  |
| rust_lookout | kransjon (1–5) | poi | Rostkrokarnas utkik – Plåt, eld och dålig utsikt över grannarnas affärer. | 4× raider #lookout |
| crab_flats | kransjon (1–5) | poi | Krabbtorget – Ett köpcentrum som krabborna tog över. De betalar ingen hyra. | 5× mudcrab #flats |
| drone_mast | kransjon (1–5) | poi | Reläntennen – Konsortiets mast. Den lyssnar. | 3× scout_drone #mast |
| sunken_konsum | kransjon (1–5) | poi | Sjunkna Konsum – Öppet vid ebb. Medlemsrabatten gäller inte längre. | 2× mudcrab #konsum |
| kranen | kransjon (1–5) | landmark | Kranen – Den syns från hela sjön. Ingen vet vem som målade den gul igen. |  |
| kransjon_market | kransjon (1–5) | landmark | Flytmarknaden – Flottar ihopsurrade med rep och goodwill. Allt är till salu, även goodwillen. |  |
| ferry_wreck | kransjon (1–5) | wreck | Färjevraket – Pendelfärjan som aldrig kom fram. Passagerarna gav upp väntan för länge sedan. | 3× mudcrab #ferry |
| kransjon_lighthouse | kransjon (1–5) | landmark | Östra fyren – Någon tänder den varje kväll. Ingen har sett vem. |  |
| glas_dronehub | glasrevet (6–14) | poi | Drönarnavet – Konsortiets landningsplatta. Drönarna laddar här, i ordnade rader, som duktiga barn. | 5× scout_drone #glashub, 2× sentry_turret #glashub, 2× kamikaze_drone #glashub |
| glas_skygarden | glasrevet (6–14) | poi | Takträdgården – Ett penthouse med pool och utsikt. Poolen är full av alger, utsikten av vatten. | 3× raider #skygarden |
| glas_helipad | glasrevet (6–14) | poi | Helikopterplattan – Sista flyget härifrån lyfte aldrig. Det ligger kvar på sidan, som en död insekt. | 3× scout_drone #helipad, 1× sentry_turret #helipad, 2× consortium_guard #helipad |
| glas_camp | glasrevet (6–14) | poi | Höga lägret – Plundrare som tog hissen upp och bestämde sig för att stanna. | 5× raider #glascamp, 1× raider_bomber #glascamp |
| glas_plaza_wreck | glasrevet (6–14) | wreck | Torgvraket – En polisbåt mitt på det dränkta torget. Utryckningen blev kortare än planerat. | 3× mudcrab #plaza |
| sankan_station | sankan (4–10) | dungeon | Sänkans station – Tunnelbanan. Vid ebb går den att gå ner i. Vid flod går den inte att komma upp ur. | 3× mudcrab #station, 2× bloater #station, 1× eel_swarm #station |
| sankan_viaduct | sankan (4–10) | poi | Viadukten – Höjdbanan står kvar, nästan. Ett tåg står kvar, nästan helt. | 4× raider #viaduct |
| sankan_pumphouse | sankan (4–10) | dungeon | Pumphuset – Stadens sista försök att hålla havet ute. Pumparna går fortfarande, av gammal vana. | 2× mudcrab #pump, 2× raider #pump |
| sankan_camp | sankan (4–10) | poi | Sänkans läger – Rostkrokarnas utpost. De tar tull av allt som flyter förbi. | 5× raider #sankancamp, 1× raider_brute #sankancamp |
| sankan_stash | sankan (4–10) | stash | Pontongömman – En presenning, en ponton och någons förhoppningar om att ingen ska titta. |  |
| vera_tanker | sankan (4–10) | landmark | Tankern Solvik – En oljetanker för ankar mellan Kransjön och Sänkan. Ombord säljer Vera Sund det som inte syns. |  |
| rost_ship | rostbukten (5–12) | dungeon | Kantrade Ymer – Containerfartyget som vände sig upp och ner. Rostkrokarna bor på kölen och kallar det slott. | 6× raider #ship, 2× raider_bomber #ship, 1× raider_brute #ship |
| rost_yard | rostbukten (5–12) | poi | Containergården – Lådor staplade på lådor. Någonstans i dem finns något värdefullt. Statistiskt. | 4× raider #yard, 1× raider_brute #yard |
| rost_fortress | rostbukten (5–12) | poi | Krokborgen – Rostkrokarnas högkvarter. Barrikaderna är svetsade av allt de stulit. | 7× raider #fortress, 2× raider_brute #fortress, 1× raider_bomber #fortress, 1× raider_captain #captain |
| rost_drydock | rostbukten (5–12) | wreck | Torrdockan – Inte så torr längre. Båten som låg på varv ligger kvar på botten. | 3× mudcrab #drydock |
| rost_crane | rostbukten (5–12) | landmark | Hamnkranen – Lyfter ingenting sedan 2150. Gör det med stil. |  |
| rost_lighthouse | rostbukten (5–12) | landmark | Västra fyren – Släckt. Rostkrokarna gillar när fartyg går på grund. |  |
| kelp_greenhouse | kelpskogen (8–16) | poi | Växthuset – Någon försöker odla något som inte är kelp. Det är ett ensamt arbete. |  |
| kelp_chapel | kelpskogen (8–16) | poi | Svartvattens kapell – Kyrkan i förorten. Nu tillber de något annat, något som andas under vattnet. | 5× deep_child #chapel |
| kelp_nest | kelpskogen (8–16) | poi | Boet – Två villor, ett gemensamt problem. Det rör sig i kelpen. | 7× mudcrab #nest, 3× kelp_creeper #nest, 2× bloater #nest |
| kelp_wreck | kelpskogen (8–16) | wreck | Skolbåten – Skärgårdsbåten som körde barnen till skolan. Den stannade på vägen. | 3× mudcrab #kelpwreck, 2× kelp_creeper #kelpwreck |
| kelp_stash | kelpskogen (8–16) | stash | Fiskarens gömma – Förankrad utanför förorten, där ingenting med fler än två ben brukar simma. |  |
| halcyon_dome | djupet (12–20) | dungeon | HALCYON – Forskningsstationen på botten. Ljuset är på. Ingen svarar. | 4× mudcrab #halcyon, 2× water_robot #halcyon, 1× eel_swarm #halcyon |
| abyss_station | djupet (12–20) | dungeon | Avgrundsstationen – HALCYONs lillasyster. Djupare, mörkare och ännu tystare. | 3× mudcrab #abyss, 1× deepneck #abyss, 2× water_robot #abyss |
| djupet_rig | djupet (12–20) | poi | Riggen – En borrplattform över avgrunden. Bärgarna här dyker efter det som ingen borde ta upp. | 4× raider #rig |
| djupet_buoy | djupet (12–20) | landmark | Varningsbojen – Röd, blinkande, ignorerad. Under den: HALCYON. | 1× leviathan #leviathan (kräver boss_leviathan) |
| djupet_sub | djupet (12–20) | wreck | Ubåtsvraket – En forskningsubåt som tog genvägen till botten. | 2× mudcrab #sub, 2× eel_swarm #sub |
| arken_ark | arken (15–25) | landmark | Arken – Konsortiets arkologi. Porten är stängd. Den har alltid varit stängd. |  |
| arken_pier | arken (15–25) | poi | Kontrollpiren – Där Arken möter resten av världen: med skannrar och drönare. | 4× scout_drone #pier, 4× consortium_guard #pier, 2× sentry_turret #pier, 1× consortium_mech #mech (kräver boss_mech) |
| arken_wreck | arken (15–25) | wreck | Patrullbåten – Någon försökte närma sig Arken utan tillstånd. En gång. | 2× scout_drone #arkwreck, 2× water_robot #arkwreck |
| storm_relay | stormranden (18–30) | poi | Stormreläet – Ett torn som dricker blixtar. Någon har kopplat det till något. | 4× scout_drone #relay, 3× kamikaze_drone #relay, 1× sentry_turret #relay |
| storm_airship | stormranden (18–30) | poi | Luftskeppet – Konsortiets fraktskepp, nedtaget av stormen. Lasten är spridd över ruinerna. | 3× raider #airship, 3× mudcrab #airship |
| storm_camp | stormranden (18–30) | poi | Stormlägret – De som bor här är antingen modiga, dumma eller båda. Mest båda. | 6× raider #stormcamp |
| storm_lighthouse | stormranden (18–30) | landmark | Sista fyren – Världens kant, nästan. Bortom den finns bara storm. |  |
| storm_wreck | stormranden (18–30) | wreck | Bärgarnas grav – Ännu ett bärgningsfartyg som trodde att stormen skulle lägga sig. | 4× mudcrab #stormwreck, 1× deepneck #stormwreck |

| interiör | plats | tema | namn |
|---|---|---|---|
| konsum_storage | sunken_konsum | store | Konsums lager – Lagret bakom kassorna. Pallarna står kvar, prislapparna sitter kvar, och någon har sorterat konservburkarna efter bäst före-datum. Vid ebb är det nästan torrt. |
| sankan_metro | sankan_station | metro | Sänkans tunnelbana – Perrongerna andas med tidvattnet. Vid ebb går man torrskodd mellan spåren, vid flod simmar man, och tåget på spår två väntar fortfarande på avgångssignal. |
| sankan_pump | sankan_pumphouse | pump | Pumphuset – Stadens sista tidvattenpumpar. Någon har smort dem varje vecka i många år, och de går fortfarande, fast ingen längre minns vad de ska skydda. |
| rost_hull | rost_ship | hull | Ymers inre – Korridorerna går upp och ner. Dörrarna sitter vid golvet, lamporna vid fötterna, och någonstans längre in har Rostkrokarna gömt det de inte vill dela med varandra. |
| rost_hall | rost_fortress | fortress | Krokborgens hall – Under Krokborgens tak sitter Rostkrokarnas makt: en tron av bildäck, en skuldtavla som täcker en hel vägg och folk som ständigt räknar på varandra. |
| glas_offices | glas_helipad | office | Helikoptertornet – Kontorsvåningar från tiden före vattnet. Skrivborden står i raka rader, skärmarna är svarta, och utrymningsplanen på väggen visar fortfarande en röd prick: Du är här. |
| kelp_crypt | kelp_chapel | crypt | Kapellets krypta – Under Svartvattens kapell står vattnet svart och stilla mellan gravarna. Någon har tänt ljus längs kanten, och det luktar tång och stearin. |
| kelp_cellar | kelp_nest | cellar | Boets källare – Källaren under familjen Nyqvists villa. Hyllor med syltburkar, en tvättstuga full av kelp och en igenmurad dörr till pannrummet, som någon har knackat på från fel sida. |
| halcyon_lab | halcyon_dome | lab | HALCYON – Forskningsstationen på Djupets botten. Lamporna lyser, luftfickorna håller och ventilationen surrar som om någon fortfarande andades här. |
| abyss_lab | abyss_station | lab | Avgrundsstationen – HALCYONs djupare syster. Trycket knakar i väggarna, och tystnaden här nere är så tät att den nästan går att andas. |
| djupet_sub_int | djupet_sub | sub | Ubåtsvraket – Forskningsubåten Tärnan ligger på sidan i dyn. Inuti finns en enda luftficka, tre kojer och för lite plats för panik. |
| arken_checkpoint | arken_pier | konsortiet | Kontrollpiren – Konsortiets vaktstation vid Arkens fot. Allt är vitt och rent, och en röst i högtalaren påminner vänligt om att ansökningar inte tas emot på plats. |
| storm_gondola | storm_airship | gondola | Luftskeppets gondol – Fraktgondolen ligger på sned i ruinerna medan stormen sliter i resterna av ballongen. Lasten är utspridd, och manifestet är tydligt med att den inte var din. |

Fiendetyper: mudcrab, raider, raider_brute, raider_bomber, raider_captain (boss), raider_skiff, scout_drone, kamikaze_drone, sentry_turret, consortium_guard, consortium_mech (boss), tidewatch_soldier, deep_child, kelp_creeper, kelp_serpent, eel_swarm, bloater, deepneck, water_robot, leviathan (boss).

Befintliga NPC:er: `ilse`, `hedda`, `tomas`, `nell`, `bosse` (Takbyn), kompanjonerna `rost`, `vera`, `orca`, `maren`.

## 9. Kontroll

```bash
npx tsc --noEmit && npx vitest run tests/story.test.ts && npx eslint src/data/story src/i18n/sv/story
```
Testet `tests/story.test.ts` kontrollerar alla referenser och att varje text finns.
