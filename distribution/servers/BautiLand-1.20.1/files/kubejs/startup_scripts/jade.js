// BautiLand: tier de Jade, un escalon arriba de netherite (no OP).
// Netherite: daño bonus 4, durabilidad 2031, armadura 3/6/8/3, dureza 3, KB 0.1
// Reptil oseo (Cataclysm): casco 6, peto 11, dureza 2.5, KB 0.15 (config), durabilidad x35
// 19 dic: jade casco 7 / peto 12 / pantalones 8 / botas 4, KB 0.2 (le gana a reptil oseo y a netherite)
ItemEvents.toolTierRegistry(event => {
  event.add('jade', tier => {
    tier.uses = 2400
    tier.speed = 9.5
    tier.attackDamageBonus = 5.0
    tier.level = 4
    tier.enchantmentValue = 15
    tier.repairIngredient = 'kubejs:jade_ingot'
  })
})

ItemEvents.armorTierRegistry(event => {
  event.add('jade', tier => {
    tier.durabilityMultiplier = 40
    tier.slotProtections = [4, 8, 12, 7] // [botas, pantalones, peto, casco]
    tier.enchantmentValue = 15
    tier.equipSound = 'minecraft:item.armor.equip_netherite'
    tier.repairIngredient = 'kubejs:jade_ingot'
    tier.toughness = 3.5
    tier.knockbackResistance = 0.2
  })
})

StartupEvents.registry('item', event => {
  event.create('jade_ingot').displayName('Lingote de Jade').rarity('rare').fireResistant(true)
  event.create('jade_sword', 'sword').tier('jade').displayName('Espada de Jade').rarity('epic').fireResistant(true)
  event.create('jade_helmet', 'helmet').tier('jade').displayName('Casco de Jade').rarity('epic').fireResistant(true)
  event.create('jade_chestplate', 'chestplate').tier('jade').displayName('Pechera de Jade').rarity('epic').fireResistant(true)
  event.create('jade_leggings', 'leggings').tier('jade').displayName('Pantalones de Jade').rarity('epic').fireResistant(true)
  event.create('jade_boots', 'boots').tier('jade').displayName('Botas de Jade').rarity('epic').fireResistant(true)
})
