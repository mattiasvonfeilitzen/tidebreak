/** Texts for story module 'factions' (src/data/story/factions.ts). */

// ---------------------------------------------------------------- shared option lines
const signeHub = {
  ebb: 'Vad tycker Flottan om EBB?',
  arbete: 'Har du något jobb åt mig?',
  om: 'Vem är du egentligen?',
  hej: 'Jag hörs av.',
};
const lodinHub = {
  ebb: 'Vad vill Tidvaktarna med EBB?',
  arbete: 'Har ni något uppdrag?',
  om: 'Berätta om Tidvaktarna.',
  hej: 'Det var allt, kommendör.',
};
const direktorHub = {
  ebb: 'Vad vill Konsortiet med EBB?',
  arbete: 'Ni sa att ni hade arbete.',
  om: 'Vem är ni?',
  hej: 'Jag går nu.',
};
const profetHub = {
  ebb: 'Vad är EBB för er?',
  arbete: 'Vad vill du att jag gör?',
  om: 'Vilka är Djupets Barn?',
  hej: 'Jag går nu.',
};
const back = { tillbaka: 'Något annat.' };

export const text = {
  // ================================================================ quests
  quests: {
    fl_flottan_1: {
      title: 'Rösten över vattnet',
      desc: 'Fria Flottans tak kan inte prata med varandra. Signe Malm vill ha liv i den gamla sändaren i Östra fyren.',
      s10: 'Sändaren i Östra fyren saknar ett sändarrör. Signe tror att det sitter ett i Konsortiets reläantenn – eller i radiohytten på Färjevraket, om man inte är rädd för krabbor.',
      s20: 'Jag har ett sändarrör. Nu ska det sitta i sändaren uppe i Östra fyren.',
      s30: 'Signalen gick ut öppet, och Rostkrokarna hörde den först. De är på väg mot fyren. Håll den.',
      s40: 'Sändaren går. Signe vill höra hur det gick.',
      done: 'Flottans tak har en röst igen. Den är sprakig, den går på cykelkraft och den säger mest väderrapporter, men den finns.',
      obj: {
        ror: 'Skaffa ett sändarrör (Reläantennen eller Färjevraket)',
        mast: 'Slå ut drönarna vid Reläantennen (valfritt)',
        sandare: 'Koppla in sändaren i Östra fyren',
        forsvara: 'Försvara fyren mot Rostkrokarna',
        rapport: 'Rapportera till Signe Malm i Takbyn',
      },
    },
    fl_flottan_2: {
      title: 'Saltkonvojen',
      desc: 'Flottans konvojflotte med vattenfilter sitter fast vid Rostkrokarnas tullbom i Sänkan. Filtren ska till en odlare i Kelpskogen.',
      s10: 'Konvojflotten ligger fastkedjad vid tullbommen utanför Sänkans läger. Rostkrokarna vill ha tull. Jag kan betala, prata eller skjuta.',
      s20: 'Filtren är mina igen. Rut Hägg i Växthuset i Kelpskogen väntar på dem – eller väntar i alla fall inte på någon annan.',
      s30: 'Filtren har kommit fram, på ett eller annat sätt. Signe vill veta hur.',
      done: 'Konvojen är klar. I Kelpskogen finns det rent vatten i ett växthus som ingen trodde skulle klara vintern.',
      obj: {
        tull: 'Få loss konvojflotten vid Sänkans läger',
        strid: 'Döda tullvakterna (valfritt)',
        leverera: 'Leverera filtren till Rut Hägg i Växthuset',
        rapport: 'Rapportera till Signe Malm i Takbyn',
      },
    },
    fl_flottan_3: {
      title: 'Ingen drunknar ensam',
      desc: 'Åtagandet. Om Flottan ska dela EBB med alla måste taken först stå tillsammans, och Rostkrokarna måste sluta skära av dem från varandra.',
      s10: 'Signe vill att ett upprop går ut över alla tak, från Östra fyrens sändare. Vad det ska säga är upp till mig.',
      s20: 'Krokborgen är det sista som håller Kransjön och Sänkan isär. Kaptenen kan dö, eller hans folk kan lägga ner krokarna. Hans styrman sägs vilja prata.',
      s30: 'Vägen mellan taken är öppen. Tillbaka till Signe – det är dags att säga ja eller nej.',
      done: 'Jag står med Fria Flottan. EBB ska delas, långsamt och rättvist, och den som inte gillar det får klaga i radion.',
      obj: {
        upprop: 'Sänd uppropet från Östra fyren',
        krokborgen: 'Bryt Rostkrokarnas grepp om Krokborgen',
        kaptenen: 'Döda Kaptenen (valfritt)',
        styrman: 'Förhandla med styrman Märta Hake (valfritt)',
        rapport: 'Ge Signe Malm ditt svar',
      },
    },
    fl_tidvakt_1: {
      title: 'Glasets minne',
      desc: 'I Helikoptertornet finns en minnesmodul från HALCYON. Kommendör Lodin vill ha den under lås innan Konsortiet hittar den.',
      s10: 'Modulen ska finnas någonstans i kontorsvåningarna i Helikoptertornet. Konsortiet letar också.',
      s20: 'Jag har HALCYON-modulen. Kommendör Lodin väntar vid Sista fyren.',
      done: 'Modulen ligger i Tidvaktarnas valv nu, inlåst tillsammans med allt annat som kunde ha gjort nytta någonstans.',
      obj: {
        modul: 'Skaffa HALCYON-modulen i Helikoptertornet',
        vakter: 'Döda Konsortiets vakter (valfritt)',
        rapport: 'Lämna modulen till kommendör Lodin',
      },
    },
    fl_tidvakt_2: {
      title: 'Ordning i gården',
      desc: 'Tidvaktarna vill ha en utpost i Containergården. Det kräver att Rostkrokarna går och att alla som bor där står i en rulla.',
      s10: 'Holger Rask och hans Rostkrokar styr Containergården. De måste bort – med pengar, hot eller vapen.',
      s20: 'Gården är fri. Tänd Tidvaktarnas fyr och skriv rullan över dem som bor här.',
      s30: 'Fyren lyser och rullan är skriven. Kommendör Lodin vill ha rapport.',
      done: 'Containergården har en tidvaktsfyr, en rulla och ett utegångsförbud. Det är tyst där nu. Det var inte alla som bad om det.',
      obj: {
        gard: 'Bli av med Rostkrokarna i Containergården',
        krokar: 'Döda Holgers folk (valfritt)',
        fyr: 'Tänd Tidvaktarnas fyr',
        rulla: 'Skriv rullan över de boende',
        rapport: 'Rapportera till kommendör Lodin',
      },
    },
    fl_tidvakt_3: {
      title: 'Nyckeln under lås',
      desc: 'Åtagandet. Tidvaktarna vill låsa EBB så att bara en hand kan vrida på havet. Först koderna, sedan låset.',
      s10: 'Stormreläet skickar Konsortiets behörighetskoder ner mot Djupet. Kopiera dem tyst eller slit ut dem.',
      s20: 'Med koderna kan Tidvaktarnas lås sättas på EBB:s konsol i Avgrundsstationen.',
      s30: 'Låset sitter. Kommendör Lodin vill ha mitt svar.',
      done: 'Jag står med Tidvaktarna. EBB är låst, och nyckeln hänger i en kedja runt en enda hals.',
      obj: {
        koder: 'Skaffa behörighetskoderna i Stormreläet',
        larm: 'Förstör larmdrönarna (valfritt)',
        las: 'Sätt Tidvaktarnas lås på EBB:s konsol',
        djupet: 'Ta dig ner till Avgrundsstationen',
        rapport: 'Ge kommendör Lodin ditt svar',
      },
    },
    fl_konsortiet_1: {
      title: 'Lyssnarposter',
      desc: 'Direktör Lagerholm vill ha tidvattensensorer på tre platser. EBB behöver mätdata. Sensorerna har också mikrofoner.',
      s10: 'Tre sensorer: på Flytmarknaden, vid Pumphuset i Sänkan och vid Svartvattens kapell. Hur de sitter är upp till mig.',
      s20: 'Sensorerna sänder. Direktören vill ha rapport.',
      done: 'Konsortiet vet nu exakt hur högt vattnet står på tre platser. Och vad folk säger där, i varierande grad.',
      obj: {
        a: 'Sätt en sensor på Flytmarknaden',
        b: 'Sätt en sensor vid Pumphuset',
        c: 'Sätt en sensor vid Svartvattens kapell',
        rapport: 'Rapportera till direktör Lagerholm',
      },
    },
    fl_konsortiet_2: {
      title: 'Röjningen',
      desc: 'Konsortiet ska bygga en pumpstation på Torgvraket. Där bor sex familjer i en polisbåt. Direktören vill ha platsen tom.',
      s10: 'Bodil Strand talar för familjerna i polisbåten. Konsortiets drönare har redan lagt en sprängladdning ombord. Platsen ska bli tom, på ett eller annat sätt.',
      s20: 'Torgvraket är tomt. Direktören väntar.',
      done: 'Torgvraket är tomt och mäts upp för betong. Ingen på Arkens sida av vattnet frågade vart folket tog vägen.',
      obj: {
        tomt: 'Töm Torgvraket',
        bodil: 'Tala med Bodil Strand (valfritt)',
        rapport: 'Rapportera till direktör Lagerholm',
      },
    },
    fl_konsortiet_3: {
      title: 'Kalibreringen',
      desc: 'Åtagandet. Kalibreringsmatrisen ska ner till EBB:s konsol i Avgrundsstationen. Sedan vet EBB vart vattnet ska.',
      s10: 'Ta matrisen ner till Avgrundsstationen och koppla in den i EBB:s konsol.',
      s20: 'EBB är kalibrerad. Direktören vill ha mitt svar.',
      done: 'Jag står med Konsortiet. Arken ska bli torr. Resten av staden har fått ett datum.',
      obj: {
        kalibrera: 'Koppla in kalibreringsmatrisen i EBB:s konsol',
        djupet: 'Ta dig ner till Avgrundsstationen',
        rapport: 'Ge direktör Lagerholm ditt svar',
      },
    },
    fl_barn_1: {
      title: 'Dopet',
      desc: 'Profeten Hild skickar en novis till Skolbåten för att döpas i havet. Någon ska vaka över dopet. Det blir jag.',
      s10: 'Novisen Tuva väntar vid Skolbåten. Dopet betyder att hålla andan vid skolklockan tills havet talar.',
      s20: 'Dopet är över, på ett eller annat sätt. Profeten väntar i kapellet.',
      done: 'Havet har talat, eller inte. Profeten säger att det alltid talar. Det är bara vi som hör dåligt.',
      obj: {
        dop: 'Vaka över dopet vid Skolbåten',
        rensa: 'Rensa vraket från krypare och krabbor (valfritt)',
        rapport: 'Återvänd till Profeten Hild',
      },
    },
    fl_barn_2: {
      title: 'Tystnad i masten',
      desc: 'Konsortiets reläantenn i Kransjön lyssnar på allt. Profeten vill att den tystnar.',
      s10: 'Profeten gav mig en flaska havsvatten från kryptan. Den ska hällas i antennens kärna.',
      s20: 'Masten är tystare än förut. Profeten vill veta hur tyst.',
      done: 'Reläantennen lyssnar inte längre. Om den fortfarande varnar för storm beror på vad jag valde.',
      obj: {
        mast: 'Tysta Reläantennen',
        dronare: 'Förstör vaktdrönarna (valfritt)',
        rapport: 'Återvänd till Profeten Hild',
      },
    },
    fl_barn_3: {
      title: 'Hädelsens slut',
      desc: 'Åtagandet. Djupets Barn vill förstöra EBB. Det kräver sänkladdningar vid motorns tryckpelare.',
      s10: 'Rostkrokarna har sänkladdningar i Ymers inre. Gösta Tull på Flytmarknaden säljer också sådant, för den som har kapsyler.',
      s20: 'Laddningarna ska sitta vid EBB:s tryckpelare i Avgrundsstationen.',
      s30: 'Laddningarna sitter. Profeten vill ha mitt svar.',
      done: 'Jag står med Djupets Barn. När det är dags tar havet tillbaka sin motor.',
      obj: {
        laddning: 'Skaffa sänkladdningar',
        pelare: 'Placera laddningarna vid EBB:s tryckpelare',
        rapport: 'Ge Profeten Hild ditt svar',
      },
    },
    fl_rostkrok_muta: {
      title: 'Tull till Krokborgen',
      desc: 'Gösta Tull på Flytmarknaden förmedlar affärer med Rostkrokarna. Allt har ett pris, även fred.',
      s10: 'Fred med Rostkrokarna kostar femhundra kapsyler. Eller en sida ur Kaptenens skuldbok, som enligt Gösta ligger i Krokborgens hall och säger saker som Kaptenen helst inte vill höra högt.',
      done: 'Rostkrokarna har fått sitt. Frågan är bara vem av dem som fick vad.',
      obj: {
        beslut: 'Gör upp med Rostkrokarna genom Gösta Tull',
        sida: 'Stjäl en sida ur Kaptenens skuldbok i Krokborgens hall (valfritt)',
      },
    },
  },

  // ================================================================ dialogue
  dlg: {
    // ------------------------------------------------------------ Signe Malm (Fria Flottan)
    fl_flottan_signe: {
      start: { text: 'Signe Malm, Takbyns radio. Om du har ett budskap, säg det långsamt. Om du har ett bekymmer, säg det ännu långsammare.', ...signeHub },
      hub: { text: 'Något mer? Sändaren väntar och den är inte känd för sitt tålamod.', ...signeHub },
      hub_van: { text: 'Där är du! Halva sjön pratar om dig på kvällsfrekvensen. Mest gott. Vad behöver du?', ...signeHub },
      intro: {
        text: 'Du är den där Bärgaren. Hedda sa att du skulle dyka upp. Jag sköter Flottans radio – det är jag som ser till att tolv tak vet att de inte är ensamma. Hedda bestämmer. Jag delar ut jobben hon inte hinner med.',
        ...signeHub,
      },
      om: {
        text: 'Jag var telegrafist på en lastpråm innan vattnet. Sedan var jag telegrafist på en lastpråm som sjönk. Nu sitter jag här och pratar med folk jag aldrig träffat om väder jag inte kan göra något åt.',
        mer: 'Varför Flottan?',
        ...back,
      },
      om2: {
        text: 'För att någon sa "ingen ska drunkna ensam" i radion en natt när jag satt på ett tak och väntade på att det skulle ta slut. Det var Hedda. Hon ljög inte. Det är ovanligt nog att stanna för.',
        ...back,
      },
      ebb: {
        text: 'Ett maskineri som sänker havet? Om det finns ska det delas. Lite vatten undan från varje tak, inte allt från ett. Hedda säger att det är det enda rättvisa. Jag säger att det är det enda som inte slutar i krig.',
        kritik: 'Lite åt alla betyder att ingen blir torr.',
        ...back,
      },
      ebb_sanning: {
        text: 'Du har varit nere i HALCYON. Det syns på dig. EBB sänker vattnet här genom att höja det där. Så frågan är inte om någon ska drunkna. Frågan är vem. Flottan säger: ingen ska få allt, och ingen ska få allt vatten.',
        kritik: 'Det låter fint. Det låter också som en ursäkt för att aldrig välja.',
        pappa: 'Min pappa arbetade på HALCYON.',
        ...back,
      },
      ebb_ilse: {
        text: 'Du har hittat din syster. Och hon bygger EBB åt Konsortiet. Jag ska inte låtsas att det inte svider här. Men ingenjörer bygger det de får betalt för att bygga. Det är vi andra som bestämmer vad det blir.',
        kritik: 'Ni har inget att bestämma med. Ni har en radio.',
        ilse: 'Vad skulle Flottan göra med Ilse?',
        ...back,
      },
      kritik: {
        text: 'Ja. Vi är långsamma, vi är fattiga och vi röstar om allt, även om vem som ska rösta. Men när vi tar fel tar vi fel tillsammans, och ingen sitter torr i ett glastorn och tittar på.',
        ...back,
      },
      pappa: {
        text: 'Då vet du mer än jag om hur sånt här går till. Folk som menade väl och räknade fel. Jag klandrar inte honom. Jag klandrar dem som läste räkningen och skrev under ändå.',
        ...back,
      },
      ilse: {
        text: 'Ta hem henne. Ge henne ett tak och en verktygslåda. Om hon kan bygga EBB kan hon bygga det så att det går långsamt och åt alla håll. Det är det enda vi vill ha av henne. Och att hon äter ordentligt.',
        ...back,
      },
      arbete: { text: 'Inte än. Hitta först det där spåret efter din syster – kom tillbaka när du vet var hon är, så har jag saker åt dig.', ...back },
      smaare: { text: 'Det finns inget mindre kvar. Bara det stora.', ...back },
      erbjud1: {
        text: 'Taken kan inte prata med varandra. Sändaren uppe i Östra fyren dog i vintras – sändarröret sprack. Konsortiets reläantenn har rör av samma sort, och Färjevrakets radiohytt hade ett när färjan gick. Hämta ett, sätt i det, få liv i fyren.',
        ja: 'Jag fixar ett rör och tänder fyren.',
        fraga: 'Varför är det så viktigt med en radio?',
        nej: 'Inte nu.',
      },
      detalj1: {
        text: 'För att en flotte som bryter masten mitt på sjön annars ligger där tills någon råkar se den. Med fyren igång hör alla tak varandra. Även Rostkrokarna, förstås. Öppen radio är öppen för alla. Det är liksom poängen, och liksom problemet.',
        ja: 'Okej. Ett rör, en fyr.',
        nej: 'Jag funderar på det.',
      },
      ja1: { text: 'Bra. Akta drönarna vid antennen – de skjuter först och frågar aldrig. Och i färjan bor krabbor som har bott där längre än du har levt.', ok: 'Uppfattat.' },
      pagar1: { text: 'Ett sändarrör, in i sändaren i Östra fyren. Fyren står där den har stått i hundra år. Den har inte flyttat på sig.', ok: 'Jag är på väg.' },
      lamna1: {
        text: 'Jag hörde dig! Först brus, sedan skottlossning, sedan någon som svor på rostkroksdialekt. Vackraste sändning jag hört på år. Fyren lever, och Rostkrokarna vet nu att vi inte ger upp den. Här – din del.',
        ok: 'Det var en lång kväll.',
      },
      lamna1_dold: {
        text: 'Sändaren går – på en bärvåg som ingen utan vår kodbok hittar. Smart. Säkrare. Och den som driver vilse på sjön utan kodbok kommer aldrig att höra oss. Jag säger inte att det var fel. Jag säger bara att jag kommer att tänka på det.',
        ok: 'Säkerheten först.',
      },
      erbjud2: {
        text: 'Vi skickade en konvojflotte med vattenfilter till en odlare i Kelpskogen, Rut Hägg. Rostkrokarna stoppade den vid sin tullbom utanför Sänkans läger. Skepparen simmade hem. Filtren sitter kvar. Få loss dem och se till att Rut får dem.',
        ja: 'Jag tar hand om konvojen.',
        fraga: 'Vem är Rut Hägg, och varför får hon filter?',
        nej: 'Inte nu.',
      },
      detalj2: {
        text: 'Rut odlar potatis i ett växthus mitt i kelpen. Hon har klarat sig själv i sex år och avskyr allt som har en flagga. Hedda vill ha henne med i Flottan. Jag vill bara att hon ska ha rent vatten. Se om du kan ordna bägge.',
        ja: 'Jag ordnar det.',
        nej: 'Jag funderar på det.',
      },
      ja2: { text: 'Tullbommen ligger på sydsidan av lägret. De har en radio där – de älskar att höra sig själva. Betala, prata eller skjut. Jag frågar inte hur, bara om filtren kom fram.', ok: 'Uppfattat.' },
      pagar2: { text: 'Konvojen. Tullbommen i Sänkan, sedan Växthuset i Kelpskogen. Rut skjuter inte först, men hon tänker på det.', ok: 'Jag är på väg.' },
      lamna2: {
        text: 'Rut har rent vatten och sa tack i radion. Kort, surt och uppriktigt. Det är det mest Rut-aktiga jag hört. Bra jobbat.',
        ok: 'Hon har sin stil.',
      },
      lamna2_ansluten: {
        text: 'Rut Hägg, medlem i Fria Flottan. Jag trodde aldrig att jag skulle säga det högt. Hon begärde att få en egen frekvens och att ingen fick ringa på morgonen. Beviljat. Bra jobbat.',
        ok: 'Hon har sin stil.',
      },
      lamna2_salt: {
        text: 'Du sålde våra filter till henne. Hon betalade, så hon har vatten. Och du har hennes kapsyler. Jag ska inte hålla föredrag. Hedda kommer att göra det åt mig, och hon är bättre på det.',
        ok: 'Affärer är affärer.',
      },
      erbjud3: {
        text: 'Du har hittat din syster. Då vet du också att det snart måste bestämmas vem som vrider på EBB. Hedda vill att det är vi – alla tak tillsammans. Men taken måste stå ihop först, och Rostkrokarna måste sluta skära av oss från varandra. Det här är inte ett jobb. Det är ett löfte.',
        ja: 'Jag står med Flottan. Vad behöver ni?',
        fraga: 'Vad exakt innebär det?',
        smaare: 'Finns det något mindre jag kan göra först?',
        nej: 'Jag är inte redo att välja.',
      },
      detalj3: {
        text: 'Ett upprop över alla tak från fyren, så att folk vet vad som står på spel. Sedan Krokborgen. Antingen dör Kaptenen eller så lägger hans folk ner krokarna. Och när det är gjort står du med oss, inte med Tidvaktarna, inte med Arken. Det går inte att ta tillbaka.',
        ja: 'Jag förstår. Jag är med.',
        nej: 'Jag behöver tänka.',
      },
      ja3: { text: 'Börja med fyren. Säg vad du vill till dem – det är din röst de kommer att minnas. Sedan Krokborgen. Kaptenens styrman, Märta Hake, har skickat trevare. Hon kanske vill prata. Hon kanske vill skjuta. Ofta samma sak hos dem.', ok: 'Fyren först.' },
      pagar3: { text: 'Uppropet från fyren, sedan Krokborgen. Hedda håller ihop taken så länge. Hon har inte sovit sedan i tisdags.', ok: 'Jag är på väg.' },
      lamna3: {
        text: 'Vägen mellan Kransjön och Sänkan är öppen för första gången sedan vattnet kom. Folk ror över bara för att de kan. Nu frågar jag en sista gång, och sedan frågar jag aldrig igen: står du med Fria Flottan när EBB ska delas?',
        ja: 'Ja. Ingen drunknar ensam.',
        inte_an: 'Inte än. Ge mig lite tid.',
      },
      lamna3_kapten: {
        text: 'Kaptenen är död. Krokborgen brinner fortfarande, och hälften av hans folk har redan bytt flagga till vår för att slippa sjunka med honom. Det är inte vackert. Det är gjort. Så – en sista fråga: står du med Fria Flottan när EBB ska delas?',
        ja: 'Ja. Ingen drunknar ensam.',
        inte_an: 'Inte än. Ge mig lite tid.',
      },
      lamna3_skrack: {
        text: 'Taken kom. Alla. Med båtshakar och harpuner och skräck i ögonen, för att du sa att Arken ska dränka dem i natt. Det fungerade. Jag vet inte vad vi säger till dem när natten kommer och går. Men vi är fler än någonsin. Står du med Fria Flottan?',
        ja: 'Ja. Ingen drunknar ensam.',
        inte_an: 'Inte än. Ge mig lite tid.',
      },
      edsvuren: {
        text: 'Då sänder jag det i kväll. "Bärgaren står med taken." Hedda kommer att säga något kort och tjurigt, och sedan kommer hon att gråta när ingen ser. Gå och gör färdigt det här. Vi håller ljuset tänt.',
        ok: 'Håll det tänt.',
      },
      vanta3: { text: 'Du har gjort mer för taken än de flesta. Men det som återstår beror på din syster. Hitta henne först. Sedan pratar vi om vem som ska vrida på havet.', ...back },
      vald: { text: 'Taken frågar efter dig varje kväll i radion. Jag säger att du är ute och gör det du lovade. Gör det.', ...back },
      stangd: { text: 'Du har valt någon annan. Jag förstår varför, eller så förstår jag inte. Det spelar ingen roll nu. Radion är öppen om du drunknar. Det är den för alla.', ...back },
      fientlig: {
        text: 'Nej. Du har gjort nog mot de här taken. Hedda har sagt att du inte är välkommen, och jag håller med henne för en gångs skull.',
        bot: 'Trehundra kapsyler till vattenkassan. Som ursäkt.',
        tala: 'Jag gjorde fel. Låt mig visa att jag kan göra rätt.',
        hej: 'Då går jag.',
      },
      forlat: { text: 'Okej. Det betyder inte att jag glömmer. Det betyder att jag pratar med dig igen.', tillbaka: 'Tack.' },
      tala_fel: { text: 'Snälla ord. Vi har haft gott om dem. Kom tillbaka med något som går att dricka.', hej: 'Jag förstår.' },
    },

    // ------------------------------------------------------------ Kommendör Ragna Lodin (Tidvaktarna)
    fl_tidvakt_kommendor: {
      start: { text: 'Kommendör Lodin. Stå still när du pratar med mig, Bärgare. Det blåser nog här ute ändå.', ...lodinHub },
      hub: { text: 'Fortsätt.', ...lodinHub },
      hub_van: { text: 'Bärgaren. Bra. Vaktposten anmälde dig redan vid revet. Du är en av få som de inte siktar på längre.', ...lodinHub },
      intro: {
        text: 'Du har tagit dig ut till Sista fyren genom stormen. Antingen är du kompetent eller dum. Vi har användning för bägge, i olika roller. Kommendör Ragna Lodin, Tidvaktarna. Vi samlar det som dränkte världen så att det inte gör om det.',
        ...lodinHub,
      },
      om: {
        text: 'Tidvaktarna började som HALCYONs säkerhetsstyrka. Vi skulle skydda projektet. Projektet dränkte staden. Sedan dess skyddar vi staden från projektet. Det är samma uniform, bara med andra ord på ärmen.',
        mer: 'Och de ni tar teknik ifrån?',
        ...back,
      },
      om2: {
        text: 'De får behålla sina liv. Det är fler än HALCYON lät oss behålla. En vattenrenare i fel händer är en vattenrenare. En geomotor i fel händer är ett nytt hav. Vi drar inte gränsen snyggt. Vi drar den.',
        ...back,
      },
      ebb: {
        text: 'EBB ska under lås. Inte användas, inte förstöras – låsas. Någon måste kunna hålla handen på spaken utan att vrida på den. Det är det enda svaret som inte slutar med att någon dränker någon.',
        kritik: 'Och den som håller spaken är ni.',
        ...back,
      },
      ebb_sanning: {
        text: 'Du har läst arkivet i HALCYON. Då vet du det vi har vetat i fyrtio år: EBB flyttar vatten, den tar inte bort det. Varje centimeter torr mark betalas i någon annans källare. Därför låser vi. Inte för att vi vet bäst, utan för att ingen gör det.',
        kritik: 'Ni låser in allt ni inte förstår. Det kallas att samla på saker.',
        pappa: 'Min pappa var ingenjör på HALCYON.',
        ...back,
      },
      ebb_ilse: {
        text: 'Din syster har kalibreringsnyckeln och har frivilligt ställt den till Konsortiets förfogande. Jag ska vara ärlig: i mina papper står hon som ett hot. Det är inget personligt. Det står jag också, i vissa papper.',
        kritik: 'Hon är inget hot. Hon är en ingenjör som blev lurad.',
        ilse: 'Vad gör ni med henne om ni vinner?',
        ...back,
      },
      kritik: {
        text: 'Ja. Vi är de som låser. Det gör oss obekväma och ibland fel. Men titta dig omkring och räkna de katastrofer som orsakats av för många lås. Jag väntar.',
        ...back,
      },
      pappa: {
        text: 'Då kanske jag stod vakt utanför hans labb. Jag kommer inte ihåg ansiktena, bara passerkorten. Han gjorde sitt jobb. Vi gjorde vårt. Ingen av oss stoppade det. Det är därför jag fortfarande har uniformen på mig.',
        ...back,
      },
      ilse: {
        text: 'Skyddsförvar. Hon får en verkstad, vakter och aldrig mer en kalibreringsnyckel. Det är inget fängelse. Det är bara väldigt likt ett. Jag har sett vad som händer med folk som vet hur EBB fungerar och går fritt.',
        ...back,
      },
      arbete: { text: 'Inte ännu. Du jagar fortfarande din syster genom halva stan. Kom tillbaka när du vet mer – vi ger inte uppdrag till folk som springer åt alla håll.', ...back },
      smaare: { text: 'Det finns inga mindre uppdrag kvar. Bara det som avgör.', ...back },
      erbjud1: {
        text: 'I Helikoptertornet på Glasrevet sitter en minnesmodul från HALCYON. Fältdata från innan vattnet. Konsortiets vakter letar efter den. Hämta den före dem.',
        ja: 'Jag hämtar modulen.',
        fraga: 'Vad finns på den?',
        nej: 'Inte nu.',
      },
      detalj1: {
        text: 'Tryckkurvor, kalibreringsvärden, saker som gör EBB enklare att starta. Vi tror också att någon har kopplat den till en vattenrenare. Folk är uppfinningsrika när de är törstiga. Det är inte vårt problem.',
        ja: 'Uppfattat.',
        nej: 'Jag funderar på det.',
      },
      ja1: { text: 'Kontorsvåningarna. Konsortiet har vakter där, och de är inte där för att vattna krukväxter. Kom tillbaka med modulen.', ok: 'Uppfattat.' },
      pagar1: { text: 'Modulen. Helikoptertornet. Jag upprepar mig inte en tredje gång.', ok: 'Jag är på väg.' },
      lamna1: {
        text: 'Modulen. Bra. Den går direkt till valvet. Vad den drev innan är inte min sak, och om det var någons vatten så hoppas jag att de har regn. Här är din ersättning.',
        ok: 'Tack, kommendör.',
      },
      lamna1_laga: {
        text: 'Mina spanare säger att du lagade en civil vattenrenare innan du tog modulen. På Tidvaktarnas tid. Med Tidvaktarnas förtroende. Jag skriver inte in det i rapporten. Jag skriver inte in det för att jag hade gjort samma sak. Här är din ersättning.',
        ok: 'Det tog bara en timme.',
      },
      erbjud2: {
        text: 'Containergården i Rostbukten. Rostkrokarna styr den, och hälften av allt som stjäls i bukten passerar där. Vi vill ha en utpost. Rensa ut Holger Rask och hans folk, tänd vår fyr och skriv en rulla över alla som bor där.',
        ja: 'Jag tar hand om gården.',
        fraga: 'En rulla? Över vad?',
        nej: 'Inte nu.',
      },
      detalj2: {
        text: 'Namn, ålder, yrke, skulder, vapen. Folk som står i en rulla kan få ransoner, vård och skydd. Folk som inte står i någon rulla kan få ingenting, för de finns inte. Det är ordning. Ordning känns alltid som förtryck för den som står längst bak i kön.',
        ja: 'Okej. Fyr och rulla.',
        nej: 'Jag funderar på det.',
      },
      ja2: { text: 'Holger Rask är dum men inte galen. Han går om man ger honom rätt anledning. Pengar fungerar, rädsla fungerar, kulor fungerar alltid. Välj.', ok: 'Uppfattat.' },
      pagar2: { text: 'Containergården. Rask ut, fyren tänd, rullan skriven.', ok: 'Jag är på väg.' },
      lamna2: {
        text: 'Fyrtiotvå namn. Tre vapen, ett sjukt barn, sex med Rostkrokskulder. Vi skickar en sköterska och en vaktpatrull i samma båt. Folk som står i en rulla drunknar inte anonymt. Bra jobbat.',
        ok: 'Tack, kommendör.',
      },
      lamna2_falsk: {
        text: 'Trettioen namn. Mina spanare räknade fler eldar än så. Jag frågar en gång: är rullan fullständig?',
        ljug: 'Den är fullständig.',
        erkann: 'Nej. Jag lät bli att skriva in några. De hade skäl att inte finnas.',
      },
      erkand: {
        text: 'Ärligt. Dumt, men ärligt. Patrullen åker ändå, och de kommer att hitta dem. Men jag kommer ihåg att du sa sanningen när det kostade dig något. Det är ovanligt nog att anteckna.',
        ok: 'Jag förstår.',
      },
      erbjud3: {
        text: 'Du har hittat din syster. Då närmar vi oss slutet. Konsortiet tänker starta EBB. Barnen tänker spränga den. Flottan tänker rösta om den. Vi tänker låsa den. Jag behöver någon som kan gå där mina soldater inte kommer fram. Det här är ett åtagande, inte ett uppdrag.',
        ja: 'Jag står med Tidvaktarna. Vad behövs?',
        fraga: 'Vad innebär det i praktiken?',
        smaare: 'Finns det något mindre jag kan göra först?',
        nej: 'Jag är inte redo att välja.',
      },
      detalj3: {
        text: 'Stormreläet skickar Konsortiets behörighetskoder till Djupet. Ta dem. Sedan sätter du vårt lås på EBB:s konsol i Avgrundsstationen. Efter det kan bara en hand vrida på havet. Och du står med oss när det är gjort. Det går inte att ångra.',
        ja: 'Jag förstår. Jag är med.',
        nej: 'Jag behöver tänka.',
      },
      ja3: { text: 'Reläet först. Det skjuter på allt som rör sig, och det som inte rör sig exploderar. Sedan Djupet. Låsmodulen är redan nere – den väntar bara på koderna och på någon med fingrar.', ok: 'Reläet först.' },
      pagar3: { text: 'Koderna från reläet, låset i Avgrundsstationen. Tiden arbetar för Konsortiet, inte för oss.', ok: 'Jag är på väg.' },
      lamna3: {
        text: 'Låset sitter. Konsortiet kan inte starta EBB utan min nyckel, och jag tänker inte låna ut den. Nu frågar jag dig formellt, Bärgare, för det här ska stå i protokollet: står du med Tidvaktarna?',
        ja: 'Ja. Under lås.',
        inte_an: 'Inte än.',
      },
      lamna3_ilse: {
        text: 'Låset sitter. Med två nyckelhållare: jag och Ilse. Du skrev in din syster utan att fråga. Jag borde låta riva ut hela modulen. Men en nyckel som hon måste vrida tillsammans med mig är en nyckel hon inte kan vrida ensam. Det är... acceptabelt. Står du med Tidvaktarna?',
        ja: 'Ja. Under lås.',
        inte_an: 'Inte än.',
      },
      edsvuren: {
        text: 'Antecknat. Välkommen till de få som vet hur tung en nyckel kan vara. Gå nu och se till att den aldrig behöver vridas.',
        ok: 'Kommendör.',
      },
      vanta3: { text: 'Du har gjort ditt för ordningen. Resten avgörs av vad din syster gör. Hitta henne. Sedan pratar vi om lås.', ...back },
      vald: { text: 'Låset håller. Det enda som återstår är att se till att ingen bryter upp det. Det är där du kommer in.', ...back },
      stangd: { text: 'Du har gett ditt ord till någon annan. Jag respekterar ord. Jag respekterar inte valet. Gå i frid, så länge du inte går mot oss.', ...back },
      fientlig: {
        text: 'Du har skjutit på mina soldater. Ge mig ett skäl att inte låta vaktposten avsluta samtalet.',
        bot: 'Trehundra kapsyler till era förråd. Som skadestånd.',
        tala: 'Det var ett misstag. Jag är mer värd för er levande.',
        hej: 'Jag går.',
      },
      forlat: { text: 'Skadeståndet är mottaget. Det betyder inte förlåtelse. Det betyder att jag lyssnar.', tillbaka: 'Det räcker.' },
      tala_fel: { text: 'Nej. Du är värd exakt vad du har gjort. Gå innan jag ändrar mig.', hej: 'Jag går.' },
    },

    // ------------------------------------------------------------ Direktör Edvin Lagerholm (Konsortiet)
    fl_konsortiet_direktor: {
      start: { text: 'Direktör Lagerholm. Var vänlig och ställ dig innanför den gula linjen. Den är där för din skull, inte min.', ...direktorHub },
      hub: { text: 'Fortsätt. Jag har sju minuter.', ...direktorHub },
      hub_van: { text: 'Ah. Bärgaren. Ni har blivit något av en tillgång. Kaffe? Det är riktigt. Ingen annan i staden kan säga det.', ...direktorHub },
      intro: {
        text: 'Så ni är Bärgaren. Ni tog er förbi en spärr som kostade mer än hela Takbyn. Jag är imponerad på samma sätt som man är imponerad av en råtta i ett kassavalv. Edvin Lagerholm, direktör för Arkens infrastruktur. Sätt er.',
        ...direktorHub,
      },
      om: {
        text: 'Jag sköter det som håller Arken torr: pumpar, luft, kontrakt. Fyratusen människor andas här inne för att jag läser siffror noggrant. Utanför andas fler, sämre. Jag sover ändå gott. Det är en färdighet.',
        mer: 'Vad är Konsortiet, egentligen?',
        ...back,
      },
      om2: {
        text: 'Ett bolag som överlevde sin stad. Vi hade kapital, ingenjörer och en byggnad som flöt. Vi har inga illusioner om att vara snälla. Men vi har elektricitet, mediciner och en plan. Hur många andra kan säga det?',
        ...back,
      },
      ebb: {
        text: 'EBB är ett verktyg. Verktyg ska användas av dem som kan underhålla dem. Arken blir torr, staden runt den blir torr, och vi kan börja bygga igen. Ja, vattnet tar vägen någon annanstans. Det gjorde det före EBB också.',
        kritik: 'Ni dränker andra för att själva slippa blöta fötter.',
        ...back,
      },
      ebb_sanning: {
        text: 'Ni har läst arkivet i HALCYON. Då vet ni att EBB aldrig kunde rädda alla. Den kan rädda några ordentligt eller alla dåligt. Vi valde det första. Det kallas triage, och det har räddat fler liv än all god vilja i världen.',
        kritik: 'Triage är när en läkare väljer. Ni är ett bolag.',
        pappa: 'Min pappa arbetade på HALCYON.',
        ...back,
      },
      ebb_ilse: {
        text: 'Er syster. Hon kom inte hit i bojor, vad ni än tror. Vi gav henne ett erbjudande: Kransjön skonas, hennes kunskap används, hennes namn står på första sidan. Hon skrev under. Hon tvekar nu. Det gör alla bra ingenjörer, strax före provkörningen.',
        kritik: 'Ni förde bort henne med drönare.',
        ilse: 'Vad händer med henne efter att EBB startar?',
        ...back,
      },
      kritik: {
        text: 'Ja. Moraliskt är vi inte vackra. Men gå ut och räkna. Vi har den enda fungerande sjukvården inom tio kilometer. Torka er stad först, sedan kan vi diskutera rättvisa. Det är lättare att vara rättvis med torra fötter.',
        ...back,
      },
      pappa: {
        text: 'Då kanske ni har hans namn på er. Vi har hans signatur på fjorton ritningar. Han var bra. Han var också den som skrev minnesanteckningen om att HALCYON skulle stoppas. Den hamnade i en låda. Lådor är farliga.',
        ...back,
      },
      ilse: {
        text: 'Hon får en lägenhet på övre däck, ett laboratorium och ett livslångt kontrakt. Och ett torrt fönster mot en stad som hon själv har räddat. Om hon ångrar sig efteråt kan hon göra det i lugn och ro. Ånger är en lyx. Vi har råd med den.',
        ...back,
      },
      arbete: { text: 'Inte innan ni har en bricka och ett skäl att vara här. Konsortiet anlitar inte folk som simmar in genom avloppet. Kom tillbaka när ni är registrerad.', ...back },
      smaare: { text: 'Det finns inga mindre uppdrag. Vi är bortom småsaker nu.', ...back },
      erbjud1: {
        text: 'EBB behöver mätdata. Tidvattenhöjd, salthalt, tryck. Vi vill ha sensorer på tre platser: Flytmarknaden, Pumphuset i Sänkan och vid Svartvattens kapell. Ni sätter upp dem. Vi betalar.',
        ja: 'Jag sätter upp era sensorer.',
        fraga: 'Bara mätdata?',
        nej: 'Inte nu.',
      },
      detalj1: {
        text: 'Sensorerna har mikrofoner. De är standard. Ljud säger mycket om vågor. Det säger också mycket om människor, men det är en bieffekt vi inte låtsas vara ledsna över. Ni får tycka vad ni vill. Ni får betalt oavsett.',
        ja: 'Okej. Tre sensorer.',
        nej: 'Jag funderar på det.',
      },
      ja1: { text: 'Sensorerna ligger redan på plats i skyddslådor. Ni behöver bara aktivera dem och fästa dem. Var diskret. Folk har oftast inget emot att bli mätta förrän de vet om det.', ok: 'Uppfattat.' },
      pagar1: { text: 'Tre sensorer. Flytmarknaden, Pumphuset, kapellet. Jag har inte bett om en fjärde.', ok: 'Jag är på väg.' },
      lamna1: {
        text: 'Tre sensorer, tre fulla dataströmmar. Vågor, tryck och ett utmärkt samtal om potatispriser. Ni är effektiv. Det värdesätter vi här.',
        ok: 'Det var lätt.',
      },
      lamna1_dov: {
        text: 'Sensorerna sänder tryck och tidvatten. Men någon har klippt mikrofonerna. Vi mäter vatten, inte prat, säger ni? Det är en fin princip. Den kostar er ingenting. Den kostar mig en hel del. Här är er ersättning, i alla fall.',
        ok: 'Ni fick det ni behövde.',
      },
      lamna1_krossad: {
        text: 'En av sensorerna sände tre sekunder av en sko. Sedan ingenting. Vi drar av kostnaden från ert arvode och ert anseende. Jag föreslår att ni bestämmer er för vem ni arbetar åt.',
        ok: 'Olyckor händer.',
      },
      erbjud2: {
        text: 'Vi ska bygga en pumpstation på Torgvraket, mitt på Glasrevet. Där bor sex familjer i en gammal polisbåt. De har ingen rätt att vara där, men det har ingen annan heller. Jag vill ha platsen tom.',
        ja: 'Jag ser till att platsen blir tom.',
        fraga: 'Tom hur?',
        nej: 'Inte nu.',
      },
      detalj2: {
        text: 'Vi har flyttkuponger: plats i arbetslägret vid piren, mat och logi mot tolv timmars skift. Det är ett erbjudande. Vår drönare har också lagt en laddning i polisbåten, för säkerhets skull. Det är också ett erbjudande, på sitt sätt.',
        ja: 'Uppfattat.',
        nej: 'Jag funderar på det.',
      },
      ja2: { text: 'Bodil Strand talar för dem. Hon är envis och inte dum. Det är den farligaste sortens människa att förhandla med. Lycka till.', ok: 'Uppfattat.' },
      pagar2: { text: 'Torgvraket. Tomt. Jag bryr mig inte om hur, men jag bryr mig om när.', ok: 'Jag är på väg.' },
      lamna2: {
        text: 'Torgvraket är tomt, och folket gick därifrån på egna ben. Det är det bästa resultatet, administrativt sett. Ingen klagan, inga fotografier. Ni har förtjänat ert arvode.',
        ok: 'Det var inte vackert.',
      },
      lamna2_sprangt: {
        text: 'Torgvraket är tomt. Mycket tomt. Jag hade inte bett er om det sättet, och jag kommer att förneka att jag någonsin gjorde det. Men effektiviteten kan jag inte klaga på. Här är er ersättning. Tvätta händerna innan ni tar i kaffekoppen.',
        ok: 'Det är gjort.',
      },
      lamna2_takbyn: {
        text: 'Ni flyttade familjerna till Takbyn. Platsen är tom, så kontraktet är uppfyllt. Men ni flyttade problemet till ett tak vi redan har på listan. Det noterar jag.',
        ok: 'Platsen är tom. Det var vad ni bad om.',
      },
      lamna2_varnat: {
        text: 'Ni sprängde båten, men först efter att ha skrikit varning. Familjerna simmade i land med vad de kunde bära, vilket inte var mycket. Det är en kompromiss. Den behagar ingen. Det är så man känner igen bra kompromisser.',
        ok: 'Ingen dog.',
      },
      erbjud3: {
        text: 'Ni har träffat er syster. Hon har förklarat vad EBB kan göra. Nu behöver vi någon som kan föra kalibreringsmatrisen ner till Avgrundsstationen och koppla in den. Våra drönare klarar inte trycket. Ni gör det. Det här är inget uppdrag, det är en anställning. Livslång.',
        ja: 'Jag står med Konsortiet. Ge mig matrisen.',
        fraga: 'Vad händer när den är inkopplad?',
        smaare: 'Finns det något mindre jag kan göra först?',
        nej: 'Jag är inte redo att välja.',
      },
      detalj3: {
        text: 'Då vet EBB vart vattnet ska ta vägen. Arken blir torr, och sedan staden runt den. Kransjön skonas, som vi lovade er syster. Andra platser gör det inte. Det står på kartan. Läs den om ni vill. Ni kommer att stå med oss efteråt. Det går inte att säga upp.',
        ja: 'Jag förstår. Jag är med.',
        nej: 'Jag behöver tänka.',
      },
      ja3: { text: 'Här. Matrisen väger ett och ett halvt kilo och är värd mer än allt ni ägt. Ta den till konsolen i Avgrundsstationen. Tappa den inte. Om ni gör det, dyk efter.', ok: 'Jag tar den ner.' },
      pagar3: { text: 'Matrisen. Avgrundsstationen. Konsolen. Ordningen är inte valfri.', ok: 'Jag är på väg.' },
      lamna3: {
        text: 'EBB är kalibrerad. I morgon börjar vi provkörningen, och om tre år har Arken en trädgård på marknivå. Nu frågar jag formellt, för kontraktets skull: står ni med Konsortiet?',
        ja: 'Ja. Torrt land.',
        inte_an: 'Inte än.',
      },
      lamna3_justerad: {
        text: 'EBB är kalibrerad. Med en avvikelse: någon har flyttat fyrtio centimeter vatten från Sänkan och Kelpskogen ut mot öppet hav. Arken blir torr tre år senare. Jag kommer att låta det passera, för att det är sista gången. Står ni med Konsortiet?',
        ja: 'Ja. Torrt land.',
        inte_an: 'Inte än.',
      },
      edsvuren: {
        text: 'Välkommen. Er bricka uppgraderas till grön. Det betyder dörrar, varmt vatten och att ingen längre frågar var ni kommer ifrån. Gå och avsluta det här. Sedan kan ni vila.',
        ok: 'Direktör.',
      },
      vanta3: { text: 'Ni har varit användbar. Men nästa steg kräver er syster, och hon behöver tid att tänka. Kom tillbaka när ni har pratat med henne.', ...back },
      vald: { text: 'Kontraktet är signerat. Allt som återstår är genomförandet. Det är det enda jag fortfarande oroar mig för.', ...back },
      stangd: { text: 'Ni har valt en annan arbetsgivare. Det är beklagligt men inte personligt. Vakterna eskorterar er ut när ni är klar. De är artiga, så länge ni är det.', ...back },
      fientlig: {
        text: 'Ni står på en lista här inne. Listan är lång och ni står högt. Men jag pratar ändå. Folk på listor är ofta de mest användbara.',
        bot: 'Trehundra kapsyler. Kalla det en administrationsavgift.',
        tala: 'Vi kan vara användbara för varandra. Ni vet det.',
        vidare: 'Låt oss prata affärer ändå.',
        hej: 'Jag går nu.',
      },
      forlat: { text: 'Avgiften är mottagen. Ni står längre ner på listan nu. Det är en stor förbättring.', tillbaka: 'Bra.' },
      tala_fel: { text: 'Nej. Ni är användbar på samma sätt som ett vattenläckage är användbart: det lär en var rören sitter. Gå.', hej: 'Jag går.' },
    },

    // ------------------------------------------------------------ Profeten Hild (Djupets Barn)
    fl_barn_profet: {
      start: { text: 'Kom närmare, vandrare. Vattnet bär dig redan. Du har bara inte märkt det.', ...profetHub },
      hub: { text: 'Havet lyssnar. Fråga.', ...profetHub },
      hub_van: { text: 'Syster, broder – Bärgare. Du luktar salt och blod och djup. Kapellet minns dig. Det minns sällan någon.', ...profetHub },
      intro: {
        text: 'Du kom genom kelpen utan att drunkna. Det är ett tecken, även om du tror att det var skicklighet. Jag är Hild. De kallar mig Profeten, för att någon måste. Vi är Djupets Barn. Vi slutade slåss mot vattnet. Det är vi som vann.',
        ...profetHub,
      },
      om: {
        text: 'Vi är de som stannade kvar när kyrkan sjönk. Vi lärde oss andas längre, se i mörkret, tåla det som växer i vattnet. Resten av staden kallar det mutationer. Vi kallar det svar.',
        mer: 'Och de som inte klarar dopet?',
        ...back,
      },
      om2: {
        text: 'De ligger i kryptan och blir en del av det de sökte. Jag sörjer dem. Jag sörjer också barnen som drunknar på hustaken för att någon ljög om att vattnet skulle sjunka. Vi dödar färre än hoppet gör.',
        ...back,
      },
      ebb: {
        text: 'EBB är hädelse. En maskin som säger åt havet vart det ska gå. Havet tog den här staden för att den trodde att den kunde bestämma över vattnet. Nu vill de göra om det med en större maskin. Den måste sänkas.',
        kritik: 'Det är lätt att avsky en maskin när man inte har barn på ett tak.',
        ...back,
      },
      ebb_sanning: {
        text: 'Du har varit i HALCYON och hört de döda tala i högtalarna. Då vet du. EBB flyttar bara drunkningen. Den som torkar sitt hus fyller sin grannes. Havet är rättvist. Maskinen är det aldrig.',
        kritik: 'Havet är inte rättvist. Det är bara likgiltigt.',
        pappa: 'Min pappa var en av dem i högtalarna.',
        ...back,
      },
      ebb_ilse: {
        text: 'Din syster har nyckeln till hädelsen. Hon vrider den åt Arken. Jag hatar henne inte. Hon är ett barn av land som inte förstått att landet är borta. Men om hon står bredvid maskinen när den sjunker, så sjunker hon.',
        kritik: 'Rör henne och du har mig att göra med.',
        ilse: 'Det finns en annan väg för henne.',
        ...back,
      },
      kritik: {
        text: 'Du har rätt. Det är lätt. Det var lätt för dem som byggde HALCYON också. Lätt att lova torra golv. Jag lovar ingenting. Det är det enda ärliga löftet som finns kvar.',
        ...back,
      },
      pappa: {
        text: 'Då bär du hans skuld i blodet, och havet har redan räknat med den. Var inte rädd. Skuld är bara vatten som inte hittat ut än. Hjälp oss sänka maskinen, så får det rinna.',
        ...back,
      },
      ilse: {
        text: 'Ja. Hon kan lägga ner nyckeln och komma ner till oss. Dopas. Glömma ritningarna. Havet förlåter den som slutar slåss. Det är inte jag som är grym, Bärgare. Det är jag som erbjuder en väg.',
        ...back,
      },
      arbete: { text: 'Du letar fortfarande efter något. Kom tillbaka när du vet vad du letar efter. Havet har tålamod. Jag har lite mindre.', ...back },
      smaare: { text: 'Det finns inget mindre. Bara djupet.', ...back },
      erbjud1: {
        text: 'En av våra noviser, Tuva, ska döpas vid Skolbåten. Hon ska hålla andan vid skolklockan tills havet talar till henne. Någon ska vaka. Någon utifrån. Det är så vi visar att dopet inte är ett mord.',
        ja: 'Jag vakar över dopet.',
        fraga: 'Hur ofta överlever de?',
        nej: 'Inte nu.',
      },
      detalj1: {
        text: 'Oftare än man tror. Mer sällan än jag vill. Tuva är femton och har bett om det i två år. Jag kan inte säga nej till någon som har bett i två år. Jag kan bara be någon stanna bredvid henne.',
        ja: 'Jag stannar bredvid henne.',
        nej: 'Jag funderar på det.',
      },
      ja1: { text: 'Skolbåten ligger på botten utanför förorten. Kryparna i kelpen har ingen respekt för ritualer. Ta med harpun. Och ta med tålamod.', ok: 'Jag går.' },
      pagar1: { text: 'Tuva väntar vid Skolbåten. Hon har väntat i två år. Hon klarar några timmar till.', ok: 'Jag är på väg.' },
      lamna1: {
        text: 'Tuva kom upp. Hon hostar fortfarande, och hon har inte sagt något sedan dess – bara ler. Havet talade till henne. Tack för att du stannade. Det betyder mer än du tror.',
        ok: 'Hon var modig.',
      },
      lamna1_hem: {
        text: 'Tuva har gått hem till sin mor på taken. Du övertalade henne. Jag är inte arg. Havet tar det som är dess. Ibland väntar det bara längre. Gå nu.',
        ok: 'Hon är femton.',
      },
      lamna1_sjalv: {
        text: 'Du tog dopet i hennes ställe. Du hostade svart vatten i en timme och såg något du inte vill berätta om. Jag ser det i dina ögon. Välkommen, Bärgare. Havet kommer ihåg dig nu.',
        ok: 'Jag minns inget.',
      },
      erbjud2: {
        text: 'Konsortiets mast i Kransjön lyssnar. Den hör varje bön och varje viskning och skickar dem till Arken. Häll det här i dess hjärta – havsvatten från kryptan. Låt den lyssna på havet i stället.',
        ja: 'Jag tystar masten.',
        fraga: 'Masten varnar för storm också.',
        nej: 'Inte nu.',
      },
      detalj2: {
        text: 'Ja. Och fiskarna lyssnar på den i stället för på himlen. Havet ger varningar själv, till den som lärt sig se. Konsortiet gav dem en röst i en låda och tog ifrån dem ögonen. Tysta den.',
        ja: 'Okej. Jag tystar den.',
        nej: 'Jag funderar på det.',
      },
      ja2: { text: 'Drönarna kring masten vaktar den. Var tyst som tång. Eller var inte det. Havet bryr sig inte om hur du kommer dit.', ok: 'Jag går.' },
      pagar2: { text: 'Masten lyssnar fortfarande. Jag hör den. Den surrar som en mygga i örat.', ok: 'Jag är på väg.' },
      lamna2: {
        text: 'Tyst. Äntligen. Jag hörde inte masten i morse för första gången på sex år. Bara vågorna. Tack, Bärgare.',
        ok: 'Varsågod.',
      },
      lamna2_storm: {
        text: 'Masten lyssnar inte längre. Men den varnar fortfarande för storm. Du lät den behålla en tunga. Du tror att du räddade fiskare. Kanske gjorde du det. Kanske lärde du dem bara att aldrig se upp. Här, för besväret.',
        ok: 'Det var rätt.',
      },
      erbjud3: {
        text: 'Du har funnit din syster vid maskinen. Nu måste du välja om du vill att den ska leva. Vi tänker sänka den. Vi behöver laddningar och någon som kan placera dem vid tryckpelarna. Detta är inte en uppgift. Det är ett dop. Det sista.',
        ja: 'Jag står med Djupets Barn. Vad behöver ni?',
        fraga: 'Vad innebär det exakt?',
        smaare: 'Finns det något mindre jag kan göra först?',
        nej: 'Jag är inte redo att välja.',
      },
      detalj3: {
        text: 'Sänkladdningar. Rostkrokarna har dem i Ymers buk. Gösta Tull på marknaden säljer dem till den som betalar. Laddningarna ska sitta vid EBB:s tryckpelare. Tre noviser stannar och utlöser dem för hand när det är dags. De har valt det. Och du står med oss efteråt.',
        ja: 'Jag förstår. Jag är med.',
        nej: 'Jag behöver tänka.',
      },
      ja3: { text: 'Gå i havets frid. Laddningarna först, sedan djupet. Noviserna väntar redan vid pelarna. De sjunger. Du kommer att höra dem.', ok: 'Laddningarna först.' },
      pagar3: { text: 'Laddningarna, och pelarna. Noviserna sjunger fortfarande. Deras röster börjar bli hesa.', ok: 'Jag är på väg.' },
      lamna3: {
        text: 'Laddningarna sitter, och noviserna har tagit sina platser. De ber för dig. Nu frågar jag: står du med Djupets Barn när hädelsen sänks?',
        ja: 'Ja. Låt havet få det.',
        inte_an: 'Inte än.',
      },
      lamna3_timer: {
        text: 'Du byggde ett tidur. Noviserna behöver inte stanna. De kom upp och grät, för att de inte fick dö. Jag vet inte om jag ska välsigna dig eller förbanna dig. Havet får avgöra. Står du med Djupets Barn?',
        ja: 'Ja. Låt havet få det.',
        inte_an: 'Inte än.',
      },
      lamna3_sjalv: {
        text: 'Du kopplade utlösaren till din egen hand. Noviserna gick hem. Det är du som ska vrida, när stunden kommer. Det är det modigaste eller det dummaste jag sett. Ofta samma sak. Står du med Djupets Barn?',
        ja: 'Ja. Låt havet få det.',
        inte_an: 'Inte än.',
      },
      edsvuren: {
        text: 'Då är du döpt i det enda dop som räknas. Gå ner i djupet. Lägg maskinen till vila. Havet väntar på dig, som det alltid har gjort.',
        ok: 'Det väntar inte länge till.',
      },
      vanta3: { text: 'Du har gjort mycket för kapellet. Men du har inte sett din syster än. Sök henne. Havet kommer att visa dig var hon står.', ...back },
      vald: { text: 'Kapellet sjunger för dig varje kväll. Det är inte alltid vackert. Det är alltid uppriktigt.', ...back },
      stangd: { text: 'Du har valt en annan väg. Havet förlåter. Jag är inte havet, men jag försöker.', ...back },
      fientlig: {
        text: 'Du har gjort kapellet sorg. Barnen vill sänka dig. Jag har bett dem vänta, men inte länge.',
        bot: 'Trehundra kapsyler till kryptan. För de döda.',
        tala: 'Jag har gjort fel. Låt havet döma mig, inte dina barn.',
        hej: 'Jag går.',
      },
      forlat: { text: 'Gåvan är mottagen. De döda behöver inte kapsyler. De levande gör det. Tala nu.', tillbaka: 'Tack.' },
      tala_fel: { text: 'Havet har redan dömt. Gå innan barnen hör din röst.', hej: 'Jag går.' },
    },

    // ------------------------------------------------------------ fl_flottan_1
    fl_flottan_1_sandare: {
      start: {
        text: 'Sändaren står i lanternarummet, inkilad mellan fyrlinsen och ett fönster utan glas. Någon har tejpat en lapp på den med Signes handstil: "Öppen kanal = alla hör. ALLA." Sändarröret glider in med ett klick.',
        oppen: 'Sänd öppet. Alla ska kunna hitta Flottan.',
        dold: 'Göm signalen på Konsortiets bärvåg så att bara Flottan hör.',
        ga: 'Inte än.',
      },
      oppen: {
        text: 'Det sprakar, brummar – och sedan Signes röst, långt bort: "Fyren lever!" Tre sekunder senare bryter en annan röst in på samma kanal, grov och nöjd: "Tack för att ni sa var ni är." Båtmotorer på väg.',
        ok: 'Då försvarar jag fyren.',
      },
      dold: {
        text: 'Det tar en timme och ett brännsår, men signalen ligger nu inbäddad i Konsortiets egen bärvåg, osynlig för alla utom den som har Flottans kodbok. Signes röst kommer fram, tyst och klar. Ingen annan säger något.',
        ok: 'Klart.',
      },
      gnistor: {
        text: 'Något slår över. Det luktar bränd plast, och sändaren skickar ut allt den har, på alla frekvenser, okrypterat. Signes röst: "Fyren lever!" Sedan en annan: "Tack för att ni sa var ni är." Båtmotorer.',
        ok: 'Det blev öppet ändå. Försvara fyren.',
      },
    },

    // ------------------------------------------------------------ fl_flottan_2
    fl_flottan_2_tullradio: {
      start: {
        text: 'Konvojflotten ligger kedjad vid tullbommen. Radion på bommen sprakar: "Tull, vän. Hundrafemtio kapsyler, eller så tar vi en låda. Eller så tar vi alla lådorna och dig. Det är billigast för oss."',
        betala: '[Betala 150 kapsyler] Här. Släpp flotten.',
        lada: 'Ta en låda. Resten går vidare.',
        bluff: 'De här filtren kommer från pestkvarteret i Sänkan. Vill ni verkligen öppna dem?',
        ga: 'Kom och hämta dem själva.',
      },
      bluff_fel: {
        text: 'Skratt i radion. "Pest? Då bränner vi dem, och dig med. Sista chansen, vän. Kapsyler eller en låda."',
        betala: '[Betala 150 kapsyler] Okej, okej. Här.',
        lada: 'Ta en låda.',
        ga: 'Kom och hämta dem själva.',
      },
      betalt: { text: 'Kedjan rasslar loss. "Trevligt att göra affärer. Kom gärna tillbaka. Med mer kapsyler."', ok: 'Lasta filtren.' },
      lada: { text: 'En av lådorna försvinner in i lägret. Kedjan släpper. "Vi ses nästa konvoj." Två lådor kvar. Rut får vänta på resten.', ok: 'Lasta det som finns kvar.' },
      bluff_ok: { text: 'Tystnad. Någon i lägret viskar något om sina lungor. Kedjan faller i vattnet med ett plask. "Ta dem och försvinn. Och tvätta händerna."', ok: 'Lasta filtren.' },
    },
    fl_flottan_2_rut: {
      start: { text: 'Om du ska sälja något, nej. Om du ska be om något, nej. Om du ska äta upp mina potatisar, då skjuter jag.', vem: 'Vem är du?', hej: 'Jag går.' },
      vem: {
        text: 'Rut Hägg. Jag odlar potatis i ett växthus mitt i ett hav av kelp. Varje fraktion i stan har försökt ta det. Jag har fortfarande alla mina potatisar och de flesta av mina fingrar.',
        hej: 'Imponerande. Jag går nu.',
      },
      leverans: {
        text: 'Är det filtren? Signe sa att de skulle komma för en månad sedan. Jag har druckit regnvatten genom en strumpa sedan dess. Nå? Vad kostar de?',
        ansluta: 'Ingenting. Men Flottan skulle vilja ha dig med.',
        gava: 'Ingenting. De är dina.',
        salja: 'Tvåhundra kapsyler.',
        vanta: 'Ett ögonblick.',
      },
      leverans_tva: {
        text: 'Två lådor? Signe sa tre. Rostkrokarna, gissar jag. De tar alltid en. Nåväl – två lådor är två lådor mer än jag hade i morse. Vad kostar de?',
        ansluta: 'Ingenting. Men Flottan skulle vilja ha dig med.',
        gava: 'Ingenting. De är dina.',
        salja: 'Tvåhundra kapsyler.',
        vanta: 'Ett ögonblick.',
      },
      ansluta_fel: {
        text: 'Ha. Där kom det. Gratis filter, och sedan en flagga på mitt tak. Nej tack. Men jag tar filtren. Hälsa Signe att jag tackar och att jag inte går med i något.',
        ok: 'Jag hälsar henne.',
      },
      ansluten: {
        text: 'Ni fraktade filter genom en rostkroksspärr för någon som aldrig gjort något för er. Det är antingen dumt eller anständigt. Okej. Jag går med. Men om Hedda försöker hålla möte i mitt växthus slänger jag ut henne.',
        ok: 'Välkommen till Flottan.',
      },
      gava: {
        text: 'Inga villkor? Ingen flagga? Det har ingen gjort sedan vattnet kom. Jag vet inte vad jag ska säga. Tack. Hälsa Signe att jag kommer ihåg det här.',
        ok: 'Jag hälsar henne.',
      },
      salt: {
        text: 'Där kom det. Tvåhundra kapsyler för filter som Flottan skickade gratis. Jag betalar, för att jag måste dricka. Men jag kommer ihåg ditt ansikte.',
        ok: 'Affärer är affärer.',
      },
      efter: { text: 'Vattnet är rent och potatisen växer. Mer än så har jag aldrig begärt av världen.', hej: 'Ha det bra, Rut.' },
    },

    // ------------------------------------------------------------ fl_flottan_3
    fl_flottan_3_sandare: {
      start: {
        text: 'Signes nödsändare står bredvid den gamla. Den är kopplad till alla tak på sjön. När du trycker på knappen hör tolvhundra människor din röst. Vad ska de höra?',
        sanning: 'Säg sanningen: EBB kommer, och den kan bli vår om vi står ihop.',
        skrack: 'Säg att Arken tänker dränka alla tak i natt. De kommer att springa.',
        tal: 'Säg både sanningen och något som får dem att resa sig.',
        ga: 'Inte än.',
      },
      sanning: {
        text: 'Du pratar om EBB, om vatten som flyttar sig, om att någon kommer att få betala och att det inte borde vara samma tak varje gång. När du släpper knappen är det tyst länge. Sedan svarar ett tak. Sedan ett till. Inte alla. Men fler än du trodde.',
        ok: 'Det får räcka.',
      },
      skrack: {
        text: 'Du säger att Arken ska dränka allt i natt. Det är inte sant, inte än. Men taken svarar inom en minut. Alla. Båtar sjösätts över hela sjön. Folk tar med sina barn. Det fungerar, och det kommer att fortsätta fungera precis tills natten tar slut.',
        ok: 'Det fungerade.',
      },
      tal: {
        text: 'Du pratar om pappa, om HALCYON, om att ingen ska drunkna ensam och om att det är dags att mena det. Du hör din egen röst eka från taken runt sjön, där folk har vridit upp volymen. När du släpper knappen sjunger någon. Sedan sjunger fler.',
        ok: 'De kommer.',
      },
      tal_fel: {
        text: 'Du börjar bra och tappar tråden. Det blir mest sanning och lite stammande. Taken svarar ändå, några av dem. Signe säger senare att det lät ärligt. Det var inte en komplimang och inte en förolämpning.',
        ok: 'Det får räcka.',
      },
    },
    fl_flottan_3_styrman: {
      start: {
        text: 'Märta Hake, Kaptenens styrman. Jag pratar med dig för att mitt folk är trött på att dö för hans kistor. Du har fem minuter innan någon på muren bestämmer sig för att skjuta oss båda.',
        amnesti: 'Lägg ner krokarna. Den som gör det får gå fri och vakta Flottans konvojer mot betalning.',
        dod: 'Er kapten är död. Vem följer ni nu?',
        splittrat: 'Halva besättningen har redan läst sidan ur hans skuldbok. Ni vet vad han tog.',
        hot: 'Ge er, annars kommer Flottan med varenda båt den har.',
      },
      amnesti_fel: {
        text: 'Fri? Från Flottan? Ni hängde min bror från en kran förra våren. Nej. Om du vill ha Krokborgen får du ta den över Kaptenens lik.',
        ok: 'Då blir det så.',
      },
      fred: {
        text: 'Hon spottar i vattnet och tittar upp mot muren. Sedan lägger hon sin krok på bryggan. En efter en gör hennes folk likadant, inte alla, men nog. "Om Flottan bryter avtalet", säger hon, "så minns vi var ni bor."',
        ok: 'Vi bryter det inte.',
      },
      hot: {
        text: '"Kom då", säger hon och går tillbaka in. "Kaptenen väntar. Han har väntat länge på någon att döda." Porten stängs bakom henne.',
        ok: 'Då går jag in.',
      },
      efter: { text: 'Avtalet håller. För nu. Prata inte med mig mer än nödvändigt, mitt folk tycker inte att det ser bra ut.', hej: 'Uppfattat.' },
    },

    // ------------------------------------------------------------ fl_tidvakt_1
    fl_tidvakt_1_jonna: {
      start: { text: 'Det här är vårt kontor nu. Vi har en vattenrenare, två barn och inget annat. Låt oss vara.', hej: 'Jag går.' },
      fraga: {
        text: 'Du letar efter den där modulen. Alla gör det. Det är den som driver vår renare. Om du tar den dricker mina barn regnvatten ur stuprören igen. Förra gången fick den yngsta feber i tre veckor.',
        ta: 'Jag är ledsen. Jag tar den.',
        byte: '[Ge ett bilbatteri] Det här driver en enklare renare. Byt mot modulen.',
        laga: 'Låt mig koppla om renaren så att den går utan modulen.',
        ga: 'Jag ska tänka.',
      },
      laga_fel: {
        text: 'Du fumlar med kablarna i en halvtimme. Till slut slocknar renaren helt, och Jonna tittar på dig utan att säga något.',
        ta: 'Det går inte. Jag måste ta den.',
        ga: 'Jag kommer tillbaka.',
      },
      taget: { text: 'Hon kämpar inte emot. Hon kliver bara åt sidan och lägger armen om den yngsta. "Hoppas att det var värt det", säger hon. Det var inte en fråga.', ok: 'Det var inte mitt beslut.' },
      byte: { text: 'Hon vänder på batteriet, nickar och visar hur den gamla renaren kan köras på det. "Det är sämre. Men det är något." Hon ger dig modulen.', ok: 'Det får duga.' },
      laga: {
        text: 'Du löder, svär och löder igen. Till slut brummar renaren utan modulen, på en bypass och en bit tejp. Jonna dricker ett glas, sedan ett till. Hon ger dig modulen utan ett ord. Det behövs inte.',
        ok: 'Det borde hålla ett tag.',
      },
      stulet: { text: 'Du tog den medan vi sov. Barnen vaknade törstiga. Gå.', hej: 'Jag går.' },
      efter: { text: 'Vi klarar oss. Det är allt man kan säga om någon här i tornet.', hej: 'Ta hand om er.' },
    },

    // ------------------------------------------------------------ fl_tidvakt_2
    fl_tidvakt_2_holger: {
      start: {
        text: 'Tidvaktarna skickar en bärgare. Det är nästan rörande. Holger Rask. Det här är min gård. Folk här betalar mig, och jag håller dem levande. Vad tänker Tidvaktarna göra bättre?',
        muta: '[Betala 200 kapsyler] Här. Ta pengarna och lämna gården.',
        hota: 'Tidvaktarna kommer med en pluton. Du kan gå nu, eller bäras härifrån.',
        overtala: 'Tidvaktarna tar över gården i vilket fall som helst. Du kan gå som en rik man eller dö som en dum.',
        strid: 'Ingenting. Jag är här för att ta den.',
      },
      fel: { text: 'Han skrattar och viftar mot sina män på containrarna. "Försök då."', strid: 'Gärna.' },
      muta: { text: 'Han räknar kapsylerna två gånger och visslar. Hans folk börjar packa. "Hälsa Tidvaktarna att gården har varit trevlig. Folket här är deras problem nu."', ok: 'Det är de.' },
      hota: { text: 'Han ser länge på dig. Sedan på sina män. Sedan mot horisonten, som om han redan såg plutonen. "Okej", säger han. "Den här gården var ändå full av råttor."', ok: 'Försvinn.' },
      prat: { text: '"Rik eller död. Du är tydlig, i alla fall." Han ropar på sina män. "Vi flyttar. Någon annanstans finns det alltid folk som behöver skydd."', ok: 'Lycka till med det.' },
    },
    fl_tidvakt_2_rulla: {
      start: {
        text: 'Rullan är en vattentät tavla med Tidvaktarnas sigill. Fyrtiotvå människor står i kö framför dig. Några har skulder till Rostkrokarna, några har vapen de inte vill lämna ifrån sig. En kvinna längst bak håller ett barn som inte ska finnas i några register.',
        sann: 'Skriv in alla, exakt som de är.',
        falsk: 'Skriv in de flesta. Låt några få förbli osynliga.',
        ga: 'Inte än.',
      },
      sann: { text: 'Du skriver namn efter namn. När det är klart står fyrtiotvå människor i Tidvaktarnas rulla. Kvinnan längst bak har gått därifrån innan du hann fram.', ok: 'Det är gjort.' },
      falsk: { text: 'Du skriver trettioen namn. De andra tittar på dig och säger ingenting, vilket är det högsta tack man kan få här. Kvinnan längst bak nickar och försvinner mellan containrarna.', ok: 'Det är gjort.' },
    },

    // ------------------------------------------------------------ fl_tidvakt_3
    fl_tidvakt_3_rele: {
      start: {
        text: 'Reläets kärna surrar i stormen och strömmar data nedåt, mot Djupet. Konsortiets behörighetskoder rullar förbi i grönt på en sprucken skärm.',
        kopiera: 'Kopiera koderna tyst, utan att reläet märker något.',
        riva: 'Slit ut minnesenheten. Snabbt och högt.',
        ga: 'Inte än.',
      },
      larm: {
        text: 'Ett felaktigt kommando. Reläet tjuter. Du hinner slita ut minnesenheten innan luckorna i tornet öppnas och drönare börjar lyfta.',
        ok: 'Ta skydd.',
      },
      kopierat: { text: 'Koderna laddas över till Tidvaktarnas kort. Reläet märker ingenting. Konsortiet kommer inte att veta att någon har läst deras post.', ok: 'Klart.' },
      rivet: { text: 'Minnesenheten lossnar med ett gnistregn. Reläet tjuter och luckorna i tornet öppnas. Drönare lyfter i stormen.', ok: 'Ta skydd.' },
    },
    fl_tidvakt_3_lasning: {
      start: {
        text: 'Tidvaktarnas låsmodul sitter fäst vid EBB:s konsol, svart och ful bredvid HALCYONs vita paneler. Skärmen frågar efter nyckelinnehavare. Det förvalda namnet blinkar: KOMMENDÖR R. LODIN.',
        las: 'Installera låset som det är beställt.',
        bakdorr: 'Installera låset, men lägg in en dold nyckel åt mig själv.',
        ilse: 'Skriv in Ilse som andra nyckelinnehavare.',
        ga: 'Inte än.',
      },
      bakdorr_fel: { text: 'Modulen vägrar. Den är byggd av folk som inte litar på någon, inte ens på dem som installerar den.', las: 'Då installerar jag den som den är.', ga: 'Inte än.' },
      last: { text: 'Låset klickar på plats. EBB:s skärm blir mörk förutom en enda rad: LÅST. NYCKELINNEHAVARE: 1.', ok: 'Det är gjort.' },
      bakdorr: { text: 'Låset klickar på plats. Skärmen säger: NYCKELINNEHAVARE: 1. Det är bara du som vet att det står 2 i koden under.', ok: 'Det är gjort.' },
      ilse: { text: 'Låset klickar på plats. Skärmen säger: NYCKELINNEHAVARE: 2. LODIN, R. — ILSE. Det är första gången du ser hennes namn på en skärm som inte tillhör Konsortiet.', ok: 'Det är gjort.' },
    },

    // ------------------------------------------------------------ fl_konsortiet_1
    fl_konsortiet_1_sensor_a: {
      start: {
        text: 'En vit skyddslåda gömd under en marknadsflotte. Inuti: en tidvattensensor med en liten svart mikrofon. Runt omkring pratar folk om priser, om ränta på skulder, om vem som är otrogen med vem.',
        satt: 'Aktivera sensorn och fäst den.',
        dov: 'Klipp mikrofonen innan sensorn fästs.',
        krossa: 'Krossa sensorn och låtsas att det var en olycka.',
        ga: 'Inte än.',
      },
      fel: { text: 'Mikrofonen sitter ingjuten i samma krets som trycksensorn. Klipp den, och allt slutar fungera.', satt: 'Fäst den som den är.', ga: 'Inte än.' },
      klart: { text: 'Sensorn blinkar grönt en gång och blir sedan osynlig i skuggan under flotten. Marknaden fortsätter prata.', ok: 'Nästa.' },
      dov: { text: 'Du klipper mikrofonen. Sensorn blinkar gult, sedan grönt. Den mäter vatten. Ingenting annat.', ok: 'Nästa.' },
      krossad: { text: 'Sensorn går sönder under klacken med ett tillfredsställande knas. Den hinner skicka tre sekunder data. Mest av din sko.', ok: 'Oj.' },
    },
    fl_konsortiet_1_sensor_b: {
      start: {
        text: 'Skyddslådan sitter fastsvetsad vid Pumphusets intagsrör. Pumparna dunkar. Härifrån hör sensorn både vattnet och folket som sköter maskinerna – och deras klagan över att Konsortiet aldrig betalar för reservdelar.',
        satt: 'Aktivera sensorn och fäst den.',
        dov: 'Klipp mikrofonen innan sensorn fästs.',
        krossa: 'Krossa sensorn och låtsas att det var en olycka.',
        ga: 'Inte än.',
      },
      fel: { text: 'Mikrofonen sitter ingjuten i samma krets som trycksensorn. Klipp den, och allt slutar fungera.', satt: 'Fäst den som den är.', ga: 'Inte än.' },
      klart: { text: 'Sensorn blinkar grönt och smälter in bland rören. Pumparna fortsätter dunka.', ok: 'Nästa.' },
      dov: { text: 'Du klipper mikrofonen. Sensorn blinkar gult, sedan grönt. Den mäter vatten. Ingenting annat.', ok: 'Nästa.' },
      krossad: { text: 'Sensorn krossas mot rörkanten. Den hinner skicka tre sekunder av pumpdunk och en svordom.', ok: 'Oj.' },
    },
    fl_konsortiet_1_sensor_c: {
      start: {
        text: 'Skyddslådan ligger halvt begravd i tången vid kapellets trappa. Inifrån hörs sång, låg och utdragen. Sensorn skulle höra varje bön, varje bikt, varje namn som nämns i kryptan.',
        satt: 'Aktivera sensorn och fäst den.',
        dov: 'Klipp mikrofonen innan sensorn fästs.',
        krossa: 'Krossa sensorn och låtsas att det var en olycka.',
        ga: 'Inte än.',
      },
      fel: { text: 'Mikrofonen sitter ingjuten i samma krets som trycksensorn. Klipp den, och allt slutar fungera.', satt: 'Fäst den som den är.', ga: 'Inte än.' },
      klart: { text: 'Sensorn blinkar grönt och försvinner i tången. Sången fortsätter, nu med en lyssnare till.', ok: 'Nästa.' },
      dov: { text: 'Du klipper mikrofonen. Sensorn blinkar gult, sedan grönt. Den mäter vatten. Sången får vara i fred.', ok: 'Nästa.' },
      krossad: { text: 'Sensorn krossas mot en sten. Den hinner skicka tre sekunder av psalmsång. Någon i Arken kommer att undra.', ok: 'Oj.' },
    },

    // ------------------------------------------------------------ fl_konsortiet_2
    fl_konsortiet_2_bodil: {
      start: { text: 'Polisbåten är full. Vi tar inte emot fler, och vi har inget att sälja. Om du är sjuk, gå någon annanstans.', vem: 'Vem är ni?', hej: 'Jag går.' },
      vem: { text: 'Bodil Strand. Sex familjer bor i den här båten. Vi fiskar, vi lagar nät, och vi håller oss borta från alla med flagga. Det har fungerat i fyra år.', hej: 'Lycka till.' },
      fraga: {
        text: 'Du har en vit väska. Och det har landat en drönare på vår akter i morse som ingen vågar röra. Jag kan räkna. Konsortiet vill ha oss härifrån. Så säg det. Vad ska hända med oss?',
        kuponger: 'Konsortiet erbjuder plats i arbetslägret vid piren. Mat, tak, arbete.',
        takbyn: 'Gå till Takbyn. Fria Flottan tar emot er.',
        sanning: 'Vad har drönaren lämnat på er båt?',
        ga: 'Jag ska tänka.',
      },
      sanning: {
        text: 'Du berättar om laddningen. Bodil blir vit och säger ingenting länge. "Så vi flyttar frivilligt, eller så flyttar vi i bitar. Det är Konsortiets erbjudande."',
        takbyn: 'Gå till Takbyn. Där är ni säkra.',
        ga: 'Jag måste fundera.',
      },
      kupong_fel: {
        text: '"Tolv timmars skift vid piren? Vi har sett dem som går dit. De kommer inte tillbaka, och de som gör det pratar inte." Hon korsar armarna. "Nej."',
        takbyn: 'Gå till Takbyn i stället. Fria Flottan tar emot er.',
        ga: 'Då vet jag inte vad jag kan göra.',
      },
      kuponger: {
        text: 'Bodil tar kupongerna och tittar på dem länge. "Mat och tak", säger hon. "Det är mer än vi har." Familjerna packar under tystnad. Ingen tittar på dig när de går.',
        ok: 'Jag hoppas att det blir bra.',
      },
      takbyn: {
        text: '"Takbyn. Hedda Varg." Bodil smakar på namnet. "Hon låter som någon man inte vill vara skyldig. Men hon låter inte som Konsortiet." Familjerna lastar sina flottar och ror österut innan kvällen.',
        ok: 'Säg att Bärgaren skickade er.',
      },
    },
    fl_konsortiet_2_laddning: {
      start: {
        text: 'Under en presenning på polisbåtens akter: en vit låda med Konsortiets logotyp och en tänd lampa. Fjärrutlösaren svarar på din bricka. Inifrån båten hörs barn som grälar om en sked.',
        sprang: 'Utlös laddningen nu.',
        varna: 'Skrik varning först, ge dem en minut, och utlös sedan.',
        ga: 'Inte än.',
      },
      sprangt: {
        text: 'Smällen är kortare än du trodde. Polisbåten lägger sig på sidan och sjunker långsamt mot torgets botten. Sedan är det tyst. Det är det värsta. Tystnaden.',
        ok: 'Det är gjort.',
      },
      varnat: {
        text: 'Du skriker. Folk vällar ut ur båten, barn under armarna, nät över axlarna. När lampan slocknar är alla i vattnet. Båten sjunker med allt de ägde. Bodil vänder sig om en gång och tittar på dig. Det är nog.',
        ok: 'Ingen dog.',
      },
    },

    // ------------------------------------------------------------ fl_konsortiet_3
    fl_konsortiet_3_uttag: {
      start: {
        text: 'EBB:s konsol vaknar när matrisen närmar sig. På skärmen: en karta över Meridian i blått och rött. Kransjön är grön – skonad. Arken är gul – torrläggning. Sänkan och Kelpskogen lyser röda: +2,1 meter.',
        installera: 'Koppla in matrisen som den är.',
        justera: 'Ändra flödet ut mot öppet hav innan matrisen kopplas in.',
        ga: 'Inte än.',
      },
      justera_fel: {
        text: 'Kalibreringen är signerad. Varje ändring tolkas som sabotage och skulle låsa konsolen. Konsortiet tänkte på det här.',
        installera: 'Koppla in den som den är.',
        ga: 'Inte än.',
      },
      klart: {
        text: 'Matrisen glider in. Kartan stabiliseras. Den röda färgen över Sänkan och Kelpskogen blir mörkare, mer bestämd. EBB vet nu vart vattnet ska.',
        ok: 'Det är gjort.',
      },
      justerad: {
        text: 'Det tar tid. Du flyttar flödet, centimeter för centimeter, ut mot det öppna havet. När matrisen till slut glider in är Sänkan orange i stället för röd. Arken är fortfarande gul. Bara senare.',
        ok: 'Det är något.',
      },
    },

    // ------------------------------------------------------------ fl_barn_1
    fl_barn_1_tuva: {
      start: {
        text: 'Är du den som ska vaka? Jag heter Tuva. Jag ska ner till klockan och hålla andan tills havet pratar. Profeten säger att det gör ont i början och sedan inte alls. Jag tror att det är det som är problemet.',
        hall: 'Jag håller dig i handen hela vägen ner. Jag drar upp dig om det blir för mycket.',
        hem: 'Gå hem, Tuva. Det här är inget du måste göra.',
        sjalv: 'Jag går ner i stället. Du kan berätta för Profeten att havet talade till mig.',
        varfor: 'Varför vill du det här?',
      },
      varfor: {
        text: 'Min mamma bor på ett tak i Sänkan. Hon tror att vattnet ska sjunka. Hon har trott det i femton år. Jag vill inte tro på något som aldrig händer. Havet finns i alla fall.',
        hall: 'Då håller jag dig i handen.',
        sjalv: 'Låt mig gå i stället.',
        hem: 'Din mamma väntar på dig. Gå hem.',
      },
      hem_fel: {
        text: 'Hon skakar på huvudet. "Du förstår inte. Jag har inget hem. Bara det här." Hon vänder sig mot vattnet. Hon kommer att gå, med eller utan dig.',
        hall: 'Då går vi tillsammans.',
        sjalv: 'Låt mig gå i stället.',
      },
      dopt: {
        text: 'Ni dyker. Hon håller din hand så hårt att det gör ont. Vid klockan slutar hon sparka. Du räknar till fyrtio. Hon öppnar ögonen under vattnet och ler. Ni kommer upp. Hon hostar och skrattar och säger "Den sa mitt namn."',
        ok: 'Vad sa den mer?',
      },
      hem: {
        text: 'Hon gråter, sedan skrattar hon, sedan gråter hon igen. "Säg inte till Profeten att jag var rädd." Hon simmar mot förorten, mot taken, mot en mamma som har väntat i femton år.',
        ok: 'Jag säger ingenting.',
      },
      sjalv: {
        text: 'Du dyker. Vid klockan håller du andan tills lungorna brinner, och sedan lite till. Något i det svarta vattnet rör sig. Du minns det inte efteråt. Bara att du hostade svart vatten och att Tuva höll i dig.',
        ok: 'Jag mår bra. Tror jag.',
      },
      efter: { text: 'Havet har pratat. Eller så har det inte det. Men jag är här, och det är något.', hej: 'Ta hand om dig.' },
    },

    // ------------------------------------------------------------ fl_barn_2
    fl_barn_2_mast: {
      start: {
        text: 'Mastens kärna surrar bakom en lucka. Ett rött ljus blinkar: STORMVARNING AKTIV. Bredvid: lyssnarbanden, tio stycken, alla riktade mot Kransjöns tak. Profetens flaska med havsvatten väger tungt i fickan.',
        tyst: 'Häll havsvattnet i kärnan. Allt ska tystna.',
        stormband: 'Skär bara av lyssnarbanden. Låt stormvarningen leva.',
        ga: 'Inte än.',
      },
      fel: { text: 'Banden är sammanflätade. Skär du ett tar du alla, stormvarningen med.', tyst: 'Då häller jag vattnet.', ga: 'Inte än.' },
      tyst: { text: 'Havsvattnet fräser när det rinner in i kärnan. Ljuset slocknar, sedan alla andra ljus. Masten står tyst. Inget lyssnar. Inget varnar.', ok: 'Det är tyst nu.' },
      stormband: { text: 'Banden går av, ett efter ett. Det röda ljuset blinkar kvar: STORMVARNING AKTIV. Arken hör inget mer. Fiskarna kommer att höra stormen komma.', ok: 'Det får räcka.' },
    },

    // ------------------------------------------------------------ fl_barn_3
    fl_barn_3_pelare: {
      start: {
        text: 'EBB:s tryckpelare reser sig ur mörkret, tjocka som torn. Tre noviser sitter på knä vid deras fot och sjunger. När laddningarna sitter ska de stanna och utlösa dem för hand. De har valt det, säger de.',
        offer: 'Placera laddningarna som Profeten beordrat.',
        timer: 'Bygg ett tidur så att ingen behöver stanna.',
        sjalv: 'Koppla utlösaren till min egen hand. Noviserna går hem.',
        ga: 'Inte än.',
      },
      timer_fel: {
        text: 'Laddningarna är gamla och tändarna är Rostkrokarnas – inget vettigt tidur går att koppla på dem. Någon måste trycka.',
        offer: 'Då får noviserna göra det.',
        sjalv: 'Då gör jag det själv.',
        ga: 'Inte än.',
      },
      offer: { text: 'Laddningarna sitter. Noviserna tar sina platser och fortsätter sjunga, lugnare nu. En av dem tackar dig. Hon är inte äldre än Tuva.', ok: 'Det är gjort.' },
      timer: { text: 'Du kopplar ihop gamla tändare med en klocka och tejp. Det kommer att hålla. Noviserna tittar på dig, och sedan på varandra. Ingen av dem vet vad de ska göra med sina liv nu.', ok: 'Gå hem.' },
      sjalv: { text: 'Utlösaren sitter i en kabel som går ända upp till konsolen. När det är dags är det din hand. Noviserna går, långsamt, som om de inte trodde att de fick.', ok: 'Det är min sak nu.' },
    },

    // ------------------------------------------------------------ fl_rostkrok_muta
    fl_rostkrok_muta_gosta: {
      start: {
        text: 'Gösta Tull. Jag tar tull åt dem som tar tull. Det är ett ödmjukt yrke, men pensionen är god. Vad kan jag göra för dig?',
        krokar: 'Berätta om Rostkrokarna.',
        handel: 'Vad säljer du?',
        hej: 'Ingenting just nu.',
      },
      krokar: {
        text: 'Rostkrokarna är som tidvattnet. De kommer, de tar, de går. Man kan inte stoppa dem. Men man kan betala för att de kommer någon annanstans. Eller så kan man se till att de är upptagna med varandra.',
        muta: 'Vad kostar det att få fred med dem?',
        annat: 'Upptagna med varandra?',
        tillbaka: 'Något annat.',
      },
      muta: {
        text: 'Femhundra kapsyler till Kaptenens kista, så slutar de skjuta på dig. De slutar inte stjäla, inte från andra. Men från dig, ja. Rostkrokar håller sitt ord. Det är det enda de håller.',
        betala: '[Betala 500 kapsyler] Här. Ta det till Kaptenen.',
        senare: 'Jag återkommer med pengarna.',
        tillbaka: 'Berätta om det andra sättet.',
      },
      annat: {
        text: 'Kaptenen har en skuldbok i Krokborgens hall. Varje kapsyl hans folk tar in står där. Ryktet säger att siffrorna inte stämmer med vad folk får ut. Hans kvartermästare, Siv, misstänker redan något. Ge mig en sida, så vet alla.',
        ja: 'Jag hämtar en sida.',
        tillbaka: 'Låt mig tänka.',
      },
      annat_ja: { text: 'Hallen, bakom tronen av bildäck. Gå inte in genom huvudporten. Det har aldrig slutat bra för någon som har gjort det.', ok: 'Uppfattat.' },
      pagar: {
        text: 'Pengar eller papper? Mina vänner i Krokborgen börjar bli otåliga. Det är dåligt för affärerna.',
        betala: '[Betala 500 kapsyler] Här. Ta det till Kaptenen.',
        handel: 'Vad säljer du?',
        hej: 'Jag jobbar på det.',
      },
      sida: {
        text: 'Gösta läser sidan och visslar lågt. "Han har tagit en fjärdedel av allt i fyra år. Siv kommer att älska det här. Eller så säljer vi det tillbaka till Kaptenen, och då försvinner Siv i stället. Vad vill du?"',
        sprid: 'Sprid det. Låt besättningen veta vad han gjort.',
        salj: 'Sälj tillbaka det till Kaptenen. Han betalar för tystnad.',
        senare: 'Jag behåller den ett tag.',
      },
      betalt: { text: 'Gösta stoppar kapsylerna i en läderpung och ler. "Kaptenen kommer att bli glad. Du kommer att märka det på att ingen skjuter på dig. Och Flottan på att de skjuter mer på dem."', ok: 'Det får de tåla.' },
      splittrat: {
        text: 'Två dagar senare brinner det i Krokborgen. Halva besättningen följer Siv, halva följer Kaptenen, och båda halvorna tycker att du är den enda ärliga människan i Rostbukten. Det är ett konstigt pris att ha.',
        ok: 'Låt dem slåss.',
      },
      lojal: {
        text: 'Kaptenen betalar bra. Siv hittas en vecka senare under en brygga i Rostbukten. Ingen frågar hur. Rostkrokarna hälsar på dig nu. Det är inte en trevlig hälsning, men det är en hälsning.',
        ok: 'Affärer är affärer.',
      },
      efter: { text: 'Rostkrokarna pratar om dig. Inte gott, inte illa. Det är det bästa man kan hoppas på.', handel: 'Vad säljer du?', hej: 'Ha det bra, Gösta.' },
      handel: { text: 'Inget du har råd med, och inget du behöver. Kom tillbaka när du har ett problem som bara jag kan lösa.', tillbaka: 'Okej.' },
      laddning: {
        text: 'Sänkladdningar? Det kan jag ordna. De kommer från Rostkrokarnas eget förråd, så fråga inte hur. Trehundra kapsyler. Kapellet betalar inte, så det får du göra.',
        kop: '[Betala 300 kapsyler] Ge mig dem.',
        tillbaka: 'Nej tack.',
      },
      kopt: { text: 'En tung låda glider över disken. "Hantera varsamt. Eller inte. Det är ditt problem nu."', ok: 'Tack.' },
    },
  },

  // ================================================================ NPCs
  npcs: {
    fl_flottan_signe: { name: 'Signe Malm' },
    fl_tidvakt_kommendor: { name: 'Kommendör Ragna Lodin' },
    fl_konsortiet_direktor: { name: 'Direktör Edvin Lagerholm' },
    fl_barn_profet: { name: 'Profeten Hild' },
    fl_flottan_2_rut: { name: 'Rut Hägg' },
    fl_flottan_3_styrman: { name: 'Styrman Märta Hake' },
    fl_tidvakt_1_jonna: { name: 'Jonna Ek' },
    fl_tidvakt_2_holger: { name: 'Holger Rask' },
    fl_konsortiet_2_bodil: { name: 'Bodil Strand' },
    fl_barn_1_tuva: { name: 'Novisen Tuva' },
    fl_rostkrok_muta_gosta: { name: 'Gösta Tull' },
  },

  // ================================================================ items
  items: {
    fl_flottan_1_ror: { name: 'Sändarrör', desc: 'Ett glasrör med glödtråd och vakuum. Gammal teknik som överlever för att den är för dum för att gå sönder.' },
    fl_flottan_2_filter: { name: 'Filterlåda', desc: 'En vattentät låda med Flottans vattenfilter. Tre lådor räcker till ett växthus en vinter.' },
    fl_tidvakt_1_modul: { name: 'HALCYON-minnesmodul', desc: 'En tung modul med HALCYONs logotyp och fältdata från innan vattnet. Någon har lött fast en kabel till en vattenrenare på den.' },
    fl_konsortiet_3_matris: { name: 'Kalibreringsmatris', desc: 'En vit kristallmatris i ett stötsäkert fodral. Den säger åt EBB vart vattnet ska ta vägen.' },
    fl_barn_3_laddning: { name: 'Sänkladdningar', desc: 'Tre gamla sänkladdningar med Rostkrokarnas tändare. Instabila, tunga och mer än tillräckliga.' },
    fl_rostkrok_muta_sida: { name: 'Sida ur skuldboken', desc: 'En sida ur Kaptenens skuldbok. Siffrorna stämmer inte, och de stämmer inte till hans fördel.' },
  },

  // ================================================================ placement labels
  story: {
    fl_flottan_1_ror_mast: { label: 'Bryt loss sändarröret' },
    fl_flottan_1_ror_farja: { label: 'Ta sändarröret ur radiohytten' },
    fl_flottan_1_sandare: { label: 'Koppla in sändaren' },
    fl_flottan_2_tullradio: { label: 'Prata i tullradion' },
    fl_flottan_3_sandare: { label: 'Sänd uppropet' },
    fl_tidvakt_1_renare: { label: 'Skruva ut modulen ur vattenrenaren' },
    fl_tidvakt_2_fyr: { label: 'Tänd Tidvaktarnas fyr' },
    fl_tidvakt_2_rulla: { label: 'Skriv rullan' },
    fl_tidvakt_3_rele: { label: 'Öppna reläets kärna' },
    fl_tidvakt_3_lasning: { label: 'Aktivera låsmodulen' },
    fl_konsortiet_1_sensor_a: { label: 'Fäst sensorn' },
    fl_konsortiet_1_sensor_b: { label: 'Fäst sensorn' },
    fl_konsortiet_1_sensor_c: { label: 'Fäst sensorn' },
    fl_konsortiet_2_laddning: { label: 'Undersök laddningen' },
    fl_konsortiet_3_uttag: { label: 'Koppla in matrisen' },
    fl_barn_2_mast: { label: 'Öppna mastens kärna' },
    fl_barn_3_laddning_ymer: { label: 'Ta sänkladdningarna' },
    fl_barn_3_pelare: { label: 'Placera laddningarna' },
    fl_rostkrok_muta_sida: { label: 'Riv ut en sida ur skuldboken' },
  },

  // ================================================================ epilogue
  endings: {
    extra: {
      fl_flottan_radio_oppen: 'Östra fyrens sändare gick öppet varje kväll i många år. Den som drev vilse på sjön kunde alltid hitta Flottan. Rostkrokarna också, och ibland räckte det att de visste att någon lyssnade.',
      fl_flottan_radio_dold: 'Flottans sändare gick på en bärvåg som bara de med kodbok kunde höra. Det var säkert. De som drev vilse utan kodbok hörde bara brus, och några av dem kom aldrig hem.',
      fl_flottan_rut_ansluten: 'Rut Hägg blev Fria Flottans första medlem i Kelpskogen. Hon gick aldrig på ett enda möte, men hennes potatis räddade tre tak genom svältvintern.',
      fl_flottan_rut_gava: 'Rut Hägg gick med i Flottan av egen vilja två år senare. Hon sa att det var för att någon en gång gav henne något utan att be om något tillbaka.',
      fl_flottan_rut_salt: 'Rut Hägg sålde sin potatis till den som betalade mest, livet ut. Hon sa att hon hade lärt sig av den bästa.',
      fl_flottan_upprop_skrack: 'Uppropet om att Arken skulle dränka taken samlade fler än någon trott. När natten gick utan översvämning började folk undra vad mer Flottan hade sagt som inte var sant.',
      fl_flottan_amnesti: 'Märta Hakes folk vaktade Flottans konvojer i många år. De var inte vänliga, och de glömde aldrig vem som var vem. Men de höll avtalet, och det var mer än någon väntat sig.',
      fl_flottan_kaptenen: 'Kaptenen dog i Krokborgen, och hans krok hängde på väggen i Takbyn som en påminnelse. Rostkrokarna splittrades i små gäng. Några blev värre. De flesta blev bara fattigare.',
      fl_tidvakt_jonna_laga: 'Jonna Eks vattenrenare gick på tejp och en bypass i tolv år. Hennes yngsta blev ingenjör. Hon brukade säga att det var för att en främling en gång lagade något utan att få betalt.',
      fl_tidvakt_jonna_byte: 'Jonna Eks familj klarade sig på bilbatteriet och en sämre renare. Det räckte. Det mesta här räcker precis, och inte mer.',
      fl_tidvakt_jonna_tagen: 'Jonna Eks familj lämnade Helikoptertornet samma vinter. Ingen vet vart de tog vägen. HALCYON-modulen låg kvar i Tidvaktarnas valv, och ingen använde den någonsin.',
      fl_tidvakt_rulla_sann: 'Containergårdens rulla var Tidvaktarnas stolthet. Fyrtiotvå namn fick ransoner och vård. Sex av dem fick också besök av folk som ville ha betalt för gamla skulder. Rullan var offentlig.',
      fl_tidvakt_rulla_falsk: 'Elva människor i Containergården fanns aldrig i någon rulla. De fick inga ransoner, men de slapp också frågorna. Kvinnan med barnet lever fortfarande där, någonstans mellan containrarna.',
      fl_tidvakt_rulla_erkand: 'Tidvaktarna hittade de elva som saknades i rullan. Kommendör Lodin såg till att de fick vård i stället för straff. Hon sa att det var för att Bärgaren hade varit ärlig.',
      fl_tidvakt_las_bakdorr: 'Ingen vet att EBB:s lås har en andra nyckel. Bärgaren bär den än i dag och har aldrig använt den. Det är en tung sak att bära, och ingen att berätta det för.',
      fl_tidvakt_las_ilse: 'EBB kunde bara vridas av två händer: kommendörens och Ilses. De träffades en gång om året för att inte vrida den. Det blev en sorts vänskap, till slut.',
      fl_konsortiet_sensorer_dova: 'Några av Konsortiets sensorer mätte bara vatten. Ingen i Arken klagade öppet, men listan över dem som visste något blev kortare än den hade kunnat bli.',
      fl_konsortiet_sensorer_krossade: 'En av Konsortiets sensorer sände aldrig mer än tre sekunder av en sko. Den bilden hängde länge på väggen i Arkens övervakningscentral, med en gul lapp: "Vem?"',
      fl_konsortiet_rojning_sprangt: 'Pumpstationen på Torgvraket byggdes på polisbåtens vrak. Fiskare i Glasrevet säger att man fortfarande kan höra barn som grälar om en sked när tidvattnet vänder.',
      fl_konsortiet_rojning_varnat: 'Familjerna från polisbåten spreds över Glasrevet. Bodil Strand berättade för alla som ville höra om Bärgaren som skrek innan det smällde. Det var aldrig riktigt ett tack.',
      fl_konsortiet_rojning_flyttat: 'Bodil Strands familjer arbetade vid Arkens pir i många år. De fick mat och tak. Några av barnen fick till och med komma innanför porten. Bodil själv gjorde det aldrig.',
      fl_konsortiet_rojning_takbyn: 'Familjerna från polisbåten blev en del av Takbyn. Hedda Varg klagade på trängseln i fyra år och kallade Bodil Strand sin bästa vän på sitt sista möte.',
      fl_konsortiet_justerad: 'Arken blev torr tre år senare än planerat. Sänkan fick fyrtio centimeter mindre vatten än kartan sa. Ingen där vet varför, och ingen i Arken kommer någonsin att berätta.',
      fl_barn_tuva_dopt: 'Tuva blev präst i Svartvattens kapell. Hon döpte trettio noviser och höll var och en i handen hela vägen ner. Alla kom upp. Hon sa att det var det enda hon hade lärt sig av Bärgaren.',
      fl_barn_tuva_hem: 'Tuva gick hem till sin mamma på taken i Sänkan. De väntar fortfarande på att vattnet ska sjunka, tillsammans nu. Det är en annan sak att vänta när man inte är ensam.',
      fl_barn_tuva_sjalv: 'Bärgaren hostade svart vatten i en vecka efter dopet. Ibland, i drömmar, hör Bärgaren fortfarande något i vattnet säga ett namn. Det är inte alltid ens eget.',
      fl_barn_masten_tyst: 'Reläantennen stod tyst i Kransjön resten av sin tid. Den vintern kom tre stormar utan varning. Fiskarna lärde sig läsa himlen igen. Inte alla hann.',
      fl_barn_masten_stormband: 'Reläantennen varnade för storm i många år efter att den slutat lyssna. Fiskarna i Kransjön visste aldrig vem de skulle tacka, så de tackade masten.',
      fl_barn_pelare_offer: 'Tre noviser stannade vid EBB:s pelare när det smällde. Kapellet sjunger deras namn varje år. Sången är vacker. Det hjälper inte mycket.',
      fl_barn_pelare_timer: 'Noviserna som skulle ha dött vid pelarna lever. En av dem blev fiskare, en blev lärare, en gick tillbaka till kapellet. Profeten nämnde aldrig tiduret i sina predikningar.',
      fl_barn_pelare_sjalv: 'Det var Bärgarens hand som sänkte EBB. Djupets Barn kallar det det sista dopet. Bärgaren kallar det ingenting alls, och pratar sällan om den natten.',
      fl_rostkrok_muta: 'Rostkrokarna slutade skjuta på Bärgaren och började skjuta mer på alla andra. Kaptenens kista blev tyngre. Flottan räknade sina förluster och undrade varifrån pengarna kom.',
      fl_rostkrok_splittrat: 'Krokborgen delades i två läger efter att skuldboken kom ut. Siv och Kaptenen slogs om resterna i flera år. Under tiden fick resten av staden andas.',
      fl_rostkrok_lojal: 'Kaptenen styrde Rostkrokarna hårdare än någonsin efter att Siv försvann. Ingen ifrågasatte honom igen. Gösta Tull drog sig tillbaka och sa att han hade sett nog.',
    },
  },
};
