/**
 * Världstexter: interiörer (separata scener med laddningsskärm).
 * interiors.<id>.name / .enter / .exit / .desc, interiors.<id>.notes.<a|b|c>.title / .body.
 * Varje interiör har tre anteckningar som tillsammans berättar en liten historia.
 */
export const interiors = {
  // ------------------------------------------------------------ Sänkan
  sankan_metro: {
    name: 'Sänkans tunnelbana',
    enter: 'Gå ner i tunnelbanan',
    exit: 'Gå upp till ytan',
    desc: 'Perrongerna andas med tidvattnet. Vid ebb går man torrskodd mellan spåren, vid flod simmar man, och tåget på spår två väntar fortfarande på avgångssignal.',
    notes: {
      a: {
        title: 'Trafikmeddelande',
        body: 'TRAFIKSTÖRNING\n\nPå grund av högt vattenstånd går tågen på gröna linjen endast till Sänkan. Resenärer ombeds stanna på perrongen tills vidare. Personal finns på plats.\n\nVi beklagar förseningen och tackar för ditt tålamod.\n\n(Under, med tusch: Personalen gick 03.10. Vi stannar ändå. Det är torrare här nere än där uppe, och tålamod har vi gott om. – Familjen Lind, bänk 4)',
      },
      b: {
        title: 'Kritstreck på en pelare',
        body: 'Dag 2: 41 personer. Vattnet når första trappsteget vid flod.\nDag 5: 37. Fyra simmade upp för att hämta hjälp.\nDag 9: Ingen hjälp. Vi har lärt oss tidvattnet. Vid flod sover vi på tågtaket, vid ebb letar vi mat i kiosken.\nDag 14: Kiosken är tom. Lind-barnen har ritat en sol på väggen. Den är gul och har glasögon. Ingen vet varför.\nDag 20: 22 personer. Vattnet glömmer aldrig att komma tillbaka.\nDag 31: Slutar räkna dagar. Börjar räkna flottar.',
      },
      c: {
        title: 'Förarens logg',
        body: 'Tåg 2214, gröna linjen. Planerad avgång 07.42.\n\nJag har hållit dörrarna öppna i fem veckor. Folk sover i vagnarna och torkar kläder på stängerna, och någon har hängt upp en gardin i vagn tre. Det är det trevligaste tåg jag har kört.\n\nI dag gick de sista ut vid ebb, på en flotte av sätesdynor. Lilla Lind frågade om jag inte skulle med. Jag sa att ett tåg inte går utan förare. Hon sa att tåget inte går alls. Barn är så noggranna.\n\nJag väntar på signal. Den har varit röd länge nu, men någon gång måste den slå om.\n– B. Åkesson, förare',
      },
    },
  },
  sankan_pump: {
    name: 'Pumphuset',
    enter: 'Gå in i pumphuset',
    exit: 'Gå ut',
    desc: 'Stadens sista tidvattenpumpar. Någon har smort dem varje vecka i många år, och de går fortfarande, fast ingen längre minns vad de ska skydda.',
    notes: {
      a: {
        title: 'Beslut om avveckling',
        body: 'MERIDIANS VATTENVERK\nBeslut nr 112\n\nPumpstation 9 (Sänkan) bedöms sakna strategisk betydelse sedan vallen vid Östra kajen givit vika. Driften upphör med omedelbar verkan. Personalen omplaceras till Arkenprojektet i mån av plats.\n\n(Handskrivet i marginalen: Det fanns ingen plats. Pumparna vet inte om beslutet, och jag tänker inte berätta det för dem. – S.H., maskinist)',
      },
      b: {
        title: 'Driftjournal',
        body: 'DRIFTJOURNAL, PUMPSTATION 9\n\nÅr 1: Pump 2 och 4 igång. Pump 1 skär. Bytte packning mot en cykelslang, som håller bättre än originalet.\nÅr 3: Dieseln slut. Kopplade om till tidvattenturbinen. Nu drivs pumparna av samma hav som de pumpar ut. Det känns som att lura någon.\nÅr 6: Rostkrokar vid dörren. Bjöd på te och förklarade vad som händer med deras läger om pump 3 stannar. De lämnade en säck kapsyler. Jag bad aldrig om skydd, men nu har jag det.\nÅr 9: Katten heter Packning. Hon sover på pump 2 eftersom den är varm.\nÅr 12: Händerna skakar på morgnarna. Pumparna gör det inte.',
      },
      c: {
        title: 'Till den som kommer efter',
        body: 'Om du läser det här har jag antingen gått och lagt mig eller lagt mig för gott. Pumparna ska gå i alla fall.\n\nPump 2 vill ha olja varje måndag. Pump 4 låter som om den ska dö, men den har låtit så i tolv år, så lyssna inte på den. Pump 1 är död. Säg inget, hon tar illa upp.\n\nJag vet att det inte räddar staden. Staden är redan borta. Men om pumparna stannar stiger vattnet i Sänkan en halvmeter, och då går tunnelbanan aldrig mer att gå i, inte ens vid ebb. Någon kanske behöver gå där en dag.\n\nGe Packning fisk. Hon låtsas att hon inte är hungrig.\n– Signe Hall, maskinist',
      },
    },
  },

  // ------------------------------------------------------------ Rostbukten
  rost_hull: {
    name: 'Ymers inre',
    enter: 'Kläm dig in genom luckan',
    exit: 'Klättra upp på kölen',
    desc: 'Korridorerna går upp och ner. Dörrarna sitter vid golvet, lamporna vid fötterna, och någonstans längre in har Rostkrokarna gömt det de inte vill dela med varandra.',
    notes: {
      a: {
        title: 'Ymers loggbok',
        body: 'M/S YMER, LOGGBOK\n\n14 okt. Avgång från Meridians containerhamn med 2 400 enheter. Lasten är Konsortiets, försäkringen också. Vattnet står en meter över kajkanten. Hamnkaptenen säger att det är normalt nu.\n15 okt. Storm från väst. Slagsida 8 grader. Däckslasten har förskjutits.\n15 okt, 23.00. Slagsida 19 grader. Kontakten med hamnen bruten. Besättningen beordrad till livbåtarna.\n15 okt, 23.40. Livbåtarna på styrbord pekar mot himlen, de på babord mot botten. Ingen av riktningarna är bra. Vi stannar ombord. Ymer har aldrig svikit oss förut.',
      },
      b: {
        title: 'Brev i maskinrummet',
        body: 'Kära Lena.\n\nSkeppet ligger upp och ner, och vi med det. Vi är sju här nere i maskinrummet, där luften stannade kvar. Det är konstigt att gå på taket. Man vänjer sig inte, men man slutar säga det högt.\n\nVi knackar på skrovet varje timme. I går knackade någon tillbaka. I dag har ingen knackat.\n\nBåtsmannen läser högt ur lastmanifestet, för det är den enda bok vi har. Fyrahundra kylskåp till Arken. Vi har skrattat åt det i två dagar.\n\nSäg till Nils att pappa lärde sig stå på händerna till slut.\n– Johan',
      },
      c: {
        title: 'Klotter på en containerdörr',
        body: 'KNIVENS GÖMMA. RÖR EJ.\n\n(Annan handstil:) Varför Knivens? Vi hittade den tillsammans.\n(Första handstilen:) Jag hade kniven.\n(Tredje handstilen:) Det ligger sju skelett i maskinrummet. De har legat där längre än någon av er har levt. Visa lite respekt och sluta tjafsa ovanför huvudet på dem.\n(Första handstilen:) Okej. GÖMMAN. RÖR EJ. – Kniven och respekten\n\nInnehåll: 2 kärnceller, en flaska riktig whisky, en ficklampa som fungerar om man slår på den, och en vigselring som ingen vill sälja. Vet inte varför.\nKaptenen får inte veta.',
      },
    },
  },
  rost_hall: {
    name: 'Krokborgens hall',
    enter: 'Gå in i hallen',
    exit: 'Gå upp på taket',
    desc: 'Under Krokborgens tak sitter Rostkrokarnas makt: en tron av bildäck, en skuldtavla som täcker en hel vägg och folk som ständigt räknar på varandra.',
    notes: {
      a: {
        title: 'Skuldtavlan',
        body: 'SKULDER (förs av Grus)\n\nSnorre: 40 kapsyler. Spelade bort sin båt. Spelade sedan bort åran.\nTvillingarna: 1 båt, 2 harpuner. Betalas när de har kommit överens om vem av dem som lånade.\nMalin Kätting: 0. Malin betalar alltid. Ingen vet hur. Det är oroande.\nGrus: inga skulder. Grus för boken.\nKaptenen: Kaptenen har inga skulder. Alla andra har skulder till Kaptenen.\n\nRänta: en fjärdedel i veckan. Den som inte kan räkna betalar dubbelt.',
      },
      b: {
        title: 'Hur man blir något här',
        body: 'RANGORDNING, SPIKAD PÅ PELAREN\n\n1. Krokar: alla. Du får en krok, en båt om du har tur och ett namn om du överlever.\n2. Båtsmän: har dödat något större än en krabba.\n3. Kniven, Kättingen och Grus: Kaptenens högra hand, vänstra hand och huvudräkning.\n4. Kaptenen.\n\nDen som vill högre upp utmanar den som står ovanför. Utmaningen sker på kölen vid flod. Den som kommer upp ur vattnet vinner.\n\nTillägg: Ingen har utmanat Kaptenen på tre år. Kaptenen saknar det mer än han säger.',
      },
      c: {
        title: 'Saker jag vet',
        body: 'Bränn efter läsning. Ja, jag vet att jag skriver till mig själv.\n\nKaptenen har inte sovit en hel natt sedan Konsortiets drönare började landa på kölen. Han tar emot deras lådor och kallar det tull. Det är lön.\nKaptenen gillar kärnceller mer än kapsyler. Kapsyler kan man inte värma sig med.\nKaptenen tål inte att bli kallad gammal. Antyd att han inte vågar, så gör han nästan vad som helst.\nKaptenen har en dotter på Pontonen. Hon vet inte vem han är. Han skickar fisk.\n\nNär det är dags vet jag exakt var jag ska trycka. Inte än. Krokarna behöver någon att vara rädda för, och jag är inte redo att vara den.\n– M.K.',
      },
    },
  },

  // ------------------------------------------------------------ Djupet
  halcyon_lab: {
    name: 'HALCYON',
    enter: 'Gå in genom luftslussen',
    exit: 'Gå ut genom luftslussen',
    desc: 'Forskningsstationen på Djupets botten. Lamporna lyser, luftfickorna håller och ventilationen surrar som om någon fortfarande andades här.',
    notes: {
      a: {
        title: 'Säkerhetsrutiner, nivå A',
        body: 'KONSORTIET – FORSKNINGSSTATION HALCYON\nSäkerhetsrutiner för ny personal\n\n1. Luftslussarna öppnas en i taget. Den som öppnar två samtidigt behöver inte läsa punkt 2.\n2. Tryckskillnader rapporteras till skiftledaren.\n3. Ljud från botten rapporteras till skiftledaren. Lyssna inte på dem längre än nödvändigt.\n4. Fönstren är till för observation, inte för att vinka.\n5. Projektet heter HALCYON. Motorn heter EBB. Vad motorn gör pratar vi inte om i matsalen.\n\nVi önskar dig en produktiv vistelse på världens botten.',
      },
      b: {
        title: 'Dagbok, dr Ylva Brandt',
        body: 'Dag 212.\nKalibreringen lyckades. Vi sänkte ytan ovanför Arken med fyra centimeter i nittio sekunder. Direktionen skickade blommor. De var av plast, men det var en fin tanke.\n\nDag 215.\nVattnet som kom tillbaka var kallare än det vi flyttade, och salthalten stämmer inte. Holm säger att det är mätfel. Holm säger alltid att det är mätfel.\n\nDag 230.\nSonaren registrerar en puls under stationen. Fyra sekunder in, sex sekunder ut. Holm säger att det är strömmar. Jag har börjat andas i samma takt utan att tänka på det.',
      },
      c: {
        title: 'Stationslogg (automatisk)',
        body: 'HALCYON STATIONSSYSTEM – AUTOMATISK LOGG\n\nUpprop, morgonskift: 0 av 14 svarar.\nUpprop, kvällsskift: 0 av 14 svarar.\nLuftfickor: stabila. Belysning: enligt schema.\nMatsal: dukad för 14.\nNivå C: torr. Avvikelse. Avvikelsen har kvarstått i 4 112 dygn.\nMeddelande till ytan: skickat. Svar: inget.\n\nSystemet fortsätter tills vidare. Systemet vet inte vad annat det skulle göra.\n\n(Handskriven lapp tejpad på konsolen: GÅ INTE NER TILL C. – Y.)',
      },
    },
  },
  abyss_lab: {
    name: 'Avgrundsstationen',
    enter: 'Gå in genom luftslussen',
    exit: 'Gå ut genom luftslussen',
    desc: 'HALCYONs djupare syster. Trycket knakar i väggarna, och tystnaden här nere är så tät att den nästan går att andas.',
    notes: {
      a: {
        title: 'Veckorapporter',
        body: 'AVGRUNDSSTATIONEN – VECKORAPPORT TILL HALCYON\n\nVecka 1: Alla system i drift. Personal: 9. Provtagning enligt plan. Moralen god, kaffet dåligt. Begär nytt kaffe och en ny dartpil.\nVecka 4: Provtagning enligt plan. Pulsen hörs tydligare här nere. Begär inget.\nVecka 7: Provtagning avbruten. Personalen sover bättre än någonsin.\nVecka 9: Inget att rapportera.\nVecka 10: .\nVecka 11:',
      },
      b: {
        title: 'Radioutskrift',
        body: 'HALCYON: Avgrunden, vi har inte fått er rapport på tre veckor. Bekräfta status.\nAVGRUNDEN: Status god.\nHALCYON: Er syreförbrukning har halverats. Hur många är ni?\nAVGRUNDEN: Lagom många.\nHALCYON: Det är inget svar. Vi skickar ubåten med reservdelar i morgon.\nAVGRUNDEN: Det behövs inte. Vi har allt vi behöver här nere. Det är så lugnt.\nHALCYON: Vem pratar jag med?\nAVGRUNDEN: Lyssna. Fyra in. Sex ut.\n[ANSLUTNINGEN BRUTEN FRÅN AVGRUNDENS SIDA]',
      },
      c: {
        title: 'Protokoll, personalmöte',
        body: 'PROTOKOLL\nNärvarande: alla.\n\n§1. Rapporteringen till ytan. Beslut: upphör, eftersom ytan inte har några frågor som vi kan svara på.\n§2. Kaffet. Slut. Ingen saknar det.\n§3. Dykningen. Beslut: vi går ner tillsammans när pulsen kommer nästa gång.\nReservation: K. Lund.\n(Reservationen struken av K. Lund själv, dagen därpå, med mycket prydlig handstil.)\n\nMötet avslutat. Det var ett bra möte. Det var det tystaste möte vi har haft.',
      },
    },
  },
  djupet_sub_int: {
    name: 'Ubåtsvraket',
    enter: 'Simma in genom luckan',
    exit: 'Simma ut genom luckan',
    desc: 'Forskningsubåten Tärnan ligger på sidan i dyn. Inuti finns en enda luftficka, tre kojer och för lite plats för panik.',
    notes: {
      a: {
        title: 'Dykplan T-17',
        body: 'DYKPLAN T-17, FORSKNINGSUBÅTEN TÄRNAN\nBesättning: pilot Ahlgren, tekniker Moberg, dr Sahlin.\nUppdrag: reservdelar och post till Avgrundsstationen.\nRutt: standardrutten längs kabeln, 2 h 10 min.\n\nAnm. pilot: Föreslår genvägen genom ravinen. Sparar 40 minuter. Jag har gjort den förut. Två gånger. Nästan.\nGodkänd av: (ingen underskrift)\nAnm. dr Sahlin: Vem godkände genvägen?\nAnm. pilot: Ingen sa nej.',
      },
      b: {
        title: 'Färdskrivare, utskrift',
        body: '09.14 Lämnar kabeln. Går in i ravinen.\n09.31 Bottenkontakt. Mjuk. Pilot: "Det där var meningen."\n09.32 Bottenkontakt. Pilot: "Det där var inte meningen."\n09.40 Ballasttank 2 svarar inte. Akterutrymmet vattenfyllt. Luftficka i förliga sektionen.\n10.05 Nödbojen utlöst. Bojen har fastnat i en klippa. Moberg säger att den gör sitt bästa.\n11.30 Avgrundsstationen svarar på anrop. De säger att de ska skicka någon. De låter glada. Det är konstigt.\n18.00 Ingen har kommit.',
      },
      c: {
        title: 'Ristat i kojväggen',
        body: 'Vi är tre. Luften räcker för två. Ingen har sagt det högt, men alla har räknat.\n\nMoberg tog sista flaskan och simmade mot stationen för att hämta hjälp. Det var hans idé. Han sa att han var den enda som kunde simma ordentligt. Det var inte sant, men vi lät honom säga det.\n\nAhlgren har bett om förlåtelse elva gånger. Jag har förlåtit honom tio. Den sista sparar jag tills han verkligen behöver den.\n\nOm någon hittar Tärnan: ta standardrutten hem.\n– E. Sahlin',
      },
    },
  },

  // ------------------------------------------------------------ Glasrevet
  glas_offices: {
    name: 'Helikoptertornet',
    enter: 'Gå in i tornet',
    exit: 'Gå ut ur tornet',
    desc: 'Kontorsvåningar från tiden före vattnet. Skrivborden står i raka rader, skärmarna är svarta, och utrymningsplanen på väggen visar fortfarande en röd prick: Du är här.',
    notes: {
      a: {
        title: 'Utrymningsmeddelande',
        body: 'Kära kollegor!\n\nMed anledning av det förhöjda vattenståndet genomförs en stegvis utrymning av huset. Utrymningen sker i prioritetsordning:\n1. Styrelsen\n2. Ledningsgruppen\n3. Kunddata (servrar)\n4. Övrig personal\n\nHelikoptern avgår från taket varje hel timme. Ta med ditt passerkort. Lämna gärna arbetsplatsen i det skick du själv vill hitta den.\n\nVarma hälsningar,\nPersonalavdelningen',
      },
      b: {
        title: 'Gula lappar på en skärm',
        body: 'Mån: Helikoptern har gått två turer. Servrarna fick plats. Vi står på listan.\nTis: Tredje turen inställd på grund av vind. Kaffemaskinen fungerar fortfarande. Det känns viktigt.\nOns: Vatten i entrén. Hissarna avstängda. Vi är trettio personer på våning 41.\nTors: Piloten sover i styrelserummet. Han säger att han flyger när vinden lägger sig.\nFre: Vinden har inte lagt sig.\nLör: Någon har skrivit "Du är här" på en lapp och satt den på kaffemaskinen. Ingen har tagit bort den.',
      },
      c: {
        title: 'Pilotens färdlogg',
        body: 'Tur 4. Anmälda passagerare: 30. Platser: 8. Vi lottade med gem ur en kopp. Jag har aldrig sett vuxna människor vara så artiga mot varandra.\n\nStarten avbröts när en by tryckte rotorn mot masten. Maskinen ligger på sidan på plattan. Ingen skadad, utom helikoptern. Vi gick ner igen.\n\nLedningen svarar inte i telefon. Kunddatan är i säkerhet, så det är ju skönt.\n\nI morgon bygger vi en flotte av kontorsmöbler. Ekonomiavdelningens skrivbord flyter bäst. Maja säger att det är första gången de bidrar med något.\n– Kapten R. Lindqvist',
      },
    },
  },

  // ------------------------------------------------------------ Kelpskogen
  kelp_crypt: {
    name: 'Kapellets krypta',
    enter: 'Gå ner i kryptan',
    exit: 'Gå upp till kapellet',
    desc: 'Under Svartvattens kapell står vattnet svart och stilla mellan gravarna. Någon har tänt ljus längs kanten, och det luktar tång och stearin.',
    notes: {
      a: {
        title: 'Vaktmästarens anteckningar',
        body: 'Kryptan, inventering.\n\n36 gravkor, varav 4 tomma. De är reserverade åt familjen Ekdahl, som har flyttat in i Arken och inte längre behöver dem. Kyrkoherden säger att vi ska tacka för gåvan ändå.\n\nPumpen i kryptan gick sönder i mars. Vattnet står till knäna.\n\nI natt hörde jag något i vattnet. Det var inte pumpen, för pumpen är trasig. Kyrkoherden säger att det är grundvatten. Jag har varit vaktmästare i trettio år. Grundvatten andas inte.',
      },
      b: {
        title: 'Svartvattens liturgi',
        body: 'Lyssna.\nFyra slag in. Sex slag ut.\nSå andas det som bor under.\n\nVi dricker det svarta, så att det känner igen oss.\nVi lägger våra döda i vattnet, så att det inte blir ensamt.\nVi tänder inga lampor på djupet. Det ser oss ändå.\n\nFyra slag in. Sex slag ut.\nNär ni andas som det har ni inget kvar att frukta.',
      },
      c: {
        title: 'Brev under ett ljus',
        body: 'Mamma.\n\nJag vet att du tror att jag har blivit tokig. Det har jag kanske. Men här nere är ingen hungrig, för det svarta vattnet tar hungern. Ingen gråter heller.\n\nI går lade de ner Edvin i vattnet. Han hade druckit i ett år och hans hud var som tång. De sa att han gick hem. Jag höll hans hand hela vägen, och han andades i takt tills det inte fanns något kvar att andas med.\n\nJag kommer inte ihåg hur man andas på något annat sätt längre. Skicka inga fler bud efter mig. Jag kan inte läsa brev så bra nu. Bokstäverna simmar.\n– Linnea',
      },
    },
  },
  kelp_cellar: {
    name: 'Boets källare',
    enter: 'Gå ner i källaren',
    exit: 'Gå upp ur källaren',
    desc: 'Källaren under familjen Nyqvists villa. Hyllor med syltburkar, en tvättstuga full av kelp och en igenmurad dörr till pannrummet, som någon har knackat på från fel sida.',
    notes: {
      a: {
        title: 'Uppmaning från kommunen',
        body: 'TILL BOENDE I KELPSKOGENS VILLAOMRÅDE\n\nOmrådet kan inte längre skyddas mot högvatten. Samtliga hushåll uppmanas att lämna sina bostäder senast söndag. Transport ordnas från busshållplatsen vid skolan. Husdjur får medföras i bur.\n\n(Handskrivet på baksidan, fastnålat på källardörren: Vi har bott här i fyrtio år. Vi har sandsäckar, en pump och ett skafferi som räcker till jul. Huset har klarat värre. Vi stannar. – Familjen Nyqvist)',
      },
      b: {
        title: 'Teckning med vaxkritor',
        body: 'En teckning med vaxkritor, fasttejpad på frysboxen. Ett hus, en sol och fyra streckgubbar: PAPPA, MAMMA, JAG, MORMOR. Under huset en lång grön sak med många armar och ett stort leende.\n\nText i blyerts: VÅRT NYA HUSDJUR. HAN BOR I PANNRUMMET. HAN HETER TÅNGEN. HAN GILLAR FISKPINNAR.\n\nPå baksidan, med en vuxens handstil: Elsa matar något där nere. Vi har letat, men vi hittar inte vad. Fiskpinnarna tar slut fortare än de borde.',
      },
      c: {
        title: 'Pappas anteckningsbok',
        body: 'Vi har murat igen pannrummet. Tången är för stor nu. Elsa gråter för den, och jag har inte hjärta att berätta att den åt katten.\n\nGrannarna i villan bredvid har slutat svara. Deras källarfönster är fulla av kelp, inifrån.\n\nMormor gick ut i kelpen för tre veckor sedan för att plocka nypon. I natt knackade det på muren till pannrummet. Det var samma takt som mormor alltid knackade på ytterdörren, tre korta och en lång.\n\nVi borde ha åkt med bussen.',
      },
    },
  },

  // ------------------------------------------------------------ Kransjön
  konsum_storage: {
    name: 'Konsums lager',
    enter: 'Gå in i lagret',
    exit: 'Gå ut i butiken',
    desc: 'Lagret bakom kassorna. Pallarna står kvar, prislapparna sitter kvar, och någon har sorterat konservburkarna efter bäst-före-datum. Vid ebb är det nästan torrt.',
    notes: {
      a: {
        title: 'Lagerregler',
        body: 'LAGRET – REGLER\n\n1. Truckkort krävs för att köra truck. Vi har ingen truck. Regeln gäller ändå.\n2. Personalfika intas i personalrummet, inte bakom sillpallen. Jonathan, det här gäller dig.\n3. Returer läggs i returburen. Det gäller även saker som har flutit in från gatan.\n4. Gummianden som flöt in genom lastporten är INTE till salu. Den är vår.\n\nTack för att du håller ordning, även när ingen annan gör det.\n– Gunilla, butikschef',
      },
      b: {
        title: 'Sista inventeringen',
        body: 'INVENTERING, LAGER, SISTA FREDAGEN\n\nSill i dill: 0 (flyttad till valvet, se separat lista)\nToalettpapper: 2 pall. Ingen köper längre. Folk har viktigare saker att torka.\nTändstickor: 40 askar, varav 38 blöta.\nKattmat: 12 burkar. Sparas åt Pelle (lagrets katt, inte anställd, men pålitligare än vissa).\nGummiänder: 1. Inventerad med glädje.\nKaffe: saknas 1 paket. Se tidigare PM.\n\nAnm: Lagret stämmer för första gången på tre år. Det känns som en seger, och jag tänker behandla det som en.',
      },
      c: {
        title: 'Lapp på kylrumsdörren',
        body: 'Gunilla.\n\nDet var jag som tog kaffet. Jag var rädd att du skulle fråga, så jag gömde det här i kylrummet bakom glassen, så att det finns kvar när vi öppnar igen. Vi öppnar nog inte igen. Förlåt.\n\nGummianden tog jag med mig. Den behövde få se världen innan världen blir för blöt.\n– Jonathan, extrapersonal\n\n(Nedanför, med barnhandstil: Vi hittade kaffet. Det smakade konstigt men de vuxna blev glada och en grät lite. Tack. Hälsningar Nell, Takbyn)',
      },
    },
  },

  // ------------------------------------------------------------ Arken
  arken_checkpoint: {
    name: 'Kontrollpiren',
    enter: 'Gå in i vaktstationen',
    exit: 'Gå ut på piren',
    desc: 'Konsortiets vaktstation vid Arkens fot. Allt är vitt och rent, och en röst i högtalaren påminner vänligt om att ansökningar inte tas emot på plats.',
    notes: {
      a: {
        title: 'Antagningslogg',
        body: 'ANTAGNINGSPRÖVNING, KONTROLLPIREN\n\nSökande 4471: kvinna, 34, sjuksköterska. Avslag. Toxinvärde över gränsvärdet.\nSökande 4472: man, 61, ingenjör. Avslag. Ålder.\nSökande 4473: flicka, 6, ensam. Avslag. Saknar sponsor.\nSökande 4474: man, 40, tidigare anställd vid HALCYON. Hänvisad till särskild intervju. Hämtad av säkerhetsavdelningen.\nSökande 4475: kvinna, 29, ett barn. Avslag. Ansökan ofullständig.\n\nAntagna denna vecka: 0.\nKvot denna vecka: 0.\nMåluppfyllelse: 100 %.',
      },
      b: {
        title: 'Vaktens anteckningsbok',
        body: 'Sökande 4473 kom tillbaka i dag igen. Hon sitter på tredje pållaren och tittar på porten, som om den kunde ändra sig.\n\nProtokollet säger att vi inte får tala med sökande. Protokollet säger ingenting om att skicka ett kex med inspektionsdrönaren. Jag har kontrollerat. Två gånger.\n\nHon heter Tilde. Hon sa det till drönaren. Drönaren registrerade det som ett obehörigt ljud.\n\nJag har räknat ut att mina ransoner räcker till oss båda om jag slutar äta efterrätt. Jag har aldrig gillat efterrätten här. Den är vit, som allt annat.',
      },
      c: {
        title: 'Intern PM',
        body: 'ARKENS SÄKERHETSAVDELNING – INTERN PM\n\nVakt 2209 (S. Berg) omplaceras med omedelbar verkan till yttre drönarunderhåll. Orsak: upprepad kontakt med sökande, otillåten utdelning av ransoner, känslomässig kontaminering.\n\n(Klotter på baksidan, samma handstil som i vaktboken:) Till den som tar över mitt pass. Hon heter Tilde. Hon kommer vid ebb och sitter på tredje pållaren. Hon säger att hon inte är hungrig. Hon ljuger, precis som vi. Kexen ligger i skåpet under skannern. Skannern vet ingenting om dem.',
      },
    },
  },

  // ------------------------------------------------------------ Stormranden
  storm_gondola: {
    name: 'Luftskeppets gondol',
    enter: 'Klättra in i gondolen',
    exit: 'Klättra ut',
    desc: 'Fraktgondolen ligger på sned i ruinerna medan stormen sliter i resterna av ballongen. Lasten är utspridd, och manifestet är tydligt med att den inte var din.',
    notes: {
      a: {
        title: 'Lastmanifest',
        body: 'KONSORTIETS LOGISTIKAVDELNING – LASTMANIFEST\nFartyg: luftskeppet Lärkan\nRutt: Stormreläet – Arken\n\n12 kärnceller, laddade vid Stormreläet\n4 lådor medicin, märkta HALCYON-PERSONAL\n1 flygel, vit, till direktionens matsal\n200 kg kaffe, äkta\nPassagerare: 0 (sektion B registrerad som last)\n\nAnm: Avvikande väderprognos ska ignoreras enligt direktiv. Leveransdatum är inte förhandlingsbart.',
      },
      b: {
        title: 'Radiologg',
        body: 'MOLNBÄRAREN: Arken, vi har förlorat motor två. Begär tillstånd att vända.\nARKEN: Negativt. Leveransfönstret stänger 18.00.\nMOLNBÄRAREN: Vinden är fyrtio meter per sekund.\nARKEN: Noterat. Leveransfönstret stänger 18.00.\nMOLNBÄRAREN: Kan vi åtminstone släppa flygeln?\nARKEN: Negativt. Flygeln är prioriterad last.\nMOLNBÄRAREN: Uppfattat. Vi ber flygeln om ursäkt i förväg.\n[SIGNALEN FÖRLORAD]',
      },
      c: {
        title: 'Sista hälsningar',
        body: 'Skrivet på baksidan av manifestet.\n\nVi är fyra kvar i gondolen. Sektion B är låst, och det var jag som låste den. Stormen har bestämt sig för att stanna, så det har vi också.\n\nRask: Säg till min bror att han får båten. Och att han aldrig ska ta jobb hos Konsortiet.\nIda: Jag har aldrig tyckt om höjder. Det här bevisar att jag hade rätt.\nArvid: Vi gjorde inte som vi blev tillsagda. Det står i färdskrivaren. Jag hoppas att det hjälper någon, för det hjälpte inte oss.\n\n(Okänd handstil:) Flygeln klarade sig. Den spelar fortfarande en ton när vinden blåser igenom den. Ett F, tror jag. Det låter som någon som vägrar ge upp.',
      },
    },
  },
};
