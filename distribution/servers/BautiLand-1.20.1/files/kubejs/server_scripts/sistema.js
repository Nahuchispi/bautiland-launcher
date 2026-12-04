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
    aviso(pl, '§e§l¡ ASCENSO !', [
      `§fAhora sos Cazador de rango ${r[4]}§l${r[1]}`, '',
      '§7Tu nombre muestra el rango nuevo.'
    ], 8)
  }
}

// ---------- Avisos (toast del mod bautisistema en el cliente)
function aviso(pl, titulo, lineas, segundos) {
  pl.sendData('bauti_sistema_toast', { t: titulo, l: lineas.filter(x => x != '').join('\n'), s: segundos || 6 })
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
    aviso(pl, '§a§lMISIÓN COMPLETADA', [`§f${m.txt}`, `§b+${m.xp} XP`].concat(todas ? ['', '§e¡Terminaste las misiones de hoy!'] : []), 5)
  } else if (id != 'caminar' && v % Math.max(1, Math.floor(m.n / 5)) == 0) {
    pl.setStatusMessage(Text.of(`${m.txt}: ${v}/${m.n}`).color(0x4fc3f7))
  }
}

// ---------- Pantalla del Sistema (mod bautisistema): datos en JSON, botones "+" mandan /sistema subir <rama>
const RAMAS = [
  { id: 'fuerza', k: 'c', nombre: 'FUERZA' }, { id: 'vitalidad', k: 's', nombre: 'VITALIDAD' },
  { id: 'agilidad', k: 'e', nombre: 'AGILIDAD' }, { id: 'sentidos', k: 'o', nombre: 'SENTIDOS' }
]
const COLORES = { E: 0xAAAAAA, D: 0x55FF55, C: 0x55FFFF, B: 0x6E8BFF, A: 0xFF66FF, S: 0xFFB300 }
function nodos(k) { return [k + '0', k + '1', k + '2', k + '2s0', k + '2s1', k + '3', k + '4', k + '5', k + '5s0', k + '5s1', k + 'cap'] }
function estadoNodo(pl, id) { const c = cat(); if (!c) return ''; const sk = c.getSkill(id); return sk.isPresent() ? String(sk.get().getState(pl)) : '' }
function desbloqueados(pl, k) { return nodos(k).filter(id => estadoNodo(pl, id) == 'UNLOCKED') }
function bonus(k, u) {
  const n = f => u.filter(f).length
  const spine = n(id => /^[a-z]\d$/.test(id)), s0 = n(id => id.endsWith('s0')), s1 = n(id => id.endsWith('s1')), cap = u.indexOf(k + 'cap') >= 0 ? 1 : 0
  if (k == 'c') return `+${spine * 2 + cap * 4}% daño · +${s1 + cap * 2}% resist.`
  if (k == 's') return `+${spine * 0.5 + cap} ❤ · -${s0 * 5}% hambre`
  if (k == 'e') return `+${spine}% velocidad · +${s0 * 3}% salto`
  return `+${spine * 4}% picado · +${Math.round(s0 * 10) / 100 * 10} fortuna`
}
function estado(pl) {
  revisarRango(pl, true)
  const x = xpApi(), c = cat(), lv = Number(nivel(pl)), ri = idxRango(pl), r = RANGOS[ri], j = Number(jefes(pl)), d = pl.persistentData
  const stats = RAMAS.map(b => {
    const u = desbloqueados(pl, b.k)
    return { id: b.id, name: b.nombre, have: u.length, max: 11, can: u.length < 11, bonus: bonus(b.k, u) }
  })
  const act = misiones(pl), hechas = String(d.getString('sis_hechas')).split(',')
  const quests = act.map(id => {
    const m = POOL.find(q => q.id == id)
    return { txt: m.txt, v: Math.min(m.n, Number(d.getInt('sis_p_' + id))), n: m.n, xp: m.xp, done: hechas.indexOf(id) >= 0 }
  })
  let next = 'Rango máximo alcanzado'
  if (ri + 1 < RANGOS.length) { const n = RANGOS[ri + 1]; next = `Próximo: Rango ${n[1]}  ·  nivel ${lv}/${n[0]}` + (n[3] > 0 ? `  ·  jefes ${j}/${n[3]}` : '') }
  const payload = {
    name: String(pl.username), rank: r[1], rankColor: COLORES[r[1]], level: lv,
    xp: x ? Number(x.getCurrent(pl)) : 0, xpReq: x ? Number(x.getRequired(pl, lv)) : 0,
    hp: Number(pl.getAttributeValue(SisAttr.MAX_HEALTH)) / 2, dmg: Math.round(Number(pl.getAttributeValue(SisAttr.ATTACK_DAMAGE)) * 10) / 10,
    jefes: j, points: c ? Number(c.getPointsLeft(pl)) : 0, racha: Number(d.getInt('sis_racha')), stats: stats, quests: quests, next: next
  }
  pl.sendData('bauti_sistema_ui', { json: JSON.stringify(payload) })
}
function subir(pl, rama) {
  const b = RAMAS.find(x => x.id == rama), c = cat(); if (!b || !c) return
  if (c.getPointsLeft(pl) > 0) {
    const id = nodos(b.k).find(n => estadoNodo(pl, n) == 'AFFORDABLE')
    if (id) {
      c.getSkill(id).get().unlock(pl)
      pl.server.runCommandSilent(`execute at ${pl.username} run playsound minecraft:block.amethyst_block.chime master ${pl.username} ~ ~ ~ 1 1.5`)
    }
  }
  estado(pl)
}

ServerEvents.commandRegistry(e => {
  const { commands: C } = e
  let subirCmd = C.literal('subir')
  for (const b of RAMAS) {
    const id = b.id
    subirCmd = subirCmd.then(C.literal(id).executes(ctx => { subir(ctx.source.player, id); return 1 }))
  }
  e.register(C.literal('sistema')
    .executes(ctx => { estado(ctx.source.player); return 1 })
    .then(subirCmd)
    .then(C.literal('arbol').executes(ctx => { const c = cat(); if (c) c.openScreen(ctx.source.player); return 1 })))
})
NetworkEvents.dataReceived('bauti_sistema', e => estado(e.player))

PlayerEvents.loggedIn(e => {
  const pl = e.player
  pl.persistentData.putBoolean('sis_open', false)
  misiones(pl); revisarRango(pl, false)
  pl.persistentData.putInt('sis_lv', nivel(pl))
  pl.server.scheduleInTicks(100, () => {
    const d = pl.persistentData
    const L = d.getBoolean('sis_aviso') ? ['§fTenés misiones nuevas:'] : ['§fMisiones de hoy:']
    d.putBoolean('sis_aviso', false)
    aviso(pl, '§b§l[ SISTEMA ]  §r§fBienvenido, Cazador', L.concat(lineasMisiones(pl), ['', '§7Tecla J: ver estado y subir stats']), 10)
  })
})

PlayerEvents.tick(e => {
  const pl = e.player; if (pl.age % 100 != 0) return
  const d = pl.persistentData
  const lv = nivel(pl), antes = d.getInt('sis_lv')
  if (lv > antes) {
    d.putInt('sis_lv', lv)
    const c = cat(), pts = c ? c.getPointsLeft(pl) : 0
    aviso(pl, '§b§lSUBISTE DE NIVEL', [`§fNivel §b§l${lv}`, `§e${pts} punto(s) para mejorar §7→ tecla §fJ`], 6)
  } else if (lv != antes) d.putInt('sis_lv', lv)
  revisarRango(pl, true)
  misiones(pl)
  if (d.getBoolean('sis_aviso')) {
    d.putBoolean('sis_aviso', false)
    aviso(pl, '§b§l[ SISTEMA ]  §r§fNuevo día', ['§fMisiones de hoy:'].concat(lineasMisiones(pl)), 10)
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
