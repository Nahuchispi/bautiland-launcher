/**
 * BautiLand: arreglos de arranque.
 * 1) DNS: algunas PCs no resuelven nombres desde Node (getaddrinfo ENOENT).
 *    Si la busqueda normal falla, se reintenta con 1.1.1.1 / 8.8.8.8.
 * 2) Log de errores a %APPDATA%/BautiLand/bautiland-debug.log para poder ver
 *    que paso si el launcher se queda trabado.
 */
const dns = require('dns')
const fs = require('fs')
const path = require('path')

if (!dns.__bautiPatched) {
    dns.__bautiPatched = true
    const resolver = new dns.Resolver()
    resolver.setServers(['1.1.1.1', '8.8.8.8'])
    const orig = dns.lookup
    dns.lookup = function (host, opts, cb) {
        if (typeof opts === 'function') { cb = opts; opts = {} }
        if (typeof opts === 'number') opts = { family: opts }
        opts = opts || {}
        orig.call(dns, host, opts, (err, address, family) => {
            if (!err || !host || /^[\d.]+$/.test(host) || host.includes(':') || host === 'localhost') return cb(err, address, family)
            resolver.resolve4(host, (e2, addrs) => {
                if (e2 || !addrs || !addrs.length) return cb(err, address, family)
                if (opts.all) cb(null, addrs.map(a => ({ address: a, family: 4 })))
                else cb(null, addrs[0], 4)
            })
        })
    }
}

let logFile = null
function debugLog(...args) {
    try {
        if (!logFile) {
            const base = process.env.APPDATA || process.env.HOME || '.'
            const dir = path.join(base, 'BautiLand')
            fs.mkdirSync(dir, { recursive: true })
            logFile = path.join(dir, 'bautiland-debug.log')
        }
        const line = new Date().toISOString() + ' ' + args.map(a => a && a.stack ? a.stack : (typeof a === 'string' ? a : JSON.stringify(a))).join(' ') + '\n'
        fs.appendFileSync(logFile, line)
    } catch (e) { /* nada */ }
}
exports.debugLog = debugLog
debugLog('bautifix loaded in', typeof window !== 'undefined' ? 'renderer' : 'main')

if (typeof window !== 'undefined' && !window.__bautiErrHooks) {
    window.__bautiErrHooks = true
    window.addEventListener('error', e => debugLog('[error]', e.error || e.message))
    window.addEventListener('unhandledrejection', e => debugLog('[unhandledrejection]', e.reason))
}
