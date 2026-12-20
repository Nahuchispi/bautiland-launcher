// Polo Norte: si caés al vacío, la nieve te devuelve a la plataforma de llegada (sin daño). Nada por chat.
const POLO_DIM = 'bautiland:polo_norte'
const POLO_LLEGADA = { x: 0.5, y: 66, z: 127.5, yaw: 180 }
PlayerEvents.tick(e => {
  const p = e.player
  if (p.age % 5 != 0) return
  if (String(p.level.dimension) != POLO_DIM) return
  if (p.y > 0) return
  p.teleportTo(POLO_DIM, POLO_LLEGADA.x, POLO_LLEGADA.y, POLO_LLEGADA.z, POLO_LLEGADA.yaw, 0)
  p.fallDistance = 0
  p.potionEffects.add('minecraft:slow_falling', 60, 0, false, false)
  p.level.spawnParticles('minecraft:snowflake', true, p.x, p.y + 1, p.z, 0.6, 1.2, 0.6, 80, 0.02)
  p.level.playSound(null, p.x, p.y, p.z, 'minecraft:block.powder_snow.fall', 'players', 1, 0.8)
})
