// Cosas que ya estan en el pack pero todavia no se pueden conseguir: no aparecen en JEI.
// Cuando se active cada una, borrar su linea (y prender su evento de la wiki: /team add wiki.<evento>).
JEIEvents.hideItems(function (e) {
  e.hide(/blue_skies/)                  // Blue Skies cerrado (Nahuel, 22 dic). Tambien sus maderas de Every Compat. Wiki: blueskies
  e.hide('@bautifauna')                  // Grieta de Jade: falta la cueva. Wiki: grieta
  e.hide('bauticomidas:yerba_jade')      // necesita el polvo de jade de la Grieta
})

// Los dos fuegos de Blue Skies no son items: van por un tipo propio de ese mod.
JEIEvents.hideCustom(function (e) {
  try {
    var tipo = Java.loadClass('com.legacy.blue_skies.mod_compat.jei.SkiesJEIPlugin').BLOCKSTATE
    e.get(tipo).hide(function (estado) { return String(estado).indexOf('blue_skies') >= 0 })
  } catch (err) { console.warn('jei-ocultos: ' + err) }
})
