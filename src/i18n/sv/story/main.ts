/** Texts for story module 'main' (src/data/story/main.ts) and the five endings (src/data/endings.ts). */
export const text = {
  quests: {
    mq03_sankan: {
      title: 'Spåret i Sänkan',
      desc: 'Transportdrönaren som tog Ilse dök ner mot Sänkans tunnelbana. Om den störtade där finns spåret kvar.',
      s10: 'Hedda såg drönaren dyka mot Sänkans gamla tunnelbanestation. Nedgångarna går bara att nå vid ebb – vid flod står tunnlarna fulla till taket. Ta dig till stationen.',
      s20: 'Stationen andas med tidvattnet. Gå ner i tunnelbanan vid ebb och leta efter drönarvraket. Rostkrokar har hörts i tunnlarna. Någon kan ha kommit dit före mig.',
      done: 'Drönarkärnan ligger i väskan, varm och krypterad. Ilse var inte kvar i vraket. Kärnan måste läsas, och alla säger samma sak: det finns bara en som läser allt. Vera Sund, på tankern Solvik mellan Kransjön och Sänkan.',
      obj: {
        goto_station: 'Ta dig till Sänkans station',
        get_core: 'Ta drönarkärnan ur vraket i tunnelbanan (ebb)',
        kill_raiders: 'Driv bort Rostkrokarna vid vraket',
        read_order: 'Läs Konsortiets order vid vraket',
      },
    },
    mq04_vera: {
      title: 'Den som vet allt',
      desc: 'Vera Sund säljer det som inte syns från en oljetanker för ankar. Drönarkärnan är krypterad, och hon är den enda som kan läsa den.',
      s10: 'Tankern Solvik ligger för ankar mellan Kransjön och Sänkan. Vera Sund ska kunna läsa drönarkärnan. Hon gör ingenting gratis.',
      s20: 'Vera kan läsa kärnan – mot betalning. Tvåhundrafemtio kapsyler, en tjänst, eller ett argument som är bättre än hennes prislista.',
      s30: 'Veras pris: skruva fast hennes lyssnardosa på Konsortiets reläantenn i norra Kransjön. Masten bevakas av drönare. Vad dosan kommer att höra vill jag helst inte tänka på.',
      s40: 'Dosan sitter på masten och Vera lyssnar redan. Tillbaka till tankern.',
      done: 'Ilse överlevde kraschen och fördes till Arken med båt. Konsortiet behöver henne för att färdigställa något som heter EBB – HALCYONs geomotor. Svaren finns i HALCYONs labb på botten av Djupet, i pappas gamla sektion.',
      obj: {
        talk_vera: 'Prata med Vera Sund på tankern',
        read_core: 'Få Vera att läsa drönarkärnan',
        plant_bug: 'Skruva fast Veras lyssnardosa på Reläntennen',
        kill_mast: 'Slå ut drönarna vid masten',
        read_core_favour: 'Låt Vera läsa kärnan',
      },
    },
    mq05_halcyon: {
      title: 'Sanningen om EBB',
      desc: 'HALCYON – forskningsstationen på Djupets botten där pappa arbetade. Ljuset är på. Ingen svarar.',
      s10: 'HALCYON ligger på botten under varningsbojen i Djupet. Det är långt ner. Ta med syre, och helst en bättre dräkt.',
      s20: 'Jag är inne i HALCYON. Arkivet i sektion tre – pappas sektion – ska ha det Konsortiet inte vill att någon läser. Kontrollrummets terminal har en brygga mot Arkens nät, om jag hittar ett sätt förbi inloggningen.',
      done: 'EBB sänker inte havet. Den flyttar det. Pappa visste det och försökte stoppa dem. Nu har Konsortiet Ilse, och Ilse har koden. Jag måste in i Arken.',
      obj: {
        dive_halcyon: 'Dyk ner till HALCYON',
        read_archive: 'Lyssna på loggarna i arkivet',
        tape: 'Hitta pappas band',
        backdoor: 'Öppna nätbryggan mot Arken',
      },
    },
    mq06_arken: {
      title: 'Vägen in',
      desc: 'Arken har aldrig öppnat sin port för någon utifrån. Det finns flera sätt att ändra på det, och inget av dem är rent.',
      s10: 'Arken. Porten är stängd och piren bevakad. Vägar in: be en fraktion som litar på mig om hjälp via fältradion vid Arken, ta mig förbi portterminalen på kontrollpiren, dyka in under patrullbåtsvraket där vattenintaget ligger, eller skjuta mig igenom vakterna på piren. Har jag pappas bakdörr kanske terminalen känner igen den.',
      done: 'Jag är inne. Arkens korridorer är vita och tysta och luktar ingenting alls. Någonstans här finns Ilse.',
      obj: {
        access: 'Ta dig in i Arken',
        help: 'Be en fraktion om hjälp via fältradion',
        sneak: 'Dyk in genom intaget under patrullbåtsvraket',
        hack: 'Ta dig förbi portterminalen på kontrollpiren',
        force: 'Slå dig igenom vakterna på kontrollpiren',
      },
    },
    mq07_ilse: {
      title: 'Systern',
      desc: 'Ilse finns någonstans i Arkens kontrollstation. Konsortiet tog henne. Det är i alla fall vad jag har trott.',
      s10: 'Ilse ska finnas i kontrollstationen vid Arkens fot. Hitta henne.',
      done: 'Ilse följde med Konsortiet frivilligt. De lovade att skona Kransjön. Hon tror inte på det längre, men hon tänker inte gå förrän någon har bestämt vem som ska ha EBB. Den någon är tydligen jag.',
      obj: {
        find_ilse: 'Hitta Ilse i Arkens kontrollstation',
        contract: 'Läs papperet på Ilses ritbord',
      },
    },
    mq08_sidor: {
      title: 'Vems vatten?',
      desc: 'Fyra fraktioner, fyra svar på samma fråga: vem ska kontrollera EBB? Alla har lite rätt. Det är problemet.',
      s10: 'Ilse vill att jag väljer. Hedda Varg i Takbyn vill dela vattnet. Kommendören vid Sista fyren vill låsa in det. Direktören i Arken vill torrlägga det som går. Profeten i Svartvattens kapell vill att havet ska få som det vill. Den jag hjälper hela vägen får motorn.',
      done: 'Valet är gjort. Det kändes inte som ett val när jag gjorde det. Det kändes som att kliva ner i kallt vatten.',
      obj: {
        choose: 'Välj sida och fullfölj fraktionens åtagande',
        visit_flottan: 'Hedda Varg – Fria Flottan, Takbyn',
        visit_tidvakt: 'Kommendören – Tidvaktarna, Sista fyren',
        visit_konsortiet: 'Direktören – Konsortiet, Arken',
        visit_barn: 'Profeten – Djupets Barn, Svartvattens kapell',
      },
    },
    mq09_ebb: {
      title: 'EBB',
      desc: 'Motorn som flyttar havet. Nu ska den användas, och någon ska stå bredvid när det händer.',
      s10: 'Det är dags. Vägen till EBB beror på vem jag står med.',
      s20: 'Vägen går genom djupet. Något stort har vaknat vid varningsbojen ovanför HALCYON – något som har legat och vaktat motorns kylvatten länge. Det måste bort först.',
      s30: 'Vägen går genom Arken. Konsortiet har ställt ut sin stridsmek på kontrollpiren. Ta piren – kablarna därunder leder ner till motorn.',
      s40: 'Vägen är fri. EBB:s styrning sitter i Avgrundsstationen, HALCYONs djupare syster. Dyk dit.',
      s50: 'Avgrundsstationen. Motorn vilar bakom glaset och Ilse väntar vid konsolen. Prata med henne. Bestäm sedan vad EBB ska göra.',
      done: 'Motorn har fått sin instruktion. Det som händer nu kan inte göras ogjort.',
      obj: {
        route: 'Bestäm vägen till motorn',
        kill_leviathan: 'Döda Leviatan vid varningsbojen',
        kill_mech: 'Förstör Konsortiets stridsmek på kontrollpiren',
        dive_abyss: 'Dyk ner till Avgrundsstationen',
        talk_ilse: 'Prata med Ilse vid motorn',
        console: 'Ge EBB en sista instruktion',
      },
    },
    mq10_efter: {
      title: 'Efter vattnet',
      desc: 'Det som kom efter.',
      s10: 'Havet stiger och sjunker, som det alltid har gjort. Nu får vi se vad som blev kvar.',
      done: 'Tidvattnet vänder. Det gör det alltid.',
      obj: { epilogue: 'Se vad som blev kvar' },
    },
  },

  dlg: {
    mq03_vraket: {
      start: {
        text: 'Transportdrönaren ligger på spår två, vinklad som en död trut, med ena rotorn genom vindrutan på tåget som fortfarande väntar på avgångssignal. Lastluckan står öppen. Du bänder loss datakärnan ur buken. Den är varm och blinkar svagt, som ett hjärta som inte har förstått att det är dags att sluta.',
        log: 'Försök tömma flygloggen direkt i Vågen.',
        cabin: 'Undersök lastutrymmet.',
        leave: '[Stoppa kärnan i väskan och gå]',
      },
      log: {
        text: 'Vågen piper och suger åt sig ett fragment innan kärnan låser sig: KURS KRANSJÖN–ARKEN. NÖDLANDNING. LAST OMLASTAD. Resten är krypterat i lager på lager. Någon som är bättre på det här än du måste läsa resten. I Takbyn pratar de om en kvinna på tankern Solvik – Vera Sund. Hon läser allt.',
        leave: '[Gå]',
      },
      log_fail: {
        text: 'Kärnan fräser till och låser sig. Vågen visar ett felmeddelande som i stort sett betyder "nej". Det här behöver någon med bättre utrustning och sämre samvete. I Takbyn pratar de om en kvinna på tankern Solvik – Vera Sund. Hon läser allt.',
        leave: '[Gå]',
      },
      cabin: {
        text: 'I lastutrymmet: en filt, ett par ingenjörshandskar med Ilses initialer och en halvdrucken vattenflaska. Remmarna i sätet är inte avslitna. De är uppknäppta, prydligt, som om någon hjälpte henne ut. Du stoppar handskarna i fickan och vet inte riktigt vad du ska tänka.',
        leave: '[Gå]',
      },
    },
    mq05_arkiv: {
      start: {
        text: 'HALCYONs arkivkonsol, sektion tre. Skärmen har visat samma meny så länge att den syns även när den är avstängd. PERSONLIGA LOGGAR. EN ANVÄNDARE: ARVID. Mappen heter "Till barnen, om de frågar".',
        play: 'Spela upp loggarna.',
        leave: '[Inte än]',
      },
      log1: {
        text: '"HALCYON, sektion tre, logg fyra. Arvid här. Första provkörningen av EBB. Vi sänkte havsnivån i testbassängen med fyrtio centimeter på elva minuter. Lindqvist grät. Jag grät inte, men jag gick upp och tittade på havet länge, och jag tror att det tittade tillbaka. Vi ska torrlägga Meridian, kvarter för kvarter. Barnen ska få växa upp på en gata. En riktig gata, med trottoarkant."',
        next: '[Fortsätt]',
      },
      log2: {
        text: '"Logg trettioett. Vattnet måste ta vägen någonstans. Det har vi alltid vetat; det står i första kapitlet i varje lärobok. Vår modell säger att det sprids ut över hela bukten – en millimeter här, en millimeter där, ingen märker något. Direktionen gillar modellen. Jag gillar den också. Det är en mycket vacker modell."',
        next: '[Fortsätt]',
      },
      log3: {
        text: '"Logg femtioåtta. Modellen var fel. Vattnet sprids inte, det samlas. EBB trycker undan havet som en hand som trycker ner i en balja, och det stiger där handen inte är. Testkörning fyra torrlade Glasrevets södra kaj. Samma natt steg Kransjön med en meter och tjugo. Tre flottar sjönk. Direktionen kallar det lokala avvikelser. Jag kallar det Kransjön. Vi bor där."',
        next: '[Fortsätt]',
      },
      log4: {
        text: '"Logg sextioett. Direktionen vill köra fullskaligt. Arkens fundament ska torrläggas och avvikelserna ska kompenseras senare. Jag har vägrat. Jag har delat åtkomstkoden mellan tre av oss, så att ingen kan köra motorn ensam. Jag har också lämnat en dörr på glänt i Arkens nät, för den dagen någon behöver gå in där de inte är välkomna. Kontrollrummet. Barnen vet var de ska leta, om de lyssnar på sin pappa. Vilket de aldrig gör."',
        next: '[Fortsätt]',
      },
      truth: {
        text: 'Inspelningen tar slut. Lamporna surrar. Långt ovanför dig ligger Kransjön och flotten på fyrtio tomfat, och nu vet du varför vattnet steg den sommaren när du var liten och pappa slutade prata om jobbet. EBB sänker inte havet. Den flyttar det. Den som styr motorn bestämmer vem som drunknar.',
        sit: '[Sitt kvar en stund i tystnaden]',
        off: '[Stäng av arkivet]',
      },
    },
    mq05_bakdorr: {
      start: {
        text: 'Kontrollrummets terminal. Ett grönt fönster blinkar: NÄTBRYGGA HALCYON–ARKEN. STATUS: VILANDE. ANGE BEHÖRIGHET. Under tangentbordet har någon ristat ett litet hjärta med en skruvmejsel.',
        code: 'Skriv in mammas födelsedag, baklänges.',
        hack: 'Ta dig förbi inloggningen.',
        vera: 'Vera, kan du ta den här?',
        leave: '[Lämna terminalen]',
      },
      ok_code: {
        text: 'Siffrorna känns konstiga i fingrarna. Terminalen godkänner dem på en gång. BEHÖRIGHET: A., SEKTION TRE. BRYGGA ÖPPEN. En adress och en nyckel kopieras till din Våg – en bakdörr rakt in i Arkens nät, lämnad på glänt av en man som visste att någon skulle behöva den. Pappa planerade inte allt. Men han planerade det här.',
        leave: '[Lämna terminalen]',
      },
      ok_hack: {
        text: 'Det är gammal kod, skriven innan Konsortiet lärde sig att vara rädda. Du tar dig igenom på några minuter. BRYGGA ÖPPEN. En nyckel kopieras till din Våg: en bakdörr rakt in i Arkens nät. Någon har lämnat den olåst med flit. Du vet vem.',
        leave: '[Lämna terminalen]',
      },
      ok_vera: {
        text: 'Vera knuffar undan dig med höften. "Flytta på dig." Hennes fingrar rör sig som om hon spelar piano på en begravning. "Där. En bakdörr in i Arkens nät, och den har stått på glänt i elva år. Vet du vad den är värd? Nej. Jag tänker inte säga det heller. Den är din. Jag kommer att tänka på den varje natt."',
        leave: 'Tack, Vera.',
      },
      fail: {
        text: 'FELAKTIG BEHÖRIGHET. TERMINALEN LÅSES. Hjärtat under tangentbordet tittar på dig. Pappa lämnade alltid ledtrådar – på kylskåpet, i fickorna, på band. Någonstans här nere kanske det finns en till.',
        leave: '[Lämna terminalen]',
      },
      done: {
        text: 'BRYGGA ÖPPEN. NYCKELN ÄR REDAN UTLÄMNAD. Terminalen har inget mer att ge, och den verkar lättad.',
        leave: '[Lämna terminalen]',
      },
    },
    mq06_radio: {
      start: {
        text: 'En fältradio, fastsurrad vid en förtöjningsring i Arkens skugga. Någon har lämnat den här åt sådana som du – eller för att bli av med den. Kanalerna är märkta med tejp: FLOTTAN, FYREN, KAPELLET. Ingen svarar på en kanal där du inte har vänner.',
        flottan: 'Anropa Fria Flottan.',
        tidvakt: 'Anropa Tidvaktarna vid Sista fyren.',
        barn: 'Anropa Kapellet.',
        leave: '[Lämna radion]',
      },
      flottan: {
        text: 'Hedda svarar på andra signalen, andfådd. "Du vill in i Arken. Klart du vill." Paus. "Takbyn levererar regnvatten till Arken varje vecka. Ja, du hörde rätt. De har filter för miljoner och torra golv, men regnvatten köper de av oss, för det är billigare än att rena sitt eget. Pråmen går i morgon bitti. Det finns plats under tunnorna för en till. Säg inget till Nell. Hon tror att vi säljer till Glasrevet."',
        yes: 'Jag tar pråmen.',
        no: 'Inte än.',
      },
      flottan_ok: {
        text: 'Pråmen glider in under Arkens lastport medan vakterna räknar tunnor och inte människor. Under presenningen luktar det regn och tjära. Någonstans bakom dig skriver en vakt "40 tunnor, 0 avvikelser" i en blankett och har fel. Du är inne.',
        leave: '[Kliv ut i Arkens vita korridorer]',
      },
      tidvakt: {
        text: 'En sträv röst utan namn: "Bärgaren. Kommendören har godkänt stöd." Det knastrar. "Vi stör kontrollpirens skannrar i nittio sekunder. Under tiden går du in. I gengäld bär du en sändare i kragen, och vi kopierar Arkens grindkoder genom dig. Vi tar inget annat än det som redan borde vara vårt."',
        yes: 'Okej. Ni får era koder.',
        no: 'Jag är ingens antenn.',
      },
      tidvakt_ok: {
        text: 'Exakt på sekunden blir skannrarna på piren blinda och vakternas skärmar fylls av snö. Du går rakt igenom. Sändaren i kragen blir varm och svalnar igen. Någonstans vid Sista fyren har någon just fått nycklarna till ett hus som inte är deras.',
        leave: '[Kliv in i Arken]',
      },
      barn: {
        text: 'Först sång, sedan en röst så lugn att den är obehaglig: "Barnet från flotten. Djupet har hört talas om dig. Mina trogna simmar mot piren vid nästa flod och sjunger. Vakterna kommer att titta på dem. Några vakter kommer att skjuta. Några av de trogna kommer att få gå hem till Djupet. De vet det. De ber om det."',
        yes: 'Gör det.',
        no: 'Nej. Inte på det sättet.',
      },
      barn_ok: {
        text: 'Vid flod hörs sången över vattnet långt innan du ser dem: tjugo simmare i grå kåpor, med ansiktena mot Arken. Strålkastarna vänder sig mot dem. Det smäller. Sången fortsätter, med färre röster. Du glider in genom grinden medan alla tittar åt fel håll, och du hör sången länge efteråt, även när den har tystnat.',
        leave: '[Gå in]',
      },
      done: {
        text: 'Radion brusar. Ingen har något mer att säga till dig, och du har redan fått det du behövde.',
        leave: '[Lämna radion]',
      },
    },
    mq06_portkonsol: {
      start: {
        text: 'Portterminalen på kontrollpiren. Vit plast, rundade hörn och en skärm som ler. "VÄLKOMMEN TILL ARKEN. ANSÖKNINGAR TAS INTE EMOT PÅ PLATS. HA EN TORR DAG."',
        hack: 'Ta dig in i grindsystemet.',
        backdoor: 'Prova pappas bakdörr från HALCYON.',
        pass: 'Hänvisa till ditt anseende hos Konsortiet och begär ett gästpass.',
        leave: '[Gå därifrån]',
      },
      hack_ok: {
        text: 'Säkerheten är elegant, dyr och skriven av någon som aldrig trodde att någon utifrån skulle försöka. Det tar dig fyra minuter. Grinden glider upp med ett mjukt sus. "VÄLKOMMEN HEM, ANSTÄLLD 0000. HA EN TORR DAG."',
        leave: '[Gå in]',
      },
      hack_fail: {
        text: 'Skärmen blir röd. "OBEHÖRIG ÅTGÄRD. TERMINALEN ÄR LÅST. EN REPRESENTANT HAR UNDERRÄTTATS." Ingen representant kommer. Men terminalen vägrar prata med dig igen.',
        leave: '[Gå därifrån]',
      },
      backdoor_ok: {
        text: 'Du matar in nyckeln från HALCYON. Skärmen tvekar en halv sekund, som om den minns något. "VÄLKOMMEN TILLBAKA, ARVID. SEKTION TRE. DIN BEHÖRIGHET HAR INTE ANVÄNTS PÅ 4 112 DYGN." Grinden öppnas. Det känns som att gå in i någons gamla rum.',
        leave: '[Gå in]',
      },
      pass_ok: {
        text: '"ANSEENDE VERIFIERAT. GÄSTPASS UTFÄRDAT. GILTIGHET: 24 TIMMAR. VÄNLIGEN RÖR INGENTING." Ett vitt armband glider ut ur en springa. Det sitter perfekt runt handleden. Det är det mest skrämmande med det.',
        leave: '[Gå in]',
      },
      done: {
        text: '"VÄLKOMMEN TILLBAKA. DU ÄR REDAN INNE. HA EN TORR DAG."',
        leave: '[Gå därifrån]',
      },
    },
    mq07_ilse: {
      start: {
        text: 'Ilse står vid ett ritbord i en vit overall med Konsortiets emblem på bröstet. Hon ser inte skadad ut. Hon ser trött ut, och ren – renare än du har sett henne sedan ni var små. När hon får syn på dig tappar hon pennan. "Du... hur kom du in hit? Nej. Säg inget. Jag vill inte veta hur många du har skjutit."',
        relief: 'Ilse. Du lever. Jag trodde... jag vet inte vad jag trodde.',
        joke: 'Snygg overall. Vitt har aldrig klätt dig.',
        go: 'Ingen tid. Vi går härifrån, nu.',
      },
      meet: {
        text: 'Hon tar ett steg mot dig och stannar. "Jag kan inte följa med dig." Hon tittar mot dörren, inte som om hon är rädd att någon ska komma, utan som om hon räknar på något. "Jag är inte fånge här. Inte på det sättet du tror."',
        what: 'Vad menar du – inte på det sättet?',
      },
      twist: {
        text: '"Jag skrev på. Två veckor innan drönarna kom. De kom till Pontonen och frågade, och jag sa ja." Hon tar ett djupt andetag. "Drönarna var för att det skulle se ut som något annat. För din skull, för Takbyns. Så att ingen på flottarna skulle kalla mig förrädare. Det var min idé. Den var dålig."',
        why: 'Varför, Ilse?',
        hurt: 'Jag dök i tunnlar efter dig. Jag trodde att du var död.',
        cold: 'Så du sålde oss. Snyggt.',
      },
      hurt: {
        text: 'Hon ser ner i golvet. "Jag vet. Förlåt. Jag trodde att du skulle bli arg. Jag trodde inte att du skulle komma." Hon skrattar nästan. "Det var dumt av mig. Du har alltid kommit."',
        why: 'Förklara. Varför?',
      },
      cold: {
        text: 'Det rycker i hennes käke. "Sålde? De betalar mig inte ett öre. De betalar med Kransjön."',
        why: 'Vad menar du med det?',
      },
      why: {
        text: '"Konsortiet ska köra EBB. En gång, säger de, för att torrlägga Arkens fundament innan det spricker. De lovade att Kransjön skulle skonas. Flotten. Takbyn. Hedda, Nell, gamle Bosse och hans kycklingar. Allt söder om Kranen skulle stå kvar." Hon slår ut med handen mot ritningarna. "Pappa byggde motorn. Han ångrade den varje dag han levde. Jag tänkte att någon i familjen åtminstone kunde få den att rädda något."',
        understand: 'Du ville skydda det som är kvar av hem. Det förstår jag.',
        pappa: 'Det här handlar om pappa också, eller hur?',
        naive: 'Och du trodde på Konsortiet? Du, av alla?',
      },
      pappa: {
        text: 'Hon skrattar, kort och utan glädje. "Allt handlar om pappa. Han satt på flotten varje kväll och tittade på vattnet som om det var hans fel. Det var det, delvis. Jag ville att allt han byggde skulle betyda något mer än en sjunken stad. Är det så konstigt?"',
        next: 'Nej. Det är inte konstigt alls.',
      },
      naive: {
        text: '"Jag trodde på siffrorna." Hon låter tröttare än hon borde. "Siffror ljuger inte. Det är människorna som läser dem som gör det. Jag läste dem själv. Eller... jag läste dem jag fick."',
        next: 'Apropå siffrorna, Ilse...',
      },
      water: {
        text: 'Hon tittar länge på dig. "Du har varit i HALCYON. Det syns. Du har samma blick som pappa hade när han kom hem från skiftet. Säg det. Vad stod det i loggarna?"',
        gentle: 'Vattnet försvinner inte, det flyttar. Pappa räknade ut vart: Kransjön. Jag tror inte att de har lovat dig något de kan hålla.',
        brutal: 'Du dränker Kransjön, Ilse. Flotten, Takbyn, allt. Grattis.',
        ask: 'Vad sa de till dig om vart vattnet tar vägen?',
      },
      hesitate: {
        text: 'Ilse sätter sig på kanten av ritbordet. "Jag räknade på det. Första veckan. Jag fick fel siffror och trodde att jag hade räknat fel. Så jag räknade igen och fick samma fel. Sedan slutade jag räkna." Hon ser på sina händer. "Det är det enklaste man kan göra, vet du. Sluta räkna. Man sover bättre."',
        together: 'Då räknar vi tillsammans. Vi bestämmer – inte de, inte du ensam. Vi.',
        yours: 'Det är din kod, Ilse. Jag tänker inte välja åt dig. Men jag stannar medan du väljer.',
        order: 'Du följer med mig. Nu. Diskussionen är slut.',
      },
      hesitate_hurt: {
        text: 'Ilse rycker till som om du har slagit henne. "Säg inte så. Säg inte så, som om jag inte vet vad jag har gjort. Jag har räknat på det varje natt sedan jag kom hit, och varje natt har jag kommit fram till samma sak och låtsats att jag räknat fel."',
        sorry: 'Förlåt. Det var elakt. Jag är bara rädd.',
        order: 'Du följer med mig. Nu.',
      },
      order: {
        text: '"Nej." Hon säger det lugnt, som när ni var små och du försökte bestämma vem som skulle ro. "Det var därför jag inte sa något till dig. Du hade burit ut mig härifrån och kallat det räddning."',
        next: '...Okej. Vad gör vi då?',
      },
      end: {
        text: '"Jag kan inte bara gå. Om jag försvinner kör de EBB ändå, med min halvfärdiga kalibrering, och då vet ingen vart vattnet tar vägen. Inte ens de." Hon drar handen genom håret. "Någon måste bestämma vem som ska ha motorn. Inte jag – jag har redan valt fel en gång. Prata med dem. Hedda i Takbyn. Kommendören vid Sista fyren. Profeten i Svartvattens kapell. Och Direktören sitter två korridorer bort, om du står ut. Kom tillbaka när du vet. Jag är kvar här. Jag är bra på att vara kvar."',
        promise: 'Jag kommer tillbaka efter dig. Det lovar jag.',
        bye: 'Okej. Ta hand om dig, Ilse.',
      },
      resume: {
        text: '"Du gick mitt i en mening. Det har du alltid gjort." Ilse ler snett. "Kort version: jag kan inte gå härifrån, och någon måste bestämma vem som ska ha EBB. Prata med Hedda i Takbyn, Kommendören vid Sista fyren, Profeten i kapellet – eller Direktören, två korridorer bort. Kom tillbaka när du har bestämt dig."',
        bye: 'Jag kommer tillbaka.',
      },
      after: {
        text: '"Har du pratat med dem? Allihop låter som om de har rätt. Det är det som är så tröttsamt med dem." Hon har ritat något nytt på ritbordet. Det ser ut som en flotte.',
        ask: 'Vad skulle du välja, om det var du?',
        tell: 'Jag vet redan vad jag ska göra. Du får se.',
        bye: 'Jag måste gå.',
      },
      after_ask: {
        text: 'Hon är tyst så länge att du tror att hon inte tänker svara. "Ingen av dem. Alla. Jag vet inte." Hon pekar på flotten på papperet. "Pappa sa att en motor inte har någon moral, bara en användare. Jag tror att han hade fel. Jag tror att en motor som EBB vill bli ägd. Det är det farliga med den." Hon ser upp. "Tack för att du frågade. Ingen här frågar. De berättar."',
        bye: 'Vi ses, Ilse.',
      },
      after_tell: {
        text: '"Okej." Hon nickar, lite för fort. "Det är ditt val nu. Det var väl det jag bad om." Hon vänder sig mot ritbordet igen. Hon ritar inte.',
        bye: 'Vi ses.',
      },
      after2: {
        text: '"Gå nu. Om vakterna ser oss prata för länge börjar de skriva rapporter, och de skriver långsamt."',
        bye: 'Vi ses.',
      },
    },
    mq09_ilse: {
      start: {
        text: 'Ilse står vid EBB:s huvudkonsol med händerna i fickorna, så att ingen ska se att de skakar.',
        next: 'Ilse.',
      },
      flottan: {
        text: '"Hedda." Ilse nickar långsamt. "Klart det blev Hedda. Hon skickade en filt till mig i Arken, via tre mellanhänder och en smugglare. Det är det närmaste en ursäkt jag har fått av någon. Dela vattnet, lite åt alla. Det låter så enkelt att man nästan blir misstänksam."',
        next: 'Det är inte enkelt. Men det är rättvist.',
      },
      tidvakt: {
        text: '"Tidvaktarna." Hon ler inte. "Lås, nycklar och någon i uniform som bestämmer när vattnet sjunker och för vem. Det är ordning. Det är säkert. Det är exakt vad Konsortiet skulle ha gjort, fast med sämre kaffe. Jag hoppas att du vet vad du gör. Jag hoppas att de vet det."',
        next: 'Någon måste hålla i nyckeln.',
      },
      konsortiet: {
        text: '"Så det blev vi ändå." Ilse tittar ner på emblemet på overallen. "Jag och Konsortiet och du. Arken torr, och resten... någon annanstans. Jag har kalibrerat så att Kransjön klarar sig. Jag lovar inte mer än så, för jag har lärt mig vad löften är värda här nere. Säg att du har ett skäl. Jag behöver höra ett."',
        next: 'Någon måste få stå torrt. Bättre några än ingen.',
      },
      barn: {
        text: '"Djupets Barn." Hon skrattar nästan. "Du ska förstöra pappas motor åt en sekt som sjunger för tången. Han hade skrattat. Eller gråtit. Det var alltid svårt att skilja på hos honom." Hon lägger handen på konsolen, som på ett djur som ska avlivas. "Kanske är det det enda ärliga. Havet tar det det vill. Det har det alltid gjort."',
        next: 'Ingen ska kunna flytta havet igen.',
      },
      last: {
        text: '"Min kod ligger redan inne. Motorn väntar bara på en sista instruktion, och den ger du, inte jag." Hon tittar ut genom det tjocka fönstret, där mörkret är så totalt att det nästan har en färg. "Innan du gör det. Säg något. Vad som helst."',
        want: 'Vad vill du, Ilse? Inte Konsortiet, inte jag. Du.',
        firm: 'Jag har bestämt mig. Det är dags.',
        blame: 'Det var du som drog in oss i det här. Lev med det.',
      },
      want: {
        text: 'Hon blinkar, överraskad. "Jag vill att ingen ska äga den. Inte en fraktion, inte en direktion, inte en familj. Men motorn finns, och den som har den bestämmer. Kanske finns det ett annat sätt. Jag ser det inte, inte i dag." Hon ler, trött. "Tack för att du frågade. Igen."',
        ok: 'Jag vet.',
      },
      want_door: {
        text: 'Hon blinkar, överraskad, och sedan får hon syn på din Våg. "Du har pappas bakdörr. Klart du har. Du lyssnade på honom, till slut." Hon pratar fort nu, som när hon har en idé hon inte vågar tappa. "Vi kan öppna allt. Arkens lager, filtren, ritningarna – allt Konsortiet har gömt sedan vattnet kom, ut på varenda radio i Meridian. Och sedan slår vi sönder motorn. Ingen äger havet. Ingen äger Arken. Det är det enda svar jag kan leva med. Om du vill."',
        ok: 'Jag hör dig, Ilse.',
      },
      firm: {
        text: '"Okej." Ilse tar ett steg bort från konsolen. "Då gör du det. Jag står här. Någon i familjen borde se på när pappas motor gör det den gör."',
        ok: '[Vänd dig mot konsolen]',
      },
      blame: {
        text: 'Ilse säger ingenting på en lång stund. "Det gör jag redan", säger hon sedan. "Varje dag. Du behöver inte hjälpa till."',
        ok: '[Vänd dig mot konsolen]',
      },
      again: {
        text: '"Konsolen väntar. Jag också. Vi har väntat länge, båda två."',
        ok: 'Snart.',
      },
    },
    mq09_ebb_konsol: {
      start: {
        text: 'EBB:s huvudkonsol. Bakom glaset, nere i avgrunden, vilar motorn: ett svart hjärta stort som ett kvarter, inlindat i kablar som rör sig svagt i strömmen. Skärmen visar en enda rad: KALIBRERING KLAR. INVÄNTAR INSTRUKTION. Ilse står en bit bort och låtsas att hon inte tittar.',
        status: 'Visa vad motorn kan göra.',
        choose: 'Det är dags att bestämma.',
        ilse: '[Ilse] Öppna Arkens nät med pappas bakdörr – och slå sedan sönder motorn.',
        leave: '[Inte än]',
      },
      status: {
        text: 'EBB – PROGNOS. Långsam drift: havsnivån sänks några centimeter i hela Meridian under tio år. Låst drift: sänkning enligt schema, styrd från en enda punkt – den som har nyckeln har staden. Riktad drift: Arken torrläggs på ett dygn, överskottsvattnet omfördelas, riskområden Rostbukten, Kelpskogen och Sänkan. Nedstängning: motorn förstörs och havet fortsätter som förut. Längst ner, i liten stil: DRIFTEN KAN INTE ÅNGRAS.',
        back: '[Tillbaka]',
      },
      choose: {
        text: 'Ilses kod lyser grönt. Bakom glaset rör sig kablarna. Du har lovat bort det här till någon. Nu är det dags att hålla det.',
        flottan: 'Fria Flottans väg: kör motorn långsamt och dela vattnet.',
        tidvakt: 'Tidvaktarnas väg: lås motorn under deras nyckel.',
        konsortiet: 'Konsortiets väg: torrlägg Arken.',
        barn: 'Djupets Barns väg: förstör motorn.',
      },
      c_flottan: {
        text: 'Du ställer in långsam drift. Inget kvarter blir torrt i år, eller nästa. Men alla tak får några centimeter, och alla får se det hända. Fria Flottan får sitt råd, sina möten och sina gräl om vem som ska få nästa centimeter. Det kommer att ta en evighet. Det är kanske poängen.',
        yes: '[Starta motorn – långsamt, för alla]',
        no: '[Vänta]',
      },
      c_tidvakt: {
        text: 'Du kopplar motorn till Tidvaktarnas nyckel. Från och med nu sjunker vattnet när de säger det, där de säger det. Ingen kommer att drunkna av misstag igen. Ingen kommer att säga emot heller.',
        yes: '[Lås motorn åt Tidvaktarna]',
        no: '[Vänta]',
      },
      c_konsortiet: {
        text: 'Du väljer riktad drift. Arken blir torr på ett dygn, för första gången sedan vattnet kom. Vattnet ska någonstans. Ilse har kalibrerat bort Kransjön från listan. Andra namn står kvar.',
        yes: '[Torrlägg Arken]',
        no: '[Vänta]',
      },
      c_barn: {
        text: 'Du öppnar motorns kylsystem och låser ut säkerhetsspärrarna. Om tio minuter är EBB en kall sten på avgrundens botten, och ingen kommer någonsin att kunna sänka havet igen – inte för de få och inte för de många. Djupets Barn kommer att kalla det en välsignelse. Havet kommer inte att kalla det någonting alls.',
        yes: '[Förstör motorn]',
        no: '[Vänta]',
      },
      c_ilse: {
        text: 'Ilse kommer fram och lägger sin hand bredvid din på konsolen. Pappas bakdörr glider upp som dörren i ett hus ni växte upp i. Arkens lager, filtren, ritningarna, allt – och en sändare som når varenda radio i Meridian. "Först dörren", säger Ilse. "Sedan motorn. Ingen äger havet. Ingen ska äga Arken heller."',
        yes: '[Öppna allt. Förstör motorn. Tillsammans.]',
        no: '[Inte än]',
      },
    },
  },

  npcs: {},

  items: {
    mq04_lyssnare: {
      name: 'Veras lyssnardosa',
      desc: 'En liten svart dosa, varm som om den andas. Den ska sitta på Konsortiets reläantenn i Kransjön. Allt den hör hamnar hos Vera.',
    },
  },

  story: {
    mq03_vraket: { label: 'Undersök drönarvraket' },
    mq03_order: {
      title: 'Konsortiet – bärgningsorder',
      body: 'KONSORTIET – LOGISTIKAVDELNINGEN\nÄrende: Transportdrönare T-14, nödlandad. Sänkans station, spår 2.\nLast: Omlastad till eskortbåt K-3. Levererad.\nÅtgärd: Datakärnan ska hämtas eller förstöras.\nPrioritet: Låg.\n\nAnm: Rostkrokar rapporteras i tunnlarna. Ingen eskort avdelas. Rostkrokarna kommer sannolikt att hämta kärnan och sälja den till oss för halva priset av en eskort.',
    },
    mq04_mast_panel: { label: 'Skruva fast Veras lyssnardosa' },
    mq05_arkiv: { label: 'Använd arkivkonsolen' },
    mq05_bakdorr: { label: 'Använd kontrollrummets terminal' },
    mq05_pappas_band: {
      title: 'Band: "Till barnen"',
      body: 'Bandet är märkt i pappas spretiga handstil. Hans röst är yngre än du minns den.\n\n"Hej. Om ni hör det här har ni gjort något dumt, för ingen kommer hit ner av en slump. Jag är inte arg. Jag är imponerad, och lite rädd.\n\nOm ni behöver komma in i kontrollrummets brygga är koden er mammas födelsedag, baklänges. Ni vet vilken. Jag valde den för att ingen i direktionen någonsin frågade efter henne.\n\nJag byggde något som kan flytta havet. Jag trodde att det gjorde mig till en sorts gud. Det gjorde mig till en sorts rörmokare med dåligt samvete. Var snälla mot varandra. Det är det enda jag är helt säker på."',
    },
    mq06_radio: { label: 'Använd fältradion' },
    mq06_portkonsol: { label: 'Använd portterminalen' },
    mq07_kontrakt: {
      title: 'Avtal om frivillig medverkan',
      body: 'KONSORTIET – DIREKTIONEN\nAvtal om frivillig medverkan\n\n§1. Undertecknad åtar sig att fullfölja kalibreringen av EBB-modulen.\n§2. Konsortiet åtar sig att skona Kransjöområdet (zon 1) vid driftsättning, i den mån det är tekniskt möjligt.\n§3. Undertecknad samtycker till att hämtningen utförs så att den inte kan uppfattas som frivillig, av hänsyn till anhöriga.\n\nUnderskrift: Ilse – i stadig, vacker handstil.\n\nI marginalen, med blyerts och senare datum: "i den mån det är tekniskt möjligt" – fråga vad det betyder. Fråga i dag.',
    },
    mq09_ebb_konsol: { label: 'Använd EBB-konsolen' },
    mq09_sista_loggen: {
      title: 'Pappas sista logg',
      body: 'AVGRUNDSSTATIONEN – EBB-STYRNING. LOGG, A.\n\nJag har låst motorn med tre nycklar och gett bort två. Den tredje tar jag med mig upp. Om någon hittar det här har de antingen hittat mina kolleger eller mina barn, och jag vet inte vilket som skrämmer mig mest.\n\nEBB är inte ond. Den är bara ärlig: någon får torrt, någon får vått. Det har alltid varit så. Skillnaden är att nu kan man välja vem.\n\nJag hoppas att den som väljer gör det med öppna ögon. Jag gjorde det inte.\n\nUpp nu. Barnen väntar på flotten, och jag har lovat att laga seglet.',
    },
  },

  endings: {
    flottan: {
      title: 'Ett tak åt alla',
      s1: 'EBB startade långsamt, som en gammal pump som minns hur den fungerar. Första året sjönk vattnet i Meridian med fyra centimeter. Ingen märkte det, utom Hedda, som hade målat ett streck på Takbyns vattentorn och kontrollerade det varje morgon.',
      s2: 'Fria Flottan bildade ett råd för motorn. Det träffades varje vecka på ett nytt tak och grälade om vem som skulle få nästa centimeter. Mötena tog evigheter. Ingen fick allt. Alla fick lite. Det var det mest rättvisa som hänt i staden på femtio år, och nästan alla var missnöjda.',
      s3: 'Ilse ledde motorns skift från Takbyn. Hon lärde barnen att räkna på tidvatten och vägrade låta någon kalla henne hjälte. På kvällarna satt ni på flotten och lagade seglet, och hon kunde prata om pappa utan att rösten sprack.',
      s3b: 'Ilse tog nattskiften vid motorn, ensam. Hon gjorde sitt arbete och gjorde det bra, men när du kom på besök frågade hon alltid först vad du ville. Ni hade räddat staden tillsammans. Ni hade inte riktigt hittat tillbaka till varandra.',
      s4: 'Utan Kaptenen föll Rostkrokarna sönder i små, grälande gäng. Ett av dem dök upp i Takbyn och frågade om de också fick en centimeter. Hedda lät dem gräva latriner i ett år först. Sedan fick de en halv.',
      s5: 'Arken stod kvar, fuktig i källarna för första gången på decennier. Direktionen skickade ett formellt klagomål till Fria Flottan. Hedda ramade in det och hängde det på vattentornet, bredvid strecket.',
    },
    tidvakt: {
      title: 'Ordning',
      s1: 'EBB låstes under Tidvaktarnas nyckel. Vattnet sjönk enligt ett schema som spikades upp på Sista fyren och lästes upp på alla frekvenser varje morgon klockan sex. Kvarter efter kvarter blev torrt, i den ordning Kommendören bestämde.',
      s2: 'Ingen drunknade längre av en slump. Det fanns ransoner, ID-brickor och utegångsförbud vid flod. Folk slutade drunkna och började köa. Efter ett tag slutade de också prata högt i kön.',
      s3: 'Ilse vägrade bära uniform. Hon skötte motorn under bevakning och skrev brev till dig varje vecka. De var alltid granskade, med svarta streck över varannan rad. Det som stod kvar handlade nästan alltid om flotten, om seglet och om pappa. Sådant lät censorn vara.',
      s3b: 'Ilse tog emot uniformen. Hon sa att den passade. Ni ses vid den årliga ceremonin vid Sista fyren, där hon står längst bak och du längst fram, och ingen av er vet riktigt vad ni ska säga till varandra.',
      s4: 'Reläantennen i Kransjön lyssnar fortfarande. Nu lyssnar den åt Tidvaktarna. Dosan du skruvade fast åt Vera sitter kvar; teknikerna tyckte att den var praktisk och skrev in den i inventariet.',
      s5: 'Arken öppnades och inventerades. Direktionen fick nya rum med utsikt och utan dörrhandtag. Tidvaktarna kallade det rättvisa. Vid flod, när sirenerna gick, var det svårt att säga att de hade fel – och ännu svårare att säga att de hade rätt.',
    },
    konsortiet: {
      title: 'Torrt land',
      s1: 'Arken blev torr på ett dygn. På morgonen gick Direktionen ut på en gata som inte hade sett solljus sedan HALCYON, och någon spelade på den vita flygeln som hade fraktats dit med luftskepp. Folk i Arken grät. Det var vackert, på det sätt som saker är vackra när man inte tänker på priset.',
      s2: 'Vattnet tog vägen söderut och västerut, precis som Ilse hade räknat. Kransjön skonades, som utlovat. Rostbukten och Kelpskogen gjorde det inte. Containergården försvann på en natt. Kapellet står nu helt under vatten, och de som bodde där säger att det var vad de alltid hade bett om. Inte alla säger det.',
      s3: 'Ilse fick ett rum i Arken med fönster mot havet. Hon håller gardinerna fördragna. Varje månad försvinner några lådor vattenfilter ur Arkens lager, och varje månad dyker de upp på Flytmarknaden. Ingen har frågat henne. Du har inte frågat heller.',
      s3b: 'Ilse fick en medalj av Direktionen. Hon bär den på insidan av rocken, där den inte syns. När du frågar om den säger hon att den är kall mot huden, och att det är precis så den ska kännas.',
      s4: 'Vakterna du dödade på kontrollpiren fick en minnesplakett i Arkens entréhall. Ditt namn står inte på den. Direktionen vet ändå, och de nämner det vänligt varje gång ni möts, som om de vill försäkra sig om att du vet att de minns.',
      s5: 'Du erbjöds medborgarskap i Arken. Med det följde torra golv, rent vatten och ett pass som lät dig besöka Kransjön när du ville. Flotten ligger kvar där. Ibland åker du dit och sitter på den. Ibland känns det som hemma. Oftare känns det som ett besök.',
    },
    barn: {
      title: 'Havets vilja',
      s1: 'EBB:s hjärta svalnade och sjönk djupare ner i avgrunden, dit inget ljus når. Ingen kommer någonsin att kunna sänka havet igen. Inte för de få och inte för de många.',
      s2: 'Djupets Barn sjöng i tre dygn. Profeten förkunnade att Meridian hade blivit döpt på nytt och att de som drunknade hädanefter skulle drunkna i nåd. Kapellet fick fler besökare det året än något år sedan vattnet kom. Många av dem kom för att de inte hade någon annanstans att gå.',
      s3: 'Ilse grät en natt och sov sedan i två dygn. När hon vaknade började hon rita hus som flyter, som stiger och sjunker med tidvattnet. "Om vi inte kan sänka havet får vi lära oss att flyta", sa hon. Takbyn byggde det första. Det läcker. Det flyter ändå.',
      s3b: 'Ilse lämnade Meridian med en fiskebåt mot Stormranden. Hon skrev ett brev, en gång. Det var kort. Hon skrev att hon förstod varför du gjorde det, och att hon behövde vara någon annanstans medan hon försökte förstå det på riktigt.',
      s4: 'Syster Maren sa ingenting om valet. Hon gick till kapellet en enda gång efteråt, stod längst bak under hela sången och tvättade händerna länge när hon kom hem.',
      s5: 'Arken står kvar bakom sina murar, med stängda portar, och havet slickar på fundamentet som en hund som vet att den har tid. Konsortiet har ingen motor längre, bara väggar. Havet har tålamod. Det har det alltid haft.',
    },
    ilse: {
      title: 'Ingen äger havet',
      s1: 'Pappas bakdörr öppnade Arken inifrån. Lagerlistor, filterritningar, medicinförråd och sjökort som Konsortiet hade gömt sedan vattnet kom sändes ut på varenda frekvens i Meridian, om och om igen, tills till och med Rostkrokarna kunde dem utantill.',
      s2: 'Sedan slog ni sönder EBB tillsammans. Ilse tryckte på knappen. Du höll hennes hand, eller så var det hon som höll din. Ingen av er minns, och ingen av er har frågat.',
      s3: 'Arkens portar öppnades efter elva dagar. Inte av godhet, utan för att det inte fanns något kvar att vakta som inte redan hördes i varje fiskares radio. Direktionen flyttade till en tanker bortom Stormranden. De säger att utsikten är dålig.',
      s4: 'Med Kaptenen borta fanns det ingen som kunde samla Rostkrokarna till ett anfall mot filterlagren. Några av dem kom ändå – för att lära sig bygga filter. Det tog tid. Det gick.',
      s4b: 'Rostkrokarna stal en fjärdedel av filtren innan någon annan hann fram och sålde dem dyrt. Vissa saker förändras inte. Men ritningarna kunde de inte stjäla, för alla hade dem redan.',
      s5: 'Du och Ilse bor kvar på flotten i Kransjön. Fyra tunnor, ett segel och allt ni äger. Havet stiger och sjunker två gånger om dygnet, och ingen bestämmer över det. Ilse har lagat seglet. Det var det pappa lovade att göra, sista gången. Någon i familjen fick till slut göra det åt honom.',
    },
  },
};
