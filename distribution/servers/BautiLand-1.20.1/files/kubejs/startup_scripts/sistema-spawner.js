// Marca los mobs de spawner: dan 80% menos de experiencia SOLO en la J. Los orbes de XP para encantar no se tocan (23 dic, pedido de Nahuel).
//   sis_spawner = salio de un spawner (aunque lo hayan movido con Carry On)
//   sis_sin_xp  = salio de un huevo o dispenser: no da XP en la J
// La parte de la J esta en server_scripts/sistema.js. Aparte de bauti_sin_moneda, que tambien marca mobs de estructuras y jefes.
// Rhino: solo var.
global.sisSpawnFn = function (ev) {
  var t = String(ev.getSpawnType())
  if (t === 'SPAWNER') ev.getEntity().addTag('sis_spawner')
  else if (t === 'SPAWN_EGG' || t === 'DISPENSER') ev.getEntity().addTag('sis_sin_xp')
}
// Un zombie de spawner que se ahoga pasa a ser otro mob: la marca lo sigue
global.sisConvertirFn = function (ev) {
  var tags = ev.getEntity().getTags()
  if (tags.contains('sis_spawner')) ev.getOutcome().addTag('sis_spawner')
  if (tags.contains('sis_sin_xp')) ev.getOutcome().addTag('sis_sin_xp')
}
if (!global.sisSpawnReg) {
  global.sisSpawnReg = true
  ForgeEvents.onEvent('net.minecraftforge.event.entity.living.MobSpawnEvent$FinalizeSpawn', function (ev) {
    try { global.sisSpawnFn(ev) } catch (x) { console.warn('sistema spawner: ' + x) }
  })
  ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingConversionEvent$Post', function (ev) {
    try { global.sisConvertirFn(ev) } catch (x) { console.warn('sistema conversion: ' + x) }
  })
}
