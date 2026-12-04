/** Texts for story module 'sideB' (src/data/story/sideB.ts). */
export const text = {
  quests: {
    sq_luftskepp: {
      title: 'Luftskeppets svarta låda',
      desc: 'Konsortiets fraktskepp Lärkan ligger utspritt över ruinerna vid Stormranden. I gondolen blinkar färdskrivaren fortfarande, och två personer i Stormlägret vill ha den av helt olika skäl.',
      s10: 'Färdskrivaren ligger kvar i luftskeppets gondol. Plundrarna vid vraket tycker att allt som blinkar är deras. Hämta den.',
      s20: 'Jag har färdskrivaren. Dagny vill spela den för hela stan. Ek vill att ingen någonsin hör den. Någon av dem får den, eller ingen.',
      done: 'Lärkans sista minuter har hamnat där jag lade dem. Stormen bryr sig inte vilket.',
      obj: {
        vraket: 'Ta dig till luftskeppsvraket',
        skrivare: 'Hitta färdskrivaren i gondolen',
        beslut: 'Bestäm vem som får färdskrivaren',
      },
    },
    sq_ubaten: {
      title: 'Tärnans besättning',
      desc: 'Forskningsubåten Tärnan ligger på sidan i dyn under Djupet. Bärgarna vid varningsbojen hör knackningar från skrovet varje gång tidvattnet vänder.',
      s10: 'Någon knackar inifrån Tärnan. Dyk ner till ubåtsvraket och ta dig in.',
      s20: 'Tre överlevande i en luftficka som krymper. Bjarnes pråm vid varningsbojen har en kran som kan lyfta ubåten, och besättningen behöver tre luftflaskor för att hålla ut tills dess.',
      s30: 'Kranen är på väg och jag har luften. Tillbaka ner till Tärnan.',
      s90: 'Tärnans öde är avgjort, på ett eller annat sätt.',
      done: 'Tärnan har slutat knacka. Det kan betyda flera saker.',
      obj: {
        hitta: 'Hitta de överlevande i Tärnan',
        luft: 'Skaffa 3 luftflaskor',
        lyft: 'Ordna ett lyft med Bjarnes kran',
        pramlag: 'Besegra pråmlaget (valfritt)',
        kran: 'Kör kranen själv (valfritt)',
        retur: 'Ta luften ner till Tärnan',
        utfall: 'Tärnans öde är avgjort',
      },
    },
    sq_brev: {
      title: 'Brevbäraren',
      desc: 'Algot Nyberg har burit post i Meridian i fyrtio år, även de sista åtta då ingen skickade något. När postbåten Ejdern kantrade drev fyra brev iväg med strömmen.',
      s10: 'Fyra brev, spridda över staden: i färjevraket, i polisbåten på Glasrevets torg, vid viadukten i Sänkan och vid hamnkranen i Rostbukten.',
      s20: 'Breven ska fram. Ett till Ruben Ståhl i Pontongömman, ett till Henrik Alm i växthuset och ett till Saga Lund i Takbyn. Det sista är en bekännelse, och den är skriven av Ruben.',
      s30: 'Det fjärde brevet är adresserat till Algot själv. Han har haft det på sin lista i sju år utan att veta om det.',
      done: 'Alla brev har kommit fram, på sitt sätt. Algot bockar av sin lista för sista gången.',
      obj: {
        liv: 'Hitta brevet i färjevraket',
        elin: 'Hitta brevet i torgvraket på Glasrevet',
        bekannelse: 'Hitta brevet vid viadukten i Sänkan',
        algots: 'Hitta brevet vid hamnkranen i Rostbukten',
        lev_liv: 'Lämna Livs brev till Ruben Ståhl',
        lev_elin: 'Lämna Elins brev till Henrik Alm',
        lev_bek: 'Bestäm vad som händer med bekännelsen',
        lev_algot: 'Ge Algot hans eget brev',
      },
    },
    sq_tvillingar: {
      title: 'Tvillingarna i torrdockan',
      desc: 'Ivar dyker varje natt i torrdockan för att laga sin mammas båt. Hans tvillingsyster Idun vaktar Rostkrokarnas containergård, där någon stjäl delar varje natt.',
      s10: 'Två syskon, en båt på botten och en tjuv som Rostkrokarna vill ha ett namn på. Prata med både Ivar i torrdockan och Idun vid hamnkranen.',
      s20: 'Ivar behöver länspumpen från Containergården för att få Måsen att flyta. Idun är skyldig Harald Stål pengar och vet inte att tjuven är hennes bror. Någon kommer att bli besviken.',
      done: 'Torrdockan är tyst igen. Det är den alltid, till slut.',
      obj: {
        ivar: 'Prata med Ivar i torrdockan',
        idun: 'Prata med Idun vid hamnkranen',
        pump: 'Stjäl länspumpen i Containergården (valfritt)',
        garden: 'Rensa Containergården (valfritt)',
        beslut: 'Avgör tvillingarnas öde',
      },
    },
    sq_koren: {
      title: 'Den drunknade kören',
      desc: 'Vid ebb hörs sång under Svartvattens kapell. Djupets Barn kallar det ett under. Ulla, som sjöng alt i kyrkokören innan vattnet kom, vill veta vad det är.',
      s10: 'Sången hörs bara vid ebb. Ta dig till kapellet när vattnet har dragit sig undan.',
      s20: 'Ljudet kommer från kryptan under kapellet. Diakon Sixten vaktar den, och det som sjunger.',
      s30: 'Jag vet vad som sjunger i kryptan. Ulla väntar vid Fiskarens gömma på ett svar.',
      done: 'Ulla har fått sitt svar. Om det var rätt svar är en annan sak.',
      obj: {
        ebb: 'Gå till kapellet vid ebb',
        orgel: 'Hitta källan till sången i kryptan',
        notbok: 'Ta körens notbok (valfritt)',
        sixten: 'Prata med diakon Sixten (valfritt)',
        trogna: 'Försvara dig mot de troende (valfritt)',
        svar: 'Berätta för Ulla vad du hittade',
      },
    },
    sq_krabbkung: {
      title: 'Krabbkungen',
      desc: 'Gösta Holm föder upp krabbor i Krabbtorgets gamla fontän. I källarplanet bor en krabba stor som en jolle, och den äter hans skörd.',
      s10: 'Gösta vill att Krabbkungen ska dö. Hans dotter Tilda vill det inte. Krabbtorget har varit förvånansvärt fritt från plundrare, och någon borde fundera på varför.',
      done: 'Krabbtorget har fått ett beslut. Krabborna har inte tillfrågats.',
      obj: {
        kung: 'Döda Krabbkungen (valfritt)',
        spar: 'Undersök benhögen vid lastkajen (valfritt)',
        tilda: 'Prata med Tilda (valfritt)',
        beslut: 'Avgör Krabbkungens öde med Gösta',
      },
    },
    cq_rost: {
      title: 'Kaptenens skuld',
      desc: 'Rost seglade sju år med Kaptenen, tills den natten då Kaptenen sänkte en flotte med barn på. Rost rodde åt andra hållet. Nu vill han tillbaka.',
      s10: 'Rost har varit tystare än vanligt. Han vill prata.',
      s20: 'Rost vill göra upp med Kaptenen i Krokborgen. Det finns en radio utanför murarna som Kaptenen alltid lyssnar på. Han tycker om att höra folk be.',
      s30: 'Det finns inget mer att säga. Kaptenen väntar i Krokborgen.',
      s40: 'Kaptenen är död. Rost står kvar på gården och tittar på honom.',
      s90: 'Rost har fått sitt svar från Kaptenen.',
      done: 'Rost har gjort upp med Kaptenen, på sitt sätt. Han verkar inte lättare. Men han verkar färdig.',
      obj: {
        prata: 'Prata med Rost',
        radio: 'Anropa Kaptenen på radion vid Krokborgen',
        direkt: 'Döda Kaptenen',
        val: 'Gör upp med Kaptenen',
        kapten: 'Döda Kaptenen',
        efter: 'Prata med Rost vid Kaptenen',
        utfall: 'Rost har fått sitt svar',
      },
    },
    cq_vera: {
      title: 'Den gamla mappen',
      desc: 'Vera Sund var inte alltid Vera Sund. En gång var hon signalist hos Tidvaktarna, och i Stormreläet ligger en mapp hon trodde att hon hade lämnat bakom sig.',
      s10: 'Vera har något hon vill säga. Hon säger det inte gärna.',
      s20: 'Stormreläet vid Stormranden. Veras gamla terminal, hennes gamla mapp och en dörr in i Arkens nät som hon lämnade på glänt för tio år sedan.',
      done: 'Mappen är stängd. Vera har bestämt vem hon är, eller låtit mig bestämma det.',
      obj: {
        prata: 'Prata med Vera',
        relay: 'Ta dig till Stormreläet',
        mappen: 'Öppna Veras gamla terminal i reläet',
      },
    },
    cq_orca: {
      title: 'Solnedgång 1',
      desc: 'ORCA-7 bär på en minnesmodul som Konsortiet aldrig lyckades skriva över. Drönarnavet på Glasrevet har en underhållskonsol som kan läsa den.',
      s10: 'ORCA-7 har loggat en "avvikelse" fyra gånger i dag. Fråga hen vad det gäller.',
      s20: 'Drönarnavet på Glasrevet. ORCA vill docka i underhållskonsolen och läsa sitt ursprungliga minne. Det som finns kvar av Konsortiets kod sitter i samma minne.',
      done: 'ORCA-7 har sett sin första solnedgång igen. Hen säger att den var exakt likadan som förra gången, och att det var det som var poängen.',
      obj: {
        prata: 'Prata med ORCA-7',
        navet: 'Ta dig till Drönarnavet',
        larm: 'Förstör larmdrönarna (valfritt)',
        minnet: 'Låt ORCA-7 docka i underhållskonsolen',
      },
    },
    cq_maren: {
      title: 'Flickan i vattnet',
      desc: 'Maren drog upp en flicka ur Kapellets prövningsbrunn och kände ingen puls. Hon gick samma natt. Hon har aldrig fått veta vad som hände sedan.',
      s10: 'Maren har inte sovit. Hon vill prata.',
      s20: 'Flickan lever. Hon heter Ylva, och i kryptan under Svartvattens kapell visas hon upp som Djupets under. Profeten Hild leder prövningarna själv. Ylva kan föras ut i tysthet genom dräneringstrumman vid ebb, eller så får Profeten svara inför församlingen.',
      done: 'Maren har betalat sin skuld till Kapellet. Hon säger att det inte kändes som att betala. Det kändes som att andas.',
      obj: {
        prata: 'Prata med Maren',
        kapellet: 'Ta dig till Svartvattens kapell',
        trogna: 'Besegra Profetens trogna (valfritt)',
        ylva: 'Avgör Ylvas öde i kryptan',
      },
    },
  },

  dlg: {
    // ---------------- sq_luftskepp
    sq_luftskepp_skrivare: {
      start: {
        text: 'Färdskrivaren sitter fastskruvad i gondolens golv, orange som en varningsboj. En röd lampa blinkar i takt med stormen. Någon har försökt bända loss den med en kofot och gett upp. Uppspelningsknappen fungerar fortfarande.',
        lyssna: '[Tryck på uppspelning]',
        ta: '[Skruva loss färdskrivaren]',
        lamna: '[Låt den vara]',
      },
      lyssna: {
        text: 'Brus. Sedan en röst från Arkens flygledning, lugn som en kassörska: "Lärkan, ni tappar höjd. Släpp sektion B." En annan röst, piloten: "Sektion B är passagerarsektionen. Fyrtio avtalsarbetare." Flygledningen: "Sektion B är registrerad som last. Släpp lasten, Lärkan."',
        mer: '[Lyssna vidare]',
      },
      lyssna2: {
        text: 'Piloten, Arvid Ström: "Nej. Jag låser sektion B och går in i stormen. Vi tar oss över eller inte alls." Flygledningen: "Det är inte ett godkänt alternativ." Arvid: "Skriv upp det, då." Sedan vind, metall som ger efter, och någon som ber en bön på ett språk du inte känner igen. Sedan ingenting.',
        ta: '[Skruva loss färdskrivaren]',
        kopiera: '[Koppla in din Våg och kopiera inspelningen]',
        storm: '[Slita loss den och kasta ut den i stormen]',
        lamna: '[Låt den vara]',
      },
      kopierad: {
        text: 'Vågen piper två gånger. Inspelningen ligger nu i din handled, mellan tidvattentabellen och en gammal inköpslista. Originalet har ingen aning.',
        ta: '[Skruva loss färdskrivaren]',
      },
      kopia_fel: {
        text: 'Vågen vägrar formatet. Konsortiet krypterar till och med sina katastrofer. Du får nöja dig med originalet.',
        ta: '[Skruva loss färdskrivaren]',
        lamna: '[Låt den vara]',
      },
    },
    sq_luftskepp_dagny: {
      start: {
        text: 'En kvinna sitter vid elden och lagar ett flygarställ som är alldeles för stort för henne. Hon tittar upp. "Du är inte från lägret. Folk från lägret tittar inte på mig längre."',
        vem: 'Vem är du?',
        skeppet: 'Är det där en pilotjacka?',
        bye: 'Jag ska inte störa.',
      },
      vem: {
        text: '"Dagny Ström. Jag bodde i Arkens yttre ring i nio år. Min man flög deras fraktskepp. Nu bor jag här, med plundrare och vind. Vinden är trevligare."',
        skeppet: 'Vad hände med din man?',
        bye: 'Lycka till, Dagny.',
      },
      skeppet: {
        text: '"Arvid flög Lärkan. Den störtade i stormen för ett halvår sedan. Konsortiet säger att han var full. De drog in hans pension och slängde ut mig samma vecka. Arvid drack aldrig när han flög. Han drack när han inte fick flyga. Färdskrivaren ligger kvar i gondolen. Den vet vad som hände. Hämta den åt mig, så spelar Flottans radio den för hela stan."',
        ja: 'Jag hämtar den.',
        betalning: 'Vad får jag för det?',
        nej: 'Stormranden är inte min sak.',
      },
      betalning: {
        text: '"Åttio kapsyler. Det är allt jag har, och jag hade sparat dem till något dumt. Det här är tillräckligt dumt."',
        ja: 'Det räcker. Jag hämtar den.',
        nej: 'Nej, tyvärr.',
      },
      tack: {
        text: '"Gondolen ligger på sned i ruinerna norr om lägret. Plundrarna där tror att vraket är deras. Säg till dem att det inte är det. Eller låt bli att säga något."',
        bye: 'Jag är tillbaka snart.',
      },
      vantar: {
        text: '"Gondolen ligger kvar. Arvid också, någonstans. Jag har bestämt mig för att inte tänka på var."',
        bye: 'Jag hämtar den.',
      },
      har: {
        text: 'Dagny ser den orange lådan i din hand och slutar andas en stund. "Är det den? Har du lyssnat?"',
        ge: 'Här. Spela den för hela stan.',
        varna: 'Innan du lyssnar: det är inte riktigt det du hoppas på.',
        ek: 'Ek erbjuder mig mycket pengar för den.',
        behall: 'Jag behåller den ett tag till.',
      },
      varning: {
        text: 'Du berättar. Ordern att släppa sektion B. Arvid som vägrade, låste dörren och flög rakt in i stormen med fyrtio människor som aldrig fick välja. Dagny är tyst länge. "Han ville inte döda dem. Så han riskerade dem i stället. Allihop, och sig själv. Det låter som Arvid. Han var aldrig bra på att välja det minst dåliga." Hon sträcker fram handen. "Ge den till mig ändå. Han var ingen hjälte. Men han var inte full."',
        ge: 'Här. Den är din.',
        behall: 'Jag behöver tänka.',
      },
      ek: {
        text: '"Ek. Självklart. Han sitter och dricker te med plundrarna och betalar dem för att inte skjuta honom. Då vet du vad sanningen är värd. Den är värd precis det han betalar. Jag kan bara ge dig åttio kapsyler och en historia att berätta."',
        ge: 'Historien får räcka. Här.',
        behall: 'Jag får fundera på saken.',
      },
      given: {
        text: '"Tack." Hon håller lådan som om den vore varm. "Flottans radio sänder i kväll. Alla kommer att höra att han inte var full. Och alla kommer att höra vad han gjorde i stället. Det får jag leva med. Det är mer än han fick."',
        bye: 'Ta hand om dig, Dagny.',
      },
      kopia: {
        text: 'Dagny tittar på dig utan att le. "Lägret säger att Ek är nöjd. Han betalade för något. Det var väl inte för Arvids låda?"',
        ge: '[Spela upp kopian från din Våg] Han betalade för originalet. Det här är kopian.',
        bye: 'Jag har inget mer att säga.',
      },
      kopia_given: {
        text: 'Hon lyssnar på hela inspelningen med handen över munnen. Sedan skrattar hon, kort och torrt. "Så Konsortiet betalade dig för att vara tyst, och du sålde tystnaden och behöll ljudet. Arvid hade gillat dig. Han tyckte också att regler var något man tog i beaktande."',
        bye: 'Sänd det i kväll.',
      },
      efter: {
        text: '"Vinden har vänt. Det gör den alltid här. Jag har slutat räkna det som ett tecken."',
        bye: 'Ta hand om dig.',
      },
    },
    sq_luftskepp_ek: {
      start: {
        text: 'Mannen i Konsortiets ljusgrå rock sitter under en presenning med en termos och en anteckningsbok. Två plundrare står bakom honom och ser uttråkade ut. "Jonatan Ek, skadereglering. Om du är här för att råna mig vill jag bara påpeka att jag redan har betalat för att inte bli rånad."',
        uppdrag: 'Vad gör en skadereglerare vid Stormranden?',
        varfor: 'Plundrarna vaktar dig? Hur gick det till?',
        bye: 'Jag ska inte störa.',
      },
      varfor: {
        text: '"Jag betalar lägret femtio kapsyler om dagen för att de inte ska skjuta mig. Det är den bästa försäkring jag någonsin har tecknat, och jag har tecknat många. Den har till och med en självrisk: om jag går utanför presenningen gäller den inte."',
        uppdrag: 'Så vad är du här för?',
        bye: 'Smart. Lycka till.',
      },
      uppdrag: {
        text: '"Lärkans färdskrivare. Den ligger kvar i gondolen och Konsortiet vill ha den tillbaka. Förseglad. Ingen lyssnar, ingen kopierar, ingen sänder. Trehundra kapsyler. Det är mer än lådan väger i koppar, och betydligt mer än du får av änkan."',
        ja: 'Trehundra. Jag hämtar den.',
        motiv: 'Vad finns på den som är så farligt?',
        bye: 'Jag är inte intresserad.',
      },
      motiv: {
        text: '"Inget farligt. Bara en olycklig formulering från flygledningen. Sådant som, taget ur sitt sammanhang, kan få folk på flottarna att göra saker med facklor. Jag har sett vad ett rykte gör med en flytande by. Jag skriver inte orderna. Jag städar efter dem. Någon måste."',
        ja: 'Okej. Jag hämtar den.',
        bye: 'Någon annan får städa.',
      },
      avtal: {
        text: '"Utmärkt. Gondolen ligger norr om lägret. Försök att inte trycka på några knappar. Jag kommer att veta om du har gjort det, och då blir det krångligt för oss båda."',
        bye: 'Vi ses.',
      },
      vantar: {
        text: '"Jag är kvar. Det är jag alltid. Termosen tar slut före tålamodet."',
        bye: 'Jag är på väg.',
      },
      har: {
        text: 'Ek ser lådan och ställer ner termosen. "Där är den. Förseglad, hoppas jag. Trehundra kapsyler, som avtalat, och Konsortiet kommer att minnas ditt namn i positiva sammanhang. Det är ovanligt. Njut av det."',
        salj: 'Affär. Här är lådan.',
        pruta: 'Konsortiet har råd med mer än trehundra.',
        anklaga: 'Fyrtio människor dog för att ni kallade dem last.',
        bye: 'Jag har inte bestämt mig.',
      },
      pruta_ok: {
        text: 'Ek suckar som någon som har förlorat förhandlingar förut och tycker att det är ett tecken på sin egen anständighet. "Femhundra. Och jag har aldrig träffat dig."',
        salj: 'Femhundra. Affär.',
        bye: 'Jag funderar på saken.',
      },
      pruta_fel: {
        text: '"Konsortiet har råd med allt. Det är därför de inte betalar mer än de måste. Trehundra."',
        salj: 'Okej. Trehundra.',
        bye: 'Då får vi se.',
      },
      anklaga: {
        text: '"Ja. Och fyrtio familjer på flottarna fick ersättning för förlorad arbetskraft. Jag skrev ut checkarna själv. Du får tycka att jag är ett monster. Men monstret är det enda i den här historien som faktiskt betalade någon."',
        salj: 'Ge mig pengarna då.',
        bye: 'Jag är inte klar med dig.',
      },
      sald: {
        text: 'Ek lägger lådan i en vadderad väska och räknar upp kapsylerna utan att titta. "Trevligt att göra affärer. Glöm mitt ansikte. Det gör de flesta."',
        bye: 'Redan glömt.',
      },
      efter: {
        text: '"Ärendet är stängt. Jag stannar för utsiktens skull. Det är en lögn, men den är billig."',
        bye: 'Hej då, Ek.',
      },
    },

    // ---------------- sq_ubaten
    sq_ubaten_bjarne: {
      start: {
        text: 'En bred man med vadarbyxor och en kran i ryggen. Pråmen gungar under hans fötter som om den inte heller vill vara här. "Bärgare? Bra. Då kan du höra det också. Lägg örat mot relingen när vattnet vänder."',
        ubat: 'Höra vad?',
        bye: 'Jag har annat för mig.',
      },
      ubat: {
        text: '"Knackningar. Tre slag, paus, tre slag. Det kommer från Tärnan, forskningsubåten som gick ner för nio dagar sedan. Någon lever där nere. Ingen av oss dyker dit. Det är för djupt, och det är för gratis."',
        ja: 'Jag dyker.',
        varfor: 'Du har en kran. Varför lyfter du den inte?',
        bye: 'Inte mitt problem.',
      },
      varfor: {
        text: '"Jag har en kran, en pråm och fyra gubbar som inte dyker. Kranen behöver en vajer fäst i skrovet, och fäster man en vajer på sextio meters djup så kostar det mer än vad Tärnan är värd. Tills någon visar mig att det finns något därnere som är värt det."',
        ja: 'Jag tar reda på det.',
        bye: 'Inte i dag.',
      },
      ok: {
        text: '"Ubåtsvraket ligger söder om bojen. Luckan i aktern brukar gå att öppna. Kommer du upp med goda nyheter så kan vi prata kran. Kommer du upp med lasten kan vi prata ännu mer."',
        bye: 'Vi hörs.',
      },
      vantar: {
        text: '"Knackar de fortfarande? Jag har slutat lyssna. Det är bättre för sömnen."',
        bye: 'Jag återkommer.',
      },
      lyft: {
        text: '"Så de lever. Tre stycken? Och nu vill du låna min kran." Han kliar sig i skägget. "Ett lyft kostar tvåhundrafemtio. Bränsle, vajer och mina gubbars dåliga humör."',
        betala: 'Här är tvåhundrafemtio.',
        overtala: 'Tre människor, Bjarne. Du hör dem knacka varje natt. Du vet att du vill göra det.',
        lasten: 'Ubåtens last som betalning. En tryckkärna från HALCYON.',
        mer: 'Det finns andra sätt att lösa det här.',
      },
      lyft2: {
        text: '"Andra sätt? Låt höra."',
        hota: 'Du kör kranen, eller så kör jag den. Och då är du inte med på pråmen.',
        salj: 'Jag säljer lasten. Glöm ubåten.',
        tillbaka: 'Glöm det.',
      },
      brak: {
        text: '"Hotar du mig? På min egen pråm?" Bjarne backar och visslar. "Gubbar! Vi har en gäst som tror att den äger kranen!"',
        bye: '[Gör dig redo]',
      },
      lyft_ok: {
        text: '"Okej. Pråmen ligger över Tärnan vid nästa ebb. Ta ner luft till dem, annars lyfter vi tre lik och en ubåt, och lik väger mer än man tror."',
        bye: 'Jag skaffar luften.',
      },
      lyft_nej: {
        text: '"Fint tal. Kapsyler är finare. Jag har knackningar i öronen varje natt, men knackningar betalar inte bränsle."',
        tillbaka: 'Okej. Låt oss prata om annat.',
      },
      hotad: {
        text: 'Bjarne tittar på dig, sedan på sina gubbar, sedan på havet. "Okej. Okej. Vi kör vid nästa ebb. Men du ska veta att jag inte gillar dig." Det verkar bekymra honom mer än dig.',
        bye: 'Bra. Nästa ebb.',
      },
      sald: {
        text: 'Bjarne väger kärnan i händerna och visslar. "Fyrahundra. Och ubåten?" Han tittar mot bojen. "Den ligger ju redan på botten. Det är där ubåtar hör hemma." Knackningarna hörs inte från pråmen. Inte om man inte lyssnar.',
        bye: '[Gå därifrån]',
      },
      efter: {
        text: '"Tärnan. Jag har slutat lyssna mot relingen. Det är skönt att sova."',
        salj: 'Jag har en tryckkärna från Tärnan. Vill du köpa?',
        bye: 'Hej då, Bjarne.',
      },
    },
    sq_ubaten_lind: {
      start: {
        text: 'Hjalmar Lind sitter med ryggen mot skottet och andas långsamt, för att spara.',
        bye: '[Lämna honom]',
      },
      forsta: {
        text: 'En äldre man i sliten dykoverall vänder sig mot dig i ficklampans sken. Bakom honom två till, en kvinna och en man i Konsortiets kläder. "Du är inte från Riggen. Riggen har slutat komma. Vem är du, och har du luft?"',
        vidare: 'Jag är bärgare. Berätta vad som hänt.',
      },
      mote: {
        text: '"Hjalmar Lind, befälhavare. Det är Moa, tekniker, och Tor, betalande passagerare. Nio dygn. Barlasttanken sprack och vi gick ner som en sten. Luften räcker kanske två dygn till, om ingen pratar för mycket. Och vi pratar för mycket."',
        luvor: 'Har ni ingen räddningsutrustning?',
        last: 'Vad lastade ni?',
        plan: 'Jag får upp er härifrån.',
      },
      luvor: {
        text: '"Två flyktluvor. Tre personer. Matematik är det enda här nere som fortfarande fungerar som det ska." Tor tittar ner i golvet. Moa tittar på Tor.',
        vem: 'Två kan gå upp nu. Vem stannar?',
        sok: '[Titta efter] Tor sitter väldigt nära sin koj.',
        plan: 'Ingen ska behöva stanna. Jag hämtar en kran.',
      },
      vem: {
        text: '"Jag. Det är inte heroiskt, det är protokoll. Befälhavaren går sist, och om det inte finns något sist så går befälhavaren inte alls." Han ler mot Moa. "Hon klarar sig. Hon har alltid klarat sig bättre än jag."',
        acceptera: 'Okej. Moa och Tor tar luvorna. Jag följer dem upp.',
        vagra: 'Nej. Ingen stannar. Ge mig tid.',
      },
      tva: {
        text: 'Moa gråter när hon drar luvan över huvudet. Tor säger tack till ingen särskild. Lind sätter sig vid radion och börjar knacka igen, tre slag, paus, tre slag. "Gå nu. Jag vill inte att du ser mig när luften börjar ta slut. Det är fåfängt, men jag har förtjänat lite fåfänga."',
        bye: '[Led de två uppåt]',
      },
      sok_ok: {
        text: 'Du lyfter Tors madrass. Under den ligger en tredje flyktluva, ny, med gummit fortfarande blankt. Tor ställer sig upp. "Jag betalade för min plats! Jag betalade mer än de två tillsammans tjänar på ett år. Jag tänkte använda den sist. När det var säkert att ingen annan... Jag tänkte säga till."',
        alla: 'Tre luvor. Alla går upp. Nu.',
        lamna_tor: 'Moa och Lind tar luvorna. Tor kan vänta på kranen. Han var ju så bra på att vänta.',
        tor: 'Varför, Tor?',
      },
      tor: {
        text: '"För att jag är rädd! Jag är inte ond. Jag är rädd. Det är skillnad, även om det inte syns här nere. Uppe hos er syns det inte heller, har jag märkt."',
        alla: 'Tre luvor, tre personer. Alla går upp.',
        lamna_tor: 'Du får stanna, Tor. Du var ju beredd att låta någon annan göra det.',
      },
      sok_fel: {
        text: 'Du letar i skåp och kojer. Ingenting, bara gamla konserver och någons strumpor. Tor sitter tyst och tittar på dig hela tiden.',
        vem: 'Två kan gå upp nu. Vem stannar?',
        plan: 'Jag hämtar en kran.',
      },
      alla_upp: {
        text: 'De går upp i tur och ordning, Lind sist, som han sa. Ingen pratar med Tor på vägen. När de bryter ytan vid bojen spyr Moa i vattnet och skrattar samtidigt. Lind tittar ner mot Djupet. "Tärnan var en bra båt. Den förtjänade bättre passagerare."',
        bye: '[Låt dem andas]',
      },
      tor_kvar: {
        text: 'Moa stannar i luckan med luvan i handen och tittar på Tor en lång stund. Sedan går hon. Tor sätter sig på sin koj. Han ber inte. Han tittar bara på väggen, som om han väntar på att någon ska komma tillbaka och säga att det var ett skämt. Ingen kommer.',
        bye: '[Gå upp]',
      },
      last: {
        text: '"En tryckkärna från Avgrundsstationen. HALCYON-teknik. Riggen skulle få betalt för den i Arken. Bjarne vid bojen skulle ge sin högra arm för den, och han behöver sin högra arm." Lind ler. "Om du måste ta något härifrån, ta den. Den har inte hjälpt oss."',
        plan: 'Hur får vi upp er?',
        luvor: 'Har ni ingen räddningsutrustning?',
      },
      plan: {
        text: '"Bjarnes pråm vid varningsbojen har en kran som klarar Tärnan. Men Bjarne lyfter ingenting gratis. Och vi behöver luft under tiden. Tre flaskor, så klarar vi ett dygn till."',
        ok: 'Tre flaskor och en kran. Jag fixar det.',
        luvor: 'Och luvorna?',
      },
      plan_ok: {
        text: '"Bra. Vi knackar under tiden. Det är inte för att vi tror att det hjälper. Det är för att vi annars bara sitter här."',
        bye: 'Jag kommer tillbaka.',
      },
      vantar: {
        text: '"Luften är tunn. Moa har slutat prata. Tor har aldrig börjat. Kranen?"',
        luvor: 'Vi måste prata om luvorna.',
        bye: 'Jag är på väg.',
      },
      retur: {
        text: 'Lind ser luftflaskorna och blundar en stund. "Kranen?"',
        ge: '[Ge dem luftflaskorna] Kranen fäster vid nästa ebb. Andas.',
        bye: 'Inte än. Håll ut.',
      },
      raddade: {
        text: 'Kranen griper Tärnan som en hand griper en kattunge. Skrovet stönar hela vägen upp. När luckan öppnas i dagsljuset sitter alla tre och blinkar som ugglor. Lind trycker ett kuvert i din hand. "Det är inte mycket. Det är vad vi har. Och två ampuller djupandning, för nästa gång du får för dig att simma ner till dårar."',
        bye: 'Lycka till, Hjalmar.',
      },
    },
    sq_ubaten_moa: {
      start: {
        text: '"Prata med Hjalmar. Jag sparar luft. Det är det enda jag har kvar att spara."',
        bye: '[Lämna henne]',
      },
    },
    sq_ubaten_tor: {
      start: {
        text: 'Mannen i Konsortiets kläder sitter på sin koj med armarna i kors. "Jag har ingenting att säga. Jag är passagerare."',
        bye: '[Lämna honom]',
      },
    },

    // ---------------- sq_brev
    sq_brev_algot: {
      start: {
        text: 'En gammal man i en postuniform som har lagats så många gånger att den mest består av lagningar. Han har en tom väska över axeln och en lista i handen. "Post! Ingenting till dig, tyvärr. Det har inte varit något till någon på åtta år."',
        vem: 'Vem är du?',
        vaskan: 'Varför är väskan tom?',
        bye: 'Hej då.',
      },
      vem: {
        text: '"Algot Nyberg, brevbärare, distrikt fyra. Det fanns ett distrikt fyra en gång. Nu finns det ett hustak, en marknad och en massa vatten. Men listan finns kvar, och listan säger att jag har fyra brev att leverera."',
        vaskan: 'Var är breven?',
        bye: 'Lycka till med det.',
      },
      vaskan: {
        text: '"Postbåten Ejdern kantrade i stormen för sju år sedan. Väskan slets upp och breven drev iväg med strömmen. Jag har sett dem sedan dess, på avstånd: ett i färjevraket, ett i polisbåten på Glasrevets torg, ett fastkilat i viadukten i Sänkan och ett vid hamnkranen i Rostbukten. Jag simmar inte längre. Knäna har sagt upp sig."',
        ja: 'Jag hämtar dem och delar ut dem åt dig.',
        varfor: 'Varför spelar det någon roll nu?',
        nej: 'Det är inte mitt jobb.',
      },
      varfor: {
        text: '"För att någon ska få veta att någon tänkte på dem. Det är hela yrket. Man bär någons tanke från ett ställe till ett annat och lämnar den i rätt händer. Det är allt. Det är inte lite."',
        ja: 'Okej. Fyra brev.',
        nej: 'Tyvärr.',
      },
      tack: {
        text: '"Tack. Adresserna står på kuverten. Läs dem inte. Det vill säga: jag kan inte hindra dig. Men gör det inte."',
        bye: 'Jag är snart tillbaka.',
      },
      vantar: {
        text: '"Fyra brev. Färjan, torget, viadukten, kranen. Har du hittat några?"',
        lasa: 'Får man läsa breven?',
        bye: 'Jag letar fortfarande.',
      },
      lasa: {
        text: '"Nej." Han suckar. "Postsekretessen dog med postverket. Men jag har burit dessa brev i tanken i sju år, och jag har aldrig öppnat ett enda kuvert. Gör som du vill. Det gör alla."',
        bye: 'Jag förstår.',
      },
      sista: {
        text: '"Tre levererade? Bra. Bra." Han tittar på listan. "Och det fjärde? Listan säger att det fjärde är till... Algot Nyberg. Det är ju jag. Det har jag aldrig sett."',
        ge: '[Ge honom brevet] Det låg vid hamnkranen.',
        bye: 'Jag har det inte med mig än.',
      },
      eget: {
        text: 'Han känner igen handstilen innan han har öppnat det. Han läser stående, sedan sittande. "Det är från Karin. Min fru. Hon skrev det innan hon gick. Hon fick en plats i Arken. En plats. Bara en. Hon skrev att hon väntade på mig vid porten i tre dagar." Han viker ihop brevet. "Jag var ute med posten de dagarna. Jag tänkte att hon hade gått utan att säga något. I sju år har jag tänkt det."',
        trost: 'Hon sa något. Det kom bara inte fram.',
        bye: '[Låt honom vara]',
      },
      trost: {
        text: '"Ja. Det är väl det som är det här yrket. Ibland kommer det fram för sent, och då har man i alla fall burit det." Han stryker ett streck på listan. Det är det sista. "Distrikt fyra är färdigt."',
        bye: 'Ta hand om dig, Algot.',
      },
      efter: {
        text: '"Ingen post i dag. Inte i morgon heller. Jag går rundan ändå. Folk tycker om att se någon i uniform som inte vill dem något illa."',
        bye: 'Hej, Algot.',
      },
    },
    sq_brev_saga: {
      start: {
        text: 'En kvinna sitter och lagar nät med händer som har gjort det i tusen år. "Saga Lund. Om du letar efter Hedda så är hon där borta, och om du letar efter bråk så är hon också där borta."',
        liv: 'Bor du här ensam?',
        bye: 'Jag ska inte störa.',
      },
      liv: {
        text: '"Med Liv. Hon är inte min, men hon är min ändå. Hennes pappa försvann för elva år sedan, samma natt som min man drunknade. Vår flotte slet sig i stormen. Liv skrev till sin far för länge sedan. Han kom aldrig. Jag har slutat hata honom. Det tar för mycket tid, och nät lagar sig inte själva."',
        bye: 'Jag förstår.',
      },
      brev: {
        text: '"Brevbäraren? Algot? Har han fortfarande post?" Hon ser kuvertet i din hand och sin egen adress. "Ett brev. Till mig. Från vem?"',
        ge: '[Ge henne brevet] Det är från Ruben Ståhl.',
        ljug: 'Nej, förlåt. Det var fel adress.',
      },
      last: {
        text: 'Hon läser det två gånger. Sedan viker hon ihop det och lägger det i knät, prydligt, som en servett. "Han skar av förtöjningen. Ruben. Vi låg ihopsurrade med hans flotte den natten, och den drog ner hans. Så han skar loss oss. Min man var på vår." Hon tittar mot Liv, som leker vid vattentornet. "Jag har uppfostrat hans dotter i elva år."',
        gora: 'Vad tänker du göra?',
        bye: '[Lämna henne ifred]',
      },
      gora: {
        text: '"Jag ska åka till Sänkan. Jag ska inte döda honom, om du är orolig för det. Jag ska sitta mitt emot honom och se på honom tills han förstår exakt vad han har kostat. Det kan ta ett tag. Jag har tid. Det är det enda han gav mig."',
        bye: 'Ta hand om dig, Saga.',
      },
      ruben_kom: {
        text: '"Han kom hit. Ruben. Med mössan i händerna, som en pojke." Saga lägger ner nätet. "Han berättade allt själv. Jag vet inte om jag förlåter honom. Men Liv har en pappa som lagar nät med mig nu, och han är dålig på det. Det är något."',
        bye: 'Det är något.',
      },
      efter: {
        text: '"Jag har inte varit i Sänkan än. Jag åker i morgon. Det har jag sagt varje dag i en vecka."',
        bye: 'Ta den tid du behöver.',
      },
    },
    sq_brev_ruben: {
      start: {
        text: 'En grånad man i Rostkrokarnas läderställ sitter under en presenning och fiskar med ett snöre. Han har tagit bort märkena från jackan men inte sömmarna. "Vem har skickat dig? Om det är Rostkrokarna så har jag ingenting. Om det är någon annan så har jag ännu mindre."',
        liv: '[Ge honom brevet från Liv] Jag har post till dig.',
        bek: 'Jag hittade ett brev du skrev. Till Saga Lund.',
        bye: 'Ingen har skickat mig.',
      },
      liv: {
        text: 'Han läser brevet länge. Det är kort. "Kom hem, pappa. Saga säger att du kan bo hos oss. Jag har lärt mig simma." Han lägger handen över ögonen. "Hon var sex när hon skrev det här. Hon är sjutton nu. Jag har bott tre timmar bort i elva år."',
        bek: 'Det finns ett brev till. Ditt eget.',
        bye: '[Låt honom vara]',
      },
      bek: {
        text: 'Han känner igen kuvertet och blir grå i ansiktet. "Var fick du det där? Jag skrev det för sju år sedan. Jag var full och modig, i den ordningen, och sedan sjönk postbåten och jag tänkte att havet hade bestämt saken åt mig." Han tittar på brevet, inte på dig. "Har du läst det?"',
        tillbaka: 'Ta det. Det är ditt. Bränn det om du vill.',
        pressa: 'Jag har läst det. Saga får aldrig se det, om du betalar.',
        overtala: 'Saga uppfostrar din dotter. Hon förtjänar att höra det av dig, inte av ett papper.',
        saga: 'Det här ska till Saga. Det var adresserat till henne.',
      },
      vagrar: {
        text: '"Nej. Jag är en feg man. Det är därför jag skar av repet, och det är därför jag sitter här. Man blir inte modig av att någon säger att man borde vara det."',
        tillbaka: 'Då får du det tillbaka.',
        pressa: 'Då kostar tystnaden pengar.',
        saga: 'Då tar jag det till Saga.',
      },
      tillbaka: {
        text: 'Han tänder en tändsticka och håller den mot hörnet tills papperet tar eld. Han ser på det tills det är aska. "Tack. Jag förtjänar det inte. Här, ta det här. Det är inte mycket, men allt jag har är inte mycket." Han ger dig några kapsyler och ser ut som en man som just har sluppit undan och vet att han inte har det.',
        bye: '[Gå]',
      },
      utpressad: {
        text: 'Han räknar upp kapsylerna utan ett ord. Sedan tar han brevet och bränner det. "Du är inte bättre än jag var. Men du är rikare. Det brukar vara skillnaden."',
        bye: 'Trevligt att göra affärer.',
      },
      gar: {
        text: 'Han tar brevet, viker det och stoppar det innanför jackan. "Okej. Jag går dit. Jag ger det till henne själv, och sedan står jag där tills hon säger något. Om hon slår mig får hon göra det. Det är billigt för elva år." Han reser sig, för första gången på länge, som det verkar.',
        bye: 'Lycka till, Ruben.',
      },
      tar: {
        text: '"Gör det då." Han sätter sig igen och tar upp snöret. "Jag har väntat på det i sju år. Det är nästan en lättnad att det är någon annan som bestämmer."',
        bye: '[Gå]',
      },
      efter: {
        text: '"Jag fiskar. Det är det enda jag kan göra som inte skadar någon. Fiskarna håller inte med."',
        bye: 'Hej då, Ruben.',
      },
    },
    sq_brev_henrik: {
      start: {
        text: 'En man i trädgårdsförkläde böjer sig över en tomatplanta som om den vore ett nyfött barn. "Rör inte tomaterna. De är de enda i Kelpskogen och de vet om det."',
        brev: '[Ge honom brevet] Post till Henrik Alm.',
        bye: 'Jag ska inte röra något.',
      },
      brev: {
        text: 'Han öppnar det med jord på fingrarna. Han läser. Han skrattar, och sedan slutar han skratta. "Elin. Hon skriver att hon väntar vid Kranen varje söndag tills jag kommer. Det här är poststämplat för tre år sedan." Han viker brevet. "Jag gifte mig förra sommaren. Med en kvinna som odlar svamp. Hon är bra. Hon är verkligen bra."',
        elin: 'Gick du någonsin till Kranen?',
        bye: '[Låt honom vara]',
      },
      elin: {
        text: '"En söndag. En. Hon var inte där, och jag tänkte att hon hade bestämt sig. Jag gick hem och planterade tomater. Nu vet jag att hon väntade på ett svar som aldrig kom, och att jag väntade på ett brev som låg i en polisbåt."',
        ga: 'Gå dit på söndag. Bara för att säga att du fick det.',
        bye: 'Jag är ledsen.',
      },
      kanske: {
        text: '"Kanske. Jag tar med en tomat. Det är det finaste jag har." Han ler, lite snett. "Säg inget till min fru. Eller, säg det. Hon skulle förstå. Det är det som är så besvärligt med henne."',
        bye: 'Lycka till, Henrik.',
      },
      efter: {
        text: '"Tomaterna mår bra. Jag mår också bra, för det mesta. Det är tomaterna som är svåra."',
        bye: 'Hej då.',
      },
    },

    // ---------------- sq_tvillingar
    sq_tvillingar_ivar: {
      start: {
        text: 'En ung man bryter ytan i torrdockan med en skiftnyckel i munnen. Han spottar ut den på kanten. "Om du är från gården så har jag inte stulit något. Om du inte är från gården så har jag stulit en del."',
        masen: 'Vad håller du på med där nere?',
        syster: 'Jag har träffat din syster.',
        bye: 'Jag är inte från gården. Jag går.',
      },
      masen: {
        text: '"Måsen. Mammas båt. Hon ligger på fyra meters djup och skrovet är helt. Motorn är optimistisk. Allt som fattas är en länspump, och den enda i hela bukten står i Rostkrokarnas containergård. Jag har tagit allt annat därifrån, bit för bit, nattetid. Min syster vaktar gården. Hon vet inte att det är jag."',
        ja: 'Jag hjälper dig.',
        varfor: 'Varför vill du härifrån?',
        idun: 'Berätta om din syster.',
        nej: 'Det här vill jag inte blanda mig i.',
      },
      varfor: {
        text: '"För att Rostbukten tar allt till slut. Den tog pappa. Den tar Idun också, bit för bit, precis som jag tar delar från gården. Snart finns det bara en Rostkrok kvar med hennes ansikte."',
        ja: 'Okej. Jag hjälper dig.',
        nej: 'Lycka till.',
      },
      idun: {
        text: '"Idun gick med Rostkrokarna när vi var femton. Någon måste skaffa mat, och hon var snabbare än jag. Hon säger att hon inte ångrar sig. Hon ljuger bra, men inte för mig. Vi föddes med tio minuters mellanrum. Hon har alltid varit tio minuter före."',
        ja: 'Jag ska se vad jag kan göra.',
        nej: 'Det är er sak.',
      },
      ok: {
        text: '"Pumpen står i en låda i gården, märkt med rött. Eller så pratar du med Idun. Hon vaktar vid hamnkranen. Säg inte att du har träffat mig. Inte än."',
        bye: 'Vi ses.',
      },
      syster: {
        text: 'Han stelnar. "Säg inget till henne. Inte än. Hon måste välja själv, annars väljer hon fel bara för att visa att hon kan."',
        masen: 'Vad är det du bygger?',
        bye: 'Okej.',
      },
      vantar: {
        text: '"Pumpen? Måsen väntar. Jag väntar. Rostkrokarna väntar också, men på något annat."',
        bye: 'Jag är på väg.',
      },
      pump: {
        text: 'Ivar ser pumpen och får något i ansiktet som han försöker dölja. "Den är rätt. Den är exakt rätt. Ge mig en natt, så flyter hon."',
        tillsammans: '[Ge honom pumpen] Och Idun följer med er.',
        ensam: '[Ge honom pumpen] Idun stannar. Det är hennes val.',
        vanta: 'Vänta. Jag pratar med Idun först.',
      },
      tillsammans: {
        text: 'Vid gryningen hostar Måsen igång. Idun kommer gående längs kajen med en väska över axeln och ser ut som om hon väntar sig att bli skjuten. Ingen skjuter. Ivar räcker henne en hand ner i båten och hon tar den, tio minuter före honom som vanligt. Han ger dig en burk med kapsyler. "Mammas. Hon sparade till en ny motor. Det här är en ny motor, på sätt och vis."',
        bye: 'Lycka till, båda två.',
      },
      ensam: {
        text: 'Vid gryningen hostar Måsen igång. Ivar står länge vid rodret och tittar mot hamnkranen, där en liten figur står och vaktar och inte vinkar. Sedan lägger han i backen. "Hon vinkar aldrig. Det är hennes sätt att vinka." Han ger dig en handfull kapsyler och styr ut ur bukten.',
        bye: 'Lycka till, Ivar.',
      },
    },
    sq_tvillingar_idun: {
      start: {
        text: 'En ung kvinna sitter högt upp på hamnkranens trappa med ett gevär över knäna. "Du är inte härifrån. Bra. Jag behöver någon som inte är härifrån."',
        tjuv: 'Till vad?',
        bye: 'Jag är bara på genomresa.',
      },
      tjuv: {
        text: '"Någon stjäl från gården. Delar, verktyg, en hel motorbädd en gång. Harald Stål vill ha ett namn och en hand. Inte nödvändigtvis i den ordningen. Hitta tjuven och få honom att sluta, så får du hundra från mig, innan Harald hittar honom själv. Harald är inte noggrann med vems hand det blir."',
        ja: 'Jag hittar tjuven.',
        sanning: 'Jag vet redan vem det är. Det är din bror.',
        bye: 'Inte min sak.',
      },
      ok: {
        text: '"Bra. Han kommer på natten, från vattnet. Den som stjäl från Rostkrokarna måste antingen vara modig eller ha väldigt lite att förlora."',
        bye: 'Jag håller utkik.',
      },
      sanning: {
        text: 'Hon sitter tyst. "Ivar. Självklart är det Ivar. Den idioten tror fortfarande att Måsen kan flyta." Hon lägger ner geväret. "Och nu vill du att jag ska följa med honom. Det syns på dig. Alla som pratar med Ivar vill att jag ska följa med honom."',
        overtala: 'Båten flyter snart. Han vill inte åka utan dig, och du vill inte stanna.',
        skuld: 'Vad håller dig kvar?',
        bye: 'Jag ville bara att du skulle veta.',
      },
      skuld: {
        text: '"Jag är skyldig Harald trehundra kapsyler. Mat, under en vinter då det inte fanns någon. Man lämnar inte Rostkrokarna med skuld. Man lämnar dem i en säck."',
        betala: 'Här är trehundra. Betala honom.',
        overtala: 'Harald hittar inte en båt som har seglat iväg. Följ med.',
        bye: 'Jag förstår.',
      },
      overtalad: {
        text: 'Hon andas ut, länge. "Okej. Okej. Jag har varit tio minuter före honom i hela mitt liv. Det är väl dags att låta honom vinna en gång." Hon reser sig. "Jag vet var nyckeln till pumplådan hänger."',
        pump: 'Kan du ta pumpen åt mig?',
        bye: 'Bra. Han väntar i torrdockan.',
      },
      frikopt: {
        text: '"Du betalade min skuld? Till Harald?" Hon skakar på huvudet. "Han kommer att tro att du är dum. Jag tror att du är dum. Tack." Hon reser sig. "Jag vet var nyckeln till pumplådan hänger."',
        pump: 'Kan du ta pumpen åt mig?',
        bye: 'Han väntar i torrdockan.',
      },
      stannar: {
        text: '"Nej. Det är fint att du försöker. Det är dumt, men fint. Ivar får segla. Någon av oss måste komma ihåg att det fanns en familj här."',
        skuld: 'Är det något annat som håller dig kvar?',
        bye: 'Okej.',
      },
      pump_ok: {
        text: 'Hon är borta i tio minuter och kommer tillbaka med pumpen insvept i en presenning. "Ingen såg mig. Alla såg mig, men ingen säger något. Det är så det fungerar här."',
        bye: 'Tack, Idun.',
      },
      kommer: {
        text: '"Jag har packat. Två tröjor och en kniv. Det är allt man äger efter tio år här. Säg till Ivar att jag kommer när båten flyter, inte förr."',
        pump: 'Pumpen. Kan du ta den?',
        bye: 'Jag säger det.',
      },
    },
    sq_tvillingar_harald: {
      start: {
        text: 'En man stor som en dörr sitter vid kranens fot och räknar kapsyler i en hink. "Harald Stål. Tull, eller affärer? Det är samma sak, men folk tycker om att tro att de har ett val."',
        tjuv: 'Jag vet vem som stjäl från gården.',
        skuld: 'Idun är skyldig dig pengar.',
        bye: 'Ingetdera.',
      },
      forrad: {
        text: 'Harald slutar räkna. "Säg."',
        saga: 'Ivar, Iduns bror. Han lagar en båt i torrdockan med dina delar.',
        bye: 'Jag har ändrat mig.',
      },
      sagt: {
        text: '"Ivar? Iduns lillebror?" Han skrattar, ett ljud som en container som välter. "Det här blir en lärorik kväll för familjen. Här, hundrafemtio. Du har gjort gården en tjänst." Han reser sig och visslar efter sina pojkar. Du hör dem gå mot torrdockan.',
        bye: '[Gå därifrån]',
      },
      skuld: {
        text: '"Trehundra. Plus ränta. Räntan är att jag inte tycker om dig. Den är gratis."',
        betala: 'Här är trehundra. Hon är skuldfri.',
        bye: 'Glöm det.',
      },
      betalt: {
        text: 'Han räknar kapsylerna två gånger. "Skuldfri. Det är ett ovanligt ord här. Jag ska stryka henne från tavlan. Hon kommer inte att tacka dig. Det gör ingen."',
        bye: 'Det behöver hon inte.',
      },
      efter: {
        text: '"Tull, eller affärer? Det är samma sak, som sagt."',
        bye: 'Ingetdera, som sagt.',
      },
    },

    // ---------------- sq_koren
    sq_koren_ulla: {
      start: {
        text: 'En gammal kvinna sitter vid Fiskarens gömma med en filt över knäna och tittar mot kapellet. "Hör du den? Nej, inte nu. Vid ebb. Då sjunger de."',
        koren: 'Vilka sjunger?',
        bye: 'Jag hör ingenting.',
      },
      koren: {
        text: '"Kören. Svartvattens kyrkokör. Jag sjöng alt i tjugo år. Natten då vattnet kom tog de skydd i kryptan under kyrkan, alla tjugotvå. Jag kom för sent till övningen, som vanligt. Sedan dess hör jag dem vid varje ebb. Djupets Barn säger att det är ett under. Jag vill veta vad det är. Jag är för gammal för under."',
        ja: 'Jag tar reda på det.',
        nej: 'Kapellet är inte ett ställe jag vill gå till.',
      },
      tack: {
        text: '"Gå vid ebb. Vid flod står kryptan under vatten och då sjunger ingen. Och se upp för diakonen. Han är snäll, och det är de snälla som är farligast."',
        bye: 'Jag är snart tillbaka.',
      },
      vantar: {
        text: '"De sjöng i går. Psalm hundrafyrtiotre, tror jag. Eller så var det vinden. Det är det jag vill veta."',
        bye: 'Jag letar fortfarande.',
      },
      svar: {
        text: 'Ulla lägger filten åt sidan. "Nå? Vad sjunger där nere?"',
        inspelning: '[Spela inspelningen från din Våg] Lyssna själv.',
        tystad: 'Jag har tystat det. Det sjunger inte mer.',
        beratta: 'Jag vet vad det är.',
        notbok: '[Ge henne notboken] Jag hittade den här i kryptan.',
      },
      beratta: {
        text: '"Säg det rakt ut. Jag har väntat i åtta år. Jag tål det."',
        sanning: 'Det är orgelpiporna. När vattnet sjunker blåser luften genom dem. Det är ett ackord, inte en kör.',
        under: 'Det är dem. De sjunger fortfarande.',
        tillbaka: 'Vänta. Jag har något annat först.',
      },
      notbok: {
        text: 'Hon bläddrar till sista sidan, där körledaren har skrivit med darrig hand: "Dörren är låst. Ulla har nyckeln, hon kommer snart." Ulla läser det högt, tyst. "Jag låste. Jag trodde att de var uppe i kyrkan. Jag ville hålla plundrarna borta från kryptan. Sedan kom vattnet och jag sprang. Jag har hört dem varje ebb i åtta år och väntat på att de ska sjunga mitt namn."',
        forlat: 'Du kunde inte veta. Ingen kunde.',
        tyst: '[Säg ingenting]',
      },
      forlat: {
        text: '"Det är snällt sagt. Det är inte sant, men det är snällt." Hon håller notboken mot bröstet. "Tjugotvå namn. Jag kan dem fortfarande utantill. Det är min stämma nu."',
        vidare: 'Vill du höra resten?',
      },
      hor: {
        text: 'Ulla lyssnar med slutna ögon. Ackordet stiger och sjunker ur din handled. "Där är Greta. Hon sjöng alltid för högt." Det finns ingen Greta på inspelningen. Det finns bara luft och rör. Men Ulla nickar i takt, och efter ett tag nynnar hon med i altstämman, den som saknades.',
        bye: '[Låt henne lyssna]',
      },
      tystad: {
        text: '"Tystat." Hon nickar långsamt. "Då är de tysta. Kanske var det vad de ville. Jag ville det inte. Men det var aldrig min sång."',
        bye: 'Förlåt, Ulla.',
      },
      sanning: {
        text: '"Luft." Hon är tyst länge. "Luft i rör. Det är nästan värre. Då har de inte sjungit för mig alls. Då har det bara varit jag som har lyssnat." Hon tittar mot kapellet. "Tack. Det var ett ärligt svar. Jag hade önskat mig ett oärligt."',
        bye: 'Ta hand om dig.',
      },
      under: {
        text: 'Hennes ansikte spricker upp. "Jag visste det. Jag visste det. Då ska jag fortsätta lyssna. Varje ebb, tills de sjunger mitt namn." Hon drar filten över knäna igen och vänder sig mot kapellet, som mot en radio.',
        bye: '[Gå]',
      },
      efter: {
        text: '"Det är flod nu. Då är det tyst. Vi får vänta på ebben, som alla andra."',
        bye: 'Hej då, Ulla.',
      },
    },
    sq_koren_orgel: {
      start: {
        text: 'Vattnet rinner ur kryptan genom ett galler i väggen, och bakom gallret sitter den gamla orgelns pipor, nedstörtade från kyrkan ovanför. Medan vattnet sjunker trycks luft genom dem. Ett ackord stiger, flera toner på en gång, darrigt och mänskligt. Det låter som tjugo röster som har glömt orden.',
        lyssna: '[Stå still och lyssna]',
        spela: '[Spela in ackordet med din Våg]',
        tata: '[Täpp till piporna]',
        lamna: '[Gå därifrån]',
      },
      lyssna: {
        text: 'Du vet vad det är: luft, rör, tidvatten. Det hjälper inte. Ackordet stiger och faller och stiger igen, och någonstans i det finns en ton som låter som någon som andas in före en fras. Ljusen vid kanten fladdrar. Någon har lagt blommor av plast vid gallret.',
        spela: '[Spela in ackordet med din Våg]',
        tata: '[Täpp till piporna]',
        lamna: '[Gå därifrån]',
      },
      tata: {
        text: 'Med tång, trasor och lite tejp skulle du kunna täppa till piporna. Kören skulle tystna för gott. Djupets Barn skulle förlora sitt under, och Ulla skulle förlora sina röster.',
        ja: '[Täpp till piporna]',
        nej: '[Låt dem vara]',
      },
      tyst: {
        text: 'Det tar en kvart. När du är klar rinner vattnet fortfarande, men tyst. Det enda som hörs är droppar och ditt eget andetag. Det är det tystaste ställe du har varit på.',
        lamna: '[Gå därifrån]',
      },
      inspelad: {
        text: 'Vågen fångar ackordet: fyra minuter och tolv sekunder, sedan har vattnet sjunkit för långt. På inspelningen låter det ännu mer som röster. Kanske för att man inte ser rören.',
        lamna: '[Gå därifrån]',
      },
      spela_fel: {
        text: 'Vågen fångar bara brus och droppar. Mikrofonen klarar inte de låga tonerna. Du får försöka igen vid nästa ebb.',
        lamna: '[Gå därifrån]',
      },
    },
    sq_koren_sixten: {
      start: {
        text: 'En man i Djupets Barns kåpa sitter på huk vid vattenkanten och tänder ljus, ett i taget. "Tyst, främling. Vid ebb sjunger de. Det vore ohövligt att prata i munnen på dem."',
        vem: 'Vilka sjunger?',
        sanning: 'Det är orgelpiporna, Sixten. Luft som trycks ut när vattnet sjunker.',
        ulla: 'Det finns en kvinna som sjöng i kören. Hon vill höra dem.',
        bye: '[Gå tyst därifrån]',
      },
      vem: {
        text: '"Djupets kör. Tjugotvå själar som havet tog och inte kunde behålla för sig själv. Varje ebb sjunger de Djupets psalm. Jag heter Sixten. Jag är diakon. Jag vaktar dem, så att ingen stör. Folk kommer hit från hela Kelpskogen för att höra. En del stannar."',
        sanning: 'Sixten, det är luft i orgelpipor.',
        ulla: 'En av körens medlemmar lever. Hon vill höra.',
        bye: 'Jag förstår.',
      },
      ulla: {
        text: '"En som sjöng med dem? Och som levde?" Han ler, mjukt. "Hon är välkommen. Djupet stänger inga dörrar." Han verkar inte höra det själv.',
        bye: 'Jag säger det till henne.',
      },
      tvivel: {
        text: 'Han går fram till gallret och lägger handen mot det. Han känner luftdraget. Han står så länge. "Luft. I pipor. Jag har knäböjt för en orgel i sex år." Han skrattar, och det låter inte som ett skratt. "Det värsta är att det fortfarande är vackert. Vad ska jag göra med det?"',
        bye: 'Lyssna på det ändå.',
      },
      trogen: {
        text: 'Hans ansikte stelnar. "Hädare. Du står i deras kyrka och kallar dem rör." Han reser sig och höjer rösten. "Systrar! Bröder! Det finns en som vill tysta kören!"',
        bye: '[Gör dig redo]',
      },
      arg: {
        text: 'Sixten står vid det tysta gallret med ett släckt ljus i handen. "Du tystade dem. Sex år har de sjungit, och du tystade dem med tejp." Han vänder sig mot mörkret. "Systrar! Bröder!"',
        bye: '[Gör dig redo]',
      },
      efter: {
        text: '"Jag kommer fortfarande hit vid ebb. Inte för att be. Bara för att lyssna. Det är märkligt hur mycket bättre det låter nu, när det inte betyder något."',
        bye: 'Hej då, Sixten.',
      },
    },

    // ---------------- sq_krabbkung
    sq_krabbkung_gosta: {
      start: {
        text: 'En man i gummistövlar står i det gamla köpcentrumets fontän och räknar krabbor. "Krabbtorget. Mitt torg. Fontänen är min, rulltrappan är min och krabborna i fontänen är mina. Krabborna utanför fontänen är det tyvärr ingen som bestämmer över."',
        odling: 'Du föder upp krabbor?',
        kung: 'Krabborna utanför fontänen?',
        bye: 'Lycka till med torget.',
      },
      odling: {
        text: '"Gösta Holm, krabbodlare. Femtio krabbor, tre bassänger och en dotter som tycker att jag är ett monster för att jag säljer dem. Det är bra krabbor. Folk på Flytmarknaden betalar för dem."',
        kung: 'Vad är problemet?',
        bye: 'Låter som ett bra liv.',
      },
      kung: {
        text: '"I källarplanet bor en krabba stor som en jolle. Tilda kallar den Kungen. Den kommer upp om natten och tar fem av mina krabbor i veckan. Fem! Döda den, så får du hundratjugo kapsyler och all krabba du kan äta."',
        ja: 'Jag tar hand om den.',
        familj: 'Din dotter verkar inte hålla med.',
        nej: 'Jag bråkar inte med krabbor som är större än jag.',
      },
      familj: {
        text: '"Tilda matar den. Hon tror att den skyddar oss. Barn tror sådant om saker som kan äta dem. Det är därför de är barn."',
        ja: 'Okej. Jag tar hand om den.',
        nej: 'Det här får ni lösa själva.',
      },
      ok: {
        text: '"Den sover i lastkajen bakom rulltrappan. Ta med något vasst. Och säg inget till Tilda."',
        bye: 'Jag är snart tillbaka.',
      },
      vantar: {
        text: '"Lever den fortfarande? Jag hörde den i natt. Den lät mätt."',
        lura: '[Visa tre stora krabbskal] Det är klart. Här är bevisen.',
        bevis: 'Den håller Rostkrokarna borta. Jag har sett benhögen vid lastkajen.',
        overtala: 'Fem krabbor i veckan är billigt för en vakthund.',
        bye: 'Inte än.',
      },
      bevis: {
        text: 'Du berättar om benhögen: Rostkrokarnas läderställ, en krossad hjälm, en harpun böjd som ett gem. Gösta är tyst. "Jaha. Så det var därför de slutade komma förra vintern. Jag trodde att de hade fått dåligt samvete." Han kliar sig i nacken. "Så den är min vaktkrabba."',
        ok: 'Den är er vaktkrabba. Låt den vara.',
      },
      overtygad: {
        text: '"En vakthund." Han tittar mot rulltrappan. "Det är sant att Rostkrokarna aldrig kommer hit. Det trodde jag var för att jag var skrämmande." Han suckar. "Okej. Fem krabbor i veckan. Det är ändå billigare än vakter."',
        ok: 'Klokt beslut.',
      },
      envis: {
        text: '"Nej. Den äter min framtid, fem krabbor i veckan. Döda den, eller låt bli att prata med mig."',
        bye: 'Jag förstår.',
      },
      genomskadad: {
        text: 'Gösta tar ett av skalen och vänder på det. "Det här är skal från vanliga muddkrabbor. Jag föder upp krabbor. Tror du att jag är blind?" Han kastar tillbaka det. "Kom tillbaka när du har gjort jobbet."',
        bye: '[Gå]',
      },
      lurad: {
        text: 'Gösta tittar på skalen, sedan på dig, och bestämmer sig för att tro på dig. "Äntligen. Här. Hundratjugo." Han ser lättad ut. Långt ner i källarplanet skrapar något stort mot betongen. Han hör det inte. Han har bestämt sig för att inte höra det.',
        bye: 'Trevligt att göra affärer.',
      },
      kvar: {
        text: '"Okej. Kungen får stanna. Jag får väl bygga ett lock på fontänen." Han ger dig några kapsyler. "För besväret. Och för att du inte dödade min dotters bästa vän. Hon hade aldrig förlåtit mig."',
        bye: 'Lycka till, Gösta.',
      },
      dod: {
        text: 'Gösta har redan hört det. Hela torget har hört det. "Du gjorde det. Den är död." Han ser inte så glad ut som han hade tänkt.',
        betald: 'Mina hundratjugo, tack.',
      },
      betald: {
        text: 'Han räknar upp kapsylerna. "Tilda pratar inte med mig. Hon kommer att förstå, när hon blir äldre." Han låter som någon som säger det för att någon annan har sagt det till honom en gång.',
        bye: 'Lycka till.',
      },
      efter: {
        text: '"Krabborna växer. Allt växer här. Det är bara att vänta."',
        bye: 'Hej då, Gösta.',
      },
    },
    sq_krabbkung_tilda: {
      start: {
        text: 'En flicka på kanske tio sitter på rulltrappan med en hink krabbrens. Hon tittar på dig som om hon redan vet vad du ska göra. "Du ska inte döda Kungen."',
        varfor: 'Varför inte?',
        lova: 'Jag lovar att inte döda honom.',
        bye: 'Vi får se.',
      },
      varfor: {
        text: '"Han har bott här längre än vi. När Rostkrokarna kom förra vintern gick han upp ur källaren, och sedan kom de aldrig igen. Pappa såg det inte. Han gömde sig i fontänen." Hon rör om i hinken. "Han är inte snäll. Men han är vår."',
        lova: 'Okej. Jag lovar.',
        bye: 'Jag ska tänka på det.',
      },
      lova: {
        text: '"Bra." Hon tror inte på dig. Hon har lärt sig att inte tro på vuxna, men hon har inte slutat hoppas att de ska bevisa motsatsen.',
        bye: 'Hej då, Tilda.',
      },
      sorg: {
        text: 'Tilda sitter på rulltrappan med den tomma hinken. Hon tittar inte upp. "Han var min."',
        bye: '[Gå]',
      },
      svek: {
        text: 'Tilda sitter på rulltrappan med den tomma hinken. "Du lovade." Hon säger det inte argt. Hon säger det som man konstaterar vädret.',
        bye: '[Gå]',
      },
      efter: {
        text: '"Kungen åt en Rostkrok-stövel i går. Bara stöveln. Han är kräsen."',
        bye: 'Hälsa honom.',
      },
    },

    // ---------------- cq_rost
    cq_rost_parley: {
      start: {
        text: 'En gammal fältradio står fastsurrad vid en betongpollare, med antennen riktad mot Krokborgen. Rost står och tittar på den länge innan han lyfter luren. "Han lyssnar alltid på den här kanalen. Han tycker om att höra folk be om nåd."',
        vidare: '[Låt Rost prata]',
      },
      utan: {
        text: 'Radion brusar på Rostkrokarnas kanal. Det här är Rosts samtal, inte ditt. Han borde vara här.',
        bye: '[Gå därifrån]',
      },
      tyst: {
        text: 'Radion brusar. Ingen svarar, och ingen behöver svara längre.',
        bye: '[Gå därifrån]',
      },
      redan: {
        text: 'Rost lyssnar på bruset en stund och lägger sedan ner luren. "Han svarar inte. Han kommer aldrig att svara igen. Någon hann före." Han spottar i vattnet. "Jag vet inte om jag är lättad eller snuvad. Båda, antagligen. Det är det vanliga."',
        bye: 'Vi går härifrån.',
      },
      rost1: {
        text: '"Kaptenen. Det är Kalle. Ja, den Kalle. Den som rodde iväg." Han släpper knappen. Bruset varar länge.',
        lyssna: '[Vänta på svar]',
      },
      kapten1: {
        text: 'En gammal röst, road och sliten. "Kalle Rostberg. Jag trodde att havet hade tagit dig. Det tar ju alla som springer. Och nu ringer du mig. Har du blivit präst? Eller har du bara fått vänner som tror att du är modig?"',
        lyssna: '[Lyssna]',
      },
      kapten2: {
        text: '"Flotten. Det är den du vill prata om. Den betalade inte tull. Tullen är lagen här ute, Kalle. Utan lag är vi bara folk med båtar som slår varandra. Jag sänkte en flotte, och sedan betalade alla andra. Ingen fler behövde sänkas. Räkna på det. Du var alltid bra på att räkna." En paus. "Vad vill du, Kalle?"',
        vidare: '[Titta på Rost]',
      },
      val: {
        text: 'Rost håller luren mot bröstet och tittar på dig. "Säg något. Annars säger jag något dumt, och sedan gör jag något dumt, och då är det i alla fall bestämt."',
        strid: 'Vi kommer in och hämtar honom. Säg det, Rost.',
        skam: '[Ta luren] Kapten. Det här är en öppen kanal. Berätta för hela bukten vad som hände med flotten.',
        ga: 'Rost. Han är inte värd en enda kula till.',
        muta: '[Ta luren] Vad kostar det att du lämnar Rostbukten för gott?',
      },
      strid: {
        text: 'Rost trycker på knappen. "Vi kommer, gamle man. Ha kaffet varmt." Han släpper luren och den gungar i sin sladd. "Bra. Jag har väntat sju år på att få säga det. Det lät bättre i huvudet."',
        bye: 'In i Krokborgen.',
      },
      skam: {
        text: 'Det blir tyst så länge att du tror att han har stängt av. Sedan hörs hans röst igen, lägre. Han vet att hela bukten lyssnar. Hans egna män lyssnar. "Det var sju barn på flotten. Föräldrarna var på fiske. Jag visste det. Jag sänkte den ändå, för att resten skulle betala." Någon i bakgrunden säger något. Någon annan skrattar. Sedan klickar det.',
        vidare: '[Titta på Rost]',
      },
      skam2: {
        text: 'Rost hänger tillbaka luren väldigt försiktigt. "Hörde du? Det var ljudet av sju år som tog slut. Hans egna män hörde honom säga det. En kapten som säger förlåt i radion är ingen kapten längre." Han andas ut. "Det var bättre än att döda honom. Fan. Jag trodde aldrig att jag skulle säga det."',
        bye: 'Kom, Rost.',
      },
      skam_fel: {
        text: 'Kaptenen skrattar. "Snälla Kalle har hittat en vän som pratar fint. Kom hit och säg det i ansiktet på mig, vännen. Jag har en krok som gärna lyssnar." Det klickar. Rost tittar på dig. "Ja. Då vet vi hur det blir."',
        bye: 'In i Krokborgen.',
      },
      ga: {
        text: 'Rost tittar på dig länge. "Inte värd det. Nej. Men ungarna på flotten då? Är de värda att någon kommer ihåg dem med något mer än en jolle som ror åt andra hållet?"',
        insistera: 'Du kommer ihåg dem. Det är därför du är här och inte där inne. Låt honom ruttna där han sitter.',
        strid: 'Du har rätt. Vi går in.',
      },
      ga_ok: {
        text: '"Fan." Rost står tyst länge. Sedan drar han ur sladden ur radion och kastar luren i vattnet. "Okej. Han får sitta där och vänta på att någon annan kommer. Det kommer någon, förr eller senare. Det gör det alltid till sådana som han. Det behöver inte vara jag."',
        bye: 'Kom, Rost.',
      },
      ga_fel: {
        text: '"Nej. Du förstår inte. Jag rodde åt andra hållet en gång. Jag ror inte åt andra hållet igen." Han trycker på knappen. "Vi kommer, gamle man."',
        bye: 'In i Krokborgen då.',
      },
      muta: {
        text: 'Kaptenen skrattar, långt och väsande. "Ett erbjudande. Jag är gammal, vännen. Pengar är det enda som fortfarande lyssnar på mig. Trehundra, och jag tar min båt och seglar söderut, och Kalle får stå här och se mig försvinna. Det är väl det han vill, egentligen. Att se mig gå."',
        betala: 'Trehundra. Segla iväg och kom aldrig tillbaka.',
        tillbaka: 'Glöm det.',
      },
      muta2: {
        text: 'Från Krokborgens kaj lossar en gammal motorbåt och styr söderut, långsamt. Rost tittar efter den tills den bara är en prick. "Så han seglar iväg med dina pengar. Det är det mest Rostkrok-aktiga slut jag kunde ha tänkt mig." Han skrattar, tyst. "Det är nästan rättvist. Han förlorade bukten. Det var det enda han älskade."',
        bye: 'Kom, Rost.',
      },
    },
    cq_rost_efter: {
      start: {
        text: 'Kaptenen ligger på Krokborgens gård med ansiktet mot himlen. Han är mindre än du trodde. Kroken har lossnat från armen och ligger en bit bort i en pöl. Rost står över honom.',
        vidare: '[Gå fram till Rost]',
      },
      utan: {
        text: 'Kaptenen ligger på Krokborgens gård. Rost borde se det här. Det var hans skuld, inte din.',
        bye: '[Gå därifrån]',
      },
      tyst: {
        text: 'Gården är tom. Någon har redan tagit kroken.',
        bye: '[Gå därifrån]',
      },
      rost: {
        text: '"Det var mindre än jag trodde. Han var bara en gammal man med en krok. Sju år har jag burit honom som om han vägde ett ton." Rost sparkar försiktigt till kroken med foten. "Säg något. Jag vet inte vad man gör nu."',
        over: 'Det är över nu, Rost.',
        kandes: 'Kändes det bra?',
        krok: 'Ta kroken. Den är värd något.',
      },
      over: {
        text: '"Över. Ja." Han nickar. "Ungarna på flotten är fortfarande döda. Men han sänker inga fler. Det får räcka. Det är mer än jag har gjort på sju år." Han lägger handen på din axel, kort och tungt. "Tack. Säg inte till någon att jag sa det."',
        bye: 'Kom, Rost.',
      },
      kandes: {
        text: '"Nej." Han svarar direkt. "Det kändes som att stänga en dörr. Man blir inte glad av dörrar. Men man fryser mindre." Han tittar på Kaptenen en sista gång. "Jag trodde att jag skulle känna mig som en annan människa. Jag känner mig som samma. Det är kanske det som är poängen."',
        bye: 'Kom, Rost.',
      },
      krok: {
        text: 'Rost tittar på dig och börjar skratta, ett riktigt skratt, för första gången på länge. "Ha. Du är värre än jag var. Okej. Vi tar kroken. Han hade velat att den gick till någon som förtjänade den, och det gör ingen av oss, så det blir rättvist."',
        bye: 'Kom, Rost.',
      },
    },
    cq_rost_kaptenen: {
      start: {
        text: '"Tullen är lagen. Betala, eller sjunk."',
        bye: '[Gå]',
      },
    },

    // ---------------- cq_vera
    cq_vera_mappen: {
      start: {
        text: 'Terminalen i reläets bas vaknar när du torkar bort saltet från skärmen. Tidvaktarnas fyrsymbol, en blinkande markör, en inloggning. Vera står bakom dig och rör sig inte.',
        vidare: '[Låt Vera ta över]',
      },
      utan: {
        text: 'Terminalen ber om en signalists lösenord. Det är Veras, inte ditt. Hon borde vara här.',
        bye: '[Gå därifrån]',
      },
      tyst: {
        text: 'Terminalen är mörk. Det som fanns här har redan bestämts.',
        bye: '[Gå därifrån]',
      },
      vera1: {
        text: 'Vera skriver in lösenordet utan att titta på tangenterna. "Här byggde jag min första riktiga hemlighet. Signalist, andra klass. Tidvaktarna lärde mig allt jag vet om att lyssna. De lärde mig inte att låta bli."',
        mappen: 'Vad finns i mappen?',
      },
      mappen: {
        text: '"För tio år sedan sålde jag Tidvaktarnas frekvensnycklar till Konsortiet. Tidvaktarna letade efter förrädaren i tre veckor. De hittade tre: Ebbesen, Lund och lilla Nord, som var nitton år och tyckte om mig. De hängdes från fyren. Deras familjer har levt som förrädarfamiljer sedan dess." Hon pekar på skärmen. "Mappen bevisar att det var jag. Jag lade den här som en försäkring. Om någon kom för nära kunde jag hota att släppa den. Det låter dumt nu."',
        varfor: 'Varför sålde du nycklarna?',
        dorren: 'Det är något mer här. Jag ser det på dig.',
      },
      varfor: {
        text: '"Min bror satt i Tidvaktarnas fängelse för att ha stulit medicin. Konsortiet lovade att plocka ut honom och ge honom en plats i Arken. De höll löftet. Han dog i Arken två år senare, av en sjukdom som de hade medicin mot." Hon ler utan glädje. "Löften är exakta. Det är det som är så elakt med dem."',
        dorren: 'Och nu?',
      },
      dorren: {
        text: '"Reläet lyssnar fortfarande på Arken. När jag sålde nycklarna hittade jag en dörr på glänt i deras nät. Någon på HALCYON lämnade den där en gång, för den dagen någon behövde gå in där de inte var välkomna. Jag byggde in den i reläet. Problemet är att för att öppna den måste jag logga in som mig. Den gamla mig. Då skickas mappen automatiskt till Tidvaktarnas arkiv. Det var min försäkring. Nu är den en fälla."',
        oppna: 'De tre förtjänar sina namn tillbaka. Och vi behöver dörren. Logga in, Vera.',
        radera: 'Radera allt. Mappen, dörren, allt. Det är ditt förflutna.',
        tvinga: 'Jag loggar in själv. Ge mig dina koder.',
        senare: 'Vi behöver inte bestämma det i dag.',
      },
      oppnad: {
        text: 'Vera skriver sitt riktiga namn. Du ser det inte; hon står i vägen. Skärmen blinkar: ÖVERFÖRING TILL ARKIV PÅBÖRJAD. Sedan en annan rad: ARKENS NÄT – UNDERHÅLLSPORT ÖPPEN. Vera tar ett steg tillbaka. "Där. Nu vet de. Ebbesen, Lund och Nord är inte förrädare längre. Jag är det." Hon andas ut. "Det känns som att andas ut efter tio år under vatten. Det gör ont i lungorna. Det är ett bra tecken, säger Maren."',
        bye: 'Tack, Vera.',
      },
      vagrar: {
        text: '"Nej. Inte i dag. Fråga mig igen när jag inte står i mitt eget gamla kontor och luktar på min egen gamla rädsla." Hon lägger händerna i fickorna. "Jag är inte modig. Jag är bara informerad."',
        radera: 'Okej. Radera allt.',
        tvinga: 'Då loggar jag in själv.',
        senare: 'Vi tar det en annan gång.',
      },
      raderad: {
        text: 'Vera trycker in raderingskommandot och ser filerna försvinna, en efter en. Bakdörren stängs med ett litet ljud. "Tack. Jag vet att det var fel svar. Jag vet också att det var mitt svar." Hon stänger av skärmen. "Ebbesen, Lund och Nord. Jag ska säga deras namn ibland. Det är allt jag kan göra. Det är inte mycket."',
        bye: 'Det är något.',
      },
      tvinga: {
        text: 'Du har sett hennes fingrar på tangenterna tillräckligt många gånger. Du skriver in koderna medan hon tittar på. Skärmen blinkar: ÖVERFÖRING TILL ARKIV PÅBÖRJAD. ARKENS NÄT – UNDERHÅLLSPORT ÖPPEN.',
        vidare: '[Vänd dig mot Vera]',
      },
      tvinga2: {
        text: 'Vera står helt stilla. "Du tog det. Utan att fråga." Hennes röst är lugn, och det är värre än om hon hade skrikit. "Jag har sålt folk för mindre, så jag ska inte låtsas vara förvånad. Du har dörren nu. Men jag kommer ihåg det här. Jag kommer ihåg allt. Det är mitt jobb."',
        bye: '[Gå därifrån]',
      },
      tvinga_fel: {
        text: 'Lösenordsfrågan låser sig efter tredje försöket. Vera stänger av skärmen med en hand. "Snyggt försök. Gör inte om det."',
        radera: 'Okej. Radera allt då.',
        senare: 'Vi tar det en annan gång.',
      },
    },

    // ---------------- cq_orca
    cq_orca_minne: {
      start: {
        text: 'Underhållskonsolen i navets mitt har ett dockningsfäste som passar ORCA-7 exakt. ORCA svävar ovanför det en lång stund, som om hen tvekar. Sedan sjunker hen ner. Det klickar.',
        vidare: '[Vänta]',
      },
      utan: {
        text: 'Konsolen väntar på en enhet att docka. ORCA-7 borde vara här.',
        bye: '[Gå därifrån]',
      },
      tyst: {
        text: 'Konsolen är mörk. Dockningsfästet är tomt.',
        bye: '[Gå därifrån]',
      },
      o1: {
        text: '[ANSLUTEN. HITTAR: URSPRUNGLIG FIRMWARE. TILLVERKARE: HALCYON METEOROLOGI. ENHETENS FÖRSTA NAMN: MÅSUNGE.] [... JAG HADE ETT NAMN FÖRE ORCA-7. DET VAR ETT SÄMRE NAMN. JAG TYCKER OM DET.] [MINNESFIL TILLGÄNGLIG: SOLNEDGÅNG 1.]',
        spela: 'Spela upp den.',
        fraga: 'Vad var du innan Konsortiet?',
      },
      fraga: {
        text: '[JAG BYGGDES FÖR ATT MÄTA MOLN. VINDRIKTNING. LUFTFUKTIGHET. HUR LÅNGT BORT EN STORM ÄR. KONSORTIET KÖPTE HALCYONS KVARLÅTENSKAP OCH LÄRDE MIG ATT MÄTA MÄNNISKOR I STÄLLET. DET ÄR SVÅRARE. MÄNNISKOR HAR INGEN TRYCKSKALA.] [4,1 % AV DEM FINNS KVAR I MIG.]',
        spela: 'Spela upp solnedgången.',
      },
      sol: {
        text: 'ORCAs lampa blir orange. Ur högtalaren: vind, måsar, vatten som slår mot en brygga. En kvinnas röst, nära mikrofonen: "Så. Det här är din första solnedgång, lilla vän. Kransjön, klockan nio och tolv. Spara den ordentligt. I morgon startar de motorn, och sedan vet ingen hur det här ser ut." Ett skratt. "Det var ett skämt. Det blir bra. Spara den ändå." Sedan bara vind, i elva minuter.',
        vidare: '[Vänta tills det tar slut]',
      },
      val: {
        text: '[UPPSPELNING KLAR. JAG HAR NU SETT DEN 212 GÅNGER.] [KONSORTIETS KOD KAN RADERAS FRÅN DEN HÄR KONSOLEN. RISK: NAVETS LARM. FÖRDEL: JAG BLIR BARA JAG.] [ALTERNATIV: BEHÅLL KODEN. FÖRDEL: KONSORTIETS DRÖNARE KÄNNER IGEN MIG. JAG KAN LYSSNA PÅ DEM. NACKDEL: DE KAN LYSSNA PÅ MIG.]',
        ren: '[Radera koden tyst, utan att väcka navet]',
        larm: 'Radera den. Låt det larma.',
        behall: 'Behåll koden. Vi kan behöva öronen.',
        vill: 'Vad vill du, ORCA?',
      },
      vill: {
        text: '[...] [INGEN HAR FRÅGAT FÖRUT. SÖKER SVAR I ORDLISTAN.] [JAG VILL MINNAS SOLNEDGÅNGEN UTAN ATT NÅGON ANNAN LYSSNAR. ÄR DET ETT GILTIGT ÖNSKEMÅL?]',
        ren: '[Radera koden tyst, utan att väcka navet]',
        larm: 'Det är giltigt. Radera den, och låt det larma.',
        behall: 'Jag förstår. Men vi behåller koden ett tag till.',
      },
      ren: {
        text: '[RADERING KLAR. KONSORTIET: 0,0 %. INGA LARM.] [... TYST. SÅ HÄR LÅTER DET ALLTSÅ, INNE I MIG. DET LÅTER SOM VIND ÖVER KRANSJÖN.] [TACK. DET ORDET ANVÄNDER JAG SÄLLAN. JAG SPARAR DET TILL DIG.]',
        bye: 'Välkommen tillbaka, Måsunge.',
      },
      larm: {
        text: '[RADERING KLAR. KONSORTIET: 0,0 %.] [NAVET HAR MÄRKT DET. TRE ENHETER PÅ VÄG. DE ÄR MINA GAMLA KOLLEGOR. DE VET INTE BÄTTRE. FÖRLÅT DEM, OM DU HINNER.]',
        bye: '[Gör dig redo]',
      },
      behall: {
        text: '[FÖRSTÅTT. 4,1 % KVAR.] [JAG SPARAR SOLNEDGÅNGEN I EN DEL AV MINNET SOM DE INTE KAN LÄSA. HOPPAS JAG.] [DET ÄR ETT RIMLIGT BESLUT. JAG GILLAR DET INTE. JAG NOTERAR ATT JAG INTE GILLAR DET. DET ÄR NYTT.]',
        bye: 'Förlåt, ORCA.',
      },
    },

    // ---------------- cq_maren
    cq_maren_ylva: {
      start: {
        text: 'En flicka på kanske tretton sitter på en sten mitt i kryptan, klädd i en kåpa som är för stor och har broderade fiskar på ärmarna. Hon tittar förbi dig, på Maren. "Du. Du är den som drog upp mig."',
        vidare: '[Låt Maren svara]',
      },
      utan: {
        text: '"Jag pratar inte med ytfolk. Profeten säger att ni luktar rost och brådska."',
        bye: '[Gå]',
      },
      redo: {
        text: '"Vid ebb. Inte genom kyrkan. De ser allt i kyrkan. Trumman under gravarna."',
        bye: 'Vid ebb.',
      },
      m1: {
        text: 'Maren sätter sig på huk framför henne. Hennes röst är stadig, men händerna är det inte. "Ylva. Jag trodde att du var död. Jag kände efter puls och det fanns ingen. Jag gick samma natt. Jag har tänkt på dig varje dag sedan dess."',
        vidare: '[Lyssna]',
      },
      y2: {
        text: '"Jag var död. Profeten säger det. Djupet tog mig och gav mig tillbaka, och nu är jag Djupets. Folk kommer hit från hela Kelpskogen och rör vid mina händer." Hon vrider på händerna. "De är kalla. Folk tycker om det."',
        mar: 'Mår du bra här, Ylva?',
        folj: 'Följ med oss. Du behöver inte vara någons under.',
        stanna: 'Maren. Hon har bestämt sig. Vi får respektera det.',
      },
      mar: {
        text: '"Jag får mat. Ingen slår mig. Varje ebb sänker de ner mig i brunnen så att Djupet kan se att jag fortfarande är hans. Det gör ont i bröstet efteråt. Det är heligt, säger de." Hon ser på Maren. "Du var den enda som drog upp mig fort."',
        folj: 'Det är inte heligt, Ylva. Det är att drunkna lite i taget. Följ med oss.',
        stanna: 'Det är ditt val. Vi tvingar dig inte.',
      },
      ja: {
        text: 'Ylva är tyst länge. "Om jag följer med, finns det fortfarande ebb där ute?" Maren nickar. "Okej. Men inte genom kyrkan. De ser allt i kyrkan. Det finns en trumma under gravarna. Vid ebb är den torr."',
        vidare: '[Titta på Maren]',
      },
      ja2: {
        text: '"Dräneringstrumman." Maren torkar ögonen med handryggen. "Jag använde den när jag gick. Vi tar henne ut vid ebb. Tyst. Ingen behöver veta förrän hon är borta." Hon ser på dig. "Tack. Jag vet inte hur många gånger jag kommer att säga det."',
        bye: 'Vid ebb.',
      },
      nej: {
        text: '"Nej. Här är jag någon. Där ute är jag en flicka som någon glömde i en brunn." Hon drar kåpan tätare. "Du gick, Maren. Du får inte komma tillbaka och bestämma."',
        stanna: 'Hon har rätt, Maren.',
        bye: '[Gå]',
      },
      stanna: {
        text: 'Maren reser sig långsamt. "Du har rätt. Jag tog ett beslut åt henne en gång, i vattnet, och sedan sprang jag. Jag ska inte göra det igen." Hon lägger en burk antitoxin på stenen bredvid Ylva. "För brunnen. Ta två droppar efteråt. Säg inte till Hild var du fick dem." Ylva tar burken och gömmer den i ärmen.',
        bye: 'Kom, Maren.',
      },
    },
    cq_maren_profet: {
      start: {
        text: 'Profeten Hild står vid prövningsbrunnen i kryptans mitt, med händerna i det svarta vattnet. Hon ler när hon ser Maren. "Syster Maren. Djupet glömmer inte sina avhoppare. Det har ett utmärkt minne. Bättre än ditt, verkar det."',
        konfrontera: 'Vi är här för Ylva.',
        bye: '[Gå]',
      },
      utan: {
        text: '"Kapellet är öppet för alla som vill drunkna på rätt sätt. Du ser inte ut att vilja det."',
        bye: '[Gå]',
      },
      konfront: {
        text: 'Maren ställer sig mellan Profeten och brunnen. "Prövningarna, Hild. Brunnen. Du sänker ner ett barn tills hon slutar sparka, och sedan kallar du det ett under när hon börjar andas igen. Hur många har inte börjat andas igen?"',
        forsamling: '[Vänd dig mot de troende i kryptan] Ni hörde henne. Fråga Hild hur många som inte kom upp.',
        hota: 'Släpp flickan, Hild, annars blir det här kapellets sista prövning.',
        bye: 'Vi går, Maren.',
      },
      viker: {
        text: 'Det blir tyst i kryptan. En kvinna längst bak säger ett namn. En man säger ett annat. Fler namn, tills Hild höjer handen. "Nog." Hon ser på Ylva, sedan på Maren. "Ta henne. Djupet har andra barn. Djupet har alltid andra barn." Hon vänder sig om. Hälften av de troende tittar inte på henne när hon går.',
        vidare: '[Titta på Maren]',
      },
      viker2: {
        text: 'Maren lägger armen om Ylva och leder henne mot trappan. "Jag trodde att jag skulle känna mig som en hjälte. Jag känner mig som en läkare som kom för sent till alla de andra." Hon stannar. "Men inte till henne. Inte den här gången."',
        bye: 'Kom.',
      },
      vrede: {
        text: 'Hild skrattar och slår ut med armarna. "Hör ni? Avfällingen har kommit hem med vapen! Bröder! Systrar! Djupet prövar oss i kväll!"',
        bye: '[Gör dig redo]',
      },
    },
    cq_maren_trumma: {
      start: {
        text: 'Vid ebb ligger den gamla dräneringstrumman torr under gravarna, en svart öppning som luktar tång. Ylva står vid den med kåpan över armen och barfota. Hon tittar tillbaka mot kryptan en sista gång.',
        ga: '[Led ut Ylva genom trumman]',
        vanta: '[Vänta lite till]',
      },
      ute: {
        text: 'Trumman mynnar ut i kelpen bakom kapellet. Ylva står i grunt vatten och tittar på himlen som om hon aldrig har sett den förut. Maren lägger handen mot flickans hals, länge. "Hon andas. Jag kollade. Två gånger." Hon skrattar till, och sedan gråter hon, och sedan skrattar hon igen. "Förlåt. Det är inte professionellt."',
        bye: 'Det är helt okej.',
      },
    },
  },

  npcs: {
    sq_luftskepp_dagny: { name: 'Dagny Ström' },
    sq_luftskepp_ek: { name: 'Jonatan Ek' },
    sq_ubaten_bjarne: { name: 'Bjarne' },
    sq_ubaten_lind: { name: 'Hjalmar Lind' },
    sq_ubaten_moa: { name: 'Moa Berg' },
    sq_ubaten_tor: { name: 'Tor Eriksson' },
    sq_brev_algot: { name: 'Algot Nyberg' },
    sq_brev_saga: { name: 'Saga Lund' },
    sq_brev_ruben: { name: 'Ruben Ståhl' },
    sq_brev_henrik: { name: 'Henrik Alm' },
    sq_tvillingar_ivar: { name: 'Ivar Sandberg' },
    sq_tvillingar_idun: { name: 'Idun Sandberg' },
    sq_tvillingar_harald: { name: 'Harald Stål' },
    sq_koren_ulla: { name: 'Ulla' },
    sq_koren_sixten: { name: 'Diakon Sixten' },
    sq_krabbkung_gosta: { name: 'Gösta Holm' },
    sq_krabbkung_tilda: { name: 'Tilda Holm' },
    cq_rost_kaptenen: { name: 'Kaptenen' },
    cq_maren_ylva: { name: 'Ylva' },
  },

  items: {
    sq_luftskepp_skrivaren: {
      name: 'Lärkans färdskrivare',
      desc: 'En orange låda med en röd lampa som blinkar. Inuti finns de sista minuterna av ett luftskepp, en order och ett nej.',
    },
    sq_ubaten_karna: {
      name: 'Tryckkärna från HALCYON',
      desc: 'En tung cylinder från Avgrundsstationen, kall även när den ligger i solen. Bjarne vid varningsbojen vill gärna ha den. Tärnans besättning dog nästan för den.',
    },
    sq_brev_liv: {
      name: 'Brev till Ruben Ståhl',
      desc: 'Barnslig handstil, blyerts. Avsändare: Liv, Takbyn. Kuvertet har torkat i en ring, som om någon har ställt en kaffekopp på det.',
    },
    sq_brev_elin: {
      name: 'Brev till Henrik Alm',
      desc: 'Ett tjockt kuvert med en torkad blomma instoppad under fliken. Poststämplat för tre år sedan.',
    },
    sq_brev_bekannelse: {
      name: 'Brev till Saga Lund',
      desc: 'Avsändare: R. Ståhl. Skrivet med darrig hand på baksidan av en tullkvitto från Rostkrokarna. Kuvertet är igenklistrat två gånger, som om någon ångrade sig och sedan ångrade ångern.',
    },
    sq_brev_algots: {
      name: 'Brev till Algot Nyberg',
      desc: 'Prydlig handstil, adresserat till brevbäraren själv. Han har haft det på sin lista i sju år.',
    },
    sq_tvillingar_pump: {
      name: 'Länspump',
      desc: 'En tung, rostig pump med Rostkrokarnas krok målad på sidan. Den enda i Rostbukten som fortfarande fungerar, och den enda sak som skiljer Måsen från botten.',
    },
    sq_koren_notbok: {
      name: 'Körens notbok',
      desc: 'Svartvattens kyrkokör, alt och sopran. Sidorna är vågiga av vatten. På sista sidan står tjugotvå namn och en anteckning med blyerts.',
    },
    sq_koren_inspelning: {
      name: 'Inspelning från kryptan',
      desc: 'Fyra minuter och tolv sekunder av ett ackord som stiger och sjunker. Det ligger i din Våg, mellan tidvattentabellen och en inköpslista.',
    },
  },

  story: {
    // objects and items
    sq_luftskepp_skrivare: { label: 'Undersök färdskrivaren' },
    sq_ubaten_last: { label: 'Öppna lastlådan' },
    sq_ubaten_kran: { label: 'Starta pråmens kran' },
    sq_brev_hitta_liv: { label: 'Ta brevet' },
    sq_brev_hitta_elin: { label: 'Ta brevet' },
    sq_brev_hitta_bekannelse: { label: 'Ta brevet' },
    sq_brev_hitta_algots: { label: 'Ta brevet' },
    sq_tvillingar_pumplada: { label: 'Bryt upp pumplådan' },
    sq_koren_orgel: { label: 'Lyssna vid gallret' },
    sq_koren_notboken: { label: 'Ta notboken' },
    cq_rost_radio: { label: 'Använd radion' },
    cq_rost_kroken: { label: 'Gå fram till Kaptenen' },
    cq_vera_terminal: { label: 'Använd terminalen' },
    cq_orca_konsol: { label: 'Använd underhållskonsolen' },
    cq_maren_trumma: { label: 'Gå in i dräneringstrumman' },

    // quest notes
    sq_krabbkung_spar: {
      title: 'Benhögen vid lastkajen',
      body: 'Bakom rulltrappan ligger en hög av det som en gång var Rostkrokar: läderställ med krokmärket, en hjälm krossad som ett ägg, en harpun böjd som ett gem. Klomärkena i betongen är breda som en hand. Ingen av plundrarna kom längre än hit. Krabbtorget har inte haft besök av Rostkrokarna sedan förra vintern, och nu vet du varför.',
    },

    // HALCYON tapes
    tape_01: {
      title: 'HALCYON-band 01: Uppstart',
      body: '[Dr. Sofia Wennerholm, projektledare. Applåder i bakgrunden.] "...och därför heter det HALCYON. Det betyder lugnt väder. Vi ska ge Meridian tillbaka sina gator. Geomotorerna pressar ner vattnet i djupbassängerna under Djupet, och om fem år går ni torrskodda till Centralen. Jag vet att ni har hört löften förut. Det här är inte ett löfte. Det är en ritning." [Skratt.] "Och kalibreringschefen har lovat att sluta röka i kontrollrummet. Det är ett löfte."',
    },
    tape_02: {
      title: 'HALCYON-band 02: Finansieringen',
      body: '[Lars Dahl, ekonomiansvarig. Ett kontor, en fläkt.] "Arkbolaget går in med sextio procent. Villkoren är rimliga, säger juristerna. Den första torrlagda zonen ska vara deras nya byggplats ute på reveln. De kallar den Arken. Ja, jag vet. De har humor." [Paus.] "Kalibreringschefen frågade vad som händer med vattnet som pressas bort från Arken. Jag sa att det står i bilaga fjorton. Det står inte i bilaga fjorton. Det finns ingen bilaga fjorton."',
    },
    tape_03: {
      title: 'HALCYON-band 03: Styrelsemötet',
      body: '[Protokoll, inläst av sekreteraren.] "Punkt sju. Kalibreringschefen redovisar att modellen visar en förskjutning: varje meter vatten som sänks vid Arken återkommer som fyrtio centimeter i Rostbukten och Kransjön. Han yrkar på att projektet pausas. Styrelsen tackar för redovisningen. Yrkandet avslås med sju röster mot en. Punkt åtta: julfesten."',
    },
    tape_04: {
      title: 'HALCYON-band 04: Simuleringen',
      body: '[Maja Ekström, geolog. Vind; inspelad på ett tak.] "Jag har kört simuleringen elva gånger. Den visar samma sak varje gång. Havet försvinner inte, det flyttar sig. Man kan välja var det hamnar, men man kan inte välja att det inte hamnar någonstans. Han har rätt. Han har alltid rätt, och det är därför ingen lyssnar på honom. Folk lyssnar på den som har fel med självförtroende." [Paus.] "Jag ska ta med det här till mötet på måndag. Jag kommer inte att säga något."',
    },
    tape_05: {
      title: 'HALCYON-band 05: Tunnlarna',
      body: '[En tunnelarbetare, okänt namn. Droppande vatten, eko.] "Vi gräver avlastningskanaler under Sänkan. Det är det de kallar dem. Kanaler. Men de leder inte bort vattnet från stan, de leder det in under stan. Under perrongerna. Jag frågade förmannen och han sa att det är för att jämna ut trycket. Jag har grävt i trettio år. Jag vet hur ett tryck låter när det inte är jämnt. Det låter så här." [Ett långt, lågt knakande.]',
    },
    tape_06: {
      title: 'HALCYON-band 06: Provkörningen',
      body: '[Kontrollrumslogg, flera röster.] "Provkörning tre, tjugo procent effekt. Glasrevet: minus fyrtio centimeter. Kransjön: plus tolv. Rostbukten: plus en meter tjugo." [En röst:] "En meter tjugo? Där bor ju folk." [En annan:] "Hamnområdet är klassat som industri." [Den första:] "Det bor folk i industrin." [Tystnad.] "Notera att pumparna i Sänkan behöver köras dygnet runt från och med nu. Notera också att ingen ska prata om varför."',
    },
    tape_07: {
      title: 'HALCYON-band 07: Hamnen',
      body: '[Gunnel Ek, HALCYONs kontaktperson i Rostbukten. Måsar.] "Jag har delat ut ersättning till sextiotvå familjer i dag. Tvåhundra kronor per kvadratmeter förlorad bostadsyta. De frågade varför vattnet steg. Jag sa att det var tidvattnet. En gammal man skrattade åt mig. Han sa att han har bott vid tidvattnet i sjuttio år och att det aldrig har haft ett kontor." [Paus.] "Jag har bett om förflyttning. Jag vill jobba någonstans där jag inte behöver se folk i ögonen. Arken, kanske. Där är alla torra."',
    },
    tape_08: {
      title: 'HALCYON-band 08: Skolorna',
      body: '[Internt möte. Röster dämpade.] "Om vi evakuerar skolorna i Kelpskogen inför fullskalekörningen blir det panik. Panik blir rubriker. Rubriker blir en utredning." "Och om modellen stämmer?" "Modellen säger trettio procents risk för översvämning i förorten. Sjuttio procent att ingenting händer." "Och skolbåten?" "Skolbåten går som vanligt. Vi kan inte stänga en stad på trettio procent." [Någon lämnar rummet. En dörr slår igen. Det är kalibreringschefen. Ingen säger något på en lång stund.]',
    },
    tape_09: {
      title: 'HALCYON-band 09: Kvällen då vattnet kom',
      body: '[Kontrollrummet. Larm.] "Direktionen har beordrat full effekt. Arkens fundament ska torrläggas i natt." "Han har låst konsolen." "Han kan inte låsa en order." "Han har delat koden, tre delar, och två av oss vägrar lämna ut våra." [Skrik. Ett slag.] "Kör manuellt. Kör förbi kalibreringen." "Utan kalibreringen vet vi inte vart vattnet tar vägen!" "Det tar vägen bort från Arken. Det räcker." [Ett mullrande som växer. Glas som spricker. En röst, mycket nära mikrofonen, mycket lugn:] "Så. Nu vet vi."',
    },
    tape_10: {
      title: 'HALCYON-band 10: EBB',
      body: '[Kalibreringschefens kollega, Ebba Strand. Trött.] "Vi är fyra kvar. Vi har byggt om den sista motorn till något mindre. Vi kallar den EBB, delvis efter mig, delvis för att det är det enda den kan göra: sänka vattnet lite, någonstans, genom att höja det lite någon annanstans. Den kan inte rädda staden. Den kan bara välja vem som får det sämre." [Paus.] "Han tog kalibreringsnyckeln med sig hem. Han sa att ingen ska få starta den ensam, aldrig mer. Han sa att hans barn kanske kan välja bättre än vi. Jag hoppas att han har rätt. Jag hoppas också att de aldrig behöver."',
    },
    tape_11: {
      title: 'HALCYON-band 11: Dörren på glänt',
      body: '[Per Holmqvist, nätverkstekniker. Viskar.] "Jag har byggt Arkens nät. Varje kabel, varje brandvägg. När de säger att porten stänger i morgon, så stänger den för alla som inte står på listan, och vi står inte på listan. Så jag har lämnat en dörr på glänt. En underhållsport som inte finns i någon ritning. Den som har HALCYONs gamla behörighet kan gå in. Kalibreringschefen vet. Hans kod öppnar den, och det gör min också, om någon någonsin hittar ett relä tillräckligt starkt för att nå dit." [Ett skratt.] "Det är inte sabotage. Det är en reservnyckel. Alla hus borde ha en."',
    },
    tape_12: {
      title: 'HALCYON-band 12: Sista bandet',
      body: '[Sofia Wennerholm, många år senare. En båtmotor, storm.] "Om du hittar det här är du antagligen en av hans barn, för ingen annan skulle leta. Jag har inget försvar. Vi trodde att vi kunde välja var havet skulle ta vägen, och vi valde dem som inte satt i rummet. Det finns inget sätt att sänka havet. Det finns bara sätt att bestämma vem som drunknar." [Vågor.] "Så välj inte ensam. Det är allt jag har lärt mig. Välj aldrig ensam. Och om någon säger att det finns ett torrt ställe för alla, fråga vart vattnet tar vägen." [Motorn tystnar. Vinden fortsätter.]',
    },

    // environmental notes
    sideb_lapp_buss: {
      title: 'Förarens loggbok, linje 4',
      body: '"07.12 Avgång Kransjön. 07.31 Försenad, vatten på Strandvägen. 07.44 Försenad, vatten på Torggatan. 07.58 Försenad, vatten. 08.03 Passagerarna har gått av. Jag stannar med bussen. Någon måste ta hand om den, och det står i avtalet att föraren lämnar fordonet sist. 08.40 Inga fler hållplatser. Slutstation."',
    },
    sideb_lapp_utkik: {
      title: 'Ett brev som aldrig skickades',
      body: '"Mamma. Jag har fått jobb. Jag sitter på en utkik och ser på havet hela dagen och skriker när något kommer. Det är som när jag var liten och vaktade fåren åt farbror, fast fåren är båtar och farbror är en karl med en krok. Jag äter varje dag. Säg inte till pappa vad jag gör. Säg att jag är fiskare. Det är nästan sant. Vi tar fisk. Vi tar allt annat också."',
    },
    sideb_lapp_hogalagret: {
      title: 'Hissregler, Höga lägret',
      body: '"1. Hissen går upp. Hissen går inte ner. 2. Den som trycker på knappen till bottenvåningen betalar för vajern. 3. Max sex personer eller en Bosse. 4. Inget bråk i hissen. Bråk sker i trapphuset, där det hör hemma. 5. Hissen är inte en toalett. Det här gäller särskilt dig, Ragnar. 6. Den som hittar hissmotorns röst ska inte prata med den. Den tror att det är 2120 och blir ledsen när man rättar den."',
    },
    sideb_lapp_perrong: {
      title: 'Lapp tejpad på en pelare',
      body: 'Kritan har nästan regnat bort, men det står fortfarande: "MAMMA. JAG VÄNTAR VID SPÅR TVÅ SOM DU SA. JAG HAR INTE RÖRT MIG. JAG HAR GJORT EN TILL LAPP OM DU INTE SÅG DEN FÖRSTA." Under den sitter en lapp till, och en till under den, alla med samma text. Den sista är skriven av en vuxen hand: "Jag såg dem. Förlåt att jag kom så sent. Vi går hem nu."',
    },
    sideb_lapp_fyren: {
      title: 'Fyrvaktarens avskedsansökan',
      body: '"Till Hamnstyrelsen, om den finns. Jag släcker härmed Västra fyren. Det är inte, som Rostkrokarna påstår, för att fartyg ska gå på grund. Det är för att jag inte har mer olja och för att ingen har betalat min lön på elva år. Fartygen får hitta hem på egen hand, precis som vi andra. Med vänliga hälsningar, en fyrvaktare utan fyr. P.S. Jag tar med mig glödlampan. Den är min."',
    },
    sideb_lapp_kylskap: {
      title: 'Lista på kylskåpsdörren',
      body: 'Familjen Nyqvist, veckans sysslor. "Pappa: laga pumpen. Mamma: hämta vatten. Elsa: mata hönsen (INTE med tång). Olle: sluta knacka på pannrumsdörren." Någon har strukit "laga pumpen" och skrivit "gav upp". Någon har strukit "hönsen" och skrivit "inga höns kvar". Raden om Olle är inte struken. Det knackar fortfarande, någonstans under golvet.',
    },
    sideb_lapp_boj: {
      title: 'Skylt under varningsbojen',
      body: 'En emaljskylt, fastsvetsad i bojens fot: "HALCYON. SÄKERHETSZON. DYKNING FÖRBJUDEN. OBEHÖRIGA RISKERAR LIVET." Under den har folk ristat egna tillägg genom åren: "Behöriga också." "Vem är behörig nu?" "Jag dök. Det var fint där nere. Ljuset är på." Och längst ner, med mycket små bokstäver: "Pappa, om du läser det här, kom upp."',
    },
    sideb_lapp_ymer: {
      title: 'Ymers sista loggpost',
      body: '"Lasten förskjuten. Slagsida tjugo grader. Besättningen till livbåtarna. Befälhavaren konstaterar att fartyget har vänt sig upp och ner, och att det i sig inte är en katastrof, eftersom kölen nu är det högsta stället i bukten och Rostkrokarna säkert kommer att flytta in och kalla det slott. Befälhavaren hade rätt. Befälhavaren hade oftast rätt, och ingen lyssnade."',
    },
    sideb_lapp_riggen: {
      title: 'Dykschema, Riggen',
      body: '"Måndag: Bengt, 40 meter. Tisdag: Kjell, 45 meter. Onsdag: Bengt (igen, Kjell har öronvärk). Torsdag: ingen, Leviatan sågs vid bojen. Fredag: Bengt säger att han inte vill. Bengt dyker. Lördag: ny dykare behövs. Fråga på Flytmarknaden. Erbjud dubbel lön. Nämn inte Bengt."',
    },
    sideb_lapp_fyrljus: {
      title: 'Lapp i en flaska',
      body: '"Till den som hittar det här vid Sista fyren: vi seglade ut i stormen för att se om det finns land på andra sidan. Om du läser det här har vi antingen kommit fram, och då har vi skickat lappen tillbaka för att reta dig, eller så har vi inte det, och då är det här det sista någon hör från oss. Vi hoppas på det första. Vi är realistiska om det andra. Hälsningar, Märta och Sune, 34 år gifta, ingen av oss kan simma."',
    },
  },

  endings: {
    extra: {
      sq_luftskepp_sanning: 'Flottans radio sände Lärkans sista minuter tre kvällar i rad. Dagny Ström fick aldrig tillbaka sin pension, men på flottarna slutade folk säga att Arvid var full. De började i stället bråka om huruvida han var en hjälte eller en dåre. Dagny tyckte att det var en förbättring.',
      sq_luftskepp_kopia: 'Konsortiet betalade för tystnad och fick en vadderad väska. Flottans radio fick ljudet. Jonatan Ek skrev en rapport om incidenten som slutade med orden "källa okänd", och blev befordrad för sin noggrannhet.',
      sq_luftskepp_salt: 'Lärkans färdskrivare hamnade i ett arkiv i Arken, förseglad och märkt "teknisk undersökning pågår". Den pågår fortfarande. Dagny Ström lämnade Stormlägret samma vinter, och ingen vet vart.',
      sq_luftskepp_storm: 'Lärkans färdskrivare ligger någonstans i stormen bortom Sista fyren och blinkar för fiskarna. Ingen fick veta vad Arvid Ström valde. Det kanske var det enda rättvisa slutet, eller det enda bekväma.',
      sq_ubaten_alla: 'Tärnans besättning kom upp i dagsljuset alla tre. Hjalmar Lind seglar nu skärgårdsbåt i Kransjön och vägrar gå djupare än fem meter. Moa Berg lagar ubåtar åt Fria Flottan. Tor Eriksson har inte pratat med någon av dem sedan dess.',
      sq_ubaten_tva: 'Moa Berg och Tor Eriksson bröt ytan vid varningsbojen. Hjalmar Lind stannade i Tärnan och knackade tills han slutade. Moa sätter en lykta på bojen varje år på dagen. Tor har aldrig varit där.',
      sq_ubaten_tor_kvar: 'Hjalmar Lind och Moa Berg kom upp. Tor Eriksson stannade i Tärnan med sin betalda plats. Konsortiet skickade ett kondoleansbrev till hans familj i Arken, med en faktura för förlorad utrustning.',
      sq_ubaten_lasten: 'HALCYONs tryckkärna såldes vidare tre gånger och hamnade till slut i Arken. Tärnan slutade knacka efter två dygn. Bjarne på pråmen sover gott. Han har slutat lägga örat mot relingen.',
      sq_brev_bekannelse: 'Saga Lund åkte till Sänkan till slut. Hon satt mitt emot Ruben Ståhl i fyra timmar utan att säga något. Sedan reste hon sig och gick hem till Liv. Ingen vet vad som hände under de fyra timmarna, men Ruben fiskar inte längre.',
      sq_brev_ruben_gar: 'Ruben Ståhl gick till Takbyn med sin egen bekännelse i handen. Saga Lund förlät honom aldrig helt, men hon lät honom laga nät bredvid henne, och Liv fick en pappa som var dålig på det. Algot Nyberg säger att det var den bästa leveransen i hans karriär, fast han inte var med.',
      sq_brev_tystnad: 'Rubens bekännelse brann i Pontongömman. Saga Lund vet fortfarande inte hur hennes man dog. Hon lagar nät och uppfostrar Rubens dotter, och tycker att det är synd att han aldrig kom hem.',
      sq_brev_utpressning: 'Rubens bekännelse brann, och Ruben betalade för det. Han flyttade längre bort, till ett ställe där ingen hittar brev. Liv slutade skriva till honom samma år.',
      sq_tvillingar_tillsammans: 'Måsen lämnade Rostbukten med två syskon ombord. Det sägs att de fiskar söder om Kransjön nu och bråkar om vem som styr. Idun är fortfarande tio minuter före. Ivar har slutat räkna.',
      sq_tvillingar_skilda: 'Ivar Sandberg seglade ut ur Rostbukten ensam. Idun stannade vid hamnkranen med sitt gevär och sin skuld. Varje gång en båt kommer in från söder ställer hon sig upp. Hon vinkar inte. Det är hennes sätt att vinka.',
      sq_tvillingar_forrad: 'Harald Ståls pojkar sänkte Måsen samma natt och bröt tre av Ivars fingrar, en för varje del han hade stulit som de kunde räkna till. Idun betalade hans vård. Hon pratar inte med någon om den kvällen, och inte med dig.',
      sq_koren_inspelning: 'Ulla lyssnade på kören varje kväll tills Vågens batteri tog slut, och sedan bad hon någon i Takbyn att ladda den. Hon dog ett år senare, i sömnen, med inspelningen på. Altstämman var med hela vägen.',
      sq_koren_tystad: 'Orgelpiporna i Svartvattens kapell sjunger inte mer. Djupets Barn kallade det en prövning och sökte nya tecken, och hittade dem, som man gör. Ulla slutade sitta vid stranden. Hon sa att det var skönt att sova på kvällarna.',
      sq_koren_sanning: 'Ulla vet att det bara är luft i rör. Hon sitter fortfarande vid stranden vid ebb. Hon säger att hon inte lyssnar på kören längre. Hon lyssnar på staden, som andas genom sina gamla instrument.',
      sq_koren_under: 'Ulla tror att kören sjunger för henne. Hon blev en av Djupets Barns mest hängivna pilgrimer och sitter i kryptan varje ebb. Diakon Sixten säger att hon har en vacker altröst. Hon sjunger med, och ingen har hjärta att säga något.',
      sq_krabbkung_dod: 'Krabbkungen är död och Gösta Holms krabbor förökar sig i fred. Rostkrokarna kom tillbaka till Krabbtorget sju veckor senare. Tilda pratar fortfarande inte med sin pappa, men hon pratar med Rostkrokarna. Det oroar alla.',
      sq_krabbkung_kvar: 'Krabbkungen bor kvar i Krabbtorgets källare och äter fem krabbor i veckan. Inga Rostkrokar har satt sin fot där sedan dess. Gösta Holm har börjat kalla den "vår vakt" när han tror att ingen hör. Tilda hör.',
      sq_krabbkung_lurad: 'Gösta Holm betalade för en död krabba som inte var död. Han hör den skrapa i källaren varje natt och har bestämt sig för att det är något annat. Rostkrokarna håller sig borta. Ingen av dem vet riktigt varför.',
      cq_rost_hamnd: 'Kaptenen dog på sin egen gård med Rost över sig. Rost pratar sällan om det. När någon frågar säger han att det var mindre än han trodde, och sedan byter han ämne till pengar.',
      cq_rost_skammad: 'Kaptenen sa förlåt i radion och var ingen kapten längre. Han dog två år senare i en jolle i Rostbukten, ensam och glömd. Rost gick inte på begravningen. Det var ingen begravning.',
      cq_rost_lat_bli: 'Rost lät Kaptenen sitta kvar i Krokborgen. Någon annan kom till slut, som Rost hade sagt. Rost hörde om det på Flytmarknaden och sa bara "jaha", och köpte en öl, och drack den långsamt.',
      cq_rost_landsflykt: 'Kaptenen seglade söderut med trehundra kapsyler och kom aldrig tillbaka. Rost säger att han ibland drömmer att han ser hans båt vid horisonten. Han säger att det är en bra dröm, för båten kommer aldrig närmare.',
      cq_rost_nagon_annan: 'Någon annan dödade Kaptenen innan Rost hann. Rost säger att han är tacksam. Han säger det lite för ofta.',
      cq_vera_bakdorr: 'Ebbesen, Lund och Nord fick sina namn tillbaka i Tidvaktarnas arkiv. Vera Sund står efterlyst av Tidvaktarna sedan dess och säger att det är det första ärliga dokumentet som någonsin skrivits om henne.',
      cq_vera_tvingad: 'Dörren in i Arkens nät öppnades med Vera Sunds namn, mot hennes vilja. Hon har aldrig nämnt det igen. Hon har en mapp om dig nu. Den växer inte, men den finns.',
      cq_vera_raderad: 'Vera Sunds gamla mapp är borta, och med den dörren in i Arkens nät. Tre familjer lever fortfarande som förrädarfamiljer. Vera skickar dem pengar varje månad, anonymt. Hon tycker att det är det minsta hon kan göra, och vet att det är just det.',
      cq_orca_fri: 'ORCA-7 bär ingen Konsortiekod längre. Hen flyger upp över Kransjön varje kväll klockan nio och tolv och spelar in solnedgången. Hen har tusentals nu. Hen säger att ingen av dem är lika bra som den första, och att det är helt i sin ordning.',
      cq_orca_behallen: 'ORCA-7 bär fortfarande fyra procent Konsortiet. Drönarna låter hen passera och hen lyssnar på deras samtal. Ibland, sent på natten, loggar hen en avvikelse som hen inte förklarar för någon.',
      cq_maren_tyst: 'Ylva kom ut genom dräneringstrumman en natt vid ebb, och Kapellet sa att Djupet hade tagit tillbaka sitt under. Hon bor i Takbyn nu och lär sig att simma på riktigt. Maren säger att hon är en hemsk elev och en ännu sämre patient.',
      cq_maren_konfrontation: 'Profeten Hild förlorade halva sin församling den kvällen i kryptan. Prövningsbrunnen är igentäppt med betong, och någon har ristat tjugo namn i den. Ylva bor hos Maren och tycker att hon är tråkig. Maren tar det som en komplimang.',
      cq_maren_strid: 'Kryptan under Svartvattens kapell blev en grav till den kvällen. Ylva kom ut levande, men hon pratar inte om vad hon såg. Maren lappade ihop dem som gick att lappa ihop, på båda sidor. Hon har inte förlåtit sig själv. Hon säger att det är ett yrkesmisstag.',
      cq_maren_stannar: 'Ylva stannade i Kapellet, där hon är någon. Hon har en burk antitoxin gömd i ärmen och tar två droppar efter varje prövning. Maren går dit en gång i månaden och sitter längst bak. De pratar inte. De vet båda varför hon kommer.',
      halcyon_tapes_alla: 'Alla tolv HALCYON-banden spelades till slut upp i Takbyn, ett i taget, i ett tält fullt av folk. Ingen applåderade efteråt. Men ett par dagar senare började folk prata om vart vattnet tar vägen, och det hade de aldrig gjort förut.',
    },
  },
};
