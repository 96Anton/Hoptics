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
    stats.excluded = out.filter((f, i) => frames[i].ok && !f.ok).length;
    return {frames: out, stats, skeleton: ref, ...(opts.debug ? {debug: {U, C, trans, unary, boneDev, bodyRef, cost, back, pick}} : {})};
  }
  root.AirConsistency = {check, torsoAngle, facing};
  if (typeof module !== 'undefined') module.exports = root.AirConsistency;
})(typeof self !== 'undefined' ? self : this);
