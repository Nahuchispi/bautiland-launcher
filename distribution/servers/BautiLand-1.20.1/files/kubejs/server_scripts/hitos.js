
// BautiLand: corazones por hitos. La primera vez que participas en matar cada jefe ganas +1 corazon permanente (tope +10).
// Cuenta solo para el jugador que da el ultimo golpe (19 dic, pedido de Nahuel). Comando: /hitos
// 17 dic: arreglado "redeclaration of var k" (const dentro de un for en Rhino) que rompia TODAS las muertes de jefes desde el 4 dic.
// Ademas, una sola vez por jugador, se acreditan los jefes que ya mato antes segun las estadisticas vanilla (minecraft:killed).
var JEFES = {
  'minecraft:elder_guardian': 'Guardián anciano', 'minecraft:wither': 'Wither', 'minecraft:ender_dragon': 'Dragón del End', 'minecraft:warden': 'Warden',
  'cataclysm:ignis': 'Ignis', 'cataclysm:netherite_monstrosity': 'Monstruosidad de netherite', 'cataclysm:ender_guardian': 'Guardián del End',
  'cataclysm:the_harbinger': 'El Heraldo', 'cataclysm:the_leviathan': 'El Leviatán', 'cataclysm:ancient_remnant': 'Remanente antiguo',
  'cataclysm:maledictus': 'Maledictus', 'cataclysm:scylla': 'Scylla',
  'alexscaves:tremorzilla': 'Tremorzilla', 'alexscaves:luxtructosaurus': 'Luxtructosaurio', 'bautiland:malakor': 'Malakor (Nether)', 'alexsmobs:void_worm': 'Gusano del vacío',
}
// 19 dic (Nahuel): jefes que faltaban (Blue Skies, golem de Valdren, minijefes de Cataclysm)
var JEFES_NUEVOS = {
  'blue_skies:summoner': 'Summoner (Blue Skies)', 'blue_skies:alchemist': 'Alquimista (Blue Skies)', 'blue_skies:starlit_crusher': 'Starlit Crusher (Blue Skies)',
  'blue_skies:arachnarch': 'Arachnarch (Blue Skies)', 'blue_skies:gatekeeper': 'Guardián de la puerta (Blue Skies)',
  'valdren:gravand': 'Gravánd, Custodio de la Raíz',
  'cataclysm:wadjet': 'Wadjet', 'cataclysm:kobolediator': 'Kobolediator', 'cataclysm:coralssus': 'Coralssus', 'cataclysm:coral_golem': 'Gólem de coral',
  'cataclysm:ignited_berserker': 'Berserker ígneo', 'cataclysm:aptrgangr': 'Aptrgangr',
}
Object.keys(JEFES_NUEVOS).forEach(function (t) { JEFES[t] = JEFES_NUEVOS[t] })
// 22 dic (Nahuel): Blue Skies esta cerrado -> sus jefes no cuentan (ni corazon, ni jefe de la J, ni XP). Al abrirlo: poner true.
// El Gatekeeper queda afuera siempre: es un NPC vendedor, no un jefe. Lo que alguien ya haya ganado no se le saca.
var HIT_BLUE_SKIES = false
global.bautiJefeApagado = function (t) { return t == 'blue_skies:gatekeeper' || (!HIT_BLUE_SKIES && t.indexOf('blue_skies:') == 0) }
var HitAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
var HitUUID = Java.loadClass('java.util.UUID')
var HitStats = Java.loadClass('net.minecraft.stats.Stats')
var HitRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
var HitReg = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
var HIT_MAX = 10, HIT_UUID = 'b4a71a11-0000-4000-8000-00000000ba17', HIT_RETRO = 'hitos_retro_v2'

function hitContar(pl) { return Object.keys(JEFES).filter(function (t) { return pl.persistentData.getBoolean('hito_' + t) }).length }

function hitAplicar(pl) {
  var n = Math.min(HIT_MAX, hitContar(pl))
  var inst = pl.getAttribute(HitAttributes.MAX_HEALTH), m = inst ? inst.getModifier(HitUUID.fromString(HIT_UUID)) : null
  if ((m ? m.amount : 0) == n * 2) return n
  pl.server.runCommandSilent('attribute ' + pl.username + ' minecraft:generic.max_health modifier remove ' + HIT_UUID)
  if (n > 0) pl.server.runCommandSilent('attribute ' + pl.username + ' minecraft:generic.max_health modifier add ' + HIT_UUID + ' bautiland_hitos ' + (n * 2) + ' add')
  return n
}

// Marca el jefe para el jugador (si no lo tenia) y da el corazon. Devuelve true si era nuevo.
function hitDar(pl, tipo, retro) {
  if (!JEFES[tipo] || global.bautiJefeApagado(tipo) || !pl || !pl.isPlayer()) return false
  var clave = 'hito_' + tipo
  if (pl.persistentData.getBoolean(clave)) return false
  pl.persistentData.putBoolean(clave, true)
  var n = hitAplicar(pl)
  pl.tell(Text.of((retro ? '[Sistema] Se te acreditó ' : 'Derrotaste a ') + JEFES[tipo] + ' por primera vez: +1 corazón (' + n + '/' + HIT_MAX + ')').gold())
  pl.server.runCommandSilent('execute at ' + pl.username + ' run playsound minecraft:ui.toast.challenge_complete master ' + pl.username)
  return true
}

// Jefes que el jugador ya mato antes del arreglo (estadistica vanilla "Mobs matados"). Una sola vez por jugador.
function hitRetro(pl) {
  if (pl.persistentData.getBoolean(HIT_RETRO)) return
  var stats = pl.server.playerList.getPlayerStats(pl), dados = []
  Object.keys(JEFES).forEach(function (t) {
    var rl = new HitRL(t)
    if (!HitReg.ENTITY_TYPES.containsKey(rl)) return
    var veces = stats.getValue(HitStats.ENTITY_KILLED.get(HitReg.ENTITY_TYPES.getValue(rl)))
    if (veces > 0 && hitDar(pl, t, true)) dados.push(t)
  })
  pl.persistentData.putBoolean(HIT_RETRO, true)
  if (dados.length) console.info('hitos retro ' + pl.username + ': ' + dados.join(', '))
}

// Jefes para la J (rango): cuenta TODAS las veces que rematas un jefe, aunque ya lo tuvieras (19 dic, Nahuel).
// El corazon sigue siendo solo la primera vez. Contador en persistentData hitos_kills.
function hitKills(pl) { return Math.max(hitContar(pl), Number(pl.persistentData.getInt('hitos_kills'))) }
function hitSumarKill(pl) { pl.persistentData.putInt('hitos_kills', hitKills(pl) + 1) }
// Una sola vez: arranca el contador con las muertes de jefes que ya tenia en las estadisticas (+ Malakor si lo tiene)
function hitIniciarKills(pl) {
  if (pl.persistentData.getBoolean('hitos_kills_v2')) return
  // v1 ya contado: solo sumar los jefes nuevos (v2). Si nunca se conto, sumar todo.
  var yaV1 = pl.persistentData.getBoolean('hitos_kills_v1')
  var stats = pl.server.playerList.getPlayerStats(pl), total = 0
  Object.keys(yaV1 ? JEFES_NUEVOS : JEFES).forEach(function (t) {
    var rl = new HitRL(t)
    if (!HitReg.ENTITY_TYPES.containsKey(rl)) { if (pl.persistentData.getBoolean('hito_' + t)) total += 1; return }
    total += Number(stats.getValue(HitStats.ENTITY_KILLED.get(HitReg.ENTITY_TYPES.getValue(rl))))
  })
  var base = yaV1 ? Number(pl.persistentData.getInt('hitos_kills')) : 0
  pl.persistentData.putInt('hitos_kills', Math.max(base + total, hitContar(pl)))
  pl.persistentData.putBoolean('hitos_kills_v1', true)
  pl.persistentData.putBoolean('hitos_kills_v2', true)
  console.info('hitos kills ' + pl.username + ': ' + pl.persistentData.getInt('hitos_kills'))
}

global.bautiJefes = function (pl) { return hitKills(pl) }

// Jefes custom (sin tipo de entidad propio): el script del jefe llama a esto para cada jugador cercano
global.bautiHitoJefe = function (pl, tipo) { if (!JEFES[tipo] || !pl || !pl.isPlayer()) return; hitSumarKill(pl); hitDar(pl, tipo, false) }

PlayerEvents.loggedIn(function (e) { hitAplicar(e.player); try { hitRetro(e.player); hitIniciarKills(e.player) } catch (err) { console.warn('hitos retro: ' + err) } })
PlayerEvents.respawned(function (e) { hitAplicar(e.player) })

// Tras un /reload no hay login: revisar a los que ya estan conectados en el primer tick
var hitRetroHecho = false
ServerEvents.tick(function (e) {
  if (hitRetroHecho) return
  hitRetroHecho = true
  e.server.players.forEach(function (pl) { try { hitRetro(pl); hitIniciarKills(pl) } catch (err) { console.warn('hitos retro: ' + err) } })
})

EntityEvents.death(function (e) {
  var ent = e.entity, tipo = String(ent.type)
  if (!JEFES[tipo] || global.bautiJefeApagado(tipo)) return
  // 19 dic (Nahuel): cuenta SOLO para el que da el ultimo golpe
  var killer = e.source.player
  if (!killer) return
  hitSumarKill(killer)
  // 19 dic: trato de Nahuel con Praisedermine12: el proximo Wither que remate le da +7 jefes extra para la J (una sola vez)
  if (tipo == 'minecraft:wither' && String(killer.username) == 'Praisedermine12' && !killer.persistentData.getBoolean('trato_wither_7')) {
    killer.persistentData.putBoolean('trato_wither_7', true)
    killer.persistentData.putInt('hitos_kills', hitKills(killer) + 7)
    killer.tell(Text.of('[Sistema] Trato cumplido: +7 jefes extra en la J (total ' + hitKills(killer) + ')').gold())
    console.info('trato wither: Praisedermine12 +7 jefes, total ' + hitKills(killer))
  }
  var nuevo = hitDar(killer, tipo, false)
  if (!nuevo) killer.tell(Text.of(JEFES[tipo] + ' derrotado: +1 jefe en el Sistema (total ' + hitKills(killer) + '). El corazón ya lo tenías.').aqua())
})

ServerEvents.commandRegistry(function (e) {
  var C = e.commands
  e.register(C.literal('hitos').executes(function (ctx) {
    var pl = ctx.source.player
    var hechos = Object.keys(JEFES).filter(function (t) { return pl.persistentData.getBoolean('hito_' + t) })
    pl.tell(Text.of('Corazones por jefes: ' + Math.min(HIT_MAX, hechos.length) + '/' + HIT_MAX + '  ·  Jefes derrotados (J): ' + hitKills(pl)).gold())
    Object.keys(JEFES).forEach(function (t) {
      var ok = hechos.indexOf(t) >= 0
      if (!ok && global.bautiJefeApagado(t)) return
      pl.tell(Text.of((ok ? '✔ ' : '✘ ') + JEFES[t]).color(ok ? 0x55ff55 : 0x888888))
    })
    return 1
  }))
})
