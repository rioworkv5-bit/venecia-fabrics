/* Venecia roller blind in 3D, true size in metres, after the product pictures (L brackets, clutch with bead ring, wound roll,
   cloth falling behind the tube, flat white rail with end caps, bead chain with its oval weight).
   build({w, h, drop, chain}) -> parts. usda(parts, opt) -> text of a USD file. usdz(files) -> bytes. Works in Node and in the page. */
(function (root) {
  'use strict';
  const PI = Math.PI, TILE = .8, STRIP = .04;
  const M = () => ({ pos: [], nor: [], uv: [], idx: [] });
  function add(m, p, n, uv, ix) { const b = m.pos.length / 3; m.pos.push(...p.flat()); m.nor.push(...n.flat()); m.uv.push(...uv.flat()); for (const i of ix) m.idx.push(b + i); }
  const quad = (m, a, b, c, d, n, uv) => add(m, [a, b, c, d], [n, n, n, n], uv || [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3]);
  function box(m, x0, x1, y0, y1, z0, z1) {
    quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); quad(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]); quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]); quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  }
  // prism along x of a convex outline given counter-clockwise in (z, y); small chamfer c so that edges catch light
  function prism(m, out, x0, x1, c) {
    const n = out.length, cz = out.reduce((a, p) => a + p[0], 0) / n, cy = out.reduce((a, p) => a + p[1], 0) / n;
    const shr = out.map(([z, y]) => { const d = Math.hypot(z - cz, y - cy) || 1; return [z - (z - cz) / d * c, y - (y - cy) / d * c]; });
    const rings = [[x0, shr], [x0 + c, out], [x1 - c, out], [x1, shr]], nn = out.map((p, i) => { const a = out[(i + n - 1) % n], b = out[(i + 1) % n], tz = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tz, ty) || 1; let nz = ty / l, ny = -tz / l; if (nz * (p[0] - cz) + ny * (p[1] - cy) < 0) { nz = -nz; ny = -ny; } return [nz, ny]; });
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, [xa, A] = rings[r], [xb, B] = rings[r + 1], bx = r === 0 ? -.7 : r === 2 ? .7 : 0, k = bx ? .714 : 1, N = (q) => [bx, nn[q][1] * k, nn[q][0] * k];
      const P = [[xa, A[i][1], A[i][0]], [xb, B[i][1], B[i][0]], [xb, B[j][1], B[j][0]], [xa, A[j][1], A[j][0]]]; face(m, P, [N(i), N(i), N(j), N(j)]);
    }
    for (const [x, s] of [[x0, -1], [x1, 1]]) { const p = shr.map(([z, y]) => [x, y, z]), ix = []; for (let i = 1; i < n - 1; i++) ix.push(0, i, i + 1); fan(m, p, [s, 0, 0], ix); }
  }
  const cross = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function face(m, P, N, uv) { const f = dot(cross(P[0], P[1], P[2]), N[0]) + dot(cross(P[0], P[2], P[3]), N[0]) > 0; add(m, P, N, uv || P.map(() => [0, 0]), f ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]); }
  function fan(m, p, n, ix) { const f = dot(cross(p[ix[0]], p[ix[1]], p[ix[2]]), n) > 0, o = []; for (let i = 0; i < ix.length; i += 3) o.push(ix[i], ...(f ? [ix[i + 1], ix[i + 2]] : [ix[i + 2], ix[i + 1]])); add(m, p, p.map(() => n), p.map(() => [0, 0]), o); }
  const circle = (cz, cy, r, n) => Array.from({ length: n }, (_, i) => [cz + r * Math.cos(2 * PI * i / n), cy + r * Math.sin(2 * PI * i / n)]);
  const pill = (cz, cy, w, h, n) => { const r = w / 2, o = []; for (let i = 0; i <= n; i++) { const a = PI * i / n; o.push([cz + r * Math.cos(a), cy + h / 2 - r + r * Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = PI + PI * i / n; o.push([cz + r * Math.cos(a), cy - h / 2 + r + r * Math.sin(a)]); } return o; };
  function ball(m, x, y, z, rx, ry, rz, u, v) {
    const p = [], n = [], ix = []; for (let j = 0; j <= v; j++) for (let i = 0; i <= u; i++) { const t = PI * j / v, f = 2 * PI * i / u, d = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; p.push([x + rx * d[0], y + ry * d[1], z + rz * d[2]]); const q = [d[0] / rx, d[1] / ry, d[2] / rz], l = Math.hypot(...q); n.push(q.map((e) => e / l)); }
    for (let j = 0; j < v; j++) for (let i = 0; i < u; i++) { const a = j * (u + 1) + i, b = a + u + 1; if (j) ix.push(a, a + 1, b + 1); if (j < v - 1) ix.push(a, b + 1, b); } add(m, p, n, p.map(() => [0, 0]), ix);
  }
  const fold = (t) => { t = ((t % 2) + 2) % 2; return t > 1 ? 2 - t : t; };
  const cuts = (a, b, step) => { const o = [a]; for (let k = Math.floor(a / step) + 1; k * step < b - 1e-6; k++) if (k * step > a + 1e-6) o.push(k * step); o.push(b); return o; };

  function build(o) {
    const w = o.w, h = o.h, drop = o.drop ?? 1, HY = .058, ZC = .036, YC = -HY, r0 = .0195, full = h + YC - .030; // cloth length when closed
    const len = Math.max(.03, full * drop), R = o.moving ? .0245 : Math.sqrt(r0 * r0 + .00042 * (full - len + .12) / PI), ZF = ZC - R, parts = [], P = (name, mat, extra) => { const m = M(); parts.push(Object.assign({ name, mat }, extra, { mesh: m })); return m; };
    const white = P('brackets', 'plastic'), dark = P('gaps', 'black'), slots = P('slots', 'slot'), gear = P('clutch', 'plastic2');
    for (const s of [-1, 1]) {
      const xi = s * (w / 2 + .019), xo = s * (w / 2 + .0225), lo = Math.min(xi, xo), hi = Math.max(xi, xo), rr = .031;
      const out = [[ZC - rr + .003, 0], [ZC - rr, -.003]]; for (let i = 0; i <= 28; i++) { const a = PI + PI * i / 28; out.push([ZC + rr * Math.cos(a), YC + rr * Math.sin(a)]); } out.push([ZC + rr, -.003], [ZC + rr - .003, 0]); prism(white, out, lo, hi, .0007);
      // plate under the ceiling, folded inwards, and the two corner ribs
      const a = Math.min(xi, xi - s * .042), b = Math.max(xi, xi - s * .042); box(white, a, b, -.0032, 0, ZC - .026, ZC + .026);
      for (const z of [ZC - .0265, ZC + .0265]) box(white, Math.min(xi, xi - s * .008), Math.max(xi, xi - s * .008), -.015, -.0032, z - .002, z + .002);
      for (const z of [ZC - .015, ZC, ZC + .015]) box(slots, Math.min(xi - s * .014, xi - s * .032), Math.max(xi - s * .014, xi - s * .032), -.0034, .0002, z - .0022, z + .0022);
      for (const z of [ZC - .016, ZC + .016]) box(slots, Math.min(xi - s * .0001, xi + s * .001), Math.max(xi - s * .0001, xi + s * .001), -.0255, -.0205, z - .006, z + .006);
      // clutch: wide disc on the plate, bead ring, dark gap, then the roll
      prism(gear, circle(ZC, YC, .0285, 48), Math.min(xi, xi - s * .0045), Math.max(xi, xi - s * .0045), .0012); prism(gear, circle(ZC, YC, .0252, 48), Math.min(xi - s * .004, xi - s * .0115), Math.max(xi - s * .004, xi - s * .0115), .0008);
      for (let i = 0; i < 30; i++) { const t = 2 * PI * i / 30; ball(gear, xi - s * .0082, YC + .0255 * Math.sin(t), ZC + .0255 * Math.cos(t), .0019, .0019, .0019, 6, 4); }
      prism(dark, circle(ZC, YC, Math.min(R - .0008, .0245), 40), Math.min(xi - s * .0105, s * (w / 2 - .004)), Math.max(xi - s * .0105, s * (w / 2 - .004)), .0005);
    }
    // the roll
    const roll = P('roll', 'cloth'), xs = cuts(-w / 2, w / 2, TILE), N = 48;
    for (let k = 0; k < xs.length - 1; k++) for (let i = 0; i < N; i++) { const q = (x, j) => { const t = 2 * PI * j / N; return [[x, YC + R * Math.sin(t), ZC + R * Math.cos(t)], [0, Math.sin(t), Math.cos(t)], [fold(x / TILE), fold(j / N * 2 * PI * R / TILE)]]; }; const A = [q(xs[k], i), q(xs[k + 1], i), q(xs[k + 1], i + 1), q(xs[k], i + 1)]; face(roll, A.map((e) => e[0]), A.map((e) => e[1]), A.map((e) => e[2])); }
    for (const s of [-1, 1]) { const p = circle(ZC, YC, R, N).map(([z, y]) => [s * w / 2, y, z]), ix = []; for (let i = 1; i < N - 1; i++) ix.push(0, i, i + 1); fan(dark, p, [s, 0, 0], ix); }
    // the cloth, in strips measured from the rail up: strip k covers [k, k+1] * STRIP of cloth
    const bot = -len, n = Math.ceil((o.moving ? full : len) / STRIP), tot = o.moving ? full : len; let whole = o.moving ? null : P('cloth', 'cloth');
    for (let k = 0; k < n; k++) {
      const a = k * STRIP, b = Math.min(tot, a + STRIP), st = o.moving ? P('strip' + k, 'cloth', { strip: [a, b] }) : whole, base = o.moving ? -a : YC + bot;
      for (let i = 0; i < xs.length - 1; i++) { const q = (x, y) => [[x, base + y, o.moving ? 0 : ZF], [0, 0, 1], [fold(x / TILE), fold(y / TILE)]], A = [q(xs[i], a), q(xs[i + 1], a), q(xs[i + 1], b), q(xs[i], b)]; face(st, A.map((e) => e[0]), A.map((e) => e[1]), A.map((e) => e[2])); }
    }
    const sh = P('shade', 'shade'); quad(sh, [-w / 2, YC - Math.min(.075, len), ZF + .0008], [w / 2, YC - Math.min(.075, len), ZF + .0008], [w / 2, YC, ZF + .0008], [-w / 2, YC, ZF + .0008], [0, 0, 1]);
    // the rail (its top edge is at y = 0 of the part; moved to the end of the cloth)
    const rail = P('rail', 'alu', { rail: 1 }), caps = P('caps', 'plastic', { rail: 1 }); prism(rail, pill(0, -.013, .0095, .030, 10), -w / 2 + .001, w / 2 - .001, .0004);
    for (const s of [-1, 1]) prism(caps, pill(0, -.013, .0105, .031, 10), Math.min(s * (w / 2 - .0012), s * (w / 2 + .0022)), Math.max(s * (w / 2 - .0012), s * (w / 2 + .0022)), .0006);
    // printed names: brackets and rail end
    const logo = P('logo', 'logo'); for (const s of [-1, 1]) { const x = s * (w / 2 + .0227), hw = .019, hh = .0075, y = -.020; const A = [[x, y - hh, ZC + s * hw], [x, y - hh, ZC - s * hw], [x, y + hh, ZC - s * hw], [x, y + hh, ZC + s * hw]]; quad(logo, ...A, [s, 0, 0]); }
    const ll = P('logo2', 'logo', { rail: 1 }); for (const s of [-1, 1]) { const x = s * (w / 2 + .0024), a = .0125, b = .0031; quad(ll, [x, -.013 - a, s * b], [x, -.013 - a, -s * b], [x, -.013 + a, -s * b], [x, -.013 + a, s * b], [s, 0, 0], s > 0 ? [[0, 1], [0, 0], [1, 0], [1, 1]] : [[0, 1], [0, 0], [1, 0], [1, 1]]); }
    // bead chain on the right with the oval weight
    const ch = P('chain', 'chain'), cl = Math.min(1.4, Math.max(.45, h * .62)), cx = w / 2 + .0108, y0 = YC, y1 = -cl; let c = 0;
    for (const z of [ZC - .0262, ZC + .0262]) { const zb = ZC + (z - ZC) * .42, cnt = Math.floor((y0 - y1) / .006); for (let i = 0; i <= cnt; i++) { const t = i / cnt, e = t < .85 ? 0 : (t - .85) / .15; ball(ch, cx, y0 + (y1 - y0) * t, z + (zb - z) * e * e, .0021, .0021, .0021, 6, 4); c++; }
      prism(ch, circle(z, (y0 + y1) / 2, .0006, 4), cx, cx + .00001, 0); box(ch, cx - .0005, cx + .0005, y0 + (y1 - y0) * .86, y0, z - .0005, z + .0005); }
    const wt = P('weight', 'plastic'); ball(wt, cx, y1 - .020, ZC, .0062, .031, .0155, 24, 16); ball(wt, cx + .0012, y1 - .019, ZC, .0062, .021, .0095, 20, 12);
    const clothEnd = YC - len, railAt = (l) => [0, YC - l, ZF];
    for (const p of parts) if (p.rail) p.at = railAt(len);
    return { parts, w, h, R, spots: { hang: [w / 2 + .01, YC, ZC], chain: [cx, y1, ZC], rail: [-w / 2, YC - len - .013, ZF] }, ZF, YC, full, len, top: 0, bottom: clothEnd - .030 };
  }

  /* ---------- USD ---------- */
  const f = (x) => { const s = (+x).toFixed(5).replace(/0+$/, '').replace(/\.$/, ''); return s === '-0' ? '0' : s; };
  const v3 = (a) => { const o = []; for (let i = 0; i < a.length; i += 3) o.push(`(${f(a[i])},${f(a[i + 1])},${f(a[i + 2])})`); return o.join(','); };
  const v2 = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(`(${f(a[i])},${f(a[i + 1])})`); return o.join(','); };
  function material(name, c) {
    const P = '/Blind/Materials/' + name;
    if (c.map) return `    def Material "${name}" {
      token outputs:surface.connect = <${P}/S.outputs:surface>
      def Shader "S" { uniform token info:id = "UsdPreviewSurface"
        color3f inputs:diffuseColor.connect = <${P}/T.outputs:rgb>
        float inputs:roughness = ${c.rough}
        float inputs:metallic = 0
        ${c.alpha ? `float inputs:opacity.connect = <${P}/T.outputs:a>\n        float inputs:opacityThreshold = 0` : 'float inputs:opacity = 1'}
        token outputs:surface
      }
      def Shader "R" { uniform token info:id = "UsdPrimvarReader_float2"
        string inputs:varname = "st"
        float2 outputs:result
      }
      def Shader "T" { uniform token info:id = "UsdUVTexture"
        asset inputs:file = @${c.map}@
        float2 inputs:st.connect = <${P}/R.outputs:result>
        token inputs:sourceColorSpace = "sRGB"
        token inputs:wrapS = "clamp"
        token inputs:wrapT = "clamp"
        float3 outputs:rgb
        float outputs:a
      }
    }`;
    return `    def Material "${name}" {
      token outputs:surface.connect = <${P}/S.outputs:surface>
      def Shader "S" { uniform token info:id = "UsdPreviewSurface"
        color3f inputs:diffuseColor = (${c.col.join(',')})
        float inputs:roughness = ${c.rough}
        float inputs:metallic = ${c.metal || 0}
        token outputs:surface
      }
    }`;
  }
  const MATS = { plastic: { col: [.80, .79, .77], rough: .42 }, plastic2: { col: [.74, .73, .71], rough: .5 }, alu: { col: [.83, .83, .82], rough: .34 }, black: { col: [.02, .02, .022], rough: .7 }, slot: { col: [.30, .30, .30], rough: .8 }, chain: { col: [.78, .77, .745], rough: .38 }, shade: { map: 'tex/shade.png', alpha: 1, rough: 1 }, logo: { map: 'tex/logo.png', alpha: 1, rough: .6 } };
  function usda(B, o) { // o: {map, alpha, anchor}
    const cy = o.anchor === 'vertical' ? -B.h / 2 : -B.h, fps = 24, T = 12 * fps, ms = Object.assign({}, MATS, { cloth: { map: o.map, alpha: o.alpha, rough: .92 } });
    const E = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); }, L = (t) => { const s = t / fps; return .05 + (B.full - .05) * (s < 6 ? E((s - .7) / 4.3) : 1 - E((s - 7.7) / 3.8)); };
    const keys = []; for (let t = 0; t <= T; t += 3) keys.push(t);
    const samples = (fn) => '{ ' + keys.map((t) => `${t}: (${fn(L(t)).map(f).join(',')})`).join(', ') + ' }';
    const pre = (p) => {
      if (p.strip) { const [a, b] = p.strip; return `
      double3 xformOp:translate.timeSamples = ${samples((l) => [0, B.YC - Math.max(0, l - a), B.ZF])}
      float3 xformOp:scale.timeSamples = ${samples((l) => [1, Math.max(.0005, Math.min(1, (l - a) / (b - a))), 1])}
      uniform token[] xformOpOrder = ["xformOp:translate", "xformOp:scale"]`; }
      if (p.rail) return o.moving ? `
      double3 xformOp:translate.timeSamples = ${samples((l) => [0, B.YC - l, B.ZF])}
      uniform token[] xformOpOrder = ["xformOp:translate"]` : `
      double3 xformOp:translate = (${p.at.map(f).join(',')})
      uniform token[] xformOpOrder = ["xformOp:translate"]`;
      return '';
    };
    const mesh = (p) => { const m = p.mesh, n = m.idx.length / 3, two = p.mat === 'cloth' || p.mat === 'shade' || p.mat === 'logo'; return `    def Mesh "${p.name}" (prepend apiSchemas = ["MaterialBindingAPI"]) {
      rel material:binding = </Blind/Materials/${p.mat}>
      uniform bool doubleSided = ${two ? 1 : 0}
      uniform token subdivisionScheme = "none"
      int[] faceVertexCounts = [${Array(n).fill(3).join(',')}]
      int[] faceVertexIndices = [${m.idx.join(',')}]
      point3f[] points = [${v3(m.pos)}]
      normal3f[] normals = [${v3(m.nor)}] (interpolation = "vertex")
      texCoord2f[] primvars:st = [${v2(m.uv)}] (interpolation = "vertex")${pre(p)}
    }`; };
    return `#usda 1.0
(
  defaultPrim = "Blind"
  metersPerUnit = 1
  upAxis = "Y"${o.moving ? `
  startTimeCode = 0
  endTimeCode = ${T}
  timeCodesPerSecond = ${fps}
  framesPerSecond = ${fps}` : ''}
)
def Xform "Blind" (
  assetInfo = { string name = "Venecia roller blind" }
  kind = "component"
  prepend apiSchemas = ["Preliminary_AnchoringAPI"]
) {
  uniform token preliminary:anchoring:type = "plane"
  uniform token preliminary:planeAnchoring:alignment = "${o.anchor}"
  def Xform "Model" {
    double3 xformOp:translate = (0, ${f(-cy)}, 0)
    uniform token[] xformOpOrder = ["xformOp:translate"]
${B.parts.filter((p) => p.mesh.idx.length).map(mesh).join('\n')}
  }
  def Scope "Materials" {
${[...new Set(B.parts.map((p) => p.mat))].map((k) => material(k, ms[k])).join('\n')}
  }
}
`;
  }
  /* store-only zip whose files start on 64 bytes, as USDZ asks */
  const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }; })();
  function usdz(files) {
    const enc = new TextEncoder(), out = [], cen = []; let off = 0; const put = (a) => { out.push(a); off += a.length; };
    for (const [name, data] of files) {
      const nb = enc.encode(name), crc = CRC(data); let pad = (64 - (off + 30 + nb.length) % 64) % 64; if (pad && pad < 4) pad += 64;
      const H = new DataView(new ArrayBuffer(30)); [[0, 0x04034b50, 4], [4, 20, 2], [6, 0, 2], [8, 0, 2], [10, 0, 2], [12, 33, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, nb.length, 2], [28, pad, 2]].forEach(([p, v, s]) => s === 4 ? H.setUint32(p, v, true) : H.setUint16(p, v, true));
      const ex = new Uint8Array(pad); if (pad) { const d = new DataView(ex.buffer); d.setUint16(0, 0x1986, true); d.setUint16(2, pad - 4, true); }
      const at = off; put(new Uint8Array(H.buffer)); put(nb); put(ex); put(data);
      const C = new DataView(new ArrayBuffer(46)); [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [14, 33, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, nb.length, 2], [42, at, 4]].forEach(([p, v, s]) => s === 4 ? C.setUint32(p, v, true) : C.setUint16(p, v, true)); cen.push(new Uint8Array(C.buffer), nb);
    }
    const at = off; cen.forEach(put); const E = new DataView(new ArrayBuffer(22)); [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, off - at, 4], [16, at, 4]].forEach(([p, v, s]) => s === 4 ? E.setUint32(p, v, true) : E.setUint16(p, v, true)); put(new Uint8Array(E.buffer));
    const r = new Uint8Array(off); let i = 0; for (const a of out) { r.set(a, i); i += a.length; } return r;
  }
  const api = { build, usda, usdz, MATS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Blind3D = api;
})(typeof self !== 'undefined' ? self : this);
