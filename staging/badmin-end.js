// badmin-end.js  (20 dic, pedido de Nahuel)
// Todos los mobs que están en el End (vanilla y de mods) quedan x4 en todo menos velocidad:
// vida, daño cuerpo a cuerpo, armadura, dureza de armadura, resistencia al empuje,
// y también el daño a distancia o "raro" (balas de shulker, aliento/alas del dragón, flechas, etc).
// El x4 es TOTAL contra vanilla: descuenta el multiplicador global de badmin-todos si el mob ya lo tiene.
// Va por dimensión (no por tipo): un enderman del Overworld no cambia.
// Sin chat. Cambiar el multiplicador: /endfuerza <x>  (OP, 1..10; 1 = apagado). Ver: /endfuerza
// Comando nuevo -> necesita /reload completo la primera vez.

var BE_Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
var BE_Mod = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
var BE_Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
var BE_UUID = Java.loadClass('java.util.UUID')
var BE_Mob = Java.loadClass('net.minecraft.world.entity.Mob')
var BE_Player = Java.loadClass('net.minecraft.world.entity.player.Player')
var BE_Tamable = Java.loadClass('net.minecraft.world.entity.TamableAnimal')
var BE_Arrow = Java.loadClass('net.minecraft.world.entity.projectile.AbstractArrow')


// Rhino: DamageSource.getEntity() a veces no está visible; KubeJS da .actual / .immediate
function bautiSrcAutor(s) {
  try { return s.getEntity() } catch (e) {}
  try { return s.actual } catch (e2) {}
  return null
}
function bautiSrcDirecto(s) {
  try { return s.getDirectEntity() } catch (e) {}
  try { return s.immediate } catch (e2) {}
  return null
}

function beDimLvl(lvl) { var d = lvl.dimension; return String(typeof d == 'function' ? lvl.dimension().location() : d) }
var BE_DIM = 'minecraft:the_end'
// mobs que ponen su propia fuerza (su mod ya los deja en x8): ni este x4 ni el global de badmin-todos
var BE_SALTEAR = { 'bautiinfernal:enderman_infernal': true }
var BE_TAG = 'bauti_end4'
// modificadores de badmin-todos (para descontarlos)
var BE_TODOS_VIDA = BE_UUID.fromString('b4a71a11-0000-4000-8000-00000000ad11')
var BE_TODOS_DANIO = BE_UUID.fromString('b4a71a11-0000-4000-8000-00000000ad12')
// los nuestros
var BE_ATRS = [
  { id: 'vida',   uuid: BE_UUID.fromString('b4a71a11-0000-4000-8000-0000000e4d01'), todos: BE_TODOS_VIDA },
  { id: 'danio',  uuid: BE_UUID.fromString('b4a71a11-0000-4000-8000-0000000e4d02'), todos: BE_TODOS_DANIO },
  { id: 'armor',  uuid: BE_UUID.fromString('b4a71a11-0000-4000-8000-0000000e4d03'), todos: null },
  { id: 'tough',  uuid: BE_UUID.fromString('b4a71a11-0000-4000-8000-0000000e4d04'), todos: null },
  { id: 'kbres',  uuid: BE_UUID.fromString('b4a71a11-0000-4000-8000-0000000e4d05'), todos: null }
]

function beAtributo(id) {
  if (id == 'vida') return BE_Attr.MAX_HEALTH
  if (id == 'danio') return BE_Attr.ATTACK_DAMAGE
  if (id == 'armor') return BE_Attr.ARMOR
  if (id == 'tough') return BE_Attr.ARMOR_TOUGHNESS
  return BE_Attr.KNOCKBACK_RESISTANCE
}

function beMult(server) {
  try {
    var v = server.persistentData.getDouble('badmin_end_mult')
    if (v && v > 0) return v
  } catch (e) {}
  return 4
}

function beGlobal(cual) {
  try { if (typeof btVal == 'function') { var v = Number(btVal(cual)); if (v > 0) return v } } catch (e) {}
  return 1
}

function beId(ent) {
  try { var x = ent.getEncodeId(); if (x) return String(x) } catch (e) {}
  return String(ent.getType())
}

function beEnEnd(ent) {
  try { var l = ent.level; if (typeof l == 'function') l = ent.level(); return beDimLvl(l) == BE_DIM } catch (e) {}
  return false
}

function beSirve(ent) {
  if (!(ent instanceof BE_Mob)) return false
  if (ent instanceof BE_Player) return false
  if (ent instanceof BE_Tamable && ent.isTame()) return false
  var id = beId(ent)
  if (id == 'bauticasino:npc') return false
  if (BE_SALTEAR[id]) return false
  var tags = ent.getTags()
  if (tags.contains('bauti_protegido') || tags.contains('bauti_npc') || tags.contains('bauti_fijo')) return false
  // jefes de evento de bautiadmin (los saltea igual que badmin-todos)
  var it = tags.iterator()
  while (it.hasNext()) { if (String(it.next()).indexOf('bautiadmin_evento:') === 0) return false }
  return true
}

// pone/actualiza los modificadores; devuelve true si cambió algo
function beAplicar(ent, mult) {
  var cambio = false
  var vidaAttr = ent.getAttribute(BE_Attr.MAX_HEALTH)
  var ratio = 1
  if (vidaAttr) { ratio = ent.getHealth() / Math.max(1, ent.getMaxHealth()) }
  for (var i = 0; i < BE_ATRS.length; i++) {
    var a = BE_ATRS[i]
    var inst = ent.getAttribute(beAtributo(a.id))
    if (!inst) continue
    var f = mult
    if (a.todos && inst.getModifier(a.todos)) f = mult / beGlobal(a.id)
    var monto = f - 1
    var viejo = inst.getModifier(a.uuid)
    if (viejo && Math.abs(viejo.getAmount() - monto) < 0.0001) continue
    if (viejo) inst.removeModifier(a.uuid)
    if (Math.abs(monto) > 0.0001) inst.addPermanentModifier(new BE_Mod(a.uuid, 'bauti_end', monto, BE_Op.MULTIPLY_TOTAL))
    cambio = true
  }
  if (cambio && vidaAttr) ent.setHealth(Math.max(1, ratio * ent.getMaxHealth()))
  if (mult > 1.0001) ent.addTag(BE_TAG); else ent.removeTag(BE_TAG)
  return cambio
}

// mob que salió del End: le sacamos lo nuestro
function beQuitar(ent) {
  var vidaAttr = ent.getAttribute(BE_Attr.MAX_HEALTH)
  var ratio = vidaAttr ? ent.getHealth() / Math.max(1, ent.getMaxHealth()) : 1
  for (var i = 0; i < BE_ATRS.length; i++) {
    var inst = ent.getAttribute(beAtributo(BE_ATRS[i].id))
    if (inst && inst.getModifier(BE_ATRS[i].uuid)) inst.removeModifier(BE_ATRS[i].uuid)
  }
  if (vidaAttr) ent.setHealth(Math.max(1, ratio * ent.getMaxHealth()))
  ent.removeTag(BE_TAG)
}

// a los de BE_SALTEAR les sacamos también los modificadores de badmin-todos (vida/daño), en cualquier dimensión
function beLimpiarTodos(ent) {
  var vidaAttr = ent.getAttribute(BE_Attr.MAX_HEALTH)
  var ratio = vidaAttr ? ent.getHealth() / Math.max(1, ent.getMaxHealth()) : 1
  var cambio = false
  var lista = [[BE_Attr.MAX_HEALTH, BE_TODOS_VIDA], [BE_Attr.ATTACK_DAMAGE, BE_TODOS_DANIO]]
  for (var i = 0; i < lista.length; i++) {
    var inst = ent.getAttribute(lista[i][0])
    if (inst && inst.getModifier(lista[i][1])) { inst.removeModifier(lista[i][1]); cambio = true }
  }
  for (var j = 0; j < BE_ATRS.length; j++) {
    var inst2 = ent.getAttribute(beAtributo(BE_ATRS[j].id))
    if (inst2 && inst2.getModifier(BE_ATRS[j].uuid)) { inst2.removeModifier(BE_ATRS[j].uuid); cambio = true }
  }
  if (cambio && vidaAttr) ent.setHealth(Math.max(1, ratio * ent.getMaxHealth()))
  ent.removeTag(BE_TAG)
}

EntityEvents.spawned(function (e) {
  var ent = e.entity
  if (BE_SALTEAR[beId(ent)]) {
    e.server.scheduleInTicks(1, function () { try { if (ent.isAlive()) beLimpiarTodos(ent) } catch (x) {} })
    return
  }
  if (!beEnEnd(ent) || !beSirve(ent)) return
  // un tick después, así badmin-todos ya puso lo suyo y lo descontamos bien
  e.server.scheduleInTicks(1, function () {
    try { if (ent.isAlive() && beEnEnd(ent)) beAplicar(ent, beMult(e.server)) } catch (x) { console.warn('[badmin-end] ' + x) }
  })
})

// repaso cada 10 s: mobs cargados de disco, cambios de multiplicador, mobs que se fueron del End
ServerEvents.tick(function (e) {
  var server = e.server
  if (server.getTickCount() % 200 != 0) return
  try {
    var mult = beMult(server)
    var it = server.getAllLevels().iterator()
    while (it.hasNext()) {
      var lvl = it.next()
      var enEnd = beDimLvl(lvl) == BE_DIM
      var ents = lvl.getAllEntities().iterator()
      while (ents.hasNext()) {
        var ent = ents.next()
        if (!(ent instanceof BE_Mob)) continue
        if (BE_SALTEAR[beId(ent)]) { beLimpiarTodos(ent); continue }
        if (enEnd) { if (beSirve(ent)) beAplicar(ent, mult) }
        else if (ent.getTags().contains(BE_TAG)) beQuitar(ent)
      }
    }
  } catch (x) { console.warn('[badmin-end] repaso: ' + x) }
})

// daño que no pasa por el atributo de ataque (proyectiles, dragón, etc)
global.bautiEndDanio = function (ev) {
  try {
    var src = ev.getSource()
    var autor = bautiSrcAutor(src)
    if (!autor || !(autor instanceof BE_Mob)) return
    if (!autor.getTags().contains(BE_TAG)) return
    var directo = bautiSrcDirecto(src)
    var tieneAtaque = autor.getAttribute(BE_Attr.ATTACK_DAMAGE) != null
    if (directo == autor && tieneAtaque) return // cuerpo a cuerpo: ya lo cubre el atributo
    var mult = beMult(autor.getServer())
    var f = mult
    if (directo instanceof BE_Arrow) f = mult / beGlobal('danio') // badmin-todos ya escala flechas
    if (f > 1.0001) ev.setAmount(ev.getAmount() * f)
  } catch (x) { console.warn('[badmin-end] daño: ' + x) }
}
if (!global.bautiEndDanioReg) {
  global.bautiEndDanioReg = true
  var BE_Bus = Java.loadClass('net.minecraftforge.common.MinecraftForge').EVENT_BUS
  var BE_Prio = Java.loadClass('net.minecraftforge.eventbus.api.EventPriority')
  var BE_Hurt = Java.loadClass('net.minecraftforge.event.entity.living.LivingHurtEvent')
  BE_Bus.addListener(BE_Prio.LOW, false, BE_Hurt, function (ev) { if (global.bautiEndDanio) global.bautiEndDanio(ev) })
}

ServerEvents.commandRegistry(function (e) {
  var C = e.commands
  var A = e.arguments
  e.register(C.literal('endfuerza').requires(function (s) { return s.hasPermission(2) })
    .executes(function (c) {
      c.source.sendSuccess(Text.of('Mobs del End: x' + beMult(c.source.server) + ' (todo menos velocidad)'), false)
      return 1
    })
    .then(C.argument('x', A.FLOAT.create(e)).executes(function (c) {
      var v = Number(A.FLOAT.getResult(c, 'x'))
      if (!(v >= 1 && v <= 10)) { c.source.sendFailure(Text.of('Entre 1 y 10')); return 0 }
      c.source.server.persistentData.putDouble('badmin_end_mult', v)
      c.source.sendSuccess(Text.of('Mobs del End: x' + v + ' (se aplica en 10 s)'), false)
      return 1
    })))
})
