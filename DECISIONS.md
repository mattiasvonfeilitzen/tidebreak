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


## Fas 2 – RPG-system

| # | Beslut | Motivering |
|---|--------|-----------|
| D32 | **Alla modifierare är `StatMods`-tabeller** (perks, kläder, rustningsmods, buffar) som summeras i `derive()` varje tick. Nycklar dokumenteras i `game/stats.ts`. | En enda väg för alla siffror; nya perks kräver bara data, och allt är enhetstestbart. |
| D33 | **Startpoäng = 21 totalt, 1–10 per attribut** (alltså minst 6 i "gratis"-ettor). Perk-poäng kan höja ett attribut (max 10 bas; kläder/buffar kan nå 15). | Uppdragets krav; liknar S.P.E.C.I.A.L. utan att kopiera det. |
| D34 | **Perk-raden = attributkrav** (rad R kräver attribut ≥ R), högre rangers kräver nivå. | Läsbar tavla; uppmuntrar att höja attribut. |
| D35 | **Utrustade föremål är taggade inventarieposter (`eq`)**, utbrutna ur högen vid behov. | Mods följer exakt den instans som används; sparformatet blir enkelt. |
| D36 | **Ny mod ersätter den gamla delen (den försvinner); standarddelen är gratis att sätta tillbaka.** | Enkelt och utan dubbelräknade komponenter; som i förlagan kostar experiment. |
| D37 | **Handelspris:** köp = värde × max(1,05; 1,6 − 0,04·Kar − bonus), sälj = värde × min(0,3 + 0,025·Kar + bonus; 0,85 × köpmultiplikatorn). | Aldrig en köp-sälj-loop; Karisma märks tydligt. |
| D38 | **Hackning som ordspel med likhet (rätt bokstav på rätt plats)**, stora knappar. 4 försök, spärr i 10 spelminuter. | Fungerar med pekskärm; svårighet via ordlängd/antal ord. |
| D39 | **Dyrkning med en enda dyrk och "vrid"-knapp** (dra för vinkel, håll för att vrida). | Två samtidiga styrningar är svårt på touch; en knapp + dra fungerar på alla enheter. |
| D40 | **Fokus-läge saktar världen inne i Game (`worldScale` 0,06 vid val, 0,3 vid utförande)** – inte hela spelloopen. | UI och kamera förblir följsamma; fiender, projektiler och tid kryper. |
| D41 | **Fokus-läget kräver laddat magasin och fritt skottfält** (siktlinje, inom 60 m och vapnets räckvidd); avbrott återbetalar poängen. | Tydlig regel, inga gratis skott. |
| D42 | **Smygattack ×2 (+perk) mot fiender som inte är i strid och har låg uppmärksamhet.** | Belönar smygande; enkel att förstå. |
| D43 | **Spelarens lemmar:** träffar slumpas på kroppsdelar; lem på 0 % = skadad. Lätta skador läker långsamt själv, skadade kräver medicin (≥30 HP-läkning lagar helt) eller sömn. | Konsekvens utan att bli tjatigt. |
| D44 | **Terminaler som styr ett lås** (`terminal`-fält på containern) låser upp alla containrar kopplade till terminalen via flaggan `remote:<id>`. Lästa loggar sparas som flaggor `log:<terminal>.<post>`. | Containrar har genererade id:n; flaggor är sparbara och kan användas av uppdrag. |
| D45 | **Sparformat v3:** `player.buffs`, `world.unlocked`, `world.vendors`, `equipped.armor`, `eq`-taggar. Migrering v2→v3 taggar utrustat vapen. | Allt nytt RPG-tillstånd måste överleva sparning. |
| D46 | **Ett pekarlås som beviljas efter att en ny panel öppnats släpps direkt**, och musrörelser de första 150 ms efter låsning ignoreras. | Chromium kan leverera låset sent och skicka ett falskt stort mushopp (orsakade CI-felet i fas 1). |


## Fas 3 – Värld

| # | Beslut | Motivering |
|---|--------|-----------|
| D47 | **Stora prefabs genereras klippta per chunk** (varje chunk bygger bara den del av en plats som ligger inom chunken). | Platser kan vara större än en chunk utan dubbel geometri eller beroende av laddningsordning. |
| D48 | **Interiörer byggs som rumskedjor (tema + frö) långt utanför staden**; utsidan döljs medan man är inne. Platsernas prefabs placerar ytterdörren. | Ingen handritad nivådesign behövs per interiör, men varje interiör är deterministisk och sparbar. |
| D49 | **Interiörvatten följer tidvattnet** med en offset per interiör; upphöjda rum blir luftfickor. | Knyter kärnmekaniken (tidvattnet) till utforskning: samma tunnel är torr vid ebb och dykzon vid flod. |
| D50 | **Sparformat v4:** `boat {x,z,yaw,hp,upgrades,cargo}`, `world.weather`, `world.salvaged`, anteckningar. Migrering v3→v4. | Båt, väder och bärgade vrak måste överleva sparning. |
| D51 | **Skärvan är ett eget fordon med enkel fysik** (gas, roder, drift, motstånd) och flytkraft från fyra vågprover; kollision mot världens lådor och mot havsbotten (djupgående 0,75 m). Däckets kollisionslådor finns bara när båten ligger still. | Stabilt i 60 Hz-loopen och billigt; man kan gå omkring på en parkerad båt utan att fysiken slåss med föraren. |
| D52 | **Varv på tre fasta kajer** (Takbyn, Kransjöns marknad, Riggen) i stället för vid varje bosättning. | Ger båten ett mål att resa till och en anledning att lämna startområdet. |
| D53 | **Lastrummet är en delad komponentkälla**: bänkar, båtuppgraderingar och byggläget tar komponenter från lastrummet först, sedan från ryggsäcken. Lastrummet räknas vid alla bänkar oavsett var båten ligger. Flytt mellan ryggsäck och lastrum sker via verkstadsmenyn på båten och vid bosättningarnas bänkar. | Uppdragets "delad lagring med bosättningar" utan ett separat logistiksystem; fas 5:s försörjningslinjer kan bygga på samma API. |
| D54 | **Bärgningsplatser ligger på chunk-rutnätet** (30 % av chunkar med ≥5 m djup, deterministiskt från koordinaten) och bärgas en gång (`world.salvaged`). | Oändligt hav utan handplacering; inget att spara förrän spelaren bärgar. |
| D55 | **Vädret är en tillståndsmaskin över speltid** (lugn 4–8 h, ibland storm 1,5–3,5 h, därefter 8–16 h lugn) med mjuk upp- och nedrampning. Stormranden har en stående storm (zonstil × 0,75). | Förutsägbart nog att planera båtresor kring, men inte ett schema. |
| D56 | **Stormdrönare:** spridning × (1 + storm·3) och vid storm > 0,5 en chans att skjuta närmaste andra fiende inom 30 m. | Uppdragets "drönare störs eller skjuter vänligt"; ger spelaren en anledning att slåss i storm. |
| D57 | **Slumpmöten släpper aldrig gående fiender på slumpade tak**: bara simmare, flygare och båtar; räder kommer med båt. Ett fientligt möte i taget, försvinner bortom 220 m, aldrig i fristäder. Dödade mötesfiender sparas inte. | Gående fiender på slumpade positioner fastnade eller hamnade i vattnet; möten ska inte fylla sparfilen. |
| D58 | **Snabbresa kostar speltid** (0,8 m/s till fots, 3,5 m/s med båt) och spärras i strid, inomhus och vid övervikt till fots (inte ombord – lastrummet bär). Ombord följer båten med och förtöjer i fritt vatten med fri himmel minst 22 m från platsen. | Tidvattnet gör tid till en resurs; båten ska alltid finnas där spelaren är. |
| D59 | **Säkert dykdjup 18 m (+ Djupdykare)**; under det skadar trycket. Djupet mörknar dimman; pannlampan lyser upp en ljuskägla och tonar dimman. | Djupet blir ett tydligt progressionshinder som perks och utrustning låser upp. |


## Fas 4 – Innehåll

| # | Beslut | Motivering |
|---|--------|-----------|
| D60 | **Unika vapen är vanliga vapendefinitioner med en inbyggd legendarisk effekt** (`unique(id, bas, effekt, ändringar)`) och delar basvapnets moddar. | Inga specialfall i strid eller verkstad; unika känns som ett bättre exemplar av något man känner igen. |
| D61 | **Legendariska effekter ligger på föremålsstacken** (`ItemStack.legendary`), inte på föremålstypen; sådana stackar slås aldrig ihop. | Samma jaktgevär kan finnas vanligt och "Tidvattnets"; lagras i sparfilen utan nya föremål. |
| D62 | **Fiendetyperna delas upp i arketyper** (`ai`): närstrid, avstånd, bombare, boss, drönare, kamikaze, torn, båt, orm/svärm, vattenrobot, mek. Nya typer är data + modell; beteendet återanvänds. | 20 fiendetyper utan 20 AI:er. |
| D63 | **Legendariska fiender slås deterministiskt per spawn-id** (4 % från nivå 5, upp till 10 %), aldrig bossar: ×3 HP, ×1,3 skada, guldring, släpper ett vapen eller en rustningsdel med slumpad legendarisk effekt (värdetak 80 + 30/nivå) plus kapsyler. | Samma plats ger samma utfall vid omladdning; belöningen skalar med spelaren. |
| D64 | **Fienders sprängladdningar** (bombare, Kaptenen, mekens raketer, pösare och kamikazedrönare vid död) går genom spelarens explosionskod med källan `enemy`: spelarens perks gäller inte, egna sidan tar halv skada, spelaren full. | En explosionskod; fiender kan skada varandra, vilket ger taktik. |
| D65 | **Story-bossar (Leviatan, mek) väntar på en världsflagga** (`requires` på spawn-gruppen); Kaptenen sitter i Rostbuktens fästning från start. | Huvudstoryn styr när de stora striderna händer; Kaptenen är en valfri tidig utmaning. |
| D66 | **Tidvaktare placeras inte som fiender i världen.** De dyker upp via uppdrag och anseende (fas 4c/4d). | Fraktionen ska gå att bli vän med; fasta fiendeläger skulle motsäga det. |
| D67 | **Anseende har fyra band** (≤−25 fientlig, <25 neutral, <70 vänlig, annars allierad). Ökat anseende hos en fraktion kostar hos dess rivaler (ökning × vikt); förluster sprider sig inte. Fientliga människor skjuter direkt; Konsortiets maskiner lyder bara allierade. Att skjuta en neutral fraktion ger −15 och gör hela gruppen inom 45 m fientlig; att döda ger −10. | Fraktionsval får konsekvenser utan att ett enda misstag låser ute en hel uppdragslinje. Maskinerna gör Konsortiet farligt länge, även för den som förhandlar. |
| D68 | **En kompanjon i taget.** De andra väntar i Takbyn (eller där man sa åt dem att vänta). Ordrar ges med V (gamepad: höger spak-klick, touch: ⚑): sikta på en fiende = anfall, på en plats = gå dit, annars = följ. Bära, vänta och gå hem sköts i deras dialog. | Designens ordrar (gå dit, anfall, bär, vänta) med en enda knapp; dialogen tar hand om det som inte är brådskande. |
| D69 | **Kompanjoner dör inte.** Vid 0 HP ligger de nere i 20 s och reser sig. | Ingen sparfil förstörs av en olycklig granat; personliga uppdrag (fas 4d) förblir möjliga. |
| D70 | **Gillande är data** (`likes: handling → poäng`) och mäts bara av den som är med. Vid 75 låses förmånen permanent; vid −50 lämnar de dig och kräver en Karisma-ursäkt (+40) innan de kommer tillbaka. | Personlighet utan skript per kompanjon; spelaren ser reaktionen direkt i HUD:en. |
| D71 | **ORCA-7:s uppgraderingar är föremål** som byggs vid elektronikbänken och installeras via ORCA:s dialog (pansar −40 % skada, bågurladdare +50 % skada, sonarkupol +1 Precision/+6 m säkert djup för spelaren medan ORCA är med). | Uppgraderingen sker vid elektronikbänken som designen säger, utan ett separat gränssnitt. |
| D72 | **NPC-scheman är rena data** (`schedule` per NPC med timmar, aktivitet, plats och valfritt tidvatten; `shelter` vid storm ≥ 0,45). Platserna (`spots`) kommer från prefaben; NPC:er går raka vägar via dörröppningar och kolliderar inte. | Takbyn lever (sover, äter, arbetar, fiskar vid flod) utan navmesh; schemat är enhetstestat. |
| D73 | **Vera Sunds tanker ligger i öppet vatten mellan Kransjön och Sänkan** (440, 150) och är en snabbresepunkt. | Designen placerar henne på en tanker; öppet vatten gör att båten behövs för att hitta henne första gången. |
| D74 | **Storyinnehållet ligger i moduler** (`src/data/story/{main,factions,sideA,sideB,radiant}.ts`), var och en med uppdrag, dialoger, placeringar, NPC:er och föremål. Texterna ligger i speglade filer under `src/i18n/sv/story/`. Kontraktet står i `docs/STORY.md`, och `tests/story.test.ts` validerar alla referenser och texter. | Flera personer (eller agenter) kan skriva innehåll parallellt utan konflikter, och ett trasigt id upptäcks i testet i stället för i spelet. |
| D75 | **Placeringar** (`PlacementDef`) sätter in NPC:er, föremål, objekt, anteckningar och fiender vid en plats när ett villkor gäller. De dyker upp inom 90 m, försvinner bortom 130 m och hamnar på en fri plats nära ankaret (eller i interiörens bortre rum). En använd placering sätter `used:<id>` och kommer inte tillbaka, utom med `repeat`. | Uppdrag kan ändra världen utan att prefaber eller platsdata ändras, och samma mekanism bär miljöberättande, bevis och bakhåll. |
| D76 | **Etappmål av typen `flag` uppfylls av sig självt** när flaggan sätts, och mål kan ha egna `effects`. Mål kan peka på `$variabel` (världsflaggan `var:<namn>`). | Dialogval och placeringar driver uppdrag utan speciallogik, och radiantuppdrag kan återanvända samma definition på olika platser. |
| D77 | **Radiantuppdrag** (rensa, rädda, leverera, bärga, försvara) tas från anslagstavlan i Takbyn. Platsen slumpas bland platser som passar spelarens nivå, bara ett jobb av varje typ kan pågå åt gången, och ett avslutat jobb nollställs när det tas igen. Belöningen är 30 + 8×nivå kapsyler, 50 + 12×nivå XP och +3 hos Flottan. | Det finns alltid något att göra mellan storyuppdragen, utan oändliga listor. Belöningen hålls lägre än för handskrivna uppdrag. |
| D78 | **Slutet väljs med världsflaggan `ending`**, som huvudstoryns sista dialog sätter. Epilogen är ett bildspel: slutets bilder (med villkor), sedan Takbyn (efter antal byggda objekt), en rad per kompanjon (nära, känd, lämnad), modulernas extrarader, eventuellt banden och en avslutning. Efteråt kan man spela vidare. | Valen och kompanjonerna syns i slutet utan ett separat system per slut. Att spela vidare låter sidouppdragen leva kvar. |
| D79 | **Ett pratmål som någon dialog uppfyller uttryckligen** (`completeObjective`) **väntar på det valet.** Andra pratmål uppfylls när samtalet stängs. Mängden räknas fram ur dialogdatan. | Att öppna och stänga ett samtal ska inte hoppa över ett val (ljuga eller erkänna, övertala eller hota). Enkla "prata med X"-mål behöver ändå ingen extra skriptning. |
| D80 | **En placering utan fri plats letar först inom 10 m och sedan inom 24 m** (föremål även djupare, ner på vrak). Finns inget att stå på i öppet vatten läggs en ponton ut: ett däck som är torrt vid högvatten och två steg som går att klättra upp på från vattnet vid alla tidvatten. Den provar några lägen i närheten och vänder stegen om något står i vägen. | Många platser är vrak och öppet vatten. Folk och ting ska alltid gå att nå, och en ponton i en dränkt stad kräver ingen förklaring. |
| D81 | **Fiender kan sätta en världsflagga när de dör** (`deathFlag`), till exempel `kaptenen_dod`. | Storyn minns att Kaptenen är död även om han dödades utanför ett uppdrag. |
| D82 | **Bosättningarna simuleras timme för timme i ren logik** (`game/settlementSim.ts`): produktion och förbrukning räknas per dag och förråden i bosättardagar. Efter lång frånvaro simuleras högst två dygn, och simuleringen är deterministisk (seed från världen). | Lätt att testa och förklara. En tidsgräns för ikappkörningen gör att man inte kommer tillbaka till en svulten by efter en lång resa. |
| D83 | **Inget sparformat behövde migreras:** alla nya fält i `SettlementState` (bosättare, förråd, kapsyler, skador, attack, önskemål, gräl, logg) och `suit` är valfria och fylls i av `ensure()` respektive när dräkten hittas. Sparversionen är kvar på 4. | Gamla sparfiler fungerar oförändrat. |
| D84 | **Elnätet är gemensamt för hela bosättningen** (ingen kabeldragning). Om det saknas el skalas alla elmaskiner ner i samma takt. Ledningsstolpar är dekor som ger lite lycka. | Kabeldragning med en blockig byggkontroll vore pill utan spelvärde, och avvägningen ligger redan i vilka maskiner man har råd att driva. |
| D85 | **Räder och varelseattacker:** är spelaren på plats iscensätts attacken med riktiga fiender från zonens pool, och de som stupar räknas som seger. Annars avgörs den direkt mot försvarsvärdet. En förlust halverar förråden och bryter maskiner, som lagas för halva byggkostnaden. | Det ger samma regler oavsett om man är där, och försvar lönar sig även när man är borta. |
| D86 | **Bosättare** har två egenskaper (av tolv), en specialisering (av sex) och ett jobb. Specialisten jobbar snabbast på sitt eget jobb. De kommer när det finns lediga sängar (fortare med rekryteringsradio) och går om de är olyckliga länge. Story-NPC:er räknas som bybor så länge en av deras placeringar sätter dem på platsen, så uppdragens utfall styr vem som bor kvar. | Utfallen ska märkas, och bybor ska inte behöva egna flaggor. |
| D87 | **Handelsrutter kräver en smugglare (eller Kvartermästare)** som jobbar på rutten. Mat och vatten jämnas ut längs rutten, och en gång per dygn kommer karavanen fram eller går förlorad (risken beror på hur farliga platserna är). Karavanen gör en daglig runda: sex timmar vid varje brygga och sex timmar ute på vattnet åt vardera hållet. Vid bryggan syns den som en pråm; ute på vattnet syns den bara på kartan. | En pråm som kör rakt genom den översvämmade staden skulle klippa genom hus. Kartan visar att rutten lever utan det. |
| D88 | **Flytande byggobjekt läggs på högvattenmärket** (och står på stolpar vid ebb) i stället för att följa tidvattnet. Vattenpumpen kräver öppet vatten inom 3 m (`nearWater`). | Saker som byggs ovanpå flottörer skulle annars hänga i luften vid ebb. |
| D89 | **Djuphavsdräkten** (`game/suit.ts`) är en ram som står i världen och som man kliver in i och ur (H, eller via Vågen). Ramen hittas på Rostkrokarnas containergård med slitet bålparti, hjälm och ben. Den har sex delar (en per kroppsdel) i tre märken, och varje del har hållbarhet och en modplats. Träffar tas av delen över den träffade kroppsdelen tills delen går sönder. Med hel hjälm och bål är dräkten tät: egen luft, 140 m till säkert djup och immunitet mot toxin. Kärncellen förbrukas snabbare i rörelse och snabbast i vatten (jetar). Gamla kärnceller går också att använda. Lagning och moddar kräver en egen bosättning. Inuti dräkten räknas bara underkläderna. | Det motsvarar originalets energirustning men passar havet: djup och luft är det dräkten ger. Kärncellerna konkurrerar med båten, generatorerna och moddarna om samma sällsynta komponent. |
