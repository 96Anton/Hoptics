// Signature moves: name a move once and Hoptics finds it again. A move's signature is how every limb points, seen from
// the body itself, from just before takeoff until just after landing, together with how far the body turned.
// Camera angle, place and size do not matter. Only these few hundred numbers are kept, never the video.
(function (root) {
  'use strict';
  const N = 14, LIMBS = [[11, 13], [13, 15], [23, 25], [25, 27], [12, 14], [14, 16], [24, 26], [26, 28]], F = LIMBS.length * 3 + 1; // left side first, then right
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1e-9; return [v[0] / l, v[1] / l, v[2] / l]; }, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  function pose(P) { // limb directions in the body's own frame, and how upright the trunk is
    const up = unit(sub(mid(P[11], P[12]), mid(P[23], P[24]))); let rt = sub(mid(P[12], P[24]), mid(P[11], P[23])); const k = dot(rt, up); rt = unit(sub(rt, [up[0] * k, up[1] * k, up[2] * k])); const fw = cross(rt, up), o = [];
    for (const [a, b] of LIMBS) { const d = unit(sub(P[b], P[a])); o.push(dot(d, rt), dot(d, up), dot(d, fw)); } o.push(up[1]); return o;
  }
  // R = an analysed clip, m = one of its flights. null when too much of it was hidden.
  function sign(R, m) {
    const S = R.series, fs = R.fs || 60, n = S.length, T = (m.b - m.a) / fs; if (T < 0.18) return null; const a = m.a - 0.22 * fs, b = m.b + 0.08 * fs; if (a < 0 || b > n - 1) return null;
    let est = 0; for (let i = m.a; i <= m.b; i++) est += S[i].est ? 1 : 0; if (est / (m.b - m.a + 1) > 0.35) return null; const q = [];
    for (let k = 0; k < N; k++) { const f = a + (b - a) * k / (N - 1), i = Math.min(n - 2, Math.floor(f)), u = f - i, A = pose(R.P[i]), B = pose(R.P[i + 1]); for (let j = 0; j < F; j++) q.push(Math.round((A[j] + (B[j] - A[j]) * u) * 100)); }
    const turn = [0, 0, 0]; for (let i = m.a; i < m.b; i++) { const dt = S[i + 1].t - S[i].t; turn[0] += S[i].flip * dt; turn[1] += S[i].twist * dt; turn[2] += S[i].side * dt; }
    return {T: Math.round(T * 100) / 100, r: turn.map(v => Math.round(v / 6.28318 * 100) / 100), q};
  }
  // The same move led by the other leg, or turning the other way
  function mirror(s) { const q = s.q.slice(); for (let k = 0; k < N; k++) for (let l = 0; l < 8; l++) for (let c = 0; c < 3; c++) q[k * F + l * 3 + c] = s.q[k * F + ((l + 4) % 8) * 3 + c] * (c ? 1 : -1); return {T: s.T, r: [s.r[0], -s.r[1], -s.r[2]], q}; }
  function gap(A, B) { // mean angle between matching limbs, in degrees. Sideways counts half: one camera sees it worst
    let w = 0, e = 0; for (let k = 0; k < N; k++) { for (let l = 0; l < 8; l++) { const i = k * F + l * 3, a = [A.q[i] / 2, A.q[i + 1], A.q[i + 2]], b = [B.q[i] / 2, B.q[i + 1], B.q[i + 2]], la = Math.hypot(...a), lb = Math.hypot(...b); if (la < 40 || lb < 40) continue; e += Math.acos(Math.max(-1, Math.min(1, dot(a, b) / la / lb))); w++; } const j = k * F + F - 1; e += Math.abs(A.q[j] - B.q[j]) / 100 * 1.6; w += 1.6; }
    return e / Math.max(1, w) * 57.2958;
  }
  const turnGap = (A, B) => Math.hypot(A.r[0] - B.r[0], A.r[1] - B.r[1], A.r[2] - B.r[2]);
  // How alike two moves are: 0 = the same, larger = less alike
  function compare(A, B) { const one = X => gap(A, X) + 40 * Math.max(0, turnGap(A, X) - 0.15) + 25 * Math.max(0, Math.abs(Math.log(A.T / X.T)) - 0.25), p = one(B), M = one(mirror(B)); return M < p - 3 ? {d: M, other: true} : {d: p, other: false}; }
  const LIMIT = 29; // on 21 real flights: all four known pairs of the same move are at 28 or below, every known different pair at 32 or more
  // list: [{name, s:[signature…]}] → the best match, or null when nothing is close or two names are about as close
  function find(sig, list) {
    if (!sig || !list || !list.length) return null; const c = list.map(m => ({name: m.name, ...m.s.map(x => compare(sig, x)).sort((a, b) => a.d - b.d)[0]})).filter(x => Number.isFinite(x.d)).sort((a, b) => a.d - b.d); if (!c.length || c[0].d > LIMIT) return null; if (c[1] && c[1].d < c[0].d + 2) return null; return c[0];
  }
  const ok = s => s && Number.isFinite(s.T) && s.T > 0.1 && s.T < 4 && Array.isArray(s.r) && s.r.length === 3 && s.r.every(v => Number.isFinite(v) && Math.abs(v) < 12) && Array.isArray(s.q) && s.q.length === N * F && s.q.every(v => Number.isInteger(v) && Math.abs(v) <= 101);
  const clean = a => (Array.isArray(a) ? a : []).filter(m => m && typeof m.name === 'string' && m.name.trim() && Array.isArray(m.s)).slice(-40).map(m => ({name: m.name.slice(0, 40), date: String(m.date || '').slice(0, 10), s: m.s.filter(ok).slice(-5).map(s => ({T: s.T, r: s.r.slice(0, 3), q: s.q.slice()}))})).filter(m => m.s.length);
  // Moves built in the 3D lab, checked field by field when they come from a file
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cleanMoves = a => { const num = (v, lo, hi) => (Number.isFinite(v) ? clamp(v, lo, hi) : undefined), one = (v, L) => (L.includes(v) ? v : undefined), tidy = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)); return (Array.isArray(a) ? a : []).filter(m => m && typeof m.name === 'string' && Array.isArray(m.steps) && m.steps.length).slice(-40).map(m => ({name: m.name.slice(0, 40), date: String(m.date || '').slice(0, 10), start: {y: num(m.start && m.start.y, 0, 3) || 0}, steps: m.steps.slice(0, 8).filter(s => s && typeof s === 'object').map((s, k) => tidy({gap: num(s.gap, -4, 8), dy: num(s.dy, -3, 1.2), pop: num(s.pop, .05, 2), flips: num(s.flips, 0, 4) === undefined ? undefined : Math.round(num(s.flips, 0, 4)), twist: num(s.twist, 0, 4) === undefined ? undefined : Math.round(num(s.twist, 0, 4) * 2) / 2, tight: num(s.tight, 0, 1), speed: num(s.speed, 2.5, 7), h: num(s.h, .6, 1.6), bar: num(s.bar, 2.2, 4), release: num(s.release, 15, 75), dir: one(s.dir, ['front', 'back', 'side']), shape: one(s.shape, ['tuck', 'pike', 'layout', 'cork']), from: k ? undefined : one(s.from, ['stand', 'run', 'bar']), via: k ? undefined : one(s.via, ['kong', 'wall']), land: one(s.land, ['flow', 'stick'])}))})).filter(m => m.steps.length); };
  const api = {sign, compare, find, clean, cleanMoves, mirror, LIMIT}; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HopSig = api;
})(typeof self !== 'undefined' ? self : this);
