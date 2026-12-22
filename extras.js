// Extra readings on top of the measured moves: where a landing was absorbed (ankles, knees, hips), a landing score out
// of 10, how sure each number is, and a recipe to rebuild a jump with boxes. Plain functions, no page access.
(function (root) {
  'use strict';
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = v => { const n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---- Where the landing went. While you absorb, your centre of mass sinks a certain height, and each joint causes its
  // part of that by folding. How far a fold lowers you follows from geometry: turn x sideways distance from the joint to
  // the centre of mass. Force x sinking = energy, so each joint's part of the (force-weighted) sinking is its part of the energy.
  function crumple(R, m) {
    if (m.kind !== 'flight' || m.landingWith !== 'feet' || m.landingEstimated || !(m.absorbDepth > 0.08 && m.absorbDepth < 0.8)) return null;
    const S = R.series, P = R.P, C = R.com, a = m.b, b = Math.min(S.length - 1, a + Math.round(m.landingStop * R.fs));
    if (b - a < 4) return null;
    const cum = [[0, 0, 0]], raw = [0, 0, 0]; let est = 0;
    for (let i = a + 1; i <= b; i++) {
      if (S[i].est) est++;
      const F = Math.max(0.3, S[i].forceS || 1);
      for (const [hip, kn, an, toe, heel] of [[23, 25, 27, 31, 29], [24, 26, 28, 32, 30]]) {
        const w = (p, q) => { const u = unit(sub(P[i - 1][p], P[i - 1][q])), v = unit(sub(P[i][p], P[i][q])); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
        const mid = f => [0, 1, 2].map(k => (P[f][11][k] + P[f][12][k]) / 2), hp = f => [0, 1, 2].map(k => (P[f][23][k] + P[f][24][k]) / 2);
        const u = unit(sub(mid(i - 1), hp(i - 1))), v = unit(sub(mid(i), hp(i))), wT = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const wF = w(heel, toe), wS = w(kn, an), wH = w(hip, kn), low = (om, p) => { const r = sub(C[i - 1], P[i - 1][p]); return -(om[2] * r[0] - om[0] * r[2]); };
        raw[0] += F * (low(sub(wS, wF), an) + low(wF, toe)) / 2; // heel coming down and shin tipping forward
         raw[1] += F * low(sub(wH, wS), kn) / 2; raw[2] += F * low(sub(wT, wH), hip) / 2;
      }
      cum.push(raw.map(x => Math.max(0, x)));
    }
    const pos = raw.map(x => Math.max(0, x)), tot = pos[0] + pos[1] + pos[2];
    let sunk = 0; for (let i = a + 1; i <= b; i++) sunk += Math.max(0.3, S[i].forceS || 1) * (C[i - 1][1] - C[i][1]);
    const explained = (raw[0] + raw[1] + raw[2]) / (sunk || 1);
    // the joints must account for the sinking that was measured, or the split is not shown at all
    if (est / (b - a) > 0.25 || !(tot > 0) || explained < 0.6 || explained > 1.5) return {a, b, explained, ok: false};
    return {a, b, ok: true, explained, share: pos.map(x => x / tot), at: i => { const c = cum[clamp(Math.round(i) - a, 0, cum.length - 1)]; return c.map(x => x / tot); }};
  }
  // ---- Landing score: five things coaches look at, up to 2 points each. Only what could be seen counts, scaled to 10.
  function landingScore(R, m) {
    if (m.kind !== 'flight' || m.landingWith !== 'feet' || m.landingEstimated || !(m.absorbDepth < 0.8) || m.feetDrop < -0.4) return null;
    const S = R.series, part = [], lin = (v, bad, good) => 2 * clamp((v - bad) / (good - bad), 0, 1), add = (name, pts, note) => part.push({name, pts: Math.round(pts * 2) / 2, note});
    add('Soft', lin(m.landingPeak, 8, 3.5), `${m.landingPeak.toFixed(1)} × body weight at the peak`);
    add('Deep enough', lin(m.absorbDepth / Math.max(0.1, Math.min(0.35, 0.12 + 0.18 * Math.max(0, m.drop || 0))), 0.4, 1), `sank ${Math.round(m.absorbDepth * 100)} cm to take the hit`);
    if (Number.isFinite(m.touchdownGapMs) && m.touchdownGapMs <= 150) add('Feet together', lin(m.touchdownGapMs, 100, 25), m.touchdownGapMs < 20 ? 'down at the same time' : `${Math.round(m.touchdownGapMs)} ms apart`);
    if (Number.isFinite(m.kneeAnkleRatio)) add('Knees over toes', lin(m.kneeAnkleRatio, 0.6, 0.9), m.kneeAnkleRatio < 0.8 ? 'moving inward' : 'in line');
    if (Number.isFinite(m.kneeAsym)) add('Legs share the work', lin(m.kneeAsym, 40, 15), `one knee bent ${Math.round(m.kneeAsym)}° more`);
    const n = part.length; if (n < 4) return null;
    return {score: Math.round(part.reduce((s, p) => s + p.pts, 0) / (2 * n) * 100) / 10, part};
  }
  // ---- Was the landing won? A body that moves carries its weight on past where it is now, by speed x sqrt(leg length / g)
  // (the "extrapolated centre of mass", Hof 2005). Over the feet: you can stop there. Ahead of the toes: you have to step or
  // run on. Behind the heels: you fall back. Followed from just before touchdown to just after, in metres outside the feet.
  function balance(R, m) {
    if (m.kind !== 'flight' || m.landingWith !== 'feet' || !(m.duration >= 0.25)) return null;
    const S = R.series, P = R.P, C = R.com, fs = R.fs || 60, N = S.length, next = R.moves.find(z => z.kind === 'flight' && z.a > m.b), a = Math.max(m.a, m.b - Math.round(0.3 * fs)), b = Math.min(N - 1, m.b + Math.round(0.9 * fs), next ? next.a : N);
    if (b - m.b < 0.3 * fs) return null;
    let vx = 0, vz = 0, n = 0; for (let i = m.a + 2; i < m.b - 1; i++) { vx += S[i].vel[0]; vz += S[i].vel[2]; n++; } if (!n) return null; vx /= n; vz /= n;
    if (Math.hypot(vx, vz) < 0.8) { vx = vz = 0; for (let i = m.b + 3; i <= Math.min(b, m.b + 16); i++) for (const [h, t] of [[29, 31], [30, 32]]) { vx += P[i][t][0] - P[i][h][0]; vz += P[i][t][2] - P[i][h][2]; } } // on the spot: along the feet
    const q = Math.hypot(vx, vz); if (!(q > 0) || Math.abs(vz / q) > 0.85) return null; const dx = vx / q, dz = vz / q, on = p => p[0] * dx + p[2] * dz; // straight at the camera cannot be read
    const raw = [], lost = []; for (let i = a; i <= b; i++) { const down = i >= m.b ? ['lFoot', 'rFoot'].filter(k => S[i].contacts && S[i].contacts.includes(k)) : [], ft = down.length ? down.flatMap(k => k === 'lFoot' ? [29, 31] : [30, 32]) : [29, 30, 31, 32], f = ft.map(k => on(P[i][k])), y = Math.min(...[29, 30, 31, 32].map(k => P[i][k][1])), l = Math.max(0.5, C[i][1] - y);
      let lo = Math.min(...f), hi = Math.max(...f); if (hi - lo < 0.22) { const c = (0.22 - hi + lo) / 2; lo -= c; hi += c; } const x = on(C[i]) + (S[i].vel[0] * dx + S[i].vel[2] * dz) * Math.sqrt(l / 9.81); raw.push(x < lo ? x - lo : x > hi ? x - hi : 0); lost.push(S[i].est ? 1 : 0); }
    if (lost.reduce((v, x) => v + x, 0) > 0.35 * raw.length) return null;
    const v = raw.map((_, i) => { const w = raw.slice(Math.max(0, i - 3), i + 4).sort((x, y) => x - y); return w[w.length >> 1]; }).map((_, i, A) => { const w = A.slice(Math.max(0, i - 2), i + 3); return w.reduce((x, y) => x + y, 0) / w.length; });
    const tol = 0.08, hold = Math.round(0.25 * fs), T = m.b - a; let won = -1; for (let i = 0; i < v.length && won < 0; i++) { let j = i; while (j < v.length && Math.abs(v[j]) <= tol) j++; if (j > T && (j - i >= hold || (j === v.length && j - i >= 0.2 * fs))) won = i; else if (j > i) i = j - 1; }
    const tail = v.slice(-Math.round(0.3 * fs)), end = tail.reduce((x, y) => x + y, 0) / tail.length,  before = v[Math.max(0, T - Math.round(0.2 * fs))];
    if (end > 0.25) won = -1; // steady for a moment, then on again
    return {a, b, v, touch: m.b, result: won >= 0 ? 'stuck' : end > 0 ? 'on' : 'back', won: won >= 0 ? (a + won - m.b) / fs : null, end, atTouch: v[T], legs: Math.abs(before) - Math.abs(v[T]), at: i => v[clamp(Math.round(i) - a, 0, v.length - 1)]};
  }
  // ---- Rebuild a jump with boxes. gap: tape to tape in metres; dy: landing height minus takeoff height; kit: box heights in cm
  function stacks(kit) { const out = new Map([[0, []]]); for (const h of kit.slice(0, 10)) for (const [k, v] of [...out]) if (!out.has(k + h) || out.get(k + h).length > v.length + 1) out.set(k + h, [...v, h]); return [...out].map(([h, boxes]) => ({h, boxes})); }
  function recipe(gap, dy, kit) {
    const K = kit.filter(h => h >= 5 && h <= 250).slice(0, 10).sort((a, b) => b - a), D = Math.round(dy * 100); let best = null;
    for (const T of stacks(K)) { const rest = K.slice(); for (const h of T.boxes) rest.splice(rest.indexOf(h), 1);
      for (const L of stacks(rest)) { if (Math.abs(D) > 14 && T.h + L.h === 0) continue; const off = Math.abs(L.h - T.h - D), cost = off * 10 + (T.h + L.h) * 0.1 + (T.boxes.length + L.boxes.length); if (!best || cost < best.cost) best = {T, L, off: L.h - T.h - D, cost}; } }
    const step = p => ({p, gap: Math.round(gap * p * 100) / 100});
    return {takeoff: best.T, landing: best.L, off: best.off, steps: [step(0.7), step(0.85), step(1)]};
  }
  // ---- How sure: the same clip measured again with slightly different inputs (points a few pixels off, phone tilt and
  // lens a little off). Widened to what the tape-measured clips showed: the method itself can also be off.
  const KEYS = {duration: 0.017, jumpHeight: 0.05, feetDistance: 0.1, feetDrop: 0.1, landingPeak: 0.3};
  function spread(E3, frames, cam, opt, runs, scale) {
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, ga = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.2832 * rnd());
    const base = E3.analyseLine(frames, cam, opt).moves.filter(m => m.kind === 'flight'), got = base.map(() => ({}));
    for (let k = 0; k < runs; k++) {
      const s = 1 + ga() * 0.05, a = ga() * 0.03, b = ga() * 0.02, d = cam.down, dn = [d[0] + b, d[1], d[2] + a], q = Math.hypot(...dn), px = 4 * scale;
      const f2 = frames.map(f => f.ok && f.lm ? {...f, lm: f.lm.map(p => [p[0] + ga() * px, p[1] + ga() * px, p[2]]), w: f.w && f.w.map(p => p.map(x => x + ga() * 0.012))} : f);
      let mv; try { mv = E3.analyseLine(f2, {...cam, f: cam.f * s, down: dn.map(x => x / q)}, opt).moves.filter(m => m.kind === 'flight'); } catch (e) { continue; }
      base.forEach((m, i) => { let hit = null, bo = 0; for (const z of mv) { const ov = Math.min(m.t1, z.t1) - Math.max(m.t0, z.t0); if (ov > bo) { bo = ov; hit = z; } } if (!hit || bo < 0.5 * m.duration) return; for (const key in KEYS) if (Number.isFinite(hit[key])) (got[i][key] = got[i][key] || []).push(hit[key]); });
    }
    return base.map((m, i) => { const out = {t0: m.t0, found: (got[i].duration || []).length / runs}; for (const key in KEYS) { const v = (got[i][key] || []).sort((x, y) => x - y); if (!Number.isFinite(m[key]) || v.length < runs * 0.6) continue; const q = p => v[Math.round((v.length - 1) * p)]; out[key] = [Math.min(m[key], q(0.1)) - KEYS[key], Math.max(m[key], q(0.9)) + KEYS[key]]; } return out; });
  }
  const api = {crumple, landingScore, balance, recipe, spread};
  if (typeof module !== 'undefined') module.exports = api; else root.HopExtras = api;
})(typeof self !== 'undefined' ? self : this);
