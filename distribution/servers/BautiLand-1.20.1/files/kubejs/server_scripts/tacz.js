// BautiLand: mesas de TaCZ mas caras (las armas/municion/accesorios se encarecen en el gun pack, ver _tools/tacz-nerf.js)
ServerEvents.recipes(e => {
  e.remove({ output: 'tacz:gun_smith_table' })
  e.shaped('tacz:gun_smith_table', ['LDL', 'RBR', 'I I'], {
    L: '#minecraft:logs', D: 'minecraft:diamond', R: 'minecraft:redstone_block', B: 'minecraft:iron_block', I: 'minecraft:iron_block'
  })
  e.remove({ id: 'tacz:ammo_workbench' })
  e.shaped(Item.of('tacz:workbench_a', '{BlockId:"tacz:ammo_workbench"}'), ['CDC', 'IBI'], {
    C: 'minecraft:copper_block', D: 'minecraft:diamond', I: 'minecraft:iron_block', B: 'tacz:ammo_box'
  })
  e.remove({ id: 'tacz:attachment_workbench' })
  e.shaped(Item.of('tacz:workbench_c', '{BlockId:"tacz:attachment_workbench"}'), ['GCG', 'GDG', 'IBI'], {
    G: '#forge:glass', C: 'minecraft:redstone_torch', D: 'minecraft:diamond', I: 'minecraft:iron_block', B: 'minecraft:chest'
  })
})
