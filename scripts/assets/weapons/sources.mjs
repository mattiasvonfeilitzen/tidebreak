/**
 * The four licensed weapon sources and how each is cut into parts.
 *
 * Weapon space (same as the first-person viewmodels): metres, +Y up,
 * muzzle towards −Z, +X to the weapon's right. `align()` maps a source's
 * world space (as read from the USD) into weapon space.
 */
import { mat } from './mesh.mjs';

const deg = Math.PI / 180;
/** Source axis map: source X → weapon Z (muzzle at −X), source Z → weapon −X. */
const X_FWD_NEG = [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1];
/** Muzzle at +X: source X → weapon −Z, source Z → weapon X. */
const X_FWD_POS = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1];
/** Muzzle at +Z: rotate 180° about Y. */
const Z_FWD_POS = mat.rotY(Math.PI);

/**
 * `rough` puts a source roughly into weapon space; `bore` (tests in rough
 * space) then fixes yaw, pitch and roll from the barrel axis and a point
 * that must hang straight below it (see boreAlign).
 */
export const SOURCES = [
  {
    id: 'ar181',
    file: 'assets/source/AR-181.usdz',
    // A game model built on exact axes: no bore fit needed.
    rough: mat.mul(mat.scale(0.15), Z_FWD_POS),
  },
  {
    id: 'revolver',
    file: 'assets/source/Colt-type_revolver.usdz',
    rough: mat.mul(X_FWD_NEG, mat.rotZ(-10.6 * deg)),
    bore: { barrel: (x, y, z) => z < -0.03 && z > -0.12 && y > 0.135, below: (x, y, z) => z > 0.11 && y < 0.11 },
  },
  {
    id: 'shotgun',
    file: 'assets/source/Shotgun.usdz',
    rough: mat.mul(X_FWD_NEG, mat.rotZ(-10.9 * deg)),
    bore: { barrel: (x, y, z) => y > 0.034 && z < 0.08 && z > -0.5, below: (x, y, z) => z > 0.36 && y > -0.03 },
  },
  {
    id: 'p35',
    file: 'assets/source/Vis_P35p_pistol.usdz',
    rough: mat.mul(mat.scale(0.0463), X_FWD_POS),
    bore: { barrel: (x, y) => y > 0.036, below: (x, y) => y < -0.02 },
  },
];

/**
 * Part library. `src` names the source, `nodes` limits to named meshes
 * (AR-181 only), `test(x, y, z)` keeps triangles by centroid in weapon
 * space, `drop` removes connected pieces (`minTris`/`skip` bounds tests).
 * `fp` and `tp` are triangle targets (first person High; Low gets 40 %).
 * Coordinates were read off orthographic grid renders of the aligned scans.
 */
const inBox = (x, y, z, b) => x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5];

// Revolver (bore space: barrel axis on z, cylinder z 0.053–0.092).
const rvCyl = (x, y, z) => z >= 0.053 && z <= 0.092 && y > -0.039 && y < 0.012;
const rvGrip = (x, y, z) => y < -0.03 && z > 0.123 + Math.max(0, -0.05 - y) * 0.3;
const rvBarrel = (x, y, z) => z < 0.053 && y > -0.025;
// Shotgun (barrel z −0.625–0.03, lock and trigger 0.03–0.15, stock behind).
const sgBarrel = (x, y, z) => z < 0.03 && (y > -0.0035 || z < -0.38) && y > -0.02;
// P35 (slide above y −0.0115; the grip panels carry a logo and are left out).
const p35Slide = (x, y) => y > -0.0115;

export const PARTS = [
  // ---- AR-181 (CC BY 4.0, Frostoise): a clean game model with named pieces.
  { id: 'ar_lower', src: 'ar181', nodes: ['body_lo'], fp: 1200, tp: 260, use: 'mekanism med tumhålskolv' },
  { id: 'ar_cover', src: 'ar181', nodes: ['add1_lo'], fp: 400, tp: 60, use: 'toppskena' },
  { id: 'ar_shroud', src: 'ar181', nodes: ['add2_lo'], fp: 500, tp: 80, use: 'pipmantel' },
  { id: 'ar_handguard', src: 'ar181', nodes: ['fromt_lo'], fp: 100, tp: 40, use: 'handskydd' },
  { id: 'ar_mag', src: 'ar181', nodes: ['clip_lo'], fp: 600, tp: 80, use: 'magasin' },
  { id: 'ar_guard', src: 'ar181', nodes: ['hold_lo'], fp: 320, tp: 60, use: 'handstopp' },
  { id: 'ar_trigger', src: 'ar181', nodes: ['trigger_lo'], fp: 80, tp: 0 },
  { id: 'ar_charge', src: 'ar181', nodes: ['charge_lo'], fp: 190, tp: 30 },
  { id: 'ar_plate', src: 'ar181', nodes: ['plate_lo'], fp: 510, tp: 80, use: 'sidoplåt' },
  { id: 'ar_reflex', src: 'ar181', nodes: ['reflex_lo'], fp: 380, tp: 60, use: 'reflexsikte' },
  { id: 'ar_post', src: 'ar181', nodes: ['hip_lo'], fp: 220, tp: 30, use: 'korn' },
  { id: 'ar_knob', src: 'ar181', nodes: ['gear_lo'], fp: 188, tp: 0 },
  { id: 'ar_supp', src: 'ar181', nodes: ['silencer_lo'], fp: 60, tp: 30, use: 'ljuddämpare' },
  { id: 'ar_butt', src: 'ar181', nodes: ['stock_lo'], fp: 100, tp: 40, use: 'kolvplatta' },
  // ---- Revolver scan (CC0).
  { id: 'rv_barrel', src: 'revolver', test: rvBarrel, fp: 1600, tp: 70, use: 'pipa' },
  { id: 'rv_cylinder', src: 'revolver', test: (x, y, z) => rvCyl(x, y, z), fp: 2200, tp: 90, use: 'trumma' },
  { id: 'rv_frame', src: 'revolver', test: (x, y, z) => !rvCyl(x, y, z) && !rvGrip(x, y, z) && !rvBarrel(x, y, z), fp: 3600, tp: 200, use: 'ram med hane och varbygel' },
  { id: 'rv_grip', src: 'revolver', test: rvGrip, fp: 2000, tp: 100, use: 'kolvkappa' },
  // ---- Shotgun scan (CC0). The sling (a separate strap) is dropped.
  { id: 'sg_barrel', src: 'shotgun', test: sgBarrel, fp: 1400, tp: 60, use: 'pipa' },
  { id: 'sg_forend', src: 'shotgun', test: (x, y, z) => !sgBarrel(x, y, z) && z >= -0.39 && z < 0.03 && y > -0.045, fp: 1200, tp: 60, use: 'framstock' },
  { id: 'sg_lock', src: 'shotgun', test: (x, y, z) => z >= 0.03 && z < 0.15 && y > -0.09, fp: 4200, tp: 220, use: 'lås, hane och varbygel' },
  { id: 'sg_stock', src: 'shotgun', test: (x, y, z) => z >= 0.15, fp: 3400, tp: 160, use: 'kolv' },
  // ---- P35 scan (CC0).
  { id: 'p35_slide', src: 'p35', test: p35Slide, fp: 2600, tp: 120, use: 'slutstycke' },
  { id: 'p35_frame', src: 'p35', test: (x, y, z) => !p35Slide(x, y) && (y > -0.03 || z < -0.062), fp: 2600, tp: 120, use: 'ram med varbygel' },
];

/** Connected pieces to throw away per source (the shotgun's sling and swivels). */
export const DROP = {
  // The strap hangs below the stock (6.9k triangles); its two swivels are 496 each.
  shotgun: (b, n) => (n > 5000 && n < 9000 && b.min[1] < -0.15) || (n === 496 && b.max[2] - b.min[2] < 0.03),
};

/**
 * Texture regions to wipe (blurred over, normal map flattened): anything that
 * could carry a maker's stamp or serial number, as boxes [x0,y0,z0,x1,y1,z1].
 */
export const WIPE = {
  p35: [
    [-1, -0.0115, -0.16, -0.004, 0.0115, -0.05],
    [-1, -0.024, -0.2, -0.004, -0.0115, -0.06],
  ],
};
export { inBox };
