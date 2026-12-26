// BautiLand: NPCs protegidos (aldeanos de la feria, casino, Valdren, guarida).
// Cualquier entidad con el tag "bauti_protegido" (o del tipo bauticasino:npc):
//  - no recibe daño de NADA (golpes, flechas, lava, explosiones, /kill, /damage, vacío),
//  - no se convierte (rayo -> bruja, zombi -> aldeano zombi),
//  - no se puede levantar con Carry On.
// Quien pone el tag: server_scripts/npc-protegidos.js (automático + /protegido).
// Para borrar uno: OP en creativo, agachado, le pega (igual que NpcBauti), o /protegido desmarcar y despues /kill.

var BP_TAG = 'bauti_protegido';

global.bautiProtegido = function (ent) {
  if (ent == null) return false;
  try {
    if (ent.getTags().contains(BP_TAG)) return true;
    return (ent.getEncodeId() ? String(ent.getEncodeId()) : String(ent.getType())) == 'bauticasino:npc';
  } catch (err) { return false; }
};

function bpOpBorrando(src) {
  // en este Rhino DamageSource no expone getEntity(): usar .actual (autor del daño)
  var p = null;
  try { p = src == null ? null : src.actual; } catch (err) { p = null; }
  return p != null && p.isPlayer() && p.isCreative() && p.isShiftKeyDown() && p.hasPermissions(2);
}

// Daño: LivingAttackEvent corre al principio de hurt(), también para /kill (genericKill).
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingAttackEvent', function (e) {
  var ent = e.getEntity();
  if (!global.bautiProtegido(ent)) return;
  if (bpOpBorrando(e.getSource())) { ent.discard(); }
  e.setCanceled(true);
});

// Red de seguridad: si algún mod baja la vida igual, no se muere.
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingDeathEvent', function (e) {
  var ent = e.getEntity();
  if (!global.bautiProtegido(ent)) return;
  e.setCanceled(true);
  ent.setHealth(ent.getMaxHealth());
});

// Rayo -> bruja, etc.
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingConversionEvent$Pre', function (e) {
  if (global.bautiProtegido(e.getEntity())) e.setCanceled(true);
});

// Carry On 2.1.2.7: evento propio que se puede cancelar antes de levantar la entidad.
try {
  ForgeEvents.onEvent('tschipp.carryon.events.EntityPickupEvent', function (e) {
    if (global.bautiProtegido(e.target)) e.setCanceled(true);
  });
} catch (err) {
  console.warn('[npc-protegidos] Carry On no está, se salta el bloqueo: ' + err);
}
