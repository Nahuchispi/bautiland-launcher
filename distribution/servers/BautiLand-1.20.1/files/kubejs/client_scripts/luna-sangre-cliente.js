// BautiLand: Luna de Sangre (cliente). El server manda 'bauti_luna' {on: 1|0} al entrar/salir de la luna
// (luna-sangre.js). Aca solo se guarda el objetivo; el fundido y el dibujo estan en startup_scripts/luna-sangre-cielo.js.
NetworkEvents.dataReceived('bauti_luna', function (e) {
  global.bautiLunaObjetivo = e.data.getInt('on') > 0 ? 1 : 0
})
