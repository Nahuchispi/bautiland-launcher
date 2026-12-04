// BautiLand: ajuste de vida/danio de mobs. Vacio a proposito: lo va a manejar Nahuel desde el panel de admin.
// Formato: 'mod:mob': { vida: -0.5, danio: -0.4 }  (multiplicador extra; -0.5 = la mitad)
const JEFE_AJUSTE = {}
const JA_Attr = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const JA_Mod = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const JA_Op = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const JA_UUID = Java.loadClass('java.util.UUID')
const JA_VIDA = JA_UUID.fromString('b4a71a11-0000-4000-8000-0000000b0551')
const JA_DANIO = JA_UUID.fromString('b4a71a11-0000-4000-8000-0000000b0552')

function jaPoner(ent, attr, uuid, valor, nombre) {
  const inst = ent.getAttribute(attr); if (!inst) return false
  const m = inst.getModifier(uuid)
  if (m && m.getAmount() == valor) return false
  if (!m && valor == 0) return false
  if (m) inst.removeModifier(uuid)
  if (valor != 0) inst.addPermanentModifier(new JA_Mod(uuid, nombre, valor, JA_Op.MULTIPLY_TOTAL))
  return true
}

EntityEvents.spawned(e => {
  const ent = e.entity; if (!ent.isLiving() || ent.isPlayer()) return
  const a = JEFE_AJUSTE[String(ent.type)] || {}
  if (jaPoner(ent, JA_Attr.MAX_HEALTH, JA_VIDA, a.vida || 0, 'bautiland_vida')) ent.setHealth(ent.getMaxHealth())
  jaPoner(ent, JA_Attr.ATTACK_DAMAGE, JA_DANIO, a.danio || 0, 'bautiland_danio')
})
