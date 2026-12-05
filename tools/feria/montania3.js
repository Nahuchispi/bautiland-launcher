// Montaña rusa por script "Viaje por las Dimensiones" v3: recorrido suave (puntos cada 0.25 bloques) con loops,
// espiral de subida, caída al abismo, inmersión en el acuario y caverna. Las vías son decorado; el script mueve el asiento.
module.exports = function montania3(o) {
  const M = 'minecraft:';
  const PASO = 0.25;
  const pts = [];                                   // {x,y,z, ux,uy,uz (arriba de la vía), zona, flag}
  let P = { x: -78, y: 1, z: 14 }, H = { x: 0, z: -1 };      // posición del asiento y rumbo horizontal
  const norm = (v) => { const l = Math.hypot(v.x, v.z); return { x: v.x / l, z: v.z / l }; };
  const add = (x, y, z, u, zona, flag, lado) => pts.push({ x, y, z, ux: u[0], uy: u[1], uz: u[2], zona, flag, lado });
  const suave = t => t * t * (3 - 2 * t);
  const recta = (len, dy, zona, flag, curva) => {           // curva: 'suave' (s) o lineal
    const n = Math.max(1, Math.round(Math.hypot(len, dy) / PASO)), x0 = P.x, y0 = P.y, z0 = P.z;
    for (let i = 1; i <= n; i++) { const t = i / n, e = curva === 'lineal' ? t : suave(t); add(x0 + H.x * len * t, y0 + dy * e, z0 + H.z * len * t, [0, 1, 0], zona, flag); }
    P = { x: x0 + H.x * len, y: y0 + dy, z: z0 + H.z * len };
  };
  const giro = (grados, r, dy, zona, flag) => {             // grados > 0 = a la derecha
    const s = Math.sign(grados), R = { x: -H.z * s, z: H.x * s };      // hacia el centro
    const c = { x: P.x + R.x * r, z: P.z + R.z * r }, a0 = Math.atan2(P.z - c.z, P.x - c.x), tot = grados * Math.PI / 180;
    const n = Math.max(1, Math.round(Math.hypot(Math.abs(tot) * r, dy) / PASO)), y0 = P.y;
    for (let i = 1; i <= n; i++) { const t = i / n, a = a0 + tot * t; add(c.x + Math.cos(a) * r, y0 + dy * (dy > 20 ? t : suave(t)), c.z + Math.sin(a) * r, [0, 1, 0], zona, flag); }
    const a1 = a0 + tot; P = { x: c.x + Math.cos(a1) * r, y: y0 + dy, z: c.z + Math.sin(a1) * r };
    H = norm({ x: -Math.sin(a1) * s, z: Math.cos(a1) * s });
  };
  const loop = (r, corrimiento, zona) => {                  // loop vertical; se corre de costado para no chocarse
    const S = { x: -H.z, z: H.x }, x0 = P.x, y0 = P.y, z0 = P.z;
    const n = Math.round(2 * Math.PI * r / PASO);
    for (let i = 1; i <= n; i++) {
      const a = 2 * Math.PI * i / n, f = Math.sin(a) * r, up = (1 - Math.cos(a)) * r, sh = corrimiento * suave(i / n);
      const x = x0 + H.x * f + S.x * sh, y = y0 + up, z = z0 + H.z * f + S.z * sh;
      add(x, y, z, [-H.x * Math.sin(a), Math.cos(a), -H.z * Math.sin(a)], zona, null, S);   // "arriba" de la vía apunta al centro
    }
    P = { x: x0 + S.x * corrimiento, y: y0, z: z0 + S.z * corrimiento };
  };
  const hasta = (x, z, dy, zona, flag) => { const v = { x: x - P.x, z: z - P.z }, len = Math.hypot(v.x, v.z); H = norm(v); recta(len, dy, zona, flag); };

  // ---------- recorrido (sentido horario: norte, este, sur, oeste) ----------
  recta(6, 0, 'estacion', 'estacion');
  recta(24, 0, 'nether', 'lanzar');                 // lanzamiento
  recta(6, 0, 'nether');
  loop(9, 4, 'nether');                             // loop en el cañón del Nether
  H = { x: 0, z: -1 };
  recta(6, -12, 'nether');
  recta(14, 0, 'nether');
  recta(8, 12, 'nether');
  hasta(P.x, -64, 0, 'nether');
  giro(810, 9, 62, 'espiral', 'subir');             // espiral de cadena: 2 vueltas y cuarto hasta ~63, sale mirando al este
  recta(16, 0, 'cielo');
  recta(36, -78, 'caida', null, 'suave');           // la gran caída al abismo del End
  recta(10, 0, 'end');
  loop(10, -4, 'end');
  recta(26, 16, 'end');
  hasta(66, P.z, 0, 'end');
  giro(90, 10, 0, 'end');                           // al sur por el lado este
  recta(10, 0, 'oceano');
  recta(10, -9, 'oceano');
  recta(26, 0, 'oceano');
  recta(10, 9, 'oceano');
  recta(6, 0, 'pasto');
  recta(14, -26, 'deepdark');
  giro(360, 10, -2, 'deepdark');                    // vuelta completa dentro de la caverna
  recta(8, 0, 'deepdark');
  recta(30, 28, 'deepdark', 'subir');
  hasta(P.x, 66, 0, 'pasto');
  giro(90, 10, 0, 'frondosa');                      // al oeste por el lado sur
  for (let k = 0; k < 4; k++) { recta(9, 7 - k, 'frondosa'); recta(9, -(7 - k), 'frondosa'); }
  recta(14, 0, 'frondosa', 'lanzar');
  loop(8, 4, 'frondosa');
  hasta(-66, P.z, 0, 'frondosa');
  giro(90, 10, 0, 'pasto');                         // al norte, vuelta a la estación
  hasta(-78, 32, 0, 'pasto', 'frenar');
  hasta(-78, 15, 0, 'estacion', 'frenar');

  // ---------- simulación (misma física que el script del server) para verificar ----------
  const G = 0.045, ROCE = 0.9995, VMIN = 0.12, VMAX = 1.6;
  let v = 0.2, minLoop = 9, tiempo = 0, vmaxReal = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    let v2 = v * v + 2 * G * (a.y - b.y); v = Math.sqrt(Math.max(v2, 0)) * ROCE;
    if (b.flag === 'lanzar') v = Math.max(v, 1.6); if (b.flag === 'subir') v = Math.max(v, 0.45);
    if (b.flag === 'frenar') v = Math.min(v, 0.35); if (b.flag === 'estacion') v = Math.max(Math.min(v, 0.3), 0.15);
    if (v < VMIN) v = VMIN; if (v > VMAX) v = VMAX; vmaxReal = Math.max(vmaxReal, v);
    if (b.uy < -0.5) minLoop = Math.min(minLoop, v);
    tiempo += PASO / v;
  }
  o.montania = { pts, PASO, G, ROCE, VMIN, VMAX, info: { puntos: pts.length, largo: Math.round(pts.length * PASO), segundos: Math.round(tiempo / 20), velMaxKmh: Math.round(vmaxReal * 20 * 3.6), velMinLoopKmh: Math.round(minLoop * 20 * 3.6) } };

  // ---------- utilidades de decorado ----------
  const K = (x, y, z) => x + ',' + y + ',' + z;
  const F = Math.floor;
  const libre = new Set();                       // espacio por donde pasa el asiento con el jugador
  pts.forEach((p, i) => { if (i % 2) return; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let h = 0; h <= 2.4; h += 0.6) libre.add(K(F(p.x + a * 0.7), F(p.y + h + b * 0.3 - 0.3), F(p.z + b * 0.7))); });
  let via = null; const deco = (x, y, z, b) => { x = F(x); y = F(y); z = F(z); const k = K(x, y, z); if (!libre.has(k) && !(via && via.has(k))) o.set(x, y, z, o.pick(b)); };
  const decoBox = (x1, y1, z1, x2, y2, z2, b) => { for (let x = F(Math.min(x1, x2)); x <= Math.max(x1, x2); x++) for (let y = F(Math.min(y1, y2)); y <= Math.max(y1, y2); y++) for (let z = F(Math.min(z1, z2)); z <= Math.max(z1, z2); z++) deco(x, y, z, b); };
  const caja = (lista, pad) => { const xs = lista.map(p => p.x), ys = lista.map(p => p.y), zs = lista.map(p => p.z); return { x1: F(Math.min(...xs)) - pad, x2: F(Math.max(...xs)) + pad, y1: F(Math.min(...ys)), y2: F(Math.max(...ys)), z1: F(Math.min(...zs)) - pad, z2: F(Math.max(...zs)) + pad }; };
  const enZona = (z, cond) => pts.filter(p => p.zona === z && (!cond || cond(p)));
  // hueco con cáscara: interior aire; cáscara solo bajo tierra (y <= -1) donde no hay aire ya cavado
  const cavar = (x1, y1, z1, x2, y2, z2, casco, abierto) => {
    for (let x = x1 - 1; x <= x2 + 1; x++) for (let y = y1 - 1; y <= Math.min(y2 + 1, -1); y++) for (let z = z1 - 1; z <= z2 + 1; z++) {
      const dentro = x >= x1 && x <= x2 && y >= y1 && y <= y2 && z >= z1 && z <= z2;
      if (dentro) o.set(x, y, z, 'air'); else if (o.get(x, y, z) !== 'air' && !(abierto && y === -1)) o.set(x, y, z, o.pick(casco));
    }
  };
  const tubo = (lista, casco) => {       // túnel redondo que sigue la vía bajo tierra
    const aire = new Set();
    lista.forEach((p, i) => { if (i % 2) return; const cx = p.x + p.ux * 0.8, cy = p.y + p.uy * 0.8, cz = p.z + p.uz * 0.8; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) { const d = Math.hypot(a, b, c); const k = K(F(cx + a), F(cy + b), F(cz + c)); if (d <= 2.2) aire.add(k); } });
    for (const k of aire) { const [x, y, z] = k.split(',').map(Number); if (y < 0) o.set(x, y, z, 'air'); }
    for (const k of aire) { const [x, y, z] = k.split(',').map(Number); for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const kk = K(x + dx, y + dy, z + dz); if (!aire.has(kk) && y + dy <= -1 && o.get(x + dx, y + dy, z + dz) !== 'air') o.set(x + dx, y + dy, z + dz, o.pick(casco)); } }
  };
  const SUELO = {
    nether: [[M + 'netherrack', 6], [M + 'crimson_nylium', 3], [M + 'soul_sand', 1], [M + 'magma_block', 1]],
    caida: [[M + 'end_stone', 1]], end: [[M + 'end_stone', 8], [M + 'end_stone_bricks', 1]],
    deepdark: [[M + 'sculk', 3], [M + 'deepslate_tiles', 2], [M + 'cobbled_deepslate', 2], [M + 'grass_block', 3]],
    frondosa: [[M + 'moss_block', 6], [M + 'rooted_dirt', 1], [M + 'grass_block', 2]],
    oceano: [[M + 'sand', 4], [M + 'gravel', 1]], estacion: [[M + 'polished_andesite', 1]],
    espiral: [[M + 'calcite', 2], [M + 'grass_block', 3]],
  };
  const zonaEn = new Map();
  pts.forEach((p, i) => { if (i % 4 || p.y > 20) return; for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const k = (F(p.x) + a) + ',' + (F(p.z) + b), d = Math.abs(a) + Math.abs(b); if (!zonaEn.has(k) || d < zonaEn.get(k)[1]) zonaEn.set(k, [p.zona, d]); } });
  for (const [k, [zona]] of zonaEn) { const [x, z] = k.split(',').map(Number); if (Math.abs(x) <= 53 && Math.abs(z) <= 53) continue; if (SUELO[zona]) o.set(x, -1, z, o.pick(SUELO[zona])); }

  // ---------- excavaciones ----------
  const NETHER = [[M + 'blackstone', 3], [M + 'basalt', 2], [M + 'netherrack', 2], [M + 'magma_block', 1]];
  const END = [[M + 'end_stone', 5], [M + 'obsidian', 1]];
  const DD = [[M + 'sculk', 4], [M + 'deepslate_tiles', 2], [M + 'cobbled_deepslate', 3], [M + 'deepslate_bricks', 1]];
  const nt = enZona('nether', p => p.y < 1); const cn = caja(nt, 4); cavar(cn.x1, cn.y1 - 2, cn.z1, cn.x2, -1, cn.z2, NETHER, true);
  const ab = pts.filter(p => (p.zona === 'caida' || p.zona === 'end') && p.y < 2); const ca = caja(ab, 9); cavar(ca.x1, ca.y1 - 8, ca.z1, ca.x2, -1, ca.z2, END, true);
  const ocp = enZona('oceano'); const co = caja(ocp, 9); cavar(co.x1, co.y1 - 4, co.z1, co.x2, -1, co.z2, [[M + 'prismarine_bricks', 1]], true);
  const ddp = enZona('deepdark', p => p.y < -12); const cd = caja(ddp, 4); cavar(cd.x1, cd.y1 - 3, cd.z1, cd.x2, cd.y2 + 8, cd.z2, DD, false);
  tubo(pts.filter(p => p.zona === 'deepdark' && p.y >= -12 && p.y < 2), DD);
  tubo(pts.filter(p => (p.zona === 'pasto' || p.zona === 'frondosa' || p.zona === 'estacion') && p.y < 1), [[M + 'stone_bricks', 1]]);

  // ---------- viga de la vía ----------
  const COLOR = { estacion: M + 'polished_andesite', nether: M + 'red_nether_bricks', espiral: M + 'quartz_block', cielo: M + 'white_concrete', caida: M + 'red_concrete', end: M + 'purpur_block', oceano: M + 'prismarine_bricks', pasto: M + 'stone_bricks', deepdark: M + 'deepslate_tiles', frondosa: M + 'mossy_stone_bricks' };
  via = new Set(); const viaB = [];
  pts.forEach((p, i) => {
    const n = pts[Math.min(i + 1, pts.length - 1)], fx = n.x - p.x, fz = n.z - p.z, fl = Math.hypot(fx, fz) || 1, rx = -fz / fl, rz = fx / fl;
    const bx = p.x - p.ux * 1.1, by = p.y - p.uy * 1.1 - 0.3, bz = p.z - p.uz * 1.1;
    if (p.lado) { for (const sg of [-1, 1]) { const x = p.x + p.lado.x * sg * 1.6, y = p.y + 0.5, z = p.z + p.lado.z * sg * 1.6, kk = K(F(x), F(y), F(z)); if (!via.has(kk)) { via.add(kk); const bb = i % 6 < 3 ? COLOR[p.zona] : M + 'iron_block'; viaB.push([x, y, z, bb]); o.set(x, y, z, bb); } } return; }
    const k = K(F(bx), F(by), F(bz));
    if (!via.has(k)) { via.add(k); viaB.push([bx, by, bz, COLOR[p.zona]]); o.set(bx, by, bz, COLOR[p.zona]); }
    if (i % 3 === 0) for (const s of [-1, 1]) { const x = bx + rx * s * 0.9, z = bz + rz * s * 0.9, kk = K(F(x), F(by), F(z)); if (!via.has(kk) && !libre.has(kk)) { via.add(kk); const bb = p.flag === 'subir' ? M + 'chain' : M + 'iron_block'; viaB.push([x, by, z, bb]); o.set(x, by, z, bb); } }
  });
  pts.forEach((p, i) => {      // pilares bajo la viga cuando va derecha y en el aire
    if (p.lado || p.zona === 'espiral' || p.zona === 'oceano' || p.y < 2 || i % ((p.zona === 'cielo' || p.zona === 'caida') ? 72 : 28)) return;
    const x = F(p.x), z = F(p.z); let y = F(p.y - 1.4) - 1;
    while (y > -40 && (o.get(x, y, z) === undefined || o.get(x, y, z) === 'air') && !(y < -1 && o.get(x, y, z) === undefined)) { deco(x, y, z, M + 'polished_blackstone_bricks'); y--; }
  });

  // ---------- estación ----------
  decoBox(-77, -1, 3, -73, -1, 24, M + 'polished_andesite'); decoBox(-81, -1, 3, -79, -1, 24, M + 'polished_andesite');
  for (const z of [3, 13, 24]) { decoBox(-81, 0, z, -81, 6, z, M + 'spruce_log'); decoBox(-74, 0, z, -74, 6, z, M + 'spruce_log'); }
  for (let z = 2; z <= 25; z++) decoBox(-82, 7, z, -73, 7, z, (z & 1) ? M + 'white_wool' : M + 'red_wool');
  o.set(-75, 0, 12, M + 'polished_blackstone'); o.set(-75, 1, 12, M + 'stone_button[face=floor]');
  for (const z of [8, 18]) o.set(-77, 6, z, M + 'lantern[hanging=true]');
  o.boton = [-75, 1, 12];
  for (let x = -73; x <= -53; x++) for (let z = -3; z <= 3; z++) o.set(x, -1, z, Math.abs(z) === 3 ? M + 'polished_andesite' : M + 'stone_bricks');
  for (let z = -3; z <= 3; z++) for (let y = 0; y <= 2; y++) o.set(-52, y, z, 'air');
  for (let z = 4; z <= 12; z++) for (let x = -75; x <= -73; x++) o.set(x, -1, z, M + 'polished_andesite');
  for (const z of [-4, 4]) { o.box(-58, 0, z, -58, 7, z, M + 'red_concrete'); o.set(-58, 8, z, M + 'lantern'); }
  o.box(-58, 7, -4, -58, 7, 4, M + 'gold_block'); for (let z = -3; z <= 3; z++) o.set(-58, 8, z, (z & 1) ? M + 'yellow_concrete' : M + 'red_concrete');

  // ---------- Nether: cascadas de lava tras vidrio, arcos, hongos ----------
  for (let z = cn.z1 + 2; z <= cn.z2 - 2; z += 7) for (const x of [cn.x1, cn.x2]) {
    const s = x === cn.x1 ? -1 : 1; for (let y = cn.y1 - 2; y <= -1; y++) { o.set(x, y, z, M + 'orange_stained_glass'); o.set(x + s * 2, y, z, M + 'blackstone'); o.set(x + s, y, z - 1, M + 'blackstone'); o.set(x + s, y, z + 1, M + 'blackstone'); o.set(x + s, y, z, 'air'); }
    o.set(x + s, cn.y1 - 3, z, M + 'magma_block'); o.set(x + s, -1, z, M + 'lava'); o.set(x + s, 0, z, M + 'blackstone');
  }
  for (let z = cn.z1; z <= cn.z2; z += 9) { decoBox(cn.x1 - 1, 0, z, cn.x2 + 1, 0, z, M + 'polished_blackstone_bricks'); deco((cn.x1 + cn.x2) / 2, -1, z, M + 'shroomlight'); }
  enZona('nether').forEach((p, i) => { if (i % 60 === 30) for (const s of [-8, 8]) { const fx = p.x + s, fz = p.z; if (Math.abs(fx) < 56) continue; decoBox(fx, 0, fz, fx, 6, fz, M + 'crimson_stem'); decoBox(fx - 2, 7, fz - 2, fx + 2, 7, fz + 2, M + 'nether_wart_block'); decoBox(fx - 1, 8, fz - 1, fx + 1, 8, fz + 1, M + 'nether_wart_block'); deco(fx, 6, fz + 2, M + 'shroomlight'); } });
  for (let i = 0; i < 40; i++) { const x = cn.x1 + 1 + F(o.r() * (cn.x2 - cn.x1 - 1)), z = cn.z1 + F(o.r() * (cn.z2 - cn.z1)); deco(x, cn.y1 - 2, z, [[M + 'crimson_roots', 2], [M + 'nether_sprouts', 2], [M + 'crimson_fungus', 1]]); }
  // ---------- Espiral: torre de cuarzo en el centro ----------
  const es = enZona('espiral'); const TX = F(es.reduce((s, p) => s + p.x, 0) / es.length), TZ = F(es.reduce((s, p) => s + p.z, 0) / es.length);
  for (let y = -1; y <= 66; y++) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { if (Math.hypot(a, b) > 3.3) continue; const borde = Math.hypot(a, b) > 2.3; deco(TX + a, y, TZ + b, borde ? ((y % 8 === 4) ? M + 'light_blue_stained_glass' : M + 'quartz_bricks') : M + 'quartz_block'); }
  for (let k = 0; k <= 5; k++) { const r = 4 - k * 0.8; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (Math.hypot(a, b) <= r) deco(TX + a, 67 + k, TZ + b, M + 'gold_block'); }
  deco(TX, 73, TZ, M + 'lightning_rod');
  es.forEach((p, i) => { if (i % 40) return; const dx = TX + 0.5 - p.x, dz = TZ + 0.5 - p.z, d = Math.hypot(dx, dz); for (let s = 1.5; s < d - 3; s += 0.5) deco(p.x + dx / d * s, p.y - 1.4, p.z + dz / d * s, M + 'quartz_slab'); });
  // ---------- Cielo: nubes e islas ----------
  const nube = (cx, cy, cz, r) => { for (let a = -r; a <= r; a++) for (let b = -Math.ceil(r / 2); b <= Math.ceil(r / 2); b++) for (let c = -r; c <= r; c++) if (a * a + 4 * b * b + c * c <= r * r + o.r() * 4) deco(cx + a, cy + b, cz + c, [[M + 'white_wool', 5], [M + 'white_concrete_powder', 2]]); };
  pts.forEach((p, i) => { if ((p.zona === 'cielo' || p.zona === 'espiral' || p.zona === 'caida') && p.y > 30 && i % 50 === 0) nube(p.x + (i % 100 ? 7 : -7), p.y - 5 + (i % 3) * 3, p.z + (i % 150 ? 6 : -6), 4); });
  for (const [ix, iy, iz] of [[-40, 52, -92], [-20, 46, -60], [-75, 40, -90]]) { for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const d = Math.hypot(a, b); if (d > 4.4) continue; deco(ix + a, iy, iz + b, M + 'grass_block'); for (let k = 1; k <= Math.round(4.5 - d); k++) deco(ix + a, iy - k, iz + b, [[M + 'dirt', 2], [M + 'stone', 1]]); } decoBox(ix, iy + 1, iz, ix, iy + 4, iz, M + 'birch_log'); decoBox(ix - 2, iy + 4, iz - 2, ix + 2, iy + 6, iz + 2, M + 'birch_leaves[persistent=true]'); }
  // ---------- Caída y Abismo del End ----------
  pts.forEach((p, i) => { if (p.zona === 'caida' && i % 30 === 0) for (let a = 0; a < 28; a++) { const r = a * Math.PI / 14; deco(p.x, p.y + 0.8 + Math.sin(r) * 4.5, p.z + Math.cos(r) * 4.5, a % 3 ? M + 'red_concrete' : M + 'glowstone'); } });
  for (let x = ca.x1; x <= ca.x2; x++) for (let z = ca.z1; z <= ca.z2; z++) o.set(x, ca.y1 - 8, z, o.pick([[M + 'obsidian', 3], [M + 'end_stone', 1], [M + 'black_concrete', 2]]));
  for (let x = ca.x1 + 4; x <= ca.x2 - 4; x += 11) for (const z of [ca.z1 + 2, ca.z2 - 2]) { const h = 4 + ((x * 7) & 7); decoBox(x - 1, ca.y1 - 7, z - 1, x + 1, h, z + 1, M + 'obsidian'); deco(x, h + 1, z, M + 'end_rod'); decoBox(x - 1, h + 2, z - 1, x + 1, h + 3, z + 1, M + 'iron_bars'); deco(x, h + 2, z, M + 'crying_obsidian'); }
  for (let i = 0; i < 5; i++) { const ix = ca.x1 + 6 + F(o.r() * (ca.x2 - ca.x1 - 12)), iz = ca.z1 + 4 + F(o.r() * (ca.z2 - ca.z1 - 8)), iy = ca.y1 - 2 + F(o.r() * 10), r = 2 + F(o.r() * 2); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= 0; c++) if (a * a + b * b + c * c * 3 <= r * r + 1) deco(ix + a, iy + c, iz + b, M + 'end_stone'); deco(ix, iy + 1, iz, M + 'chorus_flower'); }
  pts.forEach((p, i) => { if (p.zona === 'end' && p.y >= 0 && i % 40 === 20) { const cz = p.z + (i % 80 ? 6 : -6), h = 2 + (i % 3); decoBox(p.x, 0, cz, p.x, h, cz, M + 'chorus_plant'); deco(p.x, h + 1, cz, M + 'chorus_flower'); } });
  // ---------- Acuario con túnel de vidrio ----------
  const vid = (y) => y < -1 ? M + 'prismarine_bricks' : M + 'glass';
  for (let x = co.x1; x <= co.x2; x++) for (let z = co.z1; z <= co.z2; z++) { o.set(x, co.y1 - 4, z, o.pick([[M + 'sand', 5], [M + 'gravel', 1], [M + 'prismarine', 1]])); for (let y = co.y1 - 3; y <= 9; y++) o.set(x, y, z, M + 'water'); }
  for (let y = co.y1 - 4; y <= 10; y++) { for (let z = co.z1 - 1; z <= co.z2 + 1; z++) { o.set(co.x1 - 1, y, z, vid(y)); o.set(co.x2 + 1, y, z, vid(y)); } for (let x = co.x1 - 1; x <= co.x2 + 1; x++) { o.set(x, y, co.z1 - 1, vid(y)); o.set(x, y, co.z2 + 1, vid(y)); } }
  for (let x = co.x1 - 1; x <= co.x2 + 1; x++) for (let z = co.z1 - 1; z <= co.z2 + 1; z++) o.set(x, 10, z, (x + z) % 7 === 0 ? M + 'sea_lantern' : M + 'glass');
  const tub = new Set();
  pts.forEach((p, i) => { if (i % 2) return; const cx = p.x, cy = p.y + 0.9, cz = p.z; if (cx < co.x1 - 2 || cx > co.x2 + 2 || cz < co.z1 - 2 || cz > co.z2 + 2) return; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) { const d = Math.hypot(a, b, c), k = K(F(cx + a), F(cy + b), F(cz + c)); if (d <= 1.9) tub.add(k); } });
  for (const k of tub) { const [x, y, z] = k.split(',').map(Number); for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const kk = K(x + dx, y + dy, z + dz); if (!tub.has(kk) && !via.has(kk)) o.set(x + dx, y + dy, z + dz, M + 'glass'); } }
  for (const k of tub) { const [x, y, z] = k.split(',').map(Number); if (!via.has(k)) o.set(x, y, z, 'air'); }
  for (let i = 0; i < 180; i++) { const x = co.x1 + F(o.r() * (co.x2 - co.x1 + 1)), z = co.z1 + F(o.r() * (co.z2 - co.z1 + 1)), y0 = co.y1 - 3; if (o.get(x, y0, z) !== M + 'water') continue; const h = 2 + F(o.r() * 10); if (i % 3 === 0) { let y = y0; for (; y < y0 + h && o.get(x, y + 1, z) === M + 'water'; y++) o.set(x, y, z, M + 'kelp_plant'); o.set(x, y, z, M + 'kelp'); } else o.set(x, y0, z, o.pick([[M + 'brain_coral_block', 1], [M + 'tube_coral_block', 1], [M + 'fire_coral_block', 1], [M + 'horn_coral_block', 1], [M + 'bubble_coral_block', 1], [M + 'sea_lantern', 1]])); }
  o.peces = []; for (let i = 0; i < 24; i++) o.peces.push([co.x1 + 2 + (i % 2 ? 0 : co.x2 - co.x1 - 4) + 0.5, co.y1 + (i % 8), co.z1 + 3 + i * (co.z2 - co.z1 - 6) / 24]);
  // ---------- Caverna del Deep Dark ----------
  for (let x = cd.x1 + 2; x <= cd.x2 - 2; x += 7) for (const z of [cd.z1 + 1, cd.z2 - 1]) { decoBox(x, cd.y1 - 3, z, x, cd.y2 + 7, z, M + 'deepslate_tiles'); deco(x, cd.y2 + 3, z + (z === cd.z1 + 1 ? 1 : -1), M + 'soul_lantern'); }
  for (let i = 0; i < 160; i++) { const x = cd.x1 + F(o.r() * (cd.x2 - cd.x1 + 1)), z = cd.z1 + F(o.r() * (cd.z2 - cd.z1 + 1)); if (o.get(x, cd.y1 - 3, z) === 'air') deco(x, cd.y1 - 3, z, [[M + 'sculk_vein[down=true]', 5], [M + 'soul_lantern', 1], [M + 'candle[candles=3,lit=true]', 1]]); }
  const ddc = enZona('deepdark'); const SX = F(ddc.reduce((s, p) => s + p.x, 0) / ddc.length) - 12, SZ = F((cd.z1 + cd.z2) / 2), SY = cd.y1 - 2;
  if (SX > cd.x1) {                                   // estatua del Warden
    decoBox(SX - 1, SY, SZ - 2, SX + 1, SY + 4, SZ - 1, M + 'deepslate_tiles'); decoBox(SX - 1, SY, SZ + 1, SX + 1, SY + 4, SZ + 2, M + 'deepslate_tiles');
    decoBox(SX - 2, SY + 5, SZ - 3, SX + 2, SY + 10, SZ + 3, M + 'cyan_terracotta'); decoBox(SX - 1, SY + 6, SZ - 2, SX + 1, SY + 9, SZ + 2, M + 'sculk');
    decoBox(SX - 2, SY + 11, SZ - 2, SX + 2, SY + 14, SZ + 2, M + 'cyan_terracotta'); deco(SX + 2, SY + 12, SZ - 1, M + 'sculk_catalyst'); deco(SX + 2, SY + 12, SZ + 1, M + 'sculk_catalyst');
  }
  tubo([], DD);
  pts.forEach((p, i) => { if (p.zona === 'deepdark' && p.y < -1 && i % 20 === 0) deco(p.x + 2, p.y + 2.5, p.z, M + 'soul_lantern[hanging=true]'); });
  // ---------- Cueva frondosa ----------
  enZona('frondosa').forEach((p, i) => {
    if (i % 28 === 0 && p.y < 6) { for (let b = -4; b <= 4; b++) { const h = p.y + 4.5 - b * b / 5; deco(p.x, h, p.z + b, [[M + 'flowering_azalea_leaves[persistent=true]', 1], [M + 'azalea_leaves[persistent=true]', 2], [M + 'moss_block', 1]]); } decoBox(p.x, -1, p.z - 4, p.x, p.y + 1, p.z - 4, M + 'moss_block'); decoBox(p.x, -1, p.z + 4, p.x, p.y + 1, p.z + 4, M + 'moss_block'); }
    if (i % 20 === 10) deco(p.x, 0, p.z + (i % 40 ? 5 : -5), [[M + 'azalea', 2], [M + 'flowering_azalea', 2], [M + 'big_dripleaf', 1], [M + 'moss_carpet', 2]]);
    if (i % 52 === 26) { const tz = p.z + (i % 104 ? -8 : 8); decoBox(p.x, 0, tz, p.x, 6, tz, M + 'oak_log'); decoBox(p.x - 2, 6, tz - 2, p.x + 2, 8, tz + 2, [[M + 'flowering_azalea_leaves[persistent=true]', 1], [M + 'azalea_leaves[persistent=true]', 2]]); deco(p.x, 5, tz + 2, M + 'spore_blossom'); }
  });
  for (const [x, y, z, b] of viaB) o.set(x, y, z, b);
  o.celdas = []; o.montaniaPts = pts;
  return o;
};
