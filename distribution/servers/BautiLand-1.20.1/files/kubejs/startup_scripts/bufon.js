// Bufon de la feria (19 dic, STAGING): profesion de aldeano "kubejs:bufon" (textura propia) + gorro 3D que se muestra con item_display.
// Va en el SERVIDOR y en el CLIENTE (los registros tienen que coincidir o no se puede entrar). Necesita reinicio.
// poiType inexistente: ningun aldeano normal puede volverse bufon solo; existe solo por summon.
StartupEvents.registry('villager_profession', function (event) {
  event.create('bufon').poiType('kubejs:bufon_ninguno')
})
StartupEvents.registry('item', function (event) {
  event.create('gorro_bufon').displayName('Gorro de Bufón').maxStackSize(1)
})
