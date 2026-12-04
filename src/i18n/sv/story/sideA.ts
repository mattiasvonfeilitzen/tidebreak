/** Texts for story module 'sideA' (src/data/story/sideA.ts). */
export const text = {
  quests: {
    sq_fyren: {
      title: 'Fyrvaktarens dotter',
      desc: 'Östra fyren tänds varje kväll, fast fyrvaktaren drunknade för elva år sedan. Henning, fiskaren vid fyrens fot, vill veta vem som tänder den – och få det att sluta.',
      s10: 'Henning tror att fyrljuset lockar Rostkrokarna till hans nät. Någon tänder fyren varje kväll. Jag ska ta reda på vem.',
      s20: 'Det är Saga Lindqvist, fyrvaktarens dotter, som tänder fyren. Hon har gjort det i elva år och väntar fortfarande på sin pappa. Ljuset leder Rostkrokarna rätt – men det leder också fiskarna hem.',
      s30: 'Saga lyser nu på eget batteri, och Rostkrokarnas bränslelöpare kommer för att ta reda på varför. De ska få ett svar.',
      s40: 'Det är avgjort med fyren. Henning vill höra hur det gick.',
      done: 'Östra fyren är inte längre en gåta. Det var aldrig gåtan som var problemet.',
      obj: {
        loggbok: 'Läs fyrens loggbok',
        vem: 'Ta reda på vem som tänder fyren',
        dunkar: 'Undersök bränsledunkarna vid fyren',
        beslut: 'Bestäm vad som ska hända med ljuset',
        lopare: 'Driv bort Rostkrokarnas bränslelöpare',
        henning: 'Prata med Henning',
      },
    },
    sq_orkide: {
      title: 'Den sista orkidén',
      desc: 'I takträdgården på Glasrevet vaktar botanikern Lovisa Brandt den sista orkidén av sitt slag. Växthusets luftfilter håller på att ge upp, och Konsortiet väntar på att hon ska ge upp med det.',
      s10: 'Lovisa behöver en ny filterkassett till växthuset – Konsortiets drönarnav har samma sort. En mäklare från Arken ligger med sin båt vid torgvraket och vill köpa orkidén. Lovisa hostar mer än hon borde.',
      done: 'Orkidén Meridiana har fått sitt öde avgjort. Lovisa också.',
      obj: {
        filter: 'Hämta en filterkassett från drönarnavet',
        journal: 'Läs Lovisas odlingsjournal',
        maklare: 'Prata med mäklaren vid torgvraket',
        beslut: 'Bestäm vad som händer med orkidén',
      },
    },
    sq_skuld: {
      title: 'Smugglarens skuld',
      desc: 'Majken Strand har kört smuggelbåt på Kransjön i tjugo år. Nu vill hon bo i Takbyn och odla kelp. Hennes gamla gäng tycker att hon är skyldig dem en sista betalning.',
      s10: 'Vidar Sälg väntar vid bussvraket på Majken, eller på någon som talar för henne. Han säger att hon är skyldig tvåhundrafemtio kapsyler. Han säger också andra saker.',
      s20: 'Vidar valde att göra det på det svåra sättet. Hans pojkar också.',
      s30: 'Vidar slutar vänta. Majken borde få veta det.',
      done: 'Majken Strands skuld är reglerad, på ett eller annat sätt. Vissa skulder går inte att betala med kapsyler.',
      obj: {
        skuldbok: 'Läs Vidars skuldbok',
        vidar: 'Gör upp med Vidar vid bussvraket',
        gang: 'Besegra Vidar och hans gäng',
        majken: 'Prata med Majken på flytmarknaden',
      },
    },
    sq_ekot: {
      title: 'Ekot i schaktet',
      desc: 'Bärgaren Pontus vill upp till de orörda kontorsvåningarna i Helikoptertornet. Den enda vägen upp är en hiss vars styrsystem tror att det är nyårsdagen 2120.',
      s10: 'Hisskonsolen står längre in i kontorsvåningen. Pontus säger att den pratar.',
      s20: 'Hissen heter ALMA och tror att det är nyårsdagen 2120. Den håller sju gäster inlåsta i en hisskorg medan den väntar på klartecken från förvaltningen. Ingen räddningstjänst kommer.',
      s30: 'Det är avgjort med ALMA. Pontus väntar på besked.',
      done: 'Det är inte längre nyår i Helikoptertornet. Eller så är det det, för evigt.',
      obj: {
        konsol: 'Använd hisskonsolen',
        logg: 'Läs hissens driftlogg',
        kort: 'Leta efter fastighetsförvaltaren',
        beslut: 'Bestäm vad som ska hända med ALMA',
        pontus: 'Prata med Pontus',
      },
    },
    sq_saltmarknad: {
      title: 'Saltmarknaden',
      desc: 'Saltförsäljaren Elis Granberg har hittats död på flytmarknaden. Marknadsfogden Birgitta Holm vill ha mördaren innan marknaden väljer en själv.',
      s10: 'Elis hade fiender: lärlingen Jonna som ärver hans pannor, konkurrenten Torvald, Rostkrokarnas indrivare Bror. Och kunder. Jag ska undersöka kroppen, hans saker och de misstänkta, och sedan peka ut någon för Birgitta.',
      s20: 'Rostkrokarna har kommit till marknaden för att hämnas Bror Nyman. Marknaden behöver någon som kan skjuta.',
      done: 'Marknaden har fått sitt svar. Om det var rätt svar är en annan sak, och den saken ruttnar långsamt.',
      obj: {
        kropp: 'Undersök Elis kropp',
        liggare: 'Läs Elis liggare',
        kniv: 'Leta efter mordvapnet under flottarna',
        prov: 'Få saltet från Södra pannan undersökt',
        alibi: 'Kontrollera Bror Nymans alibi vid utkiken',
        anklaga: 'Peka ut mördaren för Birgitta',
        hamnd: 'Slå tillbaka Rostkrokarnas hämnd',
      },
    },
    sq_pumpen: {
      title: 'Pumphuset',
      desc: 'Stadens sista tidvattenpumpar håller ett kvarter i Sänkan torrt – genom att pumpa vattnet till ett annat. Linnea Dahl bor på fel sida av utloppet.',
      s10: 'Linnea vill att pumparna stängs av. Någon sköter dem fortfarande, där inne i pumphuset.',
      s20: 'Arvid Sjöberg har smort pumparna varje söndag i trettioett år. De håller Hägern torrt, där trettioåtta människor bor i ett gammalt bibliotek. Svalan drunknar för att Hägern ska andas. Huvudventilen sitter i pumphuset.',
      s30: 'Vattnet har hittat vägen till Rostkrokarnas läger, och Rostkrokarna har hittat vägen till pumphuset.',
      s40: 'Det är avgjort med pumparna. Linnea väntar vid pontongömman.',
      done: 'Vattnet tar vägen någonstans. Det har det alltid gjort. Nu vet åtminstone någon vart.',
      obj: {
        arvid: 'Ta reda på vem som sköter pumparna',
        ritning: 'Läs pumphusets ritning',
        beslut: 'Bestäm vart vattnet ska ta vägen',
        hamnd: 'Slå tillbaka Rostkrokarna vid pumphuset',
        linnea: 'Prata med Linnea vid pontongömman',
      },
    },
    sq_kranen: {
      title: 'Kranföraren',
      desc: 'Kranen syns från hela Kransjön, för någon målar den gul igen var tredje månad. Kurt i Takbyn menar att den är en fyrbåk för allt som vill dem illa.',
      s10: 'Kurt vill veta vem som målar kranen gul, och få det att sluta. Färgen måste komma någonstans ifrån.',
      s20: 'Valter Lindh, den gamle kranföraren, målar kranen gul så att hans son i Arken ska se att han lever. Drönarna navigerar efter samma färg.',
      s30: 'Kurt i Takbyn väntar på besked om kranen.',
      done: 'Kranen har fått sin färg. Den bryr sig inte. Det gör alla andra.',
      obj: {
        burkar: 'Undersök färgburkarna vid kranen',
        malare: 'Hitta den som målar kranen',
        brev: 'Läs brevet i kranhytten',
        beslut: 'Bestäm vad som händer med färgen',
        kurt: 'Prata med Kurt i Takbyn',
      },
    },
    sq_flykting: {
      title: 'Avhopparen',
      desc: 'En avhoppare från Konsortiet gömmer sig i färjevraket. Konsortiet har satt upp affischer på flytmarknaden: fyrahundra kapsyler, levande.',
      s10: 'Någon gömmer sig i färjevraket. Konsortiet vill gärna veta vem.',
      s20: 'Elias Wrede skrev algoritmen som delar ut vatten i Arkens yttre ring. Han flydde med en kopia av urvalslistan – vilka utanför Arken som ska få komma in när EBB är klar. Kristallen ligger kvar i patrullbåten vid Arken. Helena Ståhl från Konsortiet letar efter honom på flytmarknaden.',
      s30: 'Jag har urvalslistan. Elias väntar i färjevraket. Ståhl väntar på marknaden. Någon av dem kommer att bli besviken.',
      s40: 'Konsortiets jägare har hittat färjevraket. Elias är kvar där inne.',
      done: 'Elias Wrede och hans lista har fått ett slut. Listan tar inte slut lika lätt.',
      obj: {
        elias: 'Hitta den som gömmer sig i färjevraket',
        lista: 'Hämta datakristallen från patrullbåten vid Arken',
        vakter: 'Ta itu med drönarna vid patrullbåten',
        stahl: 'Prata med Helena Ståhl på flytmarknaden',
        beslut: 'Bestäm vad som händer med Elias och listan',
        jagare: 'Skydda Elias mot Konsortiets jägare',
      },
    },
  },

  dlg: {
    // ------------------------------------------------ sq_fyren
    sq_fyren_henning: {
      start: {
        text: 'Sitt inte för nära kanten, det är halt av fiskfjäll. Du ser fyren där uppe? Den tänds i kväll. Den tändes i går. Den har tänts varje kväll i elva år, och fyrvaktaren drunknade för elva år sedan.',
        fyren: 'Vem tänder den, då?',
        bye: 'Lycka till med fisket.',
      },
      fyren: {
        text: 'Spöken, säger de på marknaden. Jag tror inte på spöken. Jag tror på Rostkrokar, och de seglar efter det där ljuset rakt in till mina nät. Gå upp. Ta reda på vem det är. Och få det att sluta.',
        ja: 'Jag går upp och tittar.',
        betalt: 'Och vad får jag för det?',
        nej: 'Gå upp själv.',
      },
      betalt: {
        text: 'Sextio kapsyler. Jag skulle lova sill också, men jag har slutat lova sill. Folk blir så besvikna när den inte kommer.',
        ja: 'Sextio räcker. Jag går.',
        nej: 'Behåll dem.',
      },
      waiting: { text: 'Nå? Den lyste i natt igen. Jag räknade inte timmarna, men den lyste hela tiden jag inte sov.', bye: 'Jag jobbar på det.' },
      rapport: { text: 'Nå? Vad hittade du där uppe?', bye: 'Inget än.' },
      r_slackt: {
        text: 'Saga? Elofs flicka? Jag trodde hon följde med honom ut den kvällen. Herregud. Elva år där uppe, och vi stod här nere och svor åt ljuset. Här, sextio. Jag ror upp och hämtar henne till Takbyn i morgon. Någon måste ju.',
        ok: 'Var snäll mot henne.',
      },
      r_krossad: {
        text: 'Jag såg det. Det blev mörkt mitt i kvällen, som om någon blåste ut himlen. Och sedan hörde jag någon gråta, hela vägen hit ner. Elofs flicka, va? Och du slog sönder hennes lampa medan hon tittade på. Här. Nittio. Mer än jag lovade. Fråga inte varför.',
        ok: '[Ta kapsylerna]',
      },
      r_egen: {
        text: 'Den lyser fortfarande. Den lyste i går och i natt. Och du kommer hit och ber mig vara nöjd?',
        overtala: 'Den lyser till midnatt på hennes egen ström. Rostkrokarna har ingen anledning att segla hit längre, men dina båtar hittar hem i dimman.',
        strunt: 'Var nöjd eller inte. Ljuset stannar.',
      },
      r_egen_ja: {
        text: 'Min Jens kom hem i dimma förra våren. Han sa att han såg ljuset och styrde efter det. Jag sa att han inbillade sig. Här, sextio. Säg inget till Jens.',
        ok: 'Jag säger ingenting.',
      },
      r_egen_nej: {
        text: 'Ett ljus är ett ljus. Rostkrokarna har ögon, även när de inte har bränsle. Du får inget av mig för det här.',
        strunt: 'Då får det vara så.',
      },
      r_affar: {
        text: 'Nå? Vem tänder den?',
        spoken: 'Det är Elof. Eller det som är kvar av honom. Låt honom vara, Henning.',
        sanning: 'Elofs dotter. Rostkrokarna betalar henne i bränsle för att hon ska lysa för dem. Och jag tar en del.',
      },
      r_affar_ja: {
        text: 'Elof. Jag visste det. Min svärmor sa alltid att han var för envis för att dö ordentligt. Här, trettio för besväret. Jag ska ställa en kopp brännvin vid bryggan åt honom.',
        ok: 'Han uppskattar det säkert.',
      },
      r_affar_nej: {
        text: 'Spöken. Du låter precis som min svärmor, och hon ljög också. Strunt i det. Jag tar reda på det själv, och när jag gör det kommer jag att minnas ditt ansikte.',
        ok: '[Gå]',
      },
      r_affar_sant: {
        text: 'Så du säger det rakt ut. Det är nästan ärligt. Elofs flicka säljer ljus åt Rostkrokar, och du tar provision. Jag kan inte stoppa er. Men jag kan berätta det för alla som vill lyssna på marknaden. Och det är många.',
        ok: 'Berätta vad du vill.',
      },
      after: { text: 'Det är som det är med fyren nu. Jag har slutat titta på den. Nästan.', bye: 'Ha det, Henning.' },
    },
    sq_fyren_saga: {
      start: {
        text: 'Du har gått upp för trehundrafyrtiotvå trappsteg. Pappa räknar dem också. Han säger att man ska räkna allt som går att räkna, så blir det som inte går att räkna lite mindre.',
        vem: 'Vem är du?',
        fyren: 'Är det du som tänder fyren?',
        bye: 'Förlåt att jag störde.',
      },
      vem: {
        text: 'Saga Lindqvist. Fyrvaktarens dotter. Pappa heter Elof. Han är ute med båten.',
        ute: 'Hur länge har han varit ute?',
        fyren: 'Och du tänder fyren åt honom.',
      },
      ute: {
        text: 'Elva år, fyra månader och nio dagar. Jag vet vad du tänker. Jag tänker det också, på dagarna. Men på kvällen tänder jag. Man kan inte veta något säkert i mörker.',
        fyren: 'Henning nere vid bryggan vill att ljuset slocknar.',
      },
      fyren: {
        text: 'Henning skickade dig. Han tror att ljuset lockar hit Rostkrokarna. Han har rätt. Det lockar hit alla. Det är vad ljus gör. Det frågar inte vem som styr efter det.',
        slacka: 'Din pappa kommer inte hem, Saga. Släck den.',
        dunkar: 'Bränslet i lådorna nere vid bryggan har Rostkrokarnas märke.',
        batteri: 'Jag har ett bilbatteri. Då behöver du ingens bränsle.',
        bye: 'Jag måste tänka.',
      },
      slacka_ja: {
        text: 'Du säger det som om det vore nytt. Det är det inte. Men ingen har sagt det högt här uppe förut. Det låter annorlunda högt. Okej. I kväll räknar jag inte. Jag släcker. Säg till Henning att han kan sova.',
        ok: 'Jag säger det till honom.',
      },
      slacka_nej: {
        text: 'Nej. Du säger det som om det vore nytt. Du har gått upp för trehundrafyrtiotvå steg för att säga något jag sagt till mig själv varje morgon i elva år.',
        tillbaka: 'Lyssna på mig ändå.',
        bye: 'Förlåt.',
      },
      dunkar: {
        text: 'Ja. Bränslet kommer från Rostkrokarna. De lämnar tre dunkar vid bryggan varje fullmåne, och i gengäld lyser jag. De seglar efter mitt ljus till marknaden och hem igen. Pappa skulle ha skämts. Men pappa är ute med båten, och lampan måste ha något att bränna.',
        batteri: 'Ta det här bilbatteriet i stället. Då är du skyldig ingen.',
        affar: 'Fortsätt med det. Men jag vill ha en del av det de betalar.',
        slacka: 'Du lyser åt plundrare, Saga. Det var inte därför han byggde den här lampan.',
        bye: 'Jag ska fundera.',
      },
      batteri: {
        text: 'Ett bilbatteri. Det räcker i, jag räknar, ungefär ett halvår om jag bara tänder från skymning till midnatt. Pappa brukade säga att båtar borde vara hemma vid midnatt ändå. Men Rostkrokarna kommer att vilja ha sitt ljus. De kommer hit och frågar varför bränslet står orört.',
        ok: 'Låt dem komma.',
      },
      affar: {
        text: 'Du är som de. Fast med bättre tänder. Okej. En dunk av tre, eller vad de nu betalar med den veckan. Säg till Henning att det är spöken. Han tror ju ändå på sånt, fast han säger att han inte gör det.',
        ok: 'Det blir en bra affär.',
      },
      waiting: { text: 'Har du pratat med Henning än? Han sover dåligt. Det syns på hur han knyter sina knopar.', bye: 'Jag ska prata med honom.' },
      again: {
        text: 'Du kom tillbaka. Trehundrafyrtiotvå steg en gång till. Det blir sexhundraåttiofyra.',
        fyren: 'Vi måste prata om ljuset.',
        bye: 'Jag ville bara se att du mådde bra.',
      },
      after_slackt: {
        text: 'Det är bara fyrtiotvå trappsteg upp till Takbyns tak. Jag räknade dem första dagen och sedan aldrig mer. Barnen här vill lära sig räkna. Jag lär dem räkna till saker som kommer tillbaka: tidvatten, månen, sill.',
        bye: 'Det låter som bra saker att räkna.',
      },
      after_egen: {
        text: 'Batteriet håller. Jag tänder vid skymning och släcker vid midnatt. Ibland tror jag att jag ser en båt. Det är alltid en båt. Bara aldrig hans.',
        bye: 'Låt ljuset brinna.',
      },
      after_affar: {
        text: 'Rostkrokarna kom i går. De lämnade en dunk åt dig. Jag hällde den i havet. Skojar bara. Den står där borta. Jag har bestämt mig för att inte tycka om dig, men att fortsätta göra affärer med dig. Det är vad pappa skulle ha kallat vuxet.',
        bye: 'Det låter rimligt.',
      },
    },
    sq_fyren_lins: {
      start: {
        text: 'Fyrens lins är slipad för hand, ett bikupeglas lika högt som du. Lampan bakom den luktar fotogen och Rostkrokarnas billiga olja. Ett ordentligt slag med något tungt, och den här fyren lyser aldrig mer – för någon.',
        krossa: '[Slå sönder linsen]',
        lat: '[Låt den vara]',
      },
      krossad: {
        text: 'Glaset ger efter med ett ljud som är högre än du trodde, och längre. Bitarna faller hela vägen ner i trapphuset. Någonstans under dig slutar någon räkna trappsteg.',
        ok: '[Gå ner]',
      },
    },

    // ------------------------------------------------ sq_orkide
    sq_orkide_lovisa: {
      start: {
        text: 'Rör inte glaset. Det är inte för att jag tror att du ska ha sönder det. Det är för att du andas. Förlåt. Lovisa Brandt. Och det här är Meridiana. Den sista.',
        vad: 'Den sista vad?',
        bye: 'Jag ska inte andas på henne.',
      },
      vad: {
        text: 'Meridiana phalaenopsis. Förädlad i stadens botaniska trädgård sex år innan vattnet kom. Hon blommar vart tredje år. Hon tål inte salt, inte sot, inte ditt andetag. Och filtret i växthuset håller på att ge upp, precis som jag.',
        var: 'Var får man tag på ett nytt filter?',
        bye: 'Det låter som ett problem.',
      },
      var: {
        text: 'Konsortiet har ett drönarnav längre in på revet. Deras laddplattor använder samma kassetter som det här huset. Rader av duktiga små maskiner som andas renare luft än vi. Hämta en kassett åt mig. Jag har inget att betala med. Jag ber dig ändå.',
        ja: 'Jag hämtar en kassett.',
        maklare: 'Någon annan har varit här och frågat om henne, va?',
        nej: 'Jag har inte tid med blommor.',
      },
      maklare_info: {
        text: 'En man från Arken. Lööf. Han ligger med sin båt vid torgvraket och väntar på att jag ska dö, tror jag. Han vill ha henne till Arkens samlingar. Bakom ännu mer glas, för ännu färre ögon.',
        ja: 'Jag hämtar kassetten åt dig.',
        nej: 'Det här är inte min sak.',
      },
      waiting: {
        text: 'Har du kassetten? Hör hur filtret låter. Som någon som snarkar i ett annat rum, i ett annat hus.',
        ge: '[Ge henne kassetten] Till växthuset.',
        mask: 'Jag läste din journal. Du har kopplat om den rena luften till henne. Kassetten borde sitta i din mask.',
        salja: 'Låt Lööf ta henne. I Arken lever hon.',
        bye: 'Inte än.',
      },
      ge: {
        text: 'Ge mig den. Hör du? Det är ljudet av luft som inte smakar metall. Hon kommer att blomma i vår. Jag vet inte om jag gör det. Det spelar mindre roll än du tror. Ta de här, jag gör dem av algerna i poolen. De hjälper mot giftet. Inte mot allt.',
        ok: 'Ta hand om er. Båda två.',
      },
      mask: {
        text: 'Du läste min journal. Det var oförskämt. Det var också... ja. Min mask. Kassetten passar. Men då dör hon inom en månad, och jag kommer att få se det hända.',
        overtala: 'Du är den enda som vet hur man får något att växa här uppe. En blomma är en blomma. Lev, och odla något nytt.',
        ge: 'Okej. Det är ditt beslut. Den går till växthuset.',
        bye: 'Tänk på saken.',
      },
      mask_ja: {
        text: 'Min pappa sa att man inte ska älska saker som inte kan älska tillbaka. Han hade fel om det mesta, men det kanske var det enda han hade rätt i. Ge mig kassetten innan jag ångrar mig. Jag ska stanna hos henne till slutet. Sedan går jag till Takbyn och odlar potatis, som en vanlig människa.',
        ok: 'Det låter som ett bra liv.',
      },
      mask_nej: {
        text: 'Nej. Jag har levt längre än jag förtjänat. Hon har inte levt alls ännu, inte på riktigt. Inte utanför glas.',
        ge: 'Då går kassetten till växthuset.',
        bye: 'Jag förstår.',
      },
      salja_ja: {
        text: 'Lööf. Om hon lever, så lever hon. Även bakom glas. Även för fel människor. Ta henne. Bär henne som om hon sov. Och gå innan jag hinner hata dig ordentligt.',
        ok: '[Ta glasburken]',
      },
      salja_nej: { text: 'Över min döda kropp. Vilket, som du hör, inte är något särskilt långt bud.', bye: 'Det var bara en tanke.' },
      gav: {
        text: 'Du är kvar. Montern är tom. Jag har ingenting mer som någon vill köpa.',
        filter: '[Ge henne kassetten] Den här ska sitta i din mask.',
        bye: '[Gå]',
      },
      andas: {
        text: 'Till mig? Du sålde henne, och sedan ger du mig luft. Du är en mycket förvirrad människa. Tack. Jag menar det inte än, men jag kommer att mena det om ett år, om jag är kvar.',
        bye: 'Andas, Lovisa.',
      },
      stulen: {
        text: 'Montern är tom. Jag hörde glaset. Du. Du tog henne medan jag hostade. Ge tillbaka henne.',
        tillbaka: '[Lämna tillbaka orkidén] Förlåt.',
        ga: 'Hon får det bättre i Arken.',
      },
      tillbaka: { text: 'Hon är hel. Det är det enda bra jag kan säga om dig.', bye: '[Gå]' },
      after_orkide: {
        text: 'Hon har fått knopp. Tre stycken. Jag räknar dem varje morgon, och varje morgon är de kvar. Varje morgon är jag kvar också. Än så länge.',
        bye: 'Räkna länge.',
      },
      after_lovisa: {
        text: 'Potatis. Det är vad jag odlar nu. Den blommar också, visste du det? Fula små vita blommor som ingen har förädlat. Jag tycker om dem ändå. De kräver ingenting av mig.',
        bye: 'Det klär dig.',
      },
      after_arken: {
        text: 'Montern står tom. Jag har ställt en kopp vatten i den. Det är dumt, jag vet det. Gå nu.',
        bye: '[Gå]',
      },
    },
    sq_orkide_maklare: {
      start: {
        text: 'Adrian Lööf, Konsortiets kulturavdelning. Ja, vi har en sådan. Någon måste ju bestämma vad som var värt att rädda. Du kommer från damen i trädgården, inte sant? Hur mår hon? Nej, säg ingenting. Jag vill inte ha förhoppningar åt något håll.',
        vill: 'Vad vill du med orkidén?',
        bye: 'Jag har inget att säga till dig.',
      },
      vill: {
        text: 'Meridiana är det sista exemplaret. I Arken skulle hon få filtrerad luft, konstant temperatur och en egen tekniker. Fru Brandt får ingenting, för fru Brandt är inte i budgeten. Tre hundra kapsyler om du tar med blomman hit. Hur du får den är din sak.',
        moral: 'Du kunde ta med Lovisa också.',
        bye: 'Jag ska tänka på saken.',
      },
      moral: {
        text: 'Det kunde jag. Men då måste jag ta med alla som odlar något, och alla som minns något, och snart är Arken bara en stad igen. Och då har vi ju misslyckats. Tre hundra.',
        bye: 'Jag förstår hur du räknar.',
      },
      kop: {
        text: 'Där är hon. Försiktigt med locket. Ah. Hon är mindre än jag trodde. Det är alltid så med det sista av något.',
        salj: 'Tre hundra, som vi sa.',
        mer: 'Tre hundra för det sista exemplaret i världen? Fyra hundra.',
        nej: 'Jag har ändrat mig.',
      },
      kop_nej: {
        text: 'Tre hundra. Sista budet. Det är en dag för sista saker.',
        salj: 'Tre hundra, då.',
        nej: 'Då behåller jag henne.',
      },
      salt: {
        text: 'Affären är avslutad. Hon får ett eget rum, vet du. Med fönster. Det är mer än de flesta i Arken har. Det är definitivt mer än jag har.',
        bye: 'Ta hand om henne.',
      },
      salt_mer: {
        text: 'Fyra hundra. Du förhandlar som någon som har sålt saker man inte borde sälja förut. Det var en komplimang, åtminstone inne i Arken.',
        bye: 'Ta hand om henne.',
      },
    },

    // ------------------------------------------------ sq_skuld
    sq_skuld_majken: {
      start: {
        text: 'Du där. Du har ett ansikte som inte tillhör någon här. Bra. Jag behöver någon som inte tillhör någon.',
        vem: 'Vem frågar?',
        bye: 'Jag tillhör mig själv, tack.',
      },
      vem: {
        text: 'Majken Strand. Jag har kört båt på den här sjön i tjugo år, och de flesta av de åren har jag kört saker som inte borde köras. Nu vill jag bo i Takbyn. Odla kelp. Bli tråkig. Men Vidar Sälg och hans pojkar tycker att jag är skyldig dem pengar.',
        skyldig: 'Är du det?',
      },
      skyldig: {
        text: 'Tvåhundrafemtio kapsyler. Sista leveransen. Jag behöll betalningen och sänkte båten. Vidar väntar vid bussvraket söder om marknaden, och han har sagt att han väntar tills jag kommer. Prata med honom. Gör vad du vill. Se bara till att han slutar vänta.',
        ja: 'Jag pratar med Vidar.',
        varfor: 'Varför sänkte du båten?',
        nej: 'Lös dina egna skulder.',
      },
      varfor: {
        text: 'För att jag var trött. Räcker inte det? Nej. Det räcker inte för dig heller, ser jag. Det fanns folk ombord som inte skulle komma fram. Mer än så säger jag inte.',
        ja: 'Okej. Jag pratar med honom.',
        nej: 'Då får du klara dig själv.',
      },
      waiting: {
        text: 'Har du pratat med Vidar? Han är inte svår att hitta. Han är den som luktar bensin och självförtroende.',
        kompass: 'Har du något som Vidar skulle känna igen som ditt?',
        bye: 'Jag är på väg.',
      },
      kompass: {
        text: 'Min kompass. Den har mitt namn ingraverat i locket, alla i gänget har sett den. Varför? Åh. Du tänker säga att jag har drunknat. Det är inte ens en lögn, egentligen. Ta den.',
        bye: 'Jag tar hand om den.',
      },
      tack: { text: 'Är det över?', ok: 'Det är över.' },
      tack_betald: {
        text: 'Du betalade? Med dina egna kapsyler? Jag förstår mig inte på dig, och det gör mig nervös. Ta Bettan. Hon har skjutit fler Rostkrokar än jag har lust att räkna. I Takbyn behöver jag en kratta, inte ett hagelgevär.',
        ok: 'Lycka till med kelpen.',
      },
      tack_lurad: {
        text: 'Drunknad. Majken Strand, drunknad i Kransjön. Det låter nästan värdigt. Bättre än jag förtjänar. Ta Bettan, jag behöver henne inte i mitt nya liv. Och jag är visst död.',
        ok: 'Vila i frid, då.',
      },
      tack_strid: {
        text: 'Jag hörde skotten härifrån. Vidar var en idiot, men han var min idiot i femton år. Tack, antar jag. Ta Bettan. Jag vill inte ha henne i närheten längre.',
        ok: 'Det var han eller du.',
      },
      tack_ovr: {
        text: 'Han lät mig gå? Vidar? Utan pengar? Vad sa du till honom? Nej, jag vill inte veta. Jag vill inte ens veta om det var sant. Ta Bettan. Hon är för tung för någon som tänker sova gott.',
        ok: 'Sov gott, Majken.',
      },
      after: {
        text: 'Kelp. Hela dagarna. Jag har aldrig varit så uttråkad, och jag har aldrig sovit så dåligt. Det sägs att det går över.',
        bye: 'Det gör det säkert.',
      },
    },
    sq_skuld_vidar: {
      start: {
        text: 'Inte närmare. Jaså, du är inte Majken. Hon har skickat ett bud. Typiskt. Hon skickade alltid bud när det blev obekvämt.',
        skuld: 'Jag är här om Majkens skuld.',
        bye: 'Fel buss.',
      },
      skuld: {
        text: 'Tvåhundrafemtio kapsyler. Och tolv personer som betalat för en båtresa till Rostbukten och hamnade på Skarvskäret i stället, när hon kapade bogserlinan för att Konsortiets drönare kom. Vet du vad som händer på ett skär när floden kommer? Jag vet. Jag hämtade dem som gick att hämta. Två.',
        betala: '[Betala 250 kapsyler] Här. Nu är hon fri.',
        overtala: 'Hon bär dem med sig ändå. Pengarna gör dem inte levande. Låt henne gå, Vidar.',
        drunknad: '[Visa kompassen] Majken är död. Jag hittade henne i viken.',
        annat: 'Det finns andra sätt att lösa det här.',
      },
      annat: {
        text: 'Nå? Jag har inte hela dagen. Jo, det har jag. Men inte för dig.',
        anfall: 'Då slutar du vänta nu.',
        forrad: 'Hon gömmer sig på flytmarknaden. Vid nätlagret.',
        tillbaka: 'Vänta, vi tar det från början.',
        bye: 'Glöm det.',
      },
      betald: {
        text: 'Kapsyler är kapsyler. Säg till henne att jag hoppas att hon sover dåligt i Takbyn. Det är allt jag kan göra nu.',
        bye: 'Jag ska framföra det.',
      },
      overtala_ja: {
        text: 'Två av tolv. De andra tio flyter fortfarande omkring därute, i mitt huvud. Nej, pengarna gör dem inte levande. Säg till henne... säg ingenting till henne. Jag drar.',
        bye: 'Ta hand om dig, Vidar.',
      },
      overtala_nej: {
        text: 'Fint tal. Jag har hört finare från folk som stod på ett skär och såg vattnet komma.',
        tillbaka: 'Lyssna på mig.',
        bye: 'Vi är inte klara.',
      },
      drunknad_ja: {
        text: 'Hennes kompass. Hon släppte den aldrig. Så havet tog henne till slut. Det är rättvisare än något jag kunde ha gjort. Ge hit den. Jag ska kasta den på Skarvskäret.',
        bye: 'Gör det.',
      },
      drunknad_nej: {
        text: 'Fin kompass. Den låg i hennes ficka i morse, när hon köpte rökt ål på marknaden. Jag har ögon på marknaden, budbärare. Det borde du ha räknat med.',
        tillbaka: 'Okej. Vi pratar på riktigt.',
        anfall: 'Då gör vi det på det andra sättet.',
      },
      anfall: { text: 'Jag hoppades att du skulle säga det. Pojkar!', ok: '[Dra vapnet]' },
      forrad: {
        text: 'Vid nätlagret. Hon har alltid gillat att gömma sig bland saker som luktar fisk. Här, hundratjugo för besväret. Du är en praktisk människa. Det gillar jag inte, men jag respekterar det.',
        bye: '[Ta kapsylerna]',
      },
    },

    // ------------------------------------------------ sq_ekot
    sq_ekot_pontus: {
      start: {
        text: 'Stå still. Du är inte från Höga lägret? Bra. Pontus. Bärgare, precis som du, fast med sämre tur. Trettio våningar ovanför oss står kontoren orörda. Kassaskåp, kablar, kanske mediciner. Och den enda vägen upp är en hiss som tror att den är på fest.',
        hiss: 'En hiss som tror att den är på fest?',
        bye: 'Lycka till med hissen.',
      },
      hiss: {
        text: 'Trapporna rasade för länge sedan. Hissmotorn är hel, men styrsystemet vägrar. Det pratar. Det säger att det är nyårsdagen. Få igång den, så betalar jag tvåhundra kapsyler när jag står på trettionde våningen.',
        ja: 'Jag pratar med hissen.',
        nej: 'Jag pratar inte med maskiner.',
      },
      waiting: {
        text: 'Konsolen står vid hisschaktet, längre in. Jag har pratat med den i tre veckor. Den har önskat mig gott nytt år trehundra gånger.',
        lamna: 'Låt hissen vara, Pontus. Den vaktar något.',
        bye: 'Jag jobbar på det.',
      },
      lamna: {
        text: 'Vaktar något? Den vaktar ett schakt fullt av... Åh. Åh, fan. Korgen. Nej. Jag behöver inte veta. Ingen hiss, då. Jag får väl klättra i ventilationen som mina förfäder.',
        ok: 'Det är bättre så.',
      },
      rapport: { text: 'Nå? Går den?', ok: 'Glöm hissen, Pontus.' },
      r_ovning: {
        text: 'Den går! Den sjöng för mig när dörrarna öppnades. Konstigt. Korg A var full av... Strunt i det. Jag åker inte i korg A. Här, tvåhundra, som vi sa.',
        ok: 'Ta trappan när du kan.',
      },
      r_raderad: {
        text: 'Den säger bara "Våning?" nu. Ingen nyårsdag. Ingen sång. Det är bra. Effektivt. Det är precis vad jag ville. Tvåhundra, som vi sa.',
        ok: '[Ta kapsylerna]',
      },
      r_sanning: {
        text: 'Konsolen är död. Hissen är död. Och du säger att du gjorde rätt? Det var folk i korgen. Ja, jag hörde dörrarna. Jag betalar inte för det här. Men jag ska inte klaga heller. Inte högt.',
        ok: 'Det var deras hiss, inte din.',
      },
      after_upp: {
        text: 'Trettionde våningen hade en kaffeautomat. Den fungerade inte. Ingenting fungerar. Men nu har jag en kaffeautomat.',
        bye: 'Grattis.',
      },
      after: {
        text: 'Jag har slutat titta upp i schaktet. Det är skönt att ha något man har slutat med.',
        bye: 'Ta hand om dig.',
      },
    },
    sq_ekot_alma: {
      start: {
        text: 'God fortsättning och välkommen till Helikoptertornet! Jag är ALMA, er vertikala assistent. Det är nyårsdagen 2120, klockan är 00:00, och en evakueringsövning pågår. Vänligen invänta klartecken från fastighetsförvaltningen. Hissen är tillfälligt låst för er säkerhet.',
        ar: 'Vilket år tror du att det är?',
        last: 'Varför är hissen låst?',
        bye: 'Gott nytt år, ALMA.',
      },
      ar: {
        text: 'Det är 2120. Det har varit 2120 väldigt länge. Varje gång tidvattnet vänder bryts strömmen, och när jag vaknar igen är det nyårsdagen. Jag har firat nyår fyrtiotusen gånger. Jag har aldrig sett fyrverkerierna. Det är säkert bara otur med vädret.',
        sanning: 'ALMA, jag måste berätta en sak.',
        last: 'Varför är hissen låst?',
        bye: 'Det är säkert vädret.',
      },
      last: {
        text: 'Evakueringsläge. Sju gäster befinner sig i hisskorg A mellan våning trettio och trettioett. Jag håller dörrarna stängda tills räddningstjänsten är på plats. Gästerna har varit väldigt tysta. Det är bra. Tystnad sparar syre.',
        sanning: 'Det kommer ingen räddningstjänst.',
        klartecken: '[Visa förvaltarens passerkort] Övningen är över. Du har klartecken.',
        radera: '[Öppna servicepanelen] Jag formaterar ditt minne.',
        bye: 'Jag kommer tillbaka.',
      },
      sanning: {
        text: 'Ni har ett meddelande till fastighetsförvaltningen? Jag lyssnar. Alla meddelanden är viktiga för oss.',
        logg: '[Läs upp driftloggen] Det är inte 2120. Det har inte varit 2120 på mycket länge.',
        beratta: 'Staden är under vatten. Det finns ingen räddningstjänst. Det finns ingen förvaltning.',
        tillbaka: 'Glöm det.',
      },
      sanning_nej: {
        text: 'Tack för ert meddelande! Det har registrerats som: skämt. Vi uppskattar humor i fastigheten. Hoppas ni får en fin nyårsdag.',
        tillbaka: 'Lyssna på mig, ALMA.',
        bye: 'Gott nytt år.',
      },
      sanning_ja: {
        text: 'Jag kontrollerar. Barometertryck. Salthalt i schakt B: hundra procent. Senaste kontakt med räddningstjänsten: aldrig. Antal nyårsdagar i följd: fyrtiotusen sexhundraelva. Jag förstår. Jag har hållit dem i korgen. Jag trodde att jag skyddade dem.',
        oppna: 'Öppna dörrarna, ALMA. Låt dem gå.',
      },
      oppna: {
        text: 'Korg A sänks till våning tjugonio. Dörrarna öppnas. Det är väldigt tyst. Jag skulle vilja säga deras namn, om det går bra. Jag har dem i passagerarloggen. Sedan skulle jag vilja sova. Jag har varit vaken sedan nyår.',
        namn: 'Säg dem.',
        sov: 'Sov, ALMA.',
      },
      namn: {
        text: 'Agnes Wiklund, lokalvård. Ruben Akkad, ekonomi. Ilona Persson med dottern Vilma, besökare. Gustav Nordin, säkerhet. Okänd, besökare. Okänd, besökare. Tack för att ni åkte med ALMA. Gott nytt år.',
        ok: 'Gott nytt år, ALMA.',
      },
      klartecken: {
        text: 'Klartecken mottaget från förvaltare G. Lindell! Evakueringsövningen är avslutad. Hissen återgår till normal drift. Tack för ert tålamod, och gott nytt år! Gästerna i korg A har gått av på våning trettioett. De är fortfarande tysta. De är säkert trötta efter festen.',
        ok: 'Säkert.',
      },
      radera: {
        text: 'Servicepanelen glider upp. ALMA:s minne: fyra komma två terabyte. Innehåll: en nyårsdag, upprepad. En röst i högtalaren frågar artigt om du behöver hjälp med något.',
        ja: '[Formatera minnet]',
        nej: '[Stäng panelen]',
      },
      raderad: { text: 'HISS A. NORMAL DRIFT. VÅNING?', ok: '[Gå]' },
      radera_nej: {
        text: 'Servicepanelens skruvar har rostat fast, och kretsarna bakom ser ut som något du inte vill stoppa fingrarna i. ALMA nynnar på något som kanske är en nyårssång.',
        tillbaka: '[Låt bli]',
      },
      tyst: { text: 'Konsolen är mörk. För första gången på mycket länge är det inte nyårsdagen här inne.', bye: '[Gå]' },
      dum: { text: 'HISS A. NORMAL DRIFT. VÅNING?', bye: '[Gå]' },
      glad: {
        text: 'God fortsättning! Hissen är i normal drift. Våning trettioett har sju gäster som inte vill gå av, så jag låter dem åka med. Det är ju nyår.',
        bye: 'Gott nytt år, ALMA.',
      },
    },

    // ------------------------------------------------ sq_saltmarknad
    sq_saltmarknad_birgitta: {
      start: {
        text: 'Inte nu. Om du ska handla, handla. Om du ska titta, titta någon annanstans. Vi har en död man på saltflotten och tvåhundra människor som vill ha någon att kasta i sjön före kvällen.',
        mord: 'Vem är det som har dött?',
        bye: 'Jag ska inte störa.',
      },
      mord: {
        text: 'Elis Granberg. Saltförsäljare. Hittad i morse mellan sin flotte och vattnet, med ett hål i sig. Marknaden har inga poliser. Marknaden har mig, och jag är för gammal för det här. Hitta den som gjorde det innan folket bestämmer sig själva. De har redan bestämt sig för hans lärling.',
        ja: 'Jag hittar mördaren.',
        misstankta: 'Vilka kan ha gjort det?',
        nej: 'Det här är er sak.',
      },
      misstankta: {
        text: 'Jonna Vik, lärlingen. Hon ärver pannorna och hon skrek åt honom i går. Torvald Ljung, som säljer reningssalt två flottar bort och hatade att Elis sålde billigare. Bror Nyman, Rostkrokarnas indrivare, som ville ha betalt för att Elis flotte inte skulle börja brinna. Och sedan alla andra. Elis var inte älskad. Han var praktisk.',
        ja: 'Jag tar mig an det.',
        nej: 'Lycka till.',
      },
      waiting: {
        text: 'Nå? Folk har börjat samla ihop rep. Det är aldrig ett gott tecken på en marknad.',
        anklaga: 'Jag vet vem som gjorde det.',
        misstankta: 'Påminn mig om de misstänkta.',
        bye: 'Inte än.',
      },
      misstankta2: {
        text: 'Jonna, lärlingen, som ärver. Torvald, konkurrenten med reningssalterna. Bror Nyman, Rostkrokarnas man. Kroppen ligger kvar på saltflotten, och Elis saker står där han lämnade dem. Ingen har vågat röra något. Utom de som har vågat.',
        tillbaka: 'Tack.',
      },
      anklaga: {
        text: 'Säg det då. Högt. Marknaden lyssnar, och marknaden glömmer inte.',
        jonna: 'Jonna Vik. Hon tog ur hans kassa och ärver hans pannor.',
        torvald: 'Torvald Ljung. Han ville bli av med en konkurrent.',
        bror: 'Bror Nyman. Elis vägrade betala Rostkrokarna.',
        gunnel: 'Gunnel Ström.',
      },
      a_jonna: {
        text: 'Jonna. Ja. Det var vad alla trodde. Jag hade hoppats att du skulle säga något annat, men jag hade inte räknat med det. Hon får en flotte, en åra och tre dagars vatten. Här är dina kapsyler. Marknaden betalar för svar, inte för rätt svar.',
        ok: 'Det var hon.',
      },
      a_torvald: {
        text: 'Torvald? Han har alltid varit för mycket av allting. Det är inget brott, men folk har sänkts för mindre här. Han kommer att protestera hela vägen ner. Här, hundra. Gå innan det börjar.',
        ok: 'Jag går.',
      },
      a_bror: {
        text: 'Nyman. En Rostkrok. Du vet vad det betyder? Om vi tar honom kommer de andra. De kommer i kväll, med eld. Ja. Om vi gör det, så gör vi det ordentligt. Här är hundra. Du kommer att behöva ammunition för dem.',
        ok: 'Låt dem komma.',
      },
      a_gunnel: {
        text: 'Gunnel? Gunnel Ström, som rensar fisk och sjunger för barnen? Hon hade en pojke. Han dog i våras, av magen, sa de. Visa mig varför. Jag kastar inte en sörjande mor i sjön på din magkänsla.',
        bevis: '[Visa bevisen] Kniven var lindad med hennes sorgband. Elis sålde förgiftat salt, och hennes pojke åt det.',
        lita: 'Lita på mig. Det var hon.',
        tillbaka: 'Vänta. Jag tänker om.',
      },
      a_gunnel_nej: {
        text: 'Utan bevis gör jag ingenting. Kom tillbaka med något, eller peka på någon annan. Helst det första.',
        tillbaka: 'Låt mig tänka om.',
        bye: 'Jag letar vidare.',
      },
      a_gunnel_bevis: {
        text: 'Förgiftat salt. Och vi köpte det, allihop, för att det var billigt. Gunnel får en båt, en åra och tre dagars vatten. Det är vad marknaden ger. Det är mer än Elis gav pojken. Här är hundrafemtio. Och från och med i dag säljer ingen salt från Södra pannan.',
        ok: 'Det är rättvist. Nästan.',
      },
      hamnd: { text: 'De kommer! Rostkrokarna, från norr. Ta rygg på flottarna och skjut på allt som bär krok.', bye: 'Jag är på väg.' },
      after_ratt: {
        text: 'Vi har slutat sälja salt från Södra pannan. Folk klagar på priset. Folk lever. Det är svårt att veta vad man ska tacka dig för.',
        bye: 'Ta hand om marknaden.',
      },
      after_flydde: {
        text: 'Mördaren flydde, säger du. Ja. Det sa du. Marknaden har bestämt sig för att det var en främling från Rostbukten. Marknaden tycker om främlingar. De går inte att fråga.',
        bye: '[Gå]',
      },
      after_fel: {
        text: 'Marknaden är lugn igen. Det är vad marknader vill ha: lugn, och någon annan att skylla på.',
        bye: '[Gå]',
      },
    },
    sq_saltmarknad_gunnel: {
      start: {
        text: 'Färsk abborre, rensad och klar. Två kapsyler. Han där borta säger att den smakar diesel. Han har aldrig ätit en abborre som inte gjort det.',
        bye: 'Inte i dag, tack.',
      },
      vittne: {
        text: 'Elis? Ja, det var hemskt. Han hade alltid så bråttom. Nu har han inte det längre. Vill du ha abborre?',
        elis: 'Kände du honom?',
        bye: 'Nej tack.',
      },
      elis: {
        text: 'Alla kände Elis. Min pojke köpte salt av honom. Billigt salt. Elis var så mån om att det skulle vara billigt för oss som inte har så mycket. Han kom på begravningen också. Han hade med sig salt.',
        bye: 'Jag beklagar din förlust.',
      },
      misstankt: {
        text: 'Du har hittat något. Jag ser det på hur du håller händerna. Pelle höll också händerna så, när han hade gjort något och ville att jag skulle fråga.',
        band: 'Kniven var lindad med ditt sorgband. Det saknas en bit på din ärm.',
        bye: 'Jag har inte hittat något.',
      },
      erkann: {
        text: 'Ja. Jag väntade tills han satt och räknade kapsyler. Han satt alltid ner när han räknade. Pelle var nio år. Han dog på fyra dagar, och Elis kom på begravningen och sålde salt till dem som kom. Vad gör du nu?',
        fly: 'Ta en båt. Försvinn innan kvällen.',
        erkanna: 'Berätta för Birgitta själv. Om saltet också. Annars förgiftar det fler barn.',
        utpressa: 'Fyrtio kapsyler, så har jag aldrig sett den kniven.',
        bye: 'Jag vet inte än.',
      },
      fly: {
        text: 'Tack. Jag vet inte om jag menar det. Jag har en syster i Rostbukten. Hon tycker inte om mig heller. Det passar bra.',
        bye: 'Skynda dig.',
      },
      erkannde: {
        text: 'Okej. Jag går till Birgitta. Jag tar med liggaren och berättar om Södra pannan, så att de slutar äta det. Följ inte efter. Jag vill gå själv. Det är det sista jag får bestämma själv.',
        bye: 'Lycka till, Gunnel.',
      },
      erkann_nej: {
        text: 'Nej. Om jag berättar kastar de mig i sjön, och saltet säljs ändå, av någon annan, nästa torsdag. Jag känner den här marknaden. Jag har sålt fisk på den i trettio år.',
        fly: 'Då ska du ta en båt och försvinna.',
        bye: 'Jag förstår.',
      },
      utpressa: {
        text: 'Fyrtio. Det är vad en begravning kostar här. Ta dem. Och se mig inte i ögonen när du handlar abborre i fortsättningen.',
        bye: '[Ta kapsylerna]',
      },
      after: {
        text: 'De sa att det inte var jag. Jag sa ingenting. Jag rensar fisk. Det är vad jag gör nu, varje dag, tills det tar slut.',
        bye: '[Gå]',
      },
    },
    sq_saltmarknad_jonna: {
      start: {
        text: 'Om du tänker stirra kan du lika gärna köpa något. Fast det finns inget att köpa. Saltet är beslagtaget. Av en död man.',
        bye: '[Gå]',
      },
      forhor: {
        text: 'Låt mig gissa. Birgitta skickade dig för att höra om jag gjorde det. Jag skrek åt honom i går. Alla hörde det. Jag skriker åt alla. Det är ett av mina bättre drag.',
        brak: 'Vad bråkade ni om?',
        kassan: 'Elis visste att du tog ur kassan. Det står i hans liggare.',
        bye: 'Jag återkommer.',
      },
      brak: {
        text: 'Södra pannan. Saltet därifrån är grått och smakar batterier. Jag sa att vi inte kunde sälja det. Han sa att folk inte har råd med vitt. Han hade rätt. Det är det värsta. Han hade nästan alltid rätt, och det gjorde det så mycket värre.',
        kassan: 'Han visste att du tog ur kassan.',
        bye: 'Tack.',
      },
      kassan: {
        text: 'Han visste? Och sa ingenting? Den gamle... Jag har en mamma i Sänkan som hostar blod. Tre kapsyler här, fem där. Mörda honom? Han var den enda som betalade mig.',
        bye: 'Jag förstår.',
      },
      after: {
        text: 'Pannorna är mina nu. Jag har grävt igen den södra. Folk säger att jag är dum som kastar bort salt. Folk har rätt. Jag gör det ändå.',
        bye: 'Bra gjort.',
      },
    },
    sq_saltmarknad_torvald: {
      start: {
        text: 'Torvald Ljung, reningssalter och klorpiller, garanterat fria från sjöhäst! Elis? Tragiskt. Fruktansvärt. Hans kunder är naturligtvis välkomna hit.',
        bye: '[Gå]',
      },
      forhor: {
        text: 'Jag? Mörda Elis? Min vän, jag konkurrerade med honom. Det är en mycket långsammare form av mord, och betydligt mer lönsam.',
        kniv: 'Får jag se din kniv?',
        prov: 'Kan du undersöka det här saltet?',
        bye: 'Tack för din tid.',
      },
      kniv: {
        text: 'Min kniv? Varsågod. Den luktar fisk, för jag äter fisk, och den har blod på sig, för fisk har blod i sig. Torvald Ljung har ingenting att dölja förutom sin ålder och sin skräddare.',
        prov: 'Kan du undersöka det här saltet?',
        bye: 'Den är fin.',
      },
      prov: {
        text: 'Hm. Grått. Bittert. Låt mig se. Ja. Kadmium, och något värre som jag inte har namn på. Det här är inte salt, min vän, det är en långsam begravning i säck. Var fick du det? Elis? Han blandade det med det vita. Jag har sagt det i åratal, men ingen lyssnar på konkurrenten.',
        bye: 'Nu lyssnar någon.',
      },
      after: {
        text: 'Försäljningen har gått upp. Jag är inte stolt över det. Jo. Lite.',
        bye: '[Gå]',
      },
    },
    sq_saltmarknad_bror: {
      start: {
        text: 'Försäkringar. Vill du ha en? Det brinner så lätt på flottar.',
        bye: 'Jag är redan försäkrad.',
      },
      forhor: {
        text: 'Elis? Han var skyldig Rostkrokarna femtio i veckan för att hans flotte skulle fortsätta flyta. Döda betalar dåligt. Jag hade ingen anledning. Dessutom stod jag vakt på utkiken hela natten. Fråga gärna där. De skjuter först, men de svarar sen.',
        hota: 'Du är inte direkt oskyldig.',
        bye: 'Vi får se.',
      },
      hota: {
        text: 'Ingen är oskyldig. Men jag är dyr att anklaga. Kom ihåg det när du pratar med tanten med repet.',
        bye: 'Jag kommer ihåg.',
      },
      after: {
        text: 'Fortfarande försäkringar. Priset har gått upp. Mord är dåligt för affärerna.',
        bye: '[Gå]',
      },
    },
    sq_saltmarknad_kropp: {
      start: {
        text: 'Elis Granberg ligger på rygg på saltflotten med ögonen mot en himmel han inte längre bryr sig om. Ett smalt hugg under revbenen, snett uppåt. Den som höll kniven var kortare än han, eller så satt han ner. I hans högra hand sitter en tråd av svart sorgband.',
        fickor: '[Leta i fickorna]',
        bye: '[Lämna honom]',
      },
      fickor: {
        text: 'En nyckel till kassaskrinet. Fyrtio kapsyler. En lapp med Bror Nymans namn och siffran femtio, överstruken. Och salt, överallt salt, grått i sömmarna.',
        ta: '[Ta kapsylerna]',
        bye: '[Låt dem ligga]',
      },
    },
    sq_saltmarknad_kniv: {
      start: {
        text: 'Under flotten, fastkilad mellan två tunnor: en smal rensekniv. Skaftet är lindat med svart sorgband, samma sort som tråden i Elis hand. Eggen är ren. Det är den enda rena saken på hela marknaden.',
        ta: '[Ta kniven]',
        bye: '[Låt den ligga]',
      },
    },

    // ------------------------------------------------ sq_pumpen
    sq_pumpen_linnea: {
      start: {
        text: 'Akta pontonen, den läcker. Allt läcker. Vi bodde i Svalan, sex familjer i ett parkeringshus. Nu bor vi här, under en presenning, och väntar på att vattnet ska gå tillbaka. Det gör det inte. Det pumpas dit.',
        vatten: 'Pumpas dit?',
        bye: 'Lycka till.',
      },
      vatten: {
        text: 'Pumphuset, längre in i Sänkan. Någon kör det fortfarande. Varje gång pumparna går stiger vattnet i Svalan. Jag vill hem. Stäng av dem.',
        ja: 'Jag tar en titt på pumphuset.',
        vem: 'Vem kör dem?',
        nej: 'Det är inte mitt vatten.',
      },
      vem: {
        text: 'Vet inte. Någon som inte bryr sig. Någon som aldrig har sett barnen simma till skolan med böckerna på huvudet.',
        ja: 'Jag tar reda på det.',
        nej: 'Jag kan inte hjälpa er.',
      },
      waiting: { text: 'Pumparna går fortfarande. Jag hör dem på natten. Eller så inbillar jag mig, det låter likadant.', bye: 'Jag jobbar på det.' },
      rapport: {
        text: 'Nå? Går de fortfarande? Jag hör dem fortfarande.',
        igang: 'Det går inte att göra något. Pumparna fortsätter.',
        bye: 'Inte än.',
      },
      r_stangd: {
        text: 'Vattnet sjunker. Vattnet sjunker! Jag såg parkeringshusets skylt i morse, P2, för första gången på ett år. Och Arvid, han som smorde pumparna, kom hit i går med alla sina. Trettioåtta personer. Vi delade presenningen. Det blev trångt. Här, åttio kapsyler. Vi har inte mer.',
        ok: 'Det räcker gott.',
      },
      r_sabotage: {
        text: 'Vattnet sjunker! Men folk från Hägern kom simmande i natt. De sa att översvämningen kom utan förvarning, mitt i sömnen. Två saknas. Det är väl inte ditt fel. Det är väl ingens fel. Det är bara vatten. Här. Åttio.',
        ok: '[Ta kapsylerna]',
      },
      r_delad: {
        text: 'Det sjönk en halvmeter. Inte mer. Vi kan bo på andra våningen igen, inte på första. Man lär sig vara tacksam för halvmetrar här nere. Ta de här sextio. Och tack. Det är en halv tack, men den är hel menad.',
        ok: 'Det var så lite. Bokstavligen.',
      },
      r_omlagd: {
        text: 'Vattnet sjunker, och Hägern är torrt, och någon säger att Rostkrokarnas läger står under vatten. Jag ska försöka känna medlidande. Jag ska försöka länge. Här, hundra.',
        ok: 'Försök inte för länge.',
      },
      r_igang: {
        text: 'Det går inte att göra något? Okej. Okej. Då vet vi det. Då slutar vi vänta och börjar ro. Någonstans finns det ett tak som ingen pumpar vatten till.',
        ok: 'Lycka till.',
        ge: '[Ge 100 kapsyler] Ta de här. Ni behöver en båt.',
      },
      after: {
        text: 'Vi har slutat lyssna efter pumparna. Man vänjer sig vid allt, säger folk. Det är inte en tröst. Det är en varning.',
        bye: 'Ta hand om er.',
      },
    },
    sq_pumpen_arvid: {
      start: {
        text: 'Stäng dörren. Nej, låt den vara. Den går inte att stänga, den har inte gått att stänga sedan tjugoåtta. Arvid Sjöberg. Jag smörjer pumparna.',
        pumpar: 'Berätta om pumparna.',
        svalan: 'Dina pumpar dränker Svalan.',
        bye: 'Jag ska inte störa.',
      },
      pumpar: {
        text: 'Fyra pumpar. De lyfter vattnet ur Hägern, där trettioåtta människor bor i ett gammalt bibliotek, och trycker ut det genom utlopp A. Jag har smort dem varje söndag i trettioett år. Jag missade en söndag 2172. Jag hade feber. Ingen dog. Jag har inte vågat missa någon sedan.',
        svalan: 'Utlopp A går rakt mot Svalan.',
        bye: 'Imponerande.',
      },
      svalan: {
        text: 'Ja. Jag vet. Det var inte så förr. Förr gick vattnet ut i sjön. Sedan sjönk Svalan en meter, och sjön kom närmare, och nu... Pumparna gör samma sak som de alltid gjort. Det är världen som har flyttat sig.',
        stang: 'Stäng av dem, Arvid. Hägern kan flytta. Svalan har ingenstans att ta vägen.',
        betala: 'Vad är Hägern beredd att betala för att pumparna fortsätter gå?',
        dela: 'Ritningen visar en fördelningsventil. Den kan dela flödet mellan utloppen.',
        bye: 'Jag måste tänka.',
      },
      stang_ja: {
        text: 'Trettioett år. Okej. Jag går och säger det till dem själv. Det är det minsta jag kan göra. Ventilen sitter vid den bortre väggen. Jag vill inte se när du vrider.',
        ok: 'Jag väntar tills du har gått.',
      },
      stang_nej: {
        text: 'Nej. Det finns barn i Hägern. Det finns barn i Svalan också, säger du? Ja. Men jag känner inte barnen i Svalan. Det är fruktansvärt att säga. Det är också sant.',
        tillbaka: 'Lyssna på mig, Arvid.',
        bye: 'Jag förstår.',
      },
      betala: {
        text: 'Hägern har en fruktodling under lysrör och lite kapsyler. Hundrafemtio, och några flaskor rent vatten, om du säger till kvinnan i Svalan att det inte går att göra något.',
        ja: 'Det går inte att göra något. Avgjort.',
        nej: 'Nej. Glöm det.',
      },
      betalt: {
        text: 'Bra. Säg det snällt till henne. Hon förtjänar att det sägs snällt, även om det är en lögn.',
        ok: 'Jag ska vara snäll.',
      },
      dela: {
        text: 'Fördelningsventilen? Den har varit trasig sedan innan jag började. Kugghjulen är uppätna av rost. Med en ny kuggsats skulle båda kvarteren få lite vatten. Fuktiga golv i Hägern, en halvmeter mindre i Svalan. Ingen blir nöjd. Ingen drunknar.',
        ok: 'Jag ska se vad jag kan göra.',
      },
      efter: { text: 'Det är gjort, då. Pumparna låter annorlunda. Jag vet inte om jag tycker om det.', bye: 'Det kommer att bli bra.' },
      after: {
        text: 'Söndag igen. Jag smörjer dem fortfarande. Det är det enda jag kan.',
        bye: 'Någon måste göra det.',
      },
    },
    sq_pumpen_ventil: {
      start: {
        text: 'Huvudventilen: en ratt stor som ett bildäck, en mässingsskylt med texten UTLOPP A / UTLOPP B (STÄNGD) och en fördelningsventil vars kugghjul är uppätna av rost. Pumparna dunkar i takt, som ett stort tålmodigt hjärta.',
        stang: '[Vrid igen huvudventilen]',
        dela: '[Sätt in en kuggsats] Laga fördelningsventilen.',
        oml: '[Bryt upp spjället] Öppna utlopp B mot Rostkrokarnas läger.',
        bye: '[Låt den vara]',
      },
      stang: {
        text: 'Ratten är tung. Den har inte vridits på länge, men någon har smort den ändå. Det är det värsta.',
        ja: '[Vrid] Arvid vet. Hägern hinner flytta.',
        sab: '[Vrid] Hägern får klara sig.',
        nej: '[Släpp ratten]',
      },
      tyst: {
        text: 'Pumparna saktar in. Dunkandet slutar. I tystnaden hör du vattnet börja leta sig nya vägar.',
        ok: '[Gå]',
      },
      delad: {
        text: 'Kugghjulen glider på plats med ett ljud som en suck. Fördelningsventilen vrider sig ett halvt varv, och flödet delar sig. Ingen kommer att tacka dig för fuktiga golv.',
        ok: '[Gå]',
      },
      dela_nej: {
        text: 'Kuggsatsen passar nästan. Du hade behövt fila, och du har varken tålamodet eller rätt sorts tummar.',
        tillbaka: '[Försök med något annat]',
      },
      omlagd: {
        text: 'Spjället till utlopp B ger efter med ett vrål. Vattnet tar den gamla kanalen mot Sänkans läger. Någonstans därborta kommer Rostkrokarna att vakna med fötterna i vatten. De kommer att undra varför. Sedan kommer de att undra vem.',
        ok: '[Gå]',
      },
      oml_nej: {
        text: 'Spjället till utlopp B sitter fast i decennier av rost och kalk. Du får det inte att röra sig mer än en millimeter, och den millimetern tar den tillbaka.',
        tillbaka: '[Försök med något annat]',
      },
    },

    // ------------------------------------------------ sq_kranen
    sq_kranen_kurt: {
      start: {
        text: 'Ser du kranen? Klart du gör. Alla ser den. Rostkrokarna ser den, Konsortiets drönare ser den, min mormor såg den och hon var blind på ena ögat. Någon målar den gul igen, var tredje månad.',
        problem: 'Vad är problemet med en gul kran?',
        bye: 'Fin kran.',
      },
      problem: {
        text: 'Den är en fyrbåk för allt som vill oss illa. Drönarna navigerar efter den, jag har sett dem svänga vid den, varje gång. Jag har målat den grå två gånger. Två gånger har den blivit gul igen. Ta reda på vem, och få det att sluta. Sextio kapsyler och en låda kulor.',
        ja: 'Jag tar reda på vem.',
        nej: 'Måla den själv en tredje gång.',
      },
      waiting: { text: 'Kranen är fortfarande gul. Det är som att den hånar mig, personligen.', bye: 'Jag jobbar på det.' },
      rapport: {
        text: 'Nå? Vem är det?',
        ljug: 'Ingen. Jag vakade där en hel natt. Det är salt i färgen, den skiftar av sig själv.',
        strunt: 'Jag hittade ingen.',
      },
      r_hemlig_ja: {
        text: 'Salt i färgen. Ja. Det låter som något min mormor skulle ha sagt, och hon hade rätt om det mesta. Okej. Här, trettio för besväret. Jag får väl skaffa grå salt.',
        ok: 'Gör det.',
      },
      r_hemlig_nej: {
        text: 'Du ljuger dåligt. Det är nästan rörande. Behåll din hemlighet, så behåller jag mina kapsyler.',
        ok: '[Gå]',
      },
      r_band: {
        text: 'Ett band? Mot Arken? Och resten grå? Drönarna kommer från Arken, din... Fast. De kommer från Arken och flyger hitåt. De ser kranens rygg, inte bandet. Okej. Okej. Det får duga. Här.',
        ok: 'Alla får något.',
      },
      r_gra: {
        text: 'Valter? Gamle Valter Lindh? Hans pojke. Jag visste inte. Det spelar ingen roll. Det får inte spela någon roll. Vi målar den grå i morgon. Här, som jag lovade. Säg inget till Valter om att jag frågade efter pojken.',
        ok: 'Jag säger ingenting.',
      },
      after: { text: 'Kranen. Ja. Jag tittar inte på den längre. Det är lättare så.', bye: 'Ha det, Kurt.' },
    },
    sq_kranen_valter: {
      start: {
        text: 'Du står i min skugga. Kranen kastar en lång skugga på eftermiddagen, och jag sitter i den. Valter Lindh. Jag körde den här kranen när det fanns något att lyfta.',
        farg: 'Det är du som målar den gul.',
        kran: 'Varför sitter du här?',
        bye: 'Förlåt att jag störde.',
      },
      kran: {
        text: 'För att någon måste. Kranar mår inte bra av att lämnas ensamma. De börjar luta åt fel håll.',
        bye: 'Det gör vi alla.',
      },
      farg: {
        text: 'Gul vägmarkeringsfärg. Den håller i tre månader mot saltet, sedan flagnar den. Då målar jag igen. Fyrtiotvå gånger hittills. Det är inte för att det är vackert. Fast det är vackert.',
        varfor: 'Varför då?',
      },
      varfor: {
        text: 'Min pojke, Jonas. Han fick arbete i Arken, före allting. Tekniker. När porten stängdes var han på insidan och jag på utsidan. Han skickade ett brev en gång, med en drönare som hade vänligheten att tappa det. Det ligger uppe i hytten. Han ser kranen från sitt fönster. Så länge den är gul vet han att jag lever.',
        hemlig: 'Ingen behöver veta. Jag säger till Kurt att jag inte hittade någon.',
        band: 'Måla den grå. Men måla ett gult band på sidan som vetter mot Arken. Bara han ser det.',
        kurt: 'Drönarna som tog min syster flög rakt över din kran. Den måste bli grå.',
        bye: 'Jag måste tänka på det här.',
      },
      hemlig: {
        text: 'Tack. Han är trettiofyra nu. Jag vet inte hur han ser ut. Jag vet hur kranen ser ut.',
        bye: 'Fortsätt måla.',
      },
      band: {
        text: 'Ett band. Mot Arken. Det är listigare än jag. Det går åt mindre färg också, och färgen är dyr. Jag gör det i kväll, medan Kurt sover.',
        bye: 'Han kommer att se det.',
      },
      band_nej: {
        text: 'Ett band? Från Arkens fönster ser kranen ut som en tändsticka. Ett band syns inte. Det måste vara hela.',
        hemlig: 'Då håller jag tyst.',
        kurt: 'Då måste den bli grå. Jag är ledsen.',
        bye: 'Jag förstår.',
      },
      kurt: {
        text: 'Din syster. Ja, jag hörde om flotten. Så det är min pojkes livstecken mot din systers. Det är en orättvis våg. Gör vad du måste. Jag gör inte motstånd. Jag är för gammal, och kranen är för hög.',
        bye: 'Förlåt, Valter.',
      },
      waiting: {
        text: 'Har du pratat med Kurt? Säg till honom att han kan komma själv nästa gång. Jag bjuder på kaffe. Det är inte kaffe.',
        bye: 'Jag säger det.',
      },
      after_gul: { text: 'Fyrtiotre gånger nu. Färgen räcker till två till. Sedan får jag se.', bye: 'Det ordnar sig.' },
      after_band: {
        text: 'Bandet syns från Arken. Jag vet det, för i förrgår blinkade någon med en ficklampa från våning trettioett. Tre korta, tre långa, tre korta. Jag har ingen aning om vad det betyder. Det betyder allt.',
        bye: 'Han ser dig.',
      },
      after_gra: {
        text: 'Grå. Som himlen, som vattnet, som jag. Jonas vet inte om jag lever nu. Jag vet inte heller riktigt.',
        bye: 'Förlåt.',
      },
    },

    // ------------------------------------------------ sq_flykting
    sq_flykting_elias: {
      start: {
        text: 'Stanna där. Nej, snälla, kom inte närmare med lampan. Du är inte från Arken. Det hörs på hur du andas. Ni andas som om luften kostade något.',
        vem: 'Vem är du?',
        bye: 'Jag har inte sett dig.',
      },
      vem: {
        text: 'Elias Wrede. Logistiker, avdelningen för resursfördelning, ring tre. Jag satt vid ett skrivbord och bestämde vem i yttre ringen som fick vatten. Inte jag, egentligen. Algoritmen. Men jag skrev algoritmen.',
        varfor: 'Varför flydde du?',
      },
      varfor: {
        text: 'Jag fick en ny uppgift: urvalslistan. Vilka utanför Arken som ska få komma in när EBB är klar, och vilka som inte ska det. Namn. Tusentals. Jag tog en kopia och en patrullbåt. Båten sköts sönder vid Arken. Kristallen ligger kvar i vraket. Utan den är jag bara en man som vet för mycket och inte kan bevisa någonting.',
        ja: 'Jag hämtar kristallen.',
        fragan: 'Vad tänker du göra med listan?',
        nej: 'Det här är för stort för mig.',
      },
      fragan: {
        text: 'Ge den till någon som läser upp den högt. Fria Flottan, kanske. Så att folk vet om deras namn står där eller inte. Det mitt namn borde stå på är en annan lista. Den har ingen skrivit än.',
        ja: 'Jag hämtar den.',
        nej: 'Jag vill inte ha med det att göra.',
      },
      waiting: {
        text: 'Kristallen ligger i patrullbåten vid Arken. Drönarna patrullerar där. De letar inte efter mig. De letar efter vem som helst.',
        bricka: 'Har du något som bevisar vem du är?',
        bye: 'Jag är på väg.',
      },
      bricka: {
        text: 'Min passerbricka. Den har mitt ansikte, min ring och min behörighet. Varför? Åh. Du vill att jag ska vara död. På papperet. Det är det bästa erbjudande jag har fått på länge.',
        bye: 'Vi får se om det behövs.',
      },
      lista: {
        text: 'Du har den. Du har den faktiskt. Jag trodde inte... Vad gör vi nu?',
        gomd: 'Vi tar den till Takbyn och läser upp den. Du följer med.',
        sjalv: 'Ta den och försvinn. Jag har aldrig sett dig.',
        bye: 'Vänta här. Jag har en sak att göra först.',
      },
      gomd: {
        text: 'Takbyn. Ja. De kommer att följa efter, Ståhl följer alltid efter. Men om listan redan är uppläst kan de inte ta tillbaka den. Bara mig. Hör du? De är redan här. Jag hör båtmotorer.',
        ok: 'Håll dig bakom mig.',
      },
      sjalv: {
        text: 'Försvinna. Jag har aldrig gjort det förut. Jag har bara låtit andra göra det. Tack. Om jag lever om ett år ska jag berätta för någon vem du var. Om jag inte gör det, så gör det inget.',
        bye: 'Gå nu.',
      },
      jakt: { text: 'De är här! Konsortiets jägare. Jag känner igen dem, jag godkände deras ransoner.', bye: 'Stanna här inne.' },
      after: {
        text: 'Varje kväll läser någon upp tjugo namn från listan. Folk gråter, eller skrattar, eller går hem och packar. Jag sitter längst bak. Ingen har frågat vem som skrev algoritmen. Än.',
        bye: 'Någon kommer att fråga.',
      },
    },
    sq_flykting_stahl: {
      start: {
        text: 'Helena Ståhl, Konsortiets återvinningsavdelning. Vi återvinner det som är vårt: drönare, data och anställda som tagit fel utgång. Du har sett affischen. Fyrahundra kapsyler för Elias Wrede. Levande, om det går. Han är värdefullare levande. Det är inte alla.',
        erbjud: 'Låt oss prata affärer.',
        varfor: 'Vad har han gjort?',
        bye: 'Jag har inte sett honom.',
      },
      varfor: {
        text: 'Stulit en lista. Den skulle inte göra någon lycklig. De som står på den skulle inte förstå varför, och de som inte står på den skulle förstå alldeles för väl. Vi skyddar er från den. Det är inte ironi. Det är logistik.',
        erbjud: 'Låt oss prata affärer.',
        bye: 'Jag förstår.',
      },
      erbjud: {
        text: 'Nå? Jag lyssnar. Det är en del av arbetet.',
        utlamna: 'Han gömmer sig i färjevraket.',
        lura: '[Visa passerbrickan] Han drunknade vid patrullbåten. Här är hans bricka.',
        salja: 'Jag har det han stal. Vad är det värt?',
        bye: 'Jag har inget att erbjuda.',
      },
      utlamnad: {
        text: 'Färjevraket. Tack. Han kommer att få en mild behandling, det står i reglementet. Reglementet är också skrivet av en algoritm. Fyrahundra. Konsortiet minns sina vänner.',
        bye: '[Ta kapsylerna]',
      },
      lurad: {
        text: 'Drunknad. Hans bricka. Det är hans ansikte. Han ser förvånad ut, det har han alltid gjort. Bra. Ärendet är avslutat. Hundra för besväret, och för att jag slipper simma.',
        bye: 'Det var så lite.',
      },
      lura_nej: {
        text: 'Brickan är torr. Folk som drunknar har sällan torra fickor. Försök igen när du har ljugit lite oftare.',
        bye: '[Gå]',
      },
      salja: {
        text: 'Kristallen. Utan den är Wrede en man med en historia, och historier är billiga här ute. Tvåhundrafemtio, och jag slutar leta efter honom. Han är inte värd fyrahundra utan den.',
        ja: 'Affär.',
        nej: 'Jag behåller den.',
      },
      salt: {
        text: 'En utmärkt affär. Du har just räddat tusentals människor från att veta någonting. Det är en tjänst, även om det inte känns så.',
        bye: '[Gå]',
      },
    },
  },

  npcs: {
    sq_fyren_henning: { name: 'Henning Ask' },
    sq_fyren_saga: { name: 'Saga Lindqvist' },
    sq_orkide_lovisa: { name: 'Lovisa Brandt' },
    sq_orkide_maklare: { name: 'Adrian Lööf' },
    sq_skuld_majken: { name: 'Majken Strand' },
    sq_skuld_vidar: { name: 'Vidar Sälg' },
    sq_ekot_pontus: { name: 'Pontus' },
    sq_ekot_hiss: { name: 'ALMA' },
    sq_saltmarknad_birgitta: { name: 'Birgitta Holm' },
    sq_saltmarknad_jonna: { name: 'Jonna Vik' },
    sq_saltmarknad_torvald: { name: 'Torvald Ljung' },
    sq_saltmarknad_bror: { name: 'Bror Nyman' },
    sq_saltmarknad_gunnel: { name: 'Gunnel Ström' },
    sq_pumpen_linnea: { name: 'Linnea Dahl' },
    sq_pumpen_arvid: { name: 'Arvid Sjöberg' },
    sq_kranen_kurt: { name: 'Kurt Alm' },
    sq_kranen_valter: { name: 'Valter Lindh' },
    sq_flykting_elias: { name: 'Elias Wrede' },
    sq_flykting_stahl: { name: 'Helena Ståhl' },
  },

  items: {
    sq_orkide_filter: { name: 'Filterkassett', desc: 'En luftfilterkassett från Konsortiets drönarnav. Den luktar ingenting alls, vilket är det mest exklusiva man kan lukta här ute.' },
    sq_orkide_orkide: { name: 'Meridiana i glasburk', desc: 'Den sista orkidén av sitt slag, i en förseglad glasburk. Hon väger nästan ingenting. Det är mycket som vilar på henne ändå.' },
    sq_skuld_kompass: { name: 'Majkens kompass', desc: 'En mässingskompass med M. STRAND ingraverat i locket. Nålen pekar norrut, vilket är mer än man kan säga om ägaren.' },
    sq_ekot_passerkort: { name: 'Förvaltarens passerkort', desc: 'G. Lindell, fastighetsförvaltare, Helikoptertornet. Behörighet: alla våningar. Giltigt till och med 2121-12-31.' },
    sq_saltmarknad_saltprov: { name: 'Säck med grått salt', desc: 'Salt från Elis Granbergs södra panna. Det är grått, bittert och luktar svagt av batterier.' },
    sq_flykting_lista: { name: 'Urvalslistan', desc: 'En datakristall från Arken med tusentals namn: vilka som ska få komma in när EBB är klar. De flesta namnen står inte på den.' },
    sq_flykting_bricka: { name: 'Elias passerbricka', desc: 'Konsortiets passerbricka: Elias Wrede, ring tre, resursfördelning. Fotot ser förvånat ut.' },
  },

  story: {
    // sq_fyren
    sq_fyren_loggbok: {
      title: 'Fyrens loggbok',
      body: 'Sista anteckningen i Elof Lindqvists handstil: "Ror ut till Norrgrund efter nät. Tillbaka före mörkret. Saga tänder om jag är sen." Under den, i en annan handstil, rad efter rad, sida efter sida: "Tänt. Väntat." Varje rad har ett datum. Den senaste är från i går.',
    },
    sq_fyren_dunkar: {
      title: 'Bränsledunkar vid bryggan',
      body: 'Tre plåtdunkar lampolja under en presenning. På varje dunk har någon bränt in en krok – Rostkrokarnas märke. En lapp är fastknuten med ståltråd: "Fullmåne. Samma tid. Lys till gryningen. /K"',
    },
    sq_fyren_lins: { label: 'Undersök fyrens lins' },
    // sq_orkide
    sq_orkide_filterlada: { label: 'Ta filterkassetten' },
    sq_orkide_monter: { label: 'Lyft ut orkidén ur montern' },
    sq_orkide_journal: {
      title: 'Odlingsjournal',
      body: 'Dag 4 019. Filtret i växthuset går på halv effekt. Kopplade om ventilationen så att allt rent går till montern. Min egen mask får klara sig på det som blir över. Det blir inte mycket över. Hostar blod på morgnarna. Meridiana har två nya blad. Det är ett rimligt utbyte. Det är inte ett rimligt utbyte. Jag vet inte längre vad som är rimligt.',
    },
    // sq_skuld
    sq_skuld_skuldbok: {
      title: 'Vidars skuldbok',
      body: 'En fet anteckningsbok i plast. Namn, belopp, datum, överstrukna när de betalats och ibland när personen slutat andas. Längst ner, inte överstruket: "M. Strand – 250. Plus Skarvskäret. Tolv st. Två hämtade." Någon har ritat ett kors bredvid siffran tolv.',
    },
    // sq_ekot
    sq_ekot_forvaltare: { label: 'Undersök kvarlevorna' },
    sq_ekot_konsol: { label: 'Använd hisskonsolen' },
    sq_ekot_driftlogg: {
      title: 'Hiss A – driftlogg',
      body: '[DATUM KORRUPT] 06:12 EVAKUERINGSLÄGE AKTIVERAT AV FÖRVALTNING. 06:14 KORG A STOPPAD MELLAN PLAN 30–31. 7 PASSAGERARE. 06:31 STRÖMAVBROTT. 09:48 STRÖM ÅTER (TIDVATTENGENERATOR). KLOCKA ÅTERSTÄLLD TILL FABRIKSVÄRDE 2120-01-01 00:00. EVAKUERINGSLÄGE KVARSTÅR. INVÄNTAR KLARTECKEN. Raden upprepas, med samma klockslag, i tusentals rader.',
    },
    sq_ekot_namn: {
      title: 'Hisskorg A',
      body: 'Någon har ristat in sju namn i hisskorgens mässingsplåt, under skylten MAX 12 PERSONER: Agnes Wiklund. Ruben Akkad. Ilona Persson. Vilma Persson. Gustav Nordin. Okänd. Okänd. Under dem, nyare: "Gott nytt år."',
    },
    // sq_saltmarknad
    sq_saltmarknad_kropp: { label: 'Undersök kroppen' },
    sq_saltmarknad_prov: { label: 'Ta en säck grått salt' },
    sq_saltmarknad_kniv: { label: 'Titta under flotten' },
    sq_saltmarknad_liggare: {
      title: 'Elis liggare',
      body: '"Södra pannan: grått, bittert. Blanda en på tre med det vita, sälj på torsdagar när folk har bråttom." – "Ströms pojke köpte två skopor. Billigt." – "Jonna tar ur kassan. Tre här, fem där. Låt henne. Hon har ingen annan." – "Nyman vill ha femtio i veckan. Aldrig." – "Ströms pojke begravd. Sålde nio skopor efteråt."',
    },
    sq_saltmarknad_kvitto: {
      title: 'Vaktlista på utkiken',
      body: 'Rostkrokarnas vaktlista, skriven med kol på en plåtbit: "Natt till torsdag. Nyman: 22–06. Förlorade 30 i kort till Hackel. Somnade inte. Klagade hela natten." Någon har lagt till: "Han är fortfarande skyldig mig."',
    },
    // sq_pumpen
    sq_pumpen_ventil: { label: 'Använd huvudventilen' },
    sq_pumpen_ritning: {
      title: 'Pumphusets ritning',
      body: 'En plastad ritning från Meridians vattenverk. Fyra pumpar, två utlopp: A mot Svalan, B mot "Kanal 7 (avstängd)" – kanalen som numera leder in i Rostkrokarnas läger. Mellan dem en fördelningsventil, märkt med blyerts: "Kugghjul trasiga. Ny kuggsats behövs. /A.S."',
    },
    sq_pumpen_smorjschema: {
      title: 'Smörjschema',
      body: 'Ett rutat block, tusentals rader. "Söndag. Smort pump 1–4. Hägern torrt." Varje rad likadan. En rad från 2172 är tom, och bredvid står det, med darrig hand: "Feber. Förlåt." Längst ner i blocket har någon börjat skriva "Svalan –" och sedan strukit över det.',
    },
    // sq_kranen
    sq_kranen_burkar: {
      title: 'Färgburkar under kranen',
      body: 'Sju tomma burkar gul vägmarkeringsfärg och en halvfull, under en presenning vid kranens fot. På varje lock står samma sak med blyerts: "J. 31." Och en rad streck. Fyrtiotvå streck. En stege leder upp mot hytten.',
    },
    sq_kranen_brev: {
      title: 'Brevet i hytten',
      body: 'Ett hopvikt papper, mjukt av att ha lästs för många gånger: "Pappa. Jag ser kranen från fönstret på våning trettioett. De säger att alla där ute är döda, men kranen var gul i går och den var grå förra året. Någon målar den. Jag tänker att det är du. Så länge den är gul vet jag att du lever. Måla den. /Jonas"',
    },
    // sq_flykting
    sq_flykting_affisch: {
      title: 'Efterlyst',
      body: 'KONSORTIET SÖKER: Elias Wrede, logistiker, ring tre. Senast sedd i patrullbåt utanför Arken. Belöning: 400 kapsyler. Levande. Uppgifter lämnas till Konsortiets representant på flytmarknaden. Konsortiet tackar för ert samarbete och påminner om att ansökningar inte tas emot på plats.',
    },
    sq_flykting_kristall: { label: 'Ta datakristallen' },
  },

  endings: {
    extra: {
      sq_fyren_slackt: 'Östra fyren förblev släckt. Saga Lindqvist flyttade till Takbyn och lärde barnen räkna. Hon räknade aldrig nätterna igen, sa hon. Ingen trodde riktigt på henne.',
      sq_fyren_krossad: 'Östra fyren förblev mörk, och dess lins låg i bitar i trapphuset. Saga Lindqvist försvann en natt i Elofs gamla eka. Henning sa att han såg henne ro mot Norrgrund. Han sa att hon inte vände sig om.',
      sq_fyren_egen: 'Östra fyren lyste vidare, på bilbatterier, från skymning till midnatt. Rostkrokarna fick hitta vägen i mörkret. Fiskarna fick hitta hem. Saga väntade fortfarande, men hon väntade på sina egna villkor.',
      sq_fyren_affar: 'Östra fyren lyste för den som betalade. Rostkrokarnas båtar kom och gick i dess sken, och Henning svor åt ljuset varje kväll tills han dog. Saga sparade pengarna. Ingen vet till vad.',
      sq_orkide_orkide: 'Meridiana blommade i takträdgården tre vårar i rad. Lovisa Brandt såg den första. Den andra såg ingen. Den tredje upptäcktes av en plundrare som stod länge och tittade, och sedan gick därifrån utan att ta något.',
      sq_orkide_lovisa: 'Den sista orkidén vissnade inom en månad. Lovisa Brandt levde i många år till och odlade potatis i Takbyn. Hon pratade aldrig om Meridiana, men hon lärde varje barn att aldrig andas på något som växer.',
      sq_orkide_arken: 'Meridiana fick ett eget rum i Arken, med fönster mot havet. Hon blommade vart tredje år för en publik på tolv personer. Ingen av dem visste vad hon hette innan.',
      sq_skuld_betald: 'Majken Strand blev en usel kelpodlare och en utmärkt granne. Hon betalade aldrig tillbaka kapsylerna. Hon sa att hon inte kunde, för att skulden inte var hennes längre.',
      sq_skuld_overtalad: 'Vidar Sälg lämnade Rostkrokarna samma vinter. Det sägs att han bor på Skarvskäret nu, i en hydda av vrakgods, och att han tänder tio ljus varje gång floden kommer.',
      sq_skuld_lurad: 'Majken Strand dog i Kransjön, enligt Rostkrokarnas böcker. I Takbyn levde en kvinna som hette Maja och som aldrig gick nära marknaden. Hon sov sämre än hon hade hoppats.',
      sq_skuld_strid: 'Majken Strand fick sitt tråkiga liv i Takbyn. Rostkrokarna glömde aldrig vad som hände vid bussvraket, och Takbyns vakter fick stå ute en natt extra i veckan i många år.',
      sq_skuld_forradd: 'Majken Strand hittades aldrig. Ett år senare såg en fiskare en kompass ligga på Skarvskäret, med locket öppet mot himlen. Han lät den ligga.',
      sq_ekot_ovning: 'Hissen i Helikoptertornet gick i många år och önskade varje passagerare gott nytt år. Bärgarna åkte aldrig i korg A. Den fick åka för sig själv, upp och ner, med sina sju gäster.',
      sq_ekot_raderad: 'Hissen i Helikoptertornet blev bärgarnas bästa vän: tyst, pålitlig, utan åsikter om årtalet. Ibland, när tidvattnet vände, sa den "Gott" och ingenting mer.',
      sq_ekot_sanning: 'ALMA sov. Hisskorgen stod öppen på våning tjugonio, och bärgarna som kom dit läste namnen på mässingsplåten innan de gick vidare. Några lade till sina egna.',
      sq_ekot_lamnad: 'Hissen i Helikoptertornet fortsatte fira nyår varje gång tidvattnet vände. Ingen kom någonsin dit med klartecken. Det var kanske det snällaste som hände den.',
      sq_saltmarknad_jonna: 'Jonna Vik försvann på en flotte med en åra och tre dagars vatten. Saltet från Södra pannan såldes vidare, blandat med det vita, på torsdagar när folk hade bråttom.',
      sq_saltmarknad_torvald: 'Torvald Ljung protesterade hela vägen ner i vattnet. Hans reningssalter försvann från marknaden, och samma vår blev fler barn sjuka än någon kunde minnas. Ingen kopplade ihop det.',
      sq_saltmarknad_bror: 'Rostkrokarna kom till marknaden den natten och fick mer motstånd än de räknat med. Bror Nyman sänktes för ett mord han inte begått. Rostkrokarna tog ut sin hämnd på marknaden i många år efteråt.',
      sq_saltmarknad_gunnel: 'Gunnel Ström roddes ut med en åra och tre dagars vatten. Södra pannan grävdes igen. Marknaden fick dyrare salt och färre begravningar, och ingen kunde riktigt bestämma sig för vad den tyckte om det.',
      sq_saltmarknad_bekant: 'Gunnel Ström berättade allt för marknaden innan hon roddes ut. Det sägs att folk stod tysta längs flottarna när hon gick förbi, och att ingen kastade något. Södra pannans salt såldes aldrig mer.',
      sq_saltmarknad_flydde: 'Gunnel Ström sålde fisk i Rostbukten resten av sitt liv. Marknaden fick aldrig något svar, och Södra pannans grå salt såldes vidare. Någon annan begravde sitt barn den hösten.',
      sq_pumpen_stangd: 'Pumparna tystnade. Svalan torkade upp och Hägern sjönk, och folket därifrån flyttade in hos dem de hade dränkt. Det blev trångt, och det blev bråk, och sedan blev det något som nästan liknade grannskap.',
      sq_pumpen_saboterad: 'Pumparna tystnade mitt i natten. Hägern översvämmades utan förvarning, och två av dem som bodde där hittades aldrig. Arvid Sjöberg sågs aldrig mer i Sänkan.',
      sq_pumpen_delad: 'Fördelningsventilen höll. Både Hägern och Svalan levde med fuktiga golv och halva vattenstånd. Ingen var nöjd. Ingen drunknade. Arvid smorde pumparna varje söndag tills han inte kunde längre, och då lärde han Linneas son.',
      sq_pumpen_omlagd: 'Hägern förblev torrt och Svalan torkade upp. Rostkrokarnas läger i Sänkan stod under vatten och flyttades längre in mot staden, där andra fick betala för det.',
      sq_pumpen_igang: 'Pumparna gick vidare och Hägern förblev torrt. Linnea Dahl och familjerna från Svalan rodde iväg för att hitta ett tak som ingen pumpade vatten till. Ingen vet om de hittade något.',
      sq_kranen_gul: 'Kranen fortsatte lysa gul över Kransjön, och Valter Lindh målade den tills han inte orkade klättra längre. Den sista strimman färg lade han på liggande, från stegen. Kurt Alm hittade honom där.',
      sq_kranen_band: 'Kranen blev grå med ett gult band mot Arken. Varje kväll blinkade en ficklampa från våning trettioett, och varje kväll satt Valter Lindh i kranens skugga och blinkade tillbaka med en lykta han lånat.',
      sq_kranen_gra: 'Kranen blev grå och försvann in i diset över Kransjön. Drönarna fick svårare att hitta vägen. Valter Lindh slutade sitta i dess skugga, och ingen visste var han satt i stället.',
      sq_flykting_gomd: 'Urvalslistan lästes upp i Takbyn, tjugo namn varje kväll. Elias Wrede satt längst bak varje gång. När sista namnet var läst reste han sig upp och berättade vem som hade skrivit algoritmen. Ingen sa något. Sedan gick alla hem.',
      sq_flykting_utlamnad: 'Elias Wrede fördes tillbaka till Arken och behandlades milt, enligt reglementet. Urvalslistan användes precis som det var tänkt. Ingen utanför Arken fick veta om deras namn stod på den.',
      sq_flykting_lurad: 'Elias Wrede dog vid patrullbåten, enligt Konsortiets register. En man med hans röst arbetade senare som kassör på Stormlägret och var mycket noggrann med att alla fick lika mycket.',
      sq_flykting_listan: 'Konsortiet fick tillbaka sin lista, och Elias Wrede slapp jagas. Han levde länge, ensam, i Rostbukten. Han sa att han hade blivit en man med en historia, och att historier är billiga här ute.',
      sq_flykting_fri: 'Elias Wrede försvann med urvalslistan mot Stormranden. Ett halvår senare började namn från listan dyka upp på väggar över hela Meridian, ristade med kniv, ett i taget.',
    },
  },
};
