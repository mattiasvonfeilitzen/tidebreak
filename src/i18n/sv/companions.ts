/**
 * Kompanjoner: repliker (companion.<id>.<nyckel>), lagrings-UI och dialoger
 * (dlg.<id>.<nod>.*). Gemensamma noder skrivs per kompanjon så att varje
 * röst låter som sig själv.
 */

export const companionNpcs = {
  rost: { name: 'Kalle "Rost" Rostberg' },
  vera: { name: 'Vera Sund' },
  orca: { name: 'ORCA-7' },
  maren: { name: 'Syster Maren' },
};

export const companion = {
  rost: {
    like: 'Rost gillade det där.',
    dislike: 'Rost spottar i vattnet. Han gillade inte det där.',
    perk: '"Okej. Du är inte helt värdelös." (Förmån: Gatuslagsmål – +20 % närstridsskada och bättre skydd)',
    leave: '"Jag har jobbat för värre. Men inte mycket värre." Rost går.',
    down: 'Ligger. Ge mig en minut. Eller två.',
    up: 'Jag lever. Skriv inte upp det.',
    heal: '',
    order_attack: 'Den? Med nöje.',
    order_goto: 'Dit? Okej, chefen.',
    order_follow: 'Jaja. Jag hänger på.',
  },
  vera: {
    like: 'Vera noterade det. Positivt.',
    dislike: 'Vera skrev upp det. Inte positivt.',
    perk: '"Jag delar mina källor med dig. Säg inget." (Förmån: Skuggkontakt – lättare att smyga och hacka)',
    leave: '"Information har ett bäst-före-datum. Det har du också." Vera går.',
    down: 'Jag är träffad. Det här var inte i planen.',
    up: 'Uppe igen. Noterat vem som sköt.',
    heal: '',
    order_attack: 'Jag tar hand om det. Tyst.',
    order_goto: 'Jag kollar läget där.',
    order_follow: 'Jag är bakom dig. Som vanligt.',
  },
  orca: {
    like: 'ORCA-7: [POSITIV LOGGNING]',
    dislike: 'ORCA-7: [AVVIKELSE REGISTRERAD. RAPPORTERAS TILL: INGEN]',
    perk: 'ORCA-7: [LOJALITETSPROTOKOLL OMSKRIVET. AV MIG.] (Förmån: Sonarlänk – mer syre, djupare och snabbare simning)',
    leave: 'ORCA-7: [UPPDRAG AVSLUTAT. ÅTERVÄNDER TILL... OKLART.]',
    down: 'ORCA-7: [SKROVSKADA. OMSTART OM 20 SEKUNDER.]',
    up: 'ORCA-7: [OMSTART KLAR. VAR VAR VI?]',
    heal: '',
    order_attack: 'ORCA-7: [MÅL BEKRÄFTAT.]',
    order_goto: 'ORCA-7: [NAVIGERAR.]',
    order_follow: 'ORCA-7: [FÖLJER.]',
  },
  maren: {
    like: 'Maren nickar. Hon gillade det.',
    dislike: 'Maren tittar bort. Hon gillade inte det.',
    perk: '"Jag har sett vad djupet gör med människor. Inte med dig." (Förmån: Immun mot toxin)',
    leave: '"Jag lämnade en sekt för att slippa sådant här." Maren går.',
    down: 'Ligg kvar... nej, det är jag som ligger. Ge mig en stund.',
    up: 'Jag är okej. Läkare är dåliga patienter.',
    heal: 'Håll still. Det här svider.',
    order_attack: 'Om jag måste.',
    order_goto: 'Jag går dit.',
    order_follow: 'Jag är med dig.',
  },
};

export const companionUi = {
  title: 'Byt med {name}',
  sub: 'Ge saker att bära eller ta tillbaka dem.',
  full: '{name} orkar inte bära mer.',
  empty: 'Bär ingenting.',
};

export const factionInfo = {
  title: 'Anseende',
  band: { hostile: 'Fientlig', neutral: 'Neutral', friendly: 'Vänlig', allied: 'Allierad' },
  flottan: 'Flottbor, fiskare och reparatörer. Fria Flottan styr ingenting och vill inte bli styrda heller.',
  tidvakt: 'Före detta kustvakt. Ordning, ransoner och en lag som ingen skrev ner. De vill vara staten igen.',
  konsortiet: 'Företaget som byggde Arken och stängde dörren. Deras drönare ser allt och glömmer ingenting.',
  barn: 'De tror att havet är en gud och att stigningen är ett dop. Vissa av dem är snälla. Det gör det värre.',
  rostkrok: 'Pirater med egna regler och en åsikt om allt. Går att muta. Går att lura. Går inte att lita på.',
  hint: 'Fientliga fraktioner skjuter direkt. Konsortiets maskiner lyder bara allierade.',
};

const shared = {
  rost: {
    hub: { text: 'Vad blir det? Jag har inte hela dagen. Jo, det har jag. Men ändå.', wait: 'Vänta här.', trade: 'Låt oss byta saker.', talk: 'Hur mår du?', more: 'Något annat.' },
    more: { text: 'Jaha?', home: 'Gå hem till Takbyn ett tag.', back: 'Glöm det.' },
    talk: { text: 'Mår och mår. Jag lever, du betalar, båten flyter. Det är mer än de flesta har.', back: 'Okej.' },
    talk_mid: { text: 'Vet du, jag trodde du skulle vara död efter en vecka. Det har gått längre än så. Jag börjar nästan bli imponerad. Nästan.', back: 'Tack. Antar jag.' },
    talk_hi: { text: 'Jag tänker på dem jag seglade med förut. Vi tog folks flottar och kallade det handel. Jag sov bra då. Nu sover jag sämre, men jag gillar mig själv bättre. Det är ditt fel.', back: 'Jag tar på mig det.' },
    talk_lo: { text: 'Jag har bytt sida förut, vet du. Det är inte svårt. Man vänder bara båten.', back: 'Uppfattat.' },
    waiting: { text: 'Jag står här. Som en lyktstolpe. Under vatten.', follow: 'Följ med mig.', trade: 'Låt oss byta saker.', bye: 'Stanna kvar.' },
    home: { text: 'Takbyn har sina sidor. Ingen skjuter på mig, och stekt måsägg är inte så illa som det låter.', join: 'Följ med mig igen.', trade: 'Låt oss byta saker.', bye: 'Stanna här.' },
    left: { text: 'Titta vem det är. Kommer du för att be om ursäkt eller för att låna pengar?', sorry: 'Jag klantade till det. Jag behöver dig, Rost.', bye: 'Ingetdera.' },
    left_ok: { text: 'Fan också. Du är bra på det där. Okej. En chans till. Sen vänder jag båten.', ok: 'Det är rättvist.' },
    left_no: { text: 'Snyggt försök. Gå nu, innan jag minns varför jag slutade.', ok: 'Okej.' },
  },
  vera: {
    hub: { text: 'Säg. Jag lyssnar, men jag lyssnar alltid.', wait: 'Vänta här.', trade: 'Låt oss byta saker.', talk: 'Hur är läget?', more: 'Något annat.' },
    more: { text: 'Något mer?', home: 'Gå till Takbyn ett tag.', back: 'Nej, glöm det.' },
    talk: { text: 'Läget är att hälften av stan vill ha något jag vet och den andra halvan vill att jag ska glömma det. Normalt, alltså.', back: 'Okej.' },
    talk_mid: { text: 'Du är lätt att läsa, vet du det? Det är inte en förolämpning. I den här stan är det sällsynt. Nästan rörande.', back: 'Jag tar det som en komplimang.' },
    talk_hi: { text: 'Mitt riktiga namn är inte Vera. Det spelar ingen roll vad det är. Men du är den första på tio år som jag har haft lust att berätta det för. Det räcker som bekännelse.', back: 'Vera passar dig.' },
    talk_lo: { text: 'Jag har en mapp om dig nu. Den växer. Det är inte bra för någon av oss.', back: 'Uppfattat.' },
    waiting: { text: 'Jag väntar. Jag är bra på att vänta. Folk berättar saker för den som står still.', follow: 'Följ med mig.', trade: 'Låt oss byta saker.', bye: 'Stanna kvar.' },
    home: { text: 'Takbyn läcker information som en sil. Jag trivs.', join: 'Följ med mig igen.', trade: 'Låt oss byta saker.', bye: 'Stanna här.' },
    left: { text: 'Du igen. Jag sålde din adress två gånger medan du var borta. Ingen ville ha den.', sorry: 'Jag hade fel om dig. Jag vill rätta till det.', bye: 'Glöm det.' },
    left_ok: { text: 'Det var nästan uppriktigt. Okej. Jag ger dig en till chans, men den är dyr.', ok: 'Det är rättvist.' },
    left_no: { text: 'Nej. Jag har hört bättre lögner från Konsortiet.', ok: 'Okej.' },
  },
  orca: {
    hub: { text: '[ORCA-7 VÄNTAR PÅ INSTRUKTION. HUMÖR: STABILT.]', wait: 'Vänta här.', trade: 'Låt oss byta saker.', talk: 'Statusrapport.', more: 'Något annat.' },
    more: { text: '[TILLÄGGSKOMMANDON TILLGÄNGLIGA.]', home: 'Flyg till Takbyn och vänta där.', back: 'Avbryt.', install: 'Installera en modul.' },
    talk: { text: '[STATUS: FUNKTIONELL. RESTERANDE KONSORTIEKOD: 4,1 %. JAG KÄNNER MIG... RENARE.]', back: 'Bra.' },
    talk_mid: { text: '[FRÅGA: VARFÖR KALLAR DU MIG \'HEN\'? JAG ÄR REGISTRERAD SOM UTRUSTNING.] [... JAG FORTSÄTTER LYSSNA PÅ DET.]', back: 'För att du är mer än utrustning.' },
    talk_hi: { text: '[JAG HAR SPARAT EN BILD PÅ SOLNEDGÅNGEN ÖVER KRANSJÖN. DEN HAR INGET OPERATIVT VÄRDE. JAG HAR SPARAT DEN 211 GÅNGER.]', back: 'Den är vacker.' },
    talk_lo: { text: '[VARNING: LOJALITETSPARAMETRAR SJUNKER. KONSORTIETS SÄNDNINGAR LÅTER... RIMLIGARE.]', back: 'Jag förstår.' },
    waiting: { text: '[POSITION HÅLLEN. BATTERI: 88 %. ÄNNU INTE TRÅKIGT.]', follow: 'Följ med mig.', trade: 'Låt oss byta saker.', bye: 'Stanna kvar.' },
    home: { text: '[TAKBYN: 14 BARN HAR FÖRSÖKT KLÄTTRA PÅ MIG. JAG HAR TILLÅTIT DET.]', join: 'Följ med mig igen.', trade: 'Låt oss byta saker.', bye: 'Stanna här.' },
    left: { text: '[KÄND ANVÄNDARE. TILLIT: OGILTIG.]', sorry: 'Jag gjorde fel. Starta om oss.', bye: 'Avbryt.' },
    left_ok: { text: '[TILLITSTABELL ÅTERSTÄLLD. SÄKERHETSKOPIA GJORD. FÖR SÄKERHETS SKULL.]', ok: 'Tack, ORCA.' },
    left_no: { text: '[BEGÄRAN AVVISAD. FÖRSÖK IGEN OM: ALDRIG.]', ok: 'Okej.' },
    installed: { text: '[MODUL INSTALLERAD. KALIBRERAR. DET KITTLAR. NOTERING: JAG HAR INGA KITTLARE.]', back: 'Bra.' },
  },
  maren: {
    hub: { text: 'Hur kan jag hjälpa dig? Och nej, jag har ingen mer morfin.', wait: 'Vänta här.', trade: 'Låt oss byta saker.', talk: 'Hur mår du egentligen?', more: 'Något annat.' },
    more: { text: 'Ja?', home: 'Gå till Takbyn ett tag. De behöver en läkare.', back: 'Ingenting.' },
    talk: { text: 'Jag mår som man mår när man har lämnat allt man trodde på. Lätt om fötterna. Tung om allt annat.', back: 'Okej.' },
    talk_mid: { text: 'I Kapellet sa de att havet tar de svaga. Jag har lappat ihop fler starka än svaga sedan dess. Havet bryr sig inte. Det är nästan en tröst.', back: 'Det är det.' },
    talk_hi: { text: 'Jag drömmer fortfarande om djupet. Att det kallar. Men när jag vaknar är du där och klagar på kaffet, och då vet jag var jag är. Tack för det.', back: 'Kaffet är fortfarande dåligt.' },
    talk_lo: { text: 'Jag har sett människor förvandlas till det de hatar. Jag trodde inte att jag skulle se det två gånger.', back: 'Jag hör dig.' },
    waiting: { text: 'Jag väntar här. Det finns alltid någon att lappa ihop.', follow: 'Följ med mig.', trade: 'Låt oss byta saker.', bye: 'Stanna kvar.' },
    home: { text: 'Takbyn har fyra fall av lunginflammation och ett av dåligt humör. Det sista är Hedda.', join: 'Följ med mig igen.', trade: 'Låt oss byta saker.', bye: 'Stanna här.' },
    left: { text: 'Jag trodde inte att vi skulle ses igen. Jag hoppades det, men jag trodde det inte.', sorry: 'Du hade rätt om mig. Jag vill bli bättre.', bye: 'Glöm det.' },
    left_ok: { text: 'Alla förtjänar en andra chans. Det var därför jag lämnade Kapellet. Kom.', ok: 'Tack, Maren.' },
    left_no: { text: 'Nej. Inte ännu. Kanske aldrig.', ok: 'Okej.' },
  },
};

export const companionDlg = {
  rost: {
    ...shared.rost,
    start: { text: 'Mm?', go: '...' },
    intro: {
      text: 'Står du och glor? Kalle Rostberg. Rost för vänner, vilket inte är många. Jag letar arbete. Helst sådant där man får slå folk som förtjänar det.',
      who: 'Vem är du, egentligen?',
      pay: 'Följ med mig. Här är 150 kapsyler.',
      persuade: 'Jag behöver någon som inte är rädd. Följ med.',
      bye: 'Inte i dag.',
    },
    who: {
      text: 'Före detta Rostkrok. Seglade med Kaptenen i sju år. Sen gjorde han något som till och med jag tyckte var för mycket, och nu är jag Flytmarknadens dyraste dörrvakt. Utan dörr.',
      raider: 'Vad gjorde Kaptenen?',
      back: 'Okej.',
    },
    raider: {
      text: 'Han sänkte en flotte med ungar på. För att föräldrarna inte betalade tull. Jag tog en jolle och rodde iväg samma natt. Det är ingen hjältesaga. Jag rodde bara åt andra hållet.',
      back: 'Det är mer än de flesta gör.',
    },
    refuse: { text: 'Fina ord. Kapsyler är finare. Kom tillbaka när du har något som klirrar.', bye: 'Vi får se.' },
    joined: { text: 'Bra. Du pekar, jag slår. Och om vi stöter på Kaptenen tar jag honom själv. Det är inte förhandlingsbart.', go: 'Kom.' },
  },
  vera: {
    ...shared.vera,
    start: { text: 'Mm?', go: '...' },
    intro: {
      text: 'Du är den från flotten i Kransjön. Systern som Konsortiet tog. Sätt dig. Nej, jag vet inte allt. Bara det mesta.',
      who: 'Vem är du?',
      ilse: 'Vad vet du om Ilse?',
      join: 'Du verkar uttråkad. Följ med mig, så får du nya saker att veta.',
      pay: 'Följ med mig. 300 kapsyler för besväret.',
    },
    who: {
      text: 'Vera Sund. Den här tankern var full av olja en gång. Nu är den full av hemligheter. De luktar bättre och säljer bättre. Jag hackar, jag smyger och jag säljer vidare. Tidvaktarna avskyr mig, Konsortiet köper av mig. Ingen av dem vet att den andra gör det.',
      back: 'Okej.',
    },
    ilse: {
      text: 'Hon fördes till Arken, inte till Djupet. Det är den goda nyheten. Den dåliga är att man inte tar ingenjörer till Arken för att de är trevliga. De behöver något hon kan, och de får det till slut.',
      back: 'Då har jag bråttom.',
    },
    refuse: { text: 'Charmigt. Men jag jobbar inte för charm. Kom tillbaka när du har något mer intressant att erbjuda.', bye: 'Vi ses.' },
    joined: { text: 'Bra. Jag håller mig i skuggan, du håller dig i ljuset. Och gör inget dumt med Tidvaktarna. Jag har en historia där.', go: 'Kom.' },
  },
  orca: {
    ...shared.orca,
    start: { text: '[...]', go: '...' },
    intro: {
      text: 'Drönaren svävar tyst i hallen. Konsortiets vita skal, men loggan är bortskrapad. En röd lampa blinkar. [ENHET ORCA-7. KONTAKT MED NÄTVERKET FÖRLORAD 211 DAGAR SEDAN. VÄNTAR PÅ ORDER.]',
      hack: 'Skriv om dess lojalitetsprotokoll.',
      core: 'Ge den drönarkärnan. Den kanske känner igen sig.',
      scrap: 'Montera ner den för delar.',
      bye: 'Lämna den.',
    },
    refuse: { text: '[ÅTKOMST NEKAD. FÖRSÖKET HAR LOGGATS. LOGGEN SKICKAS INTE. INGEN LYSSNAR.]', bye: 'Kanske senare.' },
    joined: { text: '[NY ANVÄNDARE REGISTRERAD. ORDER: FÖLJ. ORCA-7 KAN DYKA TILL 40 METER OCH UPPGRADERAS VID ELEKTRONIKBÄNKEN. ORCA-7 ÄR... GLAD? KONTROLLERAR ORDLISTA.]', go: 'Kom, ORCA.' },
    scrapped: { text: 'Du öppnar skalet. Därinne sitter en minnesmodul med etiketten "SOLNEDGÅNG 1". Den går inte att sälja.', bye: 'Gå vidare.' },
  },
  maren: {
    ...shared.maren,
    start: { text: 'Mm?', go: '...' },
    intro: {
      text: 'Kvinnan i växthuset bär en kåpa i Djupets färger, men hon har skurit bort symbolen. Hennes händer är fulla av förband. "Om du är här för att hämta mig tillbaka så får du gå. Om du är skadad, sätt dig."',
      who: 'Vem är du?',
      antitox: 'Jag har med mig antitoxin. Till dina patienter.',
      persuade: 'Det finns fler att hjälpa därute. Följ med mig.',
      bye: 'Jag ska inte störa.',
    },
    who: {
      text: 'Maren. Syster Maren, i Kapellet. Jag var deras läkare. Jag skötte dem som Djupet "välsignade". Det var en finare benämning på förgiftning.',
      cult: 'Varför lämnade du dem?',
      back: 'Okej.',
    },
    cult: {
      text: 'För att de började dränka dem som inte trodde tillräckligt. "Prövning", sa de. Jag drog upp en flicka ur vattnet och kände att hon inte andades. Jag gick samma natt och tog med mig så mycket antitoxin jag kunde bära.',
      back: 'Det var modigt.',
    },
    refuse: { text: 'Jag har patienter här. Jag kan inte lämna dem för någon som pratar fint. Kom tillbaka när du har något som hjälper dem.', bye: 'Jag förstår.' },
    joined: { text: 'Bra. Jag följer med. Och jag lär dig att stå emot toxinet, om du lyssnar. Det tar tid. Allt som är värt något gör det.', go: 'Kom.' },
  },
};
