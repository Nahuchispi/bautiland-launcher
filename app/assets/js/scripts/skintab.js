/**
 * BautiLand: "Skin" settings tab. Preview the account skin in 3D and upload a
 * new one through the official Minecraft Services API.
 */
;(function bautiSkinTab() {
    const got = require('got')
    let sv = null
    try { sv = require('./assets/js/vendor/skinview3d.bundle.js') } catch (e) { sv = window.skinview3d || null }

    const nameEl = document.getElementById('bautiSkinName')
    const fileInput = document.getElementById('bautiSkinFile')
    const fileNameEl = document.getElementById('bautiSkinFileName')
    const applyBtn = document.getElementById('bautiSkinApply')
    const statusEl = document.getElementById('bautiSkinStatus')
    const canvas = document.getElementById('bautiSkinCanvas')
    if (!applyBtn || !canvas) return

    let viewer = null
    let pickedFile = null
    let pickedUrl = null

    function variant() {
        const r = document.querySelector('input[name="bautiSkinVariant"]:checked')
        return r ? r.value : 'classic'
    }
    function status(text, kind) {
        statusEl.textContent = text
        statusEl.setAttribute('data-kind', kind || '')
    }
    function ensureViewer() {
        if (viewer || !sv) return
        try {
            viewer = new sv.SkinViewer({ canvas, width: 300, height: 400 })
            viewer.animation = new sv.WalkingAnimation()
            viewer.animation.speed = 0.6
            viewer.autoRotate = true
            viewer.autoRotateSpeed = 0.6
            viewer.controls.enableZoom = false
            viewer.zoom = 0.85
        } catch (e) { viewer = null }
    }
    function loadCurrent() {
        ensureViewer()
        const acc = ConfigManager.getSelectedAccount()
        nameEl.textContent = acc ? acc.displayName : 'sin cuenta'
        const offline = !!(acc && acc.type === 'bautiland')
        document.querySelectorAll('#bautiSkinSide .bautiSkinBtn, #bautiSkinFileName, #bautiSkinSide .bautiSkinLabel, #bautiSkinModel, #bautiSkinSide .bautiSkinNote').forEach(el => { el.style.display = offline ? 'none' : '' })
        if (offline) {
            applyBtn.disabled = false
            applyBtn.textContent = 'Cambiar skin en minecraft.net'
            status('Tu skin en BautiLand es la de tu cuenta de Minecraft con el nick ' + acc.displayName + '.', '')
        }
        if (!viewer) return
        const id = acc ? (acc.displayName || acc.uuid) : 'MHF_Steve'
        viewer.loadSkin(pickedUrl || `https://mc-heads.net/skin/${encodeURIComponent(id)}`, { model: pickedUrl ? (variant() === 'slim' ? 'slim' : 'default') : 'auto-detect' })
            .catch(() => viewer.loadSkin('assets/images/default-skin.png').catch(() => {}))
    }

    fileInput.addEventListener('change', () => {
        const f = fileInput.files && fileInput.files[0]
        if (!f) return
        pickedFile = f
        fileNameEl.textContent = f.name
        if (pickedUrl) URL.revokeObjectURL(pickedUrl)
        pickedUrl = URL.createObjectURL(f)
        const img = new Image()
        img.onload = () => {
            const ok = img.width === 64 && (img.height === 64 || img.height === 32)
            applyBtn.disabled = !ok
            status(ok ? 'Así va a quedar. Tocá "Aplicar skin" para guardarla.' : 'La imagen tiene que ser de 64x64 o 64x32.', ok ? '' : 'error')
        }
        img.src = pickedUrl
        loadCurrent()
    })
    document.querySelectorAll('input[name="bautiSkinVariant"]').forEach(r => r.addEventListener('change', loadCurrent))

    applyBtn.addEventListener('click', async () => {
        const acc = ConfigManager.getSelectedAccount()
        if (acc && acc.type === 'bautiland') {
            // Server no premium: la skin sale de la cuenta premium con el mismo nick.
            status('En BautiLand se ve la skin de tu cuenta de Minecraft con el nick ' + acc.displayName + '. Te abrimos minecraft.net para cambiarla; en unos minutos se actualiza en el server.', 'ok')
            require('electron').shell.openExternal('https://www.minecraft.net/msaprofile/mygames/editskin')
            return
        }
        if (!pickedFile) return
        if (!acc || acc.type !== 'microsoft') {
            status('Primero entrá con tu cuenta de Microsoft.', 'error')
            return
        }
        applyBtn.disabled = true
        status('Subiendo skin..')
        try {
            await AuthManager.validateSelected()
            const token = ConfigManager.getSelectedAccount().accessToken
            const boundary = '----BautiLand' + Date.now().toString(16)
            const file = Buffer.from(await pickedFile.arrayBuffer())
            const head = Buffer.from(
                `--${boundary}\r\nContent-Disposition: form-data; name="variant"\r\n\r\n${variant()}\r\n` +
                `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="skin.png"\r\nContent-Type: image/png\r\n\r\n`)
            const tail = Buffer.from(`\r\n--${boundary}--\r\n`)
            await got.post('https://api.minecraftservices.com/minecraft/profile/skins', {
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': `multipart/form-data; boundary=${boundary}` },
                body: Buffer.concat([head, file, tail]),
                timeout: { request: 30000 }
            })
            status('¡Listo! Tu skin nueva ya está en tu cuenta.', 'ok')
        } catch (err) {
            const code = err.response ? err.response.statusCode : ''
            status(code === 401 ? 'Se venció la sesión. Salí y volvé a entrar con Microsoft.' : `No se pudo cambiar la skin${code ? ' (error ' + code + ')' : ''}. Probá de nuevo en un rato.`, 'error')
        } finally {
            applyBtn.disabled = false
        }
    })

    // Load the preview whenever the Skin tab is opened.
    document.querySelectorAll('.settingsNavItem[rSc="settingsTabSkin"]').forEach(b => b.addEventListener('click', () => setTimeout(loadCurrent, 50)))
})()
