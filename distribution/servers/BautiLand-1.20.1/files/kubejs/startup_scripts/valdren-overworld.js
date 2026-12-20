// Valdren en el Overworld: bloques e ítems nuevos (texturas en kubejs/assets/kubejs/textures/{block,item}/)
StartupEvents.registry('block', e => {
  e.create('raiz_viva').displayName('Raíz viva').material('wood').soundType('wood').hardness(-1).resistance(3600000).lightLevel(0.6)
  e.create('hojas_valdren').displayName('Hojas de Valdren').soundType('grass').hardness(-1).resistance(3600000).notSolid().renderType('cutout_mipped').lightLevel(0.1)
  e.create('puerta_raiz').displayName('Puerta de raíz').soundType('wood').hardness(-1).resistance(3600000).lightLevel(0.4)
  e.create('corazon_raiz').displayName('Corazón de la raíz').soundType('amethyst').hardness(-1).resistance(3600000).lightLevel(1.0)
  e.create('altar_dios').displayName('Altar de Dios').textureAll('kubejs:block/altar_dios').texture('up', 'kubejs:block/altar_dios_top').texture('down', 'minecraft:block/polished_blackstone').soundType('stone').hardness(-1).resistance(3600000).lightLevel(0.8)
})
StartupEvents.registry('item', e => {
  e.create('ojo_valdren').displayName('Ojo de Valdren').maxStackSize(16).glow(true)
    .tooltip('§aBusca el árbol que nunca muere.')
})
