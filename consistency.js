// Final consistency check of a tracked clip, run before any physics.
// 1. Locks the athlete's skeleton (bone lengths from clean frames).
// 2. Picks, for every frame, the pose candidate that makes the most physically continuous path through the clip
//    (Viterbi over candidates + a "not usable" state): no teleporting, no impossible spin rates, no left/right flicker.
// 3. Rejects half-rotations that snap back, corrects limbs with wrong lengths, and excludes what cannot be fixed.
(function (root) {
  'use strict';
  const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [11, 12], [23, 24], [11, 23], [12, 24]];
  const LIMB_OF_BONE = [[13, 15], [15], [14, 16], [16], [25, 27, 29, 31], [27, 29, 31], [26, 28, 30, 32], [28, 30, 32], null, null, null, null];
  const TORSO = [8, 9, 10, 11];
  const KEY = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
  const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const median = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const torsoAngle = lm => { const s = mid(lm[11], lm[12]), h = mid(lm[23], lm[24]); return Math.atan2(s[0] - h[0], h[1] - s[1]); };
  // which way the body faces in the picture (sign of the shoulder/hip cross product): flips when left/right swap
  const facing = lm => { const a = [lm[12][0] - lm[11][0], lm[12][1] - lm[11][1]], b = [mid(lm[11], lm[12])[0] - mid(lm[23], lm[24])[0], mid(lm[11], lm[12])[1] - mid(lm[23], lm[24])[1]]; return Math.sign(a[0] * b[1] - a[1] * b[0]); };
  const size = lm => { const xs = KEY.map(j => lm[j][0]), ys = KEY.map(j => lm[j][1]); return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); };
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  function check(frames, opts = {}) {
    const strict = opts.strictness === 'strict' ? 0.75 : opts.strictness === 'lenient' ? 1.35 : 1;
    const n = frames.length, stats = {switched: 0, excludedTeleport: 0, excludedSpin: 0, excludedSkeleton: 0, limbsCorrected: 0, frames: n};
    // every detection kept by the tracker, plus its left/right-swapped twin (the most common pose-model flicker)
    const SWAP = (() => { const m = [...Array(33).keys()]; [[1,4],[2,5],[3,6],[7,8],[9,10],[11,12],[13,14],[15,16],[17,18],[19,20],[21,22],[23,24],[25,26],[27,28],[29,30],[31,32]].forEach(([a, b]) => { m[a] = b; m[b] = a; }); return m; })();
    const swapped = c => ({lm: SWAP.map(j => c.lm[j]), w: c.w ? SWAP.map(j => c.w[j]) : null, score: c.score, rot: c.rot, swapped: true});
    const candsOf = f => { if (!f.ok) return []; const base = f.cands && f.cands.length ? f.cands : [{lm: f.lm, w: f.w, score: f.score ?? 0.8, rot: 0}]; return [...base, ...base.slice(0, 2).map(swapped)]; };
    // 1. Skeleton: median 3D bone lengths over confident frames
    const ref = BONES.map(([a, b]) => median(frames.filter(f => f.ok && f.w && (f.score ?? 0.8) > 0.7).map(f => d3(f.w[a], f.w[b]))));
    const boneDev = c => c.w ? BONES.map(([a, b], k) => Number.isFinite(ref[k]) && ref[k] > 0.02 ? Math.abs(d3(c.w[a], c.w[b]) - ref[k]) / ref[k] : 0) : BONES.map(() => 0);
    const bodyRef = median(frames.filter(f => f.ok).map(f => size(f.lm))) || 100;
    const dtMed = median(frames.slice(1).map((f, i) => f.t - frames[i].t)) || 1 / 60;
    // unary cost: model confidence + skeleton mismatch
    const unary = c => { const dev = boneDev(c), torso = Math.max(...TORSO.map(k => dev[k])), limbs = dev.slice(0, 8).reduce((s, x) => s + Math.max(0, Math.min(x, 1) - 0.25), 0) / 8; return 1.2 * (1 - c.score) + 4 * Math.max(0, torso - 0.3) + 2 * limbs + (c.swapped ? 0.6 : 0); };
    // transition cost between consecutive candidates
    const centre = lm => mid(mid(lm[11], lm[12]), mid(lm[23], lm[24]));
    const trans = (A, B, dt) => {
      const steps = Math.max(1, dt / dtMed);                                         // cost grows like a random walk: spread with time
      const disp = d2(centre(A.lm), centre(B.lm)) / bodyRef;                         // body sizes moved
      const dAng = Math.abs(wrap(torsoAngle(B.lm) - torsoAngle(A.lm)));              // torso turn in the picture
      const speed = disp / dt, spin = dAng / dt;
      // turn of the shoulder and hip lines in 3D (twist): a sudden reversal is a left/right mix-up, not a twist
      let dTw = 0;
      if (A.w && B.w) { const ang = (P, Q, a, b) => { const u = [P[b][0] - P[a][0], P[b][2] - P[a][2], P[b][1] - P[a][1]], v = [Q[b][0] - Q[a][0], Q[b][2] - Q[a][2], Q[b][1] - Q[a][1]]; const c = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1); return Math.acos(Math.max(-1, Math.min(1, c))); }; dTw = (ang(A.w, B.w, 11, 12) + ang(A.w, B.w, 23, 24)) / 2; }
      const flip = facing(A.lm) !== facing(B.lm) && dAng < 0.6 && disp < 0.15 ? 1 : 0;  // left/right swap in place
      return 30 * disp * disp / steps + 2.5 * dAng * dAng / steps + Math.max(0, speed - 8 * strict) ** 2 * 0.05 + Math.max(0, spin - 25 * strict) ** 2 * 0.004 + flip * 1.0 + 2 * dTw * dTw / steps + Math.max(0, dTw / dt - 25 * strict) ** 2 * 0.004;
    };

    // 2. Best path (Viterbi) over candidates. A frame may be skipped (excluded) at a fixed cost; the path then
    //    compares the next pose with the last pose it kept, over the longer time step, so skipping never hides a jump.
    const MISS = 2.2 * strict, SKIP = Math.max(6, Math.round(0.25 / dtMed)), RESTART = 40;
    const C = frames.map(candsOf);
    const cost = C.map(cs => cs.map(() => Infinity)), back = C.map(cs => cs.map(() => null));
    const U = C.map(cs => cs.map(unary));
    const runMin = {v: Infinity, at: null}; // best path that ended more than the search window ago, plus misses since
    // cheapest path ending by excluding everything up to frame i (a fresh start costs RESTART after a long loss)
    for (let i = 0; i < n; i++) {
      for (let s = 0; s < C[i].length; s++) {
        // a fresh start: everything before is excluded, or the path resumes from any earlier point after a long loss
        let lead = 0; for (let j = 0; j < i; j++) if (C[j].length) lead++;
        let best = U[i][s] + lead * MISS + (lead ? 1 : 0), from = null;
        if (runMin.v + RESTART + U[i][s] < best) { best = runMin.v + RESTART + U[i][s]; from = runMin.at; }
        let skipped = 0;
        for (let j = i - 1; j >= 0 && j >= i - 4 * SKIP; j--) {
          const dt = frames[i].t - frames[j].t;
          for (let q = 0; q < C[j].length; q++) {
            if (!Number.isFinite(cost[j][q])) continue;
            const v = cost[j][q] + skipped * MISS + U[i][s] + (skipped > SKIP ? RESTART : 0) + trans(C[j][q], C[i][s], dt);
            if (v < best) { best = v; from = [j, q]; }
          }
          if (C[j].length) skipped++;
        }
        cost[i][s] = best; back[i][s] = from;
      }
      // frame i - 4*SKIP leaves the window: it becomes a restart point
      const old = i - 4 * SKIP;
      if (C[i].length && Number.isFinite(runMin.v)) runMin.v += MISS;
      if (old >= 0) for (let q = 0; q < C[old].length; q++) {
        let after = 0; for (let j = old + 1; j <= i; j++) if (C[j].length) after++;
        const v = cost[old][q] + after * MISS; if (v < runMin.v) { runMin.v = v; runMin.at = [old, q]; }
      }
    }
    // the end: the last kept frame, plus misses for everything after it
    let end = null, endCost = Infinity, tail = 0;
    for (let i = n - 1; i >= 0; i--) {
      for (let s = 0; s < C[i].length; s++) { const v = cost[i][s] + tail * MISS; if (v < endCost) { endCost = v; end = [i, s]; } }
      if (C[i].length) tail++;
    }
    const pick = new Array(n).fill(-1);
    for (let at = end; at; at = back[at[0]][at[1]]) pick[at[0]] = at[1];
    const out = frames.map((f, i) => {
      const cs = C[i], k = pick[i];
      if (!f.ok) return {...f};
      if (k < 0) return {t: f.t, index: f.index, ok: false, how: 'excluded', why: 'inconsistent'};
      if (k > 0) stats.switched++;
      const c = cs[k];
      return {...f, lm: c.lm.map(p => p.slice()), w: c.w ? c.w.map(p => p.slice()) : null, score: c.score, how: k > 0 ? 'consistency' : f.how};
    });
    // teleports left after the path search (gaps make the path check looser)
    const okI = () => out.map((f, i) => f.ok ? i : -1).filter(i => i >= 0);
    {
      const id = okI(), com = id.map(i => mid(mid(out[i].lm[23], out[i].lm[24]), mid(out[i].lm[11], out[i].lm[12])));
      for (let k = 0; k < id.length; k++) {
        const nb = []; for (let q = Math.max(0, k - 5); q <= Math.min(id.length - 1, k + 5); q++) if (q !== k && Math.abs(out[id[q]].t - out[id[k]].t) < 0.25) nb.push(com[q]);
        if (nb.length < 4) continue;
        const mx = median(nb.map(p => p[0])), my = median(nb.map(p => p[1]));
        if (Math.hypot(com[k][0] - mx, com[k][1] - my) > 0.4 * strict * bodyRef) { out[id[k]] = {t: out[id[k]].t, index: out[id[k]].index, ok: false, how: 'excluded', why: 'teleport'}; stats.excludedTeleport++; }
      }
    }
    // 3. Half-rotations that snap back: the torso angle leaves its smooth path and returns
    {
      const id = okI();
      const ang = []; let prev = null;
      for (const i of id) { let a = torsoAngle(out[i].lm); if (prev != null) a = prev + wrap(a - prev); ang.push(a); prev = a; }
      const W = Math.max(4, Math.round(0.09 / dtMed));
      for (let k = 0; k < id.length; k++) {
        const nb = []; for (let q = Math.max(0, k - W); q <= Math.min(id.length - 1, k + W); q++) if (q !== k) nb.push(ang[q]);
        if (nb.length < W) continue;
        const md = median(nb);
        if (Math.abs(ang[k] - md) > 1.0 * strict) { out[id[k]] = {t: out[id[k]].t, index: out[id[k]].index, ok: false, how: 'excluded', why: 'spin'}; stats.excludedSpin++; }
      }
    }
    // 4. Skeleton: a wrong-length limb is hidden (filled from its neighbours later); a broken torso excludes the frame
    for (const f of out) {
      if (!f.ok || !f.w) continue;
      const dev = boneDev(f);
      if (Math.max(...TORSO.map(k => dev[k])) > 0.65 * strict) { Object.assign(f, {ok: false, how: 'excluded', why: 'skeleton'}); delete f.lm; delete f.w; stats.excludedSkeleton++; continue; }
      dev.forEach((x, k) => { if (k < 8 && x > 0.4 * strict) { for (const j of LIMB_OF_BONE[k]) f.lm[j] = [f.lm[j][0], f.lm[j][1], Math.min(f.lm[j][2], 0.1)]; stats.limbsCorrected++; } });
    }
    // 5. Arms and legs, one at a time: a limb that shoots out and back is not believed
    if (opts.limbs !== false) steadyLimbs(out, C, dtMed, stats);
    stats.excluded = out.filter((f, i) => frames[i].ok && !f.ok).length;
    return {frames: out, stats, skeleton: ref, ...(opts.debug ? {debug: {U, C, trans, unary, boneDev, bodyRef, cost, back, pick}} : {})};
  }
  // ---------- one limb at a time ----------
  // The pose model looks at one picture at a time. Now and then it mistakes a dark leg for the shadow or the wall beside
  // it, and the leg kicks out for a few frames. A real leg cannot do that: it has weight, so its path is smooth. For every
  // knee, ankle, elbow and wrist the smoothest path that most of the frames agree on is found (robust smoothing with
  // Geman-McClure weights, made stricter step by step, so wild frames lose their vote). When the tracker has several
  // answers for a frame, each limb takes the answer nearest to that path, left and right either way round. A joint that is
  // still far off the path is put on it; every other joint keeps exactly what the camera saw.
  const PAIRS = [{root: [23, 24], L: [25, 27, 29, 31], R: [26, 28, 30, 32]}, {root: [11, 12], L: [13, 15, 17, 19, 21], R: [14, 16, 18, 20, 22]}];
  function smoothPath(z, w, lam) { // least squares with a penalty on acceleration: (W + lam D'D) x = W z, solved along its five diagonals
    const n = z.length, a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), x = new Float64Array(n);
    for (let i = 0; i < n; i++) { a[i] = w[i] + 1e-7; x[i] = w[i] * z[i] + 1e-7 * z[i]; }
    for (let i = 1; i < n - 1; i++) { a[i - 1] += lam; a[i] += 4 * lam; a[i + 1] += lam; b[i - 1] -= 2 * lam; b[i] -= 2 * lam; c[i - 1] += lam; }
    for (let i = 0; i < n; i++) { // LDL'
      if (i > 0) { const l = b[i - 1] / a[i - 1]; a[i] -= l * b[i - 1]; b[i] -= l * c[i - 1]; x[i] -= l * x[i - 1]; b[i - 1] = l; }
      if (i > 1) { const l = c[i - 2] / a[i - 2]; a[i] -= l * c[i - 2]; x[i] -= l * x[i - 2]; c[i - 2] = l; }
    }
    for (let i = 0; i < n; i++) x[i] /= a[i];
    for (let i = n - 2; i >= 0; i--) x[i] -= b[i] * x[i + 1] + (i < n - 2 ? c[i] * x[i + 2] : 0);
    return x;
  }
  function steadyLimbs(out, C, dtMed, stats) {
    const n = out.length, ok = out.map(f => !!(f.ok && f.lm)), id = ok.map((v, i) => (v ? i : -1)).filter(i => i >= 0); stats.limbsSteadied = 0; stats.limbsSwitched = 0; if (id.length < 12) return;
    const tor = out.map((f, i) => (ok[i] ? d2(mid(f.lm[11], f.lm[12]), mid(f.lm[23], f.lm[24])) : NaN)), W = Math.max(8, Math.round(0.3 / dtMed));
    const S = tor.map((_, i) => { const v = []; for (let k = Math.max(0, i - W); k <= Math.min(n - 1, i + W); k++) if (Number.isFinite(tor[k])) v.push(tor[k]); v.sort((x, y) => x - y); return v.length ? Math.max(4, v[Math.floor(v.length * 0.7)]) : NaN; });
    { let last = S.find(Number.isFinite); for (let i = 0; i < n; i++) if (Number.isFinite(S[i])) last = S[i]; else S[i] = last; }
    const lam = (0.03 / 0.075) ** 2 * (1 / 60 / dtMed) ** 4; // a joint is seen to about 3% of the torso; a limb changes speed by about 7.5% of the torso per frame at 60 a second
    for (const {root, L, R} of PAIRS) {
      const m = L.length, org = out.map((f, i) => (ok[i] ? mid(f.lm[root[0]], f.lm[root[1]]) : null));
      // every answer there is for this frame: [points of one side in torso lengths from the hips or shoulders, points of the other]
      const shapes = out.map((f, i) => { if (!ok[i]) return null; const rel = (lm, J) => J.map(j => [(lm[j][0] - org[i][0]) / S[i], (lm[j][1] - org[i][1]) / S[i], lm[j][2]]), o = [{l: rel(f.lm, L), r: rel(f.lm, R), src: f}], ta = torsoAngle(f.lm);
        for (const c of C[i]) { if (c.swapped || !c.lm || d2(c.lm[27], f.lm[27]) + d2(c.lm[28], f.lm[28]) + d2(c.lm[15], f.lm[15]) < 1e-6) continue; if (d2(mid(c.lm[root[0]], c.lm[root[1]]), org[i]) > 0.35 * S[i] || Math.abs(wrap(torsoAngle(c.lm) - ta)) > 0.6) continue; o.push({l: rel(c.lm, L), r: rel(c.lm, R), src: c}); if (o.length >= 5) break; } return o; });
      const opts = shapes.map(o => { if (!o) return null; const q = []; o.forEach((a, x) => o.forEach((b, y) => { q.push({l: a.l, r: b.r, a, b, pre: x === y ? (x ? 0.05 : 0) : 0.1}); q.push({l: a.r, r: b.l, a, b, sw: true, pre: x === y ? 0.3 : 0.4}); })); return q; });
      const pick = opts.map(q => q && q[0]);
      const X = [L, R].map(() => Array.from({length: m}, () => [null, null])), Wt = [0, 1].map(() => Array.from({length: m}, () => new Float64Array(n)));
      const at = (side, i) => (side ? pick[i].r : pick[i].l);
      // start from the running middle value
      const h = Math.max(4, Math.round(0.11 / dtMed));
      for (const sd of [0, 1]) for (let k = 0; k < m; k++) for (const c of [0, 1]) { const v = new Float64Array(n); let last = 0; for (let i = 0; i < n; i++) { const w = []; for (let q = Math.max(0, i - h); q <= Math.min(n - 1, i + h); q++) if (ok[q]) w.push(at(sd, q)[k][c]); if (w.length) last = median(w); v[i] = last; } X[sd][k][c] = v; }
      for (const c0 of [1.2, 0.8, 0.55, 0.4, 0.3, 0.22, 0.17, 0.15]) {
        for (const i of id) { // the answer nearest to the path, both sides together
          if (opts[i].length > 1) { let best = Infinity; for (const o of opts[i]) { let e = o.pre; for (const sd of [0, 1]) { const P = sd ? o.r : o.l; for (const k of [0, 1]) { const r2 = ((P[k][0] - X[sd][k][0][i]) ** 2 + (P[k][1] - X[sd][k][1][i]) ** 2) / (c0 * c0); e += r2 / (1 + r2); } } if (e < best) { best = e; pick[i] = o; } } }
          for (const sd of [0, 1]) { const P = at(sd, i); let up = 1; for (let k = 0; k < m; k++) { const r2 = (P[k][0] - X[sd][k][0][i]) ** 2 + (P[k][1] - X[sd][k][1][i]) ** 2, g = (c0 * c0 / (c0 * c0 + r2)) ** 2; Wt[sd][k][i] = (0.35 + 0.65 * Math.max(0, Math.min(1, P[k][2]))) * g * (k > 1 ? up : 1); if (k === 1) up = g; } }
        }
        for (const sd of [0, 1]) for (let k = 0; k < m; k++) for (const c of [0, 1]) { const z = Float64Array.from({length: n}, (_, i) => (ok[i] ? at(sd, i)[k][c] : X[sd][k][c][i])); X[sd][k][c] = smoothPath(z, Wt[sd][k], lam); }
      }
      // what is still far off the path is put on it; the rest stays as seen
      const off = [0, 1].map(sd => { const o = Array.from({length: m}, () => new Uint8Array(n)); for (const i of id) { const P = at(sd, i); for (let k = 0; k < m; k++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), v = Math.hypot(X[sd][k][0][b] - X[sd][k][0][a], X[sd][k][1][b] - X[sd][k][1][a]) / Math.max(1, b - a), e = Math.hypot(P[k][0] - X[sd][k][0][i], P[k][1] - X[sd][k][1][i]); if (e > (k ? 0.2 : 0.16) + 0.4 * v || (k > 1 && o[1][i])) o[k][i] = 1; }
        if (o.some(q => q[i])) for (let k = 0; k < m; k++) if (!o[k][i] && Math.hypot(P[k][0] - X[sd][k][0][i], P[k][1] - X[sd][k][1][i]) > 0.09) o[k][i] = 1; } return o; }); // one joint of a limb wrong: the others must fit closer to be believed
      for (const sd of [0, 1]) for (let k = 0; k < m; k++) { // never invent: the path must rest on believed frames close by, on both sides
        const good = i => ok[i] && !off[sd][k][i]; for (const i of id) { if (!off[sd][k][i]) continue; let a = 0, b = 0; for (let q = 1; q <= h * 1.5; q++) { if (i - q >= 0 && good(i - q)) a++; if (i + q < n && good(i + q)) b++; } if (a < 2 || b < 2) off[sd][k][i] = 2; } }
      const J = [L, R]; for (const i of id) { const f = out[i], p = pick[i], from = [p.a, p.b]; if (p !== opts[i][0]) stats.limbsSwitched++;
        for (const sd of [0, 1]) { const src = from[sd].src, own = p.sw ? J[1 - sd] : J[sd], rs = src.w && f.w ? [src.w[p.sw ? root[1 - sd] : root[sd]].slice(), f.w[root[sd]].slice()] : null, P = at(sd, i); p['w' + sd] = rs && own.map(j => src.w[j].map((v, c) => v - rs[0][c] + rs[1][c])); p['q' + sd] = P; } }
      for (const i of id) { const f = out[i], p = pick[i]; for (const sd of [0, 1]) for (let k = 0; k < m; k++) { const j = J[sd][k]; if (off[sd][k][i] === 1) { f.lm[j] = [X[sd][k][0][i] * S[i] + org[i][0], X[sd][k][1][i] * S[i] + org[i][1], 0.31]; stats.limbsSteadied++;
            if (f.w) { let a = i - 1, b = i + 1; while (a >= 0 && !(ok[a] && !off[sd][k][a] && pick[a]['w' + sd])) a--; while (b < n && !(ok[b] && !off[sd][k][b] && pick[b]['w' + sd])) b++; if (a >= 0 && b < n) { const u = (i - a) / (b - a), A = pick[a]['w' + sd][k], B = pick[b]['w' + sd][k], ra = out[a].w[root[sd]], rb = out[b].w[root[sd]], r0 = f.w[root[sd]]; f.w[j] = [0, 1, 2].map(c => r0[c] + (A[c] - ra[c]) * (1 - u) + (B[c] - rb[c]) * u); } } }
          else { const q = p['q' + sd][k]; f.lm[j] = [q[0] * S[i] + org[i][0], q[1] * S[i] + org[i][1], q[2]]; if (f.w && p['w' + sd]) f.w[j] = p['w' + sd][k]; } } }
    }
  }
  root.AirConsistency = {check, torsoAngle, facing, smoothPath};
  if (typeof module !== 'undefined') module.exports = root.AirConsistency;
})(typeof self !== 'undefined' ? self : this);
