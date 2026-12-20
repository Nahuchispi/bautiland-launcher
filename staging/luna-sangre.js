// Rhino: Entity.level puede ser propiedad o metodo segun la clase
function lsLvl(e) { var l = e.level; if (typeof l == 'function') return e.level(); if (l != null) return l; return e.getLevel() }
// 19 dic (Nahuel): LUNA DE SANGRE semanal. Todas las noches del DOMINGO (hora de Uruguay, UTC-3) en el Overworld.
// Mientras dura: hostiles mas fuertes (vida/danio, se suma al multiplicador global de badmin-todos), mas mobs,
// drops y XP mejores, bossbar roja que oscurece el cielo y pone niebla. Anuncios al empezar, antes y al terminar.
// Comandos (OP nivel 2):
//   /lunasangre modo todas | primera | hora <HH:MM>   (default: todas = cada noche del domingo)
//   hora: el domingo a esa hora real se pone de noche (13000) y dura esa noche. Mientras hay luna nadie puede dormir.
//   /lunasangre estado | forzar | parar | auto
//   /lunasangre vida|danio|drops|xp|spawn <x>     /lunasangre tope <n>     /lunasangre topebonus <n>
// Anti-farmeo: el bonus (drops/XP) solo si lo mato un jugador real (golpe o proyectil propio), solo mobs que
// aparecieron solos (no extras de la luna, spawners, huevos ni comandos), maximo 'topebonus' por jugador por luna,
// y nada si hace >15 muertes de mobs de la luna en 60 s sin salir de 6 bloques (granja AFK).
// forzar = activa ya (aunque no sea domingo ni de noche) hasta el proximo amanecer despues de una noche.
// parar  = corta la actual y no vuelve hasta el proximo amanecer; despues sigue normal.
// Listeners de Forge registrados UNA vez (flag global); tras /reload solo cambian las funciones global.*
// Sin const/let dentro de bloques (Rhino). Nunca guardar null en global.*
var LS_BUS = Java.loadClass('net.minecraftforge.common.MinecraftForge').EVENT_BUS
var LS_PRIO = Java.loadClass('net.minecraftforge.eventbus.api.EventPriority')
var LS_EV_SPAWN = Java.loadClass('net.minecraftforge.event.entity.living.MobSpawnEvent$FinalizeSpawn')
var LS_EV_DROPS = Java.loadClass('net.minecraftforge.event.entity.living.LivingDropsEvent')
var LS_EV_XP = Java.loadClass('net.minecraftforge.event.entity.living.LivingExperienceDropEvent')
var LS_Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
var LS_Mod = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
var LS_Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
var LS_UUID = Java.loadClass('java.util.UUID')
var LS_ENEMY = Java.loadClass('net.minecraft.world.entity.monster.Enemy')
var LS_MONSTER = Java.loadClass('net.minecraft.world.entity.monster.Monster')
var LS_MOB = Java.loadClass('net.minecraft.world.entity.Mob')
var LS_PL = Java.loadClass('net.minecraft.world.entity.player.Player')
var LS_SPL = Java.loadClass('net.minecraft.server.level.ServerPlayer')
var LS_FAKE = Java.loadClass('net.minecraftforge.common.util.FakePlayer')
var LS_PROYECTIL = Java.loadClass('net.minecraft.world.entity.projectile.Projectile')
var LS_TAME = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
var LS_DRAGON = Java.loadClass('net.minecraft.world.entity.boss.enderdragon.EnderDragon')
var LS_WITHER = Java.loadClass('net.minecraft.world.entity.boss.wither.WitherBoss')
var LS_ARROW = Java.loadClass('net.minecraft.world.entity.projectile.AbstractArrow')
var LS_ITEMENT = Java.loadClass('net.minecraft.world.entity.item.ItemEntity')
var LS_SPAWNTYPE = Java.loadClass('net.minecraft.world.entity.MobSpawnType')
var LS_AABB = Java.loadClass('net.minecraft.world.phys.AABB')
var LS_TAGKEY = Java.loadClass('net.minecraft.tags.TagKey')
var LS_REGS = Java.loadClass('net.minecraft.core.registries.Registries')
var LS_RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
var LS_BOSSEV = Java.loadClass('net.minecraft.server.level.ServerBossEvent')
var LS_BARCOLOR = Java.loadClass('net.minecraft.world.BossEvent$BossBarColor')
var LS_BAROVER = Java.loadClass('net.minecraft.world.BossEvent$BossBarOverlay')
var LS_TXT = Java.loadClass('net.minecraft.network.chat.Component')
var LS_FMT = Java.loadClass('net.minecraft.ChatFormatting')
var LS_DBL = Java.loadClass('com.mojang.brigadier.arguments.DoubleArgumentType')
var LS_INT = Java.loadClass('com.mojang.brigadier.arguments.IntegerArgumentType')
var LS_STR = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')
var LS_FR = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
var LS_ET = Java.loadClass('net.minecraft.world.entity.EntityType')
var LS_ITEMSTACK = Java.loadClass('net.minecraft.world.item.ItemStack')
var LS_HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
var LS_EV_HURT = Java.loadClass('net.minecraftforge.event.entity.living.LivingHurtEvent')
var LS_EV_CAMA = Java.loadClass('net.minecraftforge.event.entity.player.PlayerSleepInBedEvent')
var LS_BEDPROB = Java.loadClass('net.minecraft.world.entity.player.Player$BedSleepingProblem')

var LS_U_VIDA = LS_UUID.fromString('b4a71a11-0000-4000-8000-0000000015a1')   // distinto de badmin-todos (..ad11/..ad12)
var LS_U_DANIO = LS_UUID.fromString('b4a71a11-0000-4000-8000-0000000015a2')
var LS_TAG = 'luna_sangre'
var LS_BOSS_TAGS = [
  LS_TAGKEY.create(LS_REGS.ENTITY_TYPE, new LS_RL('forge', 'bosses')),
  LS_TAGKEY.create(LS_REGS.ENTITY_TYPE, new LS_RL('c', 'bosses'))
]
var LS_DEF = { vida: 1.5, danio: 1.25, drops: 1.5, xp: 2, spawn: 1.5, tope: 70, topebonus: 40, topefragmentos: 12, reemplazo: 0.25, esperaluna: 5, premiominimo: 10 }
// Mobs del mod bautiluna. Si el mod no esta cargado, lsTipo devuelve null y todo esto se saltea (la luna sigue igual).
var LS_IDS = { zombi: 'bautiluna:zombi_sangriento', esqueleto: 'bautiluna:esqueleto_carmesi', murcielago: 'bautiluna:murcielago_vampiro', heraldo: 'bautiluna:heraldo_luna',
  fragmento: 'bautiluna:fragmento_luna_roja', corazon: 'bautiluna:corazon_luna' }
var LS_REEMPLAZA = { 'minecraft:zombie': LS_IDS.zombi, 'minecraft:skeleton': LS_IDS.esqueleto }
function lsTipo(id) { var rl = new LS_RL(id); return LS_FR.ENTITY_TYPES.containsKey(rl) ? LS_FR.ENTITY_TYPES.getValue(rl) : null }
function lsItem(id, n) { var rl = new LS_RL(id); return LS_FR.ITEMS.containsKey(rl) ? new LS_ITEMSTACK(LS_FR.ITEMS.getValue(rl), n) : null }
function lsIdDe(ent) { var id = null; try { id = ent.getEncodeId() } catch (x) {} if (id) return String(id); try { return String(LS_ET.getKey(ent.getType())) } catch (x2) { return String(ent.getType()) } }
// HUD del mod (luna chica + kills + fragmentos). Si el mod no esta, LS_HUD queda en false y se usa la bossbar como siempre.
var LS_HUD = false
try { LS_HUD = Java.loadClass('uy.bautiland.luna.RedLuna') } catch (x) { LS_HUD = false }
function lsConHud(pl) { if (!LS_HUD) return false; try { return LS_HUD.tieneMod(pl) } catch (x) { return false } }
var LS_HUD_ON = {}, LS_INICIO = false
function lsKills() { return LS_SRV.persistentData.getCompound('luna_sangre_kills') }
// cuenta SOLO kills validas (jugador real, que pasan el anti-farmeo). Guarda cuando llego a su numero actual (desempate).
function lsSumarKill(pl) {
  var c = lsKills(), n = String(pl.getGameProfile().getName()), tc = LS_SRV.persistentData.getCompound('luna_sangre_kills_t')
  c.putInt(n, c.getInt(n) + 1)
  tc.putLong(n, Date.now())
  LS_SRV.persistentData.put('luna_sangre_kills', c)
  LS_SRV.persistentData.put('luna_sangre_kills_t', tc)
  // ranking del DOMINGO (para la Guadana): solo lunas que empezaron un domingo UY (las invocadas otro dia no cuentan)
  var pd = LS_SRV.persistentData, f = String(pd.getString('luna_sangre_luna_dom'))
  if (!f) return
  if (String(pd.getString('luna_sangre_dom_fecha')) !== f) { pd.remove('luna_sangre_dom'); pd.remove('luna_sangre_dom_t'); pd.putString('luna_sangre_dom_fecha', f) }
  var d = pd.getCompound('luna_sangre_dom'), dt = pd.getCompound('luna_sangre_dom_t')
  d.putInt(n, d.getInt(n) + 1)
  dt.putLong(n, Date.now())
  pd.put('luna_sangre_dom', d)
  pd.put('luna_sangre_dom_t', dt)
}
var LS_NOCHE_INI = 12500, LS_NOCHE_FIN = 23400, LS_AVISO_ANTES = 1200   // 1200 ticks = 60 s de juego
var LS_DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

var LS_SRV = null
var LS_COLA = []          // mobs extra a spawnear en el proximo tick
var LS_ERA_NOCHE = -1     // -1 = sin leer todavia (tras arranque o /reload)
var LS_TICK = 0

// ---------- config / estado ----------
function lsVal(k) {
  if (!LS_SRV) return LS_DEF[k]
  var pd = LS_SRV.persistentData
  if (!pd.contains('luna_sangre_' + k)) return LS_DEF[k]
  return pd.getDouble('luna_sangre_' + k)
}
function lsModo() {
  if (!LS_SRV) return 'auto'
  var pd = LS_SRV.persistentData
  return pd.contains('luna_sangre_modo') ? String(pd.getString('luna_sangre_modo')) : 'auto'
}
function lsSetModo(m) { LS_SRV.persistentData.putString('luna_sangre_modo', m) }
function lsActivaGuardada() { return LS_SRV ? LS_SRV.persistentData.getBoolean('luna_sangre_activa') : false }
function lsUY() { return new Date(Date.now() - 3 * 3600000) }   // usar getUTC* = hora de Uruguay
function lsEsDomingo() { return lsUY().getUTCDay() === 0 }
function lsFecha() { var d = lsUY(); return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate() }
function lsHoraUY() { var d = lsUY(); var m = d.getUTCMinutes(); return d.getUTCHours() + ':' + (m < 10 ? '0' : '') + m }
function lsOver(server) { return server.overworld() }
// Rhino: level.dimension puede venir como propiedad o como metodo segun la version; Math.PI da NaN en este Rhino.
var LS_DOS_PI = 6.283185307179586
function lsDim(lvl) { var d = lvl.dimension; return String(typeof d == 'function' ? lvl.dimension().location() : d) }
function lsEsOverworld(lvl) { return !!lvl && lsDim(lvl) === 'minecraft:overworld' }
function lsHoraJuego(server) { return Number(lsOver(server).getDayTime() % 24000) }
function lsEsNoche(t) { return t >= LS_NOCHE_INI && t < LS_NOCHE_FIN }
function lsRed(x) { return Math.round(x * 100) / 100 }

// ---------- que mobs se tocan ----------
function lsEsEvento(ent) {
  var it = ent.getTags().iterator()
  while (it.hasNext()) { if (String(it.next()).indexOf('bautiadmin_evento:') === 0) return true }
  return false
}
function lsEsJefe(ent) {
  if (ent instanceof LS_DRAGON || ent instanceof LS_WITHER) return true
  var i
  for (i = 0; i < LS_BOSS_TAGS.length; i++) { try { var et = lsTipo(lsIdDe(ent)); if (et && et.is(LS_BOSS_TAGS[i])) return true } catch (xt) {} }
  var inst = ent.getAttribute(LS_Attr.MAX_HEALTH)
  if (inst && inst.getBaseValue() >= 150) return true   // jefes de mods (Cataclysm, etc.) sin tag
  return false
}
function lsApto(ent) {
  if (!(ent instanceof LS_MOB) || ent instanceof LS_PL) return false
  if (!(ent instanceof LS_ENEMY)) return false
  if (ent instanceof LS_TAME && ent.isTame()) return false
  if (lsEsEvento(ent) || lsEsJefe(ent)) return false
  return true
}

function lsMod(ent, attr, uuid, val, nombre) {
  var inst = ent.getAttribute(attr)
  if (!inst) return false
  var m = inst.getModifier(uuid)
  if (m && Math.abs(m.getAmount() - val) < 1e-6) return false
  if (!m && Math.abs(val) < 1e-6) return false
  if (m) inst.removeModifier(uuid)
  if (Math.abs(val) >= 1e-6) inst.addPermanentModifier(new LS_Mod(uuid, nombre, val, LS_Op.MULTIPLY_TOTAL))
  return true
}

// Marca y potencia un mob. llenar = dejarlo con vida completa (recien spawneado).
function lsAplicar(ent, llenar) {
  var max = ent.getMaxHealth()
  var ratio = max > 0 ? ent.getHealth() / max : 1
  ent.addTag(LS_TAG)
  var cambio = lsMod(ent, LS_Attr.MAX_HEALTH, LS_U_VIDA, lsVal('vida') - 1, 'luna_sangre_vida')
  lsMod(ent, LS_Attr.ATTACK_DAMAGE, LS_U_DANIO, lsVal('danio') - 1, 'luna_sangre_danio')
  if (llenar) ent.setHealth(ent.getMaxHealth())
  else if (cambio) ent.setHealth(Math.max(1, ent.getMaxHealth() * ratio))
}

// Reaplica los valores actuales a los mobs ya marcados (cuando se cambia vida/danio por comando)
function lsReaplicarMarcados(server) {
  var n = 0
  var es = lsOver(server).getAllEntities().iterator()
  while (es.hasNext()) {
    var ent = es.next()
    if (ent instanceof LS_MOB && ent.getTags().contains(LS_TAG)) { lsAplicar(ent, false); n++ }
  }
  return n
}

// ---------- Forge: spawn, drops, XP ----------
// Solo dan BONUS (drops/XP) los mobs que aparecen solos (natural o patrulla). Los extra de la luna, spawners,
// huevos, comandos, refuerzos de zombie, etc. salen fuertes igual pero sin bonus.
var LS_TAG_BONUS = 'luna_bonus'
global.lunaSangreSpawnFn = function (ev) {
  if (!LS_SRV || !lsActivaGuardada()) return
  var ent = ev.getEntity()
  if (!lsEsOverworld(lsLvl(ent))) return
  var tipo = ev.getSpawnType()
  if (tipo === LS_SPAWNTYPE.COMMAND || tipo === LS_SPAWNTYPE.SPAWN_EGG || tipo === LS_SPAWNTYPE.BUCKET ||
      tipo === LS_SPAWNTYPE.CHUNK_GENERATION || tipo === LS_SPAWNTYPE.STRUCTURE || tipo === LS_SPAWNTYPE.CONVERSION ||
      tipo === LS_SPAWNTYPE.BREEDING || tipo === LS_SPAWNTYPE.DISPENSER) return
  if (!lsApto(ent)) return
  var nuevo = tipo === LS_SPAWNTYPE.NATURAL ? LS_REEMPLAZA[lsIdDe(ent)] : null
  if (nuevo && Math.random() < lsVal('reemplazo')) {
    var tipoNuevo = lsTipo(nuevo), cancelado = false
    if (tipoNuevo) { try { ev.setSpawnCancelled(true); cancelado = true } catch (x) { cancelado = false } }
    if (cancelado) { if (LS_COLA.length < 40) LS_COLA.push({ tipo: tipoNuevo, x: ev.getX(), y: ev.getY(), z: ev.getZ(), bonus: true }); return }
  }
  lsAplicar(ent, true)
  if (tipo === LS_SPAWNTYPE.NATURAL || tipo === LS_SPAWNTYPE.PATROL) ent.addTag(LS_TAG_BONUS)
  if (tipo !== LS_SPAWNTYPE.NATURAL) return
  var extra = lsVal('spawn') - 1, n = Math.floor(extra), i
  if (Math.random() < extra - n) n++
  for (i = 0; i < n && LS_COLA.length < 40; i++) LS_COLA.push({ tipo: lsTipo(lsIdDe(ent)), x: ev.getX(), y: ev.getY(), z: ev.getZ() })
}

function lsSpawnExtras(server) {
  if (!LS_COLA.length) return
  var lvl = lsOver(server)
  var tope = lsVal('tope'), hechos = 0
  while (LS_COLA.length && hechos < 8) {
    var c = LS_COLA.shift()
    hechos++
    var cerca = lvl.getEntitiesOfClass(LS_MONSTER, new LS_AABB(c.x - 48, c.y - 32, c.z - 48, c.x + 48, c.y + 32, c.z + 48)).size()
    if (cerca >= tope) continue
    if (!c.tipo) continue
    var m = c.tipo.create(lvl)
    if (!m) continue
    m.setPos(c.x + (Math.random() * 2 - 1), c.y, c.z + (Math.random() * 2 - 1))
    if (!lvl.noCollision(m, m.getBoundingBox())) m.setPos(c.x, c.y, c.z)
    if (!lvl.noCollision(m, m.getBoundingBox())) continue
    m.finalizeSpawn(lvl, lvl.getCurrentDifficultyAt(m.blockPosition()), LS_SPAWNTYPE.NATURAL, null, null)
    if (lsApto(m)) lsAplicar(m, true)   // fuerte; bonus solo si es un reemplazo (aparecio "solo")
    if (c.bonus) m.addTag(LS_TAG_BONUS)
    lvl.addFreshEntityWithPassengers(m)
  }
}

// ---------- anti-farmeo del bonus ----------
// Quien lo mato: jugador real, golpe directo o proyectil propio. Nada de caida, lava, vacio, cramming, fake players...
function lsAsesino(src) {
  if (!src) return null
  var pl = src.getEntity(), dir = src.getDirectEntity()
  if (!pl || !(pl instanceof LS_SPL) || pl instanceof LS_FAKE) return null
  if (pl.isSpectator()) return null
  if (dir && dir.getId() == pl.getId()) return pl
  var duenio = dir && dir instanceof LS_PROYECTIL ? dir.getOwner() : null
  if (duenio && duenio.getId() == pl.getId()) return pl
  return null
}
function lsCuentas() { return LS_SRV.persistentData.getCompound('luna_sangre_cuentas') }
function lsCuenta(nombre) { return lsCuentas().getInt(nombre) }
function lsSumarCuenta(nombre) {
  var c = lsCuentas()
  c.putInt(nombre, c.getInt(nombre) + 1)
  LS_SRV.persistentData.put('luna_sangre_cuentas', c)
  return c.getInt(nombre)
}
// granja AFK: mas de 15 muertes de mobs de la luna en 60 s sin moverse de un radio de 6 bloques
var LS_MUERTES = {}
function lsEsGranja(pl) {
  var nombre = String(pl.getGameProfile().getName()), ahora = Date.now()
  var lista = LS_MUERTES[nombre] || [], nueva = [], i
  for (i = 0; i < lista.length; i++) { if (ahora - lista[i].t < 60000) nueva.push(lista[i]) }
  nueva.push({ t: ahora, x: pl.getX(), y: pl.getY(), z: pl.getZ() })
  LS_MUERTES[nombre] = nueva
  if (nueva.length <= 15) return false
  for (i = 0; i < nueva.length; i++) {
    var dx = nueva[i].x - pl.getX(), dy = nueva[i].y - pl.getY(), dz = nueva[i].z - pl.getZ()
    if (dx * dx + dy * dy + dz * dz > 36) return false   // se movio: esta cazando, no es granja
  }
  return true
}
function lsAvisoGris(pl, txt) { pl.displayClientMessage(LS_TXT.literal(txt).withStyle(LS_FMT.GRAY), false) }

global.lunaSangreDropsFn = function (ev) {
  var ent = ev.getEntity()
  if (!LS_SRV) return
  var id = lsIdDe(ent)
  if (id === LS_IDS.heraldo) { var ph = lsAsesino(ev.getSource()); if (ph && lsActivaGuardada()) lsSumarKill(ph); lsHeraldoMuere(ent); return }
  if (!ent.getTags().contains(LS_TAG)) return
  var pl = lsAsesino(ev.getSource())
  if (!pl) return
  var granja = lsEsGranja(pl)   // cuenta todas las muertes de mobs de la luna, con o sin bonus
  if (!ent.getTags().contains(LS_TAG_BONUS) || granja || ent.getTags().contains('luna_invocado')) return
  if (lsActivaGuardada()) lsSumarKill(pl)   // contador del HUD y del premio: solo kills validas
  // Fragmentos de Luna Roja (tope propio, aparte del tope de bonus de drops)
  var chance = id === LS_IDS.murcielago ? 0.12 : (id === LS_IDS.zombi || id === LS_IDS.esqueleto) ? 0.08 : 0
  if (chance > 0 && Math.random() < chance) lsDarFragmentos(pl, 1)
  var nombre = String(pl.getGameProfile().getName()), tope = lsVal('topebonus')
  if (lsCuenta(nombre) >= tope) return
  var n = lsSumarCuenta(nombre)
  if (n == tope) lsAvisoGris(pl, '☾ Ya cobraste el botín de la luna ' + tope + ' veces esta noche. Desde ahora, drops normales.')
  ent.addTag('luna_bonus_ok')   // lo lee el evento de XP (llega ~1 s despues)
  // drops: cada item tiene (x-1) de chance de duplicarse (x1.5 = 50%); no se copian stacks enteros
  var mult = lsVal('drops')
  if (mult <= 1) return
  var lvl = lsLvl(ent), nuevos = [], it = ev.getDrops().iterator()
  var seguro = Math.floor(mult - 1), p = (mult - 1) - seguro
  while (it.hasNext()) {
    var ie = it.next(), st = ie.getItem(), extra = 0, u
    for (u = 0; u < st.getCount(); u++) { extra += seguro; if (Math.random() < p) extra++ }
    while (extra > 0) {
      var k = Math.min(extra, st.getMaxStackSize())
      var cp = st.copy()
      cp.setCount(k)
      nuevos.push(new LS_ITEMENT(lvl, ie.getX(), ie.getY(), ie.getZ(), cp))
      extra -= k
    }
  }
  var i
  for (i = 0; i < nuevos.length; i++) ev.getDrops().add(nuevos[i])
}

global.lunaSangreXpFn = function (ev) {
  var ent = ev.getEntity()
  if (!LS_SRV || !ent.getTags().contains('luna_bonus_ok')) return
  ev.setDroppedExperience(Math.round(ev.getDroppedExperience() * lsVal('xp')))
}

// ---------- Fragmentos y Corazon de Luna ----------
function lsFrag() { return LS_SRV.persistentData.getCompound('luna_sangre_frag') }
function lsEntregar(pl, st) { if (!pl.getInventory().add(st)) pl.drop(st, false) }
// da hasta n fragmentos respetando el tope por jugador por luna; devuelve cuantos dio
function lsDarFragmentos(pl, n) {
  var nombre = String(pl.getGameProfile().getName()), c = lsFrag(), tiene = c.getInt(nombre), tope = lsVal('topefragmentos')
  var dar = Math.min(n, tope - tiene)
  if (dar <= 0) return 0
  var st = lsItem(LS_IDS.fragmento, dar)
  if (!st) return 0
  lsEntregar(pl, st)
  c.putInt(nombre, tiene + dar)
  LS_SRV.persistentData.put('luna_sangre_frag', c)
  pl.displayClientMessage(LS_TXT.literal('\u2726 +' + dar + ' Fragmento' + (dar > 1 ? 's' : '') + ' de Luna Roja (' + (tiene + dar) + '/' + tope + ')').withStyle(LS_FMT.RED), true)
  if (tiene + dar >= tope) lsAvisoGris(pl, '\u263e Juntaste los ' + tope + ' Fragmentos de Luna Roja de esta luna. Hasta la pr\u00f3xima.')
  return dar
}
// danio de jugadores reales al Heraldo (en memoria: si se recarga el script a mitad de la pelea, se reinicia la cuenta)
var LS_DANIO_H = {}
global.lunaSangreHurtFn = function (ev) {
  var ent = ev.getEntity()
  if (!LS_SRV || lsIdDe(ent) !== LS_IDS.heraldo) return
  var pl = lsAsesino(ev.getSource())
  if (!pl) return
  var u = String(ent.getStringUUID()), n = String(pl.getGameProfile().getName())
  if (!LS_DANIO_H[u]) LS_DANIO_H[u] = {}
  LS_DANIO_H[u][n] = (LS_DANIO_H[u][n] || 0) + Math.min(ev.getAmount(), ent.getHealth())
}
function lsHeraldoMuere(ent) {
  var u = String(ent.getStringUUID()), mapa = LS_DANIO_H[u] || {}, total = 0, k
  delete LS_DANIO_H[u]
  for (k in mapa) total += mapa[k]
  var lista = []
  for (k in mapa) if (total > 0 && mapa[k] / total >= 0.1) lista.push({ n: k, d: mapa[k] })
  lista.sort(function (a, b) { return b.d - a.d })
  var jugadores = []
  for (k = 0; k < lista.length; k++) { var p = LS_SRV.getPlayerList().getPlayerByName(lista[k].n); if (p) jugadores.push(p) }
  if (!jugadores.length) { lsTell(LS_SRV, { text: '\u263e El Heraldo de la Luna cay\u00f3, pero nadie reclam\u00f3 su botin.', color: 'gray', italic: true }); return }
  // Corazon de Luna: 1, al que mas danio le hizo (no cuenta para el tope de fragmentos)
  var cor = lsItem(LS_IDS.corazon, 1)
  if (cor) lsEntregar(jugadores[0], cor)
  // 4 a 6 fragmentos repartidos por turnos entre los que hicieron >= 10% del danio, respetando el tope de cada uno
  var quedan = 4 + Math.floor(Math.random() * 3), vuelta = 0
  while (quedan > 0 && vuelta < 20) {
    var dioAlguno = false
    for (k = 0; k < jugadores.length && quedan > 0; k++) { if (lsDarFragmentos(jugadores[k], 1) > 0) { quedan--; dioAlguno = true } }
    if (!dioAlguno) break
    vuelta++
  }
  LS_SRV.runCommandSilent('execute as @a at @s if dimension minecraft:overworld run playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 1 0.7')
  lsTell(LS_SRV, LS_BORDE)
  lsTell(LS_SRV, [{ text: ' \u263e ', color: 'red' }, { text: 'EL HERALDO DE LA LUNA HA CA\u00cdDO', color: 'dark_red', bold: true }])
  lsTell(LS_SRV, [{ text: ' \u2764 Coraz\u00f3n de Luna para ', color: 'gray' }, { text: String(jugadores[0].getGameProfile().getName()), color: 'light_purple', bold: true }, { text: ', que le hizo m\u00e1s da\u00f1o.', color: 'gray' }])
  lsTell(LS_SRV, LS_BORDE)
}

// ---------- murcielagos y Heraldo durante la luna ----------
function lsSpawnMob(lvl, tipo, x, y, z, bonus) {
  var m = tipo.create(lvl)
  if (!m) return null
  m.setPos(x, y, z)
  if (!lvl.noCollision(m, m.getBoundingBox())) return null
  m.finalizeSpawn(lvl, lvl.getCurrentDifficultyAt(m.blockPosition()), LS_SPAWNTYPE.EVENT, null, null)
  if (lsApto(m)) lsAplicar(m, true)
  if (bonus) m.addTag(LS_TAG_BONUS)
  lvl.addFreshEntityWithPassengers(m)
  return m
}
function lsLunaNum() { return LS_SRV.persistentData.getInt('luna_sangre_num') }
function lsMobsLuna(server, t) {
  var lvl = lsOver(server), tm = lsTipo(LS_IDS.murcielago), th = lsTipo(LS_IDS.heraldo)
  if (!tm && !th) return
  var it = server.getPlayerList().getPlayers().iterator(), afuera = []
  while (it.hasNext()) {
    var pl = it.next()
    if (!lsEsOverworld(lsLvl(pl)) || pl.isSpectator() || !lvl.canSeeSky(pl.blockPosition())) continue
    afuera.push(pl)
    if (!tm || Math.random() >= 0.025) continue   // ~1 grupo cada 40 s por jugador al aire libre
    var lista = lvl.getEntitiesOfClass(LS_MOB, pl.getBoundingBox().inflate(48)), n = 0, j
    for (j = 0; j < lista.size(); j++) if (lsIdDe(lista.get(j)) === LS_IDS.murcielago) n++
    var a = Math.random() * LS_DOS_PI, r = 14 + Math.random() * 8
    var bx = pl.getX() + Math.cos(a) * r, bz = pl.getZ() + Math.sin(a) * r
    var by = Math.max(pl.getY(), lvl.getHeight(LS_HM.MOTION_BLOCKING, Math.floor(bx), Math.floor(bz))) + 6 + Math.random() * 4
    var grupo = 2 + Math.floor(Math.random() * 2), g
    for (g = 0; g < grupo && n < 6; g++) { if (lsSpawnMob(lvl, tm, bx + Math.random() * 2 - 1, by, bz + Math.random() * 2 - 1, true)) n++ }
  }
  // Heraldo: 1 por luna, despues de la medianoche del juego, cerca de un jugador al azar en la superficie
  var pd = server.persistentData
  if (!th || !afuera.length || t < 18000 || t >= 22000 || pd.getInt('luna_sangre_heraldo') === lsLunaNum()) return
  var elegido = afuera[Math.floor(Math.random() * afuera.length)]
  var a2 = Math.random() * LS_DOS_PI, r2 = 12 + Math.random() * 4
  var hx = elegido.getX() + Math.cos(a2) * r2, hz = elegido.getZ() + Math.sin(a2) * r2
  var hy = lvl.getHeight(LS_HM.MOTION_BLOCKING_NO_LEAVES, Math.floor(hx), Math.floor(hz)) + 1.5
  var h = lsSpawnMob(lvl, th, hx, hy, hz, false)
  if (!h) return   // no entro: se reintenta en el proximo segundo
  h.addTag('luna_heraldo')
  pd.putInt('luna_sangre_heraldo', lsLunaNum())
  var quien = String(elegido.getGameProfile().getName())
  server.runCommandSilent('execute as @a at @s if dimension minecraft:overworld run playsound minecraft:entity.elder_guardian.curse master @s ~ ~ ~ 1 0.6')
  server.runCommandSilent('title @a times 10 70 20')
  server.runCommandSilent('title @a subtitle ' + JSON.stringify({ text: 'Descendi\u00f3 cerca de ' + quien + '\u2026', color: 'red', italic: true }))
  server.runCommandSilent('title @a title ' + JSON.stringify({ text: '\u263e EL HERALDO DE LA LUNA \u263d', color: 'dark_red', bold: true }))
  lsTell(server, [{ text: '\u263e ', color: 'dark_red' }, { text: 'El Heraldo de la Luna descendi\u00f3 cerca de ', color: 'red' }, { text: quien, color: 'gold', bold: true },
    { text: '. Quien m\u00e1s lo hiera se llevar\u00e1 su Coraz\u00f3n. Si nadie lo derrota antes del alba, se ir\u00e1 sin dejar nada.', color: 'gray', italic: true }])
  console.info('[luna-sangre] Heraldo cerca de ' + quien)
}

if (!global.lunaSangreHurtReg) {
  global.lunaSangreHurtReg = true
  LS_BUS.addListener(LS_PRIO.LOWEST, false, LS_EV_HURT, function (ev) { try { if (global.lunaSangreHurtFn) global.lunaSangreHurtFn(ev) } catch (x) { console.error('luna-sangre hurt: ' + x) } })
}

if (!global.lunaSangreReg) {
  global.lunaSangreReg = true
  LS_BUS.addListener(LS_PRIO.LOW, false, LS_EV_SPAWN, function (ev) { try { if (global.lunaSangreSpawnFn) global.lunaSangreSpawnFn(ev) } catch (x) { console.error('luna-sangre spawn: ' + x) } })
  // LOWEST: corre despues del -10% de drops-totem.js (LOW), asi se duplica lo que quedo
  LS_BUS.addListener(LS_PRIO.LOWEST, false, LS_EV_DROPS, function (ev) { try { if (global.lunaSangreDropsFn) global.lunaSangreDropsFn(ev) } catch (x) { console.error('luna-sangre drops: ' + x) } })
  LS_BUS.addListener(LS_PRIO.LOW, false, LS_EV_XP, function (ev) { try { if (global.lunaSangreXpFn) global.lunaSangreXpFn(ev) } catch (x) { console.error('luna-sangre xp: ' + x) } })
  console.info('[luna-sangre] listeners de Forge registrados')
}

// Flechas de esqueletos marcados: mismo multiplicador de danio
EntityEvents.spawned(function (e) {
  var ent = e.entity
  if (!(ent instanceof LS_ARROW) || ent.getTags().contains('luna_sangre_flecha')) return
  var duenio = ent.getOwner()
  if (!duenio || !duenio.getTags().contains(LS_TAG)) return
  ent.addTag('luna_sangre_flecha')
  ent.setBaseDamage(ent.getBaseDamage() * lsVal('danio'))
})

// ---------- cliente (cielo rojo) y musica ----------
// El cliente (kubejs-luna-cliente) tiñe cielo/niebla/luna al recibir 'bauti_luna'. Sin el mod de cliente no pasa nada.
var LS_MUSICA = 'kubejs:luna_sangre_musica', LS_MUSICA_MS = 170000   // el tema dura 160 s
var LS_MUSICA_ULT = 0
function lsMusica(server, quien) {
  server.runCommandSilent('execute as ' + quien + ' at @s if dimension minecraft:overworld run stopsound @s music')
  server.runCommandSilent('execute as ' + quien + ' at @s if dimension minecraft:overworld run playsound ' + LS_MUSICA + ' music @s ~ ~ ~ 10 1 1')
}
function lsClienteOn(server, pl) {
  try { pl.sendData('bauti_luna', { on: 1 }) } catch (x) { console.error('luna-sangre sendData: ' + x) }
  if (LS_MUSICA_ULT > 0) lsMusica(server, pl.getGameProfile().getName())
}
function lsClienteOff(server, pl) {
  try { pl.sendData('bauti_luna', { on: 0 }) } catch (x) { console.error('luna-sangre sendData: ' + x) }
  server.runCommandSilent('stopsound ' + pl.getGameProfile().getName() + ' music ' + LS_MUSICA)
}

// ---------- bossbar ----------
function lsBar() {
  if (!global.lunaSangreBar) {
    var b = new LS_BOSSEV(LS_TXT.literal('☾ LUNA DE SANGRE ☽').withStyle(LS_FMT.DARK_RED), LS_BARCOLOR.RED, LS_BAROVER.NOTCHED_10)
    b.setDarkenScreen(true)
    b.setCreateWorldFog(true)
    global.lunaSangreBar = b
  }
  return global.lunaSangreBar
}
function lsHudEnviar(pl, on, prog) {
  var n = String(pl.getGameProfile().getName())
  try { LS_HUD.enviar(pl, on, prog, on ? lsKills().getInt(n) : 0, on ? lsFrag().getInt(n) : 0, lsVal('topefragmentos'), on && LS_INICIO) } catch (x) { console.error('luna-sangre hud: ' + x) }
}
function lsBarSync(server, activa) {
  var b = lsBar()
  // jugadores con el HUD del mod: no ven la bossbar (ven la luna chica); se apagan aca
  var hk, hudFuera = []
  for (hk in LS_HUD_ON) {
    var ph = server.getPlayerList().getPlayerByName(hk)
    if (!ph) { hudFuera.push(hk); continue }
    if (!activa || !lsEsOverworld(lsLvl(ph))) { lsHudEnviar(ph, false, 0); lsClienteOff(server, ph); hudFuera.push(hk) }
  }
  for (hk = 0; hk < hudFuera.length; hk++) delete LS_HUD_ON[hudFuera[hk]]
  if (!activa) {
    if (!b.getPlayers().isEmpty()) {
      var it0 = b.getPlayers().iterator()
      while (it0.hasNext()) lsClienteOff(server, it0.next())
      b.removeAllPlayers()
    }
    b.setVisible(false)
    return
  }
  b.setVisible(true)
  var t = lsHoraJuego(server)
  var p = lsEsNoche(t) ? 1 - (t - LS_NOCHE_INI) / (LS_NOCHE_FIN - LS_NOCHE_INI) : 1
  b.setProgress(Math.max(0, Math.min(1, p)))
  var it = server.getPlayerList().getPlayers().iterator()
  while (it.hasNext()) {
    var pl = it.next()
    var dentro = b.getPlayers().contains(pl)
    if (lsConHud(pl)) {
      if (dentro) b.removePlayer(pl)
      if (!lsEsOverworld(lsLvl(pl))) continue
      var nom = String(pl.getGameProfile().getName())
      if (!LS_HUD_ON[nom]) { LS_HUD_ON[nom] = true; lsClienteOn(server, pl) }
      lsHudEnviar(pl, true, 1 - p)   // la luna chica se LLENA con la noche (la barra se vacia)
      continue
    }
    if (lsEsOverworld(lsLvl(pl))) { if (!dentro) { b.addPlayer(pl); lsClienteOn(server, pl) } }
    else if (dentro) { b.removePlayer(pl); lsClienteOff(server, pl) }
  }
}

// ---------- anuncios ----------
function lsTell(server, comp) { server.runCommandSilent('tellraw @a ' + JSON.stringify(comp)) }
var LS_BORDE = { text: '▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬', color: 'dark_red' }

function lsAnuncioInicio(server) {
  var itT = server.getPlayerList().getPlayers().iterator()
  while (itT.hasNext()) {
    var pt = itT.next()
    if (lsConHud(pt)) continue
    var nt = pt.getGameProfile().getName()
    server.runCommandSilent('title ' + nt + ' times 10 90 30')
    server.runCommandSilent('title ' + nt + ' subtitle ' + JSON.stringify({ text: 'Los muertos caminan más fuertes…', color: 'red', italic: true }))
    server.runCommandSilent('title ' + nt + ' title ' + JSON.stringify({ text: '☾ LUNA DE SANGRE ☽', color: 'dark_red', bold: true }))
  }
  server.runCommandSilent('execute as @a at @s if dimension minecraft:overworld run playsound minecraft:entity.wither.spawn master @s ~ ~ ~ 0.7 0.5')
  server.runCommandSilent('execute as @a at @s if dimension minecraft:overworld run playsound minecraft:ambient.cave master @s ~ ~ ~ 1 0.6')
  lsTell(server, LS_BORDE)
  lsTell(server, [{ text: '   ☾ ', color: 'red' }, { text: 'HA SALIDO LA LUNA DE SANGRE', color: 'dark_red', bold: true }, { text: ' ☽', color: 'red' }])
  lsTell(server, LS_BORDE)
  lsTell(server, { text: 'El cielo se tiñó de rojo sobre BautiLand. Hasta el amanecer, la noche no perdona:', color: 'gray', italic: true })
  lsTell(server, [{ text: ' ⚔ ', color: 'dark_red' }, { text: 'Los monstruos tienen ', color: 'gray' }, { text: 'x' + lsRed(lsVal('vida')) + ' de vida', color: 'red', bold: true }, { text: ' y pegan ', color: 'gray' }, { text: 'x' + lsRed(lsVal('danio')) + ' más fuerte', color: 'red', bold: true }, { text: '.', color: 'gray' }])
  lsTell(server, [{ text: ' ☠ ', color: 'dark_red' }, { text: 'Aparecen ', color: 'gray' }, { text: 'x' + lsRed(lsVal('spawn')) + ' monstruos', color: 'red', bold: true }, { text: ' en la oscuridad.', color: 'gray' }])
  lsTell(server, [{ text: ' ✦ ', color: 'gold' }, { text: 'Pero el botín vale la pena: ', color: 'gray' }, { text: 'drops x' + lsRed(lsVal('drops')), color: 'gold', bold: true }, { text: ' y ', color: 'gray' }, { text: 'XP x' + lsRed(lsVal('xp')), color: 'gold', bold: true }, { text: ' de las criaturas de la luna.', color: 'gray' }])
  lsTell(server, { text: 'Encerrate, o salí a cazar. Que la sangre corra a tu favor.', color: 'white', italic: true })
  lsTell(server, LS_BORDE)
}
function lsAnuncioFin(server) {
  server.runCommandSilent('execute as @a at @s if dimension minecraft:overworld run playsound minecraft:block.beacon.deactivate master @s ~ ~ ~ 1 0.6')
  lsTell(server, LS_BORDE)
  lsTell(server, [{ text: ' ☾ ', color: 'red' }, { text: 'La luna de sangre se retira… ', color: 'dark_red', bold: true }, { text: 'hasta la próxima noche.', color: 'gold', italic: true }])
  lsTell(server, { text: ' Las criaturas que sigan en pie conservan su fuerza. Cuidado al salir.', color: 'gray', italic: true })
  lsTell(server, LS_BORDE)
}
function lsAnuncioPrevio(server, cuanto) {
  server.runCommandSilent('execute as @a at @s if dimension minecraft:overworld run playsound minecraft:ambient.cave master @s ~ ~ ~ 1 0.5')
  lsTell(server, [{ text: '☾ ', color: 'dark_red' }, { text: 'El cielo se tiñe de rojo… ', color: 'red', italic: true }, { text: 'en ' + cuanto + ' sale la Luna de Sangre.', color: 'gold' }])
}

// ---------- horario: todas | primera | hora HH:MM ----------
var LS_DEF_HORARIO = 'todas', LS_DEF_HORA = '21:00'
function lsHorario() {
  var pd = LS_SRV.persistentData
  return pd.contains('luna_sangre_horario') ? String(pd.getString('luna_sangre_horario')) : LS_DEF_HORARIO
}
function lsHoraFija() {
  var pd = LS_SRV.persistentData
  return pd.contains('luna_sangre_hora') ? String(pd.getString('luna_sangre_hora')) : LS_DEF_HORA
}
function lsHorarioTxt() { var h = lsHorario(); return h === 'hora' ? 'hora ' + lsHoraFija() : h }
// minutos reales que faltan hoy para la hora fija (negativo = ya paso)
function lsMinFaltan() {
  var p = lsHoraFija().split(':'), d = lsUY()
  return (Number(p[0]) * 60 + Number(p[1])) - (d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60)
}
function lsTextoDomingo() {
  var h = lsHorario(), cuando
  if (h === 'todas') cuando = 'Cada noche de hoy'
  else if (h === 'primera') cuando = 'La primera noche de hoy'
  else cuando = 'Hoy a las ' + lsHoraFija() + ' (hora de Uruguay) cae la noche y'
  return [{ text: '☾ ', color: 'dark_red' }, { text: 'Hoy es DOMINGO DE LUNA DE SANGRE. ', color: 'red', bold: true }, { text: cuando + ' los monstruos salen más fuertes y el botín es doble. Preparate.', color: 'gold', italic: true }]
}

// ---------- ciclo ----------
function lsDespertar(server) {
  var it = server.getPlayerList().getPlayers().iterator()
  while (it.hasNext()) { var pl = it.next(); if (pl.isSleeping()) pl.stopSleeping() }
}
function lsActivar(server) {
  server.persistentData.putBoolean('luna_sangre_activa', true)
  server.persistentData.remove('luna_sangre_cuentas')   // tope de bonus por jugador: se reinicia cada luna
  LS_MUERTES = {}
  server.persistentData.remove('luna_sangre_frag')     // tope de fragmentos: se reinicia cada luna
  server.persistentData.remove('luna_sangre_kills')    // contador del HUD y del premio
  server.persistentData.remove('luna_sangre_kills_t')
  server.persistentData.putString('luna_sangre_luna_dom', lsEsDomingo() ? lsFecha() : '')   // cuenta para la Guadana del domingo?
  server.persistentData.putInt('luna_sangre_num', server.persistentData.getInt('luna_sangre_num') + 1)
  LS_MUSICA_ULT = 0
  lsDespertar(server)
  LS_INICIO = true      // el HUD del mod muestra el titulo gotico solo en este envio
  lsBarSync(server, true)
  LS_INICIO = false
  lsAnuncioInicio(server)
  console.info('[luna-sangre] EMPIEZA (horario ' + lsHorarioTxt() + ', override ' + lsModo() + ')')
}
// ---------- premio del domingo: 1 Guadana de Raiz en todo el server, al que mas mobs de la luna mato (kills validas)
// sumando todas las lunas de ese domingo UY. Se entrega cuando el domingo ya termino y no queda luna activa. Minimo premiominimo.
var LS_GUADANA = 'bautiarmas:guadana_raiz'
function lsRanking(server) {
  var c = server.persistentData.getCompound('luna_sangre_dom'), tc = server.persistentData.getCompound('luna_sangre_dom_t'), ks = c.getAllKeys().iterator(), l = []
  while (ks.hasNext()) { var k = String(ks.next()); l.push({ n: k, k: c.getInt(k), t: Number(tc.getLong(k)) }) }
  l.sort(function (a, b) { return b.k - a.k || a.t - b.t })   // empate: el que llego primero
  return l
}
function lsRevisarPremio(server) {
  var pd = server.persistentData, f = String(pd.getString('luna_sangre_dom_fecha'))
  if (!f || lsFecha() === f || lsActivaGuardada()) return
  try { lsPremio(server) } catch (x) { console.error('luna-sangre premio: ' + x) }
  pd.remove('luna_sangre_dom'); pd.remove('luna_sangre_dom_t'); pd.remove('luna_sangre_dom_fecha')
}
function lsPremio(server) {
  var pd = server.persistentData
  if (!lsItem(LS_GUADANA, 1)) { console.info('[luna-sangre] premio salteado: no esta bautiarmas'); return }
  var rk = lsRanking(server), mejor = rk.length ? rk[0].n : null, mk = rk.length ? rk[0].k : 0
  if (mejor === null || mk < lsVal('premiominimo')) { console.info('[luna-sangre] sin premio (mejor: ' + mk + ' kills)'); return }
  var pend = pd.getCompound('luna_sangre_guadana_pend')
  pend.putInt(mejor, pend.getInt(mejor) + 1)
  pd.put('luna_sangre_guadana_pend', pend)
  var pl = server.getPlayerList().getPlayerByName(mejor)
  if (pl) lsEntregarGuadanas(server, pl)
  server.runCommandSilent('execute as @a at @s run playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 1 1')
  lsTell(server, { text: '\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726', color: 'gold' })
  lsTell(server, [{ text: ' \u2620 CAZADOR DE LA LUNA: ', color: 'gold', bold: true }, { text: mejor, color: 'yellow', bold: true }])
  lsTell(server, [{ text: ' ' + mk + ' mobs de la luna este domingo. Se lleva la ', color: 'gold' }, { text: 'Guada\u00f1a de Ra\u00edz', color: 'red', bold: true }, { text: '.', color: 'gold' }])
  lsTell(server, { text: '\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726\u2726', color: 'gold' })
  console.info('[luna-sangre] premio: Guadana de Raiz para ' + mejor + ' (' + mk + ' kills)')
}
// entrega las guadanas pendientes (si esta offline se guardan; con el inventario lleno caen a sus pies)
function lsEntregarGuadanas(server, pl) {
  var pd = server.persistentData, pend = pd.getCompound('luna_sangre_guadana_pend'), n = String(pl.getGameProfile().getName())
  var cant = pend.getInt(n)
  if (cant <= 0) return
  var i
  for (i = 0; i < cant; i++) { var st = lsItem(LS_GUADANA, 1); if (st) lsEntregar(pl, st) }
  pend.remove(n)
  pd.put('luna_sangre_guadana_pend', pend)
  pl.displayClientMessage(LS_TXT.literal('\u2726 Recibiste la Guada\u00f1a de Ra\u00edz, premio de la Luna de Sangre.').withStyle(LS_FMT.GOLD), false)
}

function lsDesactivar(server, avisar) {
  server.persistentData.putBoolean('luna_sangre_activa', false)
  LS_COLA = []
  LS_MUSICA_ULT = 0
  lsBarSync(server, false)
  server.runCommandSilent('stopsound @a music ' + LS_MUSICA)
  if (avisar) lsAnuncioFin(server)
  console.info('[luna-sangre] TERMINA')
}
// pone de noche el Overworld (13000) sin perder el contador de dias
function lsHacerNoche(server) {
  var lvl = lsOver(server), dt = Number(lvl.getDayTime()), t = dt % 24000
  if (lsEsNoche(t)) return
  var base = dt - t
  if (t >= LS_NOCHE_FIN) base += 24000
  lvl.setDayTime(base + 13000)
}

function lsRevisar(server) {
  lsRevisarPremio(server)
  var t = lsHoraJuego(server)
  var noche = lsEsNoche(t)
  var pd = server.persistentData
  var fecha = lsFecha(), dom = lsEsDomingo(), horario = lsHorario()
  var hecha = String(pd.getString('luna_sangre_hecha')) === fecha   // ya hubo luna hoy (modos primera/hora)
  // amanecer: forzar/parar vuelven a automatico
  if (LS_ERA_NOCHE === 1 && !noche && lsModo() !== 'auto') lsSetModo('auto')
  LS_ERA_NOCHE = noche ? 1 : 0

  var esta = lsActivaGuardada(), debe = false, modo = lsModo()
  if (modo === 'forzar') debe = true
  else if (modo === 'parar') debe = false
  else if (esta) debe = noche   // la luna en curso dura hasta el amanecer (aunque pase la medianoche)
  else if (dom && horario === 'todas') debe = noche
  else if (dom && horario === 'primera') debe = noche && !hecha && t < LS_NOCHE_INI + 1200
  else if (dom && horario === 'hora' && !hecha && lsMinFaltan() <= 0) { lsHacerNoche(server); debe = true }

  if (debe && !esta) { if (dom && horario !== 'todas') pd.putString('luna_sangre_hecha', fecha); lsActivar(server) }
  else if (!debe && esta) lsDesactivar(server, true)
  else lsBarSync(server, esta)   // retoma tras /reload o reinicio, agrega jugadores nuevos
  if (lsActivaGuardada()) { try { lsMobsLuna(server, t) } catch (x) { console.error('luna-sangre mobs: ' + x) } }
  // musica: arranca con la luna y se repite cada ~3 min (tras /reload vuelve a empezar, sin superponerse)
  if (lsActivaGuardada() && Date.now() - LS_MUSICA_ULT > LS_MUSICA_MS) { LS_MUSICA_ULT = Date.now(); lsMusica(server, '@a') }

  var hay = server.getPlayerList().getPlayerCount() > 0
  if (dom && hay && String(pd.getString('luna_sangre_domingo')) !== fecha) {
    pd.putString('luna_sangre_domingo', fecha)
    lsTell(server, lsTextoDomingo())
  }
  // avisos previos
  if (modo !== 'auto' || !dom || esta || hecha) return
  if (horario === 'hora') {
    var f = lsMinFaltan()
    if (f > 0 && f <= 10 && String(pd.getString('luna_sangre_aviso10')) !== fecha) { pd.putString('luna_sangre_aviso10', fecha); if (f > 1) lsAnuncioPrevio(server, Math.ceil(f) + ' minutos') }
    if (f > 0 && f <= 1 && String(pd.getString('luna_sangre_aviso1')) !== fecha) { pd.putString('luna_sangre_aviso1', fecha); lsAnuncioPrevio(server, 'un minuto') }
  } else {
    var dia = Math.floor(Number(lsOver(server).getDayTime()) / 24000)
    if (t >= LS_NOCHE_INI - LS_AVISO_ANTES && t < LS_NOCHE_INI && Number(pd.getLong('luna_sangre_aviso_dia')) != dia + 1) {
      pd.putLong('luna_sangre_aviso_dia', dia + 1)
      lsAnuncioPrevio(server, 'un minuto')
    }
  }
}

// No se puede dormir (ni saltar la noche) mientras hay luna
global.lunaSangreCamaFn = function (ev) {
  if (!LS_SRV || !lsActivaGuardada()) return
  if (!lsEsOverworld(lsLvl(ev.getEntity()))) return
  ev.setResult(LS_BEDPROB.NOT_SAFE)
  ev.getEntity().displayClientMessage(LS_TXT.literal('☾ La Luna de Sangre no te deja dormir…').withStyle(LS_FMT.DARK_RED), true)
}
if (!global.lunaSangreCamaReg) {
  global.lunaSangreCamaReg = true
  LS_BUS.addListener(LS_PRIO.NORMAL, false, LS_EV_CAMA, function (ev) { try { if (global.lunaSangreCamaFn) global.lunaSangreCamaFn(ev) } catch (x) { console.error('luna-sangre cama: ' + x) } })
}

ServerEvents.tick(function (e) {
  LS_SRV = e.server
  try { lsSpawnExtras(e.server) } catch (x) { LS_COLA = []; console.error('luna-sangre extras: ' + x) }
  LS_TICK++
  if (LS_TICK % 20 !== 0) return
  try { lsRevisar(e.server) } catch (x) { console.error('luna-sangre tick: ' + x) }
})

PlayerEvents.loggedIn(function (e) {
  LS_SRV = e.server
  try { lsEntregarGuadanas(e.server, e.player) } catch (x) { console.error('luna-sangre guadana: ' + x) }
  if (!lsEsDomingo()) return
  e.server.runCommandSilent('tellraw ' + e.player.username + ' ' + JSON.stringify(lsTextoDomingo()))
})

// ---------- comandos ----------
function lsDecir(c, txt) { c.source.sendSystemMessage(LS_TXT.literal(txt)) }

function lsTextoFrag() {
  var c = lsFrag(), ks = c.getAllKeys().iterator(), partes = []
  while (ks.hasNext()) { var k = String(ks.next()); partes.push(k + ' ' + c.getInt(k) + '/' + lsVal('topefragmentos')) }
  return partes.length ? partes.join(', ') : 'nadie todavia'
}
function lsTextoCuentas() {
  var c = lsCuentas(), ks = c.getAllKeys().iterator(), partes = []
  while (ks.hasNext()) { var k = String(ks.next()); partes.push(k + ' ' + c.getInt(k) + '/' + lsVal('topebonus')) }
  return partes.length ? partes.join(', ') : 'nadie todavia'
}
function lsTextoRanking(server) {
  var f = String(server.persistentData.getString('luna_sangre_dom_fecha')), rk = lsRanking(server), partes = [], i
  if (!f || !rk.length) return 'sin kills todavia (minimo ' + lsVal('premiominimo') + ')'
  for (i = 0; i < rk.length && i < 5; i++) partes.push((i + 1) + '. ' + rk[i].n + ' ' + rk[i].k)
  return '[' + f + '] ' + partes.join(', ') + ' (minimo ' + lsVal('premiominimo') + ')'
}
function lsEstado(server) {
  LS_SRV = server
  var t = lsHoraJuego(server), d = lsUY()
  return '[Luna de Sangre] ' + (lsActivaGuardada() ? 'ACTIVA' : 'no activa') + ' | horario ' + lsHorarioTxt() + ' | override ' + lsModo() +
    ' | hoy en Uruguay: ' + LS_DIAS[d.getUTCDay()] + ' ' + lsHoraUY() + (lsEsDomingo() ? ' (domingo de luna)' : ' (no es domingo)') +
    ' | hora del juego ' + t + (lsEsNoche(t) ? ' (noche)' : ' (dia)') +
    ' | vida x' + lsRed(lsVal('vida')) + ', danio x' + lsRed(lsVal('danio')) + ', drops x' + lsRed(lsVal('drops')) +
    ', xp x' + lsRed(lsVal('xp')) + ', spawn x' + lsRed(lsVal('spawn')) + ', tope ' + lsVal('tope') + ' hostiles cerca, tope de bonus ' + lsVal('topebonus') + ' por jugador' +
    ' | bonus esta luna: ' + lsTextoCuentas() + ' | fragmentos esta luna: ' + lsTextoFrag() +
    ' | mod bautiluna: ' + (lsTipo(LS_IDS.heraldo) ? 'cargado' : 'NO cargado (sin mobs de la luna)') +
    ' | guadana del domingo: ' + lsTextoRanking(server) +
    ' | heraldo esta luna: ' + (LS_SRV.persistentData.getInt('luna_sangre_heraldo') === lsLunaNum() && lsLunaNum() > 0 ? 'ya salio' : 'todavia no')
}

// Luna Roja (item del mod bautiluna): el mod llama a "/lunasangre invocar <jugador>" y solo gasta el item si devuelve 1.
// Reglas: de noche, en el overworld, sin luna activa, y con espera GLOBAL de N noches del juego entre usos (/lunasangre esperaluna).
function lsInvocar(c, nombre) {
  var server = c.source.server
  LS_SRV = server
  var pd = server.persistentData, t = lsHoraJuego(server)
  var dia = Math.floor(Number(lsOver(server).getDayTime()) / 24000)
  if (lsActivaGuardada()) { lsDecir(c, '\u263e Ya hay una Luna de Sangre en el cielo.'); return 0 }
  if (!lsEsNoche(t)) { lsDecir(c, '\u263e La Luna Roja solo responde de noche.'); return 0 }
  if (pd.contains('luna_sangre_invocada_dia')) {
    var falta = lsVal('esperaluna') - (dia - pd.getLong('luna_sangre_invocada_dia'))
    if (falta > 0) { lsDecir(c, '\u263e La luna todav\u00eda no se recuper\u00f3. Faltan ' + falta + ' noche' + (falta > 1 ? 's' : '') + '.'); return 0 }
  }
  pd.putLong('luna_sangre_invocada_dia', dia)
  lsSetModo('forzar')
  lsRevisar(server)
  server.runCommandSilent('execute as @a at @s if dimension minecraft:overworld run playsound minecraft:entity.wither.spawn master @s ~ ~ ~ 0.8 0.5')
  lsTell(server, [{ text: '\u263e ', color: 'dark_red' }, { text: nombre, color: 'gold', bold: true }, { text: ' alz\u00f3 la Luna Roja. ', color: 'red' }, { text: 'Que la noche tenga piedad.', color: 'gray', italic: true }])
  console.info('[luna-sangre] Luna Roja invocada por ' + nombre)
  return 1
}

ServerEvents.commandRegistry(function (event) {
  var C = event.commands
  function setter(cual, min, max) {
    return C.literal(cual).then(C.argument('x', LS_DBL.doubleArg(min, max)).executes(function (c) {
      var server = c.source.server
      LS_SRV = server
      server.persistentData.putDouble('luna_sangre_' + cual, LS_DBL.getDouble(c, 'x'))
      var extra = ''
      if (cual === 'vida' || cual === 'danio') extra = ' Reaplicado a ' + lsReaplicarMarcados(server) + ' mobs de la luna ya vivos.'
      lsDecir(c, '[Luna de Sangre] ' + cual + ' x' + lsRed(lsVal(cual)) + ' (1 = normal).' + extra)
      return 1
    }))
  }
  function horarioSet(c, nombre, hora) {
    var server = c.source.server
    LS_SRV = server
    server.persistentData.putString('luna_sangre_horario', nombre)
    if (hora) server.persistentData.putString('luna_sangre_hora', hora)
    lsDecir(c, '[Luna de Sangre] Horario: ' + lsHorarioTxt() + (nombre === 'todas' ? ' (cada noche del domingo)' : nombre === 'primera' ? ' (solo la primera noche del domingo)' : ' (el domingo a esa hora de Uruguay se hace de noche y dura esa noche)'))
    return 1
  }
  function horario(nombre) { return C.literal(nombre).executes(function (c) { return horarioSet(c, nombre, null) }) }
  function modo(nombre, msg) {
    return C.literal(nombre).executes(function (c) {
      var server = c.source.server
      LS_SRV = server
      lsSetModo(nombre)
      lsRevisar(server)
      lsDecir(c, msg)
      return 1
    })
  }
  event.register(C.literal('lunasangre').requires(function (s) { return s.hasPermission(2) })
    .executes(function (c) { lsDecir(c, lsEstado(c.source.server)); return 1 })
    .then(C.literal('estado').executes(function (c) { lsDecir(c, lsEstado(c.source.server)); return 1 }))
    .then(modo('forzar', '[Luna de Sangre] Forzada: activa hasta el proximo amanecer (despues de una noche). /lunasangre auto para volver a lo normal.'))
    .then(modo('parar', '[Luna de Sangre] Parada hasta el proximo amanecer; despues vuelve a lo normal.'))
    .then(modo('auto', '[Luna de Sangre] Vuelve al horario normal (ver /lunasangre estado).'))
    .then(C.literal('modo')
      .then(horario('todas', null))
      .then(horario('primera', null))
      .then(C.literal('hora').then(C.argument('hhmm', LS_STR.greedyString()).executes(function (c) {
        var txt = String(LS_STR.getString(c, 'hhmm')).trim(), m = /^(\d{1,2}):(\d{2})$/.exec(txt)
        if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) { lsDecir(c, '[Luna de Sangre] Hora invalida, usa HH:MM (ej. 21:00)'); return 0 }
        return horarioSet(c, 'hora', (m[1].length < 2 ? '0' : '') + m[1] + ':' + m[2])
      }))))
    .then(setter('vida', 0.1, 20))
    .then(setter('danio', 0, 20))
    .then(setter('drops', 0, 10))
    .then(setter('xp', 0, 10))
    .then(setter('spawn', 1, 4))
    .then(C.literal('topefragmentos').then(C.argument('n', LS_INT.integer(0, 200)).executes(function (c) {
      LS_SRV = c.source.server
      c.source.server.persistentData.putDouble('luna_sangre_topefragmentos', LS_INT.getInteger(c, 'n'))
      lsDecir(c, '[Luna de Sangre] Tope de Fragmentos de Luna Roja por jugador por luna: ' + lsVal('topefragmentos'))
      return 1
    })))
    .then(setter('reemplazo', 0, 1))
    .then(setter('esperaluna', 0, 100))
    .then(setter('premiominimo', 0, 10000))
    .then(C.literal('invocar').then(C.argument('jugador', LS_STR.word()).executes(function (c) { return lsInvocar(c, String(LS_STR.getString(c, 'jugador'))) })))
    .then(C.literal('topebonus').then(C.argument('n', LS_INT.integer(0, 1000)).executes(function (c) {
      LS_SRV = c.source.server
      c.source.server.persistentData.putDouble('luna_sangre_topebonus', LS_INT.getInteger(c, 'n'))
      lsDecir(c, '[Luna de Sangre] Tope de mobs con bonus por jugador por luna: ' + lsVal('topebonus'))
      return 1
    })))
    .then(C.literal('tope').then(C.argument('n', LS_INT.integer(0, 300)).executes(function (c) {
      LS_SRV = c.source.server
      c.source.server.persistentData.putDouble('luna_sangre_tope', LS_INT.getInteger(c, 'n'))
      lsDecir(c, '[Luna de Sangre] Tope de hostiles cerca para spawns extra: ' + lsVal('tope'))
      return 1
    }))))
})

console.info('[luna-sangre] cargado: vida x' + LS_DEF.vida + ' danio x' + LS_DEF.danio + ' drops x' + LS_DEF.drops + ' xp x' + LS_DEF.xp + ' spawn x' + LS_DEF.spawn + ' (por defecto)')
