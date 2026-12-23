// Cosas que ya estan en el pack pero todavia no se pueden conseguir: no aparecen en JEI.
// Cuando se active cada una, borrar su linea (y prender su evento de la wiki: /team add wiki.<evento>).
let poloGuardado = []
const POLO_MODS = ['bautigrinch', 'bautinavidad', 'bautisanta', 'bautipolo', 'bautivilla', 'bautijuguetes']
const POLO_KUBEJS = ['adoquin_nevado', 'alfombra_roja', 'alfombra_verde', 'cabeza_muneco', 'caramelo_rayado', 'cinta_rota', 'cookie_plato', 'escarcha_vidrio', 'estante_juguetes', 'farol_polo', 'farol_polo_colgado', 'glaseado', 'hielo_azul_polo', 'hielo_polo', 'hojas_pino_nevado', 'horno_lena', 'jengibre', 'ladrillo_hollin', 'ladrillo_rojo', 'lampara_taller', 'lampara_taller_colgada', 'libros_polo', 'luces_navidad', 'luz_calida', 'madera_roja', 'media_roja', 'media_verde', 'mesada', 'nieve_pisada', 'nieve_polo', 'oro_estrella', 'panel_taller', 'panel_taller_sangre', 'papel_lista', 'pared_aplastada1', 'pared_aplastada2', 'pared_aplastada3', 'pared_aplastada4', 'pared_aplastada5', 'pared_grieta_ba0', 'pared_grieta_ba1', 'pared_grieta_h0', 'pared_grieta_h1', 'pared_grieta_su0', 'pared_grieta_su1', 'pared_grieta_v0', 'pared_grieta_v1', 'pared_sangre_borde0', 'pared_sangre_borde1', 'pared_sangre_borde2', 'pared_sangre_borde3', 'pared_sangre_borde4', 'pared_sangre_borde5', 'pared_sangre_borde6', 'pared_sangre_borde7', 'pared_sangre_chorro1', 'pared_sangre_chorro2', 'pared_sangre_chorro3', 'pared_sangre_chorrofin1', 'pared_sangre_chorrofin2', 'pared_sangre_gotas0', 'pared_sangre_gotas1', 'pared_sangre_gotas2', 'pared_sangre_gotas3', 'pared_sangre_gotas4', 'pared_sangre_gotas5', 'pared_sangre_gotas6', 'pared_sangre_gotas7', 'pared_sangre_mano', 'pared_sangre_nucleo1', 'pared_sangre_nucleo2', 'pared_sangre_nucleo3', 'pared_sangre_rocio0a', 'pared_sangre_rocio0b', 'pared_sangre_rocio1a', 'pared_sangre_rocio1b', 'pared_sangre_rocio2a', 'pared_sangre_rocio2b', 'pared_sangre_rocio3a', 'pared_sangre_rocio3b', 'pared_sangre_rocio4a', 'pared_sangre_rocio4b', 'pared_sangre_rocio5a', 'pared_sangre_rocio5b', 'pared_sangre_rocio6a', 'pared_sangre_rocio6b', 'pared_sangre_rocio7a', 'pared_sangre_rocio7b', 'pilastra_sangre_chorro', 'pilastra_sangre_gotas', 'pilastra_sangre_nucleo', 'pilastra_sangre_rocio', 'piso_sangre_arrastre1', 'piso_sangre_arrastre2', 'piso_sangre_borde0', 'piso_sangre_borde1', 'piso_sangre_borde2', 'piso_sangre_borde3', 'piso_sangre_borde4', 'piso_sangre_borde5', 'piso_sangre_borde6', 'piso_sangre_borde7', 'piso_sangre_charco1', 'piso_sangre_charco2', 'piso_sangre_charco3', 'piso_sangre_gotas1', 'piso_sangre_gotas2', 'regalo_amarillo', 'regalo_azul', 'regalo_rojo', 'regalo_rosa', 'regalo_verde', 'regalo_violeta', 'rejilla_ascensor', 'reloj_pie', 'revoque_amarillo', 'revoque_azul', 'revoque_blanco', 'revoque_celeste', 'revoque_naranja', 'revoque_verde', 'roca_helada', 'tablas_pino', 'tablas_pino_fence', 'tablas_pino_slab', 'tablas_pino_stairs', 'tablas_taller', 'taza', 'tejas_glaseado_slab', 'tejas_glaseado_stairs', 'tejas_oscuras', 'tejas_oscuras_slab', 'tejas_oscuras_stairs', 'tejas_rojas', 'tejas_rojas_slab', 'tejas_rojas_stairs', 'tela_blanca', 'tela_marron', 'tela_roja', 'tela_verde', 'terciopelo_rojo', 'tronco_pino', 'ventana_calida', 'viga_oscura', 'zocalo_piedra']
function esDelPolo(id) {
  let p = id.split(':')
  return POLO_MODS.indexOf(p[0]) >= 0 || (p[0] == 'kubejs' && POLO_KUBEJS.indexOf(p[1]) >= 0)
}
// El boton de /badmin crea este equipo: es la misma llave que usa la wiki.
function poloAbierto() {
  return Client.level != null && Client.level.scoreboard.getPlayerTeam('wiki.navidad') != null
}
ClientEvents.tick(function (e) {
  if (poloGuardado.length == 0 || Client.level == null || Client.level.time % 20 != 0 || !poloAbierto()) return
  let cosas = poloGuardado
  poloGuardado = []
  try {
    let tipo = Java.loadClass('mezz.jei.api.constants.VanillaTypes').ITEM_STACK
    Java.loadClass('mezz.jei.common.Internal').getJeiRuntime().getIngredientManager().addIngredientsAtRuntime(tipo, cosas)
    console.info('jei-ocultos: el Polo abrio, vuelven ' + cosas.length + ' cosas')
  } catch (err) { console.warn('jei-ocultos: ' + err) }
})

JEIEvents.hideItems(function (e) {
  e.hide(/blue_skies/)                  // Blue Skies cerrado (Nahuel, 22 dic). Tambien sus maderas de Every Compat. Wiki: blueskies
  e.hide('@bautifauna')                  // Grieta de Jade: falta la cueva. Wiki: grieta
  e.hide('bauticomidas:yerba_jade')      // necesita el polvo de jade de la Grieta
  // POLO NORTE: escondido hasta que Nahuel lo prenda desde /badmin (con aviso). Ahi vuelve solo, ver abajo.
  if (!poloAbierto()) {
    poloGuardado = []
    e.allIngredients.forEach(function (it) { if (esDelPolo(String(it.id))) poloGuardado.push(it) })
    poloGuardado.forEach(function (it) { e.hide(it) })
    console.info('jei-ocultos: ' + poloGuardado.length + ' cosas del Polo escondidas')
  }
})

// Los dos fuegos de Blue Skies no son items: van por un tipo propio de ese mod.
JEIEvents.hideCustom(function (e) {
  try {
    var tipo = Java.loadClass('com.legacy.blue_skies.mod_compat.jei.SkiesJEIPlugin').BLOCKSTATE
    e.get(tipo).hide(function (estado) { return String(estado).indexOf('blue_skies') >= 0 })
  } catch (err) { console.warn('jei-ocultos: ' + err) }
})
