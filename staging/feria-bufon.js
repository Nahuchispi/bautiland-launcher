// Bufon de la feria (19 dic, STAGING). /bufon llevame: entre el humo aparece un aldeano bufon, se te planta
// delante 1 segundo riendose y te mete en la feria como si el fuera el portal. /bufon volver (en la feria):
// lo mismo al reves, te devuelve a donde estabas. El portal de la feria tambien te devuelve ahi (ver feria.js).
// Si la feria esta cerrada, el bufon aparece, te avisa y se va. Nada al chat general: solo actionbar al jugador.
// Necesita startup_scripts/bufon.js (profesion kubejs:bufon + item kubejs:gorro_bufon) y reinicio. Todo con var (Rhino).
var BU_FERIA = 'bautiland:feria'
var BU_PI = 3.141592653589793
var BU_ESPERA = 600            // ticks entre usos por jugador (30 s)
var BU_APARECE = 8             // ticks de humo antes de que aparezca
var BU_QUIETO = 20             // 1 segundo parado delante tuyo

function buFeria(server) { var pd = server.persistentData; return pd.contains('bauti_feria') ? pd.getCompound('bauti_feria') : null }
function buLlegadaFeria(d) {   // igual que feriaLlegada(d, 'feria') de feria.js
  if (!d || !d.contains('feria_x')) return null
  var x = d.getInt('feria_x'), y = d.getInt('feria_y'), z = d.getInt('feria_z'), eje = String(d.getString('feria_eje'))
  var f = d.contains('feria_frente') ? d.getInt('feria_frente') : 1
  if (eje == 'x') return { dim: BU_FERIA, x: x + 2.5, y: y, z: z + 0.5 + 3 * f, yaw: f > 0 ? 0 : 180 }
  return { dim: BU_FERIA, x: x + 0.5 + 3 * f, y: y, z: z + 2.5, yaw: f > 0 ? -90 : 90 }
}
function buAviso(server, n, txt, color) { server.runCommandSilent('title ' + n + ' actionbar {"text":"' + txt + '","color":"' + (color || 'gold') + '"}') }
function buHumo(server, dim, x, y, z, mucho) {
  var E = 'execute in ' + dim + ' run particle '
  server.runCommandSilent(E + 'minecraft:campfire_cosy_smoke ' + x + ' ' + (y + 0.4) + ' ' + z + ' 0.35 0.9 0.35 0.015 ' + (mucho ? 45 : 20) + ' force')
  server.runCommandSilent(E + 'minecraft:large_smoke ' + x + ' ' + (y + 1) + ' ' + z + ' 0.5 0.8 0.5 0.03 ' + (mucho ? 40 : 15) + ' force')
  server.runCommandSilent(E + 'minecraft:poof ' + x + ' ' + (y + 1) + ' ' + z + ' 0.4 0.9 0.4 0.05 ' + (mucho ? 30 : 10) + ' force')
}
function buSonido(server, dim, s, x, y, z, vol, tono) {
  server.runCommandSilent('execute in ' + dim + ' run playsound ' + s + ' player @a[distance=..24] ' + x + ' ' + y + ' ' + z + ' ' + vol + ' ' + tono)
}
// destino = {dim,x,y,z,yaw} o null (feria cerrada: aparece, avisa y se va)
function buEscena(server, p, destino, guardarOrigen, txtCerrada) {
  var n = p.username, dim = String(p.level.dimension)
  var lv = p.getLookAngle(), dx = lv.x(), dz = lv.z(), l = Math.sqrt(dx * dx + dz * dz)
  if (l < 0.01) { dx = 0; dz = 1; l = 1 }
  dx /= l; dz /= l
  var bx = p.x + dx * 2.3, by = Math.floor(p.y * 2) / 2, bz = p.z + dz * 2.3
  var yaw = Math.atan2(-(p.x - bx), p.z - bz) * 180 / BU_PI      // el bufon te mira
  var tag = 'bufon_' + n
  var E = 'execute in ' + dim + ' run '
  p.persistentData.putLong('bufon_t', server.getTickCount())
  server.runCommandSilent('effect give ' + n + ' minecraft:slowness 3 6 true')
  buHumo(server, dim, bx, by, bz, false)
  buSonido(server, dim, 'minecraft:entity.illusioner.prepare_mirror', bx, by, bz, 0.9, 1.2)
  server.scheduleInTicks(BU_APARECE, function () {
    buHumo(server, dim, bx, by, bz, true)
    server.runCommandSilent(E + 'summon minecraft:villager ' + bx.toFixed(2) + ' ' + by + ' ' + bz.toFixed(2) +
      ' {VillagerData:{profession:"kubejs:bufon",level:1,type:"minecraft:plains"},NoAI:1b,Invulnerable:1b,Silent:1b,PersistenceRequired:1b,' +
      'Rotation:[' + yaw.toFixed(1) + 'f,0f],Tags:["bufon_tmp","' + tag + '"],CustomName:\'{"text":"Bufón","color":"light_purple","bold":true}\',CustomNameVisible:1b,Offers:{Recipes:[]}}')
    server.runCommandSilent(E + 'summon minecraft:item_display ' + bx.toFixed(2) + ' ' + (by + 2.125) + ' ' + bz.toFixed(2) +
      ' {Rotation:[' + (yaw + 180).toFixed(1) + 'f,0f],Tags:["bufon_tmp","' + tag + '"],item_display:"none",item:{id:"kubejs:gorro_bufon",Count:1b}}')
    buSonido(server, dim, 'minecraft:entity.witch.celebrate', bx, by + 1.5, bz, 1, 1.35)       // la risita
    server.runCommandSilent('execute as ' + n + ' at @s run tp @s ~ ~ ~ facing ' + bx.toFixed(2) + ' ' + (by + 1.6) + ' ' + bz.toFixed(2))
    buAviso(server, n, destino ? '¡Je je! ¿A la feria? Pasá por acá...' : txtCerrada, destino ? 'light_purple' : 'red')
  })
  server.scheduleInTicks(BU_APARECE + 10, function () {
    server.runCommandSilent(E + 'particle minecraft:reverse_portal ' + bx + ' ' + (by + 1) + ' ' + bz + ' 0.5 1 0.5 0.4 90 force')
    if (destino) buSonido(server, dim, 'minecraft:block.portal.trigger', bx, by, bz, 0.35, 1.6)
  })
  server.scheduleInTicks(BU_APARECE + BU_QUIETO, function () {
    buHumo(server, dim, bx, by, bz, true)
    buSonido(server, dim, 'minecraft:entity.illusioner.mirror_move', bx, by, bz, 1, 1)
    // el bufón es NPC protegido (inmune a /kill): se borra con discard()
    try { var lvlB = server.getLevel(dim); lvlB.getEntities().forEach(function (en) { try { if (en.getTags().contains(tag)) en.discard() } catch (e1) {} }) } catch (e2) {}
    server.runCommandSilent(E + 'kill @e[type=minecraft:item_display,tag=' + tag + ']')
    var vivo = false
    try { vivo = p.isAlive() && !p.isRemoved() && String(p.level.dimension) == dim } catch (e) {}
    if (!destino || !vivo) return
    if (guardarOrigen) {
      var o = p.persistentData
      o.putString('bufon_dim', dim); o.putDouble('bufon_x', p.x); o.putDouble('bufon_y', p.y); o.putDouble('bufon_z', p.z); o.putFloat('bufon_yaw', yaw + 180)
    }
    server.runCommandSilent('effect clear ' + n + ' minecraft:slowness')
    p.resetFallDistance()
    p.teleportTo(destino.dim, destino.x, destino.y, destino.z, destino.yaw, 0)
    server.scheduleInTicks(2, function () {
      buHumo(server, destino.dim, destino.x, destino.y, destino.z, false)
      buSonido(server, destino.dim, 'minecraft:entity.witch.celebrate', destino.x, destino.y + 1.5, destino.z, 0.6, 1.5)
      if (destino.dim == BU_FERIA) buAviso(server, n, '✨ Bienvenido a la Feria BautiLand ✨')
    })
  })
}
function buPuede(c) {
  var p = c.source.player
  if (!p) return null
  var t = p.persistentData.contains('bufon_t') ? p.persistentData.getLong('bufon_t') : -99999
  if (c.source.server.getTickCount() - t < BU_ESPERA) { buAviso(c.source.server, p.username, 'El bufón está descansando, probá en un ratito', 'gray'); return null }
  if (p.isPassenger()) { buAviso(c.source.server, p.username, 'Bajate primero', 'gray'); return null }
  return p
}
ServerEvents.commandRegistry(function (event) {
  var C = event.commands
  event.register(C.literal('bufon')
    .then(C.literal('llevame').executes(function (c) {
      var p = buPuede(c); if (!p) return 0
      var server = c.source.server
      if (String(p.level.dimension) == BU_FERIA) { buAviso(server, p.username, 'Ya estás en la feria :)', 'gray'); return 0 }
      var d = buFeria(server), dest = buLlegadaFeria(d)
      var abierta = d && d.getBoolean('abierta')
      if (!dest) { buAviso(server, p.username, 'La feria todavía no está lista', 'gray'); return 0 }
      buEscena(server, p, (abierta || p.isCreative()) ? dest : null, true, 'La feria está cerrada... ¡volvé más tarde, je je!')
      return 1
    }))
    .then(C.literal('volver').executes(function (c) {
      var p = buPuede(c); if (!p) return 0
      var server = c.source.server
      if (String(p.level.dimension) != BU_FERIA) { buAviso(server, p.username, 'Eso es para salir de la feria', 'gray'); return 0 }
      var o = p.persistentData, dest
      if (o.contains('bufon_dim')) { dest = { dim: String(o.getString('bufon_dim')), x: o.getDouble('bufon_x'), y: o.getDouble('bufon_y'), z: o.getDouble('bufon_z'), yaw: o.getFloat('bufon_yaw') }; o.remove('bufon_dim') }
      else { var sp = server.overworld().getSharedSpawnPos(); dest = { dim: 'minecraft:overworld', x: sp.x + 0.5, y: sp.y, z: sp.z + 0.5, yaw: 0 } }
      buEscena(server, p, dest, false, '')
      return 1
    })))
})
// por si se corta el server justo en la escena: ningun bufon queda dando vueltas
ServerEvents.loaded(function (event) {
  try { event.server.getAllLevels().forEach(function (l) { l.getEntities().forEach(function (en) { try { if (en.getTags().contains('bufon_tmp') && String(en.getEncodeId()) == 'minecraft:villager') en.discard() } catch (e1) {} }) }) } catch (e2) {}
  event.server.runCommandSilent('kill @e[type=minecraft:item_display,tag=bufon_tmp]')
})
// la feria flota en el vacio: si alguien se cae, el bufon lo ataja y lo deja en la entrada, sin dano
PlayerEvents.tick(function (event) {
  var p = event.player
  if (p.tickCount % 5 != 0 || p.y > -70) return
  if (String(p.level.dimension) != BU_FERIA) return
  var l = buLlegadaFeria(buFeria(p.server))
  if (!l) return
  try { if (p.isPassenger()) p.stopRiding() } catch (e) {}
  p.resetFallDistance()
  p.teleportTo(BU_FERIA, l.x, l.y, l.z, l.yaw, 0)
  buHumo(p.server, BU_FERIA, l.x, l.y, l.z, false)
  buAviso(p.server, p.username, '¡Upa! El bufón te atajó', 'light_purple')
})
// el bufon no se puede tradear
ItemEvents.entityInteracted(function (event) {
  var t = event.target
  if (t && t.getTags().contains('bufon_tmp')) event.cancel()
})
