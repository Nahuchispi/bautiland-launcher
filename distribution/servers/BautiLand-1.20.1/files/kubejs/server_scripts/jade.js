// BautiLand: el Jade NO existe en el mundo (sin mineral, sin loot).
// Armadura de jade: SOLO la vende el armero de Nahuel en la feria (bautiland:feria). Pedido de Nahuel 19 dic.
// Herrero de armas maestro: espada. Lingote (para reparar) en herrero de armas y armero.
MoreJSEvents.villagerTrades(event => {
  const star = n => Item.of('minecraft:nether_star', n), skull = n => Item.of('minecraft:wither_skeleton_skull', n)
  const add = (prof, inputs, out, uses) => event.addTrade(prof, 5, inputs, out).maxUses(uses).villagerExperience(30)
  add('minecraft:weaponsmith', [star(1), skull(3)], 'kubejs:jade_sword', 1)
  add('minecraft:weaponsmith', [star(1), Item.of('minecraft:emerald', 32)], 'kubejs:jade_ingot', 2)
  add('minecraft:armorer', [star(1), Item.of('minecraft:emerald', 32)], 'kubejs:jade_ingot', 2)
})

// Armeros de aldea que YA tenian el tradeo viejo de armadura de jade: se lo saca al hablarles.
// No toca nada en la dimension de la feria (ahi esta el armero de Nahuel).
global.bautiJadeArmor = ['kubejs:jade_helmet', 'kubejs:jade_chestplate', 'kubejs:jade_leggings', 'kubejs:jade_boots',
  'bautijade:jade_helmet', 'bautijade:jade_chestplate', 'bautijade:jade_leggings', 'bautijade:jade_boots']
ItemEvents.entityInteracted(event => {
  let v = event.target
  if (!v || v.type != 'minecraft:villager') return
  if (String(v.level.dimension) == 'bautiland:feria') return
  let offers = v.getOffers()
  let i = offers.size() - 1
  let id = ''
  while (i >= 0) {
    id = String(offers.get(i).getResult().id)
    if (global.bautiJadeArmor.indexOf(id) >= 0) offers.remove(i)
    i--
  }
})
