/**
 * BautiLand showcase: GTA-style loading screen with each player's skin in 3D.
 *
 * Shown while the launcher starts and while the game is being prepared /
 * downloaded. The crew list comes from the distribution (server.bautiCrew),
 * cached in localStorage, with a built-in default.
 */
(function () {
    const DEFAULT_CREW = [
        { name: 'Praisedermine12', tag: 'Due\u00f1o y admin', pose: 'Boss', color: '#39d353', chat: '/gamemode creative', render: 'https://raw.githubusercontent.com/Nahuchispi/bautiland-launcher/main/distribution/crew/render/Praisedermine12.png' },
        { name: 'Nahuchispi', tag: '', pose: 'Pointer', color: '#ffa62b', render: 'https://raw.githubusercontent.com/Nahuchispi/bautiland-launcher/main/distribution/crew/render/Nahuchispi.png' },
        { name: 'Brindon03', tag: '', pose: 'Miner', color: '#9e9e9e', render: 'https://raw.githubusercontent.com/Nahuchispi/bautiland-launcher/main/distribution/crew/render/Brindon03.png' },
        { name: '_franco1891', tag: '', pose: 'Sparks', color: '#111111', render: 'https://raw.githubusercontent.com/Nahuchispi/bautiland-launcher/main/distribution/crew/render/_franco1891.png' },
        { name: 'TH3_M0NK3Y', tag: '', pose: 'Explorer', color: '#8b5a2b', render: 'https://raw.githubusercontent.com/Nahuchispi/bautiland-launcher/main/distribution/crew/render/TH3_M0NK3Y.png' },
        { name: 'TakeoutBard218', tag: '', pose: 'Showman', color: '#f2f2f2', render: 'https://raw.githubusercontent.com/Nahuchispi/bautiland-launcher/main/distribution/crew/render/TakeoutBard218.png' }
    ]
    // Si un integrante no tiene pose/color propio, se le asigna uno fijo segun su nick (no al azar).
    const POSE_LIST = ['Hero', 'Pointing', 'Sword', 'Wave', 'Idle', 'Crouch']
    const COLOR_LIST = ['#f5b700', '#39d353', '#3aa0ff', '#ff4f6d', '#b05cff', '#1fd1c1', '#ff8a3d']
    // Colores oscuros (ej. negro) no se ven con 'screen': se marcan para que el CSS los pinte como sombra.
    function isDarkColor (c) { let h = c.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16); return (0.299 * r + 0.587 * g + 0.114 * b) < 60 }
    function isLightColor (c) { let h = c.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16); return Math.min(r, g, b) > 220 }
    function hashName (n) { let h = 0; for (const ch of String(n).toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h }
    function poseOf (m) { return m.pose || POSE_LIST[hashName(m.name) % POSE_LIST.length] }
    function colorOf (m) { return /^#[0-9a-f]{3,8}$/i.test(m.color || '') ? m.color : COLOR_LIST[hashName(m.name) % COLOR_LIST.length] }
    // Sunset palettes: [sky top, sky mid, sky low]
    const PALETTES = [
        ['#2a1240', '#ff5f8f', '#ffb36b'],
        ['#0f2a4a', '#1fd1c1', '#ffd38a'],
        ['#3a0f3f', '#ff7a59', '#ffd06b'],
        ['#1b1446', '#b05cff', '#ff9ac1'],
        ['#16263f', '#ff6f91', '#ffc46b']
    ]
    const ANIMS = ['Walking', 'Idle', 'Wave', 'Running', 'Idle', 'Crouch']
    const POSES = [-0.6, 0.55, -0.35, 0.45, -0.5]
    const SLIDE_MS = 4200
    const AMBIENT_MS = 8000

    let skinview3d = null
    let items = null
    try { items = require('./assets/js/scripts/showcase-items.js') } catch (e) { items = window.BautiItems || null }
    try { skinview3d = require('./assets/js/vendor/skinview3d.bundle.js') } catch (e) { skinview3d = window.skinview3d || null }

    function loadCrew () {
        try {
            const c = JSON.parse(localStorage.getItem('bautiCrew') || 'null')
            if (Array.isArray(c) && c.length) return c
        } catch (e) { /* ignore */ }
        return DEFAULT_CREW
    }
    function saveCrew (crew) {
        try { localStorage.setItem('bautiCrew', JSON.stringify(crew)) } catch (e) { /* ignore */ }
    }
    function shuffle (a) {
        a = a.slice()
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
        return a
    }

    let root, nameEl, tagEl, momentEl, barFill, statusEl, pctEl, viewer, timer = null
    let crew = shuffle(loadCrew())
    let ambientOn = false
    let idx = Math.floor(Math.random() * crew.length)
    let visible = false
    let mode = 'boot'

    function skyline () {
        // Blocky city + palm silhouettes, drawn once.
        let r = 7
        const rnd = () => (r = r * 16807 % 2147483647) / 2147483647
        let x = 0, d = ''
        while (x < 1600) {
            const w = 40 + Math.floor(rnd() * 90), h = 80 + Math.floor(rnd() * 260)
            d += `M${x} 400V${400 - h}h${w}V400Z`
            x += w + Math.floor(rnd() * 6)
        }
        let palms = ''
        for (let i = 0; i < 7; i++) {
            const px = 80 + i * 230 + Math.floor(rnd() * 60), ph = 170 + Math.floor(rnd() * 80)
            palms += `<rect x="${px}" y="${400 - ph}" width="10" height="${ph}"/>`
            for (const [dx, dy, w] of [[-60, 0, 60], [10, 0, 60], [-40, -14, 40], [10, -14, 40], [-20, -24, 50]]) {
                palms += `<rect x="${px + dx}" y="${400 - ph + dy}" width="${w}" height="10"/>`
            }
        }
        return `<svg viewBox="0 0 1600 400" preserveAspectRatio="xMidYMax slice">
            <path d="${d}" fill="rgba(30,10,45,0.55)" transform="translate(0,-40) scale(1,0.9)"/>
            <path d="${d}" fill="#170a22" transform="translate(-60,0)"/>
            <g fill="#0d0614">${palms}</g></svg>`
    }

    function build () {
        root = document.createElement('div')
        root.id = 'bautiShowcase'
        root.innerHTML = `
            <div class="bsScene">
                <div class="bsSky"></div>
                <div class="bsSun"></div>
                <div class="bsImg"></div>
                <div class="bsGlow"></div>
                <div class="bsCity">${skyline()}</div>
                <div class="bsChar"><div class="bsChat"><span class="bsChatText"></span><span class="bsChatCaret">_</span><div class="bsChatSys"></div></div><canvas id="bsCanvas"></canvas><img class="bsRender" alt=""></div>
            </div>
            <div class="bsTint"></div>
            <img class="bsLogo" src="assets/images/bautiland-logo.png" alt="BautiLand">
            <div class="bsCaption"><div class="bsName"></div><div class="bsTag"></div><div class="bsMoment"></div></div>
            <div class="bsLoad"><span class="bsStatus">Cargando</span><span class="bsPct"></span><div class="bsSpin"></div></div>
            <div class="bsBar"><div class="bsBarFill"></div></div>
            <div class="bsFlash"></div>`
        document.body.appendChild(root)
        nameEl = root.querySelector('.bsName')
        tagEl = root.querySelector('.bsTag')
        momentEl = root.querySelector('.bsMoment')
        barFill = root.querySelector('.bsBarFill')
        statusEl = root.querySelector('.bsStatus')
        pctEl = root.querySelector('.bsPct')
        const custom = 'assets/images/showcase-bg.jpg'
        const probe = new Image()
        probe.onload = () => { defaultBg = custom; const cm = crew[idx % crew.length]; setBg(cm.bg, colorOf(cm)) }
        probe.onerror = () => dlog('showcase-bg.jpg no cargo')
        probe.src = custom
        if (skinview3d) {
            try {
                viewer = new skinview3d.SkinViewer({
                    canvas: document.getElementById('bsCanvas'),
                    width: 520, height: 720
                })
                viewer.zoom = 0.78
                try { viewer.pixelRatio = Math.min(1, window.devicePixelRatio || 1) } catch (e) { /* ignore */ }
                viewer.fov = 35
                viewer.autoRotate = false
                viewer.controls.enableZoom = false
                viewer.controls.enableRotate = false
                viewer.controls.enablePan = false
                viewer.globalLight.intensity = 2.6
                viewer.cameraLight.intensity = 1.4
                resize()
                window.addEventListener('resize', resize)
            } catch (e) {
                console.warn('[Showcase] WebGL unavailable', e)
                viewer = null
            }
        }
    }

    function resize () {
        if (!viewer) return
        const h = Math.round(window.innerHeight * 0.95)
        viewer.width = Math.round(h * 0.72)
        viewer.height = h
    }

    function skinUrl (name) {
        return `https://mc-heads.net/skin/${encodeURIComponent(name)}`
    }

    // Poses propias ademas de las animaciones de skinview3d.
    const CUSTOM_POSES = {
        Hero: (p, t) => { // brazo en alto, festejando
            p.skin.rightArm.rotation.x = Math.PI * 0.95 + Math.sin(t * 3) * 0.05
            p.skin.rightArm.rotation.z = -0.15
            p.skin.leftArm.rotation.x = Math.sin(t) * 0.05
            p.skin.leftArm.rotation.z = 0.12
            p.skin.rightLeg.rotation.x = 0.1; p.skin.leftLeg.rotation.x = -0.1
            p.skin.head.rotation.x = -0.15
        },
        Pointing: (p, t) => { // senalando a camara
            p.skin.rightArm.rotation.x = Math.PI * 0.5
            p.skin.rightArm.rotation.z = 0.1
            p.skin.leftArm.rotation.x = Math.sin(t * 1.5) * 0.06
            p.skin.leftArm.rotation.z = 0.1
            p.skin.head.rotation.y = Math.sin(t) * 0.08
        },
        Sword: (p, t) => { // guardia de pelea
            p.skin.rightArm.rotation.x = Math.PI * 0.35 + Math.sin(t * 2) * 0.04
            p.skin.rightArm.rotation.z = -0.25
            p.skin.leftArm.rotation.x = Math.PI * 0.2
            p.skin.leftArm.rotation.z = 0.35
            p.skin.rightLeg.rotation.x = -0.35; p.skin.leftLeg.rotation.x = 0.35
            p.skin.head.rotation.x = 0.08
        }
    }

    function setPose (name, i) {
        if (items) {
            if (items.apply(skinview3d, viewer, name)) return
            items.clear(viewer)
        }
        if (CUSTOM_POSES[name] && skinview3d.FunctionAnimation) {
            const fn = CUSTOM_POSES[name]
            viewer.animation = new skinview3d.FunctionAnimation((player, progress) => fn(player, progress))
            viewer.animation.speed = 1
            return
        }
        const A = name || 'Idle'
        const Ctor = skinview3d[A + 'Animation'] || skinview3d.IdleAnimation
        viewer.animation = new Ctor()
        if (viewer.animation && 'speed' in viewer.animation) viewer.animation.speed = A === 'Running' ? 0.7 : 0.55
    }

    // Fondo propio por integrante (su momento iconico). Si no tiene, va el atardecer generado.
    let defaultBg = null
    function dlog (t) {
        try {
            const fs = require('fs'); const path = require('path')
            const dir = path.join(process.env.APPDATA || require('os').homedir(), 'BautiLand')
            fs.appendFileSync(path.join(dir, 'bautiland-debug.log'), new Date().toISOString() + ' [showcase] ' + t + '\n')
        } catch (e) { /* ignore */ }
    }
    // El fondo se pinta UNA vez en un canvas con el color del integrante (estilo GTA) y se cachea.
    // Así no hay filtros ni mezclas CSS recalculándose en cada cuadro (eso era lo que daba lag).
    const tintCache = new Map()
    function tinted (url, color, blur) {
        const k = url + '|' + color + '|' + (blur || 0)
        if (tintCache.has(k)) return tintCache.get(k)
        const p = new Promise((resolve, reject) => {
            const im = new Image()
            im.crossOrigin = 'anonymous'
            im.onload = () => {
                try {
                    const w = Math.min(1600, im.naturalWidth); const h = Math.round(im.naturalHeight * w / im.naturalWidth)
                    const c = document.createElement('canvas'); c.width = w; c.height = h
                    const g = c.getContext('2d')
                    const dark = isDarkColor(color); const light = isLightColor(color)
                    g.filter = dark ? 'grayscale(1) contrast(1.15) brightness(1.05)' : light ? 'grayscale(1) contrast(0.8) brightness(1.6)' : 'grayscale(1) contrast(0.85) brightness(1.7)'
                    if (blur) { g.filter += ` blur(${blur}px)`; const m = blur * 3; g.drawImage(im, -m, -m, w + 2 * m, h + 2 * m) } else g.drawImage(im, 0, 0, w, h)
                    g.filter = 'none'
                    if (dark) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.35; g.fillStyle = '#1a1a22'; g.fillRect(0, 0, w, h) } else if (light) { g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.15; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h) } else {
                        g.globalCompositeOperation = 'color'; g.globalAlpha = 0.9; g.fillStyle = color; g.fillRect(0, 0, w, h)
                        g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.25; g.fillRect(0, 0, w, h)
                    }
                    resolve(c.toDataURL('image/jpeg', 0.9)) // en Electron URL es el de Node (sin createObjectURL)
                } catch (e) { reject(e) }
            }
            im.onerror = () => reject(new Error('img'))
            im.src = url
        })
        p.catch(() => tintCache.delete(k))
        tintCache.set(k, p)
        return p
    }
    let bgToken = 0
    function setBg (url, color) {
        const img = root.querySelector('.bsImg')
        const use = url || defaultBg
        dlog('setBg ' + use + ' color=' + color + ' me=' + root.hasAttribute('data-me'))
        const tok = ++bgToken
        if (!use) {
            img.style.backgroundImage = ''
            root.classList.remove('hasImg', 'tinted')
            return
        }
        root.classList.add('hasImg')
        const blur = root.hasAttribute('data-me') ? 9 : 0
        tinted(use, color || '#39d353', blur).then(u => {
            if (tok !== bgToken) return
            img.style.backgroundImage = `url("${u}")`
            root.classList.add('tinted')
        }).catch(e => {
            dlog('tint fallo: ' + (e && e.message))
            if (tok !== bgToken) return
            img.style.backgroundImage = `url("${use.replace(/"/g, '%22')}")`
            root.classList.remove('tinted')
        })
    }
    function preload (m) {
        if (!m) return
        if (m.bg) { const im = new Image(); im.src = m.bg }
    }

    function showMember (i) {
        const m = crew[i % crew.length]
        const pal = PALETTES[i % PALETTES.length]
        const left = i % 2 === 1
        root.style.setProperty('--c3', pal[0])
        root.style.setProperty('--c1', pal[1])
        root.style.setProperty('--c2', pal[2])
        root.style.setProperty('--charx', left ? '30%' : '68%')
        root.style.setProperty('--sunx', left ? '70%' : '28%')
        root.style.setProperty('--pan', left ? '1.5%' : '-1.5%')
        root.style.setProperty('--mc', colorOf(m))
        root.toggleAttribute('data-dark', isDarkColor(colorOf(m)))
        root.toggleAttribute('data-light', isLightColor(colorOf(m)))
        root.classList.remove('bsIn')
        void root.offsetWidth
        nameEl.textContent = m.name
        tagEl.textContent = m.tag || ''
        momentEl.textContent = m.moment || ''
        typeChat(m.chat)
        setBg(m.bg, colorOf(m))
        if (crew.length > 1) { const nx = crew[(i + 1) % crew.length]; if (nx.bg || defaultBg) tinted(nx.bg || defaultBg, colorOf(nx)).catch(() => {}) }
        preload(crew[(i + 1) % crew.length])
        root.classList.add('bsIn')
        const rimg = root.querySelector('.bsRender')
        const useRender = !!m.render
        root.toggleAttribute('data-render', useRender)
        // Con render PNG no hace falta el skin 3D: se pausa el WebGL (ahorra mucha CPU/GPU)
        if (viewer) viewer.renderPaused = useRender
        if (useRender) {
            const local = 'assets/images/crew/' + m.name + '.png'
            let tries = 0
            rimg.onerror = () => {
                tries++
                dlog('render no cargo (' + tries + '): ' + rimg.src)
                if (tries === 1) rimg.src = m.render + (m.render.includes('?') ? '&' : '?') + 'r=' + Date.now()
                else if (tries === 2 && rimg.src.indexOf(local) < 0) rimg.src = local
                else { root.removeAttribute('data-render'); if (viewer && visible) viewer.renderPaused = false }
            }
            rimg.src = m.render
            const nx = crew[(i + 1) % crew.length]
            if (nx && nx.render) { const pre = new Image(); pre.src = nx.render }
        }
        if (viewer) {
            const first = m.skin ? viewer.loadSkin(m.skin) : Promise.reject(new Error('no custom skin'))
            first.catch(() => viewer.loadSkin(skinUrl(m.name))).catch(() => viewer.loadSkin(`https://minotar.net/skin/${encodeURIComponent(m.name)}`)).catch(() => viewer.loadSkin('assets/images/default-skin.png').catch(() => {}))
            setPose(poseOf(m), i)
            const turn = 0.35 + (hashName(m.name) % 4) * 0.08
            viewer.playerObject.rotation.y = left ? turn : -turn
        }
    }

    // Burbuja de chat sobre la cabeza (tipo mod de chat bubbles): escribe letra por letra
    let chatTimer = null
    function typeChat (text) {
        const box = root.querySelector('.bsChat')
        const out = root.querySelector('.bsChatText')
        const sys = root.querySelector('.bsChatSys')
        clearTimeout(chatTimer)
        out.textContent = ''; sys.textContent = ''
        box.classList.toggle('on', !!text)
        if (!text) return
        let n = 0
        const step = () => {
            out.textContent = text.slice(0, ++n)
            if (n < text.length) chatTimer = setTimeout(step, 70 + Math.random() * 90)
            else if (/^\/gamemode creative/i.test(text)) chatTimer = setTimeout(() => { sys.textContent = 'Modo de juego cambiado a Creativo' }, 700)
        }
        chatTimer = setTimeout(step, 900)
    }

    function tick () {
        idx++
        showMember(idx)
    }

    function show (newMode) {
        if (!root) build()
        const prev = visible ? mode : null
        mode = newMode || 'boot'
        root.setAttribute('data-mode', mode)
        if (viewer) { try { viewer.pixelRatio = mode === 'ambient' ? 0.7 : Math.min(1, window.devicePixelRatio || 1) } catch (e) { /* ignore */ } }
        if (visible && prev === mode) return
        if (!visible) shownAt = Date.now()
        visible = true
        root.classList.add('bsVisible')
        if (viewer) viewer.renderPaused = root.hasAttribute('data-render')
        clearInterval(timer)
        const me = mode === 'ambient' ? meIndex() : -1
        root.toggleAttribute('data-me', me >= 0)
        if (me >= 0) {
            // Inicio: se queda fijo el integrante que inicio sesion, con su pose
            if (prev !== 'ambient' || (idx % crew.length) !== me) { idx = me; showMember(idx) }
            return
        }
        if (prev === null) showMember(idx)
        timer = setInterval(tick, mode === 'ambient' ? AMBIENT_MS : SLIDE_MS)
    }

    // Integrante logueado (nick de la cuenta seleccionada)
    let meName = ''
    function meIndex () {
        if (!meName) return -1
        const n = meName.toLowerCase()
        return crew.findIndex(m => m.name.toLowerCase() === n)
    }
    function setMe (nick) {
        const next = typeof nick === 'string' ? nick : ''
        if (next === meName) return
        meName = next
        if (visible && mode === 'ambient') { const was = mode; mode = ''; visible = true; show(was) }
    }

    // Fondo del inicio: las mismas fotos, mas tenues y lentas, detras de la UI.
    function ambient (on, nick) {
        if (nick !== undefined) meName = typeof nick === 'string' ? nick : ''
        ambientOn = !!on
        if (ambientOn) show('ambient')
        else if (mode === 'ambient') reallyHide()
    }

    let shownAt = 0
    const BOOT_MIN_MS = 3200
    function hide () {
        if (!root || !visible) return
        if (mode === 'boot' && Date.now() - shownAt < BOOT_MIN_MS) {
            setTimeout(hide, BOOT_MIN_MS - (Date.now() - shownAt))
            return
        }
        if (ambientOn) { show('ambient'); return }
        reallyHide()
    }
    function reallyHide () {
        if (!root || !visible) return
        visible = false
        root.classList.remove('bsVisible')
        clearInterval(timer)
        setTimeout(() => { if (!visible && viewer) viewer.renderPaused = true }, 700)
    }

    function setProgress (pct, text) {
        if (!root) return
        if (typeof pct === 'number' && !isNaN(pct)) {
            barFill.style.width = Math.max(0, Math.min(100, pct)) + '%'
            pctEl.textContent = Math.round(pct) + '%'
        }
        if (text) statusEl.innerHTML = text
    }

    function setCrew (list) {
        if (!Array.isArray(list) || !list.length) return
        const str = v => typeof v === 'string' ? v : ''
        const okUrl = v => /^(https:\/\/|assets\/)/.test(str(v)) ? v : ''
        const clean = list.filter(x => x && typeof x.name === 'string').map(x => ({
            name: x.name, tag: str(x.tag), moment: str(x.moment),
            bg: okUrl(x.bg), skin: okUrl(x.skin), render: okUrl(x.render), pose: str(x.pose), color: str(x.color), chat: str(x.chat).slice(0, 60)
        }))
        if (!clean.length) return
        saveCrew(clean)
        crew = shuffle(clean)
        idx = Math.floor(Math.random() * crew.length)
        if (visible && mode === 'ambient' && meIndex() >= 0) { idx = meIndex(); showMember(idx) }
    }

    window.BautiShowcase = { show, hide, ambient, setProgress, setCrew, setMe }
})()
