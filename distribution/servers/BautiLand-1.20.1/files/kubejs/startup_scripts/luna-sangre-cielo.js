// BautiLand: Luna de Sangre, efecto visual en el CLIENTE (solo Overworld, con fundido de ~4 s al entrar y salir).
//  - Niebla y horizonte rojo oscuro (ViewportEvent.ComputeFogColor) y niebla mas cerca (ViewportEvent.RenderFog).
//  - Luna roja: despues del cielo se multiplica de rojo el cuadrado de la luna (RenderLevelStageEvent AFTER_SKY),
//    asi la luna blanca vanilla queda roja sin cambiar la textura para las noches normales.
//  - Con shaders (Oculus) la luna roja se apaga sola (el shader dibuja su propio cielo) y la niebla roja se ve
//    solo en la parte que el shader toma del color de niebla vanilla (en BSL/Complementary, poco o nada).
//  - Con bautiluz 0.4.0 o mas nuevo (y sin shaders) el cielo, la luna y toda la noche roja los pinta el mod: aca solo se le
//    avisa cuanto va (Ambiente.roja) y se saltea la luna de este archivo, que caia en otro lado del cielo.
// Se entera de la luna por global.bautiLunaObjetivo (lo pone client_scripts/luna-sangre-cliente.js).
// Va en startup_scripts porque ForgeEvents.onEvent solo existe ahi: los cambios necesitan reiniciar el juego.
// Sin const/let dentro de bloques (Rhino). Si algo del dibujo falla, se desactiva solo y lo dice en el log.
if (Platform.isClientEnvironment()) {
  var LSC_MC = Java.loadClass('net.minecraft.client.Minecraft')
  var LSC_RS = Java.loadClass('com.mojang.blaze3d.systems.RenderSystem')
  var LSC_TESS = Java.loadClass('com.mojang.blaze3d.vertex.Tesselator')
  var LSC_VF = Java.loadClass('com.mojang.blaze3d.vertex.DefaultVertexFormat')
  var LSC_MODE = Java.loadClass('com.mojang.blaze3d.vertex.VertexFormat$Mode')
  var LSC_BU = Java.loadClass('com.mojang.blaze3d.vertex.BufferUploader')
  var LSC_GR = Java.loadClass('net.minecraft.client.renderer.GameRenderer')
  var LSC_SRC = Java.loadClass('com.mojang.blaze3d.platform.GlStateManager$SourceFactor')
  var LSC_DST = Java.loadClass('com.mojang.blaze3d.platform.GlStateManager$DestFactor')
  var LSC_AXIS = Java.loadClass('com.mojang.math.Axis')
  var LSC_STAGE = Java.loadClass('net.minecraftforge.client.event.RenderLevelStageEvent$Stage')
  var LSC_FOGMODE = Java.loadClass('net.minecraft.client.renderer.FogRenderer$FogMode')

  var LSC_ROJO = [0.42, 0.02, 0.03]   // color de niebla/horizonte a pleno
  var LSC_MEZCLA = 0.8                // cuanto pisa el rojo al color normal (0..1)
  var LSC_NIEBLA_LEJOS = 72           // distancia maxima de niebla con luna (bloques)
  var LSC_LUNA = [1.0, 0.16, 0.10]    // multiplicador de la luna (rojo sangre)
  var LSC_FUNDIDO_MS = 4000
  var LSC_k = 0, LSC_ult = 0, LSC_lunaOk = true

  var LSC_iris = null
  try { LSC_iris = Java.loadClass('net.irisshaders.iris.api.v0.IrisApi') } catch (x) { LSC_iris = null }
  var LSC_luz = null
  try { LSC_luz = Java.loadClass('uy.bautiland.luz.Ambiente'); LSC_luz.pintaLuna() } catch (x) { LSC_luz = null }   // version vieja o sin el mod
  var lscPropio = function () { return LSC_luz != null && LSC_luz.pintaLuna() }
  var LSC_NIEBLA_PROPIA = 150         // con el cielo de bautiluz, mas lejos: el rojo ya esta en todo

  var lscShaders = function () {
    if (!LSC_iris) return false
    try { return LSC_iris.getInstance().isShaderPackInUse() } catch (x) { return false }
  }
  var lscEnOverworld = function () {
    var lvl = LSC_MC.getInstance().level
    if (lvl == null) return false
    var d = lvl.dimension
    return String(typeof d == 'function' ? lvl.dimension().location() : d) === 'minecraft:overworld'
  }
  // avanza el fundido; devuelve la intensidad 0..1
  var lscK = function () {
    var ahora = Date.now(), dt = LSC_ult ? Math.min(250, ahora - LSC_ult) : 0
    LSC_ult = ahora
    if (LSC_MC.getInstance().level == null) global.bautiLunaObjetivo = 0   // se fue del server: apagar
    var obj = (global.bautiLunaObjetivo || 0) > 0 && lscEnOverworld() ? 1 : 0
    var paso = dt / LSC_FUNDIDO_MS
    if (LSC_k < obj) LSC_k = Math.min(obj, LSC_k + paso)
    else if (LSC_k > obj) LSC_k = Math.max(obj, LSC_k - paso)
    var curva = LSC_k * LSC_k * (3 - 2 * LSC_k)   // curva suave
    if (LSC_luz != null) LSC_luz.roja = curva
    return curva
  }

  ForgeEvents.onEvent('net.minecraftforge.client.event.ViewportEvent$ComputeFogColor', function (e) {
    var k = lscK()
    if (k <= 0 || lscPropio()) return   // el horizonte rojo ya lo pone bautiluz
    var m = k * LSC_MEZCLA
    e.setRed(e.getRed() * (1 - m) + LSC_ROJO[0] * m)
    e.setGreen(e.getGreen() * (1 - m) + LSC_ROJO[1] * m)
    e.setBlue(e.getBlue() * (1 - m) + LSC_ROJO[2] * m)
  })

  ForgeEvents.onEvent('net.minecraftforge.client.event.ViewportEvent$RenderFog', function (e) {
    if (LSC_k <= 0 || e.getMode() !== LSC_FOGMODE.FOG_TERRAIN) return
    var k = LSC_k * LSC_k * (3 - 2 * LSC_k)
    var lejos = e.getFarPlaneDistance()
    var tope = lscPropio() ? LSC_NIEBLA_PROPIA : LSC_NIEBLA_LEJOS
    if (lejos <= tope) return
    var nuevo = lejos + (tope - lejos) * k
    e.setFarPlaneDistance(nuevo)
    e.setNearPlaneDistance(Math.min(e.getNearPlaneDistance(), nuevo * 0.35))
    e.setCanceled(true)   // en Forge 1.20.1 hay que cancelar para que tome la nueva distancia
  })

  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderLevelStageEvent', function (e) {
    if (!LSC_lunaOk || LSC_k <= 0 || e.getStage() !== LSC_STAGE.AFTER_SKY) return
    if (lscShaders() || lscPropio()) return
    var lvl = LSC_MC.getInstance().level
    if (lvl == null) return
    var k = LSC_k * LSC_k * (3 - 2 * LSC_k)
    var ps = e.getPoseStack()
    ps.pushPose()
    try {
      // misma rotacion que usa el cielo vanilla para el sol y la luna
      ps.mulPose(LSC_AXIS.YP.rotationDegrees(-90))
      ps.mulPose(LSC_AXIS.XP.rotationDegrees(lvl.getTimeOfDay(e.getPartialTick()) * 360))
      var m = ps.last().pose(), s = 21
      var r = 1 + (LSC_LUNA[0] - 1) * k, g = 1 + (LSC_LUNA[1] - 1) * k, b = 1 + (LSC_LUNA[2] - 1) * k
      LSC_RS.enableBlend()
      LSC_RS.blendFunc(LSC_SRC.DST_COLOR, LSC_DST.ZERO)   // multiplica lo que ya hay (luna blanca -> roja)
      LSC_RS.depthMask(false)
      LSC_RS.setShader(function () { return LSC_GR.getPositionColorShader() })
      var bb = LSC_TESS.getInstance().getBuilder()
      bb.begin(LSC_MODE.QUADS, LSC_VF.POSITION_COLOR)
      bb.vertex(m, -s, -100, s).color(r, g, b, 1).endVertex()
      bb.vertex(m, s, -100, s).color(r, g, b, 1).endVertex()
      bb.vertex(m, s, -100, -s).color(r, g, b, 1).endVertex()
      bb.vertex(m, -s, -100, -s).color(r, g, b, 1).endVertex()
      LSC_BU.drawWithShader(bb.end())
    } catch (x) {
      LSC_lunaOk = false
      console.error('[luna-sangre-cielo] luna roja desactivada: ' + x)
    }
    LSC_RS.depthMask(true)
    LSC_RS.defaultBlendFunc()
    LSC_RS.disableBlend()
    ps.popPose()
  })
  console.info('[luna-sangre-cielo] listo (shaders: ' + (LSC_iris ? 'API de Oculus encontrada' : 'sin API de Oculus') + ')')
}
