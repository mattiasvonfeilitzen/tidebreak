/**
 * Dialogtexter: dlg.<dialog>.<nod>.text och dlg.<dialog>.<nod>.<alternativ>.
 * Repliker är skrivna fullt ut – spelaren ser hela meningen, inte en sammanfattning.
 */
export const dlg = {
  ilse_prologue: {
    start: {
      text: 'Där är du ju. Vattnet faller – om en timme ligger bussen på sex meters djup i stället för tio. Jag behöver verktygsväskan som rasade ner i går. Innan Konsortiets båtar kommer tillbaka och börjar fråga saker.',
      dive: 'Jag dyker efter den. Var ligger den?',
      why: 'Varför är en verktygsväska så viktig?',
      sarc: 'Du tappade den. Rent logiskt borde du dyka.',
      secret: 'Vilka frågor? Ilse, du har varit konstig i veckor.',
    },
    hub: {
      text: 'Nå? Tidvattnet väntar inte på oss. Det har det aldrig gjort.',
      dive: 'Okej. Jag dyker.',
      why: 'Berätta igen varför väskan är viktig.',
      secret: 'Vad är det du inte säger?',
    },
    why: {
      text: 'Det är inte väskan. Det är vad som ligger i innerfacket. En kalibreringsnyckel. Pappas gamla grejer från HALCYON-tiden – han sparade allt, du vet hur han var.',
      more: 'HALCYON? Projektet som dränkte stan?',
      ok: 'Pappas skräp. Självklart.',
    },
    why2: {
      text: 'Projektet som skulle rädda stan. Dränkningen var en bieffekt. Det står så i rapporterna i alla fall, med mindre bokstäver. Nyckeln är... viktig för fel människor. Det räcker så.',
      ok: 'Det räcker inte alls, men okej.',
    },
    sarc: {
      text: 'Logiskt sett är det du som har lungor som en säl och jag som har lagat din harpun tre gånger den här månaden. Så logiskt sett: hoppa i.',
      fine: 'Rättvist. Var ligger den?',
    },
    secret: {
      text: 'Konstig. Jag har sovit fyra timmar per natt sedan Konsortiets båt la till vid Pontonen. De frågade efter mig. Med namn. Ingen frågar efter en flottingenjör med namn.',
      push: 'Vad ville de?',
      drop: 'Okej. Vi tar det sen.',
    },
    secret2: {
      text: 'Samma sak som alla vill ha. Att vattnet ska sjunka. Skillnaden är att de tror att de kan få det att hända – och att de inte bryr sig om vart det tar vägen. Hämta väskan. Snälla.',
      ok: 'Jag hämtar den.',
    },
    gear: {
      text: 'Bussen ligger rakt under flotten, lite åt söder. Ta harpunen och båtshaken – muddkrabborna har flyttat in i vraket och de delar ogärna. Och andas innan du dyker. Syremätaren på handleden ljuger aldrig, till skillnad från mig.',
      go: '[Ta utrustningen] Jag är tillbaka innan du hunnit sakna mig.',
    },
    waiting: {
      text: 'Väskan, syster. Bussen, botten, söderut. Kom upp när mätaren blinkar rött, inte efter.',
      bye: 'Jag är på väg.',
    },
    attack: {
      text: 'De är här! Kistan – pappas pistol ligger i kistan! Skjut dem innan de—',
      bye: '[Vänd dig mot drönarna]',
    },
  },
  hedda: {
    start: { text: 'Takbyn. Torka av fötterna, vi har inget golv att slösa på.', bye: 'Jag ska inte störa.' },
    intro: {
      text: 'Du kom simmande från Kransjön med en harpun och blod i ansiktet. Antingen är du plundrare eller i trubbel. Plundrare brukar inte se så ledsna ut.',
      sister: 'Konsortiet tog min syster. En transportdrönare – den flög hitåt.',
      persuade: 'Jag behöver hjälp, och ni behöver uppenbarligen någon som kan dyka och skjuta.',
      tourist: 'Jag är turist. Vad kostar en natt med havsutsikt?',
      who: 'Vem är du?',
    },
    who: {
      text: 'Hedda Varg. Jag håller ihop det här taket, mest med tejp och dåligt humör. Fria Flottan, om du vill ha en fana. Det är mest en flagga och ett löfte om att ingen ska drunkna ensam.',
      sister: 'Konsortiet tog min syster. Har ni sett en drönare?',
      flottan: 'Fria Flottan? Jag trodde ni var en legend.',
    },
    flottan: {
      text: 'Legenden har tolv tak, två fartyg och en radiosändare som går på cykelkraft. Vi ses som en legend av folk som aldrig behövt oss. Vad vill du?',
      sister: 'Min syster. Konsortiet tog henne.',
    },
    tourist: {
      text: 'Natten kostar en hink rent vatten, och vi har inget. Utsikten är gratis. Den är för övrigt mest vatten. Seriöst nu – vad har hänt?',
      sorry: 'Förlåt. De tog min syster. En Konsortiet-drönare.',
    },
    persuade_ok: {
      text: 'Ha. Du har rätt, och du vet om det. Det är irriterande. Här – lappsalva, du blöder på mitt tak. Berätta.',
      next: 'Konsortiet tog min syster. En transportdrönare.',
    },
    persuade_fail: {
      text: 'Det jag uppenbarligen behöver är folk som inte tror att de är oumbärliga. Men vi tar det från början. Vad hände?',
      next: 'Konsortiet tog min syster.',
    },
    drone: {
      text: 'En transportdrönare? Den passerade lågt vid sjutiden, mot Sänkan. Jag kan inte ge dig båtar eller folk, inte nu. Men jag kan ge dig ett tak och svar. Takbyn dör långsamt av törst. Hjälp oss först.',
      deal: 'Vad behöver ni?',
      takbyn: 'Varför dör Takbyn?',
      refuse: 'Min syster har inte tid att vänta på era rör.',
    },
    takbyn: {
      text: 'Regnet räcker inte, filtren är slut och den som kunde laga vattenrenaren gick med Tidvaktarna förra våren. Vi har tolv munnar och fyra sängar. Du förstår matematiken.',
      deal: 'Jag förstår. Vad kan jag göra?',
    },
    refuse: {
      text: 'Din syster sitter i en drönare på väg till Arken eller Sänkan, och du har en harpun och tre kulor. Du kommer inte långt i natt. Sov här. Hjälp till. I gryningen pekar jag ut vägen.',
      deal: 'Okej. Vad behöver ni?',
    },
    deal: {
      text: 'Verkstadsbänken vid västra kanten. Bygg en säng – du behöver den själv – och en regnsamlare. Här är virke och tyg från förrådet. Plasten får du leta upp, Kransjön flyter av den.',
      ok: 'En säng och en regnsamlare. Uppfattat.',
    },
    building: {
      text: 'Säng och regnsamlare. Verkstadsbänken vid västra kanten. Saknar du material: plocka skräp. Allt är skräp, och allt är material.',
      how: 'Hur fungerar bänken?',
      bye: 'Jag fixar det.',
    },
    how: {
      text: 'Ställ dig vid bänken och använd den. Välj vad du vill bygga, sikta, placera. Den tar material ur din packning och plockar isär skräpet åt dig. Det är det enda här som fungerar utan att man svär åt det.',
      bye: 'Tack.',
    },
    report: {
      text: 'Nell har redan fyllt en kastrull ur regnsamlaren. Hon grät lite. Säg inget till henne om det.',
      sankan: 'Drönaren. Du sa att du såg vart den flög.',
      thanks: 'Det var så lite.',
    },
    sankan: {
      text: 'Ner i Sänkan – gamla tunnelbanan under Glasrevet. Vid flod är nedgångarna under vatten. Vid ebb kan man gå rakt in. Kolla tidvattnet i Vågen och gå när havet drar sig undan. Och ta med ljus. Det som bor där nere tycker inte om det.',
      ok: 'Sänkan, vid ebb. Tack, Hedda.',
    },
    after: { text: 'Takbyn står kvar. Det är mer än man kan säga om de flesta tak. Vad behöver du?', bye: 'Bara säga hej.' },
  },
  tomas: {
    start: { text: 'Ser du nätet där? Det var fullt i går kväll. Nu är det tomt och har ett nytt hål. Gissa vem.', nets: 'Vem?', bye: 'Lycka till med nätet.' },
    nets: {
      text: 'Rostkrokarna på utkiken, nordost om här. Taket med brandtrappan och tunnorna som brinner hela natten. Fyra stycken, kanske fem. De tar fisken och skrattar. Jag kan inte skjuta. Kan du?',
      accept: 'Jag tar hand om dem.',
      pay: 'Vad får jag för det?',
      no: 'Inte mitt problem.',
    },
    pay: {
      text: 'Åttio kapsyler och en låda kulor jag bytt till mig. Det är allt jag har. Jag skulle erbjuda fisk, men – ja.',
      accept: 'Det duger. Jag går.',
      no: 'För lite. Lös det själv.',
    },
    waiting: { text: 'Utkiken. Nordost. Röken syns från långt håll. Var försiktig, de skjuter först och plundrar sen.', bye: 'Jag vet.' },
    done: { text: 'Det har varit tyst där borta i natt. Inga eldar. Var det du? Det var det. Här. Som jag lovade.', ok: '[Ta betalningen] Lägg ut nätet igen.' },
    after: { text: 'Nätet är fullt igen. Jag sparar en sill åt dig. En hel.', bye: 'Generöst.' },
  },
  nell: {
    start: { text: 'Försiktigt med kelpen, den är ömtålig. Som alla vi andra.', garden: 'Räcker odlingarna?', bye: 'Jag ska gå runt.' },
    garden: {
      text: 'Räcker? Ha. Det här räcker till sju personer om ingen äter efter tre. Men Sjunkna Konsum – den gamla affären söder om Kranen – har ett kassavalv på bottenvåningen. Konserver, säger folk. Bara att man måste vänta på ebb för att komma in.',
      accept: 'Jag hämtar dem.',
      tide: 'Hur vet jag när det är ebb?',
      no: 'Jag har viktigare saker för mig.',
    },
    tide: {
      text: 'Din handdator, Vågen. Kartfliken har en tidvattentabell. Ebb två gånger om dygnet – vid nio och vid tjugoett, ungefär. Då ligger gatan torr. Vid flod är hela bottenvåningen ett akvarium.',
      accept: 'Uppfattat. Jag hämtar konserverna.',
      no: 'Kanske senare.',
    },
    waiting: { text: 'Tre burkar räcker. Fler om det finns. Kom ihåg: ebb.', bye: 'Jag kommer ihåg.' },
    done: {
      text: 'Är det... sill? Riktig sill? Från före? Ge hit dem innan jag börjar gråta i kelpen.',
      give: '[Ge 3 fiskkonserver] Smaklig måltid.',
      keep: 'Jag behåller dem nog själv.',
    },
    keep: { text: 'Jaså. Ja. Det är ju dina. Jag hoppas de smakar bra.', bye: '[Gå]' },
    after: { text: 'Barnen åt sill i går. Alla hade dill i håret efteråt. Tack.', bye: 'Det var så lite.' },
  },
  bosse: {
    start: {
      text: 'Ny i Takbyn? Bosse Kran, handlare. Allt du ser är till salu, och det mesta är begagnat två gånger. Vattnet stiger, priserna stiger. Det är det enda som går uppåt här i livet.',
      trade: 'Låt mig se vad du har.',
      who: 'Bosse Kran? Är det ditt riktiga namn?',
      discount: 'En vän till Hedda borde väl få vänskapspris?',
      bye: 'Jag tittar bara.',
    },
    again: {
      text: 'Där är du ju igen. Jag visste att du skulle komma tillbaka. Alla kommer tillbaka. Det finns ingenstans att ta vägen.',
      trade: 'Visa varorna.',
      rumors: 'Hört något intressant på sistone?',
      discount: 'Vi är ju gamla bekanta nu. Ska vi inte prata om priserna?',
      bye: 'Vi ses, Bosse.',
    },
    who: {
      text: 'Bosse Kranlund egentligen, men ingen orkar med tre stavelser. Jag körde lyftkranen i Kransjöns hamn i tjugotvå år – containrar från fartyg till kaj. Sen gick kajen under. Nu sitter jag i samma hytt och säljer det som flyter förbi. Samma jobb, egentligen. Bättre utsikt, sämre pension.',
      trade: 'Vad har du till salu då?',
      bye: 'Fin historia. Jag måste gå.',
    },
    rumors: {
      text: 'Rykten kostar normalt en kapsyl styck, men du ser ut som någon som ändå dör snart, så – gratis. Folk har sett ljus nere i Sänkan vid ebb. Blått ljus som inte fladdrar. Och en smugglare sa att Vera Sund på tankern Solvik köper allt med Konsortiets stämpel på. Allt. Till och med frågor.',
      trade: 'Tack. Låt mig se dina varor.',
      bye: 'Jag ska tänka på det.',
    },
    discount_ok: {
      text: 'Ha. Du har tungan i rätt läge, det ska du ha. Okej. Lite rabatt – för att du får mig att skratta, och för att Hedda skäller på mig annars. Säg inget till de andra. De tror redan att jag är snål. De har rätt.',
      trade: 'Då gör vi affärer.',
      bye: 'Jag kommer tillbaka.',
    },
    discount_fail: {
      text: 'Ha! Vänskapspris! Det här är vänskapspriset. Ovänskapspriset är dubbelt så högt och kommer med en svordom. Kom tillbaka när du har något mer att erbjuda än ett leende.',
      trade: 'Värt ett försök. Visa varorna.',
      bye: 'Snålis.',
    },
  },
};
