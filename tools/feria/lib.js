function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
class Obra {
  constructor(seed) { this.v = new Map(); this.r = rng(seed || 1); this.extra = []; }
  k(x, y, z) { return x + ',' + y + ',' + z; }
  set(x, y, z, b) { this.v.set(this.k(Math.round(x), Math.round(y), Math.round(z)), b); }
  get(x, y, z) { return this.v.get(this.k(x, y, z)); }
  pick(list) { if (typeof list === 'string') return list; let t = 0; for (const [, w] of list) t += w; let q = this.r() * t; for (const [b, w] of list) { q -= w; if (q <= 0) return b; } return list[0][0]; }
  box(x1, y1, z1, x2, y2, z2, b) { for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++) this.set(x, y, z, this.pick(b)); }
  sala(x1, y1, z1, x2, y2, z2, mat, piso, techo) { this.box(x1, y1, z1, x2, y2, z2, mat); this.box(x1 + 1, y1 + 1, z1 + 1, x2 - 1, y2 - 1, z2 - 1, 'air'); if (piso) this.box(x1 + 1, y1, z1 + 1, x2 - 1, y1, z2 - 1, piso); if (techo) this.box(x1 + 1, y2, z1 + 1, x2 - 1, y2, z2 - 1, techo); }
  cil(cx, y1, cz, r, y2, b, hueco) { for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d = Math.sqrt(x * x + z * z); if (d > r + 0.4) continue; if (hueco && d < r - 0.6) continue; for (let y = y1; y <= y2; y++) this.set(cx + x, y, cz + z, this.pick(b)); } }
  cupula(cx, cy, cz, r, b, grosor) { const g = grosor || 1; for (let x = -r; x <= r; x++) for (let y = 0; y <= r; y++) for (let z = -r; z <= r; z++) { const d = Math.sqrt(x * x + y * y + z * z); if (d <= r + 0.4 && d >= r - g + 0.4) this.set(cx + x, cy + y, cz + z, this.pick(b)); else if (d < r - g + 0.4) this.set(cx + x, cy + y, cz + z, 'air'); } }
  mural(ox, oy, oz, plano, filas, ley, dir) { const h = filas.length, d = dir || 1; filas.forEach((f, i) => [...f].forEach((c, j) => { if (!ley[c]) return; const y = oy + (h - 1 - i); if (plano === 'x') this.set(ox, y, oz + j * d, this.pick(ley[c])); else this.set(ox + j * d, y, oz, this.pick(ley[c])); })); }
  ruina(x1, y1, z1, x2, y2, z2, prob, sobre, soloEstos) { for (const [k, b] of this.v) { if (b === 'air') continue; if (soloEstos && !soloEstos.test(b)) continue; const [x, y, z] = k.split(',').map(Number); if (x < x1 || x > x2 || y < y1 || y > y2 || z < z1 || z > z2) continue; if (this.r() < prob) this.v.set(k, sobre ? this.pick(sobre) : 'air'); } }
  cmd(c) { this.extra.push(c); }
}
module.exports = { Obra };
