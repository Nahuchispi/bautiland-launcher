// BautiLand "El Sistema" (Solo Leveling suave) sobre el arbol "oficios" de Pufferfish's Skills.
// - Ventana del Sistema (tecla J o /sistema): rango, nivel, stats, puntos, misiones diarias, proximo rango.
// - Rangos E-S: nivel + prueba de jefes (hitos.js). Nunca se baja de rango.
// - Misiones diarias (3 por dia, hora UY) con racha. Mejoras de vida/danio: arbol con tecla K.
const SkillsAPI = Java.loadClass('net.puffish.skillsmod.api.SkillsAPI')
const LocalDate = Java.loadClass('java.time.LocalDate')
const ZoneId = Java.loadClass('java.time.ZoneId')
const SisAttr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')

let CAT = null
function cat() {
  if (CAT) return CAT
  SkillsAPI.streamCategories().forEach(c => { if (String(c.getId().getPath()) == 'oficios') CAT = c })
  return CAT
}
function xpApi() { const c = cat(); return c ? c.getExperience().get() : null }
function nivel(pl) { const x = xpApi(); return x ? x.getLevel(pl) : 0 }
function darXP(pl, n, motivo) {
  const x = xpApi(); if (!x || n <= 0) return
  x.addTotal(pl, Math.round(n))
  if (motivo) pl.tell(Text.of(`[SISTEMA] +${Math.round(n)} XP: ${motivo}`).color(0x4fc3f7))
}
function jefes(pl) { return global.bautiJefes ? global.bautiJefes(pl) : 0 }

// ---------- Rangos: [nivel minimo, letra, color chat, jefes distintos derrotados, codigo de color]
const RANGOS = [
  [0, 'E', 'gray', 0, '§7'], [8, 'D', 'green', 0, '§a'], [16, 'C', 'aqua', 1, '§b'],
  [24, 'B', 'blue', 3, '§9'], [32, 'A', 'light_purple', 5, '§d'], [40, 'S', 'gold', 8, '§6']
]
function idxDe(letra) { for (let i = 0; i < RANGOS.length; i++) if (RANGOS[i][1] == letra) return i; return 0 }
function idxRango(pl) {
  const lv = nivel(pl), j = jefes(pl)
  let i = 0
  for (let k = 0; k < RANGOS.length; k++) if (lv >= RANGOS[k][0] && j >= RANGOS[k][3]) i = k
  const prev = pl.persistentData.getString('sis_rango')
  return prev ? Math.max(i, idxDe(prev)) : i
}

ServerEvents.loaded(e => {
  for (const r of RANGOS) {
    const t = 'rango_' + r[1].toLowerCase()
    e.server.runCommandSilent(`team add ${t}`)
    e.server.runCommandSilent(`team modify ${t} prefix {"text":"[${r[1]}] ","color":"${r[2]}","bold":true}`)
  }
})

function revisarRango(pl, anunciar) {
  const r = RANGOS[idxRango(pl)], d = pl.persistentData, prev = d.getString('sis_rango')
  if (prev == r[1]) return
  d.putString('sis_rango', r[1])
  pl.server.runCommandSilent(`team join rango_${r[1].toLowerCase()} ${pl.username}`)
  if (anunciar && prev != '') {
    pl.server.runCommandSilent(`tellraw @a {"text":"[SISTEMA] ${pl.username} ascendió a Cazador de rango ${r[1]}","color":"${r[2]}","bold":true}`)
    pl.server.runCommandSilent(`title ${pl.username} title {"text":"RANGO ${r[1]}","color":"${r[2]}","bold":true}`)
    pl.server.runCommandSilent(`execute at ${pl.username} run playsound minecraft:ui.toast.challenge_complete master ${pl.username}`)
    ventana(pl, '§e§l¡ ASCENSO !', [
      `§fAhora sos Cazador de rango ${r[4]}§l${r[1]}`, '',
      '§7Tu nombre muestra el rango nuevo.', '§7J = Sistema · K = mejoras'
    ], 8)
  }
}

// ---------- Ventana del Sistema (Painter de KubeJS, se dibuja en el cliente)
const VW = 240, VMAX = 16
function ventana(pl, titulo, lineas, segundos) {
  const h = 30 + lineas.length * 11
  const x0 = `$screenW/2-${VW / 2}`, y0 = `$screenH/2-${Math.round(h / 2) + 20}`
  const o = {
    sis_bg: { type: 'rectangle', x: x0, y: y0, w: VW, h: h, color: '#E0060E22', visible: true },
    sis_b1: { type: 'rectangle', x: x0, y: y0, w: VW, h: 1, color: '#FF46C8FF', visible: true },
    sis_b2: { type: 'rectangle', x: x0, y: `${y0}+${h - 1}`, w: VW, h: 1, color: '#FF46C8FF', visible: true },
    sis_b3: { type: 'rectangle', x: x0, y: y0, w: 1, h: h, color: '#FF46C8FF', visible: true },
    sis_b4: { type: 'rectangle', x: `${x0}+${VW - 1}`, y: y0, w: 1, h: h, color: '#FF46C8FF', visible: true },
    sis_b5: { type: 'rectangle', x: `${x0}+8`, y: `${y0}+19`, w: VW - 16, h: 1, color: '#8046C8FF', visible: true },
    sis_t: { type: 'text', text: titulo, x: '$screenW/2', y: `${y0}+7`, alignX: 'center', shadow: true, visible: true }
  }
  for (let i = 0; i < VMAX; i++) {
    o['sis_l' + i] = i < lineas.length
      ? { type: 'text', text: lineas[i] || ' ', x: `${x0}+9`, y: `${y0}+${25 + i * 11}`, shadow: true, visible: true }
      : { type: 'text', text: ' ', visible: false }
  }
  pl.paint(o)
  const d = pl.persistentData, tok = d.getInt('sis_win') + 1
  d.putInt('sis_win', tok); d.putBoolean('sis_open', true)
  if (segundos > 0) pl.server.scheduleInTicks(segundos * 20, () => { if (d.getInt('sis_win') == tok) cerrar(pl) })
}
function cerrar(pl) {
  const o = {}
  for (const k of ['sis_bg', 'sis_b1', 'sis_b2', 'sis_b3', 'sis_b4', 'sis_b5', 'sis_t']) o[k] = { visible: false }
  for (let i = 0; i < VMAX; i++) o['sis_l' + i] = { visible: false }
  pl.paint(o)
  pl.persistentData.putBoolean('sis_open', false)
}

// ---------- Misiones diarias (3 al azar por dia, hora de Uruguay). No castigan.
const POOL = [
  { id: 'hostiles', txt: 'Matar 25 monstruos', n: 25, xp: 250 },
  { id: 'zombies', txt: 'Matar 15 zombies', n: 15, xp: 200 },
  { id: 'esqueletos', txt: 'Matar 12 esqueletos', n: 12, xp: 200 },
  { id: 'minerales', txt: 'Minar 24 minerales', n: 24, xp: 250 },
  { id: 'cultivos', txt: 'Cosechar 48 cultivos', n: 48, xp: 200 },
  { id: 'comidas_fd', txt: "Comer 5 platos de Farmer's Delight", n: 5, xp: 200 },
  { id: 'create', txt: 'Craftear 10 cosas de Create', n: 10, xp: 250 },
  { id: 'caminar', txt: 'Recorrer 3000 bloques', n: 3000, xp: 200 },
  { id: 'pescar', txt: 'Pescar 6 veces', n: 6, xp: 200 },
  { id: 'hornear', txt: 'Cocinar o fundir 32 cosas', n: 32, xp: 150 },
  { id: 'animales', txt: 'Criar 6 animales', n: 6, xp: 200 },
]
function hoy() { return String(LocalDate.now(ZoneId.of('America/Montevideo'))) }
function ayer() { return String(LocalDate.now(ZoneId.of('America/Montevideo')).minusDays(1)) }
function misiones(pl) {
  const d = pl.persistentData
  if (d.getString('sis_dia') != hoy()) {
    let disp = POOL.slice(); let elegidas = []
    while (elegidas.length < 3) elegidas.push(disp.splice(Math.floor(Math.random() * disp.length), 1)[0].id)
    d.putString('sis_dia', hoy()); d.putString('sis_mis', elegidas.join(',')); d.putString('sis_hechas', '')
    for (const m of POOL) d.putInt('sis_p_' + m.id, 0)
    d.putBoolean('sis_aviso', true)
  }
  return d.getString('sis_mis').split(',').filter(x => x != '')
}
function lineasMisiones(pl) {
  const act = misiones(pl), d = pl.persistentData, hechas = d.getString('sis_hechas').split(',')
  return act.map(id => {
    const m = POOL.find(x => x.id == id), v = Math.min(m.n, d.getInt('sis_p_' + id)), ok = hechas.indexOf(id) >= 0
    return ok ? `§a ✔ ${m.txt}  §2${v}/${m.n}` : `§f • ${m.txt}  §e${v}/${m.n}  §8+${m.xp}`
  })
}

function avanzar(pl, id, cant) {
  if (!pl || !pl.isPlayer || !pl.isPlayer()) return
  const act = misiones(pl); if (act.indexOf(id) < 0) return
  const d = pl.persistentData, hechas = d.getString('sis_hechas').split(',').filter(x => x != '')
  if (hechas.indexOf(id) >= 0) return
  const m = POOL.find(x => x.id == id), v = d.getInt('sis_p_' + id) + (cant || 1)
  d.putInt('sis_p_' + id, v)
  if (v >= m.n) {
    hechas.push(id); d.putString('sis_hechas', hechas.join(','))
    pl.server.runCommandSilent(`execute at ${pl.username} run playsound minecraft:entity.player.levelup master ${pl.username}`)
    darXP(pl, m.xp, 'misión "' + m.txt + '" completada')
    const todas = act.every(x => hechas.indexOf(x) >= 0)
    if (todas) {
      const racha = d.getString('sis_racha_dia') == ayer() ? d.getInt('sis_racha') + 1 : 1
      d.putInt('sis_racha', racha); d.putString('sis_racha_dia', hoy())
      darXP(pl, 200 + Math.min(racha, 5) * 40, `todas las misiones del día (racha ${racha})`)
    }
    ventana(pl, '§a§lMISIÓN COMPLETADA', [`§f${m.txt}`, `§b+${m.xp} XP`].concat(todas ? ['', '§e¡Terminaste las misiones de hoy!'] : []), 5)
  } else if (id != 'caminar' && v % Math.max(1, Math.floor(m.n / 5)) == 0) {
    pl.setStatusMessage(Text.of(`${m.txt}: ${v}/${m.n}`).color(0x4fc3f7))
  }
}

function estado(pl) {
  revisarRango(pl, true)
  const x = xpApi(), c = cat(), lv = nivel(pl), ri = idxRango(pl), r = RANGOS[ri], j = jefes(pl)
  const cur = x ? x.getCurrent(pl) : 0, req = x ? x.getRequired(pl, lv) : 0, pts = c ? c.getPointsLeft(pl) : 0
  const vida = Math.round(pl.getAttributeValue(SisAttr.MAX_HEALTH)) / 2
  const dmg = Math.round(pl.getAttributeValue(SisAttr.ATTACK_DAMAGE) * 10) / 10
  const L = [
    `§7Cazador: §f${pl.username}    §7Rango: ${r[4]}§l${r[1]}`,
    `§7Nivel: §f${lv}   §7XP: §f${cur}§7/§f${req}`,
    `§7Vida: §c${vida} ❤   §7Daño: §6${dmg}   §7Jefes: §c${j}`,
    pts > 0 ? `§e§l${pts} punto(s) para mejorar §r§7→ tecla §fK` : '§7Mejoras (vida, daño, etc.): tecla §fK',
    '',
    `§b§lMISIONES DIARIAS  §r§7racha: §f${pl.persistentData.getInt('sis_racha')} día(s)`
  ].concat(lineasMisiones(pl))
  L.push('')
  if (ri + 1 < RANGOS.length) {
    const n = RANGOS[ri + 1]
    L.push(`§7Próximo: ${n[4]}Rango ${n[1]} §7→ nivel §f${lv}/${n[0]}` + (n[3] > 0 ? ` §7+ jefes §f${j}/${n[3]}` : ''))
  } else L.push('§6§lRango máximo alcanzado')
  ventana(pl, '§b§l[ SISTEMA ]', L, 30)
}
function alternar(pl) { if (pl.persistentData.getBoolean('sis_open')) cerrar(pl); else estado(pl) }

ServerEvents.commandRegistry(e => {
  const { commands: C } = e
  e.register(C.literal('sistema')
    .executes(ctx => { estado(ctx.source.player); return 1 })
    .then(C.literal('arbol').executes(ctx => { const c = cat(); if (c) c.openScreen(ctx.source.player); return 1 })))
})
NetworkEvents.dataReceived('bauti_sistema', e => alternar(e.player))

PlayerEvents.loggedIn(e => {
  const pl = e.player
  pl.persistentData.putBoolean('sis_open', false)
  misiones(pl); revisarRango(pl, false)
  pl.persistentData.putInt('sis_lv', nivel(pl))
  pl.server.scheduleInTicks(100, () => {
    const d = pl.persistentData
    const L = d.getBoolean('sis_aviso') ? ['§fTenés misiones nuevas:'] : ['§fMisiones de hoy:']
    d.putBoolean('sis_aviso', false)
    ventana(pl, '§b§l[ SISTEMA ]  §r§fBienvenido, Cazador', L.concat(lineasMisiones(pl), ['', '§7J = ventana del Sistema · K = mejoras']), 10)
  })
})

PlayerEvents.tick(e => {
  const pl = e.player; if (pl.age % 100 != 0) return
  const d = pl.persistentData
  const lv = nivel(pl), antes = d.getInt('sis_lv')
  if (lv > antes) {
    d.putInt('sis_lv', lv)
    const c = cat(), pts = c ? c.getPointsLeft(pl) : 0
    ventana(pl, '§b§lSUBISTE DE NIVEL', [`§fNivel §b§l${lv}`, `§e${pts} punto(s) para mejorar §7→ tecla §fK`], 6)
  } else if (lv != antes) d.putInt('sis_lv', lv)
  revisarRango(pl, true)
  misiones(pl)
  if (d.getBoolean('sis_aviso')) {
    d.putBoolean('sis_aviso', false)
    ventana(pl, '§b§l[ SISTEMA ]  §r§fNuevo día', ['§fMisiones de hoy:'].concat(lineasMisiones(pl)), 10)
  }
  if (d.contains('sis_x')) {
    const dx = pl.x - d.getDouble('sis_x'), dz = pl.z - d.getDouble('sis_z'), dist = Math.sqrt(dx * dx + dz * dz)
    if (dist > 0.5 && dist < 120) avanzar(pl, 'caminar', Math.floor(dist))
  }
  d.putDouble('sis_x', pl.x); d.putDouble('sis_z', pl.z)
})

EntityEvents.death(e => {
  const src = e.source.player; if (!src) return
  const ent = e.entity, type = String(ent.type)
  if (ent.monster) avanzar(src, 'hostiles')
  if (['minecraft:zombie', 'minecraft:husk', 'minecraft:drowned', 'minecraft:zombie_villager'].indexOf(type) >= 0) avanzar(src, 'zombies')
  if (['minecraft:skeleton', 'minecraft:stray', 'minecraft:wither_skeleton'].indexOf(type) >= 0) avanzar(src, 'esqueletos')
})

BlockEvents.broken(e => {
  const pl = e.player; if (!pl) return
  const b = e.block
  if (b.hasTag('forge:ores')) avanzar(pl, 'minerales')
  else if (b.hasTag('minecraft:crops')) {
    const st = b.blockState, bl = st.block
    if (!bl.getMaxAge || bl.isMaxAge(st)) avanzar(pl, 'cultivos')
  }
})

ItemEvents.foodEaten(e => { if (e.item.mod == 'farmersdelight') avanzar(e.player, 'comidas_fd') })
ItemEvents.crafted(e => { if (e.item.mod == 'create') avanzar(e.player, 'create', e.item.count) })
ItemEvents.smelted(e => avanzar(e.player, 'hornear', e.item.count))
global.bautiPescar = pl => avanzar(pl, 'pescar')
// crias: el evento de Forge se escucha en startup_scripts/eventos.js y llama a esto
global.bautiCriar = pl => avanzar(pl, 'animales')
