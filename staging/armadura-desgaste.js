// armadura-desgaste.js  (20 dic, pedido de Nahuel)
// Los golpes de mobs (cuerpo a cuerpo, flechas, explosiones de creeper, etc) gastan 30% menos
// la armadura de los jugadores, en todas las dimensiones. El daño a la vida no cambia.
// Cómo: antes de que se gaste la armadura (LivingHurtEvent, al final) anotamos el desgaste de cada pieza;
// después (LivingDamageEvent) devolvemos el 30% de lo que se gastó. Con golpes chicos (1 punto)
// se devuelve con 30% de probabilidad, así en promedio queda exacto. Sin chat.

var AD_Mob = Java.loadClass('net.minecraft.world.entity.Mob')
var AD_Player = Java.loadClass('net.minecraft.world.entity.player.Player')
var AD_Slot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
var AD_SLOTS = [AD_Slot.FEET, AD_Slot.LEGS, AD_Slot.CHEST, AD_Slot.HEAD]
var AD_MENOS = 0.30

global.bautiArmaduraAntes = {}

function adDeMob(src) {
  try { var a = (typeof bautiSrcAutor == 'function') ? bautiSrcAutor(src) : src.actual; return a != null && (a instanceof AD_Mob) } catch (e) { return false }
}

global.bautiArmaduraHurt = function (ev) {
  try {
    var p = ev.getEntity()
    if (!(p instanceof AD_Player)) return
    var key = String(p.getStringUUID())
    if (!adDeMob(ev.getSource())) { delete global.bautiArmaduraAntes[key]; return }
    var snap = []
    for (var i = 0; i < 4; i++) {
      var st = p.getItemBySlot(AD_SLOTS[i])
      snap.push(st.isEmpty() || !st.isDamageableItem() ? null : { st: st, d: st.getDamageValue() })
    }
    global.bautiArmaduraAntes[key] = snap
  } catch (x) { console.warn('[armadura-desgaste] antes: ' + x) }
}

global.bautiArmaduraDamage = function (ev) {
  try {
    var p = ev.getEntity()
    if (!(p instanceof AD_Player)) return
    var key = String(p.getStringUUID())
    var snap = global.bautiArmaduraAntes[key]
    delete global.bautiArmaduraAntes[key]
    if (!snap) return
    for (var i = 0; i < 4; i++) {
      var s = snap[i]
      if (!s) continue
      var st = p.getItemBySlot(AD_SLOTS[i])
      if (st.isEmpty() || !st.equals(s.st)) continue // se rompió o la cambió
      var gasto = st.getDamageValue() - s.d
      if (gasto <= 0) continue
      var exacto = gasto * AD_MENOS
      var vuelve = Math.floor(exacto)
      if (Math.random() < exacto - vuelve) vuelve++
      if (vuelve > 0) st.setDamageValue(Math.max(0, st.getDamageValue() - vuelve))
    }
  } catch (x) { console.warn('[armadura-desgaste] despues: ' + x) }
}

if (!global.bautiArmaduraReg) {
  global.bautiArmaduraReg = true
  var AD_Bus = Java.loadClass('net.minecraftforge.common.MinecraftForge').EVENT_BUS
  var AD_Prio = Java.loadClass('net.minecraftforge.eventbus.api.EventPriority')
  var AD_Hurt = Java.loadClass('net.minecraftforge.event.entity.living.LivingHurtEvent')
  var AD_Dmg = Java.loadClass('net.minecraftforge.event.entity.living.LivingDamageEvent')
  AD_Bus.addListener(AD_Prio.LOWEST, false, AD_Hurt, function (ev) { if (global.bautiArmaduraHurt) global.bautiArmaduraHurt(ev) })
  AD_Bus.addListener(AD_Prio.LOWEST, true, AD_Dmg, function (ev) { if (global.bautiArmaduraDamage) global.bautiArmaduraDamage(ev) })
}
