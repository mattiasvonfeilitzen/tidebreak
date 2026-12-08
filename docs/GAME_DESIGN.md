# Uppdrag: Bygg spelet TIDEBREAK: 2189

> Originaluppdraget, sparat i fas 0 så att en ny session kan återuppta arbetet.
> Läs även `PROGRESS.md` och `DECISIONS.md`.

Du ska bygga ett komplett, spelbart 3D-FPS-RPG för webbläsare och mobil, strukturellt mycket likt Fallout 4 men i en översvämmad framtidsvärld. Arbeta helt självständigt från tom mapp till färdigt spel. Fråga mig inte om något: fatta rimliga beslut, dokumentera dem i `DECISIONS.md` och fortsätt. Sluta inte förrän alla faser nedan är klara eller du verkligen inte kan komma längre. Spelet ska vara spelbart efter varje fas.

## 1. Teknik (fastslaget, ändra inte)

* Språk/verktyg: TypeScript (strict), Vite, Three.js. Inga andra tunga ramverk. Fysik och kollision gör du själv (kapsel mot AABB/höjdfält, raycasts), eller med `three-mesh-bvh` om det behövs.
* Plattformar: Webbläsare på desktop (mus + tangentbord, Pointer Lock) och mobil (touch). Bygg det som PWA (manifest, service worker, offline, installerbart, liggande läge, helskärm).
* **Tillgångar (ändrat i fas 10, ersätter "Inga externa tillgångar"):**
  * Grafiken går från stiliserad low poly mot realism. Ljud och musik syntetiseras fortfarande med Web Audio API.
  * Hämta bara CC0-tillgångar, och bara från Poly Haven (HDRI, material, modeller) och ambientCG (material). Inga andra källor, inget med oklar licens och ingen Mixamo.
  * Uppladdade vapenpaket i `assets/source/`: läs licensen i varje paket. Använd bara CC0 eller CC BY; CC BY krediteras i spelets eftertexter. Hoppa över NC, ND och oklar licens, och notera det.
  * Varje tillgång förs in i `ASSETS.md` med källa, URL, upphovsperson och licens.
  * Arkitekturen, båten och fraktionssymbolerna designas själv (procedurellt). Möbler, tunnor och skrot får vara utvalda CC0-modeller från Poly Haven.
  * Detaljer bakas i normal- och ytkartor på enklare modeller, och möbler och föremål som upprepas instansieras. PBR-material, HDRI-ljus, efterbehandling (SSAO, bloom, filmisk tonmappning, volymetrisk dimma) och förbättrat vatten.
  * Människor har realistiska proportioner, men de flesta bär dykmasker, gasmasker eller huvor som passar miljön.
  * Vapen: de uppladdade modellerna används inte som hela riktiga vapen. De delas upp i delar (mekanism, pipa, kolv, magasin, sikte, mynning) som sätts ihop till egna, lappade och ombyggda vapen för år 2189 enligt vapenlistan nedan. Inga riktiga vapennamn eller märken i spelet, och inga vapenmodeller hämtas från nätet. Varje mod syns på vapnet. Delarna får nötta PBR-material (rost, tejp, saltavlagringar) från Poly Haven och ambientCG.
  * Optimering: texturer högst 2k (1k på mobilkvalitet), komprimerade till KTX2/Basis. Modeller som glTF med Meshopt eller Draco. Vapen har ett eget LOD-steg för tredje person och som loot på marken. Tillgångar laddas per zon. Budget: under 25 MB före första spelbara scen, under 200 MB totalt. Mobilen ska klara 30 fps; Låg får vara betydligt enklare.
  * Ursprunglig regel (fas 0–9): "Inga externa tillgångar. Bygg alla modeller procedurellt med low-poly-geometri, alla texturer procedurellt och allt ljud med Web Audio API. Stilen ska vara stiliserad low-poly med starkt atmosfäriskt ljus, dimma och vattenreflektioner."
* Prestanda: 60 fps på desktop och minst 30 fps på en mellanklassmobil. Använd chunk-streaming av världen, LOD, instancing, frustum culling och objektpooler. Lägg till grafikinställningar (Låg/Medel/Hög) och välj automatiskt Låg på mobil.
* Arkitektur: Datadriven. Allt innehåll (vapen, föremål, fiender, uppdrag, dialoger, perks, byggobjekt, recept) ligger i typade datafiler under `src/data/`, så att nytt innehåll kan läggas till utan att motorn ändras. Använd ett enkelt ECS eller en tydlig system/komponent-uppdelning. All spelartext ligger i `src/i18n/sv.ts` (svenska som standard) med stöd för att lägga till `en.ts`.
* Spara/ladda: IndexedDB med flera sparplatser, autospar vid zonbyte och sömn, plus export och import av sparfil som JSON. Ha med en versionsnummerad sparstruktur med migrering.
* Kvalitet: ESLint och Vitest för spellogik (strid, crafting, statistik, uppdragstillstånd, bosättningsekonomi, sparning). Lägg till ett Playwright-röktest som startar spelet headless, går igenom huvudmenyn, laddar in världen, rör spelaren, skjuter, öppnar Pip-motsvarigheten och sparar, och som tar skärmdumpar.

## 2. Speldesign

### 2.1 Premiss
År 2189. Klimatkollapser och det misslyckade geotekniska projektet HALCYON har dränkt världen. Spelet utspelar sig i den sjunkna megastaden Meridian, där skyskrapor sticker upp ur grönsvart vatten. De överlevande bor på hustak, flytande plattformar och rostande fartyg.

Spelaren är en Bärgare, en bärgningsdykare. I prologen attackeras familjens flotte av Konsortiets drönare. Spelarens syster Ilse, ingenjör, förs bort eftersom hon bär åtkomstkoden till EBB: HALCYON:s geomotor, som kan sänka havsnivån lokalt, men bara genom att höja den någon annanstans. Spelaren skapar sin karaktär (namn, utseende i enkel form, startattribut) och ger sig ut för att hitta henne.

Kärnkonflikten: Vem ska kontrollera EBB? Varje fraktion har ett legitimt men problematiskt svar. Det finns inga rena hjältar.

### 2.2 Det nya jämfört med Fallout 4 (bygg in det ordentligt, det är spelets identitet)
1. **Tidvattensystemet.** En dygnscykel tar 24 minuter i realtid (går att ställa in) och har två tidvatten. Vattennivån stiger och sjunker fysiskt i världen. Vid ebb frilagas gator, lägre våningar, tunnelbaneingångar och dolda förråd, så man kan gå där man annars måste ta båt. Vid flod blir båtrutter tillgängliga, vissa platser kan bara nås dykande och fiender rör sig annorlunda. Visa en tidvattentabell i spelarens handdator. Vissa uppdrag och förråd kräver ett visst tidvatten. Man kan vänta och sova till ett visst tidvatten.
2. **Svartvatten** (motsvarar strålning). Förorenat vatten, ätande av ofiltrerad mat, sår från mutanter och dykning i förorenade zoner bygger upp Toxin, som sänker max-HP. Det motverkas med filterpiller, rent vatten och avgiftningsstationer i bosättningar.
3. **Saltstormar** (motsvarar radstormar). De ger sämre sikt, slår ut eller förstärker drönare slumpmässigt (de blir störda och friendly fire uppstår), höjer Toxin utomhus och höjer vågorna så att båten skadas.
4. **Båten som mobil bas.** Spelarens båt, Skärvan, går att uppgradera: skrov, motor, lastrum (delad förvaring med bosättningar), monterat vapen, sonar som visar loot och fiender under ytan, vinsch för att bärga vrak, samt en liten verkstad ombord. Båtstrider mot plundrarbåtar och havsvarelser ska finnas.
5. **Dykning.** Syremätare, tryck och djup (djupare kräver bättre utrustning), begränsad sikt, ljuskägla, harpunvapen och dämpade ljud under vattnet. Undervattensinteriörer har luftfickor.
6. **Djuphavsdräkt** (motsvarar Power Armor). En exoskelettdräkt som drivs av kärnceller (motsvarar fusion cores). Den ger djupdykning, stor skada och bärförmåga. Dess delar har egen hållbarhet och egna mods.

### 2.3 Attribut och nivåer (motsvarar SPECIAL)
Det finns sex attribut, 1–10 vardera, med 21 poäng vid start: Styrka (närstrid, bärvikt), Uthållighet (HP, syre, Toxin-tålighet), Precision (avståndsskada, Fokus-träff), Teknik (crafting, hacking, energivapen), Karisma (priser, dialog, bosättare), Instinkt (krit, loot, Fokus-poäng).

XP kommer från strid, uppdrag, crafting, byggande, upptäckter och hackning. Varje nivå ger en perk-poäng.

Perk-tavla: 6 kolumner × 6 perks (36 perks), var och en med 2–4 rankningar. En perk kräver att attributet är minst lika med perkens rad, och högre rankningar kräver en viss spelarnivå. Exempel: Vapensmed, Sjöbjörn (båtperks), Fridykare, Bärgarögon (mer loot), Elektriker (energivapen och kraftnät), Röstlös (smyg), Fältläkare, Förhandlare, Ledare (bosättare), Saltblod (Toxin-resistens), Kärnfysiker och Revolverman.

Det finns också samlarföremål: Sjunkna magasin som ger permanenta bonusar och Ledarskapsfigurer (+1 attribut).

### 2.4 Strid
* Realtids-FPS med avståndsvapen, närstrid, kastvapen (granater, minor, sjöbomber) och specialutrustning (sonarpuls, EMP, harpunlina att svinga eller dra sig med).
* Fokus-läge (motsvarar V.A.T.S.): tiden saktas ned till 10 %, man väljer kroppsdel med träffchans, och det kostar Fokus-poäng. Det är extra viktigt på mobil som sikthjälp.
* Kroppsdelsskada (lemmar kan skadas), täckning, ljud- och synbaserad fiende-AI (patrull, misstanke, sök, strid, flykt, kalla på förstärkning), smygläge med synlighetsindikator och smygattacker.
* Skadetyper: ballistisk, energi, toxin och elektrisk (stark mot drönare och i vatten, och skadar även spelaren om hen står i vatten).
* Svårighetsgrader, inklusive ett överlevnadsläge med hunger, törst, sömn och sparning endast i sängar.

### 2.5 Fiender (minst 14 typer, med varianter per nivå)
* Människor: Rostkrokar (plundrare: närstrid, gevär, bombkastare, boss "Kaptenen"), Tidvaktarsoldater, Konsortiets säkerhetsstyrkor och Djupets Barn-fanatiker.
* Varelser: Muddkrabbor (som mirelurks), Tångkrypare (bakhåll från vatten), Ålsvärm, Blåsvamp-mutanter (exploderar i toxinmoln), Djupnackar (stora, bepansrade) och en havsbest-boss, Leviathan, på slutet.
* Maskiner: Spaningsdrönare (larmar), Kamikazedrönare, Vaktposttorn, Vattenrobotar (patrullerar under ytan) och en Konsortium-mekboss.
* Legendariska fiendevarianter som släpper vapen och rustning med specialegenskaper.

### 2.6 Loot och crafting
* Nästan allt skräp går att plocka isär till komponenter: stål, koppar, aluminium, plast, gummi, glas, tyg, lim, kretskort, fiberoptik, batterier, kemikalier, sällsynt legering och kärnceller. Varje skräpföremål har vikt, värde och en komponentlista. Man kan markera en komponent för att söka efter den, så att föremål som innehåller den markeras i världen.
* Arbetsbänkar: Vapen, Rustning, Kemi (mediciner, droger, filter), Kök (mat från fiske, kelp och odlingar), Båtvarv och Elektronik (drönarkompanjon, hackverktyg, reparation av gamla system).
* Vapenmods: varje vapen har 4–6 platser (mekanism, pipa, kolv, magasin, sikte, mynning) som påverkar statistik och utseende. Mods kräver perks.
* Rustning i lager: underkläder och dräkt samt fem rustningsdelar (huvud, bröst, två armar, två ben) med mods.
* Avvägningar är kärnan: sällsynta komponenter (sällsynt legering, kärnceller och fiberoptik) behövs både till toppmods, båtuppgraderingar, bosättningarnas kraftnät och till att återaktivera gamla anläggningar som låser upp nya områden eller handelsrutter. Balansera ekonomin så att spelaren ofta måste välja.
* Vapen (minst 16 bastyper): rörpistol, nitpistol, jaktgevär, hagelgevär, kulsprutepistol, stridsgevär, harpungevär (fungerar under vatten), spikgevär, plasmapistol, lasergevär, bågsvetskanon (elektrisk), raketkastare, samt närstrid med kniv, båtshake, machete, kraftnäve och elektrisk påk. Lägg till unika namngivna vapen som uppdragsbelöningar.
* Handlare med lagersaldo som fylls på, byteshandel, valuta i form av filterkapsyler och priser som påverkas av Karisma.
* Hackning (minispel anpassat för touch) och dyrkning (minispel) med svårighetsnivåer kopplade till perks.

### 2.7 Bosättningar
* Minst 5 platser: Takbyn (startby på ett hustak), Pontonen (flytande plattform), Tankfartyget Sigrid, Gamla vattentornet och Glasrevets observationsdäck (sent i spelet).
* Byggläge: rutnät med snäpp och fritt läge, golv, väggar, trappor, bryggor, flottörer (bygg utåt på vattnet), tak, dörrar och belysning. Därtill odlingar (kelp, potatis, svamp), vattenrening, generatorer, solpaneler, tidvattenturbiner (ger mer el vid växlande tidvatten), kraftledningar med kablar, försvarstorn, larm, sängar, butiker och dekor. Minst 50 byggobjekt.
* Resurser: mat, vatten, el, försvar, sängar och lycka. Skrot används vid bygge, både från spelarens förråd och det delade lastrummet.
* Bosättare genereras procedurellt med namn, personlighet (2 egenskaper, t.ex. flitig, misstänksam), specialisering (tekniker, odlare, vakt, handlare, läkare, smugglare) och behov. Specialiseringar låser upp saker: en tekniker ger bättre bänkrecept, en smugglare öppnar en handelsrutt mellan bosättningar och en läkare ger avgiftning.
* Händelser: plundrarräder, varelseattacker vid flod, stormskador, konflikter mellan bosättare och förfrågningar från bosättarna. Händelser kan också lösas medan spelaren är borta, baserat på försvar.
* Handelsrutter mellan bosättningar med båtkaravaner som delar förråd.

### 2.8 Fraktioner
* Fria Flottan (motsvarar Minutemen): ett löst förbund av bosättningar. Bygger och försvarar. Vill dela EBB med alla.
* Tidvaktarna (motsvarar Brotherhood): en militär orden som samlar på teknik. Vill kontrollera EBB "för allas säkerhet".
* Konsortiet (motsvarar Institutet): eliten i den förseglade arkologin Arken. Står bakom kidnappningen. Vill torrlägga området kring Arken, även om resten översvämmas.
* Djupets Barn (motsvarar Children of Atom): en sekt som dyrkar havet och mutationer. Vill förstöra EBB.
* Rostkrokarna: plundrare och fiender, men det finns en möjlighet att muta eller manipulera dem.

Varje fraktion har ett anseende (fientlig, neutral, vänlig, allierad). Fraktionerna reagerar på spelarens handlingar, och vissa val stänger andra vägar.

### 2.9 Uppdrag
Huvudstory, 10–12 uppdrag:
1. Prolog på flotten: tutorial i rörelse, strid, dykning och loot.
2. Spelaren hittar Takbyn och möter Fria Flottan. Bosättningstutorialen ingår här.
3. Spelaren spårar drönaren genom tunnelbanan Sänkan, vid ebb.
4. Spelaren söker upp informationsmäklaren Vera Sund på tankfartyget, hon som "vet allt".
5. Spelaren tar sig in i Halcyon-laboratoriet i Djupet och får veta sanningen om EBB.
6. Spelaren skaffar ett sätt att ta sig in i Arken. Det finns flera lösningar: fraktionshjälp, smyg, hack eller våld.
7. Spelaren hittar Ilse. Twisten är att Ilse frivilligt har gått med på att hjälpa Konsortiet att färdigställa EBB, men tvekar.
8. Spelaren måste välja sida och genomföra en serie fraktionsuppdrag.
9. Finalen sker vid EBB-motorn, med en Leviathan- eller mekboss beroende på väg.
10. 4 slut (ett per fraktion) samt ett hemligt femte slut där Ilse och spelaren förstör både EBB och Arkens monopol. Det kräver höga relationer och vissa val. Varje slut visas med ett epilogbildspel som speglar spelarens val, bosättningarnas status och kompanjonerna.

Fraktionslinjer: 3–4 uppdrag per fraktion.

Sidouppdrag: minst 15 handskrivna med egna karaktärer, moraliska dilemman och flera lösningar. Exempel:
* Fyrvaktarens dotter: fyren fungerar fortfarande, men vem tänder den?
* Den sista orkidén: en botaniker i ett sjunket växthus.
* Smugglarens skuld: en tidigare smugglare vill bli bosättare, men hennes gamla gäng följer efter.
* Ekot i schaktet: en AI i en hissmotor tror att det fortfarande är år 2120.
* Saltmarknaden: en mordgåta på en flytande marknad.

Radiant-uppdrag: procedurgenererade och oändliga, t.ex. "rensa platsen", "rädda kidnappad", "leverera förråd", "bärga vrak vid ebb" och "försvara bosättning".

Uppdragssystemet är en tillståndsmaskin med steg, flaggor, flera mål, valfria mål, kartmarkörer och en dagbok i handdatorn.

### 2.10 Karaktärer och dialog
* Ett dialogsystem med förgreningar och 4 svarsalternativ i stil med Fallout 4, men med full text synlig. Det har Karisma-kontroller med färgkodad svårighet, attribut- och perkkontroller samt uppdragsflaggor.
* NPC:er har dagsscheman (sova, arbeta, äta) och reagerar på tidvatten och stormar.
* Kompanjoner (minst 4) med eget relationsvärde. De gillar och ogillar handlingar, har personliga uppdrag och en perk som låses upp vid hög relation, och kan beordras (gå dit, attackera, bära, vänta):
  * Kalle "Rost" Rostberg: f.d. plundrare, närstrid, cynisk humor.
  * Vera Sund: informationsmäklare, smyg och hackning.
  * ORCA-7: en omprogrammerad Konsortiet-drönare. Den kan dyka, och spelaren kan uppgradera den vid Elektronikbänken.
  * Syster Maren: en avhoppare från Djupets Barn, läkare, ger Toxin-immunitet.

### 2.11 Öppen värld
Meridian är uppdelat i 8 zoner med egen stämning, egna fiender och egen loot:
1. Kransjön: startområde med lägre hus och hustak. Lugnt.
2. Glasrevet: finanskvarter med jätteskyskrapor, mycket drönare och vertikal utforskning med hissar och broar mellan torn.
3. Sänkan: översvämmade tunnelbanestationer, en interiörzon där ebb och flod styr framkomligheten.
4. Rostbukten: industrihamn och plundrarfästning på ett kantrat containerfartyg.
5. Kelpskogen: en överväxt förort, tät tång, mutanter och mycket Svartvatten.
6. Djupet: undervattenslaboratorier, bland annat HALCYON. Dykzon.
7. Arken: den förseglade arkologin, en ren och skrämmande kontrast.
8. Stormranden: den yttre kanten med permanent oväder, de bästa resurserna och de svåraste fienderna.

Världen består av:
* Minst 40 platser att upptäcka (platser markeras på kartan när man ser dem, med snabbresa till upptäckta platser från land eller båt) och minst 12 interiörer (separata scener med laddning).
* Miljöberättande: terminaler med loggar, ljuddagböcker, skelettscener och anteckningar. Varje större plats ska ha en minihistoria.
* Slumpmässiga möten till sjöss och på land.
* Nivåskalade zoner med en minimi- och maxnivå.

Generera staden semi-procedurellt med ett fast seed: ett gatunät, skyskrapor av varierande höjd och stil, broar, vrak och flytande skräp. Handplacera nyckelplatser och uppdragsplatser i en datafil ovanpå den procedurella grunden. Vattnet är en shader med vågor, reflektion, skum vid kollision och en undervattensvy med dimma och ljusstrålar.

### 2.12 Gränssnitt
* HUD: HP, Toxin (rött fält som äter in på HP), Fokus-poäng, syre (vid dykning), kompass med markörer, ammunition och tidvattenindikator.
* Handdatorn "Vågen" (motsvarar Pip-Boy): flikarna Status (attribut, perks, skador), Förråd (vapen, rustning, hjälp, skräp, ammunition, med sortering och vikt), Dagbok (uppdrag), Karta (världs- och lokal karta, markörer, tidvattentabell), Radio (fraktionsstationer med syntetiserad musik) och Data (loggar och samlarföremål).
* Menyer: huvudmeny, karaktärsskapande, inställningar (grafik, ljud, känslighet, FOV, kontrollupplägg, sikthjälp, svårighet, textstorlek, färgblindläge) och laddningsskärmar med tips.
* Touchkontroller: vänster virtuell joystick för rörelse, dra på höger sida för att sikta, knappar för skjut (med valbar autoskjut när siktet är på en fiende), sikta, ladda om, hoppa, huka, interagera, Fokus, byt vapen (hjul), granat och handdator. Det ska finnas sikthjälp med inställbar styrka och möjlighet att flytta och ändra storlek på knappar. Testa layouten i 16:9 och 20:9.
* Gamepad-stöd via Gamepad API är en bonus.

## 3. Arbetsordning (följ faserna i ordning)
Arbeta i faser. Efter varje fas ska du:
1. köra `npm run build`, `npm run lint` och `npm test` och åtgärda alla fel,
2. köra Playwright-röktestet och titta på skärmdumparna (läs bildfilerna) för att verifiera att det ser rätt ut, och åtgärda visuella fel,
3. göra en git-commit med ett beskrivande meddelande,
4. uppdatera `PROGRESS.md` med vad som är klart, vad som återstår och kända buggar.

Om du får slut på kontext eller en ny session startas: läs `PROGRESS.md`, `DECISIONS.md` och den här prompten (spara den som `docs/GAME_DESIGN.md` i fas 0) och fortsätt där du slutade.

* **Fas 0 – Grund:** Projektstruktur, Vite och TS, PWA, spelloop, renderare, inmatning (tangentbord, mus och touch), tillståndshantering, sparsystem, i18n och testinfrastruktur. Spara designdokumentet till `docs/GAME_DESIGN.md`.
* **Fas 1 – Vertikal skiva:** Kransjön som spelbar zon med vatten och tidvatten, spelarrörelse, hopp, simning och dykning, 3 vapen, 3 fiendetyper med AI, loot och förråd, HUD, prologuppdraget samt Takbyn med grundläggande byggläge. Det här ska kännas bra att spela innan du går vidare. Finslipa rörelse, skottkänsla (rekyl, träffeffekter, ljud) och touchkontroller.
* **Fas 2 – RPG-system:** Attribut, perk-tavla, XP och nivåer, Fokus-läge, crafting och alla bänkar, vapen- och rustningsmods, handlare, hackning och dyrkning, Toxin.
* **Fas 3 – Värld:** Alla 8 zoner, interiörer, chunk-streaming, karta, snabbresa, båten med uppgraderingar, stormar, dygnscykel och slumpmöten.
* **Fas 4 – Innehåll:** Alla vapen, fiender och bossar. Huvudstoryn hela vägen till sluten, fraktionslinjer, sidouppdrag, radiant-uppdrag, kompanjoner, dialoger och miljöberättande.
* **Fas 5 – Bosättningar fullt ut:** Alla platser, bosättare med egenskaper och specialiseringar, resursekonomi, räder, handelsrutter och djuphavsdräkten.
* **Fas 6 – Polish:** Balansering (gör en genomspelning i huvudet utifrån XP-, loot- och skadekurvor och justera; skriv ett skript som simulerar ekonomin), ljud och musik, partikeleffekter, prestandaprofilering på mobilinställningar, tillgänglighet, tutorialtips och huvudmeny. Gå igenom all text så att den håller ihop.
* **Fas 7 – Leverans:** Skriv `README.md` med instruktioner för att köra lokalt, bygga och publicera (t.ex. GitHub Pages, Netlify eller Vercel) och installera som app på mobil. Lägg till ett debug-läge (F9 eller en dold knapp) med teleport, god mode, ge föremål, ändra tidvatten och hoppa till ett uppdragssteg, så att allt kan testas.

## 3b. Molnkörning och GitHub
Du körs som en molnsession i Claude Code, kopplad till ett GitHub-repo. Inga filer ska behöva ligga på min dator.
* Pusha till GitHub efter varje fas, så att arbetet aldrig går förlorat om sessionen avbryts. Arbeta på den gren sessionen ger dig, och slå ihop till `main` eller öppna en pull request när fas 1 är spelbar och sedan efter varje fas.
* Sätt upp GitHub Actions i fas 0. Ett arbetsflöde ska köra build, lint och tester vid varje push, och ett annat ska publicera spelet till GitHub Pages vid push till `main` (sätt `base` i Vite till repots namn). Skriv adressen till spelet överst i `README.md` och `PROGRESS.md`, så att jag kan spela direkt i mobilen.
* Om ett verktyg inte kan installeras i molnmiljön (t.ex. Playwrights webbläsare), skriv det i `PROGRESS.md` och verifiera på annat sätt, t.ex. med tester och genom att granska koden. Låt det inte stoppa arbetet.

## 4. Principer
* Spelbart framför komplett. Om tiden inte räcker är djup och känsla i det som finns viktigare än antal. Men sikta på allt som står ovan.
* Inga stubbar som låtsas vara klara. Om något inte hinns med ska det stå i `PROGRESS.md`, inte döljas.
* Skriv innehållet på riktigt: riktiga dialoger, riktiga uppdragstexter och riktiga loggar med ton och personlighet. Tonen är mörk, melankolisk och med torr humor, som Fallout.
* Håll koden modulär och kommenterad så att jag kan bygga vidare själv eller med Claude Code senare.
* Använd underagenter för parallellt arbete där det passar, t.ex. innehållsskrivande av dialoger och uppdrag medan motorsystem byggs.
