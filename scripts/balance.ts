/**
 * `npm run balance`: prints the balance report (weapon DPS, time to kill,
 * enemy threat, loot value, crafting loops and XP pace). Built with Vite's
 * SSR mode so the game's data modules load as they are.
 */
import { analyse, median } from '../src/tools/balance';

const r = analyse();
const f = (n: number, d = 1) => (Number.isFinite(n) ? n.toFixed(d) : '∞');
const pad = (s: string | number, n: number) => String(s).padEnd(n);

console.log('\n== Vapen (DPS vid attribut 5, utan pansar)');
for (const t of [1, 2, 3, 4]) {
  const ws = r.weapons.filter((w) => w.tier === t).sort((a, b) => b.dps - a.dps);
  console.log(`  Nivå ${t}: median ${f(median(ws.map((w) => w.dps)))} DPS`);
  for (const w of ws) console.log(`    ${pad(w.id, 26)} ${f(w.dps)}`);
}

console.log('\n== Tid att döda (median över vapen i nivå 1–2, sekunder)');
const early = new Set(r.weapons.filter((w) => w.tier <= 2).map((w) => w.id));
const late = new Set(r.weapons.filter((w) => w.tier >= 3).map((w) => w.id));
const enemies = [...new Set(r.ttk.map((x) => x.enemy))];
for (const e of enemies) {
  const rows = r.ttk.filter((x) => x.enemy === e);
  const lvl = rows[0]!.level;
  const a = median(rows.filter((x) => early.has(x.weapon)).map((x) => x.seconds));
  const b = median(rows.filter((x) => late.has(x.weapon)).map((x) => x.seconds));
  const th = r.threat.find((x) => x.enemy === e)!;
  console.log(`  ${pad(e, 24)} nivå ${pad(lvl, 3)} TTK tidigt ${pad(f(a), 6)} sent ${pad(f(b), 6)}  överlever ${pad(f(th.seconds), 6)} | vid nivå ${pad(th.low, 3)} TTK ${pad(f(th.lowTtk), 6)} överlever ${f(th.lowSeconds)}${th.boss ? '  (boss)' : ''}`);
}

console.log('\n== Loot (förväntat försäljningsvärde per öppning, ¢)');
for (const l of [...r.loot].sort((a, b) => a.value - b.value)) console.log(`  ${pad(l.id, 26)} ${f(l.value, 0)}`);

console.log('\n== Inkomst per zon (allt rensat en gång, försäljningsvärde ¢)');
for (const z of r.zones) console.log(`  ${pad(z.id, 16)} nivå ${pad(z.levels.join('–'), 6)} ${f(z.income, 0)}`);
console.log(`  Vapenpris vid Karisma 5 (median per nivå): ${Object.entries(r.prices).map(([k, v]) => `${k}: ${f(v, 0)}`).join(', ')}`);
console.log(`  Handlarnas kassor: ${r.vendors.map((v) => v.caps).join(', ')}`);

console.log('\n== Tillverka och sälja (vinst trots köpta komponenter)');
if (!r.loops.length) console.log('  Inga.');
for (const l of r.loops) console.log(`  ${pad(l.id, 26)} kostar ${l.cost}, säljs för ${l.sell}`);

console.log('\n== Erfarenhet');
console.log(`  Uppdrag och dialog (övre gräns): ${r.xp.quests} XP → nivå ${r.xp.levelQuestsOnly}`);
console.log(`  Placerade fiender en gång:       ${r.xp.kills} XP`);
console.log(`  Tillsammans:                     nivå ${r.xp.level}`);
console.log('');
