// Move builder: makes a movement that may never have been done, and makes it obey physics.
// The body's middle flies on an exact parabola, spinning speeds up when the body gets small (angular momentum stays the
// same), planted feet and hands stay planted, and every pushing force follows from the path. Plain functions, no page access.
// Directions: x along the line, y up, z to the runner's right when running along x. Metres, seconds, radians inside.
(function (root) {
  'use strict';
  const G = 9.81, FS = 60, D2R = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, ease = u => { u = clamp(u, 0, 1); return u * u * u * (u * (6 * u - 15) + 10); };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
  const rot = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), q = dot(k, v) * (1 - c), w = cross(k, v); return [v[0] * c + w[0] * s + k[0] * q, v[1] * c + w[1] * s + k[1] * q, v[2] * c + w[2] * s + k[2] * q]; };
  // ---------- body ----------
  const SEG = [[11, 13, .0271, .577], [12, 14, .0271, .577], [13, 15, .0162, .457], [14, 16, .0162, .457], [15, 19, .0061, .79], [16, 20, .0061, .79], [23, 25, .1416, .4095], [24, 26, .1416, .4095], [25, 27, .0433, .4459], [26, 28, .0433, .4459], [29, 31, .0137, .44], [30, 32, .0137, .44]]; // de Leva, as in the measuring engine
  const comOf = p => { let c = [0, 0, 0]; c = add(c, lerp(p[7], p[8], .5), .0694); c = add(c, lerp(lerp(p[11], p[12], .5), lerp(p[23], p[24], .5), .45), .4346); for (const [a, b, m, k] of SEG) c = add(c, lerp(p[a], p[b], k), m); return c; };
  function inertia(p, ax, c) { // about an axis through the middle, for 1 kg of body
    let I = 0; const pt = (q, m) => { const r = sub(q, c), h = dot(r, ax); I += m * (dot(r, r) - h * h); }; pt(lerp(p[7], p[8], .5), .0694); const s = lerp(p[11], p[12], .5), h = lerp(p[23], p[24], .5); for (const u of [.1, .45, .8]) pt(lerp(s, h, u), .4346 / 3); I += .4346 * .012; for (const [a, b, m] of SEG) { pt(lerp(p[a], p[b], .2), m / 2); pt(lerp(p[a], p[b], .75), m / 2); } return I + .012; }
  function bones(H, src) { // lengths for a height in shoes, or taken from a filmed clip
    const b = {sp: .285 * H, sw: .098 * H, hw: .052 * H, ua: .163 * H, fa: .142 * H, ha: .055 * H, th: .236 * H, sh: .232 * H, ft: .137 * H, an: .044 * H, hd: .128 * H, heel: .035 * H};
    return src ? {...b, ...src} : b;
  }
  // A pose is a set of angles in degrees, seen from the side: legs and arms from straight down (+ = forward and up),
  // t = trunk leaning forward, ft = toes up, aa/ab = arms and legs out to the side, sy = shoulders turned, g = hands to the shins.
  const POSE = {
    stand: {t: 2, th: 4, sh: -3, ft: 0, ua: 4, fa: 16, aa: 9, ab: 5, hd: 4},
    crouch: {t: 40, th: 78, sh: -28, ft: 0, ua: -62, fa: -48, aa: 12, ab: 9, hd: 12},
    drive: {t: 5, th: -4, sh: -7, ft: -58, ua: 158, fa: 168, aa: 10, ab: 4, hd: -6},
    set: {t: -4, th: -3, sh: -10, ft: -62, ua: 172, fa: 176, aa: 7, ab: 4, hd: -16},
    setF: {t: 12, th: -6, sh: -10, ft: -62, ua: 160, fa: 150, aa: 9, ab: 4, hd: 6},
    hop: {t: 20, th: 66, sh: -34, ft: -18, ua: 108, fa: 92, aa: 24, ab: 7, hd: 6},
    float: {t: 12, th: 30, sh: -58, ft: -36, ua: 138, fa: 128, aa: 34, ab: 8, hd: 0},
    reach: {t: 26, th: 52, sh: 14, ft: 6, ua: 62, fa: 54, aa: 20, ab: 7, hd: 14},
    squat: {t: 44, th: 92, sh: -26, ft: 0, ua: 70, fa: 78, aa: 14, ab: 13, hd: 10},
    tuck: {t: 30, th: 130, sh: 6, ft: -22, ua: 62, fa: 40, aa: 10, ab: 8, hd: 26, g: 1},
    pike: {t: 34, th: 112, sh: 108, ft: 80, ua: 84, fa: 92, aa: 6, ab: 3, hd: 22, g: 1},
    layout: {t: -7, th: -10, sh: -16, ft: -66, ua: 12, fa: 16, aa: 26, ab: 2, hd: -10},
    wrap: {t: -3, th: -4, sh: -8, ft: -66, ua: 44, fa: 112, aa: -8, ab: 1, hd: 0},
    open: {t: 6, th: 34, sh: -14, ft: -30, ua: 110, fa: 96, aa: 26, ab: 6, hd: 8},
    dive: {t: 74, th: -8, sh: -34, ft: -50, ua: 112, fa: 104, aa: 8, ab: 6, hd: 40},
    kong: {t: 62, th: 96, sh: -26, ft: -30, ua: 48, fa: 30, aa: 10, ab: 9, hd: 30},
    hang: {t: 2, th: -6, sh: -14, ft: -50, ua: 176, fa: 178, aa: 9, ab: 3, hd: 0},
    kickUp: {t: -18, th: 34, sh: 26, ft: -40, ua: 158, fa: 164, aa: 9, ab: 3, hd: 6},
    arch: {t: 16, th: -26, sh: -52, ft: -60, ua: 196, fa: 190, aa: 9, ab: 4, hd: -6}
  };
  const CH = ['t', 'ft0', 'ft1', 'th0', 'th1', 'sh0', 'sh1', 'ua0', 'ua1', 'fa0', 'fa1', 'aa0', 'aa1', 'ab0', 'ab1', 'hd', 'sy', 'g', 'roll'], TWO = ['ft', 'th', 'sh', 'ua', 'fa', 'aa', 'ab'];
  const full = p => { const o = {t: p.t || 0, hd: p.hd || 0, sy: p.sy || 0, g: p.g || 0, roll: p.roll || 0}; for (const k of TWO) { const v = p[k] == null ? 0 : p[k]; o[k + '0'] = Array.isArray(v) ? v[0] : v; o[k + '1'] = Array.isArray(v) ? v[1] : v; } return o; };
  const blend = (a, b, u) => { const o = {}; for (const c of CH) o[c] = mix(a[c], b[c], u); return o; }, swap = p => { const o = {...p, sy: -p.sy, roll: -p.roll}; for (const k of TWO) { o[k + '0'] = p[k + '1']; o[k + '1'] = p[k + '0']; } return o; };
  const lean = (p, a) => { const o = {...p}; o.t += a; for (const k of ['th', 'sh']) { o[k + '0'] -= a; o[k + '1'] -= a; } return o; }; // the whole body tipped over its toes
  const run = (() => { const td = full({t: 9, th: [30, -6], sh: [4, -96], ft: [4, -50], ua: [-34, 40], fa: [30, 112], aa: 10, ab: 2, hd: 4, sy: 10}), ms = full({t: 11, th: [16, 30], sh: [-24, -84], ft: [0, -40], ua: [4, 6], fa: [80, 84], aa: 12, ab: 2, hd: 4, sy: 0}), to = full({t: 11, th: [-24, 66], sh: [-42, -22], ft: [-52, -6], ua: [44, -38], fa: [118, 26], aa: 10, ab: 2, hd: 4, sy: -10}), fl = full({t: 9, th: [-14, 58], sh: [-72, -6], ft: [-56, 0], ua: [36, -34], fa: [112, 28], aa: 10, ab: 2, hd: 4, sy: -10}); return {td, ms, to, fl}; })();
  // joints in the body's own frame: forward, up, right; hips' middle at the origin
  function joints(p, B) {
    const P = [], dn = (a, side, s) => { const x = a * D2R, y = side * D2R; return [Math.sin(x) * Math.cos(y), -Math.cos(x) * Math.cos(y), s * Math.sin(y)]; }, t = p.t * D2R, up = [Math.sin(t), Math.cos(t), 0], sy = p.sy * D2R, across = [Math.sin(-sy), 0, Math.cos(sy)];
    const hip = s => [0, 0, s * B.hw], shM = add([0, 0, 0], up, B.sp); P[23] = hip(-1); P[24] = hip(1);
    [[11, 13, 15, 19, -1, '0'], [12, 14, 16, 20, 1, '1']].forEach(([a, b, c, d, s, q]) => { P[a] = add(add(shM, across, s * B.sw), up, -.02); const u = dn(p['ua' + q], p['aa' + q], s), f = dn(p['fa' + q], p['aa' + q] * (p['fa' + q] > 100 ? .2 : .55), s); P[b] = add(P[a], u, B.ua); P[c] = add(P[b], f, B.fa); P[d] = add(P[c], f, B.ha); P[d === 19 ? 17 : 18] = P[d]; P[d === 19 ? 21 : 22] = P[d]; });
    [[23, 25, 27, 29, 31, -1, '0'], [24, 26, 28, 30, 32, 1, '1']].forEach(([a, b, c, he, to, s, q]) => { const u = dn(p['th' + q], p['ab' + q], s), f = dn(p['sh' + q], p['ab' + q] * .4, s); P[b] = add(P[a], u, B.th); P[c] = add(P[b], f, B.sh); foot(P, c, he, to, p['ft' + q] * D2R, [1, 0, 0], [0, 1, 0], B); });
    if (p.g > .01) for (const [sh, el, wr, ix, kn, an, s] of [[11, 13, 15, 19, 25, 27, -1], [12, 14, 16, 20, 26, 28, 1]]) { const tg = add(add(lerp(P[kn], P[an], .38), [.045, 0, 0]), [0, 0, s * .03]), T = lerp(P[wr], tg, p.g); limb(P, sh, el, wr, T, B.ua, B.fa, [-.3, -.6, s * .8]); P[ix] = add(P[wr], unit(sub(P[an], P[kn])), B.ha * .8); }
    const h = (p.hd * .8 + p.t * .35) * D2R, hu = [Math.sin(h), Math.cos(h), 0], hf = [Math.cos(h), -Math.sin(h), 0], c = add(add(shM, hu, B.hd), hf, .02); P[7] = add(c, [0, 0, 1], -.075); P[8] = add(c, [0, 0, 1], .075); P[0] = add(c, hf, .1); for (let i = 1; i < 33; i++) if (!P[i]) P[i] = i < 11 ? P[0] : P[15]; return P;
  }
  function foot(P, an, he, to, a, f, u, B) { const d = add([f[0] * Math.cos(a), f[1] * Math.cos(a), f[2] * Math.cos(a)], u, Math.sin(a)), n = add([-f[0] * Math.sin(a), -f[1] * Math.sin(a), -f[2] * Math.sin(a)], u, Math.cos(a)); P[he] = add(add(P[an], n, -B.an), d, -B.heel); P[to] = add(add(P[an], n, -B.an), d, B.ft); }
  function limb(P, a, b, c, T, l1, l2, pole) { // two-bone reach: end c goes to T, the middle joint bends towards pole
    const A = P[a], d0 = sub(T, A), L = len(d0) || 1e-6, d = clamp(L, Math.abs(l1 - l2) + .01, l1 + l2 - .004), u = [d0[0] / L, d0[1] / L, d0[2] / L], x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let w = sub(pole, [u[0] * dot(pole, u), u[1] * dot(pole, u), u[2] * dot(pole, u)]); w = unit(w); P[b] = add(add(A, u, x), w, h); P[c] = add(A, u, d); return L - d;
  }
  // smooth curve through poses at given times (no overshoot)
  function curve(keys) {
    const n = keys.length, t = keys.map(k => k[0]), S = {}; for (const c of CH) { const y = keys.map(k => k[1][c]), d = [], m = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / Math.max(1e-6, t[i + 1] - t[i]); for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]); S[c] = {y, m}; }
    return q => { let i = 0; while (i < n - 2 && q > t[i + 1]) i++; const h = Math.max(1e-6, t[i + 1] - t[i]), u = clamp((q - t[i]) / h, 0, 1), o = {}, u2 = u * u, u3 = u2 * u; for (const c of CH) { const {y, m} = S[c]; o[c] = (2 * u3 - 3 * u2 + 1) * y[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * y[i + 1] + (u3 - u2) * h * m[i + 1]; } return o; };
  }
  // path with given place, speed and acceleration at both ends
  function quint(T, p0, v0, a0, p1, v1, a1) { const f = [0, 1, 2].map(k => { const h = p1[k] - p0[k] - v0[k] * T - a0[k] * T * T / 2, v = v1[k] - v0[k] - a0[k] * T, a = a1[k] - a0[k], T2 = T * T; return [p0[k], v0[k], a0[k] / 2, (20 * h - 8 * v * T + a * T2) / (2 * T2 * T), (-30 * h + 14 * v * T - 2 * a * T2) / (2 * T2 * T2), (12 * h - 6 * v * T + a * T2) / (2 * T2 * T2 * T)]; }); return t => f.map(c => c[0] + t * (c[1] + t * (c[2] + t * (c[3] + t * (c[4] + t * c[5]))))); }
  const g3 = [0, -G, 0], o3 = [0, 0, 0], BAR_STEP = .85; // how far in front of you a bar hangs when you jump up to it

  // angles back from joints: the inverse of joints(), for poses taken from a filmed clip. fc: the way the body faces
  function anglesOf(P, fc) {
    const c = Math.cos(fc), s = Math.sin(fc), loc = v => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c], d = (a, b) => unit(loc(sub(P[b], P[a]))), dg = 1 / D2R, o = {}, sw = (v, q) => [Math.atan2(v[0], -v[1]) * dg, Math.asin(clamp(v[2] * q, -1, 1)) * dg], un = a => (a < -120 ? a + 360 : a);
    const up = unit(loc(sub(lerp(P[11], P[12], .5), lerp(P[23], P[24], .5)))); o.t = Math.atan2(up[0], up[1]) * dg; const sh = d(11, 12); o.sy = clamp(-Math.atan2(sh[0], sh[2]) * dg, -50, 50); o.g = 0; o.roll = 0;
    [[11, 13, 15, 23, 25, 27, 29, 31, -1], [12, 14, 16, 24, 26, 28, 30, 32, 1]].forEach(([a, b, w, h, k, n, he, to, q], i) => { let v = sw(d(a, b), q); o['ua' + i] = un(v[0]); o['aa' + i] = clamp(v[1], -40, 80); v = sw(d(b, w), q); let f = un(v[0]); if (f < o['ua' + i] - 40) f += 360; o['fa' + i] = Math.min(f, o['ua' + i] + 170); v = sw(d(h, k), q); o['th' + i] = un(v[0]); o['ab' + i] = clamp(v[1], -15, 50); v = sw(d(k, n), q); let g = v[0]; if (g > o['th' + i] + 25) g -= 360; o['sh' + i] = Math.max(g, o['th' + i] - 165); v = d(he, to); o['ft' + i] = clamp(Math.atan2(v[1], Math.hypot(v[0], v[2])) * dg * (v[0] < -.3 && Math.abs(v[1]) < .5 ? 0 : 1), -85, 60); });
    const hd = unit(loc(sub(lerp(P[7], P[8], .5), lerp(P[11], P[12], .5)))); o.hd = clamp((Math.atan2(hd[0], hd[1]) * dg - o.t * .35) / .8, -40, 60); return o;
  }
  const facing = P => { const a = add(unit(sub(P[12], P[11])), unit(sub(P[24], P[23]))); return Math.atan2(-a[0], a[2]); }; // the way the chest points, seen from above

  /* The plan: {H, start: {y}, steps: [...]}. A step leaves the place you stand on and arrives at the next one:
     {gap, dy, pop, from: 'stand'|'run'|'bar'|'clip' ('bar' works anywhere in the line), flips, dir: 'front'|'back'|'side', twist (turns), shape: 'tuck'|'pike'|'layout'|'hop'|'float', tight 0..1, via: null|'kong'|'wall', land: 'stick'|'flow'} */
  function build(plan, opt = {}) {
    const B = bones(plan.H || 1.8, opt.bones), out = {P: [], com: [], flights: [], phases: [], surf: [], spots: [], fs: FS}, warn = []; const say = (k, w) => { if (!warn.some(q => q.k === k && q.w === w)) warn.push({k, w}); };
    let face = 0, pos = [0, plan.start && plan.start.y || 0, 0]; // where the toes are; travel is along +x
    const F = () => [Math.cos(face), 0, Math.sin(face)], phase = (name, a) => { const n = out.P.length; if (n > a) out.phases.push({name, a, b: n - 1}); };
    const world = (L, fc, at) => { const c = Math.cos(fc), s = Math.sin(fc); return L.map(p => [p[0] * c - p[2] * s + at[0], p[1] + at[1], p[0] * s + p[2] * c + at[2]]); }; // body frame -> room (forward turned by the way you face)
    const feetAt = (toe, fc, only) => { const r = [-Math.sin(fc), 0, Math.cos(fc)]; return [only === 1 ? null : add(toe, r, only === 0 ? -.03 : -B.hw * 1.25), only === 0 ? null : add(toe, r, only === 1 ? .03 : B.hw * 1.25)]; };
    // one frame with the body's middle at c, planted toes where they are, hands where they hold
    function place(p, c, fc, toes, hands, tilt) {
      let L = joints(p, B); const f = [Math.cos(fc), 0, Math.sin(fc)], up = [0, 1, 0]; let at = sub(c, world([comOf(L)], fc, [0, 0, 0])[0]), P = null;
      for (let it = 0; it < 6; it++) {
        P = world(L, fc, at).map(q => q.slice()); if (tilt) P = tilt(P, c);
        for (let s = 0; s < 2; s++) if (toes && toes[s]) { const [hp, kn, an, he, to] = s ? [24, 26, 28, 30, 32] : [23, 25, 27, 29, 31]; let a = Math.min(0, p['ft' + s]) * D2R; const T = toes[s].p || toes[s], wl = toes[s].n, pole = wl ? [.2, 1, (s ? 1 : -1) * .25] : add(add(f, up, .15), [-Math.sin(fc), 0, Math.cos(fc)], (s ? 1 : -1) * Math.tan(clamp(p['ab' + s], 0, 30) * D2R) * 1.1);
          if (wl) { const A = add(add(T, [0, 1, 0], -B.ft), wl, B.an); limb(P, hp, kn, an, A, B.th, B.sh, pole); P[to] = add(T, wl, .012); P[he] = add(P[to], [0, 1, 0], -B.ft - B.heel); continue; }
          let A; for (let q = 0; q < 14; q++) { const d = add([f[0] * Math.cos(a), 0, f[2] * Math.cos(a)], up, Math.sin(a)), n = add([-f[0] * Math.sin(a), 0, -f[2] * Math.sin(a)], up, Math.cos(a)); A = add(add(T, d, -B.ft), n, B.an); if (len(sub(A, P[hp])) < (B.th + B.sh) * .995 || a < -80 * D2R) break; a -= 6 * D2R; } // up on the toes when the leg is stretched
          limb(P, hp, kn, an, A, B.th, B.sh, pole); foot(P, an, he, to, a, f, up, B); }
        for (let s = 0; s < 2; s++) if (hands && hands[s]) { const [sh, el, wr, ix] = s ? [12, 14, 16, 20] : [11, 13, 15, 19]; limb(P, sh, el, wr, hands[s], B.ua, B.fa, hands.pole || add([-f[0] * .6, 0, -f[2] * .6], [-Math.sin(fc), 0, Math.cos(fc)], s ? .5 : -.5)); P[ix] = add(P[wr], hands.dir || f, B.ha); }
        const e = sub(c, comOf(P)); if (len(e) < 5e-4) break; at = add(at, e); }
      return P;
    }
    const push = (P, c) => { out.P.push(P); out.com.push(c); };
    // body's middle relative to the toes for a pose that stands on them
    const over = (p, fc) => { const L = joints(p, B), t = lerp(L[31], L[32], .5), low = L[31][1] < L[32][1] ? L[31] : L[32]; return world([sub(comOf(L), [t[0], Math.min(t[1], low[1]), t[2]])], fc, [0, 0, 0])[0]; };
    const over1 = (p, fc, s) => world([sub(comOf(joints(p, B)), joints(p, B)[s ? 32 : 31])], fc, [0, 0, 0])[0];
    const ts = T => Math.max(2, Math.round(T * FS));
    let cur = {p: full(POSE.stand), c: null, v: o3};
    { cur.c = add(pos, over(cur.p, face)); cur.c = [pos[0] - .09, cur.c[1], pos[2]]; }
    const steps = plan.steps || [], first = steps[0] || {};
    // ----- run-up -----
    let runV = 0;
    if (first.from === 'run') { runV = clamp(first.speed || 4.2, 2.5, 7); }
    const hold = (T, name) => { const a = out.P.length, toes = feetAt(pos, face), n = ts(T); for (let i = 0; i < n; i++) { const br = Math.sin(i / FS * 2.2) * .004; push(place(cur.p, add(cur.c, [0, br, 0]), face, toes), add(cur.c, [0, br, 0])); } if (name) phase(name, a); };
    function runUp(v, nSteps, end) { // steps end so that the last foot lands at 'end' (toes)
      const a = out.P.length, Ts = clamp(.92 / v, .12, .24), Tf = .095, vy = G * Tf / 2, Lst = v * (Ts + Tf); let foot1 = nSteps % 2;
      const hAt = q => over1(q, 0, 0), tdx = v * Ts * .5, y = hAt(run.to)[1] * .985, x0 = end[0] - Lst * nSteps;
      let c = [x0 - tdx, end[1] + y - vy * .0, end[2]];
      for (let k = 0; k < nSteps; k++) {
        const s = (k + foot1) % 2, m = q => (s ? swap(q) : q), toe = [x0 + Lst * k, end[1], end[2]], u0 = clamp((k + 1) / 2.2, .35, 1), n = ts(Ts), qn = quint(Ts, c, [v * (k ? 1 : u0), -vy, 0], g3, [toe[0] + tdx, c[1], c[2]], [v, vy, 0], g3), pz = curve([[0, m(run.td)], [Ts * .45, m(run.ms)], [Ts, m(run.to)]]), toes = [s ? null : add(toe, [0, 0, -.03]), s ? add(toe, [0, 0, .03]) : null];
        for (let i = 0; i < n; i++) { const t = i / n * Ts, q = qn(t); push(place(pz(t), q, 0, toes), q); } c = [toe[0] + tdx, c[1], c[2]];
        if (k === nSteps - 1) { cur = {p: m(run.to), c, v: [v, vy, 0], foot: s}; break; }
        const nf = ts(Tf), mm = q => (s ? q : swap(q)), pf = curve([[0, m(run.to)], [Tf * .5, m(run.fl)], [Tf, mm(run.td)]]); for (let i = 0; i < nf; i++) { const t = i / nf * Tf, q = [c[0] + v * t, c[1] + vy * t - G * t * t / 2, c[2]]; push(place(pf(t), q, 0), q); } c = [c[0] + v * Tf, c[1], c[2]];
      }
      phase('Run-up', a);
    }
    out.spots.push({k: 0, x: pos[0], z: pos[2], y: pos[1], face, run: runV > 0, bar: first.from === 'bar'});
    if (first.from !== 'bar' && first.from !== 'clip' && !runV) hold(.35, 'Ready');
    // ----- every step of the line -----
    steps.forEach((st, k) => {
      const last = k === steps.length - 1, next = steps[k + 1], flips = Math.max(0, st.flips || 0), sg = st.dir === 'back' ? -1 : 1, side = st.dir === 'side', tw = st.twist || 0, shape = flips || Math.abs(tw) > .75 ? st.shape || (flips ? 'tuck' : 'layout') : st.shape || 'hop';
      const start = out.P.length, reach = k > 0 && st.from === 'bar', off0 = reach ? BAR_STEP : 0, gap = st.gap == null ? 1.5 : st.gap, to = [pos[0] + off0 + gap, pos[1] + (st.dy || 0), pos[2]], cosF = Math.cos(face); // travel seen by the body: forward (1) or backward (-1)
      // at a bar you always face the way you swing
      const faceB = st.from === 'bar' ? 2 * Math.PI * Math.round(face / 2 / Math.PI) : face; let spin = 2 * Math.PI * tw, face2 = faceB + spin; const cos2 = Math.cos(face2);
      // flight time from the height of the jump
      const setP = full(flips ? (side ? POSE.drive : sg < 0 ? POSE.set : POSE.setF) : POSE.drive), one = k === 0 && runV > 0 && !flips ? cur.foot : null;
      const pop = Math.max(st.pop == null ? .35 : st.pop, (st.dy || 0) + .12); let vy = Math.sqrt(2 * G * pop), T = vy / G * 2, vx = 0, pTO = setP, pTD = full(POSE.reach), cTO, cTD;
      for (let it = 0; it < 8; it++) { // the lean at takeoff and landing depends on the speed, and the speed on the lean
        const aT = clamp(Math.atan2(vx, vy + 1.6) / D2R * .62, -30, 40) * cosF, aL = clamp(vx * 6.6, -26, 26) * cos2; pTO = lean(setP, aT); pTD = lean(full(flips && Math.abs(vx) < 1 ? {...POSE.reach, th: 38, sh: -4, t: 18, ua: 74} : POSE.reach), -aL);
        cTO = add(pos, over(pTO, face)); cTD = add(to, over(pTD, face2)); const dy = cTD[1] - cTO[1], ds = vy * vy - 2 * G * dy; T = (vy + Math.sqrt(Math.max(.05, ds))) / G; vx = (cTD[0] - cTO[0]) / T; }
      let vO = [vx, vy, 0], vI = [vx, vy - G * T, 0], a0 = out.P.length, V = null; const clip = k === 0 && st.from === 'clip' && opt.base ? opt.base : null;
      if (st.via === 'kong') V = kongPlan(st, pTO, cTO, pTD, cTD); else if (st.via === 'wall') V = wallPlan(st, pTO, cTO, pTD, cTD); else if (reach) V = barPlan(); if (V) vO = V.vO;
      // --- push off ---
      if (clip) { // your own run-up and push-off, moved so it leaves from here
        const W = fitClip(clip, st, pos); pTO = W.pTO; pTD = W.pTD; cTO = W.cTO; cTD = W.cTD; T = W.T; vO = W.vO; vI = [vO[0], vO[1] - G * T, 0]; vx = vO[0]; vy = vO[1]; face = W.face; W.pre.forEach((P, i) => push(P, W.preC[i])); phase('Your run-up', 0); cur.W = W; }
      else if (k === 0 && st.from === 'bar') swing(pos[0], null);
      else if (k === 0 && runV) { // last steps, then a powerful plant on both feet
        const nS = 5, plant = add(pos, [0, 0, 0]); runUp(runV, nS, add(plant, [-clamp(runV * .36, .9, 1.9), 0, 0])); a0 = out.P.length;
        const c0 = cur.c, tdP = lean(full({...POSE.reach, t: 12, th: 42, sh: 4, ua: -30, fa: 10}), -clamp(runV * 4.4, 8, 24)), cA = add(plant, over(tdP, 0)), dy = cA[1] - c0[1], v0y = 1.15, Tf = Math.max(.12, (v0y + Math.sqrt(Math.max(.05, v0y * v0y - 2 * G * dy))) / G), vx0 = (cA[0] - c0[0]) / Tf, n = ts(Tf), pz = curve([[0, cur.p], [Tf * .5, blend(cur.p, tdP, .55)], [Tf, tdP]]);
        for (let i = 0; i < n; i++) { const t = i / n * Tf, q = [c0[0] + vx0 * t, c0[1] + v0y * t - G * t * t / 2, c0[2]]; push(place(pz(t), q, 0), q); }
        cur = {p: tdP, c: cA, v: [vx0, v0y - G * Tf, 0]}; phase('Hurdle', a0); a0 = out.P.length;
        const dep = .16, qn = bounce(cur.c, cur.v, cTO, vO, dep), Ts = qn.T, mid1 = full({...POSE.crouch, t: 16, th: 48, sh: -20, ua: 30, fa: 50}), pp = curve([[0, tdP], [Ts * .45, mid1], [Ts * .8, blend(mid1, pTO, .72)], [Ts, pTO]]), toes = feetAt(pos, face), m = ts(Ts);
        for (let i = 0; i < m; i++) { const t = i / m * Ts, q = qn(t); push(place(pp(t), q, face, toes), q); } phase('Punch', a0);
      } else if (cur.flow) { // straight from the last landing into this jump
        const qn = bounce(cur.c, cur.v, cTO, vO, .3), Ts = qn.T, low = full({...POSE.squat, t: 34, th: 74, ua: -30, fa: -10}), pp = curve([[0, cur.p], [Ts * .42, low], [Ts * .78, blend(low, pTO, .7)], [Ts, pTO]]), toes = feetAt(pos, face), m = ts(Ts); for (let i = 0; i < m; i++) { const t = i / m * Ts, q = qn(t); push(place(pp(t), q, face, toes), q); } phase('Rebound', a0);
      } else { // from standing: sink with the arms back, then drive
        const deep = clamp(.2 + pop * .36 + Math.abs(vx) * .03, .22, .46), base = cur.c, cL = [pos[0] - .09 + cosF * .0 + vx * .035, base[1] - deep, pos[2]], T1 = .42, crouch = lean(full(sg < 0 && flips ? {...POSE.crouch, t: 30, th: 70} : POSE.crouch), clamp(vx * 2.5, -8, 10) * cosF), q1 = quint(T1, base, o3, o3, cL, [vx * .12, 0, 0], [vx * .8, 6, 0]), toes = feetAt(pos, face), n1 = ts(T1), pc = curve([[0, cur.p], [T1 * .5, blend(cur.p, crouch, .55)], [T1, crouch]]);
        for (let i = 0; i < n1; i++) { const t = i / n1 * T1, q = q1(t); push(place(pc(t), q, face, toes), q); } phase('Sink', a0); a0 = out.P.length;
        const rise = cTO[1] - cL[1], T2 = clamp(1.75 * rise / vy, .16, .42), q2 = quint(T2, cL, [vx * .12, 0, 0], [vx * .8, 6, 0], cTO, vO, g3), n2 = ts(T2), pd = curve([[0, crouch], [T2 * .5, blend(crouch, pTO, .5)], [T2, pTO]]); for (let i = 0; i < n2; i++) { const t = i / n2 * T2, q = q2(t); push(place(pd(t), q, face, toes), q); } phase('Drive', a0);
      }
      // --- in the air ---
      if (V) { V.fly(); }
      a0 = out.P.length; const n = Math.max(6, Math.round(T * FS)), tight = st.tight == null ? .7 : st.tight, key = shapePose(shape, tight, Math.abs(tw) > .4 && shape === 'layout'), keys = flips || Math.abs(tw) > .75 ? (() => { const many = flips > 1 || Math.abs(tw) > 1.4, u1 = many ? .2 : .3, u2 = many ? .8 : .66; return [[0, pTO], [.1, blend(pTO, key, .22)], [u1, key], [u2, key], [Math.min(.93, u2 + .15), blend(key, full(POSE.open), .8)], [1, pTD]]; })() : shape === 'float' ? [[0, pTO], [.3, full(POSE.float)], [.62, full({...POSE.hop, th: 54})], [1, pTD]] : shape === 'layout' ? [[0, pTO], [.5, blend(pTO, full(POSE.open), .5)], [1, pTD]] : [[0, pTO], [.24, blend(pTO, full(POSE.hop), .55)], [.55, full(POSE.hop)], [1, pTD]], pz = curve(keys.map(([u, p]) => [u * T, p]));
      const ax = side ? [1, 0, 0] : [0, 0, 1], turn = 2 * Math.PI * flips * (side ? 1 : -sg), w = [], pf = []; let sum = 0;
      for (let i = 0; i <= n; i++) { const p = pz(i / n * T), L = joints(p, B), c = comOf(L); pf.push(p); const u = i / n, r = ease(u / .1) * ease((1 - u) / .1); w.push((flips ? 1 / inertia(L, ax, c) : 0) * (.25 + .75 * r)); } for (let i = 0; i < n; i++) sum += (w[i] + w[i + 1]) / 2;
      let ang = 0, pk = 0; const cork = st.shape === 'cork' ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const t = i / n * T, u = i / n, q = [cTO[0] + vx * t, cTO[1] + vy * t - G * t * t / 2, cTO[2] + (cTD[2] - cTO[2]) * u], L = joints(pf[i], B), c = comOf(L), th = flips ? ang / sum * turn : 0, tws = spin * (flips || Math.abs(tw) > .75 ? ease((u - .1) / .78) : ease((u - .05) / .85)), off = cork * Math.sin(Math.PI * u) * 38 * D2R;
        const P = L.map(p => { let v = sub(p, c); v = rot(v, [0, 1, 0], -tws); if (off) v = rot(v, [1, 0, 0], off); if (th) v = rot(v, ax, th); return v; }); const cs = Math.cos(face), sn = Math.sin(face); push(P.map(v => [v[0] * cs - v[2] * sn + q[0], v[1] + q[1], v[0] * sn + v[2] * cs + q[2]]), q);
        const dA = (w[i] + w[i + 1]) / 2 / sum * Math.abs(turn) * n / T; if (flips) pk = Math.max(pk, dA); ang += (w[i] + w[i + 1]) / 2;
      }
      out.flights.push([a0, out.P.length - 1]); phase(flips ? `${flips > 1 ? ['', '', 'Double ', 'Triple ', 'Quad '][flips] || flips + 'x ' : ''}${side ? 'side flip' : sg < 0 ? 'back flip' : 'front flip'}` : 'Flight', a0); out.phases[out.phases.length - 1].name = cap(out.phases[out.phases.length - 1].name);
      (out.steps = out.steps || []).push({air: T, height: pop, speed: Math.hypot(vx, vy), vx, vy, impact: Math.hypot(vI[0], vI[1]), spin: pk / 2 / Math.PI, spin0: flips ? w[0] / .25 / sum * Math.abs(turn) * n / T / 2 / Math.PI : 0, twist: Math.abs(tw) / T, gap: to[0] - pos[0] - off0, dy: st.dy || 0, a: start, f: out.flights[out.flights.length - 1], feet: pos[1]});
      // --- landing ---
      if (clip) { const W = cur.W; face = W.face + spin; a0 = out.P.length; W.after(face, cTD, vI).forEach(([P, c]) => push(P, c)); phase('Your landing', a0); pos = W.toes; out.spots.push({k: k + 1, x: pos[0], z: pos[2], y: pos[1], face}); if (!last) { const stand = full(POSE.stand), toes = feetAt(pos, face), e = out.P[out.P.length - 1], c1 = out.com[out.com.length - 1], cS = [pos[0] - .09 * Math.cos(face), add(pos, over(stand, face))[1], pos[2] - .09 * Math.sin(face)], p0 = anglesOf(e, face), n5 = 30; for (let i = 1; i <= n5; i++) { const u = ease(i / n5), q = lerp(c1, cS, u); push(place(blend(p0, stand, u), q, face, toes), q); } cur = {p: stand, c: cS, v: o3}; } return; }
      face = face2; pos = to; out.spots.push({k: k + 1, x: pos[0], z: pos[2], y: pos[1], face}); a0 = out.P.length; cur = {p: pTD, c: cTD, v: vI}; const flow = next && next.flow !== false && st.land === 'flow'; if (flow) { cur.flow = true; return; }
      const toes = feetAt(pos, face), stand = full(POSE.stand), cS = [pos[0] - .09 * Math.cos(face), add(pos, over(stand, face))[1], pos[2]], deep = clamp(.16 + Math.abs(vI[1]) * .062, .2, .56), cQ = [pos[0] - .07 * Math.cos(face), cS[1] - deep - .06, pos[2]], sq = blend(full(POSE.reach), full(POSE.squat), clamp(deep / .42, .4, 1.1)), T3 = clamp(2.35 * Math.max(.1, cTD[1] - cQ[1]) / Math.abs(vI[1]), .16, .5), q3 = quint(T3, cTD, vI, g3, cQ, o3, [0, 5, 0]), n3 = ts(T3), p3 = curve([[0, pTD], [T3 * .55, blend(pTD, sq, .72)], [T3, sq]]);
      for (let i = 0; i < n3; i++) { const t = i / n3 * T3, q = q3(t); push(place(p3(t), q, face, toes), q); } phase('Landing', a0); a0 = out.P.length;
      const T4 = .62, q4 = quint(T4, cQ, o3, [0, 5, 0], cS, o3, o3), n4 = ts(T4), p4 = curve([[0, sq], [T4 * .5, blend(sq, stand, .5)], [T4, stand]]); for (let i = 0; i < n4; i++) { const t = i / n4 * T4, q = q4(t); push(place(p4(t), q, face, toes), q); } cur = {p: stand, c: cS, v: o3}; phase('Stand up', a0); if (last) hold(.5, 'Stuck'); else hold(.12);
    // ----- helpers that need the plan's own state -----
    function hands2(at, fc, w = .2) { const r = [-Math.sin(fc), 0, Math.cos(fc)], h = [add(at, r, -w), add(at, r, w)]; return h; }
    function kongPlan(st, p0, c0, p1, c1) { // over a box: feet, hands, feet
      const h = st.h == null ? 1 : st.h; let v = clamp(runV || 4.4, 2.6, 7); const dive = full(POSE.dive), kg = full(POSE.kong), top = pos[1] + h, hy = top + .012, inC = [-.42, .5, 0], outC = [.2, .56, 0], up = Math.max(.12, hy + inC[1] - c0[1]), vy0 = Math.sqrt(2 * G * (up + .05)), tA = (vy0 + Math.sqrt(vy0 * vy0 - 2 * G * up)) / G, tF = Math.sqrt(2 * Math.max(.05, hy + outC[1] - c1[1]) / G); { const most = (c1[0] - c0[0] + inC[0] - outC[0]) / (tA + tF * .95); if (most < v) { v = Math.max(2.4, most); runV = v; } } const H = [c0[0] + v * tA - inC[0], hy, 0], cA = add(H, inC), cB = add(H, outC), Tc = .15, vB = v * .94;
      let tB = Math.max(.16, (c1[0] - cB[0]) / vB), vyB = (c1[1] - cB[1] + G * tB * tB / 2) / tB; if (vyB < .5) { vyB = .5; tB = (vyB + Math.sqrt(vyB * vyB + 2 * G * Math.max(.02, cB[1] - c1[1]))) / G; } const vb = (c1[0] - cB[0]) / tB;
      out.surf.push({type: 'box', x: H[0] - .02, y: top, z: 0, w: st.d || .6, d: 1.9});
      return {vO: [v, vy0, 0], fly() {
        let a = out.P.length; const n = ts(tA), pa = curve([[0, p0], [tA * .45, blend(p0, dive, .75)], [tA, blend(dive, kg, .3)]]); for (let i = 0; i < n; i++) { const t = i / n * tA, q = [c0[0] + v * t, c0[1] + vy0 * t - G * t * t / 2, 0], hs = i / n > .8 ? hands2(H, 0) : null; push(place(pa(t), q, 0, null, hs && blendHands(hs, pa(t), q, (i / n - .8) / .2)), q); } out.flights.push([a, out.P.length - 1]); phase('Dive', a); a = out.P.length;
        const q1 = quint(Tc, cA, [v, vy0 - G * tA, 0], g3, cB, [vb, vyB, 0], g3), m = ts(Tc), pb = curve([[0, blend(dive, kg, .3)], [Tc, kg]]); for (let i = 0; i < m; i++) { const t = i / m * Tc, q = q1(t); push(place(pb(t), q, 0, null, hands2(H, 0)), q); } phase('Hands', a);
        cTO = cB; vO = [vb, vyB, 0]; vx = vb; vy = vyB; T = tB; vI = [vx, vy - G * T, 0]; pTO = kg; st.shape = st.shape || 'kongOut'; }};
    }
    function blendHands(h, p, c, u) { const P = place(p, c, 0, null, null); return [lerp(P[15], h[0], ease(u)), lerp(P[16], h[1], ease(u))]; }
    function wallPlan(st, p0, c0, p1, c1) { // up the wall with one foot, and flip away from it
      const v = clamp(runV || 3, 2.4, 4.2), foot1 = [0, pos[1] + (st.h || .95), 0], w0 = full({t: -14, th: [96, 40], sh: [70, -40], ft: [0, -30], ua: [60, 100], fa: [90, 120], aa: 16, ab: 5, hd: 0}), w1 = full({t: -34, th: [52, 74], sh: [40, -20], ft: [0, -30], ua: 150, fa: 160, aa: 12, ab: 5, hd: -14}), dx0 = .62, dx1 = .86, up = Math.max(.1, foot1[1] + .12 - c0[1] + .0), vy0 = Math.max(2.3, Math.sqrt(2 * G * (up + .16))), tA = (vy0 + Math.sqrt(Math.max(.01, vy0 * vy0 - 2 * G * up))) / G * .72, yA = c0[1] + vy0 * tA - G * tA * tA / 2, xw = c0[0] + v * tA + dx0; foot1[0] = xw; const cA = [xw - dx0, yA, 0], cB = [xw - dx1, yA + .3, 0], Tc = .24, T2 = Math.max(.62, .5 + .16 * (st.flips || 1)), vyB = Math.max(1.6, (c1[1] - cB[1] + G * T2 * T2 / 2) / T2), tB = (vyB + Math.sqrt(vyB * vyB + 2 * G * (cB[1] - c1[1]))) / G, land = xw + (st.gap == null ? -1.9 : st.gap), off = c1[0] - to[0], vb = (land + off - cB[0]) / tB;
      out.surf.push({type: 'wall', x: xw + .1, y: pos[1] + 3.2, z: 0, w: .2, h: 3.2, d: 3.2}); const toe = {p: foot1, n: [-1, 0, 0]};
      return {vO: [v, vy0, 0], fly() {
        let a = out.P.length; const n = ts(tA), pa = curve([[0, p0], [tA * .5, blend(p0, w0, .6)], [tA, w0]]); for (let i = 0; i < n; i++) { const t = i / n * tA, q = [c0[0] + v * t, c0[1] + vy0 * t - G * t * t / 2, 0]; push(place(pa(t), q, 0, i / n > .82 ? [toe, null] : null), q); } out.flights.push([a, out.P.length - 1]); phase('Up', a); a = out.P.length;
        const q1 = quint(Tc, cA, [v, vy0 - G * tA, 0], g3, cB, [vb, vyB, 0], g3), m = ts(Tc), pb = curve([[0, w0], [Tc * .5, blend(w0, w1, .45)], [Tc, w1]]); for (let i = 0; i < m; i++) { const t = i / m * Tc, q = q1(t); push(place(pb(t), q, 0, [toe, null]), q); } phase('Wall', a);
        to[0] = land; cTD = [land + off, c1[1], 0]; cTO = cB; vO = [vb, vyB, 0]; vx = vb; vy = vyB; T = tB; vI = [vx, vy - G * T, 0]; pTO = w1; }};
    }
    // the body hanging from the bar at hb, turned q from straight down
    function hangAt(q, p, hb) { const L = joints(p, B), g = lerp(L[15], L[16], .5), c = comOf(L), d = sub(c, g), a = Math.atan2(d[0], -d[1]); return [L.map(z => add(rot(sub(z, g), [0, 0, 1], q - a), hb)), add(rot(sub(c, g), [0, 0, 1], q - a), hb)]; }
    function barPlan() { // from standing (or straight from a landing) up to a bar in front of you
      const hb = [pos[0] + BAR_STEP, pos[1] + (st.bar || 2.5), 0], a0c = 24 * D2R, pC = full({...POSE.hang, th: 20, sh: -44, ft: -46}), [PC, cC] = hangAt(-a0c, pC, hb), pE = anglesOf(PC, 0), p0 = lean(full(POSE.drive), 3 * cosF), c0 = add(pos, over(p0, face)), h = Math.max(.06, cC[1] - c0[1]), vy0 = Math.sqrt(2 * G * (h + .03)), tH = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 - 2 * G * (cC[1] - c0[1])))) / G, vx0 = (cC[0] - c0[0]) / tH, w0 = vx0 * Math.cos(a0c) - (vy0 - G * tH) * Math.sin(a0c);
      if (h > .95) say(k, 'reach'); pTO = p0; cTO = c0; vx = vx0; vy = vy0;
      return {vO: [vx0, vy0, 0], fly() {
        const a = out.P.length, n = ts(tH), pz = curve([[0, p0], [tH * .5, blend(p0, pE, .5)], [tH, pE]]), dir = unit(sub(PC[19], PC[15])), z0 = c0[2];
        for (let i = 0; i < n; i++) { const t = i / n * tH, u = i / n, q = [c0[0] + vx0 * t, c0[1] + vy0 * t - G * t * t / 2, mix(z0, cC[2], u)], f = mix(face, faceB, ease(u)); let hs = null; if (u > .55) { const N = place(pz(t), q, f, null, null), e = ease((u - .55) / .45); hs = [lerp(N[15], PC[15], e), lerp(N[16], PC[16], e)]; hs.dir = unit(lerp(unit(sub(N[19], N[15])), dir, e)); } push(place(pz(t), q, f, null, hs), q); }
        out.flights.push([a, out.P.length - 1]); phase('Up to the bar', a); face = faceB; swing(hb[0], {q: -a0c, w: w0 / 1.1, p: pC}); }};
    }
    function swing(bx, lead) { // hanging in a bar: swing back, swing through, let go. lead: you just caught the bar and are still moving
      const a1 = out.P.length, bh = st.bar || 2.5, fr = (st.release || 42) * D2R, hang = full(POSE.hang), arch = full(POSE.arch), kick = full(POSE.kickUp), rad = p => { const L = joints(p, B); return L[15][1] - comOf(L)[1]; }, R0 = rad(hang), hb = [bx, pos[1] + bh, 0], cAt = (f, R) => [bx + Math.sin(f) * R, hb[1] - Math.cos(f) * R, 0], w0 = Math.sqrt(G / R0), half = Math.PI / w0;
      cTO = cAt(fr, R0 * .97); let v = 0; const tgt = cTD; for (let q = 1; q < 9; q += .02) { const ux = q * Math.cos(fr), uy = q * Math.sin(fr), ds = uy * uy - 2 * G * (tgt[1] - cTO[1]); if (ds < 0) continue; const t = (uy + Math.sqrt(ds)) / G; if (cTO[0] + ux * t >= tgt[0]) { v = q; T = t; break; } } if (!v) { v = 6; T = 1; say(k, 'far'); }
      vx = (tgt[0] - cTO[0]) / T; vy = (tgt[1] - cTO[1] + G * T * T / 2) / T; const E = Math.cos(fr) - Math.hypot(vx, vy) ** 2 / (2 * G * R0), f0 = Math.acos(clamp(E, -.94, .98)); if (E < -.3) say(k, 'swing');
      out.surf.push({type: 'rail', a: [bx, hb[1], -1.1], b: [bx, hb[1], 1.1], y0: pos[1]});
      const seq = [], pend = (f, w, stop) => { const o = []; for (let i = 0; i < 400 && !stop(f, w); i++) { o.push(f); for (let z = 0; z < 8; z++) { w += -G / R0 * Math.sin(f) / FS / 8; f += w / FS / 8; } } return o; };
      let amp = f0 * .62, from = kick; if (lead) { const L = pend(lead.q, Math.max(.6, lead.w), (f, w) => w <= 0), n = L.length; amp = L[n - 1]; const top = blend(hang, kick, clamp(amp / .7, .3, 1)); L.forEach((q, i) => seq.push([q, blend(lead.p, top, ease(i / n))])); from = top; }
      const nb = Math.max(18, Math.round(half * FS * (lead ? 1.05 : 1))); for (let i = 0; i < nb; i++) seq.push([mix(amp, -f0, (1 - Math.cos(Math.PI * i / nb)) / 2), blend(from, arch, ease(i / nb))]);
      const F0 = pend(-f0, 0, f => f >= fr); F0.forEach((q, i) => { const u = i / F0.length; seq.push([q, u < .55 ? blend(arch, hang, ease(u / .55)) : blend(hang, kick, ease((u - .55) / .45))]); });
      for (const [q, p] of seq) push(...hangAt(q, p, hb)); phase('Swing', a1);
      const e = out.P[out.P.length - 1]; pTO = anglesOf(e, 0); cTO = out.com[out.com.length - 1]; vx = (tgt[0] - cTO[0]) / T; vy = (tgt[1] - cTO[1] + G * T * T / 2) / T; vO = [vx, vy, 0]; vI = [vx, vy - G * T, 0];
    }
    });
    if (!steps.length) hold(1);
    out.filmed = steps.some(s => s.from === 'clip'); joins(out, B); room(out, B); numbers(out); for (const k of out.within || []) say(k - 1, 'inside'); if (out.through) say(null, 'through'); out.warn = warn; return out;
  }
  /* Your own clip as the start of something new. base: {P, com, a, b (the flight's frames), fs, ground}. The run-up, the push-off and the landing
     stay yours; the part in the air is made new, with the gap, height, flips and twists you ask for. */
  function fitClip(base, st, pos) {
    const {P, com, a, b} = base, d = sub(com[b], com[a]), th = Math.hypot(d[0], d[2]) > .25 ? Math.atan2(d[2], d[0]) : facing(P[a]), c = Math.cos(th), s = Math.sin(th), toe = lerp(P[a][31], P[a][32], .5), y0 = Math.min(P[a][31][1], P[a][32][1]);
    const M = p => { const v = [p[0] - toe[0], p[1] - y0, p[2] - toe[2]]; return [v[0] * c + v[2] * s + pos[0], v[1] + pos[1], -v[0] * s + v[2] * c + pos[2]]; }, i0 = Math.max(0, base.from || 0, a - Math.round(1.5 * FS)), pre = [], preC = []; for (let i = i0; i <= a; i++) { pre.push(P[i].map(M)); preC.push(M(com[i])); }
    const n = b - a, T0 = n / FS, A = M(com[a]), Z = M(com[b]), face = facing(pre[pre.length - 1]), vy0 = (Z[1] - A[1]) / T0 + G * T0 / 2, ownPop = Math.max(.05, vy0 * vy0 / 2 / G), ownGap = Z[0] - A[0], pop = st.pop == null ? ownPop : st.pop, dyC = Z[1] - A[1] + (st.dyAdd || 0), vy = Math.sqrt(2 * G * Math.max(pop, dyC + .08)), T = (vy + Math.sqrt(vy * vy - 2 * G * dyC)) / G, gap = ownGap + (st.gapAdd || 0), vO = [gap / T, vy, 0], cTO = A, cTD = [A[0] + gap, A[1] + dyC, Z[2]];
    const w = 11, v1 = sub(preC[preC.length - 1], preC[preC.length - 3]).map(v => v * FS / 2), dv = sub(vO, v1), N = pre.length; for (let i = Math.max(0, N - w); i < N; i++) { const t = (i - N + 1) / FS, k = t * (1 + t * FS / w) ** 2, o = dv.map(v => v * k); preC[i] = add(preC[i], o); const lo = pre[i]; for (let j = 0; j < 33; j++) if (j < 25) lo[j] = add(lo[j], o); else if (j < 27) lo[j] = add(lo[j], o, .5); }
    const fL = facing(P[b].map(M)), pTO = anglesOf(pre[N - 1], face), pTD = anglesOf(P[b].map(M), fL);
    return {pre, preC, pTO, pTD, cTO, cTD, T, vO, face, ownPop, ownGap, T0, toes: [0, 0, 0], after(f2, cEnd, vI) {
      const o = [], e = Math.min(P.length - 1, b + Math.round(1.6 * FS)), g = f2 - fL, cg = Math.cos(g), sg = Math.sin(g), Zb = M(com[b]), R = p => { const v = sub(M(p), Zb); return [v[0] * cg - v[2] * sg + cEnd[0], v[1] + cEnd[1], v[0] * sg + v[2] * cg + cEnd[2]]; }; for (let i = b + 1; i <= e; i++) o.push([P[i].map(R), R(com[i])]); const l = o.length ? o[o.length - 1][0] : P[b].map(R); this.toes = lerp(l[31], l[32], .5); this.toes[1] = Math.min(l[31][1], l[32][1]); return o; }};
  }
  // The same push-off on another planet: the longest flight is flown again with that planet's gravity, the rest follows after it
  function worldify(M, g) {
    if (!M.flights.length) return null; const [a, b] = M.flights.reduce((p, q) => (q[1] - q[0] > p[1] - p[0] ? q : p)), T = (b - a) / FS, c0 = M.com[a], c1 = M.com[b], vx = (c1[0] - c0[0]) / T, vz = (c1[2] - c0[2]) / T, dy = c1[1] - c0[1], vy = dy / T + G * T / 2, ds = vy * vy - 2 * g * dy, T2 = clamp((vy + Math.sqrt(Math.max(0, ds))) / g, .05, 12), n = Math.max(2, Math.round(T2 * FS)), P = M.P.slice(0, a), com = M.com.slice(0, a), seen = (M.surf || []).some(s => s.seen);
    for (let i = 0; i <= n; i++) { const t = i / FS, u = a + i / n * (b - a), k = Math.min(b, Math.floor(u)), w = u - k, k1 = Math.min(b, k + 1), q = lerp(M.com[k], M.com[k1], w), c = [c0[0] + vx * t, c0[1] + vy * t - g * t * t / 2, c0[2] + vz * t]; P.push(M.P[k].map((p, j) => add(sub(lerp(p, M.P[k1][j], w), q), c))); com.push(c); }
    const e = com[com.length - 1], off = [e[0] - c1[0], e[1] - c1[1], e[2] - c1[2]], dn = P.length - 1 - b; for (let i = b + 1; i < M.P.length; i++) { P.push(M.P[i].map(p => add(p, off))); com.push(add(M.com[i], off)); }
    const ft = M.P[b], fx = (ft[31][0] + ft[32][0]) / 2, ox = (M.P[a][31][0] + M.P[a][32][0]) / 2, sg = Math.sign(fx - ox) || 1, surf = (M.surf || []).map(s => { if (s.type === 'rail') return s; return Math.abs(s.x - fx) < Math.abs(s.x - ox) || (s.x - fx) * sg > 0 ? {...s, x: s.x + off[0], z: s.z + off[2], y: s.y + off[1]} : s; }), mv = q => (q <= a ? q : q >= b ? q + dn : Math.round(a + (q - a) / (b - a) * n));
    if (seen) { // a filmed line: only this jump is flown again, so only this jump and what it touches is shown
      const near = (s, i0, i1) => { const c = s.type === 'rail' ? lerp(s.a, s.b, .5) : [s.x, s.y, s.z]; for (let i = Math.max(0, i0); i <= Math.min(M.com.length - 1, i1); i += 2) if (Math.hypot(M.com[i][0] - c[0], M.com[i][2] - c[2]) < 1.2 && c[1] < M.com[i][1] + .6 && c[1] > M.com[i][1] - 1.7) return true; return false; }, before = M.flights.filter(f => f[1] < a).pop(), after = M.flights.find(f => f[0] > b), s0 = Math.max(0, a - FS, before ? before[1] : 0), s1 = Math.min(M.P.length - 1, b + Math.round(.8 * FS), after ? after[0] : 1e9), sh = s => (s.type === 'rail' ? {...s, a: add(s.a, off), b: add(s.b, off)} : {...s, x: s.x + off[0], y: s.y + off[1], z: s.z + off[2]});
      const cut = v => v && [...v.slice(s0, a), ...Array.from({length: n + 1}, (_, i) => v[Math.min(v.length - 1, a + Math.round(i / n * (b - a)))]), ...v.slice(b + 1, s1 + 1)];
      return {...M, P: P.slice(s0, mv(s1) + 1), com: com.slice(s0, mv(s1) + 1), surf: [...(M.surf || []).filter(s => near(s, s0, a)), ...(M.surf || []).filter(s => near(s, b, s1)).map(sh)], ground: Math.min(M.ground, M.ground + off[1]), flights: [[a - s0, a - s0 + n]], phases: [{a: 0, b: a - s0 - 1, name: 'Takeoff'}, {a: a - s0, b: a - s0 + n, name: 'Flight'}, {a: a - s0 + n + 1, b: mv(s1) - s0, name: 'Landing'}], times: cut(M.times), info: {T: T2, dist: Math.hypot(vx, vz) * T2, high: vy * vy / 2 / g, T0: T, dist0: Math.hypot(vx, vz) * T, high0: vy * vy / 2 / G}};
    }
    return {...M, P, com, surf, ground: M.ground, flights: M.flights.map(f => [mv(f[0]), mv(f[1])]), phases: (M.phases || []).map(p => ({...p, a: mv(p.a), b: mv(p.b)})), info: {T: T2, dist: Math.hypot(vx, vz) * T2, high: vy * vy / 2 / g, T0: T, dist0: Math.hypot(vx, vz) * T, high0: vy * vy / 2 / G}};
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function shapePose(k, q, twisting) { const f = full; if (k === 'kongOut') return f(POSE.hop); if (k === 'pike') return blend(f({...POSE.pike, th: 82, sh: 78, t: 18}), f(POSE.pike), q); if (k === 'layout' || k === 'cork') return twisting || k === 'cork' ? f(POSE.wrap) : f(POSE.layout); return blend(f({...POSE.tuck, t: 14, th: 92, sh: -22, g: .3}), f({...POSE.tuck, t: 34, th: 138, sh: 10}), q); }
  // Letting go of a box, a wall or a bar: hands and feet carry on the way they were moving and ease into the next pose
  function joins(out, B) {
    out.phases.forEach((ph, q) => { const a = ph.a; if (!q || a < 3 || !/Hands|Wall|Swing|run-up/.test(out.phases[q - 1].name)) return;
      for (const [r, m, e, x, l1, l2, d] of [[11, 13, 15, 19, B.ua, B.fa], [12, 14, 16, 20, B.ua, B.fa], [23, 25, 27, 29, B.th, B.sh, 31], [24, 26, 28, 30, B.th, B.sh, 32]]) {
        const rel = i => sub(out.P[i][e], out.com[i]), p1 = rel(a - 1), p2 = rel(a - 2), v = sub(p1, p2), sp = len(v), off = sub(add(p1, v, sp > .2 ? .2 / sp : 1), rel(a)); if (len(off) < .04) continue; const N = 11;
        for (let i = 0; i < N && a + i < out.P.length; i++) { const P = out.P[a + i], u = i / N, k = (1 - u) ** 3 * (1 + 3 * u), T = add(P[e], off, k), pole = sub(P[m], lerp(P[r], P[e], .5)), old = P[e]; limb(P, r, m, e, T, l1, l2, len(pole) > .02 ? pole : [0, -1, 0]); const mv = sub(P[e], old); P[x] = add(P[x], mv); if (d) P[d] = add(P[d], mv); } } });
  }
  // touch and go: how long the ground contact takes follows from how deep you may sink
  function bounce(c0, v0, c1, v1, depth) { let best = null; for (let T = .1; T < .7; T += .01) { const q = quint(T, c0, v0, g3, c1, v1, g3); let y = 1e9; for (let i = 0; i <= 20; i++) y = Math.min(y, q(i / 20 * T)[1]); const e = Math.abs(Math.min(c0[1], c1[1]) - y - depth); if (!best || e < best.e) best = {e, T, q}; } const f = best.q; f.T = best.T; return f; }
  // The platforms: one block under every place you stand on, as big as it needs to be and never in the way of the body.
  // Same level and close together: one block. Different levels next to each other: they meet halfway between the feet.
  function room(out, B) {
    const S = out.spots.map(s => ({...s})), foot = B.ft + B.heel, LV = .06; let low = Math.min(0, ...S.map(s => s.y)); if (S.length && out.filmed) for (const P of out.P) low = Math.min(low, P[31][1], P[32][1]); out.ground = low; // a filmed run-up can start lower than the takeoff
    for (const s of S) { const c = Math.cos(s.face), a = Math.min(0, -c * foot), b = Math.max(0, -c * foot); s.f = s.bar ? [s.x - .35, s.x + .35] : [s.x + a - .02 - (s.run ? 8.4 : 0), s.x + b + .02]; }
    let L = S.filter(s => s.y - low >= .05).map(s => ({y: s.y, feet: [s.f], ks: [s.k], lo: s.f[0] - (s.k === 0 ? .5 : .3), hi: s.f[1] + .14}));
    const cross = (p, q) => p[0] < q[1] && q[0] < p[1];
    for (let again = true; again;) { again = false; for (let i = 0; i < L.length && !again; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (Math.abs(a.y - b.y) > LV || Math.max(a.lo, b.lo) - Math.min(a.hi, b.hi) > .45) continue; const u = [Math.min(a.lo, b.lo), Math.max(a.hi, b.hi)]; if (S.some(s => Math.abs(s.y - a.y) > LV && cross(s.f, u) && !cross(s.f, [a.lo, a.hi]) && !cross(s.f, [b.lo, b.hi]))) continue; L.splice(j, 1); L[i] = {y: Math.max(a.y, b.y), feet: [...a.feet, ...b.feet], ks: [...a.ks, ...b.ks], lo: u[0], hi: u[1]}; again = true; break; } }
    const inside = new Set(), keepOut = (b, x0, x1) => { // make block b end before x0 or start after x1, without taking the ground from under its own feet
      if (b.hi <= x0 || b.lo >= x1) return true; const fl = Math.min(...b.feet.map(f => f[0])), fh = Math.max(...b.feet.map(f => f[1])), l = x1 <= fl, h = x0 >= fh; if (!l && !h) return false; if (l && (!h || x1 - b.lo < b.hi - x0)) b.lo = x1; else b.hi = x0; return true; };
    for (const b of L) for (const s of S) { if (Math.abs(s.y - b.y) <= LV || b.ks.includes(s.k)) continue; let ok = true; for (const f of b.feet) if (cross(f, s.f)) ok = false; if (!ok) { if (s.y < b.y) inside.add(Math.max(s.k, ...b.ks.filter(k => k <= s.k), 1)); continue; }
      const near = b.feet.reduce((m, f) => { const d = f[1] <= s.f[0] ? s.f[0] - f[1] : s.f[1] - f[0]; return Math.abs(d) < Math.abs(m) ? d : m; }, 1e9), half = near / 2; if (half > 0) { if (b.hi > s.f[0] - half - .01) keepOut(b, s.f[0] - Math.min(half, .3) - .01, 1e9) || inside.add(s.k); } else if (b.lo < s.f[1] - half + .01) keepOut(b, -1e9, s.f[1] + Math.min(-half, .3) + .01) || inside.add(s.k); }
    // nothing sticks into the body's way: a block gives way to feet, hands and head that pass below its top
    const D = 1.7, J = [0, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32]; let hit = 0; for (const b of L) for (const P of out.P) for (const j of J) { const p = P[j]; if (p[1] < b.y - .07 && p[0] > b.lo && p[0] < b.hi && Math.abs(p[2]) < D / 2 && !keepOut(b, p[0] - .05, p[0] + .05)) { hit++; } }
    if (hit > 12 && !inside.size) out.through = true; for (const k of inside) out.within = [...(out.within || []), k];
    for (const b of L) out.surf.push({type: 'box', x: (b.lo + b.hi) / 2, y: b.y, z: 0, w: b.hi - b.lo, d: D});
  }
  function numbers(out) { // speed, height and pushing force, straight from the path
    const c = out.com, n = c.length, sp = [], fo = [], hi = []; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), h = (b - a) / FS; sp.push(len(sub(c[b], c[a])) / h); const p = c[Math.max(0, i - 2)], q = c[Math.min(n - 1, i + 2)], k = 2 / FS; const ac = i < 2 || i > n - 3 ? [0, 0, 0] : [0, 1, 2].map(z => (q[z] - 2 * c[i][z] + p[z]) / k / k); fo.push(len([ac[0], ac[1] + G, ac[2]]) / G); hi.push(c[i][1]); }
    { const f = fo.slice(); for (let i = 0; i < n; i++) { let q = 0, m = 0; for (let k = -3; k <= 3; k++) if (f[i + k] != null) { q += f[i + k]; m++; } fo[i] = q / m; } }
    for (const [a, b] of out.flights) for (let i = a + 2; i < b - 1; i++) fo[i] = 0; out.speed = sp; out.force = fo; out.height = hi;
  }
  const api = {worldify, anglesOf, facing, numbers, build, joints, comOf, bones, POSE, full, place: null, G, FS};
  if (typeof module !== 'undefined') module.exports = api; else root.HopMoves = api;
})(typeof self !== 'undefined' ? self : this);
