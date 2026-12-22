// BautiLand "El Sistema" (Solo Leveling suave), propio (sin Pufferfish's Skills).
// - Ventana del Sistema (tecla J o /sistema): rango, nivel, XP, stats con "+", misiones diarias, proximo rango.
// - XP: matar mobs, minar minerales, comer, pescar, misiones. 1 punto por nivel (max 44), 11 por stat.
// - Rangos E-S: nivel + jefes distintos (hitos.js). Nunca se baja de rango.
// - OP: /sistema darxp <jugador> <cantidad>, /sistema reiniciarpuntos <jugador>
const SisLocalDate = Java.loadClass('java.time.LocalDate')
const SisZone = Java.loadClass('java.time.ZoneId')
const SisAttr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const SisReg = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
const SisRL = Java.loadClass('net.minecraft.resources.ResourceLocation')

// ---------- Niveles y XP
const SIS_MAX_NIVEL = 44
// v4: subir cuesta ~3 veces mas que antes (nivel 44 = ~160.000 XP en total)
function xpPara(lv) { return Math.round(Math.min(150 + 30 * Math.pow(lv, 1.5), 9000)) }
function nivel(pl) { return pl.persistentData.getInt('sis_nivel') }
function darXP(pl, n, motivo) {
  if (!pl || !pl.persistentData) return
  n = Math.round(n); if (n <= 0) return
  const d = pl.persistentData
  let lv = d.getInt('sis_nivel'), xp = d.getInt('sis_xp') + n, subio = false
  while (lv < SIS_MAX_NIVEL && xp >= xpPara(lv)) { xp -= xpPara(lv); lv++; subio = true }
  if (lv >= SIS_MAX_NIVEL) xp = 0
  d.putInt('sis_nivel', lv); d.putInt('sis_xp', xp)
  if (motivo) pl.setStatusMessage(Text.of(`+${n} XP · ${motivo}`).color(0x4fc3f7))
  if (subio) {
    pl.server.runCommandSilent(`execute at ${pl.username} run playsound minecraft:entity.player.levelup master ${pl.username} ~ ~ ~ 1 0.8`)
    aviso(pl, '§b§lSUBISTE DE NIVEL', [`§fNivel §b§l${lv}`, `§e${puntos(pl)} punto(s) para mejorar §7→ tecla §fJ`], 6)
    revisarRango(pl, true)
  }
}
function jefes(pl) { return global.bautiJefes ? global.bautiJefes(pl) : 0 }

// ---------- Stats: cada punto suma esto (11 puntos max por stat)
const RAMAS = [
  // fuerza sube el daño BASE del jugador: asi se ve en el numero de la espada/hacha
  { id: 'fuerza', nombre: 'FUERZA', mods: [['minecraft:generic.attack_damage', 0.25, 'base'], ['puffish_attributes:resistance', 0.004, 'add']],
    bonus: n => `+${n * 0.25} daño de arma · +${Math.round(n * 4) / 10}% resist.` },
  { id: 'vitalidad', nombre: 'VITALIDAD', mods: [['minecraft:generic.max_health', 1, 'add'], ['puffish_attributes:stamina', 0.01, 'multiply_base']],
    bonus: n => `+${n / 2} ❤ · -${n}% hambre` },
  { id: 'agilidad', nombre: 'AGILIDAD', mods: [['minecraft:generic.movement_speed', 0.01, 'multiply_base'], ['puffish_attributes:jump', 0.01, 'multiply_base']],
    bonus: n => `+${n}% velocidad · +${n}% salto` },
  { id: 'sentidos', nombre: 'SENTIDOS', mods: [['puffish_attributes:mining_speed', 0.03, 'multiply_base'], ['minecraft:generic.luck', 0.1, 'add']],
    bonus: n => `+${n * 3}% picado · +${Math.round(n) / 10} suerte` },
]
const SIS_POR_RAMA = 11
// Tope de puntos por stat segun el rango: E 2, D 4, C 6, B 8, A 10, S 11 (el maximo solo en S)
const SIS_TOPE = [2, 4, 6, 8, 10, 11]
function tope(pl) { return SIS_TOPE[idxRango(pl)] }
function gastados(pl) { let t = 0; RAMAS.forEach(b => { t += pl.persistentData.getInt('sis_pt_' + b.id) }); return t }
function puntos(pl) { return Math.max(0, nivel(pl) - gastados(pl)) }
function uuidDe(i, j) { return `b4a71a11-0000-4000-8000-0000005150${i}${j}` }
function aplicarStats(pl) {
  let tp = tope(pl)
  // v3 daba la fuerza como melee_damage: sacarlo (ahora es daño base)
  pl.server.runCommandSilent(`attribute ${pl.username} puffish_attributes:melee_damage modifier remove ${uuidDe(0, 0)}`)
  RAMAS.forEach((b, i) => {
    let n = Math.min(tp, pl.persistentData.getInt('sis_pt_' + b.id))
    b.mods.forEach((m, j) => {
      if (m[2] == 'base') { pl.server.runCommandSilent(`attribute ${pl.username} ${m[0]} base set ${1 + Math.round(m[1] * n * 100) / 100}`); return }
      let u = uuidDe(i, j)
      pl.server.runCommandSilent(`attribute ${pl.username} ${m[0]} modifier remove ${u}`)
      if (n > 0) pl.server.runCommandSilent(`attribute ${pl.username} ${m[0]} modifier add ${u} bauti_sistema ${Math.round(m[1] * n * 10000) / 10000} ${m[2]}`)
    })
  })
}
// Limpia mejoras viejas del arbol de Pufferfish (por si quedaron guardadas en el jugador)
const SIS_ATTRS_VIEJOS = ['minecraft:generic.max_health', 'minecraft:generic.movement_speed', 'minecraft:generic.luck', 'puffish_attributes:melee_damage',
  'puffish_attributes:ranged_damage', 'puffish_attributes:resistance', 'puffish_attributes:stamina', 'puffish_attributes:fall_reduction', 'puffish_attributes:jump',
  'puffish_attributes:mount_speed', 'puffish_attributes:sprinting_speed', 'puffish_attributes:mining_speed', 'puffish_attributes:fortune',
  'puffish_attributes:repair_cost', 'puffish_attributes:consuming_speed', 'puffish_attributes:tamed_damage']
function limpiarViejos(pl) {
  SIS_ATTRS_VIEJOS.forEach(id => {
    try {
      let at = SisReg.ATTRIBUTES.getValue(SisRL.tryParse(id)); if (!at) return
      let inst = pl.getAttribute(at); if (!inst) return
      Array.from(inst.getModifiers()).forEach(m => { if (String(m.getName()).indexOf('puffish') >= 0) inst.removeModifier(m.getId()) })
    } catch (err) { }
  })
}

// ---------- Rangos: [nivel minimo, letra, color chat, jefes distintos derrotados, codigo de color]
const RANGOS = [
  [0, 'E', 'gray', 0, '§7'], [8, 'D', 'green', 0, '§a'], [16, 'C', 'aqua', 3, '§b'],
  [24, 'B', 'blue', 9, '§9'], [32, 'A', 'light_purple', 15, '§d'], [40, 'S', 'gold', 24, '§6']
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
  RANGOS.forEach(r => {
    let t = 'rango_' + r[1].toLowerCase()
    e.server.runCommandSilent(`team add ${t}`)
    e.server.runCommandSilent(`team modify ${t} prefix {"text":"[${r[1]}] ","color":"${r[2]}","bold":true}`)
    e.server.runCommandSilent(`team modify ${t} friendlyFire true`)
  })
})

// El prefijo [E]/[D]/... del chat sale del team: si el team no coincide con el rango, lo corrige
// 19 dic (Nahuel): coronitas al lado del nombre en el tab. Usan un team aparte por rango (mismo prefijo + sufijo corona).
var SIS_CORONAS = { 'Brindon03': '#E8E8F0' }
function equipoDe(pl, r) {
  var base = 'rango_' + r[1].toLowerCase(), color = SIS_CORONAS[String(pl.username)]
  if (!color) return base
  var t = base + '_corona', s = pl.server
  s.runCommandSilent(`team add ${t}`)
  s.runCommandSilent(`team modify ${t} prefix {"text":"[${r[1]}] ","color":"${r[2]}","bold":true}`)
  s.runCommandSilent(`team modify ${t} suffix {"text":" \\uE100","color":"#FFFFFF"}`)
  s.runCommandSilent(`team modify ${t} friendlyFire true`)
  return t
}
function syncEquipo(pl) {
  var r = RANGOS[idxRango(pl)], t = pl.getTeam()
  var base = 'rango_' + r[1].toLowerCase(), quiero = SIS_CORONAS[String(pl.username)] ? base + '_corona' : base
  if (!t || String(t.getName()) != quiero) pl.server.runCommandSilent(`team join ${equipoDe(pl, r)} ${pl.username}`)
}
function revisarRango(pl, anunciar) {
  const r = RANGOS[idxRango(pl)], d = pl.persistentData, prev = d.getString('sis_rango')
  syncEquipo(pl)
  if (prev == r[1]) return
  d.putString('sis_rango', r[1])
  aplicarStats(pl)
  pl.server.runCommandSilent(`team join ${equipoDe(pl, r)} ${pl.username}`)
  if (anunciar && prev != '') {
    pl.server.runCommandSilent(`tellraw @a {"text":"[SISTEMA] ${pl.username} ascendió a Cazador de rango ${r[1]}","color":"${r[2]}","bold":true}`)
    pl.server.runCommandSilent(`title ${pl.username} title {"text":"RANGO ${r[1]}","color":"${r[2]}","bold":true}`)
    pl.server.runCommandSilent(`execute at ${pl.username} run playsound minecraft:ui.toast.challenge_complete master ${pl.username}`)
    aviso(pl, '§e§l¡ ASCENSO !', [`§fAhora sos Cazador de rango ${r[4]}§l${r[1]}`, '', '§7Tu nombre muestra el rango nuevo.'], 8)
  }
}

// ---------- Avisos (toast del mod bautisistema en el cliente)
function aviso(pl, titulo, lineas, segundos) {
  pl.sendData('bauti_sistema_toast', { t: titulo, l: lineas.filter(x => x != '').join('\n'), s: segundos || 6 })
}

// ---------- Misiones diarias (3 por dia, hora de Uruguay). No castigan.
// 22 dic: cambian segun el rango. g = grupo: 0 (rangos E y D), 1 (C y B), 2 (A y S). ev = que cuenta. tipo: 'caza' u 'oficio'.
// Cada dia tocan 1 de caza, 1 de oficio y 1 cualquiera del grupo. si = dimension que el jugador ya tiene que haber pisado (el End puede estar cerrado).
const POOL = [
  // --- Rangos E y D
  { id: 'hostiles', ev: 'hostiles', g: 0, tipo: 'caza', txt: 'Matar 25 monstruos', n: 25, xp: 250 },
  { id: 'zombies', ev: 'zombies', g: 0, tipo: 'caza', txt: 'Matar 15 zombies', n: 15, xp: 200 },
  { id: 'esqueletos', ev: 'esqueletos', g: 0, tipo: 'caza', txt: 'Matar 12 esqueletos', n: 12, xp: 200 },
  { id: 'minerales', ev: 'minerales', g: 0, tipo: 'oficio', txt: 'Minar 24 minerales', n: 24, xp: 250 },
  { id: 'cultivos', ev: 'cultivos', g: 0, tipo: 'oficio', txt: 'Cosechar 48 cultivos', n: 48, xp: 200 },
  { id: 'comidas_fd', ev: 'comidas_fd', g: 0, tipo: 'oficio', txt: "Comer 5 platos de Farmer's Delight", n: 5, xp: 200 },
  { id: 'create', ev: 'create', g: 0, tipo: 'oficio', txt: 'Craftear 10 cosas de Create', n: 10, xp: 250 },
  { id: 'caminar', ev: 'caminar', g: 0, tipo: 'oficio', txt: 'Recorrer 3000 bloques', n: 3000, xp: 200 },
  { id: 'pescar', ev: 'pescar', g: 0, tipo: 'oficio', txt: 'Pescar 6 veces', n: 6, xp: 200 },
  { id: 'hornear', ev: 'hornear', g: 0, tipo: 'oficio', txt: 'Cocinar o fundir 32 cosas', n: 32, xp: 150 },
  { id: 'animales', ev: 'animales', g: 0, tipo: 'oficio', txt: 'Criar 6 animales', n: 6, xp: 200 },
  // --- Rangos C y B
  { id: 'hostiles_2', ev: 'hostiles', g: 1, tipo: 'caza', txt: 'Matar 45 monstruos', n: 45, xp: 400 },
  { id: 'creepers_2', ev: 'creepers', g: 1, tipo: 'caza', txt: 'Matar 8 creepers', n: 8, xp: 350 },
  { id: 'endermans_2', ev: 'endermans', g: 1, tipo: 'caza', txt: 'Matar 6 endermans', n: 6, xp: 350 },
  { id: 'nether_2', ev: 'nether', g: 1, tipo: 'caza', txt: 'Matar 20 monstruos del Nether', n: 20, xp: 400, si: 'minecraft:the_nether' },
  { id: 'minerales_2', ev: 'minerales', g: 1, tipo: 'oficio', txt: 'Minar 48 minerales', n: 48, xp: 400 },
  { id: 'diamantes_2', ev: 'diamantes', g: 1, tipo: 'oficio', txt: 'Minar 6 diamantes (sin seda)', n: 6, xp: 400 },
  { id: 'cultivos_2', ev: 'cultivos', g: 1, tipo: 'oficio', txt: 'Cosechar 128 cultivos', n: 128, xp: 350 },
  { id: 'create_2', ev: 'create', g: 1, tipo: 'oficio', txt: 'Craftear 32 cosas de Create', n: 32, xp: 350 },
  { id: 'caminar_2', ev: 'caminar', g: 1, tipo: 'oficio', txt: 'Recorrer 6000 bloques', n: 6000, xp: 350 },
  { id: 'pescar_2', ev: 'pescar', g: 1, tipo: 'oficio', txt: 'Pescar 12 veces', n: 12, xp: 350 },
  { id: 'animales_2', ev: 'animales', g: 1, tipo: 'oficio', txt: 'Criar 12 animales', n: 12, xp: 350 },
  // --- Rangos A y S
  { id: 'hostiles_3', ev: 'hostiles', g: 2, tipo: 'caza', txt: 'Matar 70 monstruos', n: 70, xp: 500 },
  { id: 'endermans_3', ev: 'endermans', g: 2, tipo: 'caza', txt: 'Matar 12 endermans', n: 12, xp: 500 },
  { id: 'nether_3', ev: 'nether', g: 2, tipo: 'caza', txt: 'Matar 35 monstruos del Nether', n: 35, xp: 550, si: 'minecraft:the_nether' },
  { id: 'wither_esq_3', ev: 'wither_esq', g: 2, tipo: 'caza', txt: 'Matar 8 esqueletos wither', n: 8, xp: 550, si: 'minecraft:the_nether' },
  { id: 'end_3', ev: 'end', g: 2, tipo: 'caza', txt: 'Matar 10 monstruos del End', n: 10, xp: 550, si: 'minecraft:the_end' },
  { id: 'jefe_3', ev: 'jefe', g: 2, tipo: 'caza', txt: 'Rematar 1 jefe o minijefe', n: 1, xp: 550 },
  { id: 'minerales_3', ev: 'minerales', g: 2, tipo: 'oficio', txt: 'Minar 80 minerales', n: 80, xp: 500 },
  { id: 'diamantes_3', ev: 'diamantes', g: 2, tipo: 'oficio', txt: 'Minar 12 diamantes (sin seda)', n: 12, xp: 550 },
  { id: 'cultivos_3', ev: 'cultivos', g: 2, tipo: 'oficio', txt: 'Cosechar 224 cultivos', n: 224, xp: 450 },
  { id: 'create_3', ev: 'create', g: 2, tipo: 'oficio', txt: 'Craftear 64 cosas de Create', n: 64, xp: 450 },
  { id: 'caminar_3', ev: 'caminar', g: 2, tipo: 'oficio', txt: 'Recorrer 10000 bloques', n: 10000, xp: 450 },
  { id: 'pescar_3', ev: 'pescar', g: 2, tipo: 'oficio', txt: 'Pescar 18 veces', n: 18, xp: 450 },
]
const SIS_GRUPO = [0, 0, 1, 1, 2, 2]  // E D C B A S
function sisMisionPorId(id) { return POOL.find(x => x.id == id) }
function sisMisionPosible(pl, m) {
  return !m.si || pl.persistentData.getBoolean('sis_fue_' + m.si)
}
function sisElegirMisiones(pl) {
  var g = SIS_GRUPO[idxRango(pl)], disp = POOL.filter(m => m.g == g && sisMisionPosible(pl, m)), salen = []
  function sacar(lista) {
    if (!lista.length) return
    var m = lista[Math.floor(Math.random() * lista.length)]
    salen.push(m.id); disp = disp.filter(x => x.id != m.id)
  }
  sacar(disp.filter(m => m.tipo == 'caza'))
  sacar(disp.filter(m => m.tipo == 'oficio'))
  sacar(disp)
  return salen
}
function hoy() { return String(SisLocalDate.now(SisZone.of('America/Montevideo'))) }
function ayer() { return String(SisLocalDate.now(SisZone.of('America/Montevideo')).minusDays(1)) }
function misiones(pl) {
  const d = pl.persistentData
  if (d.getString('sis_dia') != hoy()) {
    var elegidas = sisElegirMisiones(pl)
    d.putString('sis_dia', hoy()); d.putString('sis_mis', elegidas.join(',')); d.putString('sis_hechas', '')
    POOL.forEach(m => d.putInt('sis_p_' + m.id, 0))
    d.putBoolean('sis_aviso', true)
  }
  return d.getString('sis_mis').split(',').filter(x => x != '' && sisMisionPorId(x))
}
function lineasMisiones(pl) {
  const act = misiones(pl), d = pl.persistentData, hechas = d.getString('sis_hechas').split(',')
  return act.map(id => {
    const m = sisMisionPorId(id), v = Math.min(m.n, d.getInt('sis_p_' + id)), ok = hechas.indexOf(id) >= 0
    return ok ? `§a ✔ ${m.txt}  §2${v}/${m.n}` : `§f • ${m.txt}  §e${v}/${m.n}  §8+${m.xp}`
  })
}
// ev: lo que hizo el jugador ('zombies', 'minerales'...). Suma en cada mision de hoy que cuente eso.
function avanzar(pl, ev, cant) {
  if (!pl || !pl.isPlayer || !pl.isPlayer()) return
  const act = misiones(pl)
  act.forEach(id => { if (sisMisionPorId(id).ev == ev) sisAvanzarMision(pl, act, id, cant) })
}
function sisAvanzarMision(pl, act, id, cant) {
  const d = pl.persistentData, hechas = d.getString('sis_hechas').split(',').filter(x => x != '')
  if (hechas.indexOf(id) >= 0) return
  const m = sisMisionPorId(id), v = d.getInt('sis_p_' + id) + (cant || 1)
  d.putInt('sis_p_' + id, v)
  if (v >= m.n) {
    hechas.push(id); d.putString('sis_hechas', hechas.join(','))
    var todas = act.every(x => hechas.indexOf(x) >= 0)
    aviso(pl, '§a§lMISIÓN COMPLETADA', [`§f${m.txt}`, `§b+${m.xp} XP`].concat(todas ? ['', '§e¡Terminaste las misiones de hoy!'] : []), 5)
    darXP(pl, m.xp, 'misión completada')
    if (todas) {
      var racha = d.getString('sis_racha_dia') == ayer() ? d.getInt('sis_racha') + 1 : 1
      d.putInt('sis_racha', racha); d.putString('sis_racha_dia', hoy())
      darXP(pl, 200 + Math.min(racha, 5) * 40, `todas las misiones (racha ${racha})`)
    }
  } else if (m.ev != 'caminar' && v % Math.max(1, Math.floor(m.n / 5)) == 0) {
    pl.setStatusMessage(Text.of(`${m.txt}: ${v}/${m.n}`).color(0x4fc3f7))
  }
}

// ---------- Pantalla del Sistema (mod bautisistema): datos en JSON, botones "+" mandan /sistema subir <rama>
const COLORES = { E: 0xAAAAAA, D: 0x55FF55, C: 0x55FFFF, B: 0x6E8BFF, A: 0xFF66FF, S: 0xFFB300 }
function estado(pl) {
  revisarRango(pl, true)
  const lv = Number(nivel(pl)), ri = idxRango(pl), r = RANGOS[ri], j = Number(jefes(pl)), d = pl.persistentData
  const tp = tope(pl)
  const stats = RAMAS.map(b => {
    let n = Math.min(tp, Number(d.getInt('sis_pt_' + b.id)))
    return { id: b.id, name: b.nombre, have: n, max: tp, cap: SIS_POR_RAMA, can: n < tp, bonus: b.bonus(n) }
  })
  const act = misiones(pl), hechas = String(d.getString('sis_hechas')).split(',')
  const quests = act.map(id => {
    const m = sisMisionPorId(id)
    return { txt: m.txt, v: Math.min(m.n, Number(d.getInt('sis_p_' + id))), n: m.n, xp: m.xp, done: hechas.indexOf(id) >= 0 }
  })
  let next = 'Rango máximo alcanzado'
  if (ri + 1 < RANGOS.length) { next = `Próximo: Rango ${RANGOS[ri + 1][1]}  ·  nivel ${lv}/${RANGOS[ri + 1][0]}` + (RANGOS[ri + 1][3] > 0 ? `  ·  jefes ${j}/${RANGOS[ri + 1][3]}` : '') }
  const payload = {
    name: String(pl.username), rank: r[1], rankColor: COLORES[r[1]], level: lv,
    xp: lv >= SIS_MAX_NIVEL ? 1 : Number(d.getInt('sis_xp')), xpReq: lv >= SIS_MAX_NIVEL ? 1 : xpPara(lv),
    hp: Number(pl.getAttributeValue(SisAttr.MAX_HEALTH)) / 2, dmg: Math.round(Number(pl.getAttributeValue(SisAttr.ATTACK_DAMAGE)) * 10) / 10,
    jefes: j, points: puntos(pl), racha: Number(d.getInt('sis_racha')), stats: stats, quests: quests, next: next
  }
  pl.sendData('bauti_sistema_ui', { json: JSON.stringify(payload) })
}
function subir(pl, rama) {
  const b = RAMAS.find(x => x.id == rama); if (!b) return
  const d = pl.persistentData, n = d.getInt('sis_pt_' + b.id)
  if (n >= tope(pl) && n < SIS_POR_RAMA) {
    aviso(pl, '§c§lTOPE DE RANGO', [`§fCon rango ${RANGOS[idxRango(pl)][1]} llegás hasta ${tope(pl)} en cada stat.`, '§7Subí de rango (nivel + jefes) para seguir.'], 5)
  } else if (puntos(pl) > 0 && n < SIS_POR_RAMA) {
    d.putInt('sis_pt_' + b.id, n + 1)
    aplicarStats(pl)
    pl.server.runCommandSilent(`execute at ${pl.username} run playsound minecraft:block.amethyst_block.chime master ${pl.username} ~ ~ ~ 1 1.5`)
  }
  estado(pl)
}

ServerEvents.commandRegistry(e => {
  const { commands: C, arguments: A } = e
  let subirCmd = C.literal('subir')
  RAMAS.forEach(b => { subirCmd = subirCmd.then(C.literal(b.id).executes(ctx => { subir(ctx.source.player, b.id); return 1 })) })
  e.register(C.literal('sistema')
    .executes(ctx => { estado(ctx.source.player); return 1 })
    .then(subirCmd)
    .then(C.literal('arbol').executes(ctx => { estado(ctx.source.player); return 1 }))
    .then(C.literal('darxp').requires(s => s.hasPermission(2))
      .then(C.argument('jugador', A.PLAYER.create(e)).then(C.argument('cantidad', A.INTEGER.create(e)).executes(ctx => {
        const p = A.PLAYER.getResult(ctx, 'jugador'), n = A.INTEGER.getResult(ctx, 'cantidad')
        darXP(p, n, 'regalo de un admin'); ctx.source.sendSuccess(Text.of(`${p.username}: +${n} XP (nivel ${nivel(p)})`), true); return 1
      }))))
    .then(C.literal('reiniciarpuntos').requires(s => s.hasPermission(2))
      .then(C.argument('jugador', A.PLAYER.create(e)).executes(ctx => {
        const p = A.PLAYER.getResult(ctx, 'jugador')
        RAMAS.forEach(b => p.persistentData.putInt('sis_pt_' + b.id, 0))
        aplicarStats(p); ctx.source.sendSuccess(Text.of(`${p.username}: puntos devueltos (${puntos(p)})`), true); return 1
      }))))
})
NetworkEvents.dataReceived('bauti_sistema', e => estado(e.player))

PlayerEvents.loggedIn(e => {
  const pl = e.player
  limpiarViejos(pl); aplicarStats(pl)
  misiones(pl); revisarRango(pl, false)
  pl.server.scheduleInTicks(100, () => {
    const d = pl.persistentData
    const L = d.getBoolean('sis_aviso') ? ['§fTenés misiones nuevas:'] : ['§fMisiones de hoy:']
    d.putBoolean('sis_aviso', false)
    aviso(pl, '§b§l[ SISTEMA ]  §r§fBienvenido, Cazador', L.concat(lineasMisiones(pl), ['', '§7Tecla J: ver estado y subir stats']), 10)
  })
})
PlayerEvents.respawned(e => aplicarStats(e.player))

PlayerEvents.tick(e => {
  const pl = e.player; if (pl.age % 100 != 0) return
  const d = pl.persistentData
  var dim = String(pl.level.dimension)
  if (dim == 'minecraft:the_nether' || dim == 'minecraft:the_end') d.putBoolean('sis_fue_' + dim, true)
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

// ---------- XP por jefe (22 dic): valor fijo, solo para el que da el ultimo golpe. Siempre mas que cualquier mision (max 550).
// Repetir el MISMO jefe en el dia paga cada vez menos: 100%, 50%, 25% y despues 10%.
// Jefe nuevo = agregar una linea aca (y en hitos.js para el corazon y el contador de jefes).
var SIS_JEFES = {
  // minijefes
  'cataclysm:wadjet': 600, 'cataclysm:kobolediator': 600, 'cataclysm:coralssus': 600, 'cataclysm:coral_golem': 600,
  'cataclysm:ignited_berserker': 600, 'cataclysm:aptrgangr': 600, 'minecraft:elder_guardian': 600,
  // medianos (los de Blue Skies estan apagados en hitos.js: HIT_BLUE_SKIES)
  'minecraft:wither': 1000, 'minecraft:warden': 1000, 'alexsmobs:void_worm': 1000,
  'blue_skies:summoner': 1000, 'blue_skies:alchemist': 1000, 'blue_skies:starlit_crusher': 1000, 'blue_skies:arachnarch': 1000,
  // grandes
  'minecraft:ender_dragon': 1500, 'cataclysm:ender_guardian': 1500, 'cataclysm:the_harbinger': 1500, 'bautiland:malakor': 1500,
  'cataclysm:ignis': 2000, 'cataclysm:netherite_monstrosity': 2000, 'cataclysm:maledictus': 2000, 'cataclysm:scylla': 2000, 'valdren:gravand': 2000,
  'cataclysm:the_leviathan': 2500, 'cataclysm:ancient_remnant': 2500, 'alexscaves:tremorzilla': 2500, 'alexscaves:luxtructosaurus': 2500,
}
var SIS_JEFE_REPE = [1, 0.5, 0.25, 0.1]
function sisXpJefe(pl, tipo) {
  var d = pl.persistentData, k = 'sis_jefe_' + tipo.replace(':', '_'), p = String(d.getString(k)).split('|')
  var veces = p[0] == hoy() ? Number(p[1]) : 0
  d.putString(k, hoy() + '|' + (veces + 1))
  darXP(pl, SIS_JEFES[tipo] * SIS_JEFE_REPE[Math.min(veces, SIS_JEFE_REPE.length - 1)], veces ? `jefe derrotado (${veces + 1}ª vez hoy)` : 'jefe derrotado')
}

// ---------- XP por jugar (con anti-granja)
// - Mobs de spawner (tag sis_spawner, lo pone startup_scripts/sistema-spawner.js): 80% menos de XP y no cuentan para misiones (22 dic, Nahuel).
// - Mobs de huevo o dispenser (tag sis_sin_xp): ni XP ni misiones.
// - Por chunk (separado por dimension): max 15 kills con XP cada 5 min y 45 por hora. Las misiones cuentan igual.
var SIS_GRANJA = {}, SIS_XP_MOB_MAX = 30, SIS_XP_SPAWNER = 0.2, sisGranjaLimpia = 0
function sisChunkRinde(ent) {
  var ahora = Date.now()
  if (ahora - sisGranjaLimpia > 3600000) {
    sisGranjaLimpia = ahora
    Object.keys(SIS_GRANJA).forEach(x => { if (ahora - SIS_GRANJA[x].h > 3600000) delete SIS_GRANJA[x] })
  }
  var k = ent.level.dimension + '|' + Math.floor(ent.x / 16) + ',' + Math.floor(ent.z / 16), g = SIS_GRANJA[k]
  if (!g || ahora - g.h > 3600000) g = SIS_GRANJA[k] = { h: ahora, total: 0, t: ahora, n: 0 }
  if (ahora - g.t > 300000) { g.t = ahora; g.n = 0 }
  if (g.n >= 15 || g.total >= 45) return false
  g.n++; g.total++
  return true
}
function sisXpMob(ent) {
  var vida = Number(ent.maxHealth || 0)
  return Math.min(SIS_XP_MOB_MAX, ent.monster ? 3 + vida / 10 : 1 + vida / 20)
}
EntityEvents.death(e => {
  const src = e.source.player; if (!src) return
  const ent = e.entity
  var type = ent.tags.contains('bauti_malakor') ? 'bautiland:malakor' : String(ent.type)
  var esJefe = SIS_JEFES[type] && !(global.bautiJefeApagado && global.bautiJefeApagado(type))
  if (esJefe) { sisXpJefe(src, type); avanzar(src, 'jefe') }
  else if (ent.tags.contains('sis_sin_xp')) return
  else if (ent.tags.contains('sis_spawner')) { if (sisChunkRinde(ent)) darXP(src, sisXpMob(ent) * SIS_XP_SPAWNER); return }
  if (ent.monster) {
    avanzar(src, 'hostiles')
    var dim = String(ent.level.dimension)
    if (dim == 'minecraft:the_nether') avanzar(src, 'nether')
    if (dim == 'minecraft:the_end') avanzar(src, 'end')
  }
  if (['minecraft:zombie', 'minecraft:husk', 'minecraft:drowned', 'minecraft:zombie_villager'].indexOf(type) >= 0) avanzar(src, 'zombies')
  if (['minecraft:skeleton', 'minecraft:stray', 'minecraft:wither_skeleton'].indexOf(type) >= 0) avanzar(src, 'esqueletos')
  if (type == 'minecraft:wither_skeleton') avanzar(src, 'wither_esq')
  if (type == 'minecraft:creeper') avanzar(src, 'creepers')
  if (type == 'minecraft:enderman' || type == 'bautiinfernal:enderman_infernal') avanzar(src, 'endermans')
  if (esJefe || !sisChunkRinde(ent)) return
  darXP(src, sisXpMob(ent))
})

// Los restos antiguos se rompen y se vuelven a poner sin gastar nada: no dan XP ni cuentan (era una granja infinita).
// Con toque de seda pasa lo mismo: cuenta para "minerales", pero sin XP y sin contar para "diamantes".
function sisMineral(pl, b) {
  if (String(b.id) == 'minecraft:ancient_debris') return
  avanzar(pl, 'minerales')
  var nbt = pl.mainHandItem.nbt
  if (nbt && String(nbt).indexOf('silk_touch') >= 0) return
  darXP(pl, 5)
  if (b.hasTag('forge:ores/diamond')) avanzar(pl, 'diamantes')
}
// Usado por startup_scripts/romper.js (evento crudo de Forge)
global.bautiRomperSistema = function (fe) {
  var pl = fe.getPlayer(); if (!pl || !pl.isPlayer || !pl.isPlayer()) return
  var b = fe.getLevel().getBlock(fe.getPos())
  if (b.hasTag('forge:ores')) sisMineral(pl, b)
  else if (b.hasTag('minecraft:crops')) {
    var st = b.blockState, bl = st.block
    if (!bl.getMaxAge || bl.isMaxAge(st)) avanzar(pl, 'cultivos')
  }
}
if (!global.bautiForgeRomper) BlockEvents.broken(e => {
  try {
    var pl = e.player; if (!pl) return
    var b = e.block
    if (b.hasTag('forge:ores')) sisMineral(pl, b)
    else if (b.hasTag('minecraft:crops')) {
      var st = b.blockState, bl = st.block
      if (!bl.getMaxAge || bl.isMaxAge(st)) avanzar(pl, 'cultivos')
    }
  } catch (err) { console.warn('sistema broken: ' + err) }
})

ItemEvents.foodEaten(e => { darXP(e.player, 2); if (e.item.mod == 'farmersdelight') avanzar(e.player, 'comidas_fd') })
ItemEvents.crafted(e => { if (e.item.mod == 'create') avanzar(e.player, 'create', e.item.count) })
ItemEvents.smelted(e => avanzar(e.player, 'hornear', e.item.count))
global.bautiPescar = pl => { darXP(pl, 4); avanzar(pl, 'pescar') }
// crias: el evento de Forge se escucha en startup_scripts/eventos.js y llama a esto
global.bautiCriar = pl => avanzar(pl, 'animales')
