/**
 * RPG-texter: perks, buffar, mods, terminaler och ordlistor till hackningsminispelet.
 * perks.<id>.name / .r1 … r4, buffs.<id>, mods.<id>.name / .desc,
 * terminals.<id>.title, terminals.<id>.<entry>.title / .body, hackWords.w5 … w8.
 */
export const perks = {
  // ------------------------------------------------------------ Styrka
  brawler: {
    name: 'Slagskämpe',
    r1: 'Du slåss som någon som vuxit upp på en flotte utan dörrar. +20 % skada med närstridsvapen.',
    r2: 'Knogarna har lärt sig var revbenen sitter. +40 % skada med närstridsvapen.',
    r3: 'Folk backar när du kavlar upp ärmarna. Klokt av dem. +60 % skada med närstridsvapen.',
  },
  packmule: {
    name: 'Packåsna',
    r1: 'Ryggen klagar, men den bär. +25 kg bärvikt.',
    r2: 'Du kan bära ett kylskåp uppför en brandtrappa. Varför du skulle vilja det är en annan fråga. +50 kg bärvikt.',
  },
  armorer: {
    name: 'Rustningssmed',
    r1: 'Hamra, böj, nita. Plåt blir skydd. Rustningsbänken rang 1: låser upp härdad plåt, isolerat foder och fickfoder.',
    r2: 'Du ser svagheterna i en bröstplåt innan kulan gör det. Rustningsbänken rang 2: låser upp skiktad plåt och vadderat foder.',
    r3: 'HALCYON-legering lyder dig, motvilligt. Rustningsbänken rang 3: låser upp legeringsplåt.',
    r4: 'Varje buckla berättar en historia, och du skriver om slutet. Rustningsbänken rang 4: bänkens bästa recept.',
  },
  shotgunner: {
    name: 'Hagelskytt',
    r1: 'På nära håll behöver man inte sikta, bara mena det. +20 % skada med hagelgevär och +10 % med kastvapen.',
    r2: 'Dörrar är bara förslag. +40 % skada med hagelgevär och +20 % med kastvapen.',
    r3: 'Det som står framför dig står inte kvar. +60 % skada med hagelgevär och +30 % med kastvapen.',
  },
  heavygunner: {
    name: 'Tungt artilleri',
    r1: 'Tunga vapen är tunga. Du är tyngre. +20 % skada med tunga vapen.',
    r2: 'Rekylen flyttar inte dig längre – du flyttar rekylen. +40 % skada med tunga vapen.',
    r3: 'Du är din egen fästning, med en egen ammunitionsbudget. +60 % skada med tunga vapen.',
  },
  anchor: {
    name: 'Ankare',
    r1: 'Du står kvar när vågen kommer. Och när kulorna kommer. +6 skademotstånd mot ballistisk skada och energi, +10 % närstridsskada.',
    r2: 'Plundrarna har börjat kalla dig "betongklumpen". Det är menat som en förolämpning. +12 skademotstånd mot ballistisk skada och energi, +20 % närstridsskada.',
    r3: 'Havet har försökt flytta dig i trettio år. Det har gett upp. +18 skademotstånd mot ballistisk skada och energi, +30 % närstridsskada.',
  },

  // ------------------------------------------------------------ Uthållighet
  freediver: {
    name: 'Fridykare',
    r1: 'Pappa lärde dig andas med magen, inte med panik. +15 s syre och +10 % simhastighet.',
    r2: 'Fiskarna har slutat stirra på dig. +30 s syre och +20 % simhastighet.',
    r3: 'Du andas mest av gammal vana. +45 s syre och +30 % simhastighet.',
  },
  leadbelly: {
    name: 'Plåtmage',
    r1: 'Magen har sett värre. Den har sett Konsums kyldisk. 50 % mindre Toxin från mat och vatten.',
    r2: 'Du dricker ur pölar i Kelpskogen och ber om påtår. Inget Toxin från mat och vatten.',
  },
  toughness: {
    name: 'Seghet',
    r1: 'Skinnet har härdats av salt och dåliga beslut. +8 ballistiskt skademotstånd.',
    r2: 'Blåmärkena har fått blåmärken. +16 ballistiskt skademotstånd.',
    r3: 'Kulor studsar inte på dig, men de tvekar. +24 ballistiskt skademotstånd.',
    r4: 'Läkarna i Takbyn har slutat fråga. +32 ballistiskt skademotstånd.',
  },
  saltblood: {
    name: 'Saltblod',
    r1: 'Havet har redan försökt förgifta dig. Det tröttnade. 15 % mindre Toxin och +5 toxinmotstånd.',
    r2: 'Svartvattnet smakar mest som vanligt vatten nu. Det borde oroa dig. 30 % mindre Toxin och +10 toxinmotstånd.',
    r3: 'Djupets Barn kallar dig välsignad. Du kallar det tur. 45 % mindre Toxin och +15 toxinmotstånd.',
  },
  lifegiver: {
    name: 'Livskraft',
    r1: 'Du vägrar dö av ren envishet. +20 max-HP.',
    r2: 'Envisheten har blivit en livsstil. +40 max-HP.',
    r3: 'Döden har din adress men knackar aldrig på. +60 max-HP.',
  },
  deepdiver: {
    name: 'Djupdykare',
    r1: 'Mörkret där nere är inte tomt, men det är ditt. +20 s syre, tål 15 m större djup och +10 toxinmotstånd.',
    r2: 'Trycket kramar dig som en gammal vän. +40 s syre, tål 30 m större djup och +20 toxinmotstånd.',
  },

  // ------------------------------------------------------------ Precision
  gunslinger: {
    name: 'Revolverman',
    r1: 'En pistol, en hand, inga ursäkter. +20 % skada med pistoler.',
    r2: 'Du drar snabbare än folk hinner ångra sig. +40 % skada med pistoler.',
    r3: 'Pappas rörpistol drar fortfarande åt vänster. Du har slutat bry dig. +60 % skada med pistoler.',
  },
  rifleman: {
    name: 'Gevärsskytt',
    r1: 'Andas ut, krama avtryckaren, se toppen av huvudet försvinna. +20 % skada med gevär och +10 % med kulsprutepistoler.',
    r2: 'Avstånd är bara en siffra, och du kan räkna. +40 % skada med gevär och +20 % med kulsprutepistoler.',
    r3: 'Du träffar saker innan de vet att de är i fara. +60 % skada med gevär och +30 % med kulsprutepistoler.',
  },
  harpooner: {
    name: 'Harpunerare',
    r1: 'Pilen hittar alltid sin väg, även genom vatten. +20 % skada med harpunvapen och 10 % snabbare omladdning.',
    r2: 'Du laddar med en hand och vinkar med den andra. +40 % skada med harpunvapen och 20 % snabbare omladdning.',
    r3: 'Leviatan har hört talas om dig. Den är inte imponerad. Än. +60 % skada med harpunvapen och 30 % snabbare omladdning.',
  },
  steadyhand: {
    name: 'Stadig hand',
    r1: 'Händerna skakar inte längre, utom på morgonen. 20 % mindre spridning och 15 % mindre rekyl.',
    r2: 'Du kunde trä en nål på en gungande flotte. 40 % mindre spridning och 30 % mindre rekyl.',
  },
  sniper: {
    name: 'Prickskytt',
    r1: 'När tiden står still ser du allt. +6 % träffchans i Fokus-läge.',
    r2: 'Varje andetag är en sekund du lånar ut till fienden. +12 % träffchans i Fokus-läge.',
    r3: 'Du missar inte. Du väljer ibland att inte träffa. +18 % träffchans i Fokus-läge.',
  },
  penetrator: {
    name: 'Pansarbrytare',
    r1: 'Alla rustningar har en söm. Du hittar den. Ignorerar 20 % av fiendens rustning.',
    r2: 'Konsortiets pansarplåt är dyr. Det är dina kulor också. Ignorerar 40 % av fiendens rustning.',
  },

  // ------------------------------------------------------------ Teknik
  gunsmith: {
    name: 'Vapensmed',
    r1: 'Ett vapen är bara rör och fjädrar som inte har fått veta vad de kan. Vapenbänken rang 1: låser upp grundläggande vapenmods.',
    r2: 'Du kan höra när en mekanism ljuger. Vapenbänken rang 2: härdade mekanismer, ljuddämpare och kikarsikten.',
    r3: 'Andra kallar det skrot. Du kallar det reservdelar. Vapenbänken rang 3: avancerade vapenmods.',
    r4: 'Om det skjuter kan du få det att skjuta bättre. Vapenbänken rang 4: bänkens bästa mods.',
  },
  hacker: {
    name: 'Hackare',
    r1: 'Lösenord är bara människors dåliga minne i textform. Du kan hacka terminaler på nivån Avancerad.',
    r2: 'Konsortiets brandväggar är höga men inte särskilt breda. Du kan hacka terminaler på nivån Expert.',
    r3: 'Maskinerna i Meridian svarar dig som om du vore deras gamla administratör. Du kan hacka terminaler på nivån Mästare.',
  },
  locksmith: {
    name: 'Låssmed',
    r1: 'Ett lås är ett löfte, och löften går att bryta. Du kan dyrka lås på nivån Avancerad.',
    r2: 'Rost hjälper dig mer än det stoppar dig. Du kan dyrka lås på nivån Expert.',
    r3: 'Kassavalv, celldörrar, kärlek – inget förblir stängt för dig. Du kan dyrka lås på nivån Mästare.',
  },
  electrician: {
    name: 'Elektriker',
    r1: 'Ström vill bara hem. Du visar vägen – genom någon annan. +20 % elektrisk skada, +10 % med energivapen, elektronikbänken rang 1.',
    r2: 'Du har slutat få stötar. Mestadels. +40 % elektrisk skada, +20 % med energivapen, elektronikbänken rang 2.',
    r3: 'Drönarna blinkar nervöst när du går förbi. +60 % elektrisk skada, +30 % med energivapen, elektronikbänken rang 3.',
  },
  chemist: {
    name: 'Kemist',
    r1: 'En gnutta av det här, en skvätt av det där, och förhoppningsvis inga ögonbryn mindre. Kemibänken rang 1, kemikalier varar 25 % längre.',
    r2: 'Dina blandningar är fortfarande olagliga, men nu även effektiva. Kemibänken rang 2, kemikalier varar 50 % längre.',
    r3: 'Du kan koka saltrus i en kastrull på ett hustak. Det borde inte vara en merit. Kemibänken rang 3, kemikalier varar 75 % längre.',
  },
  corephysicist: {
    name: 'Kärnfysiker',
    r1: 'Kärncellerna surrar lugnare i dina händer. +10 % skada med energivapen, +10 elmotstånd, kärnceller töms 25 % långsammare.',
    r2: 'Du förstår nu ungefär hälften av vad HALCYON-ingenjörerna skrev. Det räcker för att bli rädd. +20 % skada med energivapen, +20 elmotstånd, kärnceller töms 50 % långsammare.',
    r3: 'Du har sett formlerna som dränkte staden. De var vackra. +30 % skada med energivapen, +30 elmotstånd, kärnceller töms 75 % långsammare.',
  },

  // ------------------------------------------------------------ Karisma
  negotiator: {
    name: 'Förhandlare',
    r1: 'Allt har ett pris, och priset är alltid förhandlingsbart. 8 % bättre priser hos handlare.',
    r2: 'Handlarna suckar när de ser dig komma. 16 % bättre priser hos handlare.',
    r3: 'Bosse Kran har börjat gömma de bra grejerna när du kommer. 24 % bättre priser hos handlare.',
  },
  charmer: {
    name: 'Silvertunga',
    r1: 'Du ljuger inte. Du väljer bara vilka sanningar som får plats. +1 Karisma i dialogkontroller.',
    r2: 'Folk går därifrån övertygade om att det var deras egen idé. +2 Karisma i dialogkontroller.',
  },
  leader: {
    name: 'Ledare',
    r1: 'Folk följer den som vet vart den ska, även när den inte vet. +8 lycka i dina bosättningar.',
    r2: 'Flaggan hissas lite högre när du är i byn. +16 lycka i dina bosättningar.',
    r3: 'Bosättarna döper sina barn efter dig. Och en krabba. +24 lycka i dina bosättningar.',
  },
  seawolf: {
    name: 'Sjöbjörn',
    r1: 'Du läser vågorna som andra läser väderleksrapporter. +8 % simhastighet, Skärvan går 10 % fortare och får +10 skrovpansar.',
    r2: 'Skärvan svarar på rodret som om den tyckte om dig. +16 % simhastighet, Skärvan går 20 % fortare och får +20 skrovpansar.',
    r3: 'Plundrarbåtar vänder när de ser din kölvattenrand. +24 % simhastighet, Skärvan går 30 % fortare och får +30 skrovpansar.',
  },
  quartermaster: {
    name: 'Kvartermästare',
    r1: 'Du vet vem som har vad, och vem som är skyldig vem. Handlare har 50 % fler kapsyler, +1 försörjning i bosättningar.',
    r2: 'Halva Meridians byteshandel går genom dina listor. Handlare har 100 % fler kapsyler, +2 försörjning i bosättningar.',
  },
  inspirer: {
    name: 'Föregångare',
    r1: 'Du går först in i mörkret. Någon måste. +5 % XP, kompanjoner gör +15 % skada.',
    r2: 'Dina kompanjoner har slutat fråga om det är en bra idé. +10 % XP, kompanjoner gör +30 % skada.',
    r3: 'Det berättas historier om dig på Flytmarknaden. Hälften är sanna. +15 % XP, kompanjoner gör +45 % skada.',
  },

  // ------------------------------------------------------------ Instinkt
  salvager: {
    name: 'Bärgarögon',
    r1: 'Du ser det andra missar – i vrak, i lådor, i döda mäns fickor. +1 fyndlycka: mer och bättre loot i behållare.',
    r2: 'Skrot pratar med dig. Mest klagar det. +2 fyndlycka: mer och bättre loot i behållare.',
    r3: 'Du hittar en kärncell i en sko. Ingen vet hur. +3 fyndlycka: mer och bättre loot i behållare.',
  },
  silent: {
    name: 'Röstlös',
    r1: 'Du rör dig som dimman över Kransjön. 15 % svårare att upptäcka.',
    r2: 'Även drönarna tvekar om du är där. 30 % svårare att upptäcka.',
    r3: 'Du är ett rykte som ingen har sett. 45 % svårare att upptäcka.',
  },
  medic: {
    name: 'Fältläkare',
    r1: 'Du vet var bandaget ska sitta och var det inte ska sitta. Läkande föremål läker 25 % mer och skadade lemmar 25 % bättre.',
    r2: 'Du har sytt ihop folk på gungande däck i storm. Läkande föremål läker 50 % mer och skadade lemmar 50 % bättre.',
    r3: 'Syster Maren skulle nicka gillande. Hon nickar sällan. Läkande föremål läker 75 % mer och skadade lemmar 75 % bättre.',
  },
  critical: {
    name: 'Kallt öga',
    r1: 'Du ser sprickan i allt. +3 % kritisk träffchans och +25 % kritisk skada.',
    r2: 'Sprickan ser dig tillbaka. +6 % kritisk träffchans och +50 % kritisk skada.',
    r3: 'Du siktar inte på fienden. Du siktar på slutet. +9 % kritisk träffchans och +75 % kritisk skada.',
  },
  sneakattack: {
    name: 'Bakhåll',
    r1: 'Den bästa striden är den fienden aldrig hann delta i. +50 % skada med smygattacker.',
    r2: 'Mörkret är din bästa vän och din enda kollega. +100 % skada med smygattacker.',
    r3: 'De sista orden folk hör är deras egna. +150 % skada med smygattacker.',
  },
  focused: {
    name: 'Tunnelseende',
    r1: 'När tiden saktar ner blir allt annat tyst. +15 Fokus, 15 % snabbare återhämtning, 10 % lägre Fokuskostnad.',
    r2: 'Världen blir en rad målpunkter och en lång utandning. +30 Fokus, 30 % snabbare återhämtning, 20 % lägre Fokuskostnad.',
    r3: 'Du lever mellan sekunderna. Det är tyst där. +45 Fokus, 45 % snabbare återhämtning, 30 % lägre Fokuskostnad.',
  },
};

export const buffs = {
  rush: 'Saltrus',
  deepbreath: 'Djupandning',
  chitin: 'Kitinskal',
  fed: 'Mätt',
};

export const mods = {
  pp_rec_calibrated: { name: 'Kalibrerad mekanism', desc: 'Filad, smord och justerad tills den slutar protestera.' },
  pp_rec_hardened: { name: 'Härdad mekanism', desc: 'Härdade delar som tål hårdare laddningar. Din hand gör det inte riktigt.' },
  pp_rec_auto: { name: 'Automatmekanism', desc: 'Håller in avtryckaren åt dig. Tömmer magasinet åt dig också.' },
  pp_bar_long: { name: 'Lång pipa', desc: 'Ett längre rör. Kulorna går rakare och smällen hörs längre.' },
  pp_bar_ported: { name: 'Porterad pipa', desc: 'Hål i pipan släpper ut krutgasen åt sidorna i stället för i ansiktet.' },
  pp_grip_wrapped: { name: 'Lindat grepp', desc: 'Silvertejp och segelduk. Glider inte ur svettiga händer.' },
  pp_grip_stock: { name: 'Drivvedskolv', desc: 'Gör pistolen till ett slags gevär. Snyggt är det inte.' },
  pp_mag_large: { name: 'Stort magasin', desc: 'Fler kulor mellan omladdningarna. Tyngre i fickan.' },
  pp_mag_quick: { name: 'Snabbmagasin', desc: 'Fjäderbelastat och gummiklätt. Glider in medan fienden fortfarande siktar.' },
  pp_sight_reflex: { name: 'Reflexsikte', desc: 'En röd prick på en glasbit. Den ljuger mindre än kornet.' },
  pp_muzzle_suppressor: { name: 'Ljuddämpare', desc: 'Gummibrickor och tyg i ett rör. Skottet blir en hostning.' },
  pp_muzzle_comp: { name: 'Kompensator', desc: 'Håller nosen nere när pistolen vill upp.' },
  hg_rec_highpressure: { name: 'Högtryckskammare', desc: 'Mer luft, mer tryck, mer harpun i det du skjuter på.' },
  hg_rec_repeater: { name: 'Repeterkammare', desc: 'Rymmer fler pilar. Omladdningen blir ett pussel.' },
  hg_bar_long: { name: 'Lång ledskena', desc: 'Längre skena, snabbare pil, rakare bana.' },
  hg_stock_padded: { name: 'Vadderad kolv', desc: 'Gummi mot axeln. Rekylen blir en knuff i stället för en spark.' },
  hg_sight_scope: { name: 'Kikarsikte', desc: 'Slipat glas ur en gammal fågelkikare. Allt ser närmare ut, även problemen.' },
  hg_tip_barbed: { name: 'Hullingspets', desc: 'Går in lätt. Kommer ut svårt.' },
  hg_tip_shock: { name: 'Elektrisk spets', desc: 'Ett batteri i spetsen. Drönare hatar den. Stå inte i vattnet när du träffar.' },
  bh_head_barbed: { name: 'Hullingkrok', desc: 'Kroken får tänder. Den släpper ogärna taget.' },
  bh_head_shock: { name: 'Elektrisk krok', desc: 'Koppar och batteri i kroken. Allt den rör vid får en dålig dag.' },
  bh_shaft_long: { name: 'Förlängt skaft', desc: 'Ett aluminiumrör till. Du når dem innan de når dig.' },
  bh_grip_wrapped: { name: 'Gummilindat grepp', desc: 'Gummi och tyg runt skaftet. Snabbare svingar, färre blåsor.' },
  ar_mat_hardened: { name: 'Härdad plåt', desc: 'Glödgad, släckt i saltvatten och bankad tills den lyder.' },
  ar_mat_layered: { name: 'Skiktad plåt', desc: 'Stål och aluminium i lager, som en lasagne ingen vill äta.' },
  ar_mat_alloy: { name: 'Legeringsplåt', desc: 'HALCYON-legering. Ingen kan tillverka den längre, så ta hand om den.' },
  ar_lin_sealed: { name: 'Tätat foder', desc: 'Gummiförseglade sömmar håller Svartvattnet ute. Det mesta av det.' },
  ar_lin_insulated: { name: 'Isolerat foder', desc: 'Gummi mellan dig och strömmen. Strömmen letar efter en annan väg, men långsammare.' },
  ar_lin_pockets: { name: 'Fickfoder', desc: 'Insydda fickor överallt. Du bär mer och hittar mindre.' },
  ar_lin_padded: { name: 'Vadderat foder', desc: 'Tjockt foder som dämpar slag och håller ihop trasiga leder en stund till.' },
};

export const terminals = {
  konsum_office: {
    title: 'Sjunkna Konsum – kontorsterminal',
    memo: {
      title: 'PM till personalen',
      body: 'Till: All personal\nFrån: Gunilla Ek, butikschef\n\nDet har kommit till min kännedom att någon har ställt hinkar i kyldisken för att samla upp läckaget från taket. Kyldisken är till för mejeriprodukter. Hinkar är inte mejeriprodukter.\n\nJag vet att vattnet stiger. Alla vet att vattnet stiger. Det står på varenda löpsedel vi säljer. Men så länge dörrarna är öppna är vi en butik, och en butik har ordning.\n\nFrån och med måndag gäller gummistövlar i hela butiken. Fastighetsägaren har lovat pumpar. Jag har frågat fyra gånger.\n\nMvh Gunilla\n\nP.S. Den som tog sista paketet kaffe ur personalrummet: jag vet vem du är.',
    },
    inventory: {
      title: 'Lagerstatus, vecka 31',
      body: 'LAGERSTATUS – VECKA 31\n\nMjölk: 0 (leverantören svarar inte)\nBröd: 0 (bageriet ligger under vatten)\nFiskkonserver, sill i dill: 340 st – flyttade till kassavalvet efter plundringen i tisdags\nGummistövlar: slut. Beställt 200 par. Beställt 200 par till.\nSandsäckar: säljs ej längre, används\nFiltertabletter: 12 st, max två per kund\nBlommor: 1 kruka, vissen. Behålls. Den står vid kassa 2 och får det att kännas normalt.\n\nAnm: Kunderna betalar med kapsyler nu. Kassasystemet tar inte kapsyler, så jag skriver ner allt i ett kollegieblock. Huvudkontoret svarar inte på mejl. Jag är inte säker på att huvudkontoret finns kvar.',
    },
    last: {
      title: 'Sista anteckningen',
      body: 'Personalen gick hem i går. Jag sa att det var okej. Det var inte okej, men det var sant.\n\nVattnet når kassorna nu. På nätterna hör man hyllorna luta sig mot varandra, som gamla människor. Jag har lagt sillen och dagskassan i valvet. Den som hittar det här: ta det. Maten var tänkt att ätas, inte ruttna i mörkret tillsammans med mig.\n\nValvets lås är kopplat till den här terminalen. Jag har ställt om det så att det öppnas härifrån. Koden var mitt barnbarns födelsedag. Det spelar ingen roll längre.\n\n> VALVLÅS: FJÄRRÖPPNING AKTIVERAD\n\nKonsum stänger kl. 20.00. Välkommen åter.\n– Gunilla',
    },
  },
  lookout_radio: {
    title: 'Rostkrokarnas radiologg',
    orders: {
      title: 'Order från Kaptenen',
      body: 'TILL UTKIKEN. FRÅN KAPTENEN.\n\n1. Fiskarnas nät är våra nät. Fisken i dem är vår fisk. Fiskarna själva får behålla livet, tills vidare, eftersom döda fiskare inte lagar nät.\n2. Den som somnar på vakt får sova i vattnet.\n3. Tunnorna ska brinna hela natten. Folk ska se oss. Rädsla är billigare än kulor.\n4. Konsortiets drönare skjuter vi inte på. Inte än. Kaptenen förhandlar.\n5. All bärgning med Konsortiets stämpel skeppas orörd till Rostbukten. Den som öppnar en låda öppnar inga fler.\n\nKaptenen ser allt från Rostbukten. Kaptenen ser allt. Tänk på det.',
    },
    tally: {
      title: 'Bytesräkning',
      body: 'BYTE DENNA MÅNAD (räknat av Grus, eftersom Grus kan räkna)\n\nFisk: 46 st, varav 9 åts innan de räknades\nKapsyler: 212\nRörkulor: 80, varav 30 runda\nGummistövlar: 7. Inga par.\nGisslan: 2. En gubbe från Pontonen som ingen vill betala för, och hans get. Geten är värd mer.\nUppdatering: gubben åt geten.\nGisslan: 1.\n\nKaptenens andel: hälften.\nUtkikens andel: resten, minus det Kaptenen säger.\nGrus andel: en extra sill, för bokföringen.\n\nAnm: Vi behöver fler kulor och färre idioter. Kaptenen säger att det ena löser det andra.',
    },
    kapten: {
      title: 'Meddelande från Rostbukten',
      body: 'KRYPTERAT? NEJ. KAPTENEN LITAR PÅ ATT NI ÄR FÖR DUMMA FÖR ATT LÄSA.\n\nTill alla utposter.\n\nKaptenen kallar hem folket till Rostbukten före nästa saltstorm. Containerskeppet lutar mer nu, men det har lutat i fyrtio år och har inte kantrat helt än. Precis som vi.\n\nTa med allt som går att smälta, sälja eller äta. Lämna de sjuka. Lämna utkiken om den faller – det är bara ett tak, och tak har vi gott om.\n\nOch om någon frågar efter Kaptenen: Kaptenen finns inte. Kaptenen har aldrig funnits. Kaptenen sitter på bryggan i Rostbukten med en kanon i knät och väntar på att Fria Flottan ska bli modig.\n\nRost och salt.\n– K.',
    },
  },
  relay_mast: {
    title: 'KONSORTIET – RELÄNOD 7 – UNDERHÅLLSKONSOL',
    diag: {
      title: 'Diagnostik',
      body: 'SJÄLVTEST, RELÄNOD 7\n\nSändare: OK\nMottagare: OK\nSolceller: 61 % (saltavlagringar – rengöring begärd för 214 dagar sedan)\nHöljets integritet: 78 % (korrosion, fågelbo)\nFågelbo: EJ AUKTORISERAT\nLänk till ARKEN: OK, latens 42 ms\nStörningar: lokala. Trolig orsak: saltstorm, eller plundrare som slår på masten med ett rör.\n\nREKOMMENDATION: Skicka underhållsdrönare.\nUNDERHÅLLSDRÖNARE: Ej tillgänglig (omfördelad till Projekt EBB).\n\nREKOMMENDATION: Fortsätt fungera.\nSTATUS: Fortsätter fungera.',
    },
    flightlog: {
      title: 'Färdlogg – passerande enheter',
      body: 'FÄRDLOGG – PASSERANDE ENHETER\n\n04:12 SP-118 (spaning) – rutin, Kransjön, inga avvikelser\n05:40 SP-118 – avvikelse: flotte, tre värmesignaturer\n06:02 SP-118, SP-121, SP-124 – insats, Kransjön, flotte\n06:51 TR-09 (transport) – last: 1 subjekt. Märkning: I. (ingenjör). Prioritet: HÖG\n06:51 TR-09 – kurs 041 över Sänkan, mellanlandning nod 3, slutmål ARKEN\n06:53 TR-09 – anm: subjektet har slagit en operatör med en skiftnyckel. Subjektet är vid medvetande. Operatören är det inte.\n07:30 SP-121 – återvänt, skadad (harpun)\n\nANM: En värmesignatur på flotten kvarstod efter insatsen. Bedömd som ej prioriterad.',
    },
    halcyon: {
      title: 'Fragment: HALCYON/EBB',
      body: '[FRAGMENT ÅTERSTÄLLT UR CACHE – DELVIS KORRUPT]\n\n…HALCYON fas 3 avbröts efter ██████ i Djupet. Officiell orsak: tekniskt fel. Faktisk orsak: framgång. Motorn fungerade exakt som beräknat. Havet sjönk där vi ville, och steg där vi inte tittade.\n\nEBB-modulen är intakt. Åtkomstkoden delades mellan tre ingenjörer. Två är avlidna. Den tredje försvann i Kransjön. Hans kod och kalibreringsnyckel tros ha gått vidare till dottern, flottingenjör.\n\nDirektionen godkänner hämtning. Subjektet ska hanteras varsamt. Subjektet är mer värt än masten du läser det här på.\n\nArken ska stå torr. Resten är en fråga om ██████.',
    },
  },
  takbyn_ledger: {
    title: 'Takbyns liggare',
    ledger: {
      title: 'Ransoner',
      body: 'RANSONER – TAKBYN\n\nVatten: en kopp per person och dag. Barn två. Den som klagar får min.\nKelp: så mycket man orkar äta. Ingen orkar mycket.\nFisk: delas lika. Tomas får huvudet, han säger att han gillar det. Han ljuger.\nFilterpiller: 6 kvar. Bara vid feber eller svart urin.\nLappsalva: 3 tuber. Den fjärde använde Bosse på en sticka i tummen. Vi pratar inte om det.\n\nSkuld till Bosse: 40 kapsyler. Skuld från Bosse: en hink rent vatten och en ursäkt.\n\nOm vi inte får igång renaren före sommaren måste vi välja vem som flyttar. Jag tänker inte välja. Jag tänker laga renaren.\n– H.V.',
    },
    rules: {
      title: 'Byordning',
      body: 'TAKBYNS REGLER (skrivna av Hedda, godkända av alla som var vakna)\n\n1. Ingen drunknar ensam. Hör du ett plask, springer du.\n2. Vatten delas. Den som hamstrar vatten blir inte långvarig här.\n3. Inga vapen vid matbordet. Harpuner räknas. Båtshakar räknas. Ja, Tomas, även den lilla.\n4. Rostkrokar får handla men inte sova här.\n5. Konsortiet får varken handla eller sova här.\n6. Kanten är ingen plats att sitta och tänka på. Gå och tänk vid kelpen.\n7. Den som lagar något får äta först.\n8. Flaggan hissas varje morgon. Även när det regnar. Särskilt när det regnar.\n\n(Tillägg, Nells handstil: 9. Barnen får döpa krabborna. Vi äter dem ändå.)',
    },
  },
};

/** Ordlistor till hackningsminispelet, grupperade efter ordlängd. */
export const hackWords = {
  w5: [
    'STORM', 'VÅGOR', 'SKROT', 'KABEL', 'FISKE', 'ANKRA', 'BOJEN', 'SONAR', 'RADAR', 'LASER',
    'MOTOR', 'ROTOR', 'METER', 'HAVET', 'DJUPT', 'MÖRKT', 'KALLT', 'SKEPP', 'BÅTAR', 'FÄRJA',
    'PUMPA', 'SLANG', 'KÄRNA', 'DATOR', 'SKÄRM', 'KNAPP', 'SPOLE', 'BRYTA', 'SÄNKA', 'FLYTA',
    'DIMMA', 'BLÖTA', 'MÖGEL', 'SVAMP', 'TOXIN', 'SALVA', 'KULOR', 'HAGEL', 'GEVÄR', 'SKOTT',
    'LÅSET', 'KODEN', 'ARKEN', 'EBBEN', 'SKUTA', 'JOLLE', 'KÖLEN', 'RODER', 'SEGEL', 'LINOR',
    'RELÄN', 'KAJEN', 'SLUSS', 'RAKET', 'ORKAN', 'ÅSKAN', 'RÄKOR', 'SIKTE', 'PIPAN',
  ],
  w6: [
    'VRAKET', 'SALTET', 'KOPPAR', 'BOTTEN', 'FLODEN', 'SIGNAL', 'VENTIL', 'CELLER', 'KLORNA', 'SNÄCKA',
    'MUSSLA', 'KELPEN', 'RUTTEN', 'GIFTET', 'GRANAT', 'PISTOL', 'HARPUN', 'KNIVEN', 'NYCKEL', 'KNUTEN',
    'KROKAR', 'HYTTEN', 'DÄCKET', 'DYKARE', 'TUNNEL', 'PLÅTAR', 'KABLAR', 'ANTENN', 'SERVER', 'SENSOR',
    'FILTER', 'PUMPEN', 'TORNET', 'HAMNEN', 'STRAND', 'BRYGGA', 'FLOTTE', 'PONTON', 'KRANEN', 'MASKIN',
    'MOTORN', 'DROPPE', 'SJUNKA', 'MÖRKER', 'ROSTIG', 'TRASIG', 'LÄCKER', 'KONSOL', 'SYSTEM', 'TURBIN',
    'FARTYG', 'TANKER', 'KAPTEN', 'MATROS', 'OVÄDER', 'BETONG', 'ASFALT', 'HUSTAK', 'PILLER', 'VALVET',
  ],
  w7: [
    'HALCYON', 'STORMEN', 'VÅGORNA', 'MÅNSKEN', 'DRUNKNA', 'GRUMLIG', 'TYSTNAD', 'SPRICKA', 'SÄKRING', 'BATTERI',
    'KOMPASS', 'SLUSSEN', 'DRÖNARE', 'ROBOTAR', 'SKELETT', 'MANETER', 'NYCKLAR', 'PROGRAM', 'KABLAGE', 'LEDNING',
    'REAKTOR', 'PROPELL', 'TANKERN', 'LASTRUM', 'STYRMAN', 'BÄRGARE', 'PLUNDRA', 'RÖVAREN', 'FISKNÄT', 'GEVÄREN',
    'SKYLTAR', 'FÖNSTER', 'MÖGLIGT', 'RUTTNAR', 'FUKTIGT', 'ROSTFRI', 'TOXINER', 'FILTRET', 'MEDICIN', 'KONSERV',
    'MAKRILL', 'KRABBAN', 'KRABBOR', 'DATABAS', 'ÅTKOMST', 'LOGGBOK', 'RAPPORT', 'VARNING', 'FLOTTAN', 'GISSLAN',
    'MAGASIN', 'VERKTYG', 'SKRUVAR', 'MUTTRAR', 'SVETSAR', 'LÖDKOLV', 'SNÄCKOR', 'SJÖGRÄS', 'SKÄRVAN', 'OCEANEN',
    'GRYNING', 'MIDNATT', 'BLIXTEN', 'ORKANEN', 'TYFONEN',
  ],
  w8: [
    'TERMINAL', 'ANTENNEN', 'MASKINER', 'TÅNGBÄDD', 'KORALLER', 'LÖSENORD', 'SYSTEMET', 'SPÄNNING', 'MOTSTÅND', 'KÄRNCELL',
    'TURBINEN', 'FARTYGET', 'KAPTENEN', 'ÅSKVÄDER', 'HARPUNEN', 'PATRONER', 'RUINERNA', 'ARMERING', 'GATLYKTA', 'HUSTAKEN',
    'SKORSTEN', 'BLÅSTÅNG', 'STRÖMMEN', 'BÄRGNING', 'SKROTHÖG', 'LIVBOJEN', 'LIVBÅTEN', 'DYKDRÄKT', 'RÄDDNING', 'EVAKUERA',
    'KARANTÄN', 'DRÖNAREN', 'ROBOTARM', 'MIKROFON', 'SÄNDAREN', 'FREKVENS', 'KRYPTERA', 'KOMMANDO', 'SÄKERHET', 'VAKTPOST',
    'KONTROLL', 'ARKOLOGI', 'ROSTKROK', 'FÅNGARNA', 'FÄNGELSE', 'MEKANISM', 'KUGGHJUL', 'HAMMAREN', 'LIMTUBEN', 'PLANKTON',
    'SALTSJÖN', 'SKÄRGÅRD', 'STRANDEN', 'HORISONT', 'SKYMNING', 'BLIXTRAR', 'CYKLONEN',
  ],
};
