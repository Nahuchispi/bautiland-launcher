// BautiLand - Baucoins (moneda física). PREPARADO 19 dic, NO INSTALADO. Va en Servidor\kubejs + Cliente\kubejs (launcher).
// Texturas: assets/kubejs/textures/item/baucoin.png, bolsa_baucoins.png; textures/block/bloque_baucoins.png
// Rhino: solo var.
StartupEvents.registry('item', function (e) {
  e.create('baucoin').displayName('Baucoin').rarity('uncommon').maxStackSize(64)
    .tooltip('§6Moneda de BautiLand').tooltip('§79 = 1 bolsa, 81 = 1 bloque')
  e.create('bolsa_baucoins').displayName('Bolsa de Baucoins').rarity('uncommon').maxStackSize(64)
    .tooltip('§6Vale 9 Baucoins')
})
StartupEvents.registry('block', function (e) {
  e.create('bloque_baucoins').displayName('Bloque de Baucoins').soundType('metal')
    .hardness(5).resistance(6).requiresTool(true).tagBlock('minecraft:mineable/pickaxe').tagBlock('minecraft:needs_iron_tool')
    .item(function (i) { i.rarity('rare').tooltip('§6Vale 81 Baucoins') })
})
// Marca los mobs que NO cuentan para la moneda por mob (spawner, huevo, comando, etc.). Se registra una sola vez.
if (!global.bautiMonedasSpawnReg) {
  global.bautiMonedasSpawnReg = true
  ForgeEvents.onEvent('net.minecraftforge.event.entity.living.MobSpawnEvent$FinalizeSpawn', function (ev) {
    try { if (global.bautiMonedasSpawnFn) global.bautiMonedasSpawnFn(ev) } catch (x) { console.warn('baucoins spawn: ' + x) }
  })
}
global.bautiMonedasSpawnFn = function (ev) {
  var t = String(ev.getSpawnType())
  if (t !== 'NATURAL' && t !== 'PATROL' && t !== 'REINFORCEMENT' && t !== 'EVENT') ev.getEntity().addTag('bauti_sin_moneda')
}
