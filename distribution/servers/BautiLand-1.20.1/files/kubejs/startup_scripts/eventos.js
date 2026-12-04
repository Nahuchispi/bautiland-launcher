// Puente de eventos Forge -> server_scripts (El Sistema)
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.BabyEntitySpawnEvent', ev => {
  const pl = ev.getCausedByPlayer()
  if (pl && global.bautiCriar) global.bautiCriar(pl)
})
ForgeEvents.onEvent('net.minecraftforge.event.entity.player.ItemFishedEvent', ev => { if (global.bautiPescar) global.bautiPescar(ev.getEntity()) })
