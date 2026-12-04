/**
 * Settler names, traits, specialisations, jobs, barks and settlement events (docs/SETTLEMENTS.md).
 * Ids follow SettlerTrait / SettlerSpec / SettlerJob in src/data/types.ts.
 * Event parameters: {s} settlement, {n} settler, {m} another settler or settlement,
 * {item} item or build object, {x} a number.
 */
export const settlementsText = {
  names: {
    first: [
      'Agda', 'Alva', 'Asta', 'Berit', 'Britt', 'Dagny', 'Ebba', 'Elsa', 'Frida', 'Gerd',
      'Greta', 'Hjördis', 'Ingeborg', 'Inga', 'Jorunn', 'Karin', 'Liv', 'Maj', 'Märta', 'Ronja',
      'Sigrun', 'Siri', 'Solveig', 'Svea', 'Tove', 'Tyra', 'Ulla', 'Vega', 'Ylva', 'Åsa',
      'Arne', 'Birger', 'Bo', 'Egil', 'Einar', 'Erling', 'Folke', 'Gunnar', 'Halvar', 'Hjalmar',
      'Ivar', 'Jarl', 'Knut', 'Leif', 'Loke', 'Malte', 'Nils', 'Olof', 'Ragnvald', 'Rune',
      'Sixten', 'Sten', 'Sune', 'Sverker', 'Tage', 'Torbjörn', 'Ture', 'Ulf', 'Valdemar', 'Yngve',
      'Alrik', 'Bodil', 'Dag', 'Eira', 'Freja', 'Idun', 'Kai', 'Linnéa', 'Noomi', 'Rasmus',
    ],
    last: [
      'Ahlqvist', 'Berg', 'Björk', 'Dahlgren', 'Ek', 'Falk', 'Grip', 'Hagel', 'Holm', 'Hägg',
      'Kvist', 'Lind', 'Ljung', 'Lövgren', 'Nord', 'Nyberg', 'Ros', 'Sand', 'Sjöberg', 'Skog',
      'Strand', 'Ström', 'Sund', 'Svala', 'Tall', 'Udd', 'Vik', 'Wall', 'Ås', 'Öst',
      'Tångnäve', 'Saltkråka', 'Rostfinger', 'Sillöga', 'Vågbrytare', 'Kölhalare', 'Flytbrygga', 'Ebbsten', 'Plåtöra', 'Torrfot',
      'Gråvatten', 'Måsdotter', 'Pumpson', 'Bojkvist', 'Slemhage',
    ],
  },
  traits: {
    diligent: { name: 'Flitig', desc: 'Arbetar hårdare än någon bett om. Producerar mer och klagar mindre, men blir sur när andra inte gör det.' },
    lazy: { name: 'Lat', desc: 'Har upptäckt att det mesta löser sig om man väntar. Producerar mindre. Är förvånansvärt nöjd med livet.' },
    suspicious: { name: 'Misstänksam', desc: 'Litar inte på nykomlingar, handlare eller väderleksrapporter. Bra vaktinstinkt, dålig sällskapsmänniska.' },
    cheerful: { name: 'Glad', desc: 'Sprider gott humör, vare sig andra vill eller inte. Höjer lyckan för alla i bosättningen.' },
    gloomy: { name: 'Dyster', desc: 'Har sett havet stiga och räknar med att det fortsätter. Sänker stämningen lite, men blir sällan besviken.' },
    quarrelsome: { name: 'Grälsjuk', desc: 'Har åsikter om allt, särskilt om hur andra gör saker. Startar konflikter oftare än andra.' },
    brave: { name: 'Modig', desc: 'Står kvar när räderna kommer. Kämpar bättre på vaktposten och flyr inte.' },
    timid: { name: 'Försagd', desc: 'Gömmer sig under räder och tycker att det är en strategi. Sämre vakt, men överlever ofta.' },
    generous: { name: 'Generös', desc: 'Delar med sig av det lilla som finns. Ber sällan om något själv.' },
    stingy: { name: 'Snål', desc: 'Räknar varje kapsyl två gånger. Ber om mer och ger tillbaka mindre.' },
    curious: { name: 'Nyfiken', desc: 'Petar i allt, särskilt i sådant som surrar. Lär sig snabbt och hittar ibland saker ingen letat efter.' },
    seasick: { name: 'Sjösjuk', desc: 'Mår illa av allt som gungar, vilket i Meridian är det mesta. Trivs bäst högt upp och på fast mark.' },
  },
  specs: {
    technician: { name: 'Tekniker', desc: 'Lagar pumpar, renare och generatorer. Ger bättre bänkrecept och håller vattnet rent.' },
    farmer: { name: 'Odlare', desc: 'Får kelp, potatis och svamp att växa i saltluft. Ger mer mat från varje odling.' },
    guard: { name: 'Vakt', desc: 'Står på vaktposten och menar det. Höjer försvaret när räderna kommer.' },
    trader: { name: 'Handlare', desc: 'Sköter marknadsståndet och vet vad saker kostar, och vad de egentligen kostar.' },
    doctor: { name: 'Läkare', desc: 'Sköter sjukbädden. Lappar ihop bosättare och ger avgiftning åt den som behöver.' },
    smuggler: { name: 'Smugglare', desc: 'Känner vattenvägarna som ingen karta visar. Kan köra en båtkaravan mellan två bosättningar.' },
  },
  jobs: {
    idle: 'Ledig',
    food: 'Odlar mat',
    water: 'Sköter vattnet',
    defense: 'Står vakt',
    shop: 'Sköter ståndet',
    clinic: 'Sköter sjukbädden',
    route: 'Kör karavanen',
  },
  barks: {
    diligent: [
      'Om du inte tänker hjälpa till kan du åtminstone flytta på dig. Jag ska dit du står.',
      'Jag gjorde klart dagens sysslor i går. I dag gör jag morgondagens.',
      'Någon har lämnat en hink mitt på däcket. Igen. Jag tittar inte på någon särskild.',
      'Vila är till för dem som är klara. Jag är aldrig klar.',
    ],
    lazy: [
      'Jag vilar inte. Jag tänker. Det ser likadant ut utifrån.',
      'Havet steg i hundra år utan att någon skyndade sig. Varför skulle jag?',
      'Säg till om det brinner. Annars kan det vänta till i morgon.',
    ],
    suspicious: [
      'Den nya som kom i förrgår. Har du sett hur han tittar på förrådet?',
      'Du kom hit med båt. Var fick du båten ifrån? Jag bara frågar.',
      'Jag räknade burkarna i går kväll. Jag räknade dem i morse också. Jag räknar dem i kväll.',
      'Vänlighet kostar ingenting. Därför misstänker jag den.',
    ],
    cheerful: [
      'Fint väder i dag! Det regnar bara från ett håll.',
      'Vet du vad som är bra med att allt är under vatten? Man behöver aldrig vattna blommorna.',
      'Någon har stulit min sko. Nu har jag en sko mindre att tänka på!',
      'Det blir bättre. Det har jag sagt varje dag i sex år, och en dag får jag rätt.',
    ],
    gloomy: [
      'Havet tar alltihop till slut. Men tack för att du frågar.',
      'Jag drömde om torr mark i natt. Jag vaknade blöt. Som vanligt.',
      'Det är inte så illa. Det kommer att bli det, men det är inte så illa än.',
    ],
    quarrelsome: [
      'Vem har byggt den där väggen? Den är sned. Jag vet att den är sned för jag har mätt den. Två gånger.',
      'Jag säger bara det alla tänker. Någon måste ju, och ingen annan gör det.',
      'Det där är inte hur man knyter en pålstek. Ge hit.',
      'Jag har inget emot folk. Jag har emot det folk gör.',
    ],
    brave: [
      'Låt dem komma. Jag har en båtshake och ett dåligt humör.',
      'Jag har simmat ifrån en ål stor som en buss. Rostkrokar skrämmer mig inte.',
      'Om räderna kommer i natt står jag längst fram. Någon måste ju se dem först.',
    ],
    timid: [
      'Hörde du det där? Nej? Bra. Då var det nog ingenting. Förmodligen.',
      'Jag har lagt en flytväst under sängen. Och en under din. Ifall.',
      'Jag tycker om det här stället. Det är långt från allt som vill äta mig.',
    ],
    generous: [
      'Ta en torkad kelp. Ta två. Jag har ätit.',
      'Om någon behöver en filt har jag en extra. Jag fryser gärna lite.',
      'Det vi har räcker till alla om ingen tar för mycket. Det är hela hemligheten.',
    ],
    stingy: [
      'Det där är min mugg. Ja, jag vet att alla muggar ser likadana ut. Den är ändå min.',
      'Jag sparar inte. Jag förbereder mig.',
      'Tre kapsyler för en spik? Jag minns när de kostade två.',
    ],
    curious: [
      'Jag skruvade isär generatorn i går. Jag har fyra skruvar över. Det går bättre nu, tror jag.',
      'Vad finns det under Djupet? Någon borde dyka och kolla. Inte jag. Någon.',
      'Visste du att krabborna byter skal när det är fullmåne? Jag har räknat. Det stämmer nästan.',
      'Vad är det där du bär på? Får jag hålla i det? Jag lovar att lämna tillbaka det.',
    ],
    seasick: [
      'Det gungar. Säg inte att det inte gungar.',
      'Jag har bott på vatten i elva år och har inte vant mig en enda dag.',
      'Bästa dagen i mitt liv var när jag stod på en riktig sten i tjugo minuter.',
    ],
    happy: [
      'Vet du, jag tror att jag trivs här. Säg inget till någon.',
      'Mat i magen, tak över huvudet och ingen som skjuter på oss. Det är mer än de flesta har.',
      'Jag sov hela natten utan att vakna en enda gång. Det har inte hänt sedan vattnet kom.',
      'Det här stället börjar likna ett hem. Ett blött hem, men ändå.',
    ],
    unhappy: [
      'Jag stannar inte här mycket längre om inget händer. Jag säger det bara.',
      'Maten räcker inte, sängen är kall och ingen lyssnar. Annars är allt bra.',
      'Jag lämnade ett sjunkande hus för att komma hit. Det här sjunker långsammare, men inte mycket.',
      'Är det här vad Fria Flottan menar med frihet? Frihet att vara hungrig?',
    ],
  },
  events: {
    raid: {
      incoming: 'Plundrare närmar sig {s}! Bosättarna samlar ihop det som går att slåss med.',
      won: 'Räden mot {s} slogs tillbaka. Plundrarna lämnade ett par båtshakar och sin självaktning.',
      lost: 'Plundrarna tog sig in i {s}. Hälften av förråden är borta och {x} saker förstörda.',
    },
    creatures: {
      incoming: 'Floden för med sig något till {s}. Det kryper upp ur vattnet.',
      won: 'Varelserna vid {s} är borta. Bosättarna skrubbar slem från däcket.',
      lost: 'Varelserna drog genom {s}. Förråden är plundrade och {x} saker sönderbitna.',
    },
    storm: {
      damage: 'En storm drog över {s} och slet sönder {item}.',
    },
    conflict: {
      start: '{n} och {m} i {s} har slutat prata med varandra. Det är mer högljutt än det låter.',
      resolved: 'Grälet i {s} har lagt sig. Ingen minns riktigt vad det handlade om, vilket är bäst så.',
    },
    request: {
      ask: '{n} i {s} ber om {x} st {item}. Hen säger att det är viktigt. Hen säger alltid det.',
      done: '{n} i {s} fick sina {x} st {item} och ser nästan tacksam ut.',
    },
    arrive: '{n} har kommit till {s} och lagt sin säck vid närmaste lediga säng.',
    leave: '{n} har lämnat {s}. Hen tog sin säck och lite till.',
    hungry: 'Maten är slut i {s}. Bosättarna börjar titta på krabborna med nya ögon.',
    thirsty: 'Det rena vattnet är slut i {s}. Någon har redan börjat koka havsvatten.',
    caravan: {
      arrived: 'Karavanen från {s} har kommit fram till {m}. Lasten är delad.',
      lost: 'Karavanen mellan {s} och {m} kom aldrig fram. Vattnet är inte säkert.',
    },
  },
};
