/** Texts for the radiant quest templates. {loc} is the place the job sends you. */
export const text = {
  quests: {
    rq_clear: {
      title: 'Jobb: Rensa {loc}',
      desc: 'Anslagstavlan i Takbyn: "Något har flyttat in vid {loc}. Det flyttar inte ut av sig självt. Betalning vid leverans av lugn."',
      s10: 'Någon har satt upp en lapp om {loc}. Fem streck och ordet "fortfarande".',
      done: '{loc} är tyst igen. Det brukar inte vara länge.',
      obj: { kill: 'Rensa {loc}' },
    },
    rq_rescue: {
      title: 'Jobb: Fånge vid {loc}',
      desc: 'En flottbo togs vid {loc}. Rostkrokarna vill ha lösen. Takbyn vill hellre betala dig.',
      s10: 'Lappen är skriven med darrig hand: "De har honom vid {loc}. Han är skyldig mig pengar. Snälla."',
      done: 'Fången är fri och på väg hem. Han lovade att betala tillbaka. Det brukar de lova.',
      obj: { guards: 'Ta hand om vakterna vid {loc}', free: 'Släpp fången' },
    },
    rq_deliver: {
      title: 'Jobb: Leverans till {loc}',
      desc: 'En låda förnödenheter ska till {loc}. Ingen frågar vad som är i den. Det är därför den är tung.',
      s10: 'Du har lådan. Den ska till {loc}. Den luktar fotogen och tålamod.',
      done: 'Lådan kom fram. Mottagaren räknade innehållet två gånger och nickade en gång.',
      obj: { drop: 'Lämna förnödenheterna vid {loc}' },
    },
    rq_salvage: {
      title: 'Jobb: Bärga vid {loc}',
      desc: 'Någon har sett en last i vraket vid {loc}. Den går bara att nå när vattnet inte står högt.',
      s10: 'Lasten ligger vid {loc}. Vänta ut floden om du måste – tidvattentabellen finns i handdatorn.',
      done: 'Bärgat. Det mesta var skräp. Det mesta brukar vara det.',
      obj: { cache: 'Bärga lasten vid {loc} (inte vid flod)' },
    },
    rq_defend: {
      title: 'Jobb: Försvara {loc}',
      desc: 'Plundrare har setts på väg mot {loc}. De som bor där har en harpun och goda föresatser. De behöver mer.',
      s10: 'Ta dig till {loc} innan plundrarna gör det.',
      s20: 'De kommer. Håll {loc}.',
      done: '{loc} står kvar. Folk där kommer att prata om dig ett tag. Sedan om vädret.',
      obj: { go: 'Ta dig till {loc}', kill: 'Driv bort plundrarna' },
    },
  },
  dlg: {
    rq_captive: {
      start: { text: 'Gå bort. Eller nej, gå inte bort. Vem är du?', bye: 'Ingen särskild.' },
      free: {
        text: 'Du kom. Ingen kommer. Det är regel nummer ett här ute: ingen kommer. Jag hittar hem själv – säg till Takbyn att jag är skyldig dem en sill.',
        go: 'Spring nu. Och håll dig undan härifrån ett tag.',
      },
    },
  },
  npcs: { rq_captive: { name: 'Fången' } },
  items: { rq_supplies: { name: 'Förnödenheter', desc: 'En spikad låda med Takbyns stämpel. Fotogen, förband och någons hemkokta sylt.' } },
  story: {
    takbyn_jobs: { label: 'Läs anslagstavlan (ta ett jobb)' },
    rq_deliver_drop: { label: 'Lämna förnödenheterna' },
    rq_salvage_cache: { label: 'Bärga lasten' },
  },
};
