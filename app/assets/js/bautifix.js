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

// Los procesos hijos (descargas) no cargan este archivo: les pasamos el arreglo
// de DNS con NODE_OPTIONS usando una copia fuera del .asar.
try {
    const base = process.env.APPDATA || process.env.HOME
    if (base && !String(process.env.NODE_OPTIONS || '').includes('bauti-dnsfix')) {
        const dir = path.join(base, 'BautiLand')
        fs.mkdirSync(dir, { recursive: true })
        const f = path.join(dir, 'bauti-dnsfix.js')
        const code = `const dns=require('dns');if(!dns.__bautiPatched){dns.__bautiPatched=true;const r=new dns.Resolver();r.setServers(['1.1.1.1','8.8.8.8']);const o=dns.lookup;dns.lookup=function(h,opts,cb){if(typeof opts==='function'){cb=opts;opts={}}if(typeof opts==='number')opts={family:opts};opts=opts||{};o.call(dns,h,opts,(err,a,fam)=>{if(!err||!h||/^[\\d.]+$/.test(h)||h.includes(':')||h==='localhost')return cb(err,a,fam);r.resolve4(h,(e2,ad)=>{if(e2||!ad||!ad.length)return cb(err,a,fam);if(opts.all)cb(null,ad.map(x=>({address:x,family:4})));else cb(null,ad[0],4)})})}}\n`
        let old = ''
        try { old = fs.readFileSync(f, 'utf8') } catch (e) { /* nuevo */ }
        if (old !== code) fs.writeFileSync(f, code)
        process.env.NODE_OPTIONS = ((process.env.NODE_OPTIONS || '') + ' -r "' + f.replace(/\\/g, '/') + '"').trim()
    }
} catch (e) { /* nada */ }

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
    for (const k of ['log', 'warn', 'error']) {
        const o = console[k].bind(console)
        console[k] = (...a) => {
            try {
                const t = a.map(x => x && x.stack ? x.stack : String(x)).join(' ')
                if (k !== 'log' || /error|warn|fail|ENOENT|ECONN|ETIMEDOUT|EAI_/i.test(t)) debugLog('[' + k + ']', t.replace(/\u001b\[[0-9;]*m/g, '').slice(0, 4000))
            } catch (e) { /* nada */ }
            o(...a)
        }
    }
}
