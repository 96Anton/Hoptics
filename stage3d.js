// The Hoptics 3D stage: Hoptic doing your line (or a move that nobody has done yet) in a room you can walk around in.
// Draws with three.js (lib/three.min.js) on the phone's own graphics chip. No network, no storage.
// A motion is {fs, P: [frame][joint 0..32] = [x, y, z] in metres, y up, com: [frame], surf: [...], flights: [[a, b]...]}.
(function (root) {
  'use strict';
  const T = root.THREE, C = {night: 0x060912, cyan: 0x3ef2ff, pink: 0xff3ea5, lime: 0xc4ff3e, ink: 0xe9f0ff, navy: 0x131b3d, gold: 0xffcf3e};
  const V3 = (p, o) => (o || new T.Vector3()).set(p[0], p[1], p[2]), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]);
  // ---------- materials: dark shell, light that follows the outline (as on the drawn Hoptic) ----------
  function shell(color, rim, k, o) {
    const m = new T.MeshStandardMaterial({color, roughness: 0.38, metalness: 0.35, ...(o || {})});
    m.onBeforeCompile = s => { s.uniforms.rim = {value: new T.Color(rim)}; s.uniforms.rk = {value: k}; s.fragmentShader = 'uniform vec3 rim;\nuniform float rk;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.4);\ntotalEmissiveRadiance += rim * fr * rk;'); };
    return m;
  }
  const glow = (c, k = 1, o) => new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(k), toneMapped: false, ...(o || {})});
  // ---------- shapes ----------
  function limbGeo(L, r0, r1) { // a tapered capsule standing on its joint: radius r0 at the bottom, r1 at the top
    const pts = [], q = 7; for (let i = 0; i <= q; i++) { const a = -Math.PI / 2 + i / q * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r0, Math.sin(a) * r0)); }
    for (let i = 1; i < 5; i++) { const u = i / 5; pts.push(new T.Vector2(mix(r0, r1, u) + Math.sin(u * Math.PI) * 0.12 * r0, u * L)); }
    for (let i = 0; i <= q; i++) { const a = i / q * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r1, L + Math.sin(a) * r1)); }
    pts[0].x = 0; pts[pts.length - 1].x = 0; return new T.LatheGeometry(pts, 18);
  }
  function pebble(rx, ry, rz, e = 0.6, seg = 22) { // a rounded box
    const g = new T.BufferGeometry(), p = [], ix = [], pw = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k), H = seg >> 1;
    for (let j = 0; j <= H; j++) { const v = -Math.PI / 2 + j / H * Math.PI; for (let i = 0; i <= seg; i++) { const u = i / seg * Math.PI * 2 - Math.PI; p.push(rx * pw(Math.cos(v), e) * pw(Math.cos(u), e), ry * pw(Math.sin(v), e), rz * pw(Math.cos(v), e) * pw(Math.sin(u), e)); } }
    for (let j = 0; j < H; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function sprite(col, size, a = 1) { // a soft light, always facing you
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3));
    return new T.Points(g2, new T.PointsMaterial({map: new T.CanvasTexture(c), color: col, size, transparent: true, opacity: a, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true, toneMapped: false}));
  }
  function lensTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128);
    const g = x.createRadialGradient(-38, -34, 0, 0, 0, 126); g.addColorStop(0, '#d9fdff'); g.addColorStop(0.4, '#3ef2ff'); g.addColorStop(1, '#075f78'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 127, 0, 7); x.fill();
    x.fillStyle = 'rgba(6,60,78,.6)'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.2, b = a + 0.87; x.beginPath(); x.moveTo(Math.cos(a) * 48, Math.sin(a) * 48); x.lineTo(Math.cos(a) * 118, Math.sin(a) * 118); x.lineTo(Math.cos(b) * 118, Math.sin(b) * 118); x.closePath(); x.fill(); }
    x.fillStyle = '#04202b'; x.beginPath(); x.arc(0, 0, 44, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-40, -44, 20, 0, 7); x.fill(); x.globalAlpha = 0.7; x.beginPath(); x.arc(44, 38, 8, 0, 7); x.fill();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  // ---------- Hoptic in 3D ----------
  const SIDES = [{s: 'L', arm: [11, 13, 15, 19], leg: [23, 25, 27, 31, 29], col: C.cyan}, {s: 'R', arm: [12, 14, 16, 20], leg: [24, 26, 28, 32, 30], col: C.pink}];
  class Hoptic {
    constructor(M) {
      const g = this.g = new T.Group(), med = (a, b) => { const v = []; const st = Math.max(1, M.P.length >> 5); for (let i = 0; i < M.P.length; i += st) v.push(len(sub(M.P[i][a], M.P[i][b]))); v.sort((x, y) => x - y); return v[v.length >> 1]; };
      const f0 = M.P.map(f => len(sub(mid(f[11], f[12]), mid(f[23], f[24])))).sort((a, b) => a - b), tor = f0[f0.length >> 1], k = this.k = tor / 0.5;
      this.parts = [];
      const bone = (a, b, r0, r1, col, bands) => { const L = med(a, b), grp = new T.Group(), m = new T.Mesh(limbGeo(L, r0 * k, r1 * k), shell(C.navy, col, 1.5)); grp.add(m); for (const u of bands) { const r = mix(r0, r1, u) * k * 1.06 + Math.sin(u * Math.PI) * 0.12 * r0 * k, t = new T.Mesh(new T.CylinderGeometry(r, r, 0.012 * k, 18, 1, true), glow(col, 1)); t.position.y = u * L; grp.add(t); } g.add(grp); this.parts.push({grp, a, b}); return L; };
      this.hinges = [];
      const hinge = (a, b, c, r, col) => { const grp = new T.Group(), s = new T.Mesh(new T.SphereGeometry(r * k, 18, 14), shell(0x0d1330, col, 1.2)); grp.add(s); for (const q of [-1, 1]) { const t = new T.Mesh(new T.TorusGeometry(r * k * 0.62, 0.007 * k, 8, 24), glow(col, 1)); t.position.z = q * r * k * 0.86; grp.add(t); const d = new T.Mesh(new T.SphereGeometry(r * k * 0.24, 10, 8), glow(C.lime)); d.position.z = q * r * k * 0.95; grp.add(d); } g.add(grp); this.hinges.push({grp, a, b, c}); };
      this.feet = []; this.hands = [];
      for (const S of SIDES) {
        const [sh, el, wr] = S.arm, [hp, kn, an, to, he] = S.leg;
        bone(sh, el, 0.052, 0.042, S.col, [0.35, 0.43]); bone(el, wr, 0.043, 0.031, S.col, [0.72]); bone(hp, kn, 0.078, 0.058, S.col, [0.4, 0.47]); bone(kn, an, 0.057, 0.038, S.col, [0.3]);
        hinge(sh, el, wr, 0.05, S.col); hinge(hp, kn, an, 0.066, S.col);
        const sp = new T.Mesh(new T.SphereGeometry(0.068 * k, 18, 14), shell(0x0d1330, S.col, 1.4)); g.add(sp); this.parts.push({grp: sp, a: sh, b: el, only: true});
        const foot = new T.Group(), Lf = clamp(med(he, to), 0.2 * k, 0.32 * k), sho = new T.Mesh(pebble(Lf * 0.56, 0.043 * k, 0.047 * k, 0.72), shell(C.lime, 0xffffff, 0.35, {roughness: 0.5, metalness: 0.05, emissive: C.lime, emissiveIntensity: 0.25})), sole = new T.Mesh(pebble(Lf * 0.58, 0.014 * k, 0.05 * k, 0.6), glow(0xffffff, 0.9)); sole.position.y = -0.036 * k; const cuff = new T.Mesh(new T.TorusGeometry(0.043 * k, 0.012 * k, 8, 20), glow(S.col)); cuff.rotation.x = Math.PI / 2; cuff.position.set(-Lf * 0.24, 0.045 * k, 0); foot.add(sho, sole, cuff); g.add(foot); this.feet.push({grp: foot, an, to, he, kn, Lf});
        const hand = new T.Group(), palm = new T.Mesh(pebble(0.05 * k, 0.024 * k, 0.038 * k, 0.8), shell(C.ink, S.col, 0.8)); palm.position.x = 0.045 * k; const cu = new T.Mesh(new T.TorusGeometry(0.034 * k, 0.009 * k, 8, 20), glow(S.col)); cu.rotation.y = Math.PI / 2; hand.add(palm, cu); g.add(hand); this.hands.push({grp: hand, el, wr, ix: S.arm[3]});
      }
      // trunk: chest, waist, pelvis, belt, emblem and back plate
      const wS = Math.max(0.3 * k, med(11, 12)), wH = Math.max(0.19 * k, med(23, 24)), tr = this.trunk = new T.Group(), body = shell(0x18214c, C.cyan, 1.3);
      const chest = new T.Mesh(pebble(wS * 0.56, 0.17 * k, 0.115 * k, 0.62), body); chest.position.y = 0.345 * k; const waist = new T.Mesh(pebble(wH * 0.62, 0.16 * k, 0.088 * k, 0.8), shell(0x0d1330, C.cyan, 0.9)); waist.position.y = 0.17 * k; const pel = new T.Mesh(pebble(wH * 0.74, 0.1 * k, 0.105 * k, 0.68), body); pel.position.y = 0.02 * k;
      const belt = new T.Mesh(new T.TorusGeometry(1, 0.075, 8, 40), glow(C.lime)); belt.rotation.x = Math.PI / 2; belt.scale.set(wH * 0.7, 0.1 * k, 0.12 * k); belt.position.y = 0.1 * k;
      const em = new T.Mesh(new T.TorusGeometry(0.042 * k, 0.008 * k, 8, 30), glow(C.cyan)); em.position.set(0, 0.37 * k, 0.118 * k); const ed = new T.Mesh(new T.SphereGeometry(0.017 * k, 12, 10), glow(0xffffff)); ed.position.copy(em.position);
      const arc = new T.Mesh(new T.TorusGeometry(0.075 * k, 0.008 * k, 8, 24, Math.PI), glow(C.pink)); arc.position.set(0, 0.35 * k, 0.108 * k);
      tr.add(chest, waist, pel, belt, em, ed, arc); for (const q of [-1, 1]) { const v = new T.Mesh(pebble(0.022 * k, 0.06 * k, 0.008 * k, 0.7), glow(C.cyan)); v.position.set(q * 0.055 * k, 0.37 * k, -0.115 * k); tr.add(v); } const sl = new T.Mesh(pebble(0.007 * k, 0.09 * k, 0.006 * k, 0.8), glow(C.pink)); sl.position.set(0, 0.19 * k, -0.092 * k); tr.add(sl); g.add(tr);
      // head: the lens
      const hd = this.head = new T.Group(), R = 0.128 * k; hd.add(new T.Mesh(new T.SphereGeometry(R, 30, 24), shell(0x070a16, C.cyan, 1.6, {roughness: 0.18, metalness: 0.6})));
      const ring = new T.Mesh(new T.TorusGeometry(R * 0.78, 0.013 * k, 10, 40), glow(C.cyan)); ring.position.z = R * 0.66; const face = new T.Mesh(new T.SphereGeometry(R * 0.98, 30, 12, 0, Math.PI * 2, 0, 0.82), new T.MeshBasicMaterial({map: null, color: 0xffffff, toneMapped: false}));
      { const uv = face.geometry.attributes.uv, ps = face.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + ps.getX(i) / (R * 1.44), 0.5 - ps.getZ(i) / (R * 1.44)); face.material.map = lensTexture(); } face.rotation.x = Math.PI / 2; face.position.z = R * 0.07;
      hd.add(ring, face); for (const q of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(0.046 * k, 0.05 * k, 0.034 * k, 22), shell(C.pink, 0xffffff, 0.5, {emissive: C.pink, emissiveIntensity: 0.55})); p.rotation.z = Math.PI / 2; p.position.x = q * R * 1.04; hd.add(p); }
      const band = new T.Mesh(new T.TorusGeometry(R * 1.1, 0.013 * k, 8, 34, Math.PI), glow(C.pink, 0.9)); hd.add(band); for (const y of [0.03, 0, -0.03]) { const v = new T.Mesh(pebble(0.045 * k, 0.006 * k, 0.006 * k, 0.8), glow(C.cyan, 0.7)); v.position.set(0, y * k, -R * 0.97); hd.add(v); }
      this.halo = sprite(C.cyan, 0.75 * k, 0.32); hd.add(this.halo); g.add(hd);
      const nk = new T.Mesh(new T.CylinderGeometry(0.037 * k, 0.045 * k, 1, 14), shell(0x0d1330, C.cyan, 0.9)); this.neck = nk; g.add(nk);
      this.R = R; this._q = new T.Quaternion(); this._m = new T.Matrix4(); this._up = new T.Vector3(0, 1, 0);
    }
    basis(obj, x, y, z, pos) { this._m.makeBasis(x, y, z); obj.quaternion.setFromRotationMatrix(this._m); obj.position.copy(pos); }
    pose(f) {
      const A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3(), up = this._up;
      for (const p of this.parts) { V3(f[p.a], A); V3(f[p.b], B); p.grp.position.copy(A); if (!p.only) { D.subVectors(B, A).normalize(); p.grp.quaternion.setFromUnitVectors(up, D); } }
      const hipM = V3(mid(f[23], f[24])), shM = V3(mid(f[11], f[12])), y = new T.Vector3().subVectors(shM, hipM).normalize(), x = new T.Vector3().subVectors(V3(f[11]), V3(f[12])).addScaledVector(new T.Vector3().subVectors(V3(f[23]), V3(f[24])), 0.6); x.addScaledVector(y, -x.dot(y)).normalize(); const z = new T.Vector3().crossVectors(x, y);
      this.basis(this.trunk, x, y, z, hipM);
      for (const h of this.hinges) { V3(f[h.a], A); V3(f[h.b], B); const u = new T.Vector3().subVectors(A, B).normalize(), v = new T.Vector3().subVectors(V3(f[h.c]), B).normalize(), ax = new T.Vector3().crossVectors(u, v); if (ax.length() < 0.15) ax.copy(x); ax.normalize(); const e = new T.Vector3().crossVectors(u, ax).normalize(); this.basis(h.grp, u, new T.Vector3().crossVectors(ax, u), ax, B); }
      for (const F of this.feet) { V3(f[F.to], A); V3(f[F.he], B); D.subVectors(A, B); if (D.length() < 0.02) D.copy(z); D.normalize(); const u = new T.Vector3().subVectors(V3(f[F.kn]), V3(f[F.an])).normalize(), s = new T.Vector3().crossVectors(D, u); if (s.length() < 0.1) s.copy(x); s.normalize(); const uu = new T.Vector3().crossVectors(s, D).normalize(); this.basis(F.grp, D, uu, s, A.add(B).multiplyScalar(0.5).addScaledVector(uu, 0.03 * this.k)); }
      for (const H of this.hands) { V3(f[H.wr], A); V3(f[H.el], B); D.subVectors(A, B).normalize(); const s = new T.Vector3().crossVectors(D, z); if (s.length() < 0.1) s.crossVectors(D, x); s.normalize(); this.basis(H.grp, D, s, new T.Vector3().crossVectors(D, s), A); }
      // head: from the ears and nose, kept on the neck
      const eM = V3(mid(f[7], f[8])), hx = new T.Vector3().subVectors(V3(f[7]), V3(f[8])), hz = new T.Vector3().subVectors(V3(f[0]), eM); if (hx.length() < 0.03) hx.copy(x); hx.normalize(); hz.addScaledVector(hx, -hz.dot(hx)); if (hz.length() < 0.02) hz.copy(z); hz.normalize(); let hy = new T.Vector3().crossVectors(hz, hx).normalize(); const t = Math.max(-0.35, Math.min(0.35, 0.12)); hz.applyAxisAngle(hx, -t); hy.crossVectors(hz, hx);
      const dir = new T.Vector3().subVectors(eM, shM).normalize(), hc = shM.clone().addScaledVector(dir, 0.25 * this.k); this.basis(this.head, hx, hy, hz, hc);
      const n0 = shM.clone().addScaledVector(y, 0.01 * this.k), nl = hc.distanceTo(n0); this.neck.position.copy(n0).add(hc).multiplyScalar(0.5); this.neck.scale.y = nl; this.neck.quaternion.setFromUnitVectors(up, D.subVectors(hc, n0).normalize());
      return {hc, hz, hy};
    }
  }
  // ---------- glowing ribbons that always face you: tails, headband, path ----------
  class Ribbon {
    constructor(N, w, blend) { this.N = N; this.w = w; const g = this.geo = new T.BufferGeometry(); this.pos = new Float32Array(N * 6); this.col = new Float32Array(N * 8); g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(this.col, 4).setUsage(T.DynamicDrawUsage)); const ix = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); this.mesh = new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: blend || T.AdditiveBlending, toneMapped: false})); this.mesh.frustumCulled = false; }
    set(pts, cols, eye) { // pts: Vector3[], cols: [r, g, b, a, width][]
      const n = Math.min(this.N, pts.length), t = new T.Vector3(), e = new T.Vector3(), s = new T.Vector3();
      for (let i = 0; i < this.N; i++) { const q = Math.min(i, n - 1), p = pts[Math.max(0, q)], a = pts[Math.max(0, q - 1)], b = pts[Math.min(n - 1, q + 1)]; if (!p) { this.col.fill(0); break; } t.subVectors(b, a); e.subVectors(eye, p); s.crossVectors(t, e).normalize(); const c = cols[Math.max(0, q)], w = this.w * (c[4] == null ? 1 : c[4]) / 2; for (const [k, z] of [[0, 1], [1, -1]]) { this.pos.set([p.x + s.x * w * z, p.y + s.y * w * z, p.z + s.z * w * z], (i * 2 + k) * 3); this.col.set([c[0], c[1], c[2], i < n ? c[3] : 0], (i * 2 + k) * 4); } }
      this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
    }
  }
  const rgb = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, WORLDS = {
    earth: {name: 'Earth', g: 9.81, bg: [0x24407e, 0x0a1026], grid: 0x3ef2ff, floor: 0x14204a, star: 0},
    mars: {name: 'Mars', g: 3.71, bg: [0xa2472a, 0x2a100c], grid: 0xff8a3e, floor: 0x5a2414, star: 0.25},
    moon: {name: 'Moon', g: 1.62, bg: [0x1c2030, 0x030408], grid: 0xaab4cc, floor: 0x4a4e5c, star: 1},
    jupiter: {name: 'Jupiter', g: 24.79, bg: [0xb98452, 0x2a1a10], grid: 0xffcf8e, floor: 0x6a4a30, star: 0.15}};
  class Stage {
    constructor(canvas) {
      this.cv = canvas; const r = this.r = new T.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false}); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
      const s = this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(42, 1, 0.05, 400); s.fog = new T.Fog(C.night, 14, 60);
      s.add(new T.HemisphereLight(0xbfd6ff, 0x1a1030, 1.5)); const d = this.key = new T.DirectionalLight(0xffffff, 2.4); d.position.set(4, 8, 6); s.add(d); const b = new T.DirectionalLight(C.pink, 1.2); b.position.set(-6, 3, -5); s.add(b);
      const sky = this.sky = new T.Mesh(new T.SphereGeometry(180, 32, 20), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: {a: {value: new T.Color(0x0b1330)}, b: {value: new T.Color(0x05070f)}}, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 p; uniform vec3 a; uniform vec3 b; void main(){ float h = exp(-abs(p.y - 0.04) * 3.2); gl_FragColor = vec4(mix(b, a, h), 1.0); }'})); s.add(sky);
      { const q = [], N = 700; let sd = 11; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < N; i++) { const u = rn() * 2 * Math.PI, y = Math.asin(rn()) * 0.98 + 0.02, R = 160; q.push(R * Math.cos(u) * Math.cos(y), R * Math.sin(y), R * Math.sin(u) * Math.cos(y)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q, 3)); this.stars = new T.Points(g, new T.PointsMaterial({color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false})); s.add(this.stars); }
      this.floor = new T.Mesh(new T.PlaneGeometry(300, 300), new T.ShaderMaterial({transparent: true, uniforms: {c: {value: new T.Color(0x0a1026)}, l: {value: new T.Color(C.cyan)}, o: {value: new T.Vector3()}}, vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
        fragmentShader: 'varying vec3 w; uniform vec3 c; uniform vec3 l; uniform vec3 o; float gr(vec2 p, float k){ vec2 q = p / k, f = abs(fract(q - 0.5) - 0.5) / fwidth(q); return 1.0 - min(min(f.x, f.y), 1.0); } void main(){ float d = length(w.xz - o.xz), fa = exp(-d * d / 90.0); vec3 col = c * (0.55 + 0.9 * exp(-d * d / 26.0)); col += l * (gr(w.xz, 1.0) * 0.22 + gr(w.xz, 5.0) * 0.2) * fa; gl_FragColor = vec4(col, smoothstep(46.0, 14.0, d)); }'})); this.floor.rotation.x = -Math.PI / 2; s.add(this.floor);
      this.set = new T.Group(); s.add(this.set); this.fx = new T.Group(); s.add(this.fx); this.art = new T.Group(); s.add(this.art);
      this.o = {tails: true, path: true, target: true, sculpt: false, body: true, follow: true}; this.v = {yaw: 0.5, pitch: 0.16, dist: 5.2, tx: new T.Vector3(), pan: new T.Vector3()}; this.world('earth'); this.input();
    }
    world(k) { const w = WORLDS[k]; this.w = k; this.sky.material.uniforms.a.value.set(w.bg[0]); this.sky.material.uniforms.b.value.set(w.bg[1]); this.floor.material.uniforms.c.value.set(w.floor); this.floor.material.uniforms.l.value.set(w.grid); this.stars.material.opacity = w.star; this.s.fog.color.set(w.bg[1]); }
    size() { const c = this.cv, ov = this.override, w = ov ? ov[0] : c.clientWidth || 1, h = ov ? ov[1] : c.clientHeight || 1, d = ov ? 1 : Math.min(2, root.devicePixelRatio || 1); // override: a fixed size for saved pictures and video
      if (this._w === w && this._h === h && this._d === d) return; this._w = w; this._h = h; this._d = d; this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 50 : 40; this.cam.updateProjectionMatrix(); }
    clear(g) { while (g.children.length) { const c = g.children[0]; g.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); } }
    // ---------- the room: boxes, walls, rails ----------
    box(x, y, z, w, h, d, o = {}) { // x, z: middle; y: top
      const g = new T.Group(), geo = new T.BoxGeometry(w, h, d), m = new T.Mesh(geo, new T.MeshStandardMaterial({color: o.color || 0x1a2450, roughness: 0.75, metalness: 0.1, emissive: 0x0b1230, emissiveIntensity: 0.6})); g.add(m); const e = new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({color: o.edge || C.cyan, transparent: true, opacity: 0.75, toneMapped: false})); g.add(e);
      const top = new T.Mesh(new T.PlaneGeometry(w * 0.985, d * 0.985), new T.MeshBasicMaterial({color: o.edge || C.cyan, transparent: true, opacity: 0.13, toneMapped: false, depthWrite: false})); top.rotation.x = -Math.PI / 2; top.position.y = h / 2 + 0.003; g.add(top); g.position.set(x, y - h / 2, z); if (o.yaw) g.rotation.y = o.yaw; this.set.add(g); return g;
    }
    // A surface read from a video: only the part that was touched is known, so it is drawn as see-through glass, never as a solid box
    pane(x, y, z, w, h, d, o = {}) { // x, z: middle; y: top
      const g = new T.BoxGeometry(w, h, d), m = new T.Mesh(g, new T.MeshBasicMaterial({color: 0x2f55c8, transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide})), l = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({color: C.cyan, transparent: true, opacity: 0.75})), q = new T.Group(); q.add(m, l); q.position.set(x, y - h / 2, z); if (o.yaw) q.rotation.y = o.yaw; this.set.add(q);
      const drop = y - h - this.gy; if (drop > 0.15 && !o.wall) { const k = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w, drop, d)), new T.LineBasicMaterial({color: C.cyan, transparent: true, opacity: 0.13})); k.position.set(x, this.gy + drop / 2, z); this.set.add(k); }
    }
    rail(a, b, r = 0.025) { const A = V3(a), B = V3(b), L = A.distanceTo(B), m = new T.Mesh(new T.CylinderGeometry(r, r, L, 16), shell(0x8a93b8, C.ink, 0.6, {metalness: 0.8, roughness: 0.25})); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); this.set.add(m); for (const e of [A, B]) { const h = e.y - this.gy; if (h > 0.2) { const p = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, h, 12), new T.MeshStandardMaterial({color: 0x2b3566, roughness: 0.5, metalness: 0.5})); p.position.set(e.x, this.gy + h / 2, e.z); this.set.add(p); } } }
    // ---------- load a motion ----------
    load(M) {
      this.M = M; this.clear(this.set); this.clear(this.fx); this.clear(this.art); if (this.hop) { this.s.remove(this.hop.g); this.clear(this.hop.g); }
      this.gy = M.ground != null ? M.ground : Math.min(...M.P.map(f => Math.min(f[29][1], f[30][1], f[31][1], f[32][1]))); this.floor.position.y = this.gy;
      this.hop = new Hoptic(M); this.s.add(this.hop.g); for (const b of M.surf || []) { if (b.seen && b.type !== 'rail') this.pane(b.x, b.y, b.z, b.w, b.type === 'wall' ? b.h : 0.06, b.d, {yaw: b.yaw, wall: b.type === 'wall'}); else if (b.type === 'box') this.box(b.x, b.y, b.z, b.w, Math.max(0.05, b.y - this.gy), b.d, b); else if (b.type === 'wall') this.box(b.x, b.y, b.z, b.w, b.h, b.d, b); else if (b.type === 'rail') this.rail(b.a, b.b); }
      this.tails = [15, 16, 31, 32].map(j => { const r = new Ribbon(26, 0.035); r.j = j; this.fx.add(r.mesh); return r; }); this.bands = [0, 1].map(() => { const r = new Ribbon(12, 0.03, T.NormalBlending); this.fx.add(r.mesh); return r; });
      this.pathR = new Ribbon(260, 0.026); this.fx.add(this.pathR.mesh);
      // where the body will come down: a sight on the ground, from the first moment in the air
      const t = this.aim = new T.Group(), am = glow(C.pink, 1, {transparent: true, opacity: 0.95, side: T.DoubleSide, depthWrite: false}); for (const [r0, r1] of [[0.25, 0.268], [0.05, 0.068]]) { const q = new T.Mesh(new T.RingGeometry(r0, r1, 48), am); q.rotation.x = -Math.PI / 2; t.add(q); } for (let i = 0; i < 4; i++) { const q = new T.Mesh(new T.PlaneGeometry(0.11, 0.016), am), a = i * Math.PI / 2; q.rotation.set(-Math.PI / 2, 0, a); q.position.set(Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3); t.add(q); } this.fx.add(t);
      if (this.o.sculpt) this.sculpture(true); this.v.tx.copy(V3(M.com[0])); this.v.pan.set(0, 0, 0);
    }
    // ---------- time sculpture: every body line swept through time, as sheets of light, with the best moments frozen in it ----------
    // The whole move as one shape in time. A move on the spot is unrolled along time, the way physicists draw spacetime:
    // every moment stands a little further along.
    sculpture(on) {
      this.o.sculpt = on; this.clear(this.art); this.set.visible = true; this.box3 = null; if (!on) return; const M = this.M, n = M.P.length, fs = M.fs || 60, BN = [[15, 13], [13, 11], [16, 14], [14, 12], [11, 12], [23, 24], [11, 23], [12, 24], [23, 25], [25, 27], [27, 31], [24, 26], [26, 28], [28, 32]];
      const F = (M.flights || []).slice().sort((p, q) => q[1] - q[0] - p[1] + p[0])[0]; let i0 = 0, i1 = n - 1; const c = M.com, go = F ? Math.hypot(c[F[1]][0] - c[F[0]][0], c[F[1]][2] - c[F[0]][2]) : 9, one = (M.flights || []).length < 2 && F, T = F ? (F[1] - F[0]) / fs : 0, roll = one && go / Math.max(0.3, T) < 1.6;
      if (one) { i0 = Math.max(0, F[0] - Math.round(fs * 0.45)); i1 = Math.min(n - 1, F[1] + Math.round(fs * 0.4)); }
      let dir = [1, 0, 0]; if (F && go > 0.15) dir = [(c[F[1]][0] - c[F[0]][0]) / go, 0, (c[F[1]][2] - c[F[0]][2]) / go]; const V = roll ? 3.4 : 0, md = (i0 + i1) / 2, off = f => (f - md) / fs * V; this.rolled = roll ? dir : null; if (roll) this.set.visible = false;
      const cr = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u), at = (f, j) => { const k = clamp(Math.floor(f), 0, n - 2), u = f - k, A = M.P[Math.max(0, k - 1)][j], B = M.P[k][j], C2 = M.P[k + 1][j], D = M.P[Math.min(n - 1, k + 2)][j], o = off(f); return [0, 1, 2].map(q => cr(A[q], B[q], C2[q], D[q], u) + dir[q] * o); };
      const N = Math.min(900, Math.max(120, (i1 - i0) * 3)), id = Array.from({length: N}, (_, k) => i0 + (i1 - i0) * k / (N - 1)), pos = [], col = [], ix = [], hue = u => { const c = new T0.Color(); c.setHSL((0.5 + 0.42 * u) % 1, 1, 0.56); return c; }, T0 = root.THREE, J = {}; for (const j of new Set([...BN.flat(), 0])) J[j] = id.map(f => at(f, j));
      for (const [a, b] of BN) { const base = pos.length / 3; id.forEach((f, k) => { const A = J[a][k], B = J[b][k], c = hue(k / N); pos.push(...A, ...B); col.push(c.r, c.g, c.b, c.r, c.g, c.b); if (k) { const q = base + k * 2; ix.push(q - 2, q - 1, q, q - 1, q + 1, q); } }); }
      const g = new T0.BufferGeometry(); g.setAttribute('position', new T0.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T0.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
      const mat = new T0.ShaderMaterial({vertexColors: true, transparent: true, depthWrite: false, side: T0.DoubleSide, blending: T0.AdditiveBlending, vertexShader: 'varying vec3 c; varying vec3 n; varying vec3 v; void main(){ c = color; n = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(position, 1.0); v = -q.xyz; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec3 c; varying vec3 n; varying vec3 v; void main(){ float f = 1.0 - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(c * (0.2 + 1.25 * pow(f, 1.6)), 0.85); }'});
      this.art.add(new T0.Mesh(g, mat));
      const lp = [], lc = []; for (const j of [15, 16, 31, 32, 0]) for (let k = 1; k < N; k++) { const c = hue(k / N); lp.push(...J[j][k - 1], ...J[j][k]); lc.push(c.r, c.g, c.b, c.r, c.g, c.b); } const lg = new T0.BufferGeometry(); lg.setAttribute('position', new T0.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new T0.Float32BufferAttribute(lc, 3)); this.art.add(new T0.LineSegments(lg, new T0.LineBasicMaterial({vertexColors: true, transparent: true, opacity: 0.9, toneMapped: false, blending: T0.AdditiveBlending, depthWrite: false})));
      // frozen bodies along the way, never on top of each other
      const want = one ? [0.02, 0.2, 0.36, 0.5, 0.64, 0.8, 0.99].map(u => i0 + u * (i1 - i0)) : (M.flights || []).flatMap(([a, b]) => [(a + b) / 2, a]), far = [], cen = f => { const o = off(f), q = M.com[Math.round(f)]; return [q[0] + dir[0] * o, q[1], q[2] + dir[2] * o]; }; for (const f of want) if (far.every(q => len(sub(cen(f), cen(q))) > (roll ? 0.55 : 0.8))) far.push(f);
      for (const f of far.slice(0, 9)) { const h = new Hoptic(M), i = Math.round(f), o = off(f); h.pose(M.P[i].map(p => [p[0] + dir[0] * o, p[1], p[2] + dir[2] * o])); this.art.add(h.g); }
      this.box3 = id.filter((_, k) => k % 8 === 0).map(f => cen(f));
    }
    // ---------- one frame ----------
    frame(fi) {
      const M = this.M; if (!M) return; this.size(); const n = M.P.length, i = clamp(Math.floor(fi), 0, n - 1), u = clamp(fi - i, 0, 1), at = (k, q) => { const a = clamp(Math.floor(k), 0, n - 1), b = Math.min(n - 1, a + 1), w = clamp(k - a, 0, 1), A = M.P[a][q], B = M.P[b][q]; return [mix(A[0], B[0], w), mix(A[1], B[1], w), mix(A[2], B[2], w)]; };
      const f = u ? M.P[i].map((_, q) => at(fi, q)) : M.P[i], b = Math.min(n - 1, i + 1), com = [0, 1, 2].map(q => mix(M.com[i][q], M.com[b][q], u)), eye = this.cam.position;
      const H = this.hop.pose(f); this.hop.g.visible = this.o.body && !this.o.sculpt;
      // camera
      const v = this.v; if (this.o.follow) v.tx.lerp(V3([com[0], Math.max(com[1], this.gy + 0.7), com[2]]), this.snap ? 1 : 0.14); this.snap = false; const tg = v.tx.clone().add(v.pan); eye.set(tg.x + v.dist * Math.sin(v.yaw) * Math.cos(v.pitch), Math.max(this.gy + 0.08, tg.y + v.dist * Math.sin(v.pitch)), tg.z + v.dist * Math.cos(v.yaw) * Math.cos(v.pitch)); this.cam.lookAt(tg); this.sky.position.copy(eye); this.stars.position.copy(eye); this.floor.material.uniforms.o.value.copy(tg); this.key.position.set(tg.x + 4, tg.y + 8, tg.z + 6); this.key.target.position.copy(tg); this.key.target.updateMatrixWorld();
      // tails: thin when slow, brighter and warmer with real speed
      const fs = M.fs, cy = rgb(C.cyan), pk = rgb(C.pink), wt = rgb(0xffffff);
      for (const r of this.tails) { r.mesh.visible = this.o.tails && !this.o.sculpt; if (!r.mesh.visible) continue; const P = [], K = [], N = 24; for (let k = 0; k < N; k++) { const q = Math.max(0, fi - k * fs * 0.013), p = at(q, r.j), p2 = at(Math.max(0, q - 1.5), r.j), sp = len(sub(p, p2)) * fs / 1.5, h = clamp((sp - 3) / 7, 0, 1); P.push(V3(p)); K.push([mix(cy[0], pk[0], h), mix(cy[1], pk[1], h), mix(cy[2], pk[2], h), (1 - k / N) ** 1.4 * clamp((sp - 1.6) / 4, 0, 0.62), 0.35 + 0.65 * (1 - k / N)]); } r.set(P, K, eye); }
      this.bands.forEach((r, q) => { const P = [], K = [], N = 11; for (let k = 0; k < N; k++) { const F = at(Math.max(0, fi - k * fs * 0.011), 0), E1 = at(Math.max(0, fi - k * fs * 0.011), 7), E2 = at(Math.max(0, fi - k * fs * 0.011), 8), e = mid(E1, E2), d = sub(e, F), L = len(d) || 1; P.push(new T.Vector3(H.hc.x + (e[0] - f[7][0] / 2 - f[8][0] / 2) - 0, H.hc.y + (e[1] - f[7][1] / 2 - f[8][1] / 2) - k * 0.012 * (1 + q), H.hc.z + (e[2] - f[7][2] / 2 - f[8][2] / 2)).addScaledVector(H.hz, -this.hop.R * (0.95 + 0.09 * k)).addScaledVector(H.hy, this.hop.R * (0.25 - q * 0.2))); K.push([...pk, 0.95 * (1 - k / N * 0.5), 1 - 0.45 * k / N]); } r.set(P, K, eye); });
      // path of the body's middle: bright where it has been, faint where it goes
      this.pathR.mesh.visible = this.o.path && !(this.o.sculpt && this.rolled); if (this.pathR.mesh.visible) { const P = [], K = [], N = 250; for (let k = 0; k < N; k++) { const q = k / (N - 1) * (n - 1), a = Math.floor(q), w = q - a, A = M.com[a], B = M.com[Math.min(n - 1, a + 1)]; P.push(new T.Vector3(mix(A[0], B[0], w), mix(A[1], B[1], w), mix(A[2], B[2], w))); const air = (M.flights || []).some(z => q >= z[0] && q <= z[1]), c = air ? pk : cy; K.push([...c, (q <= fi ? 0.85 : 0.28) * (air ? 1 : 0.5), air ? 1 : 0.6]); } this.pathR.set(P, K, eye); }
      // the sight
      const fl = (M.flights || []).find(z => fi >= z[0] - 1 && fi <= z[1] + fs * 0.25); this.aim.visible = this.o.target && !!fl && !this.o.sculpt; if (fl) { const L = Math.min(n - 1, fl[1]), pf = M.P[L], y = Math.min(pf[29][1], pf[30][1], pf[31][1], pf[32][1]) - 0.0; this.aim.position.set((pf[31][0] + pf[32][0] + pf[29][0] + pf[30][0]) / 4, Math.max(this.gy, y) + 0.012, (pf[31][2] + pf[32][2] + pf[29][2] + pf[30][2]) / 4); const k = clamp((fi - fl[0]) / Math.max(1, fl[1] - fl[0]), 0, 1); this.aim.scale.setScalar(1.55 - 0.55 * k); this.aim.rotation.y = (1 - k) * 1.2; }
      this.r.render(this.s, this.cam);
    }
    look(yaw, pitch, dist) { if (yaw != null) this.v.yaw = yaw; if (pitch != null) this.v.pitch = pitch; if (dist != null) this.v.dist = dist; this.snap = true; }
    fit() { // the closest distance from which the whole path, bodies included, is in view from this angle
      const C3 = (this.o.sculpt && this.box3) || this.M.com, v = this.v, st = Math.max(1, Math.floor(C3.length / 80)), sy = Math.sin(v.yaw), cy = Math.cos(v.yaw), sp = Math.sin(v.pitch), cp = Math.cos(v.pitch), r = [cy, 0, -sy], f = [sy * cp, sp, cy * cp], u = [-sy * sp, cp, -cy * sp], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; this.size(); const t = Math.tan(this.cam.fov * Math.PI / 360), ta = t * this.cam.aspect, Q = []; for (let i = 0; i < C3.length; i += st) Q.push([dt(C3[i], r), dt(C3[i], u), dt(C3[i], f)]);
      const R = 0.95, ext = k => { const a = Q.map(q => q[k]); return [Math.min(...a), Math.max(...a)]; }, X = ext(0), Y = ext(1), Z = ext(2), m = [(X[0] + X[1]) / 2, (Y[0] + Y[1]) / 2, (Z[0] + Z[1]) / 2]; let d = 2.5; for (let it = 0; it < 4; it++) { d = 2.5; for (const q of Q) d = Math.max(d, (Math.abs(q[0] - m[0]) + R) / ta + q[2] - m[2], (Math.abs(q[1] - m[1]) + R + 0.1) / t + q[2] - m[2]); let lo = 1e9, hi = -1e9; for (const q of Q) { const z = d - q[2] + m[2]; lo = Math.min(lo, (q[0] - m[0] - R) / z); hi = Math.max(hi, (q[0] - m[0] + R) / z); } m[0] += (lo + hi) / 2 * d * 0.7; }
      this.o.follow = false; v.pan.set(0, 0, 0); v.tx.set(r[0] * m[0] + u[0] * m[1] + f[0] * m[2], r[1] * m[0] + u[1] * m[1] + f[1] * m[2], r[2] * m[0] + u[2] * m[1] + f[2] * m[2]); v.dist = d * 1.03;
    }
    // drag to walk round, pinch or wheel to come closer, two fingers to move
    input() { const c = this.cv, P = new Map(); let d0 = 0, m0 = null; c.style.touchAction = 'none'; const touch = () => { if (this.onmove) this.onmove(); };
      c.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); try { c.setPointerCapture(e.pointerId); } catch (x) { /* fine without */ } d0 = 0; m0 = null; if (this.ongrab) this.ongrab(); });
      c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]);
        if (P.size === 1) { this.v.yaw -= dx * 0.0075; this.v.pitch = clamp(this.v.pitch + dy * 0.006, -0.12, 1.5); } else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (d0) this.v.dist = clamp(this.v.dist * d0 / d, 1.2, 40); if (m0) { const k = this.v.dist / (this._h || 600) * 0.9, r = new T.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 0), up = new T.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 1); this.v.pan.addScaledVector(r, -(m[0] - m0[0]) * k).addScaledVector(up, (m[1] - m0[1]) * k); } d0 = d; m0 = m; } touch(); });
      const end = e => { P.delete(e.pointerId); d0 = 0; m0 = null; }; c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('wheel', e => { e.preventDefault(); this.v.dist = clamp(this.v.dist * Math.exp(e.deltaY * 0.001), 1.2, 40); touch(); }, {passive: false}); }
    picture() { this.r.render(this.s, this.cam); return this.cv; }
    dispose() { this.r.dispose(); }
  }
  root.HopStage = {Stage, Hoptic, WORLDS};
})(self);
