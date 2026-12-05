// Sellos del End + Puerta del End (unica, sobre el portal de la unica fortaleza).
// 4 sellos globales: overworld, nether, luz (Everbright), oscuridad (Everdawn). Cada jefe custom enciende el suyo
// con global.bautiEncenderSello(server, 'overworld'). Con los 4 se abre la puerta y el End para todos.
// OP: /sellos | /sellos encender|apagar <sello> | /sellos registrar <sello> <x y z> | /sellos panel <x1 y1 z1 x2 y2 z2>
var SELLOS = ['overworld', 'nether', 'luz', 'oscuridad']

var bautiSelloBloque = (server, s, encendido) => {
  var pos = server.persistentData.getString('bauti_pos_' + s)
  if (!pos) return
  server.runCommandSilent('execute in minecraft:overworld run setblock ' + pos + ' kubejs:sello_' + s + (encendido ? '_encendido' : ''))
  if (encendido) {
    server.runCommandSilent('execute in minecraft:overworld positioned ' + pos + ' run particle minecraft:end_rod ~0.5 ~0.5 ~0.5 0.6 0.6 0.6 0.05 80 force')
    server.runCommandSilent('execute in minecraft:overworld positioned ' + pos + ' run playsound minecraft:block.beacon.activate block @a[distance=..64] ~ ~ ~ 2 0.8')
  }
}

var bautiAbrirPuerta = (server) => {
  var pn = server.persistentData.getString('bauti_panel')
  if (!pn) return
  var c = pn.split(' ')
  var cx = Math.floor((+c[0] + +c[3]) / 2), cy = Math.floor((+c[1] + +c[4]) / 2), cz = Math.floor((+c[2] + +c[5]) / 2)
  server.runCommandSilent('execute in minecraft:overworld run fill ' + pn + ' minecraft:air replace kubejs:puerta_sellada')
  server.runCommandSilent('execute in minecraft:overworld run particle minecraft:reverse_portal ' + cx + ' ' + cy + ' ' + cz + ' 2 4 2 0.2 600 force')
  server.runCommandSilent('playsound minecraft:block.end_portal.spawn master @a ~ ~ ~ 1 0.9')
}

global.bautiEncenderSello = (server, s) => {
  var pd = server.persistentData
  if (pd.getBoolean('bauti_sello_' + s)) return
  pd.putBoolean('bauti_sello_' + s, true)
  bautiSelloBloque(server, s, true)
  var n = 0
  SELLOS.forEach(k => { if (pd.getBoolean('bauti_sello_' + k)) n++ })
  server.tell(Text.of('✦ El sello ' + s + ' se encendió en la Puerta del Fin (' + n + '/4)').gold())
  if (n >= 4) {
    server.tell(Text.of('✦✦ Los 4 sellos arden. La Puerta del Fin se abrió para todos. ✦✦').lightPurple().bold())
    bautiAbrirPuerta(server)
  }
}

ServerEvents.commandRegistry(e => {
  var C = e.commands, A = e.arguments
  var selloOp = s => s.hasPermission(2)
  e.register(C.literal('sellos')
    .executes(ctx => {
      var pd = ctx.source.server.persistentData, txt = []
      SELLOS.forEach(k => { txt.push((pd.getBoolean('bauti_sello_' + k) ? '◆ ' : '◇ ') + k) })
      ctx.source.sendSystemMessage(Text.of('Sellos de la Puerta del Fin: ' + txt.join('   ')).aqua())
      return 1
    })
    .then(C.literal('encender').requires(selloOp).then(C.argument('sello', A.STRING.create(e)).executes(ctx => {
      var s = A.STRING.getResult(ctx, 'sello')
      if (SELLOS.indexOf(s) < 0) return 0
      global.bautiEncenderSello(ctx.source.server, s); return 1
    })))
    .then(C.literal('apagar').requires(selloOp).then(C.argument('sello', A.STRING.create(e)).executes(ctx => {
      var s = A.STRING.getResult(ctx, 'sello')
      ctx.source.server.persistentData.putBoolean('bauti_sello_' + s, false)
      bautiSelloBloque(ctx.source.server, s, false); return 1
    })))
    .then(C.literal('registrar').requires(selloOp).then(C.argument('sello', A.STRING.create(e)).then(C.argument('pos', A.GREEDY_STRING.create(e)).executes(ctx => {
      ctx.source.server.persistentData.putString('bauti_pos_' + A.STRING.getResult(ctx, 'sello'), A.GREEDY_STRING.getResult(ctx, 'pos')); return 1
    }))))
    .then(C.literal('zona').requires(selloOp).then(C.argument('centro', A.GREEDY_STRING.create(e)).executes(ctx => {
      ctx.source.server.persistentData.putString('bauti_zona', A.GREEDY_STRING.getResult(ctx, 'centro')); global.bautiZona = null; return 1
    })))
    .then(C.literal('panel').requires(selloOp).then(C.argument('caja', A.GREEDY_STRING.create(e)).executes(ctx => {
      ctx.source.server.persistentData.putString('bauti_panel', A.GREEDY_STRING.getResult(ctx, 'caja')); return 1
    })))
  )
})


// Zona irrompible alrededor de la Puerta del Fin: nadie (salvo creativo) rompe bloques, y las explosiones no rompen nada.
// Centro = portal (/sellos zona x y z). Radio 24 en horizontal, de -12 a +24 en altura.
global.bautiZona = null
var bautiEnZona = (server, x, y, z) => {
  if (global.bautiZona === null) {
    var zs = server.persistentData.getString('bauti_zona')
    global.bautiZona = zs ? zs.split(' ').map(n => +n) : []
  }
  var c = global.bautiZona
  if (c.length < 3) return false
  return Math.abs(x - c[0]) <= 24 && Math.abs(z - c[2]) <= 24 && y >= c[1] - 12 && y <= c[1] + 24
}
BlockEvents.broken(e => {
  if (String(e.level.dimension) !== 'minecraft:overworld') return
  if (e.player && (e.player.isCreative() || e.player.isSpectator())) return
  var b = e.block
  if (bautiEnZona(e.server, b.x, b.y, b.z)) {
    if (e.player) e.player.setStatusMessage(Text.of('Una fuerza antigua protege la Puerta del Fin').darkPurple())
    e.cancel()
  }
})
LevelEvents.beforeExplosion(e => {
  if (String(e.level.dimension) !== 'minecraft:overworld') return
  if (bautiEnZona(e.server, e.x, e.y, e.z)) e.cancel()
})
LevelEvents.afterExplosion(e => {
  if (String(e.level.dimension) !== 'minecraft:overworld') return
  var c = global.bautiZona
  if (!c || c.length < 3) return
  if (Math.abs(e.x - c[0]) <= 40 && Math.abs(e.z - c[2]) <= 40) e.removeAllAffectedBlocks()
})
