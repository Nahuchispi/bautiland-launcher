/**
 * BautiLand: mods que el server no acepta (X-Ray, Freecam).
 *
 * Antes de abrir el juego se buscan entre los mods que el jugador agregó a mano
 * y se desactivan. No se borra nada: el archivo queda con .disabled al final,
 * igual que cuando se apaga desde Configuración > Mods.
 */
const AdmZip = require('adm-zip')
const fs     = require('fs-extra')
const path   = require('path')

const { isDropinModEnabled, scanForDropinMods } = require('./dropinmodutil')

const DISABLED_EXT = '.disabled'

// Texto que se busca en el id del mod -> nombre que ve el jugador.
// Tiene que coincidir con config/bautiguardia.json del server.
const PROHIBIDOS = {
    xray: 'X-Ray',
    freecam: 'Freecam'
}

/**
 * Leer los ids que declara un mod de Forge.
 *
 * @param {string} jarPath Ruta del jar.
 * @returns {string[]} Los ids, o una lista vacía si no es un mod de Forge legible.
 */
function leerModIds(jarPath){
    try {
        const toml = new AdmZip(jarPath).getEntry('META-INF/mods.toml')
        if(toml == null) return []
        return toml.getData().toString('utf8')
            .split(/^\s*\[\[mods\]\]/m).slice(1)
            .map(bloque => /^\s*modId\s*=\s*["']([^"']+)["']/m.exec(bloque.split(/^\s*\[\[/m)[0]))
            .filter(m => m != null)
            .map(m => m[1])
    } catch(_err) {
        return []
    }
}

function nombreProhibido(modId){
    const id = modId.toLowerCase().replace(/[_-]/g, '')
    const texto = Object.keys(PROHIBIDOS).find(t => id.includes(t))
    return texto && PROHIBIDOS[texto]
}

// Si ya hay uno apagado con el mismo nombre, no pisarlo.
function rutaApagada(jarPath){
    const { dir, name, ext } = path.parse(jarPath)
    let destino = jarPath + DISABLED_EXT
    for(let i = 2; fs.existsSync(destino); i++){
        destino = path.join(dir, `${name} (${i})${ext}${DISABLED_EXT}`)
    }
    return destino
}

/**
 * Desactivar los mods prohibidos de la carpeta de mods del jugador.
 *
 * @param {string} modsDir La carpeta mods de la instancia.
 * @param {string} version La versión de Minecraft del server.
 * @returns {{desactivados: {archivo: string, nombre: string}[], fallidos: {archivo: string, nombre: string}[]}}
 */
exports.desactivarProhibidos = function(modsDir, version){
    const desactivados = []
    const fallidos = []
    for(const { fullName } of scanForDropinMods(modsDir, version)){
        if(!isDropinModEnabled(fullName)) continue
        const jarPath = path.join(modsDir, fullName)
        const nombre = leerModIds(jarPath).map(nombreProhibido).find(n => n)
        if(!nombre) continue
        try {
            fs.renameSync(jarPath, rutaApagada(jarPath))
            desactivados.push({ archivo: fullName, nombre })
        } catch(_err) {
            fallidos.push({ archivo: fullName, nombre })
        }
    }
    return { desactivados, fallidos }
}
