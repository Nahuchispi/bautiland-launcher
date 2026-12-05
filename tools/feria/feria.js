// "Feria BautiLand" — plaza de feria para la dimensión bautiland:feria.
// Origen (0,0,0) = centro de la fuente; el suelo es y=-1. Norte = -z. Entrada (portal) al sur (+z).
const { Obra } = require('./lib.js');
module.exports = function feria() {
  const o = new Obra(4242);
  const M = 'minecraft:';
  const W = 52;                                   // medio lado del recinto
  const PASTO = [[M + 'grass_block', 1]];
  const ADOQUIN = [[M + 'stone_bricks', 4], [M + 'polished_andesite', 3], [M + 'andesite', 2], [M + 'cracked_stone_bricks', 1]];
  const LUZ = M + 'lantern[hanging=true]';
  const COLORES = ['red', 'yellow', 'blue', 'lime', 'orange', 'purple', 'light_blue', 'magenta', 'pink', 'cyan'];

  // ---------- suelo ----------
  o.box(-W, -1, -W, W, -1, W, PASTO);
  // caminos en cruz (ancho 7) y anillo de la plaza
  o.box(-3, -1, -W, 3, -1, W, ADOQUIN); o.box(-W, -1, -3, W, -1, 3, ADOQUIN);
  for (let x = -18; x <= 18; x++) for (let z = -18; z <= 18; z++) {
    const d = Math.sqrt(x * x + z * z); if (d > 18.4) continue;
    const anillo = Math.floor(d);
    let b = anillo % 4 === 0 ? M + 'smooth_stone' : anillo % 4 === 2 ? M + 'polished_andesite' : M + 'stone_bricks';
    if (anillo === 16 || anillo === 17) b = (Math.floor(Math.atan2(z, x) * 16 / Math.PI) & 1) ? M + 'red_terracotta' : M + 'white_terracotta';
    o.set(x, -1, z, b);
  }
  // borde de los caminos
  for (let t = -W; t <= W; t++) for (const s of [-4, 4]) {
    if (Math.abs(t) > 18) { if (o.get(s, -1, t) === M + 'grass_block') o.set(s, -1, t, M + 'polished_andesite'); if (o.get(t, -1, s) === M + 'grass_block') o.set(t, -1, s, M + 'polished_andesite'); }
  }

  // ---------- fuente central ----------
  o.cil(0, 0, 0, 6, 0, M + 'stone_bricks', true); o.cil(0, 1, 0, 6, 1, M + 'stone_brick_slab', true);
  o.cil(0, -1, 0, 5, -1, M + 'stone_bricks'); o.cil(0, 0, 0, 5, 0, M + 'water');
  o.cil(0, 0, 0, 1, 3, M + 'quartz_pillar'); o.cil(0, 4, 0, 2, 4, M + 'quartz_slab');
  o.set(0, 5, 0, M + 'quartz_block'); o.set(0, 6, 0, M + 'water'); o.set(0, 7, 0, M + 'sea_lantern');
  for (const [x, z] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) o.set(x, 5, z, M + 'water');
  // bancos alrededor de la fuente
  for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4 + Math.PI / 8; const x = Math.round(Math.cos(ang) * 11), z = Math.round(Math.sin(ang) * 11); o.set(x, 0, z, M + 'spruce_slab'); o.set(x + Math.sign(x), 0, z, M + 'spruce_slab'); }

  // ---------- faroles y guirnaldas en los caminos ----------
  const farol = (x, z) => { o.box(x, 0, z, x, 3, z, M + 'dark_oak_fence'); o.set(x, 4, z, M + 'lantern'); };
  for (let t = 22; t <= W - 4; t += 8) for (const sg of [-1, 1]) { if (sg < 0 && t > 40) { farol(-5, -t); farol(5, -t); farol(-t, -5); farol(-t, 5); farol(t, -5); farol(t, 5); continue; }
    farol(-5, sg * t); farol(5, sg * t); farol(sg * t, -5); farol(sg * t, 5);
    // guirnalda de banderines de colores cruzando el camino
    for (let i = -4; i <= 4; i++) { o.set(i, 6, sg * t, M + COLORES[(i + 10 + t) % COLORES.length] + '_wool'); o.set(sg * t, 6, i, M + COLORES[(i + 13 + t) % COLORES.length] + '_wool'); }
    for (const i of [-3, 0, 3]) { o.set(i, 5, sg * t, LUZ); o.set(sg * t, 5, i, LUZ); }
    o.box(-5, 5, sg * t, -5, 6, sg * t, M + 'dark_oak_fence'); o.box(5, 5, sg * t, 5, 6, sg * t, M + 'dark_oak_fence');
    o.box(sg * t, 5, -5, sg * t, 6, -5, M + 'dark_oak_fence'); o.box(sg * t, 5, 5, sg * t, 6, 5, M + 'dark_oak_fence');
  }
  for (let a = 0; a < 12; a++) { const ang = a * Math.PI / 6 + Math.PI / 12; farol(Math.round(Math.cos(ang) * 19), Math.round(Math.sin(ang) * 19)); }

  // ---------- puestos (comida, juegos, premios) ----------
  // f = hacia dónde mira el mostrador ('x+','x-','z+','z-'); c1/c2 = colores del toldo a rayas
  const puesto = (cx, cz, f, c1, c2, dentro) => {
    const alongX = f[0] === 'z';                       // el frente corre a lo largo de x
    const s = f[1] === '+' ? 1 : -1;
    const P = (u, y, v) => alongX ? [cx + u, y, cz + v * s] : [cx + v * s, y, cz + u];  // u = a lo ancho, v = hacia el frente
    for (let u = -2; u <= 2; u++) for (let v = -2; v <= 1; v++) o.set(...P(u, -1, v), M + 'spruce_planks');
    for (const u of [-2, 2]) for (const v of [-2, 1]) for (let y = 0; y <= 3; y++) o.set(...P(u, y, v), M + 'spruce_fence');
    for (let u = -2; u <= 2; u++) { o.set(...P(u, -0, 1), u === -2 || u === 2 ? M + 'spruce_fence' : M + 'barrel'); o.set(...P(u, 0, -2), M + 'spruce_planks'); o.set(...P(u, 1, -2), M + 'spruce_planks'); o.set(...P(u, 2, -2), M + 'spruce_planks'); }
    for (let u = -2; u <= 2; u++) { o.set(...P(u, 1, 1), M + 'spruce_slab'); }
    // toldo a rayas con caída hacia el frente
    for (let u = -3; u <= 3; u++) for (let v = -2; v <= 2; v++) { const y = v === 2 ? 3 : 4; o.set(...P(u, y, v), M + ((u & 1) ? c1 : c2) + '_wool'); }
    for (let u = -3; u <= 3; u++) o.set(...P(u, 5, 0), M + ((u & 1) ? c1 : c2) + '_wool');
    o.set(...P(0, 3, 0), LUZ);
    if (dentro) for (const [u, b] of dentro) o.set(...P(u, 2, 1), b);   // mercadería sobre el mostrador
  };
  const COMIDA = [[-1, M + 'cake'], [1, M + 'melon']], DULCE = [[-1, M + 'honey_block'], [1, M + 'cake']], PREMIO = [[-1, M + 'decorated_pot'], [0, M + 'pumpkin'], [1, M + 'decorated_pot']];
  // calle sur (de la entrada a la plaza)
  [[26, 'red', 'white', COMIDA], [34, 'blue', 'white', PREMIO], [42, 'lime', 'yellow', DULCE]].forEach(([z, a, b, d], i) => { puesto(-10, z, 'x+', a, b, d); puesto(10, z, 'x-', COLORES[(i * 3 + 1) % 10], 'white', i === 1 ? COMIDA : PREMIO); });
  // calles este y oeste
  [[26, 'orange', 'white'], [36, 'purple', 'yellow'], [46, 'cyan', 'white']].forEach(([t, a, b], i) => { puesto(t, 9, 'z-', a, b, i % 2 ? COMIDA : DULCE); puesto(-t, 9, 'z-', COLORES[(i * 3 + 2) % 10], 'white', i % 2 ? PREMIO : COMIDA); puesto(-t, -9, 'z+', b === 'white' ? 'red' : 'blue', 'white', PREMIO); });

  // ---------- vuelta al mundo (noreste) ----------
  const RX = 30, RZ = -32, RY = 19, RR = 15;
  for (let a = 0; a < 360; a += 1) { const r = a * Math.PI / 180; o.set(RX + Math.cos(r) * RR, RY + Math.sin(r) * RR, RZ, M + 'white_concrete'); o.set(RX + Math.cos(r) * (RR - 1), RY + Math.sin(r) * (RR - 1), RZ, M + 'white_concrete'); }
  for (let a = 0; a < 48; a++) { const r = a * Math.PI / 24; o.set(RX + Math.cos(r) * RR, RY + Math.sin(r) * RR, RZ + 1, a % 2 ? M + 'glowstone' : M + 'sea_lantern'); }
  for (let k = 0; k < 8; k++) { const r = k * Math.PI / 4; for (let d = 2; d < RR - 1; d += 0.5) o.set(RX + Math.cos(r) * d, RY + Math.sin(r) * d, RZ, M + 'iron_block'); }
  o.box(RX - 1, RY - 1, RZ - 3, RX + 1, RY + 1, RZ + 3, M + 'iron_block'); o.box(RX - 1, RY - 1, RZ + 1, RX + 1, RY + 1, RZ + 1, M + 'redstone_block');
  for (const zz of [RZ - 3, RZ + 3]) for (const sx of [-1, 1]) for (let y = 0; y <= RY; y++) { const x = RX + sx * Math.round((RY - y) * 0.55); o.set(x, y, zz, M + 'red_concrete'); o.set(x + sx, y, zz, M + 'red_concrete'); }
  for (let k = 0; k < 8; k++) {                     // góndolas colgando del aro
    const r = k * Math.PI / 4 + Math.PI / 8, gx = Math.round(RX + Math.cos(r) * RR), gy = Math.round(RY + Math.sin(r) * RR), c = COLORES[k];
    o.set(gx, gy - 1, RZ - 1, M + 'chain'); o.set(gx, gy - 1, RZ + 2, M + 'chain');
    o.box(gx - 1, gy - 4, RZ - 1, gx + 1, gy - 2, RZ + 2, M + c + '_concrete'); o.box(gx - 1, gy - 3, RZ - 1, gx + 1, gy - 3, RZ + 2, M + c + '_stained_glass');
    o.box(gx, gy - 3, RZ, gx, gy - 3, RZ + 1, 'air');
  }
  o.box(RX - 6, -1, RZ + 4, RX + 6, -1, RZ + 9, M + 'smooth_stone'); o.box(RX - 6, 0, RZ + 9, RX + 6, 0, RZ + 9, M + 'iron_bars'); o.box(RX - 1, 0, RZ + 9, RX + 1, 0, RZ + 9, 'air');
  o.set(RX + 4, 0, RZ + 6, M + 'lever'); o.set(RX + 4, 0, RZ + 5, M + 'polished_blackstone');

  // ---------- carpa de circo (noroeste) ----------
  const CX = -30, CZ = -30, CR = 13;
  const raya = (x, z) => (Math.floor((Math.atan2(z, x) + Math.PI) * 10 / Math.PI) & 1) ? M + 'red_wool' : M + 'white_wool';
  for (let x = -CR; x <= CR; x++) for (let z = -CR; z <= CR; z++) {
    const d = Math.sqrt(x * x + z * z); if (d > CR + 0.4) continue;
    o.set(CX + x, -1, CZ + z, d < 6.5 ? M + 'sand' : M + 'spruce_planks');
    if (d > CR - 0.6) for (let y = 0; y <= 5; y++) o.set(CX + x, y, CZ + z, raya(x, z));
    const y = 6 + Math.round((CR + 0.4 - d) * 0.9); o.set(CX + x, y, CZ + z, raya(x, z));
    for (let yy = 6; yy < y; yy++) if (o.get(CX + x, yy, CZ + z) === undefined) o.set(CX + x, yy, CZ + z, 'air');
  }
  for (let d = 0; d <= 3; d++) for (let y = 0; y <= 3; y++) for (let w = -1; w <= 1; w++) o.set(CX + CR - d + 0 * w, y, CZ + CR - d, 'air'); // hueco
  for (let w = -2; w <= 2; w++) for (let y = 0; y <= 3; y++) { o.set(CX + 9 + w, y, CZ + 9 - w, 'air'); o.set(CX + 10 + w, y, CZ + 9 - w, 'air'); o.set(CX + 9 + w, y, CZ + 10 - w, 'air'); }
  o.box(CX, 0, CZ, CX, 20, CZ, M + 'spruce_log'); o.box(CX + 1, 19, CZ, CX + 3, 20, CZ, M + 'yellow_wool');
  o.cil(CX, 0, CZ, 6, 0, M + 'red_concrete', true);           // pista
  for (let a = 0; a < 16; a++) { const r = a * Math.PI / 8; for (let k = 0; k < 3; k++) o.set(CX + Math.round(Math.cos(r) * (8 + k)), k, CZ + Math.round(Math.sin(r) * (8 + k)), M + 'spruce_slab'); } // gradas
  o.set(CX, 8, CZ, M + 'lantern[hanging=true]'); o.box(CX, 9, CZ, CX, 9, CZ, M + 'spruce_log');
  for (const [dx, dz] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) o.set(CX + dx, 9, CZ + dz, M + 'glowstone');

  // ---------- calesita (suroeste) ----------
  const KX = -28, KZ = 28, KR = 8;
  o.cil(KX, -1, KZ, KR + 1, -1, M + 'gold_block'); o.cil(KX, -1, KZ, KR, -1, M + 'spruce_planks'); o.cil(KX, 0, KZ, KR, 0, M + 'spruce_slab');
  o.cil(KX, 1, KZ, 1, 7, M + 'mirror_placeholder'.replace('mirror_placeholder', 'gold_block'));
  o.cil(KX, 2, KZ, 2, 6, M + 'white_stained_glass', true);
  for (let x = -KR - 1; x <= KR + 1; x++) for (let z = -KR - 1; z <= KR + 1; z++) {
    const d = Math.sqrt(x * x + z * z); if (d > KR + 1.4) continue;
    const c = (Math.floor((Math.atan2(z, x) + Math.PI) * 8 / Math.PI) & 1) ? M + 'red_concrete' : M + 'yellow_concrete';
    o.set(KX + x, 8 + Math.round((KR + 1.4 - d) * 0.45), KZ + z, c);
    if (d > KR + 0.4) o.set(KX + x, 7, KZ + z, (x + z) & 1 ? M + 'glowstone' : M + 'gold_block');
  }
  o.box(KX, 13, KZ, KX, 14, KZ, M + 'gold_block'); o.set(KX, 15, KZ, M + 'lightning_rod');
  o.caballos = [];
  for (let k = 0; k < 8; k++) { const r = k * Math.PI / 4, px = KX + Math.round(Math.cos(r) * 5.5), pz = KZ + Math.round(Math.sin(r) * 5.5); o.box(px, 1, pz, px, 6, pz, M + 'end_rod'); o.caballos.push([px + 0.5, 0.5, pz + 0.5, Math.round(k * 45 + 90) % 360]); }

  // ---------- patio de comidas (sureste) ----------
  const FX = 30, FZ = 30;
  o.box(FX - 12, -1, FZ - 10, FX + 12, -1, FZ + 12, [[M + 'spruce_planks', 3], [M + 'stripped_spruce_wood', 1]]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const tx = FX - 7 + i * 7, tz = FZ - 4 + j * 6;
    o.set(tx, 0, tz, M + 'spruce_fence'); o.set(tx, 1, tz, M + 'white_carpet'.replace('white_carpet', 'spruce_pressure_plate'));
    o.set(tx - 1, 0, tz, M + 'spruce_stairs[facing=east]'); o.set(tx + 1, 0, tz, M + 'spruce_stairs[facing=west]');
    o.box(tx, 2, tz, tx, 3, tz, M + 'spruce_fence'); o.box(tx - 1, 4, tz - 1, tx + 1, 4, tz + 1, M + COLORES[(i * 3 + j) % 10] + '_wool');
  }
  puesto(FX - 6, FZ + 15, 'z-', 'red', 'yellow', COMIDA); puesto(FX + 6, FZ + 15, 'z-', 'blue', 'white', DULCE); puesto(FX + 15, FZ, 'x-', 'orange', 'white', COMIDA);
  for (const [x, z] of [[FX - 12, FZ - 10], [FX + 12, FZ - 10], [FX - 12, FZ + 12], [FX + 12, FZ + 12]]) farol(x, z);

  // ---------- escenario (al norte, fondo del camino) ----------
  const EZ = -44;
  o.box(-10, -1, EZ - 5, 10, 1, EZ + 2, M + 'dark_oak_planks'); o.box(-9, 2, EZ - 5, 9, 2, EZ - 5, M + 'dark_oak_planks');
  o.box(-10, 2, EZ - 5, -10, 11, EZ - 5, M + 'dark_oak_log'); o.box(10, 2, EZ - 5, 10, 11, EZ - 5, M + 'dark_oak_log');
  o.box(-10, 2, EZ + 2, -10, 11, EZ + 2, M + 'dark_oak_log'); o.box(10, 2, EZ + 2, 10, 11, EZ + 2, M + 'dark_oak_log');
  o.box(-9, 3, EZ - 5, 9, 11, EZ - 5, M + 'red_wool'); o.box(-10, 12, EZ - 5, 10, 12, EZ + 2, M + 'dark_oak_planks');
  for (let x = -9; x <= 9; x++) o.set(x, 11, EZ + 2, (x & 1) ? M + 'yellow_wool' : M + 'red_wool');
  for (const x of [-9, -8, 8, 9]) o.box(x, 3, EZ + 2, x, 10, EZ + 2, M + 'red_wool');
  for (const x of [-6, -2, 2, 6]) o.set(x, 10, EZ - 1, LUZ);
  for (const x of [-4, 0, 4]) o.set(x, 2, EZ + 1, M + 'note_block');
  for (let z = EZ + 3; z <= EZ + 4; z++) o.box(-10, 0, z, 10, 0, z, 'air');
  o.box(-3, 0, EZ + 3, 3, 0, EZ + 3, M + 'dark_oak_stairs[facing=north]'); o.box(-3, 1, EZ + 2, 3, 1, EZ + 2, M + 'dark_oak_planks');

  // ---------- juegos: tiro al blanco (noroeste del camino norte) ----------
  const TX = -12, TZ = -30;
  puesto(TX, TZ, 'x+', 'blue', 'yellow', [[-1, M + 'target'], [0, M + 'target'], [1, M + 'target']]);
  for (const z of [TZ - 2, TZ, TZ + 2]) o.set(TX - 6, 2, z, M + 'target');
  o.box(TX - 7, 0, TZ - 3, TX - 7, 4, TZ + 3, M + 'hay_block');
  // pesca de patitos (pileta)
  const PX = 12, PZ = -30;
  o.cil(PX, 0, PZ, 4, 0, M + 'cyan_terracotta', true); o.cil(PX, -1, PZ, 3, -1, M + 'blue_concrete'); o.cil(PX, 0, PZ, 3, 0, M + 'water');
  for (let a = 0; a < 6; a++) { const r = a * Math.PI / 3; o.set(PX + Math.round(Math.cos(r) * 2), 1, PZ + Math.round(Math.sin(r) * 2), M + 'yellow_carpet'); }

  // ---------- cerco, entrada y portal ----------
  for (let t = -W; t <= W; t++) for (const [x, z] of [[t, -W], [t, W], [-W, t], [W, t]]) { if (z === W && Math.abs(x) <= 15) continue; o.box(x, 0, z, x, 2, z, M + 'oak_leaves[persistent=true]'); }
  // arcada de entrada con el cartel FERIA
  for (const sx of [-14, 14]) { o.box(sx - 1, 0, W - 1, sx + 1, 13, W + 1, M + 'white_concrete'); for (let y = 0; y <= 13; y += 2) o.box(sx - 1, y, W - 1, sx + 1, y, W + 1, M + 'red_concrete'); o.set(sx, 14, W, M + 'gold_block'); o.set(sx, 15, W, M + 'lantern'); }
  o.box(-13, 9, W, 13, 15, W, M + 'red_concrete'); o.box(-13, 8, W, 13, 8, W, M + 'gold_block'); o.box(-13, 16, W, 13, 16, W, M + 'gold_block');
  const LETRAS = ['#### #### ###  ###  ### ', '#    #    #  #  #  #   #', '###  ###  ###   #  #####', '#    #    # #   #  #   #', '#    #### #  # ### #   #'];
  // FERIA, leída desde afuera (sur) y desde adentro (norte)
  o.mural(-12, 10, W + 1, 'z', LETRAS, { '#': M + 'yellow_concrete' }, 1); o.mural(12, 10, W - 1, 'z', LETRAS, { '#': M + 'yellow_concrete' }, -1);
  for (let y = 10; y <= 14; y++) for (let x = -13; x <= 13; x++) { if (o.get(x, y, W + 1) !== M + 'yellow_concrete') o.set(x, y, W + 1, 'air'); if (o.get(x, y, W - 1) !== M + 'yellow_concrete') o.set(x, y, W - 1, 'air'); }
  // marco del portal (de llegada y salida) bajo la arcada
  o.box(-4, -1, W, 4, 8, W, M + 'crying_obsidian'); o.box(-3, -1, W, 3, 7, W, M + 'obsidian'); o.box(-2, 0, W, 2, 6, W, 'air');
  o.box(-6, -1, W - 6, 6, -1, W + 3, [[M + 'polished_blackstone_bricks', 2], [M + 'gilded_blackstone', 1]]);
  o.llegada = [0.5, 0, W - 4.5, 180];             // donde aparece el jugador (mirando al norte)
  o.portal = { x1: -2, y1: 0, z1: W, x2: 2, y2: 6, z2: W };

  // ---------- canteros de flores y árboles ----------
  const FLORES = [[M + 'poppy', 2], [M + 'dandelion', 2], [M + 'cornflower', 1], [M + 'oxeye_daisy', 1], [M + 'allium', 1], [M + 'azure_bluet', 1]];
  const arbol = (x, z) => { o.box(x, 0, z, x, 4, z, M + 'oak_log'); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let y = 3; y <= 6; y++) { if (Math.abs(dx) + Math.abs(dz) + (y > 4 ? 2 : 0) > 4 || (dx === 0 && dz === 0 && y < 5)) continue; o.set(x + dx, y, z + dz, M + 'oak_leaves[persistent=true]'); } };
  for (const [x, z] of [[-46, -8], [-46, 14], [46, -8], [46, 14], [-14, 46], [14, 46], [-46, 46], [46, 46], [-46, -46], [46, -46], [-18, -46], [18, -46]]) arbol(x, z);
  for (let i = 0; i < 260; i++) { const x = Math.round((o.r() * 2 - 1) * (W - 2)), z = Math.round((o.r() * 2 - 1) * (W - 2)); if (o.get(x, -1, z) === M + 'grass_block' && o.get(x, 0, z) === undefined) o.set(x, 0, z, o.pick(FLORES)); }
  require('./montania3.js')(o);
  return o;
};
