// Cuenta jefes de Blue Skies vencidos por jugador (todos los que esten a 48 bloques cuando muere).
// Con 2 distintos se abre el End para ese jugador (ver startup_scripts/blueskies.js).
var BS_JEFES = { 'blue_skies:summoner': 'Summoner', 'blue_skies:starlit_crusher': 'Starlit Crusher', 'blue_skies:alchemist': 'Alchemist', 'blue_skies:arachnarch': 'Arachnarch' }

EntityEvents.death(e => {
  var id = String(e.entity.type)
  if (!BS_JEFES[id]) return
  var k = 'bs_' + id.split(':')[1]
  e.level.players.forEach(pl => {
    if (pl.distanceToEntity(e.entity) > 48) return
    if (pl.persistentData.getBoolean(k)) return
    pl.persistentData.putBoolean(k, true)
    var n = 0
    Object.keys(BS_JEFES).forEach(j => { if (pl.persistentData.getBoolean('bs_' + j.split(':')[1])) n++ })
    if (n >= 2) pl.tell(Text.of('✦ Venciste ' + BS_JEFES[id] + '. El End ya está abierto para vos.').gold())
    else pl.tell(Text.of('✦ Venciste ' + BS_JEFES[id] + ' (' + n + '/2 jefes de Blue Skies para abrir el End).').aqua())
  })
})

ServerEvents.commandRegistry(e => {
  var C = e.commands
  // /blueskies -> ver progreso
  e.register(C.literal('blueskies').executes(ctx => {
    var pl = ctx.source.player
    if (!pl) return 0
    var hechos = []
    Object.keys(BS_JEFES).forEach(j => { if (pl.persistentData.getBoolean('bs_' + j.split(':')[1])) hechos.push(BS_JEFES[j]) })
    pl.tell(Text.of('Jefes de Blue Skies vencidos: ' + (hechos.length ? hechos.join(', ') : 'ninguno') + ' (' + Math.min(hechos.length, 2) + '/2 para el End)').aqua())
    return 1
  }))
})
