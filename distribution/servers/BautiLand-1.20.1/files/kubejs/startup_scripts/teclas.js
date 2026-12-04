// Tecla "Ventana del Sistema" (J). El cliente la lee en client_scripts/teclas.js y avisa al server.
if (Platform.isClientEnvironment()) {
  const KeyMapping = Java.loadClass('net.minecraft.client.KeyMapping')
  global.bautiTeclaSistema = new KeyMapping('Ventana del Sistema', 74, 'BautiLand')
  ForgeModEvents.onEvent('net.minecraftforge.client.event.RegisterKeyMappingsEvent', e => e.register(global.bautiTeclaSistema))
}
