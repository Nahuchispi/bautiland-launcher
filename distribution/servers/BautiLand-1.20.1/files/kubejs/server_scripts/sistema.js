// BautiLand "El Sistema" (Solo Leveling suave) sobre el arbol "oficios" de Pufferfish's Skills.
// Rangos E-S segun nivel (con anuncio), misiones diarias que dan XP. Comando: /sistema. Corazones por jefes: hitos.js
const SkillsAPI = Java.loadClass('net.puffish.skillsmod.api.SkillsAPI')
const LocalDate = Java.loadClass('java.time.LocalDate')
const ZoneId = Java.loadClass('java.time.ZoneId')

let CAT = null
function cat() {
  if (CAT) return CAT
  SkillsAPI.streamCategories().forEach(c => { if (String(c.getId().getPath()) == 'oficios') CAT = c })
  return CAT
}
function nivel(pl) { const c = cat(); return c ? c.getExperience().get().getLevel(pl) : 0 }
function darXP(pl, n, motivo) {
  const c = cat(); if (!c || n <= 0) return
  c.getExperience().get().addTotal(pl, Math.round(n))
  if (motivo) pl.tell(Text.of(`[SISTEMA] +${Math.round(n)} XP: ${motivo}`).color(0x4fc3f7))
}

// ---------- Rangos (44 niveles en total)
const RANGOS = [[0, 'E', 'gray'], [8, 'D', 'green'], [16, 'C', 'aqua'], [24, 'B', 'blue'], [32, 'A', 'light_purple'], [40, 'S', 'gold']]
function rangoDe(lv) { let r = RANGOS[0]; for (const x of RANGOS) if (lv >= x[0]) r = x; return r }

ServerEvents.loaded(e => {
  for (const r of RANGOS) {
    const t = 'rango_' + r[1].toLowerCase()
    e.server.runCommandSilent(`team add ${t}`)
    e.server.runCommandSilent(`team modify ${t} prefix {"text":"[${r[1]}] ","color":"${r[2]}","bold":true}`)
  }
})

function revisarRango(pl, anunciar) {
  const lv = nivel(pl), r = rangoDe(lv), d = pl.persistentData, prev = d.getString('sis_rango')
  if (prev == r[1]) return
  d.putString('sis_rango', r[1])
  pl.server.runCommandSilent(`team join rango_${r[1].toLowerCase()} ${pl.username}`)
  if (anunciar && prev != '') {
    pl.server.runCommandSilent(`tellraw @a {"text":"[SISTEMA] ${pl.username} ascendiÃ³ a Cazador de rango ${r[1]}","color":"${r[2]}","bold":true}`)
    pl.server.runCommandSilent(`title ${pl.username} title {"text":"RANGO ${r[1]}","color":"${r[2]}","bold":true}`)
    pl.server.runCommandSilent(`title ${pl.username} subtitle {"text":"Nivel ${lv}","color":"white"}`)
    pl.server.runCommandSilent(`execute at ${pl.username} run playsound minecraft:ui.toast.challenge_complete master ${pl.username}`)
  }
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
function misiones(pl) {
  const d = pl.persistentData
  if (d.getString('sis_dia') != hoy()) {
    const pool = POOL.slice(), el = []
    while (el.length < 3) el.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id)
    d.putString('sis_dia', hoy()); d.putString('sis_mis', el.join(',')); d.putString('sis_hechas', '')
    for (const m of POOL) d.putInt('sis_p_' + m.id, 0)
    pl.tell(Text.of('[SISTEMA] Nuevas misiones diarias. EscribÃ­ /sistema para verlas.').color(0x4fc3f7).bold(true))
  }
  return d.getString('sis_mis').split(',').filter(x => x != '')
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
    darXP(pl, m.xp, 'misiÃ³n "' + m.txt + '" completada')
    if (act.every(x => hechas.indexOf(x) >= 0)) darXP(pl, 200, 'todas las misiones del dÃ­a')
  } else if (id != 'caminar' && v % Math.max(1, Math.floor(m.n / 5)) == 0) {
    pl.setStatusMessage(Text.of(`${m.txt}: ${v}/${m.n}`).color(0x4fc3f7))
  }
}
function mostrar(pl) {
  const act = misiones(pl), d = pl.persistentData, hechas = d.getString('sis_hechas').split(',')
  const lv = nivel(pl), r = rangoDe(lv)
  pl.tell(Text.of(`â•â• EL SISTEMA â•â•  Cazador rango ${r[1]} Â· nivel ${lv}`).color(0x4fc3f7).bold(true))
  for (const id of act) {
    const m = POOL.find(x => x.id == id), v = Math.min(m.n, d.getInt('sis_p_' + id)), ok = hechas.indexOf(id) >= 0
    pl.tell(Text.of(`${ok ? 'âœ”' : 'â€¢'} ${m.txt}  ${v}/${m.n}  (+${m.xp} XP)`).color(ok ? 0x55ff55 : 0xffffff))
  }
  pl.tell(Text.of('Ãrbol de habilidades: tecla K Â· Corazones por jefes: /hitos').color(0x888888))
}

ServerEvents.commandRegistry(e => {
  const { commands: C } = e
  e.register(C.literal('sistema').executes(ctx => { mostrar(ctx.source.player); return 1 }))
})

PlayerEvents.loggedIn(e => { misiones(e.player); revisarRango(e.player, false) })

PlayerEvents.tick(e => {
  const pl = e.player; if (pl.age % 100 != 0) return
  revisarRango(pl, true)
  const d = pl.persistentData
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
