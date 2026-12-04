// BautiLand: preset de teclas sin choques (se aplica UNA vez por version del preset; despues cada uno cambia lo que quiera)
// y tecla J -> Ventana del Sistema.
const PRESET_VERSION = 3
const PRESET = {
  // Shaders: a teclas escondidas del teclado numerico (o desde Opciones > Video > Shaders)
  'iris.keybind.reload': 'key.keyboard.keypad.7',
  'iris.keybind.toggleShaders': 'key.keyboard.keypad.8',
  'iris.keybind.shaderPackSelection': 'key.keyboard.keypad.9',
  // Chat de voz
  'key.voice_chat': 'key.keyboard.v',
  'key.mute_microphone': 'key.keyboard.n',
  'key.disable_voice_chat': 'key.keyboard.unknown',
  'key.voice_chat_group': 'key.keyboard.unknown',
  'key.hide_icons': 'key.keyboard.unknown',
  // Armas (TaCZ): disparo/apuntar con mouse, R recargar, G modo, C agacharse, Z accesorios
  'key.tacz.melee.desc': 'key.mouse.4',
  'key.tacz.zoom.desc': 'key.mouse.5',
  'key.tacz.inspect.desc': 'key.keyboard.i',
  // Cataclysm (habilidades de armadura)
  'key.cataclysm.ability': 'key.keyboard.x',
  'key.cataclysm.helmet_ability': 'key.keyboard.h',
  'key.cataclysm.chestplate_ability': 'key.keyboard.y',
  'key.cataclysm.boots_ability': 'key.keyboard.comma',
  // Cosas que casi nadie usa: sin tecla (se abren desde el inventario o el menu)
  'key.saveToolbarActivator': 'key.keyboard.unknown',
  'key.loadToolbarActivator': 'key.keyboard.unknown',
  'key.sophisticatedbackpacks.inventory_interaction': 'key.keyboard.unknown',
  'key.sophisticatedbackpacks.toggle_upgrade_1': 'key.keyboard.unknown',
  'key.sophisticatedbackpacks.toggle_upgrade_2': 'key.keyboard.unknown',
  'key.curios.open.desc': 'key.keyboard.unknown',
  'key.corpse.death_history': 'key.keyboard.unknown',
  'supplementaries.keybind.quiver': 'key.keyboard.unknown',
  'gui.xaero_new_waypoint': 'key.keyboard.unknown',
  'gui.xaero_minimap_settings': 'key.keyboard.unknown',
  'gui.xaero_open_settings': 'key.keyboard.unknown',
  'gui.xaero_enlarge_map': 'key.keyboard.unknown',
  // Emotes en el punto
  'key.emotecraft.fastchoose': 'key.keyboard.period',
  // Chat en T (TaCZ tenia Alt+T para su menu y se pisaba)
  'key.chat': 'key.keyboard.t',
  'key.tacz.open_config.desc': 'key.keyboard.unknown',
  // Ventana del Sistema
  'Ventana del Sistema': 'key.keyboard.j',
}

let bautiPresetHecho = false
function bautiAplicarPreset() {
  bautiPresetHecho = true
  let f = null
  try { f = JsonIO.read('local/kubejs/bauti-teclas.json') } catch (err) { }
  if (f && f.v >= PRESET_VERSION) return false
  const IC = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')
  const KM = Java.loadClass('net.minecraft.client.KeyMapping')
  const KMod = Java.loadClass('net.minecraftforge.client.settings.KeyModifier')
  let n = 0, val = null, partes = null, maps = Client.options.keyMappings
  for (let i = 0; i < maps.length; i++) {
    val = PRESET[String(maps[i].getName())]
    if (val === undefined) continue
    partes = val.split(':')
    maps[i].setKeyModifierAndCode(KMod.valueOf(partes.length > 1 ? partes[1] : 'NONE'), IC.getKey(partes[0]))
    n++
  }
  KM.resetMapping()
  Client.options.save()
  JsonIO.write('local/kubejs/bauti-teclas.json', { v: PRESET_VERSION })
  console.info(`[BautiLand] preset de teclas v${PRESET_VERSION} aplicado (${n} teclas)`)
  return true
}

ClientEvents.loggedIn(e => {
  if (!bautiPresetHecho && bautiAplicarPreset())
    e.player.tell(Text.of('[BautiLand] Teclas ordenadas: J = Sistema, T = chat, shaders en el teclado numérico (7/8/9).').color(0x4fc3f7))
})

ClientEvents.tick(e => {
  const k = global.bautiTeclaSistema
  if (!k || !Client.player) return
  while (k.consumeClick()) Client.player.sendData('bauti_sistema', {})
})

// Pantalla y avisos del Sistema (mod bautisistema)
NetworkEvents.dataReceived('bauti_sistema_ui', e => {
  try { Java.loadClass('uy.bautiland.sistema.SistemaScreen').open(e.data.getString('json')) }
  catch (err) { console.error('[BautiLand] sin pantalla del Sistema: ' + err) }
})
NetworkEvents.dataReceived('bauti_sistema_toast', e => {
  try { Java.loadClass('uy.bautiland.sistema.SistemaToast').show(e.data.getString('t'), e.data.getString('l'), e.data.getInt('s')) }
  catch (err) { if (Client.player) Client.player.tell(Text.of(e.data.getString('t') + ' ' + e.data.getString('l').replace(/\n/g, ' · '))) }
})