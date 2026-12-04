/**
 * BautiLand showcase: items 3D (pixel art propio, extruido en voxeles) y poses con personalidad.
 *
 * No usa texturas de Minecraft: cada item esta dibujado aca como pixel art original.
 * Los constructores de three.js se sacan del modelo de skinview3d (el bundle no exporta THREE).
 */
(function () {
    // ---------- Pixel art (16x16, '.' = vacio) ----------
    const ART = {
        netherite_sword: {
            pal: { k: '#1e1b22', d: '#3a3540', m: '#5d5764', l: '#8a8392', h: '#3b2416', H: '#6b4a33', g: '#2b2730' },
            px: [
                '.............kkk',
                '............klLk',
                '...........klmk.',
                '..........klmk..',
                '.........klmk...',
                '........klmk....',
                '.......klmk.....',
                '......klmk......',
                '.kk..klmk.......',
                '.kmkklmk........',
                '..kmlmk.........',
                '...kmk..........',
                '..kHkmk.........',
                '.kHk.kk.........',
                'kHk.............',
                'kk..............'
            ],
            extra: { L: '#b3abbd' }, glint: true
        },
        flint_and_steel: {
            pal: { s: '#6f6f74', S: '#d4d4d8', f: '#1c1c1f', F: '#45454b', k: '#2a2a2e' },
            px: [
                '................',
                '................',
                '...ssss.........',
                '..sS..Ss........',
                '..s....s........',
                '..sS..Ss........',
                '...sSSs.........',
                '....ss..........',
                '.....s..........',
                '......ffff......',
                '.....fFFFFf.....',
                '.....fFfFFf.....',
                '......fFFf......',
                '.......ff.......',
                '................',
                '................'
            ]
        },
        whip: {
            pal: { l: '#9a6430', L: '#c48a4a', h: '#3b2416', H: '#5a3a22', k: '#1d1d1d' },
            px: [
                '..........LLLl..',
                '........lL....l.',
                '.......l.......l',
                '......l........l',
                '.....L........l.',
                '.....l..........',
                '....l...........',
                '....L...........',
                '...hh...........',
                '...HH...........',
                '..hH............',
                '..hH............',
                '.hH.............',
                '.hH.............',
                'kk..............',
                '................'
            ]
        },
        minecart: {
            pal: { k: '#262626', S: '#b0b0b4', s: '#7d7d82', d: '#3b3b40', w: '#5a5a5e' },
            px: [
                '................',
                '................',
                '................',
                '................',
                'kkkkkkkkkkkkkkkk',
                'kSSSSSSSSSSSSSSk',
                'kSddddddddddddSk',
                'kSddddddddddddSk',
                'kSddddddddddddSk',
                'kSSSSSSSSSSSSSSk',
                'kssssssssssssssk',
                '.kkkkkkkkkkkkkk.',
                '..kwk......kwk..',
                '..kkk......kkk..',
                '................',
                '................'
            ]
        },
        totem: {
            pal: { k: '#6b4a12', y: '#f2c335', Y: '#c98d1a', G: '#2fbf71', w: '#fff3b0' },
            px: [
                '................',
                '......kkkk......',
                '.....kywyyk.....',
                '.....kyGGyk.....',
                '.....kyyyyk.....',
                '......kYYk......',
                '..kkkkyyyykkkk..',
                '.kywyyyyyyyyyyk.',
                '..kkkkyGGykkkk..',
                '......yGGy......',
                '.....kyyyyk.....',
                '.....kyYYyk.....',
                '......kyyk......',
                '.......kk.......',
                '................',
                '................'
            ]
        },
        diamond_pickaxe: {
            pal: { k: '#0f3b3a', c: '#2bc7c0', C: '#8ff5ee', h: '#3b2416', H: '#6b4a33' },
            px: [
                '....kkkkk.......',
                '...kcCCCCk......',
                '....kkkkCCk.....',
                '........kCCk....',
                '.......hHkCk....',
                '......hHk.kCk...',
                '.....hH...kCk...',
                '....hH.....kk...',
                '...hH...........',
                '..hH............',
                '.hH.............',
                'hH..............',
                '................',
                '................',
                '................',
                '................'
            ]
        },
        gunpowder: {
            pal: { k: '#2e2e2e', g: '#666666', G: '#a3a3a3' },
            px: [
                '................',
                '................',
                '................',
                '................',
                '................',
                '......k.k.......',
                '.....kgkgk......',
                '....kgGgGgk.....',
                '...kgGgggGgk....',
                '..kgggGgGgggk...',
                '..kgGgggggGgk...',
                '.kgggGgGgggggk..',
                '.kgGgggggGgggk..',
                '..kkkkkkkkkkk...',
                '................',
                '................'
            ]
        },
        redstone_torch: {
            pal: { r: '#8f0d0d', R: '#ff3b2f', o: '#ffb3a8', h: '#3b2416', H: '#6b4a33' },
            px: [
                '................',
                '................',
                '.......rr.......',
                '......rRRr......',
                '......rRoR......',
                '......rRRr......',
                '.......rr.......',
                '.......hH.......',
                '.......hH.......',
                '.......hH.......',
                '.......hH.......',
                '.......hH.......',
                '.......hH.......',
                '.......hH.......',
                '................',
                '................'
            ],
            glow: '#ff2a1a'
        }
    }

    let K = null // constructores de three.js
    function grabCtors (viewer) {
        if (K) return K
        const mesh = viewer.playerObject.skin.head.innerLayer
        const Box = mesh.geometry.constructor
        K = {
            Mesh: mesh.constructor,
            Box,
            BufferGeometry: Object.getPrototypeOf(Box),
            Attr: mesh.geometry.attributes.position.constructor,
            Mat: mesh.material.constructor,
            Group: Object.getPrototypeOf(viewer.playerObject.skin.head.constructor)
        }
        return K
    }

    function hex (c) {
        const n = parseInt(c.slice(1), 16)
        // sRGB -> lineal aproximado, para que los colores no salgan lavados
        const f = v => Math.pow(v / 255, 2.2)
        return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)]
    }

    // Extruye el pixel art: cada pixel es un cubito, solo se generan las caras visibles.
    function buildItem (viewer, name) {
        const art = ART[name]
        if (!art) return null
        const k = grabCtors(viewer)
        const pal = Object.assign({}, art.pal, art.extra || {})
        const pos = []; const nor = []; const col = []
        const H = art.px.length
        const solid = (x, y) => y >= 0 && y < H && x >= 0 && x < 16 && art.px[y][x] && art.px[y][x] !== '.'
        const face = (verts, n, c) => {
            const [a, b, cc, d] = verts
            for (const v of [a, b, cc, a, cc, d]) { pos.push(...v); nor.push(...n); col.push(...c) }
        }
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < 16; x++) {
                if (!solid(x, y)) continue
                const ch = art.px[y][x]
                const c = hex(pal[ch] || '#ff00ff')
                const shade = s => c.map(v => v * s)
                const X0 = x - 8; const X1 = X0 + 1
                const Y1 = (H - y) - 8; const Y0 = Y1 - 1
                const Z0 = -0.5; const Z1 = 0.5
                face([[X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]], [0, 0, 1], c)
                face([[X1, Y0, Z0], [X0, Y0, Z0], [X0, Y1, Z0], [X1, Y1, Z0]], [0, 0, -1], shade(0.8))
                if (!solid(x - 1, y)) face([[X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0]], [-1, 0, 0], shade(0.7))
                if (!solid(x + 1, y)) face([[X1, Y0, Z1], [X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1]], [1, 0, 0], shade(0.7))
                if (!solid(x, y - 1)) face([[X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0]], [0, 1, 0], shade(0.9))
                if (!solid(x, y + 1)) face([[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1]], [0, -1, 0], shade(0.6))
            }
        }
        const g = new k.BufferGeometry()
        g.setAttribute('position', new k.Attr(pos, 3))
        g.setAttribute('normal', new k.Attr(nor, 3))
        g.setAttribute('color', new k.Attr(col, 3))
        const mat = new k.Mat({ vertexColors: true, roughness: 0.8, metalness: 0.1 })
        const mesh = new k.Mesh(g, mat)
        const s = 0.62
        mesh.scale.set(s, s, s)
        const holder = new k.Group()
        holder.add(mesh)
        holder.userData = { name, mat, glint: !!art.glint, glow: art.glow || null, mesh }
        if (art.glow && mat.emissive) { mat.emissive.set(art.glow); mat.emissiveIntensity = 0.5 }
        if (art.glint && mat.emissive) { mat.emissive.set('#8a3cff'); mat.emissiveIntensity = 0.0 }
        return holder
    }

    // Chispas (cubitos que saltan y se apagan)
    function buildSparks (viewer, n = 10) {
        const k = grabCtors(viewer)
        const grp = new k.Group()
        const parts = []
        for (let i = 0; i < n; i++) {
            const m = new k.Mesh(new k.Box(0.45, 0.45, 0.45), new k.Mat({ color: 0xffb020, emissive: 0xff8a00, emissiveIntensity: 2.2, transparent: true }))
            m.visible = false
            grp.add(m)
            parts.push({ m, vx: 0, vy: 0, vz: 0, life: 0 })
        }
        grp.userData.parts = parts
        return grp
    }
    function burst (sparks, power = 1) {
        for (const p of sparks.userData.parts) {
            p.m.position.set(0, 0, 0)
            p.vx = (Math.random() - 0.5) * 14 * power
            p.vy = (Math.random() * 10 + 4) * power
            p.vz = (Math.random() * 8 + 2) * power
            p.life = 0.35 + Math.random() * 0.35
            p.m.visible = true
            p.m.material.opacity = 1
        }
    }
    function stepSparks (sparks, dt) {
        for (const p of sparks.userData.parts) {
            if (p.life <= 0) { p.m.visible = false; continue }
            p.life -= dt
            p.vy -= 30 * dt
            p.m.position.x += p.vx * dt
            p.m.position.y += p.vy * dt
            p.m.position.z += p.vz * dt
            p.m.material.opacity = Math.max(0, Math.min(1, p.life * 3))
        }
    }

    // ---------- Montaje en la mano ----------
    // Mano: el brazo de skinview3d tiene el pivote en el hombro y la mano a y = -10.
    function hand (arm, item, opts = {}) {
        if (!item) return null
        item.position.set(opts.x || 0, -9.6, opts.z != null ? opts.z : 1.2)
        // El item sale hacia adelante de la mano, como en Minecraft en tercera persona
        item.rotation.set(opts.rx || 0, opts.ry || 0, opts.rz || 0)
        const m = item.userData.mesh
        // agarrar por el mango (abajo a la izquierda del dibujo)
        m.position.set(opts.gx != null ? opts.gx : 3.2, opts.gy != null ? opts.gy : 3.2, 0)
        if (opts.flip) m.rotation.y = Math.PI
        arm.add(item)
        return item
    }

    function clearHands (viewer) {
        const sk = viewer.playerObject.skin
        for (const arm of [sk.rightArm, sk.leftArm, sk.head, viewer.playerObject]) {
            for (const ch of [...arm.children]) if (ch.userData && ch.userData.bautiItem) arm.remove(ch)
        }
    }
    function tag (o) { if (o) o.userData.bautiItem = true; return o }

    const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    // respiracion y peso, comun a todos
    function alive (p, t, amt = 1) {
        const sk = p.skin
        const br = Math.sin(t * 1.6)
        sk.body.rotation.x = 0.02 * br * amt
        sk.head.rotation.x = 0
        sk.head.rotation.y = 0
        sk.head.rotation.z = 0
        sk.rightLeg.rotation.set(0, 0, 0.03); sk.leftLeg.rotation.set(0, 0, -0.03)
        sk.rightArm.rotation.set(0, 0, -0.05 - 0.03 * br); sk.leftArm.rotation.set(0, 0, 0.05 + 0.03 * br)
        sk.body.rotation.y = 0
        p.position.y = 0.15 * br * amt
        p.rotation.z = 0
    }

    // Apunta un item: tilt 0 = vertical, positivo = se inclina hacia la cámara (compensa el ángulo del brazo)
    function aim (item, arm, tilt) { if (item) item.rotation.x = tilt - arm.rotation.x }

    // ---------- Poses por personaje ----------
    // Convencion skinview3d: rotation.x negativa en un brazo = levantarlo hacia la camara;
    // rotation.z negativa en el brazo derecho (positiva en el izquierdo) = abrirlo hacia afuera.
    const RIGS = {
        // TakeoutBard: látigo en la derecha que restalla, carrito colgando en la izquierda, actitud de showman
        Showman: {
            still: 1.45,
            setup (v, s) {
                s.r = hand(v.playerObject.skin.rightArm, tag(buildItem(v, 'whip')), { rz: Math.PI / 4 })
                s.l = hand(v.playerObject.skin.leftArm, tag(buildItem(v, 'minecart')), { rx: 0, gx: 0, gy: -3, z: 1.5 })
            },
            pose (p, t, s) {
                alive(p, t)
                const sk = p.skin
                const cyc = (t % 3.2) / 3.2
                let a, tilt
                if (cyc < 0.5) { const e = ease(cyc / 0.5); a = -0.4 - e * 2.3; tilt = -0.2 - e * 0.9 } // lo levanta para atrás
                else if (cyc < 0.6) { const e = ease((cyc - 0.5) / 0.1); a = -2.7 + e * 1.6; tilt = -1.1 + e * 2.6 } // ¡zas!
                else { const e = ease(Math.min(1, (cyc - 0.6) / 0.4)); a = -1.1 + e * 0.7; tilt = 1.5 - e * 1.7 }
                sk.rightArm.rotation.x = a
                sk.rightArm.rotation.z = -0.2
                aim(s.r, sk.rightArm, tilt)
                sk.leftArm.rotation.x = -0.15 + Math.sin(t * 1.6) * 0.04
                sk.leftArm.rotation.z = 0.12
                sk.head.rotation.y = 0.3 + Math.sin(t * 0.7) * 0.12
                sk.head.rotation.x = -0.12
                sk.rightLeg.rotation.x = 0.15; sk.leftLeg.rotation.x = -0.12
                sk.body.rotation.y = (cyc > 0.5 && cyc < 0.65) ? 0.12 : 0
            }
        },
        // Brindon: levanta el tótem para mostrarlo, el pico al hombro
        Miner: {
            // Brindon03: pico de diamante al hombro en la izquierda, espada de netherite en la derecha
            still: 1.0,
            setup (v, s) {
                s.l = hand(v.playerObject.skin.leftArm, tag(buildItem(v, 'diamond_pickaxe')), { rx: -Math.PI + 0.3, gx: 3, gy: 3 })
                s.r = hand(v.playerObject.skin.rightArm, tag(buildItem(v, 'netherite_sword')), { rz: Math.PI / 4 })
            },
            pose (p, t, s) {
                alive(p, t)
                const sk = p.skin
                sk.leftArm.rotation.x = -2.5 + Math.sin(t * 1.6) * 0.05
                sk.leftArm.rotation.z = 0.35
                sk.rightArm.rotation.x = -1.1 + Math.sin(t * 1.2) * 0.05
                sk.rightArm.rotation.z = -0.25
                aim(s.r, sk.rightArm, 0.55)
                sk.head.rotation.y = 0.3 + Math.sin(t * 0.6) * 0.06
                sk.head.rotation.x = -0.18
                sk.rightLeg.rotation.x = 0.12; sk.leftLeg.rotation.x = -0.1
            }
        },
        // TH3_M0NK3Y: estira la antorcha de redstone hacia adelante para alumbrar la cueva, pólvora en la otra mano
        Explorer: {
            still: 1.2,
            setup (v, s) {
                s.r = hand(v.playerObject.skin.rightArm, tag(buildItem(v, 'redstone_torch')), { gx: 0, gy: 2.8, z: 0.8 })
                s.l = hand(v.playerObject.skin.leftArm, tag(buildItem(v, 'gunpowder')), { rx: 0, gx: 0, gy: 1, z: 1.4 })
            },
            pose (p, t, s) {
                alive(p, t, 0.6)
                const sk = p.skin
                const sweep = Math.sin(t * 0.8)
                sk.rightArm.rotation.x = -1.4 + Math.sin(t * 1.3) * 0.06
                sk.rightArm.rotation.z = -0.55 + sweep * 0.2
                aim(s.r, sk.rightArm, 0.15)
                const bounce = Math.abs(Math.sin(t * 2.2))
                sk.leftArm.rotation.x = -0.6 - bounce * 0.25
                sk.leftArm.rotation.z = 0.12
                if (s.l) s.l.position.y = -9.6 + bounce * 2.2
                sk.head.rotation.y = -0.35 + sweep * 0.25
                sk.head.rotation.x = 0.05
                sk.body.rotation.x = 0.1
                sk.rightLeg.rotation.x = -0.3; sk.leftLeg.rotation.x = 0.25
                p.position.y -= 0.5
            }
        },
        // _franco1891: raspa la espada de netherite encantada contra el mechero y saltan chispas
        Sparks: {
            still: 0.3,
            setup (v, s) {
                s.r = hand(v.playerObject.skin.rightArm, tag(buildItem(v, 'netherite_sword')), { rz: Math.PI / 4 })
                s.l = hand(v.playerObject.skin.leftArm, tag(buildItem(v, 'flint_and_steel')), { gx: 1, gy: 1 })
                s.sp = tag(buildSparks(v, 16))
                s.sp.position.set(0, 3, 9)
                v.playerObject.add(s.sp)
                s.last = -1; s.prevT = null
            },
            pose (p, t, s) {
                alive(p, t)
                const sk = p.skin
                const cyc = (t % 1.8) / 1.8
                const strike = cyc < 0.18 ? ease(cyc / 0.18) : 1 - ease(Math.min(1, (cyc - 0.18) / 0.82))
                sk.rightArm.rotation.x = -1.0 - (1 - strike) * 0.5
                sk.rightArm.rotation.y = 0
                sk.rightArm.rotation.z = 0.15 + strike * 0.35
                aim(s.r, sk.rightArm, 0.35 + strike * 0.9)
                sk.leftArm.rotation.x = -1.0
                sk.leftArm.rotation.z = -0.3
                aim(s.l, sk.leftArm, 0.2)
                sk.head.rotation.x = 0.3
                sk.head.rotation.y = 0.1
                sk.rightLeg.rotation.x = 0.12; sk.leftLeg.rotation.x = -0.1
                if (s.r && s.r.userData.mat.emissive) s.r.userData.mat.emissiveIntensity = 0.3 + 0.25 * Math.sin(t * 4)
                const dt = s.prevT == null ? 0 : Math.max(0, Math.min(0.1, t - s.prevT))
                s.prevT = t
                const n = Math.floor(t / 1.8)
                if (n !== s.last && cyc > 0.15) { s.last = n; burst(s.sp) }
                stepSparks(s.sp, dt)
            }
        },
        // m1la_01 (Mila): un tótem en cada mano, levantados como mostrando que no se muere más
        Totems: {
            still: 0.65,
            setup (v, s) {
                s.r = hand(v.playerObject.skin.rightArm, tag(buildItem(v, 'totem')), { gx: 0, gy: 3.6, z: 1.6 })
                s.l = hand(v.playerObject.skin.leftArm, tag(buildItem(v, 'totem')), { gx: 0, gy: 3.6, z: 1.6 })
            },
            pose (p, t, s) {
                alive(p, t)
                const sk = p.skin
                const b = Math.sin(t * 2.4)
                sk.rightArm.rotation.x = -1.95 + b * 0.12
                sk.rightArm.rotation.z = -0.5
                sk.leftArm.rotation.x = -1.95 - b * 0.12
                sk.leftArm.rotation.z = 0.5
                aim(s.r, sk.rightArm, 0.1)
                aim(s.l, sk.leftArm, 0.1)
                if (s.r) s.r.rotation.y = Math.sin(t * 1.6) * 0.5
                if (s.l) s.l.rotation.y = -Math.sin(t * 1.6) * 0.5
                sk.head.rotation.x = -0.15
                sk.head.rotation.y = Math.sin(t * 0.7) * 0.12
                sk.rightLeg.rotation.z = 0.08; sk.leftLeg.rotation.z = -0.08
                p.position.y += Math.max(0, b) * 0.4
            }
        },
        // Praisedermine12: el dueño, manos atrás, mentón arriba, escribiendo en el chat
        Boss: {
            live: true, // Praise sí se mueve: escribe el comando con las manos
            setup () {},
            pose (p, t) {
                alive(p, t, 0.4)
                const sk = p.skin
                const r = Math.max(0, Math.sin(t * 17)) ; const l = Math.max(0, Math.sin(t * 17 + 2.1))
                const pause = (t % 4.5) > 3.2 ? 0 : 1 // tipea, para, vuelve a tipear
                sk.rightArm.rotation.x = -1.05 - r * 0.16 * pause
                sk.rightArm.rotation.z = 0.08
                sk.rightArm.rotation.y = 0
                sk.leftArm.rotation.x = -1.05 - l * 0.16 * pause
                sk.leftArm.rotation.z = -0.08
                sk.leftArm.rotation.y = 0
                sk.head.rotation.x = 0.28
                sk.head.rotation.y = Math.sin(t * 0.6) * 0.05
                sk.body.rotation.x = 0.06
            }
        },
        // Nahuchispi (sin items por ahora): señala a cámara, canchero
        Pointer: {
            still: 1.6,
            setup () {},
            pose (p, t) {
                alive(p, t)
                const sk = p.skin
                const cyc = (t % 4) / 4
                const up = cyc < 0.2 ? ease(cyc / 0.2) : cyc < 0.75 ? 1 : 1 - ease((cyc - 0.75) / 0.25)
                sk.rightArm.rotation.x = -0.1 - up * 1.45
                sk.rightArm.rotation.z = -0.05
                sk.leftArm.rotation.x = 0.1; sk.leftArm.rotation.z = 0.15
                sk.head.rotation.y = -0.1 + Math.sin(t * 0.7) * 0.08
                sk.head.rotation.z = up * 0.08
                sk.rightLeg.rotation.x = 0.08; sk.leftLeg.rotation.x = -0.08
            }
        }
    }

    const api = {
        RIGS,
        ART,
        // Aplica la pose `name` al viewer. Devuelve true si la manejó.
        apply (skinview3d, viewer, name) {
            const rig = RIGS[name]
            clearHands(viewer)
            if (!rig || !skinview3d.FunctionAnimation) return false
            const state = {}
            try { rig.setup(viewer, state) } catch (e) { console.warn('[Showcase] items', e) }
            // Por ahora quietos: se congela la pose en un cuadro lindo (salvo los que tienen live)
            const T0 = rig.live ? null : (rig.still != null ? rig.still : 1)
            viewer.animation = new skinview3d.FunctionAnimation((player, progress) => rig.pose(player, T0 == null ? progress : T0, state))
            viewer.animation.speed = 1
            return true
        },
        clear: clearHands
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = api
    if (typeof window !== 'undefined') window.BautiItems = api
})()
