// Sellos del End (reemplaza el conteo viejo de jefes de Blue Skies por jugador).
// 4 sellos globales: overworld, nether, luz (Everbright), oscuridad (Everdawn). Cada jefe custom enciende el suyo.
// Hasta que existan los jefes, un OP los maneja: /sellos encender|apagar <sello>. Con los 4 se abre el End a todos.
var SELLOS = ['overworld', 'nether', 'luz', 'oscuridad']

global.bautiEncenderSello = (server, s) => {
  var pd = server.persistentData
  if (pd.getBoolean('bauti_sello_' + s)) return
  pd.putBoolean('bauti_sello_' + s, true)
  var n = 0
  SELLOS.forEach(k => { if (pd.getBoolean('bauti_sello_' + k)) n++ })
  server.tell(Text.of('✦ El sello de ' + s + ' se encendió (' + n + '/4)').gold())
  if (n >= 4) server.tell(Text.of('✦✦ Los 4 sellos arden. La puerta del End está abierta para todos. ✦✦').lightPurple().bold())
}

ServerEvents.commandRegistry(e => {
  var C = e.commands, A = e.arguments
  e.register(C.literal('sellos')
    .executes(ctx => {
      var pd = ctx.source.server.persistentData, txt = []
      SELLOS.forEach(k => { txt.push((pd.getBoolean('bauti_sello_' + k) ? '◆ ' : '◇ ') + k) })
      ctx.source.sendSystemMessage(Text.of('Sellos del End: ' + txt.join('   ')).aqua())
      return 1
    })
    .then(C.literal('encender').requires(s => s.hasPermission(2)).then(C.argument('sello', A.STRING.create(e)).executes(ctx => {
      var s = A.STRING.getResult(ctx, 'sello')
      if (SELLOS.indexOf(s) < 0) return 0
      global.bautiEncenderSello(ctx.source.server, s); return 1
    })))
    .then(C.literal('apagar').requires(s => s.hasPermission(2)).then(C.argument('sello', A.STRING.create(e)).executes(ctx => {
      ctx.source.server.persistentData.putBoolean('bauti_sello_' + A.STRING.getResult(ctx, 'sello'), false); return 1
    })))
  )
})
