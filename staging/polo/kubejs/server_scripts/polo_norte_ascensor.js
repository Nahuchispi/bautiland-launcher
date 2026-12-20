// Polo Norte: ascensor de la chimenea (Create de verdad: polea de ascensor movida por una rueda de agua escondida bajo la casa).
// Flujo: la Señora Claus (HUD) llama a global.poloApagarFuego(jugador) -> el fuego se apaga con humo y la cabina queda libre.
// Arriba: si te parás en el hogar apagado 2 s, la cabina baja al taller. Abajo/arriba: agachate 1 s sobre la cabina (o en el rellano) para ir al otro piso.
// Nada por chat. Coordenadas del mundo (diseño + 64 en y).
const PA_DIM = 'bautiland:polo_norte'
const PA = {
  polea: [0, 69, -92],
  arriba: { contacto: [-2, 66, -92], pulso: [-2, 65, -92], zona: [-1, 66, -92, 1, 68, -91] },
  abajo: { contacto: [-2, 28, -92], pulso: [-2, 27, -92], zona: [-1, 27, -92, 1, 29, -91] },
  fuegos: [[0, 66, -92], [1, 66, -92], [-1, 66, -91], [0, 66, -91], [1, 66, -91]],
  cabina: [[-1, 65, -92], [1, 65, -91]],
  frente: [-1, 66, -90, 1, 67, -89] // delante del hogar: mientras no esté la Señora Claus, agacharse acá 2 s apaga el fuego
}
let paEstado = { apagadoHasta: 0, quieto: {}, ultimoViaje: 0 }

function paNivel(server) { return server.getLevel(PA_DIM) }
function paEn(p, z) { const x = Math.floor(p.x), y = Math.floor(p.y), w = Math.floor(p.z); return x >= z[0] && x <= z[3] && y >= z[1] && y <= z[4] && w >= z[2] && w <= z[5] }
function paCabinaEn(lvl, piso) { const c = PA[piso].contacto; const b = lvl.getBlock(c[0], c[1], c[2]); return String(b.id) == 'create:elevator_contact' && String(b.properties.get('powering')) == 'true' }
function paLlamar(lvl, piso) {
  const s = PA[piso].pulso; const b = lvl.getBlock(s[0], s[1], s[2]); const antes = b.blockState
  b.set('minecraft:redstone_block')
  lvl.server.scheduleInTicks(3, () => { lvl.setBlockAndUpdate(BlockPos(s[0], s[1], s[2]), antes) })
  paEstado.ultimoViaje = lvl.levelData.gameTime
}
function paFuego(lvl, prendido) {
  for (const f of PA.fuegos) {
    const b = lvl.getBlock(f[0], f[1], f[2])
    if (prendido) { if (String(b.id) == 'minecraft:air') b.set('minecraft:campfire', { lit: 'true', facing: 'south' }) }
    else if (String(b.id) == 'minecraft:campfire') {
      b.set('minecraft:campfire', { lit: 'false', facing: 'south' })
      lvl.spawnParticles('minecraft:campfire_cosy_smoke', true, f[0] + 0.5, f[1] + 0.6, f[2] + 0.5, 0.2, 0.4, 0.2, 6, 0.01)
    }
  }
}
// la llama la Señora Claus al terminar su diálogo
global.poloApagarFuego = (jugador) => {
  const lvl = paNivel(jugador.server); if (!lvl) return
  paFuego(lvl, false)
  lvl.playSound(null, 0.5, 66.5, -91, 'minecraft:block.fire.extinguish', 'blocks', 1.2, 0.7)
  // a los 2 s las brasas se van: la cabina queda despejada (el fuego no viaja en el ascensor)
  jugador.server.scheduleInTicks(40, () => {
    for (const f of PA.fuegos) { const b = lvl.getBlock(f[0], f[1], f[2]); if (String(b.id) == 'minecraft:campfire') b.set('minecraft:air') }
    lvl.spawnParticles('minecraft:large_smoke', true, 0.5, 66.8, -91, 0.7, 0.4, 0.5, 30, 0.01)
    lvl.playSound(null, 0.5, 66.5, -91, 'create:steam', 'blocks', 0.8, 1.0)
  })
  paEstado.apagadoHasta = lvl.levelData.gameTime + 20 * 120
}

ServerEvents.tick(e => {
  const s = e.server; if (s.tickCount % 5 != 0) return
  const lvl = paNivel(s); if (!lvl) return
  const t = lvl.levelData.gameTime
  if (t - paEstado.ultimoViaje < 60) return
  const arriba = paCabinaEn(lvl, 'arriba'), abajo = paCabinaEn(lvl, 'abajo')
  const jugadores = lvl.players
  for (const p of jugadores) {
    const k = String(p.uuid)
    for (const piso of ['arriba', 'abajo']) {
      if (!paEn(p, PA[piso].zona)) continue
      // arriba sin agacharse: solo con el fuego apagado por la Señora Claus y la cabina ahí
      const cuenta = (paEstado.quieto[k] = (paEstado.quieto[k] || 0) + 5)
      if (piso == 'arriba' && arriba && !p.crouching && t < paEstado.apagadoHasta && cuenta >= 40) { paLlamar(lvl, 'abajo'); paEstado.quieto[k] = 0; return }
      if (p.crouching && cuenta >= 20) {
        if (piso == 'abajo') { if (abajo) paLlamar(lvl, 'arriba'); else paLlamar(lvl, 'abajo') }
        else if (t < paEstado.apagadoHasta || !arriba) { if (arriba) paLlamar(lvl, 'abajo'); else paLlamar(lvl, 'arriba') }
        paEstado.quieto[k] = 0; return
      }
    }
    if (global.poloSinClaus !== false && paEn(p, PA.frente) && p.crouching && arriba && t >= paEstado.apagadoHasta) {
      const c = (paEstado.quieto[k] = (paEstado.quieto[k] || 0) + 5); if (c >= 40) { global.poloApagarFuego(p); paEstado.quieto[k] = 0 }
      continue
    }
    if (!paEn(p, PA.arriba.zona) && !paEn(p, PA.abajo.zona)) paEstado.quieto[k] = 0
  }
  // el fuego vuelve cuando la cabina está arriba, vacía y ya pasó el tiempo
  if (arriba && t >= paEstado.apagadoHasta && s.tickCount % 100 == 0) {
    let nadie = true; for (const p of jugadores) if (paEn(p, PA.arriba.zona)) nadie = false
    if (nadie) paFuego(lvl, true)
  }
})

ServerEvents.commandRegistry(e => {
  const { commands: C } = e
  e.register(C.literal('polo').requires(src => src.hasPermission(2)).then(C.literal('ascensor')
    .then(C.literal('armar').executes(c => { const lvl = paNivel(c.source.server); const be = lvl.getBlockEntity(BlockPos(PA.polea[0], PA.polea[1], PA.polea[2])); if (!be) return 0; be.clicked(); return 1 }))
    .then(C.literal('bajar').executes(c => { paLlamar(paNivel(c.source.server), 'abajo'); return 1 }))
    .then(C.literal('subir').executes(c => { paLlamar(paNivel(c.source.server), 'arriba'); return 1 }))
    .then(C.literal('apagar').executes(c => { global.poloApagarFuego(c.source.player || { server: c.source.server }); return 1 }))
    .then(C.literal('estado').executes(c => { const lvl = paNivel(c.source.server); c.source.sendSystemMessage(Text.of('arriba=' + paCabinaEn(lvl, 'arriba') + ' abajo=' + paCabinaEn(lvl, 'abajo'))); return 1 }))))
})
