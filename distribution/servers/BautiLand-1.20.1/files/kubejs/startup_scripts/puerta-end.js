// Bloques de la Puerta del End (2026-12-05). Todos irrompibles. Texturas en kubejs/assets/kubejs/textures/block.
StartupEvents.registry('block', e => {
  var dura = (b) => b.hardness(-1.0).resistance(3600000.0).requiresTool(false)
  dura(e.create('piedra_sellada').displayName('Piedra Sellada').soundType('stone'))
  dura(e.create('piedra_sellada_cincelada').displayName('Piedra Sellada Cincelada').soundType('stone'))
  dura(e.create('piedra_sellada_musgosa').displayName('Piedra Sellada Musgosa').soundType('stone'))
  dura(e.create('piedra_sellada_agrietada').displayName('Piedra Sellada Agrietada').soundType('stone'))
  dura(e.create('puerta_sellada').displayName('Puerta Sellada del Fin').soundType('deepslate').lightLevel(0.2))
  var nombres = { overworld: 'de la Tierra', nether: 'del Abismo', luz: 'de la Luz', oscuridad: 'de la Oscuridad' }
  Object.keys(nombres).forEach(n => {
    dura(e.create('sello_' + n).displayName('Sello ' + nombres[n] + ' (apagado)').soundType('stone'))
    dura(e.create('sello_' + n + '_encendido').displayName('Sello ' + nombres[n]).soundType('amethyst').lightLevel(1.0))
  })
})
