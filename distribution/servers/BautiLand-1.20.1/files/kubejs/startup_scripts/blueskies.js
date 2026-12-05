// Blue Skies en BautiLand (2026-12-05, pedido de Nahuel):
// sus minerales quedan EQUIVALENTES a hierro/diamante (no rompen lo vanilla) pero con buffos:
// picos/hachas/palas minan mas rapido, algunas espadas pegan mas rapido. Las habilidades propias del mod se mantienen.
// Ademas: el End se habilita (por jugador) despues de vencer 2 jefes de Blue Skies.
// OJO Rhino: nada de const/let dentro de bloques anidados ni loops.

var BS_HIERRO = { dur: 250, espada: 5, hacha: 8, hachaVel: -3.1, pico: 3, pala: 3.5 }
var BS_DIAMANTE = { dur: 1561, espada: 6, hacha: 8, hachaVel: -3.0, pico: 4, pala: 4.5 }
// mat: [base, velocidad de minado, velocidad de espada (vanilla 1.6), durabilidad extra %, armadura]
var BS_MATS = {
  pyrope: [BS_HIERRO, 8.5, 1.6, 1.0, 'hierro'],      // Everbright, el "hierro rapido"
  aquite: [BS_HIERRO, 7.5, 1.8, 1.3, 'hierro'],      // espada mas rapida, mas durable
  horizonite: [BS_HIERRO, 9.0, 1.6, 1.1, 'hierro'],  // Everdawn, la que mas rapido mina de su nivel (y conserva su fuego)
  diopside: [BS_DIAMANTE, 10.0, 1.6, 1.0, 'diamante'],
  charoite: [BS_DIAMANTE, 9.5, 1.8, 1.1, 'diamante']
}
var BS_ARMOR = { hierro: [2, 6, 5, 2, 0], diamante: [3, 8, 6, 3, 2] }
var BS_PIEZAS = ['helmet', 'chestplate', 'leggings', 'boots']

ItemEvents.modification(e => {
  Object.keys(BS_MATS).forEach(mat => {
    var c = BS_MATS[mat], b = c[0]
    var dur = Math.round(b.dur * c[3])
    e.modify('blue_skies:' + mat + '_sword', it => { it.setMaxDamage(dur); it.setAttackDamage(b.espada); it.setAttackSpeed(c[2] - 4) })
    e.modify('blue_skies:' + mat + '_axe', it => { it.setMaxDamage(dur); it.setDigSpeed(c[1]); it.setAttackDamage(b.hacha); it.setAttackSpeed(b.hachaVel) })
    e.modify('blue_skies:' + mat + '_pickaxe', it => { it.setMaxDamage(dur); it.setDigSpeed(c[1]); it.setAttackDamage(b.pico) })
    e.modify('blue_skies:' + mat + '_shovel', it => { it.setMaxDamage(dur); it.setDigSpeed(c[1]); it.setAttackDamage(b.pala) })
    e.modify('blue_skies:' + mat + '_hoe', it => { it.setMaxDamage(dur); it.setDigSpeed(c[1]) })
    var a = BS_ARMOR[c[4]]
    BS_PIEZAS.forEach((pz, i) => {
      e.modify('blue_skies:' + mat + '_' + pz, it => { it.setArmorProtection(a[i]); it.setArmorToughness(a[4]) })
    })
  })
})

// End sellado para TODO el server hasta encender los 4 sellos (4 jefes custom: overworld, nether, Everbright, Everdawn).
// Los sellos se guardan en server.persistentData 'bauti_sello_<n>' (server_scripts/blueskies.js).
var SELLOS_N = ['overworld', 'nether', 'luz', 'oscuridad']
ForgeEvents.onEvent('net.minecraftforge.event.entity.EntityTravelToDimensionEvent', ev => {
  var en = ev.entity
  if (!en || !en.isPlayer()) return
  if (String(ev.dimension.location()) !== 'minecraft:the_end') return
  if (en.isCreative() || en.isSpectator()) return
  var pd = en.server.persistentData, n = 0
  SELLOS_N.forEach(k => { if (pd.getBoolean('bauti_sello_' + k)) n++ })
  if (n >= 4) return
  ev.setCanceled(true)
  en.setStatusMessage(Text.of('El End está sellado (' + n + '/4 sellos encendidos)').red())
})
