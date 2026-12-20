// BautiLand - tabla de drops de Gravánd (jefe de Valdren). startup_scripts. NO INSTALADO.
// Anti-farmeo (pedido de Nahuel): el botín es por jugador y solo para los que hicieron >=10% del daño,
// y como mucho 1 botín por jugador cada 2 noches (mismo ritmo que la invocación).
// prob = probabilidad 0..1 por kill. primeraVez* = valores si es la primera vez que ESE jugador lo mata.
global.valdrenDropsGravandReglas = { danioMinimo: 0.10, botinPorJugador: true, cooldownNoches: 2 }
global.valdrenDropsGravand = [
  { id: 'bautiarmas:lingote_valdrenita', nombre: 'Lingote de Valdrenita', min: 1, max: 2, prob: 0.80, primeraVez: { min: 3, max: 3 } },
  { id: 'bautiarmas:plantilla_valdren',  nombre: 'Plantilla de Valdren',  min: 1, max: 1, prob: 0.25, primeraVezProb: 1.0 },
  { id: 'kubejs:baucoin',                nombre: 'Baucoins',              min: 3, max: 3, prob: 0.90, primeraVez: { min: 20, max: 20 } },
  { id: 'bautiarmas:mandoble_pacto',     nombre: 'Mandoble del Pacto',    min: 1, max: 1, prob: 0.05, unica: true },
  { id: 'bautiarmas:cabeza_gravand',     nombre: 'Trofeo: Cabeza de Gravánd', min: 1, max: 1, prob: 0.001 }
]
