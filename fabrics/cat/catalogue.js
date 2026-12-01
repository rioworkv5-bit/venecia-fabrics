/* Venecia pop-up catalogue: mount(stage, {data, base, tex, still}) -> {choose, move, view, replay, pause} */
(() => {
  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); }, lerp = (a, b, k) => a + (b - a) * k, spring = (x, d, f) => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-(d || 7) * x) * Math.cos((f || 13) * x);
  const img = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
  const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  window.VeneciaBook = { mount(stage, o) {
    const T = window.THREE, base = o.base || '', texdir = o.tex || 'tex/', still = !!o.still, phone = innerWidth < 860, data = o.data, cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none'; stage.append(cv);
    const renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap;
    const scene = new T.Scene(); scene.background = new T.Color('#6d5d4c'); const cam = new T.PerspectiveCamera(30, 1, .2, 60), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), loader = new T.TextureLoader();
    const tex = (u, srgb) => new Promise((ok) => { let n = 0; const l = () => loader.load(u + (n ? '?r=' + n : ''), (t) => { if (srgb !== false) t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; ok(t); }, undefined, () => { if (++n < 5) setTimeout(l, 600 * n); else ok(null); }); l(); });

    /* light: late sun from behind the room, through its window, and the soft light of the hall */
    scene.add(new T.HemisphereLight('#fffaf2', '#c9b9a6', 1.95));
    const sun = new T.DirectionalLight('#ffecd2', 2.2); sun.position.set(-3.3, 5.6, -7.2); sun.target.position.set(0, .5, -.6); scene.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1536 : 2048, phone ? 1536 : 2048); Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 3.4, bottom: -3.4, near: 1, far: 17 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 4; sun.shadow.blurSamples = 14;
    const fill = new T.DirectionalLight('#fff4e6', .55); fill.position.set(2, 4, 6); scene.add(fill);
    const std = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m || 0 });

    /* table and the hall behind it, out of focus */
    const fade = document.createElement('canvas'); fade.width = 256; fade.height = 192; { const g = fade.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 192); g.filter = 'blur(13px)'; g.fillStyle = '#fff'; g.fillRect(28, 28, 200, 136); }
    const tableM = new T.MeshStandardMaterial({ color: '#8d6a4e', roughness: .62, transparent: true, alphaMap: new T.CanvasTexture(fade) }), table = new T.Mesh(new T.PlaneGeometry(17, 13), tableM); table.rotation.x = -Math.PI / 2; table.receiveShadow = true; table.renderOrder = -1; scene.add(table);
    const sky = new T.Mesh(new T.CylinderGeometry(19, 19, 24, 64, 1, true), new T.MeshBasicMaterial({ color: '#8b7a66', side: T.BackSide, depthWrite: false })); sky.position.y = 2.2; sky.renderOrder = -3; scene.add(sky);
    const ctex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = aniso; return { c, g: c.getContext('2d'), tx }; };
    const contact = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = 'rgba(20,10,4,.75)'; g.fillRect(22, 22, 84, 84); const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .004; scene.add(m); return m; })();

    /* book: W along the gutter, D deep each half. local x = away from the reader, z = right, y up */
    const D = 2.16, W = 3.5, TH = .20, NX = 40, book = new T.Group(), PAPER = '#f3eee4'; book.rotation.y = Math.PI / 2; scene.add(book);
    const near = ctex(1400, 864), far = ctex(1400, 864), cover = ctex(1400, 880), edge = ctex(8, 128);
    for (let i = 0; i < 128; i++) { const v = 192 + Math.round(28 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1)); edge.g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; edge.g.fillRect(0, i, 8, 1); } edge.tx.wrapS = edge.tx.wrapT = T.RepeatWrapping; edge.tx.needsUpdate = true;
    const dip = (s, k) => TH - k * (.13 * Math.exp(-10 * s) + .018 * s), pageM = (tx) => new T.MeshStandardMaterial({ map: tx, roughness: .82, side: T.DoubleSide }), edgeM = new T.MeshStandardMaterial({ map: edge.tx, roughness: .9, side: T.DoubleSide }), black = std('#141312', .6), coverM = new T.MeshStandardMaterial({ map: cover.tx, roughness: .9 });
    function half(dir, tx) {
      const g = new T.Group(), pg = new T.PlaneGeometry(D, W, NX, 1), p = new T.Mesh(pg, pageM(tx)); p.receiveShadow = p.castShadow = true; g.add(p); if (dir < 0) { const q = pg.index.array; for (let i = 0; i < q.length; i += 3) { const z = q[i]; q[i] = q[i + 1]; q[i + 1] = z; } }
      const bg = new T.BufferGeometry(), n = NX + 1, pos = new Float32Array((n * 4 + 4) * 3), uv = new Float32Array((n * 4 + 4) * 2), ix = []; for (const f of [0, 1]) for (let i = 0; i < NX; i++) { const a = f * n * 2 + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const e = n * 4; ix.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); bg.setAttribute('position', new T.BufferAttribute(pos, 3)); bg.setAttribute('uv', new T.BufferAttribute(uv, 2)); bg.setIndex(ix); const bm = new T.Mesh(bg, edgeM); bm.castShadow = bm.receiveShadow = true; g.add(bm);
      const c = new T.Mesh(new T.BoxGeometry(D + .06, .022, W + .12), [black, black, black, dir > 0 ? coverM : black, black, black]); c.position.set(dir * (D + .06) / 2, -.011, 0); c.castShadow = c.receiveShadow = true; g.add(c);
      if (dir > 0) { const u = c.geometry.attributes.uv, q = c.geometry.attributes.position; for (let i = 12; i < 16; i++) u.setXY(i, q.getZ(i) / (W + .12) + .5, .5 - q.getX(i) / (D + .06)); }
      g.userData.shape = (k) => { const a = pg.attributes.position, u = pg.attributes.uv;
        for (let j = 0; j < 2; j++) for (let i = 0; i <= NX; i++) { const s = i / NX, id = j * (NX + 1) + i; a.setXYZ(id, dir * s * D, dip(s, k) + .002, j ? W / 2 : -W / 2); u.setXY(id, j, dir > 0 ? s : 1 - s); }
        a.needsUpdate = u.needsUpdate = true; pg.computeVertexNormals(); { const nn = pg.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); }
        for (const f of [0, 1]) for (let i = 0; i <= NX; i++) { const s = i / NX, b = f * n * 2 + i * 2, z = f ? W / 2 : -W / 2; pos.set([dir * s * D, dip(s, k), z, dir * s * D, 0, z], b * 3); uv.set([0, dip(s, k) * 6, 0, 0], b * 2); }
        pos.set([dir * D, dip(1, k), W / 2, dir * D, 0, W / 2, dir * D, dip(1, k), -W / 2, dir * D, 0, -W / 2], e * 3); uv.set([0, dip(1, k) * 6, 0, 0, 1, dip(1, k) * 6, 1, 0], e * 2); bg.attributes.position.needsUpdate = bg.attributes.uv.needsUpdate = true; bg.computeVertexNormals(); bg.computeBoundingSphere(); pg.computeBoundingSphere(); };
      return g;
    }
    const front = half(-1, near.tx), hinge = new T.Group(), back = half(1, far.tx); book.position.y = .022; book.add(front); hinge.position.y = TH; back.position.y = -TH; hinge.add(back); book.add(hinge);
    const spine = new T.Mesh(new T.BoxGeometry(.03, 1, W + .12), black); spine.castShadow = true; book.add(spine);
    const blank = ctex(8, 8), sheets = []; for (const p of [blank, far]) { p.g.fillStyle = PAPER; p.g.fillRect(0, 0, 1400, 900); p.tx.needsUpdate = true; }
    for (let i = 0; i < 4; i++) { const g = new T.PlaneGeometry(D, W, NX, 1), m = new T.Mesh(g, pageM(blank.tx)); m.castShadow = m.receiveShadow = true; m.visible = false; m.frustumCulled = false; book.add(m); sheets.push({ g, m }); }
    const bend = (s, f, lift) => { const a = s.g.attributes.position, ph = f * Math.PI, b = Math.sin(ph), ds = D / NX; let x = 0, y = dip(0, 1) + lift; for (let i = 0; i <= NX; i++) { for (let j = 0; j < 2; j++) a.setXYZ(j * (NX + 1) + i, x, y, j ? W / 2 : -W / 2); const u = i / NX, th = ph - b * 1.4 * (.28 - u); x += Math.cos(th) * ds; y += Math.sin(th) * ds + (1 - b) * (dip(u + 1 / NX, 1) - dip(u, 1)); } a.needsUpdate = true; s.g.computeVertexNormals(); };

    /* the room that stands up out of the far page. its soft light is baked, the sun and the blind are live */
    const room = new T.Group(); room.position.set(0, .022 + dip(.5, 1) - .004, -.30); scene.add(room);
    const OW = 1.86, OH = 1.36, SILL = .12, CX = .20, G = {}; const none = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); none.needsUpdate = true;
    function part(name, d) {
      const f = (s, C) => new C(bytes(s)), P = f(d.pos, Uint16Array), p = new Float32Array(P.length); for (let i = 0; i < P.length; i++) p[i] = d.lo[i % 3] + P[i] / 65535 * d.s[i % 3];
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(f(d.nor, Int8Array), 3, true)); const uv = f(d.uv, Uint16Array); g.setAttribute('uv', new T.BufferAttribute(uv, 2, true)); g.setIndex(new T.BufferAttribute(f(d.idx, d.wide ? Uint32Array : Uint16Array), 1));
      const m = new T.MeshStandardMaterial({ roughness: .95, emissive: '#fff', emissiveIntensity: 1.06, aoMap: none }), me = new T.Mesh(g, m), q = new T.Group(); me.castShadow = me.receiveShadow = true; q.position.set(...d.t); q.add(me); room.add(q); G[name] = q; q.userData.mat = m;
      if (name === 'furn') { try { const ix = g.index.array, n = p.length / 3, par = new Int32Array(n).map((_, i) => i), find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[b] = a; }, seen = new Map();
        for (let i = 0; i < n; i++) { const k = Math.round(p[i * 3] * 400) + ',' + Math.round(p[i * 3 + 1] * 400) + ',' + Math.round(p[i * 3 + 2] * 400), o = seen.get(k); if (o === undefined) seen.set(k, i); else uni(o, i); }
        for (let i = 0; i < ix.length; i += 3) { uni(ix[i], ix[i + 1]); uni(ix[i], ix[i + 2]); }
        let cl = new Map(); for (let i = 0; i < ix.length; i += 3) { const c = find(ix[i]); let o = cl.get(c); if (!o) cl.set(c, o = { t: [], lo: [9, 9, 9], hi: [-9, -9, -9] }); o.t.push(ix[i], ix[i + 1], ix[i + 2]); for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) { const v = p[ix[i + k] * 3 + a]; if (v < o.lo[a]) o.lo[a] = v; if (v > o.hi[a]) o.hi[a] = v; } }
        cl = [...cl.values()]; const near = (a, b) => [0, 1, 2].every((k) => a.lo[k] - .035 < b.hi[k] && b.lo[k] - .035 < a.hi[k]);
        for (let again = true; again;) { again = false; for (let i = 0; i < cl.length && !again; i++) for (let j = i + 1; j < cl.length; j++) if (near(cl[i], cl[j])) { const a = cl[i], b = cl[j]; for (const v of b.t) a.t.push(v); for (let k = 0; k < 3; k++) { a.lo[k] = Math.min(a.lo[k], b.lo[k]); a.hi[k] = Math.max(a.hi[k], b.hi[k]); } cl.splice(j, 1); again = true; break; } }
        if (cl.length > 1 && cl.length < 40) { cl.sort((a, b) => (a.hi[1] - a.lo[1] < .04 ? -1 : 0) - (b.hi[1] - b.lo[1] < .04 ? -1 : 0) || (a.lo[2] + a.hi[2]) - (b.lo[2] + b.hi[2]) || a.lo[0] - b.lo[0]); q.remove(me); q.userData.items = cl.map((c) => { const gg = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) gg.setAttribute(k, g.attributes[k]); gg.setIndex(c.t); gg.computeBoundingSphere(); const mm = new T.Mesh(gg, m), piv = new T.Group(), P = [(c.lo[0] + c.hi[0]) / 2, c.lo[1], (c.lo[2] + c.hi[2]) / 2]; mm.castShadow = mm.receiveShadow = true; mm.frustumCulled = false; mm.position.set(-P[0], -P[1], -P[2]); piv.position.set(...P); piv.add(mm); q.add(piv); return piv; }); }
      } catch (e) {} }
      return Promise.all([tex(base + name + '_a.webp'), tex(base + name + '_l.webp')]).then(([a, l]) => { for (const t of [a, l]) if (t) t.flipY = false; if (name === 'furn') m.side = T.DoubleSide; m.map = a; m.emissiveMap = l; m.needsUpdate = true; });
    }

    /* the blind on the back wall */
    const BW = OW + .12, TOP = SILL + OH + .13, BOT = SILL + .025, TR = .052, BZ = .012, US = 1.5, blind = new T.Group(), metal = std('#e9e6df', .4), put = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; blind.add(m); return m; }; blind.position.set(CX, 0, 0);
    for (const s of [-1, 1]) put(new T.Mesh(new T.BoxGeometry(.014, .13, .12), metal), s * (BW / 2 + .014), TOP, .06);
    const roll = put(new T.Mesh(new T.CylinderGeometry(1, 1, BW, 48, 1, true), std('#ccc', .9)), 0, TOP, .062); roll.rotation.z = Math.PI / 2;
    const cg = new T.PlaneGeometry(BW, 1, 2, 60), cf = put(new T.Mesh(cg, std('#ccc', .9)), 0, 0, 0), cb = put(new T.Mesh(cg, std('#ccc', .9)), 0, 0, 0); cf.castShadow = false; const rail = put(new T.Mesh(new T.BoxGeometry(BW, .034, .02), metal), 0, 0, 0);
    const sw = new T.Mesh(new T.BoxGeometry(.62, .012, .62), std('#ccc', .95)); sw.castShadow = sw.receiveShadow = true; sw.visible = false; sw.rotation.y = -.2; scene.add(sw);
    const rt = new T.WebGLRenderTarget(960, 700); rt.texture.colorSpace = T.SRGBColorSpace; const ocam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 40), printM = new T.MeshBasicMaterial({ map: rt.texture, transparent: true, depthWrite: false }), printP = new T.Mesh(new T.PlaneGeometry(1, 1), printM); printP.rotation.x = -Math.PI / 2; printP.visible = false; printP.renderOrder = 2; scene.add(printP); let snapped = false;
    function snap() { if (!G.back) return; const keep = [table, sky, contact, book, sw, printP].map((o) => [o, o.visible]), sc = room.scale.clone(), rv = room.visible, bg = scene.background; keep.forEach(([o]) => { o.visible = false; }); stand(1); room.visible = true; scene.background = null; scene.updateMatrixWorld(true);
      const bx = new T.Box3().setFromObject(room), c = bx.getCenter(new T.Vector3()), sz = bx.getSize(new T.Vector3()), m = 1.03; ocam.left = -sz.x / 2 * m; ocam.right = sz.x / 2 * m; ocam.top = sz.y / 2 * m; ocam.bottom = -sz.y / 2 * m; ocam.position.set(c.x, c.y + sz.y * .9, bx.max.z + 8); ocam.lookAt(c.x, c.y, c.z); ocam.updateProjectionMatrix();
      const a = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, ocam); renderer.setRenderTarget(null); renderer.setClearAlpha(a); scene.background = bg; keep.forEach(([o, v]) => { o.visible = v; }); room.scale.copy(sc); room.visible = rv;
      let h = Math.min(sz.z * .98, sz.x * .9 * rt.height / rt.width), w = h * rt.width / rt.height; printP.scale.set(w, h, 1); printP.position.set(c.x, room.position.y + .008, c.z); }
    let drop = .02; const cache = {}, cloth = (f) => cache[f.code] ||= tex(texdir + f.code + '-room_s.webp').then((t) => { if (t) t.wrapS = t.wrapT = T.MirroredRepeatWrapping; return t; });
    function setMats(f, tx) {
      const c = new T.Color(`rgb(${f.rgb})`), glow = f.open ? .62 : .20, op = { map: tx, color: tx ? '#fff' : c, roughness: .92, bumpMap: tx, bumpScale: .8, transparent: !!(f.open && tx), alphaTest: f.open && tx ? .04 : 0 };
      const a = new T.MeshStandardMaterial({ ...op, emissive: '#ffe6c6', emissiveIntensity: glow, emissiveMap: tx, side: T.FrontSide });
      a.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPos = position.xy;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPos;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec2 w = vec2(${(OW / 2).toFixed(3)}, ${(OH / 2).toFixed(3)}); vec2 q = abs(vec2(vPos.x, vPos.y - ${(SILL + OH / 2).toFixed(3)})); float m = (1. - smoothstep(w.x - .07, w.x - .01, q.x)) * (1. - smoothstep(w.y - .07, w.y - .01, q.y)); m *= mix(.45, 1., smoothstep(.012, .05, q.x)); totalEmissiveRadiance *= m * (.82 + .22 * (vPos.y - ${SILL.toFixed(3)})); }`); };
      a.customProgramCacheKey = () => 'cloth'; cf.material = a; cb.material = new T.MeshStandardMaterial({ ...op, map: f.open ? tx : null, color: f.open ? op.color : '#dedbd4', bumpMap: null, side: T.BackSide });
      const b = tx && tx.clone(); if (b) { b.needsUpdate = true; b.rotation = Math.PI / 2; b.repeat.set(2 * Math.PI * TR / US, BW / US); } roll.material = new T.MeshStandardMaterial({ map: b, color: b ? '#fff' : c, roughness: .9 }); { const q = tx && tx.clone(); if (q) { q.needsUpdate = true; q.repeat.set(.62 / US, .62 / US); } sw.material = new T.MeshStandardMaterial({ map: q, color: q ? '#fff' : c, roughness: .95, bumpMap: q, bumpScale: 1.2 }); }
    }
    function setDrop(d) { drop = d; const R = TR + .012 * (1 - d), z = .062 + R, len = lerp(.075, TOP - BOT, d), a = cg.attributes.position, u = cg.attributes.uv; for (let i = 0; i < a.count; i++) { const v = Math.floor(i / 3) / 60, x = (i % 3 - 1) * BW / 2; a.setXYZ(i, x, TOP - v * len, z); u.setXY(i, x / US + .5, (len - v * len) / US); } a.needsUpdate = u.needsUpdate = true; cg.computeBoundingSphere(); roll.scale.set(R, 1, R); rail.position.set(0, TOP - len - .016, z); }
    cg.setAttribute('normal', new T.BufferAttribute(new Float32Array(cg.attributes.position.count * 3).map((_, i) => i % 3 === 2 ? 1 : 0), 3));

    /* printing */
    const logos = {}, fam = 'Montserrat, Arial, sans-serif', spaced = (g, s, x, y, tr) => { for (const ch of s) { g.fillText(ch, x, y); x += g.measureText(ch).width + tr; } return x; };
    async function print(f) {
      const list = data.filter((x) => x.collection === f.collection), ims = await Promise.all(list.map((x) => cache['c' + x.code] ||= img(texdir + x.code + '-chip.jpg'))), g = near.g; if (f !== cur) return; g.fillStyle = PAPER; g.fillRect(0, 0, 1400, 864);
      { const me = ims[list.indexOf(f)], sx = 124, sy = 214, sq = 150; if (me) g.drawImage(me, sx, sy, sq, sq); g.fillStyle = `rgb(${f.rgb})`; g.fillRect(sx, sy + sq + 14, sq, sq); g.strokeStyle = '#b8b1a6'; g.lineWidth = 1; g.strokeRect(sx, sy, sq, sq); g.strokeRect(sx, sy + sq + 14, sq, sq); const tx = 318; g.fillStyle = '#161617'; g.font = `700 82px ${fam}`; spaced(g, 'ROLLER BLIND', tx, 292, 4); g.font = `500 60px ${fam}`; spaced(g, f.code, tx + 2, 366, 3); g.fillStyle = '#3a3632'; g.font = `600 23px ${fam}`; g.fillText('Specifications:', tx + 4, 424); g.fillStyle = '#55504a'; g.font = `400 23px ${fam}`; ['Collection ' + f.collection, (f.open ? 'Open' : 'Closed') + ' weave fabric', 'Made to measure'].forEach((l, i) => g.fillText(l, tx + 4, 460 + i * 33)); }
      if (logos.b) { const w = 210; g.drawImage(logos.b, 1400 - 124 - w, 640, w, w * logos.b.height / logos.b.width); }
      const gap = 16, sz = 92; list.forEach((x, i) => { const px = 124 + i * (sz + gap), py = 610, sel = x === f; if (ims[i]) g.drawImage(ims[i], px, py, sz, sz); g.strokeStyle = '#b8b1a6'; g.lineWidth = 1; g.strokeRect(px, py, sz, sz); if (sel) { g.strokeStyle = '#161617'; g.lineWidth = 3; g.strokeRect(px - 6, py - 6, sz + 12, sz + 12); } g.fillStyle = sel ? '#161617' : '#55504a'; g.font = `${sel ? 600 : 500} 20px ${fam}`; g.fillText(x.code.split('-')[1], px, py + sz + 30); }); near.tx.needsUpdate = true;
    }
    function printCover() { const g = cover.g; g.fillStyle = '#161514'; g.fillRect(0, 0, 1400, 880); if (logos.w) { const w = 560, h = w * logos.w.height / logos.w.width; g.drawImage(logos.w, 700 - w / 2, 400 - h / 2, w, h); } g.fillStyle = '#b9b4ab'; g.font = `500 26px ${fam}`; const s = 'FABRIC COLLECTION', w = [...s].reduce((a, c) => a + g.measureText(c).width + 8, -8); spaced(g, s, 700 - w / 2, 700, 8); cover.tx.needsUpdate = true; }

    /* 0-1.9 cover, 1.2-3.2 sheets, 3.1-5 walls, 4.6-5.8 furniture, 5.4-7.2 blind */
    const END = 5.0; let fold = null, cur = null, t0 = null, done = false, want = .55, tw = null, az = .30, el = .36, zo = 1, taz = az, tel = el, tzo = 1, touched = false, on = true, ready = false;
    const rise = (x) => { x = Math.min(1, Math.max(0, x)); const q = 1 - x; return 1 - q * q * q * q + .9 * x * q * q * q; }; // fast out of the page, long soft settle, a breath of overshoot
    function stand(R) { if (!G.back) return; const u = lerp(.6, 1, R); room.scale.set(u, u * Math.max(.012, R), u); G.back.visible = G.left.visible = G.furn.visible = true; G.back.rotation.x = 0; G.back.scale.y = 1; G.left.rotation.z = 0; G.left.scale.y = 1; G.floor.scale.set(1, 1, 1); G.floor.position.z = 0; G.furn.scale.set(1, 1, 1); G.furn.position.z = 0; (G.furn.userData.items || []).forEach((q) => { q.visible = true; q.scale.setScalar(1); q.rotation.y = 0; }); }
    function pose(s) {
      const op = ease(s / 1.3), k = ease((s - .55) / .8); hinge.rotation.z = (1 - op) * Math.PI; front.userData.shape(k); back.userData.shape(k);
      book.position.z = lerp(-D / 2, 0, op); contact.scale.set((W + .12) * 1.5, lerp(D, D * 2, op) * 1.5 + .06, 1); const h = lerp(TH * 2 + .022, .022, op); spine.scale.y = h; spine.position.set(-.012 * (1 - op), h / 2 - .022, 0);
      sheets.forEach((q, i) => { const f = ease((s - 1.3) / .6); q.m.visible = i === 0 && s > 1.3 && s < 1.9 && k > .3; if (q.m.visible) bend(q, 1 - f, .006); });
      { const k2 = rise((s - 1.95) / .8); sw.visible = k2 > .001; sw.scale.setScalar(Math.max(.001, k2)); sw.position.set(1.02, .022 + TH + .012, 1.42); } if (!G.back) { room.visible = false; return; } if (!snapped && s > 1.2) { snapped = true; if (!tw) setDrop(want); snap(); }
      const R = rise((s - 2.45) / 1.25); stand(R); room.visible = R > .012; printP.visible = s > 1.6 && R < .8; printM.opacity = Math.min(1, Math.max(0, (s - 1.6) / .2)) * (1 - ease(R / .6)); if (!touched && !still) { const c = ease((s - 2.25) / 2.4); tzo = lerp(1, .78, c); tel = lerp(.36, .27, c); taz = lerp(.30, .36, c); }
      if (s < END && !tw && drop !== want) setDrop(want);
    }
    const size = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; new ResizeObserver(size).observe(stage); size();
    const ray = new T.Raycaster(), fpt = new T.Vector3(); let fw = 0, tfw = 0, tap = null;
    function focusAt(v) { fpt.copy(v); tfw = 1; const n = ((az + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; az = n; taz = Math.max(-.75, Math.min(.75, n)); tel = Math.min(tel, .42); touch(); }
    function look() { const d0 = 8.6 * Math.max(1, 1.28 / cam.aspect) * zo, ty = lerp(.46, .95, Math.min(1, (1 - zo) * 2.2 + .25)), tz = lerp(-.05, -1.2, Math.min(1, Math.max(0, (1 - zo) * 1.8))); const d = lerp(d0, 1.25 * Math.max(1, 1 / cam.aspect), fw), x = fpt.x * fw, y = lerp(ty, fpt.y, fw), z = lerp(tz, fpt.z, fw); cam.position.set(x + Math.sin(az) * Math.cos(el) * d, y + Math.sin(el) * d, z + Math.cos(az) * Math.cos(el) * d); cam.lookAt(x, y, z); }
    function frame(ms) {
      if (!on) return; requestAnimationFrame(frame); if (document.hidden || !ready) return;
      if (!done) { if (t0 === null) t0 = ms + 350; const s = still ? 99 : Math.max(0, (ms - t0) / 1000); pose(s); if (s > END) { done = true; setDrop(want); } }
      if (tw) { const k = Math.min(1, (performance.now() - tw.t) / tw.n); setDrop(lerp(tw.from, tw.to, ease(k))); if (k >= 1) { const th = tw.then; tw = null; if (th) th(); } }
      if (fold && G.back) { const e = ease((performance.now() - fold.t) / 380); stand(1 - e); room.visible = e < .97; printP.visible = e > .25; printM.opacity = ease((e - .25) / .6); if (!touched) { tzo = lerp(.78, 1, e); tel = lerp(.27, .36, e); } if (e >= 1) { setMats(fold.f, fold.tx); snap(); fold = null; done = false; t0 = ms - 1300; } }
      const idle = touched || still ? 0 : Math.sin(ms / 4200) * .16; az += (taz + idle - az) * .07; el += (tel - el) * .07; zo += (tzo - zo) * .07; fw += (tfw - fw) * .07; look(); renderer.render(scene, cam);
    }
    /* hands */
    const pts = new Map(); let dist = 0; const touch = () => { if (!touched && o.onTouch) o.onTouch(); touched = true; }, zoom = (k) => { if (k > tzo * 1.01) tfw = 0; tzo = Math.min(1.25, Math.max(.36, k)); };
    cv.addEventListener('pointerdown', (e) => { tap = pts.size ? null : [e.clientX, e.clientY]; pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) {} touch(); });
    cv.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const a = [...pts.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (dist) zoom(tzo * dist / d); dist = d; return; } taz -= dx * .0075; tel = Math.min(1.30, Math.max(.14, tel + dy * .005)); });
    const up = (e) => { if (tap && done && e.type === 'pointerup' && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 7) { const b = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const h = ray.intersectObjects(blind.children, false)[0]; if (h) focusAt(h.point); else tfw = 0; } tap = null; pts.delete(e.pointerId); dist = 0; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', (e) => { e.preventDefault(); touch(); zoom(tzo * Math.exp(e.deltaY * .001)); }, { passive: false });

    const api = {
      async choose(code) { const f = data.find((x) => x.code === code); if (!f || f === cur) return; const first = !cur; cur = f; const tx = await cloth(f); if (cur !== f) return; print(f); if (first || !done || still) { setMats(f, tx); return; } tw = null; fold = { t: performance.now(), d: drop, f, tx }; },
      drop(d) { want = d; tw = null; if (done) setDrop(d); }, zoomBy(f) { touch(); zoom(tzo * f); },
      furn(hex) { const m = G.furn && G.furn.userData.mat; if (m) { m.color.set(hex || '#ffffff'); m.emissive.set(hex || '#ffffff'); } },
      wall(hex) { for (const n of ['back', 'left']) { const m = G[n] && G[n].userData.mat; if (m) { m.color.set(hex || '#ffffff'); m.emissive.set(hex || '#ffffff'); } } },
      focus(name) { if (!done) return; if (!name) { tfw = 0; return; } const P = { bracket: [BW / 2 + .014, TOP, .06], roll: [-BW / 4, TOP, .062], rail: [0, rail.position.y, rail.position.z], cloth: [0, TOP - (TOP - rail.position.y) / 2, .08] }[name]; if (!P) return; scene.updateMatrixWorld(); focusAt(blind.localToWorld(new T.Vector3(...P))); },
      move(d) { want = d; tw = { from: drop, to: d, t: performance.now(), n: 1500 }; },
      view(a, e, z) { touch(); taz += ((a - taz + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; tel = e; tzo = z || 1; },
      replay() { t0 = null; done = false; tw = null; setDrop(.02); }, pause() { on = false; }, resume() { if (!on) { on = true; size(); requestAnimationFrame(frame); } },
      _: { settle: () => { az = taz; el = tel; zo = tzo; fw = tfw; },
        go: (a, e, z) => { touched = true; taz = az = a; tel = el = e; tzo = zo = z || 1; }, pose: (s) => { done = true; pose(s); if (s >= END) setDrop(want); }, set: setDrop, draw: () => { look(); renderer.render(scene, cam); }, sun, scene, renderer, G }
    };
    api.ready = (async () => {
      try { await Promise.race([Promise.all(['500 25px Montserrat', '600 104px Montserrat'].map((q) => document.fonts.load(q))), new Promise((ok) => setTimeout(ok, 2500))]); } catch (e) {}
      const rj = await fetch(base + 'room.json').then((r) => r.json()), ps = Object.entries(rj).map(([n, d]) => part(n, d)); G.back.add(blind); blind.position.z = BZ;
      const env = tex(base + 'env.jpg').then((t) => { if (t) { t.wrapS = T.RepeatWrapping; t.repeat.x = 2; t.offset.x = .25; sky.material.map = t; sky.material.color.set('#f1e9de'); sky.material.needsUpdate = true; } }), wood = tex(base + 'wood.webp').then((t) => { if (t) { t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.repeat.set(2, 3); tableM.map = t; tableM.color.set('#b99576'); tableM.needsUpdate = true; } });
      [logos.b, logos.w] = await Promise.all([img(base + 'logo_black.png'), img(base + 'logo_white.png')]); printCover(); if (cur) print(cur); setDrop(.02); await Promise.all([...ps, env, wood]); ready = true; pose(0); requestAnimationFrame(frame);
    })();
    api.ready.then(async () => { for (const x of data) await cloth(x); });
    return api;
  } };
})();
