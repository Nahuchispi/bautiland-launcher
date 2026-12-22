// BautiLand: pestañas de "Información" en JEI para todo lo nuevo que NO sale de un crafteo (drops, jefes, eventos).
// client_scripts, va solo en el launcher. Revisado 22 dic contra gravand-drops.js, valdren-jefe-overlay.js y luna-sangre.js del server.
// Si un item no existe (mod no cargado), se saltea sin romper nada.
// Rhino: solo var. Cuando se cambien probabilidades en gravand-drops.js / luna-sangre.js, actualizar acá también.
JEIEvents.information(function (e) {
  function info(id, lineas) {
    try { if (Item.of(id).isEmpty()) return; e.addItem(id, lineas) } catch (x) { console.warn('jei-info ' + id + ': ' + x) }
  }
  var REPARTO = 'El botín es por jugador: solo para quien hizo al menos 10% del daño, y la cantidad se reparte según tu % de daño.'
  var GRAVAND = 'Gravánd se puede invocar 1 vez cada 2 noches de Minecraft (agachándose en el trono).'
  // --- Gravánd (bautiarmas) ---
  info('bautiarmas:lingote_valdrenita', ['Solo lo suelta Gravánd: 80% de 1-2 por pelea (la primera vez que lo matás son 3).', REPARTO, GRAVAND])
  info('bautiarmas:plantilla_valdren', ['Gravánd: 25% por pelea (100% la primera vez que lo matás).', 'También se puede duplicar en la mesa de crafteo.', GRAVAND])
  info('bautiarmas:mandoble_pacto', ['Arma única. Gravánd: 5% por pelea, también la primera vez.', 'Cada jugador puede conseguir solo uno en toda la partida.', GRAVAND])
  info('bautiarmas:cabeza_gravand', ['Trofeo colocable. Gravánd: 0,1% por pelea (1 de cada 1000).', GRAVAND])
  // Pendientes hasta que exista su sistema (contratos, desafíos, Armero, altar, Luna de Sangre). Descomentar al instalarlo:
  // info('bautiarmas:katana_raiz', ['Premio por completar 10 contratos de caza.'])
  // info('bautiarmas:daga_susurro', ['Premio del primer desafío semanal.'])
  // info('bautiarmas:lanza_vigia', ['Armero de Valdren: 64 Baucoins (1 por jugador por semana).'])
  // info('bautiarmas:ballesta_real', ['Armero de Valdren: 48 Baucoins (1 por jugador por semana).'])
  // info('bautiarmas:martillo_trono', ['Solo en el altar de dios, como ofrenda aceptada.'])
  // --- Luna de Sangre (bautiluna) ---
  var LUNA = 'La Luna de Sangre sale los domingos (hora de Uruguay) en el Overworld: la primera noche del día y después una de cada 4.'
  info('bautiluna:fragmento_luna_roja', ['Durante la Luna de Sangre: Zombi Sangriento y Esqueleto Carmesí 8%, Murciélago Vampiro 12%.', 'El Heraldo de la Luna reparte 4-6 entre los que más lo hirieron.', 'Tope: 12 por jugador por luna. No cuenta si el mob lo mató una granja, un spawner o un fake player.', LUNA])
  info('bautiluna:corazon_luna', ['Lo suelta el Heraldo de la Luna (1 por luna, después de la medianoche del juego).', 'Se lo lleva el jugador que más daño le hizo.', LUNA])
  info('bautiluna:luna_roja', ['Clic derecho de noche en el Overworld: invoca una Luna de Sangre para todo el server.', 'Después hay que esperar 5 noches para usar otra.'])
  info('bautiluna:amuleto_sangre', ['Collar (Curios) o mano secundaria: cada mob que matás te cura medio corazón.'])
  info('bautiarmas:guadana_raiz', ['Premio único de cada domingo: 1 para todo el server, al que más mobs de la Luna de Sangre mató ese domingo (mínimo 10).', 'Solo cuentan kills válidas (sin granjas, spawners ni fake players). Las lunas invocadas otro día no cuentan.'])
  info('bautiluna:mejora_luna', ['Plantilla de herrería: Mejora de Luna + arma de Valdren + Cristal de Luna Roja = versión Carmesí.', 'Carmesí: +1 de daño (arco y ballesta +10% a la flecha) y cada golpe a un mob te cura 1 de vida. Una vez por arma.'])
  info('bautiluna:antorcha_carmesi', ['Los mobs de la Luna de Sangre no aparecen a 24 bloques o menos.'])
  // --- Economía (kubejs) ---
  info('kubejs:baucoin', ['La moneda de BautiLand. 9 = 1 bolsa, 81 = 1 bloque.', 'Gravánd: 90% de 3 por pelea (20 la primera vez).'])
})
