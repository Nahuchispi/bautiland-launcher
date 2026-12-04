// BautiLand: points every mod / pack in distribution.json at Modrinth or CurseForge CDN
// (so we don't rehost them) and adds the Chocapic extra. Usage:
//   node postprocess.js <distribution.json in> <cdn-map.json> <out distribution.json>
const fs = require('fs')
const [inp, mapFile, out] = process.argv.slice(2)
const d = JSON.parse(fs.readFileSync(inp, 'utf8'))
const { map } = JSON.parse(fs.readFileSync(mapFile, 'utf8'))
const CHOCAPIC = 'https://mediafilez.forgecdn.net/files/3059/792/Chocapic13_V9.zip'
let cdn = 0, hosted = 0
const hostedList = []
function walk (mods) {
  return mods.filter(m => {
    const a = m.artifact || {}
    const url = a.url || ''
    const file = decodeURIComponent(url.split('/').pop())
    let key = null
    if (m.type === 'ForgeMod' || m.type === 'Fabric' || m.type === 'FabricMod') key = 'mods/' + file
    else if (m.type === 'File' && a.path && /^(resourcepacks|shaderpacks)\//.test(a.path)) key = a.path
    if (m.type === 'File' && a.path && /^shaderpacks\/Chocapic13_V9_/.test(a.path)) return false
    if (key && map[key]) { a.url = map[key]; cdn++ } else if (m.type !== 'File') { hosted++; hostedList.push(url.replace(/^.*\/distribution\//, '')) }
    if (m.subModules) m.subModules = walk(m.subModules)
    return true
  })
}
for (const s of d.servers) {
  s.modules = walk(s.modules)
  s.bautiExtras = [{
    url: CHOCAPIC,
    dir: 'shaderpacks',
    expect: ['Chocapic13_V9_Low.zip', 'Chocapic13_V9_Medium.zip', 'Chocapic13_V9_High.zip', 'Chocapic13_V9_Ultra.zip', 'Chocapic13_V9_Extreme.zip']
  }]
}
fs.writeFileSync(out, JSON.stringify(d, null, 2))
console.log(`CDN: ${cdn}  hosted in repo (non-File): ${hosted}`)
fs.writeFileSync(out.replace(/\.json$/, '') + '.hosted.txt', hostedList.join('\n') + '\n')
