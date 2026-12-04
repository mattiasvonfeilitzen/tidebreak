/** First-time tips shown in the HUD (game/Game.ts `tip()`); `touch` replaces `key` on touch screens. */
export const tipsText = {
  move: { key: 'WASD går, musen tittar, Mellanslag hoppar och Shift springer.', touch: 'Vänster tumme går, dra på höger sida för att titta.' },
  interact: { key: '[E] pratar, plockar upp och öppnar. Det mesta som går att röra vid visar en text mitt på skärmen.', touch: 'Använd-knappen pratar, plockar upp och öppnar.' },
  pip: { key: '[Tab/I] öppnar Vågen: förråd, dagbok, karta, tidvattentabell och dina byar.', touch: 'Vågen-knappen öppnar din handdator: förråd, dagbok, karta och tidvatten.' },
  shoot: { key: 'Vänsterklick skjuter, högerklick siktar, R laddar om och 1–4 byter vapen. G kastar en granat.', touch: 'Skjut och Sikta sitter till höger. Vapen-knappen byter vapen.' },
  focus: { key: '[Q] Fokus fryser tiden och låter dig sikta på kroppsdelar. Det kostar FP.', touch: 'Fokus fryser tiden och låter dig sikta på kroppsdelar. Det kostar FP.' },
  dive: { key: 'I vattnet: håll C för att dyka och Mellanslag för att stiga. Syret räcker inte för evigt, och djupet trycker.', touch: 'I vattnet: Huka dyker och Hopp stiger. Syret räcker inte för evigt, och djupet trycker.' },
  tide: { key: 'Vattnet stiger och sjunker två gånger per dygn. Vid ebb kan man gå där man annars simmar. Tabellen finns under Karta i Vågen.' },
  boat: { key: 'Skärvan: [E] vid rodret tar dig ombord. Lasten och båtbänken finns på däck.' },
  build: { key: 'Verkstadsbänken öppnar bygget. [B] eller Esc avslutar, R roterar och X river. Delarna tas från packningen och Skärvans last.' },
  settlement: { key: 'Någon har flyttat in. Prata med bosättarna eller ge dem jobb under Byar i Vågen. Mat, vatten och sängar avgör om de stannar.' },
  suit: { key: 'Djuphavsdräkten drivs av kärnceller. [H] kliver ur. Lagning och moddar görs i en av dina bosättningar.', touch: 'Djuphavsdräkten drivs av kärnceller. Kliv ur via Status i Vågen. Lagning och moddar görs i en av dina bosättningar.' },
  toxin: { key: 'Toxin äter din max-HP. Filterpiller, antitox och avgiftningsstationen i Takbyn hjälper.' },
  perk: { key: 'Du har en perkpoäng. Status i Vågen har perktavlan.' },
  companion: { key: '[V] ger order åt sällskapet: sikta på en plats för att skicka dit, på en fiende för att anfalla.', touch: 'Order-knappen ger order åt sällskapet: sikta på en plats eller en fiende.' },
  crippled: { key: 'En skadad kroppsdel gör dig långsammare eller sämre på att sikta. Starka läkemedel och en natts sömn lagar den.' },
};
export type TipId = keyof typeof tipsText;
