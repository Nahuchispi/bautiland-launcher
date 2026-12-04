// Create: Mad Lab 3.2 + Create 6: las recetas "custom_filling" escriben bytes de mas al mandarse
// al cliente y patean a todos al entrar ("Unknown recipe serializer"). Se sacan y las de jeringa
// se rehacen como create:filling normal (mismo resultado con NBT).
ServerEvents.recipes(e => {
  const malas = [
    'opiates/naloxone_spouting', 'opiates/heroin_spouting', 'opiates/morphine_spouting', 'opiates/fentanyl_spouting',
    'lsd/lsd_paper_dosing',
    'lacing/dynamic_morphine_food_lacing', 'lacing/dynamic_exciting_food_lacing',
    'lacing/dynamic_bliss_food_lacing', 'lacing/dynamic_void_food_lacing'
  ]
  for (const m of malas) e.remove({ id: 'createmadlab:' + m })
  const jeringas = { naloxone: 'naloxone', heroin: 'bliss', morphine: 'morphine', fentanyl: 'void' }
  for (const fluido in jeringas) {
    e.custom({
      type: 'create:filling',
      ingredients: [{ item: 'createmadlab:syringe' }, { fluid: 'createmadlab:' + fluido + '_solution', amount: 100 }],
      results: [{ item: 'createmadlab:syringe', nbt: { content: jeringas[fluido] } }]
    }).id('kubejs:madlab/' + fluido + '_spouting')
  }
})
