// BautiLand: el Jade NO existe en el mundo (sin mineral, sin loot). Solo lo venden aldeanos maestros.
// Herrero de armas: espada. Herrero de armaduras: armadura. Lingote (para reparar) en los dos.
MoreJSEvents.villagerTrades(event => {
  const star = n => Item.of('minecraft:nether_star', n), skull = n => Item.of('minecraft:wither_skeleton_skull', n)
  const add = (prof, inputs, out, uses) => event.addTrade(prof, 5, inputs, out).maxUses(uses).villagerExperience(30)
  add('minecraft:weaponsmith', [star(1), skull(3)], 'kubejs:jade_sword', 1)
  add('minecraft:armorer', [star(1), skull(2)], 'kubejs:jade_helmet', 1)
  add('minecraft:armorer', [star(2), skull(3)], 'kubejs:jade_chestplate', 1)
  add('minecraft:armorer', [star(1), skull(3)], 'kubejs:jade_leggings', 1)
  add('minecraft:armorer', [star(1), skull(2)], 'kubejs:jade_boots', 1)
  for (const prof of ['minecraft:weaponsmith', 'minecraft:armorer'])
    add(prof, [star(1), Item.of('minecraft:emerald', 32)], 'kubejs:jade_ingot', 2)
})
