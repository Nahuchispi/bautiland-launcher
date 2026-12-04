// BautiLand: corazones por hitos. La primera vez que participas en matar cada jefe ganas +1 corazon permanente (tope +10).
// Cuenta para todos los jugadores a 48 bloques del jefe (se puede hacer en grupo). Comando: /hitos
const JEFES = {
  'minecraft:elder_guardian': 'Guardián anciano', 'minecraft:wither': 'Wither', 'minecraft:ender_dragon': 'Dragón del End', 'minecraft:warden': 'Warden',
  'cataclysm:ignis': 'Ignis', 'cataclysm:netherite_monstrosity': 'Monstruosidad de netherite', 'cataclysm:ender_guardian': 'Guardián del End',
  'cataclysm:the_harbinger': 'El Heraldo', 'cataclysm:the_leviathan': 'El Leviatán', 'cataclysm:ancient_remnant': 'Remanente antiguo',
  'cataclysm:maledictus': 'Maledictus', 'cataclysm:scylla': 'Scylla',
  'alexscaves:tremorzilla': 'Tremorzilla', 'alexscaves:luxtructosaurus': 'Luxtructosaurio', 'alexsmobs:void_worm': 'Gusano del vacío',
}
const Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const JUUID = Java.loadClass('java.util.UUID')
const MAX = 10, UUID = 'b4a71a11-0000-4000-8000-00000000ba17'

function aplicar(pl) {
  const n = Math.min(MAX, Object.keys(JEFES).filter(t => pl.persistentData.getBoolean('hito_' + t)).length)
  const inst = pl.getAttribute(Attributes.MAX_HEALTH), m = inst ? inst.getModifier(JUUID.fromString(UUID)) : null
  if ((m ? m.amount : 0) == n * 2) return n
  pl.server.runCommandSilent(`attribute ${pl.username} minecraft:generic.max_health modifier remove ${UUID}`)
  if (n > 0) pl.server.runCommandSilent(`attribute ${pl.username} minecraft:generic.max_health modifier add ${UUID} bautiland_hitos ${n * 2} add`)
  return n
}

global.bautiJefes = pl => Object.keys(JEFES).filter(t => pl.persistentData.getBoolean('hito_' + t)).length

PlayerEvents.loggedIn(e => aplicar(e.player))
PlayerEvents.respawned(e => aplicar(e.player))

EntityEvents.death(e => {
  const ent = e.entity, type = String(ent.type), nombre = JEFES[type]
  if (!nombre) return
  const cerca = ent.level.getEntitiesWithin(ent.boundingBox.inflate(48)).filter(x => x.isPlayer())
  for (const pl of cerca) {
    const k = 'hito_' + type
    if (pl.persistentData.getBoolean(k)) continue
    pl.persistentData.putBoolean(k, true)
    const n = aplicar(pl)
    if (n <= MAX) {
      pl.tell(Text.of(`Derrotaste a ${nombre} por primera vez: +1 corazón (${n}/${MAX})`).gold())
      pl.server.runCommandSilent(`execute at ${pl.username} run playsound minecraft:ui.toast.challenge_complete master ${pl.username}`)
    }
  }
})

ServerEvents.commandRegistry(e => {
  const { commands: C } = e
  e.register(C.literal('hitos').executes(ctx => {
    const pl = ctx.source.player
    const hechos = Object.keys(JEFES).filter(t => pl.persistentData.getBoolean('hito_' + t))
    pl.tell(Text.of(`Corazones por jefes: ${Math.min(MAX, hechos.length)}/${MAX}`).gold())
    for (const t in JEFES) pl.tell(Text.of(`${hechos.indexOf(t) >= 0 ? '✔' : '✘'} ${JEFES[t]}`).color(hechos.indexOf(t) >= 0 ? 0x55ff55 : 0x888888))
    return 1
  }))
})
