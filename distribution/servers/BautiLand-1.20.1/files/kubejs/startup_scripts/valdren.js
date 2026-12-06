// Bloques de la Ciudadela de Valdren (sello de la Tierra, 2026-12-06). Irrompibles. Texturas en kubejs/assets/kubejs/textures/block.
StartupEvents.registry('block', e => {
  var dura = (b) => b.hardness(-1.0).resistance(3600000.0).requiresTool(false)
  dura(e.create('glifo_tierra').displayName('Glifo de la Tierra (dormido)').soundType('stone'))
  dura(e.create('glifo_tierra_encendido').displayName('Glifo de la Tierra').soundType('amethyst').lightLevel(1.0))
  dura(e.create('porton_real').displayName('Portón Real de Valdren').soundType('wood'))
  dura(e.create('corona_rota').displayName('Corona Rota de Aldren').soundType('metal').lightLevel(0.5))
})
