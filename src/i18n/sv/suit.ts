/** Djuphavsdräkten: part and mod names, the suit panel and notifications. */
import { SUIT_PARTS, type SuitMark, type SuitSlot } from '../../data/suit';

const MARK: Record<SuitMark, { name: string; desc: string }> = {
  1: { name: 'Rostskal', desc: 'Från innan vattnet kom. Någon har lagat den med cykelslang och förhoppningar.' },
  2: { name: 'Bärgare', desc: 'Bärgningsbolagens arbetsdräkt. Byggd för att hålla i trettio år, och den har hållit i tjugonio.' },
  3: { name: 'Djupvakt', desc: 'Konsortiets egen modell. Den är tyst, varm och betald med andras pengar.' },
};

export const SLOT_NAME: Record<SuitSlot, string> = {
  head: 'Hjälm',
  torso: 'Bålparti',
  armL: 'Vänster arm',
  armR: 'Höger arm',
  legL: 'Vänster ben',
  legR: 'Höger ben',
};

/** Item names for every suit part (`items.suit_m<mark>_<slot>`). */
export const suitItems: Record<string, { name: string; desc: string }> = Object.fromEntries(
  SUIT_PARTS.map((p) => [p.id, { name: `${MARK[p.mark].name}: ${SLOT_NAME[p.slot].toLowerCase()}`, desc: `Del till djuphavsdräkten. ${MARK[p.mark].desc}` }]),
);

export const suitText = {
  name: 'Djuphavsdräkten',
  marks: { 1: MARK[1].name, 2: MARK[2].name, 3: MARK[3].name },
  slots: SLOT_NAME,
  mods: {
    sm_head_lamp: { name: 'Pannlykta', desc: 'Ljus åt rätt håll. Du ser mer, och mer ser dig.' },
    sm_head_sonar: { name: 'Ekolod', desc: 'Pingar mörkret och berättar vad som rör sig. Siktet blir säkrare.' },
    sm_head_scrubber: { name: 'Tryckskrubber', desc: 'Renar luften och tål mer tryck. Djupet blir lite mindre djupt.' },
    sm_torso_plating: { name: 'Pansarplåt', desc: 'Mer stål mellan dig och resten av världen.' },
    sm_torso_coreloop: { name: 'Kärnslinga', desc: 'Återvinner värmen från kärncellen. Den räcker en tredjedel längre.' },
    sm_torso_insulation: { name: 'Isolering', desc: 'Gummi i lager. Ström och vatten blir mindre dödligt tillsammans.' },
    sm_arm_hydraulic: { name: 'Hydraulnävar', desc: 'Slår som en kran. Ungefär lika diskret.' },
    sm_arm_stabiliser: { name: 'Stabilisator', desc: 'Gyron i underarmen. Handen darrar inte längre, i alla fall inte av sig själv.' },
    sm_leg_jets: { name: 'Benjetar', desc: 'Snabbare i vatten. Kärncellen märker det också.' },
    sm_leg_anchor: { name: 'Ankarben', desc: 'Tunga ben som står kvar när något försöker flytta dem.' },
  } as Record<string, { name: string; desc: string }>,
  ui: {
    title: 'Djuphavsdräkten',
    core: 'Kärncell {n} %',
    cells: 'Reservceller: {n}',
    insert: 'Sätt i ny kärncell',
    enter: 'Kliv in',
    exit: 'Kliv ur [H]',
    sealed: 'Tät: egen luft, tål {d} m',
    unsealed: 'Inte tät: hjälm och bålparti måste vara hela',
    empty: '– tom –',
    install: 'Montera',
    remove: 'Ta av',
    repair: 'Laga',
    repairNeed: 'Laga ({c})',
    mod: 'Mod',
    modNone: 'Ingen mod',
    fit: 'Montera mod',
    needSettlement: 'Lagning och mods kräver verktygen i en av dina bosättningar.',
    needArmorer: 'Kräver Rustmästare {n}',
    hp: '{hp}/{max}',
    blockTorso: 'Utan bålparti finns inget att kliva in i.',
    blockCore: 'Kärncellen är tom och du har ingen ny.',
    close: 'Stäng',
  },
  interact: {
    frame: 'Djuphavsdräkt',
    found: 'Undersök dräktramen',
  },
  notify: {
    found: 'En djuphavsdräkt. Rostig, halv och din.',
    enter: 'Dräkten sluter sig. Ljudet av havet blir ett ljud av fläktar.',
    exit: 'Du kliver ur. Världen blir plötsligt större.',
    noExitWater: 'Inte här. Dräkten skulle sjunka utan dig.',
    noExitInside: 'Här inne finns inte plats att lämna den.',
    coreLow: 'Kärncellen: {n} %.',
    coreSwap: 'Ny kärncell isatt. Den gamla är bara en tung sten nu.',
    coreEmpty: 'Kärncellen är tom. Dräkten släpper dig.',
    partBroke: 'Dräktens {part} gick sönder.',
    unsealed: 'Hjälmen läcker. Nu är det din egen luft som gäller.',
    inserted: 'Ny kärncell isatt.',
    repaired: 'Lagning klar: {part}.',
    modded: '{mod} monterad på {part}.',
    installed: '{part} monterad.',
    removed: 'Tog av delen: {part}.',
  },
};
