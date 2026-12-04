/** Texts for story module 'settlements' (src/data/story/settlements.ts). */
export const text = {
  quests: {
    st_pontonen: {
      title: 'Brolagets ponton',
      desc: 'Edvin Lod är den siste i brolaget som lagade motorvägsbron när vattnet kom. Han bor kvar på arbetspontonen som gick på grund på bron, och väntar på besiktningen. Krabborna väntar på honom.',
      s10: 'Fria Flottan har satt upp ett anslag i Takbyn: Edvin på Pontonen vill låna ut däcket till den som rensar det. Pontonen ligger på den dränkta bron mellan Kransjön och Sänkan.',
      s20: 'Krabborna har flyttat in i pontonens tomma tankar. Antingen dödar jag dem, eller så får jag igång den gamla länspumpen och spolar ut dem.',
      s30: 'Det är tyst under däcket. Edvin vill prata innan han lämnar ifrån sig något.',
      done: 'Pontonen hör till Fria Flottan nu. Bron hör fortfarande till Edvin, i den mån en bro under vatten hör till någon.',
      obj: {
        edvin: 'Prata med Edvin på Pontonen',
        krabbor: 'Döda krabborna under pontonen',
        pump: 'Starta länspumpen',
        rensat: 'Rensa pontonens tankar från krabbor',
        overtag: 'Prata med Edvin om pontonen',
      },
    },
    st_sigrid: {
      title: 'Andrestyrmannens fartyg',
      desc: 'Agnes Brand var andrestyrman på tankfartyget Sigrid den dagen hamnen stängdes. Nu ligger Sigrid för ankar väster om Rostbukten, och en båtsman från Rostkrokarna har gjort däcket till sitt.',
      s10: 'Båtsman Lasse Kätting och tre av hans pojkar håller Sigrid. Agnes säger att Lasse är girig, feg och bokför allt. Någon av de tre sakerna borde gå att använda.',
      s20: 'Lasse valde att slåss. Hans besättning kommer upp ur lastluckorna.',
      s30: 'Sigrid är fri. Agnes är på väg ombord och vill bestämma vad som ska hända med oljan i tankarna.',
      done: 'Sigrid har en ny besättning. Den är inte särskilt sjövan, men den är inte Rostkrokar.',
      obj: {
        bok: 'Leta igenom Lasses saker vid bryggan',
        lasse: 'Gör dig av med Lasse Kätting',
        besattning: 'Besegra Lasses besättning',
        agnes: 'Prata med Agnes ombord på Sigrid',
      },
    },
    st_vattentornet: {
      title: 'Havets öga',
      desc: 'Gamla vattentornet i Kelpskogen rymmer sexhundra kubikmeter regnvatten, det renaste i förorten. Djupets Barn har tagit tornets topp och kallar tanken Havets öga. Doris Ek, som skötte vattenverket, vill ha det tillbaka.',
      s10: 'En grupp ur Djupets Barn, ledd av Syster Vendela, döper sina konvertiter i tanken. Doris säger att det är regnvatten och inget annat. Vendela säger något annat. Någon av dem måste flytta på sig.',
      s20: 'Vendela har bestämt att havet ska få dem som stör. Hennes församling väntar på taket.',
      s30: 'Tornets topp är fri. Doris vill bestämma vad som ska hända med vattnet.',
      done: 'Vattentornet är en bosättning nu. Det är fortfarande det högsta i Kelpskogen, och det läcker fortfarande inte.',
      obj: {
        prov: 'Läs Doris provprotokoll vid tornets fot',
        vendela: 'Få Syster Vendela att lämna tornet',
        barn: 'Besegra Vendelas församling',
        doris: 'Prata med Doris om vattnet',
      },
    },
    st_observationsdacket: {
      title: 'Utsiktsnod 4',
      desc: 'Uppe på Glasrevets högsta torn ligger ett gammalt utsiktsdäck, och på det en sensormast som ser hela Meridian. Konsortiets vaktmästare Teodor Wahl har skött den ensam i två år. Arken har slutat svara.',
      s10: 'Teodor sköter masten och kontrollerar tornens vakter. Han kan övertalas, hans terminal kan hackas, eller så kan jag göra det på det dumma sättet.',
      s20: 'Teodor slog larm. Drönarna och tornet på däcket är aktiverade.',
      s30: 'Däcket är fritt. Kvar är masten och allt den har sett. Konsolen står vid mastens fot.',
      done: 'Observationsdäcket hör till Fria Flottan. Utsikten är densamma. Det är vem som tittar som har ändrats.',
      obj: {
        logg: 'Läs Teodors driftlogg',
        teodor: 'Gör upp med Teodor Wahl',
        vakt: 'Slå ut däckets drönare och vakttorn',
        konsol: 'Bestäm vad som ska hända med mastens arkiv',
      },
    },
  },
  dlg: {
    // ------------------------------------------------ st_pontonen
    st_pontonen_edvin: {
      start: {
        text: 'Besiktningen? Äntligen! Jag har protokollet klart sedan ... nej. Du är inte besiktningen. Besiktningen har slips. Du har tång i håret.',
        vem: 'Vem väntar du på?',
        bye: 'Jag ska inte störa.',
      },
      intro: {
        text: 'Edvin Lod, brolaget, skiftbas. Vi lagade bron här när vattnet kom. Vi blev klara, kan du tänka dig, och då var bron redan under. Nu väntar jag på att någon ska komma och godkänna arbetet. Men det har flyttat in krabbor i tankarna, och de klickar hela nätterna. Rensa dem, så får Fria Flottan låna däcket. Det är för stort för en gammal karl, och för tyst.',
        ja: 'Jag tar hand om krabborna.',
        varfor: 'Varför lånar du ut den?',
        nej: 'Inte i dag.',
      },
      varfor: {
        text: 'Jag lånar inte ut den. Den är brolagets. Men brolaget, det är jag, och jag har bestämt att Flottan får vara här tills besiktningen kommer. Då får de flytta. Det står i protokollet. Jag skrev det i går.',
        ja: 'Då rensar jag tankarna.',
        nej: 'Jag kommer tillbaka.',
      },
      ja: {
        text: 'De bor i de nedre tankarna och kommer upp på bron vid ebb. Antingen slår du ihjäl dem, eller så får du igång länspumpen vid bodan och spolar ut dem. Pumpen har inte gått sedan sextiotalet. Inte för att den är trasig. För att ingen har bett den snällt.',
        ok: 'Jag ska vara snäll.',
      },
      vantar: { text: 'Jag hör dem fortfarande. Klick, klick. Som en klocka som inte vet vad den räknar.', bye: 'Jag är på väg.' },
      rapport: {
        text: 'Tyst. För första gången på ett halvår. Jag sov middag i dag, med hela öronen. Nå. Flottan får däcket, som jag lovade. Men en sak. När besiktningen kommer, säger du till dem att jag väntade? Att jag inte gav upp?',
        lova: 'Jag lovar. De ska få veta.',
        sanning: 'Edvin. Det kommer ingen besiktning. Det finns ingen kvar som kan komma.',
        kopa: 'Jag köper pontonen i stället. Hundra kapsyler, så slipper du hålla reda på den.',
      },
      r_vantar: {
        text: 'Bra. Då vet de var de ska börja. Jag sätter mig på bron vid ebb, som vanligt. Någon måste ju visa dem var bultarna sitter.',
        ok: 'Vi ses vid ebb.',
      },
      r_sanning: {
        text: 'Nej. Nej, det har jag väl vetat. Man vet sådant, man vill bara inte säga det högt i närheten av bron. Det har alltid varit en lyhörd bro. Då ror jag bort till andra brofästet och tittar. Jag har aldrig sett var den slutar. Däcket är ert. Ta hand om det.',
        ok: 'Lycka till, Edvin.',
      },
      r_arg: {
        text: 'Du låter precis som förmannen. Han sa också att det var lönlöst, och sedan drunknade han, och jag fick rätt. Ta däcket. Jag sitter kvar på bron och väntar ändå, om det inte gör dig något.',
        ok: 'Det gör mig ingenting.',
      },
      r_kopt: {
        text: 'Hundra? Det är mer än brolaget betalade mig på ett år. Pontonen är er. Jag lägger undan kapsylerna till besiktningsavgiften. Den har säkert gått upp.',
        ok: 'Säkert.',
      },
      after: { text: 'Däcket är ert. Bron är fortfarande min. Det står i protokollet.', bye: 'Ha det bra, Edvin.' },
    },
    st_pontonen_pump: {
      start: {
        text: 'Länspumpen sitter i en plåtlåda vid bodan. En elmotor full av salt, en handvev, och en ventil med en lapp: BARLAST – RÖR EJ. Någon har ritat en krabba under texten.',
        laga: '[Rensa kontakterna och starta motorn]',
        vev: '[Veva igång den för hand]',
        bye: '[Låt den vara]',
      },
      lagad: {
        text: 'Motorn hostar, rosslar och går. Havsvatten forsar in i de nedre tankarna. En stund senare kryper krabborna ut ur en lucka i skrovet, en efter en, och simmar iväg med sårad min. Pumpen stannar av sig själv. Den har gjort sitt.',
        ok: '[Fortsätt]',
      },
      vevad: {
        text: 'Veven sitter fast, sedan sitter den mindre fast, sedan går den. Efter fyrahundra varv och en sträckt rygg rinner vattnet in i tankarna. Krabborna lämnar pontonen i en lång, förolämpad rad.',
        ok: '[Fortsätt]',
      },
      trasig: {
        text: 'Pumpen ger ifrån sig ett ljud som en ledsen säl och sedan ingenting mer. Under däcket klickar det. Det låter som om krabborna skrattar.',
        ok: '[Gå därifrån]',
      },
    },
    // ------------------------------------------------ st_sigrid
    st_sigrid_agnes: {
      start: {
        text: 'Ser du fotot? Tankfartyget Sigrid, sommaren innan hamnen stängdes. Jag var andrestyrman. Han längst till vänster var kapten. Han ligger i Rostbukten nu. Fartyget också, fast det flyter.',
        mer: 'Vad hände med fartyget?',
        bye: 'Fint foto.',
      },
      mer: {
        text: 'Rostkrokarna tog det. En båtsman som heter Lasse Kätting sitter på däcket med tre pojkar och tar tull av allt som passerar. Sigrid har ett däck stort som ett torg och tankar som håller vatten ute. Fria Flottan behöver precis ett sådant ställe. Hjälp mig ta tillbaka henne.',
        ja: 'Jag tar mig ut till Sigrid.',
        betalt: 'Vad får jag för det?',
        nej: 'Rostkrokar är inte mitt problem.',
      },
      betalt: {
        text: 'Kapsyler har jag inga. Jag har ett fartyg, eller nästan. Om du tar tillbaka det har Flottan en bosättning till, och du har ett ställe att sova på där ingen stjäl dina stövlar. Det är mer än de flesta i Meridian kan säga.',
        ja: 'Det får räcka. Jag åker.',
        nej: 'Stövlar har jag redan.',
      },
      ja: {
        text: 'Lasse är girig, feg och skriver upp allt han tar. Han håller räkenskaper för att Kaptenen ska få sin andel. Jag misstänker att Kaptenen inte får hela sin andel. Leta efter hans bok. Eller ge honom pengar. Eller slå honom. Jag är inte kräsen.',
        ok: 'Jag ska se vad som fungerar.',
      },
      vantar: { text: 'Är hon fri än? Nej. Då väntar jag. Jag är bra på det. Det är en del av att vara andrestyrman.', bye: 'Snart.' },
      rapport: {
        text: 'Lasse rodde iväg mot Rostbukten, säger de på marknaden. Utan pojkarna och utan sin värdighet. Sigrid är vår. Nu till det svåra. Tankarna är halvfulla med tjockolja. Fyrtiotusen liter. Det är en förmögenhet, eller en vinter med el. Du har förtjänat att få bestämma.',
        behall: 'Oljan stannar. Den håller bosättningarnas generatorer igång.',
        salj: 'Sälj den till Vera Sund. Bosättningen behöver kapsyler.',
        arken: 'Konsortiet betalar bäst. Det gör de alltid.',
      },
      rapport_strid: {
        text: 'Det luktar krut på däcket och någon har blött på mitt fotogenförråd. Men Sigrid är vår. Nu till det svåra. Tankarna är halvfulla med tjockolja. Fyrtiotusen liter. Det är en förmögenhet, eller en vinter med el. Du har förtjänat att få bestämma.',
        behall: 'Oljan stannar. Den håller bosättningarnas generatorer igång.',
        salj: 'Sälj den till Vera Sund. Bosättningen behöver kapsyler.',
        arken: 'Konsortiet betalar bäst. Det gör de alltid.',
      },
      r_behall: {
        text: 'Det hade kaptenen sagt också. Han var dålig på affärer och bra på vintrar. Välkommen ombord. Sigrid är Flottans nu, och Flottan är, gud hjälpe oss, din.',
        ok: 'Välkommen hem, Agnes.',
      },
      r_salt: {
        text: 'Vera tar hälften i provision och kallar det vänskapspris. Resten räcker till plank, spik och en ny ankarkätting. Här är din del. Sigrid är Flottans nu.',
        ok: 'Bra affär.',
      },
      r_arken: {
        text: 'Konsortiet. De som stängde hamnen. Ja. De betalar bra, det har du rätt i. De betalar alltid bra för det som andra behöver. Här, dina kapsyler. Sigrid är Flottans. Oljan är deras. Jag hoppas att den brinner fint.',
        ok: 'Det gör den säkert.',
      },
      after: { text: 'Sigrid ligger stilla. Det har hon alltid varit bra på. Det är vi andra som måste lära oss.', bye: 'Lugna vatten, Agnes.' },
    },
    st_sigrid_lasse: {
      start: {
        text: 'Vem skickar dig? Nej, låt mig gissa. Agnes. Hon tror fortfarande att hon äger det här fartyget. Hon äger ett foto. Jag äger ett fartyg. Ser du skillnaden?',
        prata: 'Vi kan väl prata om saken.',
        strid: 'Ni har en minut på er att lämna fartyget.',
        bye: 'Jag bara tittade.',
      },
      fram: {
        text: 'Rostkrokarnas tanker. Simma vidare, eller betala hamnavgift. Vi tar kapsyler, båtar och, i nödfall, njurar.',
        bye: 'Jag simmar vidare.',
      },
      forhandla: {
        text: 'Prata kostar inget. Det är det enda som inte gör det här ute. Nå?',
        muta: 'Tvåhundra kapsyler för att ni ror härifrån. I kväll.',
        bok: 'Jag har läst din lilla bok. Kaptenen får visst en tredjedel av oljan du säljer. Inte hälften.',
        hota: 'Jag har sänkt större båtar än din. Ta pojkarna och gå.',
        bye: 'Jag återkommer.',
      },
      mutad: {
        text: 'Tvåhundra. Hmm. Fartyget luktar olja ändå, och pojkarna är sjösjuka. Avgjort. Vi är borta innan tidvattnet vänder. Hälsa Agnes att hon kan behålla fotot.',
        ok: 'Trevlig resa.',
      },
      utpressad: {
        text: 'Var fick du ... Det där är privata anteckningar. Personliga. Kaptenen skulle inte förstå dem. Kaptenen förstår bara en sorts räkning. Okej. Vi sticker. Boken får du behålla. Jag har en kopia i huvudet, och den ser bättre ut.',
        ok: 'Klokt, Lasse.',
      },
      skramd: {
        text: 'Du ser ut som någon som menar det. Det är den värsta sortens folk. Pojkar! Upp ur lastrummet. Vi byter fartyg.',
        ok: 'Rätt beslut.',
      },
      strid: {
        text: 'Lasse ler, sätter två fingrar i munnen och visslar. Luckorna i däcket slås upp.',
        ok: '[Gör dig redo]',
      },
    },
    // ------------------------------------------------ st_vattentornet
    st_vattentornet_doris: {
      start: {
        text: 'Titta inte så på mig. Jag är inte galen, jag bor bara i en båt under ett vattentorn. Det är en skillnad, även om den är liten.',
        mer: 'Varför bor du här?',
        bye: 'Jag ska inte störa.',
      },
      mer: {
        text: 'Doris Ek. Jag skötte vattenverket i fyrtio år. Där uppe finns sexhundra kubikmeter regnvatten, det renaste i hela Kelpskogen. Jag har vaktat det sedan vattnet kom. Men för en månad sedan kom Djupets Barn. Nu står deras Syster Vendela på taket och doppar folk i min tank och kallar den Havets öga. Hjälp mig få tillbaka tornet, så får Flottan bo där. Bara de lovar att inte doppa någon.',
        ja: 'Jag pratar med Vendela.',
        varfor: 'Varför bryr du dig så mycket om ett torn?',
        nej: 'Inte min strid.',
      },
      varfor: {
        text: 'Jag renoverade det 2151. Nytt membran, nya ventiler, och en hiss som ingen ville betala för. Det är det enda jag har byggt som fortfarande gör det det ska. Allt annat i Meridian har slutat fungera. Det där tornet har aldrig läckt en droppe.',
        ja: 'Då ska det få fortsätta. Jag går upp.',
        nej: 'Det klarar sig nog utan mig.',
      },
      ja: {
        text: 'Hissen går fortfarande, jag har smort den. Vendela lyssnar inte på mig, men hon kanske lyssnar på någon som inte luktar dieselolja. Mitt provprotokoll ligger här på bryggan. Läs det, så förstår du vad hon har i tanken.',
        ok: 'Jag läser det.',
      },
      vantar: { text: 'De sjunger där uppe igen. Det ekar i tanken. Det låter som när kranen stod och droppade i köket hemma.', bye: 'Jag är på väg.' },
      rapport: {
        text: 'Vendela har gått. Församlingen också. Jag gick upp och tittade i tanken i morse. Den är full och klar, som den alltid har varit. Flottan får tornet. Men vattnet, det måste vi bestämma om.',
        kran: 'Sätt en kran vid tornets fot. Alla i Kelpskogen får tappa.',
        las: 'Lås luckan. Vattnet är bosättningens.',
      },
      rapport_delat: {
        text: 'Vendela står kvar och ber i gryningen. Jag har bestämt mig för att inte se det. Församlingen har flyttat ner till kapellet, och tornet är Flottans. Men vattnet, det måste vi bestämma om.',
        kran: 'Sätt en kran vid tornets fot. Alla i Kelpskogen får tappa.',
        las: 'Lås luckan. Vattnet är bosättningens.',
      },
      rapport_strid: {
        text: 'Det låg folk på taket. Jag drog upp dem i hissen, en i taget. Jag sa inget. Det fanns inget att säga. Tornet är Flottans. Men vattnet, det måste vi bestämma om.',
        kran: 'Sätt en kran vid tornets fot. Alla i Kelpskogen får tappa.',
        las: 'Lås luckan. Vattnet är bosättningens.',
      },
      r_kran: {
        text: 'Det var det jag hoppades att du skulle säga. Det var därför vi byggde det. Jag sätter upp kranen i morgon. Och en skylt: Drick. Doppa inte.',
        ok: 'Bra skylt.',
      },
      r_last: {
        text: 'Ja. Ja, det är väl förståndigt. Folk stjäl annars. Här, ta det här för besväret, det är mina sista kapsyler. Jag har inget annat att lägga dem på. Det var så det började förra gången också, med ett lås.',
        ok: 'Det är bäst så.',
      },
      after: { text: 'Tornet läcker inte. Det är det enda i Meridian man kan säga det om.', bye: 'Ta hand om dig, Doris.' },
    },
    st_vattentornet_vendela: {
      start: {
        text: 'Du står på Havets öga. Ta av dig skorna. Havet ser allt härifrån, och det ser att du har smutsiga skor.',
        prata: 'Jag vill prata om tornet.',
        strid: 'Ni lämnar tornet. Nu.',
        bye: 'Förlåt. Jag går.',
      },
      framling: {
        text: 'Havet har inte kallat dig hit. Gå ner med hissen innan det gör det.',
        bye: 'Jag går.',
      },
      forhandla: {
        text: 'Tanken är stilla. Den sjunker aldrig. Det är ett tecken. Havet har öppnat ett öga mitt i förorten och tittar på oss. Vi döper våra nya i det. Vad har du att säga om det?',
        prov: 'Doris provprotokoll: det är regnvatten. Inte ett gram salt. Ert öga är en regntunna.',
        dela: 'Ni kan be här i gryningen. Resten av dagen är det ett vattentorn för de levande.',
        strid: 'Jag säger att ni ska gå.',
        bye: 'Inget just nu.',
      },
      hadelse: {
        text: 'Du talar som en som aldrig har hört havet andas. Gå, innan jag ber församlingen att visa dig hur det låter.',
        strid: 'Låt dem försöka.',
        bye: 'Jag går. För den här gången.',
      },
      tro: {
        text: '"Regnvatten. Regn. Från himlen, inte från djupet." Hon tystnar länge. "Då har vi döpt dem i ingenting." Hon tar sin stav och går mot hissen utan att se sig om. Församlingen följer efter, en efter en, med blöta fötter.',
        ok: '[Låt dem gå]',
      },
      delat: {
        text: 'I gryningen. Havet är tålmodigt, det kan vänta till gryningen. Vi tar ner våra flaggor och bor i kapellet. Men i gryningen står jag här, och då ska ingen sätta upp tvätt.',
        ok: 'Ingen tvätt i gryningen.',
      },
      strid: {
        text: 'Vendela lyfter armarna. Församlingen reser sig ur ringen kring tanken och kommer emot dig, tyst, med blanka ögon.',
        ok: '[Gör dig redo]',
      },
      delat_efter: {
        text: 'Gryningen är min. Resten av dagen är din. Havet har inget emot avtal, så länge de hålls.',
        bye: 'Vi håller det.',
      },
    },
    // ------------------------------------------------ st_observationsdacket
    st_observationsdacket_teodor: {
      start: {
        text: 'Obehörig på däck. Det här är Konsortiets Utsiktsnod 4. Vänligen ... ursäkta. Jag har inte sagt det högt på länge. Du är den första människan här uppe på sjuhundratrettioen dagar.',
        vem: 'Vem är du?',
        bye: 'Jag ska gå.',
      },
      vem: {
        text: 'Teodor Wahl, vaktmästare, nivå tre. Jag sköter masten. Den ser hela Meridian, varje tak och varje båt, och skickar allt till Arken. Arken har inte svarat på två år. Försörjningsdrönaren kom inte. Jag har levt på duvor och tålamod. Duvorna tog slut först.',
        ja: 'Det här däcket skulle passa Fria Flottan bättre.',
        ung: 'Kan jag hjälpa dig?',
        bye: 'Lycka till med duvorna.',
      },
      for_tidigt: {
        text: 'Hjälpa? Du ser ut som någon som inte har överlevt särskilt länge ännu. Kom tillbaka när du har det. Masten och jag går ingenstans.',
        bye: 'Jag kommer tillbaka.',
      },
      forhandla: {
        text: 'Däcket är Konsortiets egendom. Tornen skjuter allt som inte bär en bricka, och den enda brickan är min. Jag har ett kontrakt. Jag vet inte längre med vem.',
        overtala: 'Arken har glömt dig, Teodor. Flottan glömmer inte sina egna. Stäng av tornen och bo kvar hos oss.',
        hacka: '[Koppla in dig i hans terminal och skriv om ägarskapet]',
        hota: 'Ge mig brickan, annars kastar jag dig över räcket.',
        bye: 'Jag tänker på saken.',
      },
      vagrar: {
        text: 'Nej. Om jag ger upp nu var de två åren meningslösa. Jag föredrar att de var meningslösa på grund av Arken, inte på grund av mig.',
        hacka: '[Koppla in dig i hans terminal och skriv om ägarskapet]',
        hota: 'Då gör vi det på mitt sätt.',
        bye: 'Jag återkommer.',
      },
      overtalad: {
        text: 'Han står tyst en lång stund och tittar ut över staden. Sedan tar han av sig brickan och lägger den i din hand. "Stäng av tornen själv. Jag vill inte vara den som gör det. Jag stannar, om ni har en säng. Jag kan peka ut alla tak i Meridian. Det måste väl vara till nytta för något."',
        ok: 'Det är det. Välkommen.',
      },
      hackad: {
        text: 'Terminalen piper och byter färg. Tornen vänder sig mot dig, tvekar och vänder sig bort. Teodor stirrar på skärmen. "Två år. Och du gjorde det på fyra minuter." Han packar en väska och går mot hissen. "Den har jag i alla fall rätt att åka i."',
        ok: '[Låt honom gå]',
      },
      larm: {
        text: 'Teodor slår handflatan i en röd knapp och kastar sig in i sin glasbur. "Förlåt! Det står i kontraktet!" Över masten lyfter drönarna.',
        ok: '[Gör dig redo]',
      },
      gomd: { text: 'Jag är inte här. Jag är ett skåp. Prata med drönarna.', bye: '[Lämna honom]' },
      efter: { text: 'Konsolen vid masten är din. Allt den har sett finns där. Gör något klokt med det. Jag gjorde det aldrig.', bye: 'Jag ska titta.' },
      after: { text: 'Kikarna kostar fortfarande en krona. Jag har lagat myntinkastet. Du kan använda en kapsyl, om du lovar att inte säga något.', bye: 'Jag säger ingenting.' },
      after_kvar: {
        text: 'Jag tittar fortfarande ut genom kikarna varje morgon. Skillnaden är att jag gör det för vår skull nu. Det är konstigt hur mycket bättre utsikten blev.',
        bye: 'Bra att du stannade, Teodor.',
      },
    },
    st_observationsdacket_konsol: {
      start: {
        text: 'Konsolen vaknar. Sju års bilder av Meridian: varje tak, varje båt, varje eld. Arkivet är sorterat efter datum. En mapp är märkt FAMILJEFLOTTE, KRANSJÖN. Den sista bilden visar din flotte, natten då drönarna kom. Någon har ringat in Ilse med rött.',
        radera: '[Radera arkivet och klipp länken till Arken]',
        salj: '[Kopiera arkivet till Vera Sund]',
        behall: '[Låt masten gå, men skicka bilderna till Flottan i stället]',
        bye: '[Vänta]',
      },
      raderad: {
        text: 'Mapparna försvinner en efter en. Den sista som går är din. Länken till Arken bryts med ett litet, tyst klick. Det är det enda ljudet. Meridian är osynlig igen, åtminstone härifrån.',
        ok: '[Fortsätt]',
      },
      salt: {
        text: 'Vera svarar inom en minut. Hon säger att hon redan har det mesta. Hon betalar ändå. Det är så hon vet att hon har resten.',
        ok: '[Fortsätt]',
      },
      behallen: {
        text: 'Du vänder antennen mot Takbyn. Masten tittar som förut, men nu ser Fria Flottan räderna komma innan de kommer. Arken kommer att märka att bilderna slutat. Låt dem märka det.',
        ok: '[Fortsätt]',
      },
    },
  },
  npcs: {
    st_pontonen_edvin: { name: 'Edvin Lod' },
    st_sigrid_agnes: { name: 'Agnes Brand' },
    st_sigrid_lasse: { name: 'Lasse Kätting' },
    st_vattentornet_doris: { name: 'Doris Ek' },
    st_vattentornet_vendela: { name: 'Syster Vendela' },
    st_observationsdacket_teodor: { name: 'Teodor Wahl' },
  },
  items: {},
  story: {
    st_pontonen_anslag: {
      title: 'Anslag: Pontonen',
      body: 'Fria Flottan söker folk med vapen eller tålamod. Edvin Lod på arbetspontonen vid gamla motorvägsbron, öster om Kransjön, lånar ut sitt däck till den som rensar det från krabbor. Han säger att det är tillfälligt, tills besiktningen kommer. Fråga inte om besiktningen. /H. Varg',
    },
    st_pontonen_protokoll: {
      title: 'Besiktningsprotokoll',
      body: 'Brolaget, etapp 4. Lagning av brofäste och räcken: utförd. Kontroll av bultar: utförd. Kontroll av bultar: utförd. Kontroll av bultar: utförd. Därefter samma rad, en per dag, i sex år. Längst ner, med en annan penna: Vatten vid mittspannet. Utförd.',
    },
    st_pontonen_pump: { label: 'Undersök länspumpen' },
    st_sigrid_bok: {
      title: 'Lasses räkenskapsbok',
      body: 'Tull, vecka 31: tolv fat olja, tre båtar, en symaskin. Till Kaptenen: fyra fat. Till mig: åtta fat och symaskinen. Kommentar i marginalen: Kaptenen räknar inte. Kaptenen har aldrig räknat. Under det, i en darrigare handstil: Kaptenen räknade.',
    },
    st_vattentornet_prov: {
      title: 'Doris provprotokoll',
      body: 'Vattentornet, tank 1. Salthalt: 0,0. Bakterier: inga. Färg: klar. Lukt: ingen, förutom stearin, sedan de där började tända ljus. Kommentar: det är regnvatten. Det har alltid varit regnvatten. Nivån sjunker inte eftersom jag fyller på från taket varje natt. Det är inget mirakel. Det är jag.',
    },
    st_observationsdacket_anrop: {
      title: 'Ett anrop i radion',
      body: 'Utsiktsnod 4 till Arken. Försörjningsdrönaren uteblev. Dag sjuhundratrettioen. Jag upprepar: försörjningsdrönaren uteblev. Masten är i drift. Vaktmästaren är i drift. Ber om bekräftelse. Ber om bekräftelse. Ber om ... bara någon. Slut.',
    },
    st_observationsdacket_logg: {
      title: 'Teodors driftlogg',
      body: 'Dag 412: Lagade mastens kylning med en kastrull. Dag 530: Pratade med duvorna. Dag 600: Duvorna har slutat komma. Jag tror att de förstod. Dag 702: Om Arken svarar ska jag säga att allt har gått bra. Dag 731: Någon är på väg upp med hissen. Jag har kammat mig.',
    },
    st_observationsdacket_konsol: { label: 'Använd mastens konsol' },
  },
};
