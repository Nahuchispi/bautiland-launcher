// node gen-cmds.js <x> <y> <z>  -> feria-cmds.txt  (x z = centro de la fuente, y = altura del piso donde se camina)
const fs = require('fs');
const [OX, OY, OZ] = process.argv.slice(2, 5).map(Number);
const o = require('./feria.js')();
const DIM = 'bautiland:feria', ex = c => `execute in ${DIM} run ${c}`;
const out = [];
const R = 100;
// cargar chunks
out.push(ex(`forceload add ${OX - R} ${OZ - R} ${OX + R} ${OZ + R}`));
// nivelar: tierra abajo, pasto arriba, aire hasta 45 bloques
for (let x = -R; x <= R; x += 16) for (let z = -R; z <= R; z += 16) {
  const x2 = Math.min(x + 15, R), z2 = Math.min(z + 15, R);
  const a = `${OX + x} `, b = `${OX + x2} `;
  out.push(ex(`fill ${OX + x} ${OY - 12} ${OZ + z} ${OX + x2} ${OY - 2} ${OZ + z2} minecraft:dirt`));
  out.push(ex(`fill ${OX + x} ${OY - 1} ${OZ + z} ${OX + x2} ${OY - 1} ${OZ + z2} minecraft:grass_block`));
  for (let y = 0; y < 80; y += 16) out.push(ex(`fill ${OX + x} ${OY + y} ${OZ + z} ${OX + x2} ${OY + y + 15} ${OZ + z2} minecraft:air`));
}
// bloques: primero los sólidos, después los que necesitan apoyo; se juntan tiras en x con fill
const FRAGIL = /lava|vein|rail|button|kelp|coral|pickle|sculk_sensor|candle|chorus|azalea|dripleaf|moss_carpet|lichen|spore|cave_vines|fungus|roots|sprouts|lantern|torch|carpet|pressure_plate|lever|end_rod|poppy|dandelion|cornflower|oxeye|allium|bluet|chain|cake|water|lightning_rod/;
const capas = [[], []];
const vox = [...o.v].filter(([k, b]) => b !== 'air' || Number(k.split(',')[1]) < 0).map(([k, b]) => [...k.split(',').map(Number), b]);
vox.sort((p, q) => p[1] - q[1] || p[2] - q[2] || p[0] - q[0]);
const usado = new Set();
for (const [x, y, z, b] of vox) {
  const k = `${x},${y},${z}`; if (usado.has(k)) continue;
  let x2 = x; while (o.get(x2 + 1, y, z) === b && !usado.has(`${x2 + 1},${y},${z}`)) x2++;
  for (let i = x; i <= x2; i++) usado.add(`${i},${y},${z}`);
  const c = x2 > x ? `fill ${OX + x} ${OY + y} ${OZ + z} ${OX + x2} ${OY + y} ${OZ + z} ${b}` : `setblock ${OX + x} ${OY + y} ${OZ + z} ${b}`;
  capas[FRAGIL.test(b) ? 1 : 0].push(ex(c));
}
out.push(...capas[0], ...capas[1]);
// caballos de la calesita (quietos, se pueden montar)
const VAR = [0, 1, 2, 3, 4, 5, 6, 256];
o.caballos.forEach(([x, y, z, rot], i) => out.push(ex(`summon minecraft:horse ${OX + x} ${OY + y} ${OZ + z} {NoAI:1b,Invulnerable:1b,Silent:1b,PersistenceRequired:1b,Tame:1b,Variant:${VAR[i]},Rotation:[${rot}f,0f],SaddleItem:{id:"minecraft:saddle",Count:1b},Tags:["feria"]}`)));
// peces del acuario de la montaña rusa
(o.peces || []).forEach(([x, y, z], i) => out.push(ex(`summon minecraft:tropical_fish ${OX + x} ${OY + y} ${OZ + z} {PersistenceRequired:1b,Variant:${[65536, 117506305, 50660352, 67108865, 1, 917504, 459008][i % 7]}}`)));
// recorrido de la montaña rusa (para kubejs/feria-montania.json)
if (o.montania) {
  const FL = { lanzar: 1, subir: 2, frenar: 3, estacion: 4 }, m = o.montania;
  const datos = m.pts.map(p => `${(OX + p.x).toFixed(2)} ${(OY + p.y).toFixed(2)} ${(OZ + p.z).toFixed(2)} ${FL[p.flag] || 0}`).join('|');
  fs.writeFileSync('feria-montania.json', JSON.stringify({ paso: m.PASO, g: m.G, roce: m.ROCE, vmin: m.VMIN, vmax: m.VMAX,
    boton: `${OX + o.boton[0]} ${OY + o.boton[1]} ${OZ + o.boton[2]}`, salida: `${OX - 74.5} ${OY} ${OZ + 8.5}`, datos }));
}
// portal de la feria (hueco 5x7 en x=-2..2, y=0..6, z=W) y punto de llegada hacia adentro
const p = o.portal;
out.push(`feria registrar ${OX + p.x1} ${OY + p.y1} ${OZ + p.z1} x -1`);
out.push(ex(`setworldspawn ${OX} ${OY} ${OZ}`).replace(/execute in \S+ run setworldspawn.*/, `# spawn de la feria: ${OX} ${OY} ${OZ}`));
out.push(ex(`forceload remove ${OX - R} ${OZ - R} ${OX + R} ${OZ + R}`));
fs.writeFileSync('feria-cmds.txt', out.filter(l => !l.startsWith('#')).join('\n') + '\n');
console.log(out.length, 'comandos');
