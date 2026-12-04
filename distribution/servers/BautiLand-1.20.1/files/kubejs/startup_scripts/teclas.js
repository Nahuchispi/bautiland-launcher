// Tecla "Ventana del Sistema" (J). El cliente la lee en client_scripts/teclas.js y avisa al server.
// Ojo: los scripts comparten nombres; no usar const/let con nombres comunes aca.
if (Platform.isClientEnvironment()) {
  global.bautiTeclaSistema = new (Java.loadClass('net.minecraft.client.KeyMapping'))('Ventana del Sistema', 74, 'BautiLand')
  ForgeModEvents.onEvent('net.minecraftforge.client.event.RegisterKeyMappingsEvent', e => e.register(global.bautiTeclaSistema))
}
