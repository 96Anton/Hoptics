// Hoptics Lift: barbell analysis for squat, bench press, deadlift, snatch and clean & jerk.
// Loaded only when someone picks Lifts, so jump-only users never download it.
// Three parts: the engine (pure maths on tracked points), the bar tracker (pure pixel maths) and the screens.
// Team: physics Mira Lindqvist, technique Jonas Ekberg, data Priya Raman, code Oskar Berg, visuals Lea Novak,
// video Kenji Sato, UX Nora Sjöberg. Nothing here sends anything anywhere: video and numbers stay on the device.
(function (root) {
  'use strict';
  const G = 9.81;

  /* ---------- Reference values (public research; general values, not personal) ----------
     Velocity at 1RM ("minimum velocity threshold"): back squat about 0.30 m/s, bench press 0.17 m/s, deadlift about
     0.15 m/s (mean concentric velocity). Weightlifting lifts use peak velocity instead, because the pull has two
     upward phases: snatch peak bar speed in the second pull is about 1.7–1.8 m/s near max. The load–velocity line is
     close to straight, so %1RM ≈ (intercept − velocity) / slope. Competition plates are 450 mm across (IWF).
     Squat depth (IPF): the hip crease must go below the top of the knee. */
  const LIFTS = {
    squat:    {name: 'Squat', kind: 'ecc', minRom: 0.15, mvt: 0.30, lv: [1.68, 1.36], vName: 'mean speed', plates: 'full'},
    bench:    {name: 'Bench press', kind: 'ecc', minRom: 0.08, mvt: 0.17, lv: [1.69, 1.52], vName: 'mean speed', plates: 'full'},
    deadlift: {name: 'Deadlift', kind: 'con', minRom: 0.25, mvt: 0.15, lv: [1.45, 1.30], vName: 'mean speed', plates: 'full'},
    snatch:   {name: 'Snatch', kind: 'oly', minRom: 0.45, mvt: 1.65, lv: [2.55, 0.90], vName: 'peak speed', plates: 'full'},
    cj:       {name: 'Clean & jerk', kind: 'oly', minRom: 0.40, mvt: 1.35, lv: [2.15, 0.80], vName: 'peak speed', plates: 'full'},
  };
  const PLATE_R = 0.225; // m, a 450 mm plate
  // Segment lengths as a share of body height (Drillis & Contini / Winter anthropometry)
  const SEG = [[23, 25, 0.245], [24, 26, 0.245], [25, 27, 0.246], [26, 28, 0.246], [11, 13, 0.186], [12, 14, 0.186], [13, 15, 0.146], [14, 16, 0.146]];

  /* ---------- Small maths helpers ---------- */
  const fin = Number.isFinite;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const median = a => { const b = a.filter(fin).sort((x, y) => x - y); if (!b.length) return NaN; const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  const pct = (a, p) => { const b = a.filter(fin).sort((x, y) => x - y); if (!b.length) return NaN; return b[Math.min(b.length - 1, Math.max(0, Math.round(p * (b.length - 1))))]; };
  const mean = a => { let s = 0, n = 0; for (const v of a) if (fin(v)) { s += v; n++; } return n ? s / n : NaN; };
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  // Linear fill of gaps up to maxGap samples; longer gaps stay NaN. Returns {v, est}
  function fillGaps(v, maxGap) {
    const out = v.slice(), est = v.map(x => !fin(x)); let i = 0;
    while (i < out.length) {
      if (fin(out[i])) { i++; continue; }
      let j = i; while (j < out.length && !fin(out[j])) j++;
      const a = i - 1, b = j;
      if (a >= 0 && b < out.length && j - i <= maxGap) for (let k = i; k < j; k++) out[k] = out[a] + (out[b] - out[a]) * (k - a) / (b - a);
      else if (a < 0 && b < out.length && j - i <= maxGap) for (let k = i; k < j; k++) out[k] = out[b];
      else if (b >= out.length && a >= 0 && j - i <= maxGap) for (let k = i; k < j; k++) out[k] = out[a];
      i = j;
    }
    return {v: out, est};
  }
  // Centred moving average (NaN-aware), applied twice = a gentle zero-lag low-pass
  function smooth(v, w) {
    if (w < 2) return v.slice();
    const h = w >> 1, pass = a => a.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - h); k <= Math.min(a.length - 1, i + h); k++) if (fin(a[k])) { s += a[k]; n++; } return n ? s / n : NaN; });
    return pass(pass(v));
  }
  // Savitzky–Golay style filters: a local quadratic keeps peaks (fast moments) instead of flattening them
  function sgSmooth(v, m) { if (m < 1) return v.slice(); const out = new Array(v.length), norm = (2 * m + 3) * (2 * m + 1) * (2 * m - 1) / 3;
    for (let i = 0; i < v.length; i++) { if (i < m || i >= v.length - m) { let s = 0, n = 0; for (let k = Math.max(0, i - m); k <= Math.min(v.length - 1, i + m); k++) if (fin(v[k])) { s += v[k]; n++; } out[i] = n ? s / n : NaN; continue; }
      let s = 0, ok = true; for (let k = -m; k <= m; k++) { const x = v[i + k]; if (!fin(x)) { ok = false; break; } s += (3 * m * m + 3 * m - 1 - 5 * k * k) * x; } out[i] = ok ? s / norm : v[i]; }
    return out; }
  function sgSlope(v, t, m) { const out = new Array(v.length);
    for (let i = 0; i < v.length; i++) { const a = Math.max(0, i - m), b = Math.min(v.length - 1, i + m); let st = 0, sv = 0, n = 0; for (let k = a; k <= b; k++) if (fin(v[k])) { st += t[k]; sv += v[k]; n++; }
      if (n < 2) { out[i] = NaN; continue; } const mt = st / n, mv = sv / n; let num = 0, den = 0; for (let k = a; k <= b; k++) if (fin(v[k])) { num += (t[k] - mt) * (v[k] - mv); den += (t[k] - mt) ** 2; } out[i] = den > 0 ? num / den : NaN; }
    return out; }
  function deriv(v, t) { return v.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(v.length - 1, i + 1); return b > a && fin(v[a]) && fin(v[b]) ? (v[b] - v[a]) / (t[b] - t[a]) : NaN; }); }
  const ptMid = (lm, i, j) => lm && lm[i] && lm[j] ? [(lm[i][0] + lm[j][0]) / 2, (lm[i][1] + lm[j][1]) / 2] : null;
  const vis = (lm, i) => lm && lm[i] ? (lm[i][2] ?? 1) : 0;

  /* ---------- Scale: metres per pixel ----------
     From the plates when they are full size (450 mm), and from the body (segment lengths against your height).
     Each segment is shortest when it points at the camera, so the long end of what it showed is used. */
  function bodyScale(lms, heightM) {
    if (!(heightM > 1)) return null;
    const per = SEG.map(() => []), stand = [];
    for (const lm of lms) {
      if (!lm) continue;
      SEG.forEach(([a, b, f], k) => { if (vis(lm, a) > 0.5 && vis(lm, b) > 0.5) per[k].push(dist(lm[a], lm[b]) / f); });
      // standing tall: ankle to nose is about 87% of height
      const an = ptMid(lm, 27, 28); if (an && vis(lm, 0) > 0.5 && vis(lm, 27) > 0.4 && vis(lm, 28) > 0.4) stand.push((an[1] - lm[0][1]) / 0.87);
    }
    const cands = per.filter(a => a.length >= 3).map(a => pct(a, 0.9));
    const st = stand.length >= 3 ? pct(stand, 0.9) : NaN;
    if (fin(st) && st > 0) cands.push(st);
    const hpx = median(cands);
    return fin(hpx) && hpx > 20 ? {mpp: heightM / hpx, n: cands.length} : null;
  }
  function plateScale(radii) { const r = median(radii), ok = radii.filter(fin).length; return fin(r) && r > 4 && ok >= 3 ? {mpp: PLATE_R / r, n: ok} : null; }
  function chooseScale(lms, radii, heightM, plates) {
    const b = bodyScale(lms, heightM), p = plates === 'full' ? plateScale(radii) : null;
    if (p && b) { const d = Math.abs(p.mpp - b.mpp) / b.mpp; return d < 0.25 ? {mpp: p.mpp, how: 'plates', agree: d, body: b.mpp, plate: p.mpp} : {mpp: b.mpp, how: 'body', agree: d, body: b.mpp, plate: p.mpp, note: 'plate size and your height disagree, so your height was used'}; }
    if (p) return {mpp: p.mpp, how: 'plates', agree: null, plate: p.mpp};
    if (b) return {mpp: b.mpp, how: 'body', agree: null, body: b.mpp};
    return null;
  }

  /* ---------- Rep finding ---------- */
  // Upward (dir 1) or downward (dir -1) runs of the bar: speed above on, kept while above off.
  function runs(v, t, dir, on, off, mergeGap, mergeMin) {
    const out = []; let s = -1;
    for (let i = 0; i < v.length; i++) {
      const u = dir * v[i];
      if (s < 0) { if (u > on) { s = i; } }
      else if (!(u > off)) { out.push([s, i]); s = -1; }
    }
    if (s >= 0) out.push([s, v.length - 1]);
    // merge short dips (the scoop between first and second pull)
    const m = [];
    for (const r of out) {
      const p = m[m.length - 1];
      if (p && t[r[0]] - t[p[1]] <= mergeGap) { let lo = Infinity; for (let k = p[1]; k <= r[0]; k++) lo = Math.min(lo, dir * v[k]); if (lo > mergeMin) { p[1] = r[1]; continue; } }
      m.push(r.slice());
    }
    // widen each run to where the speed really started and ended (near zero)
    for (const r of m) {
      while (r[0] > 0 && dir * v[r[0] - 1] > 0.01 && dir * v[r[0] - 1] < dir * v[r[0]] + 0.2) r[0]--;
      while (r[1] < v.length - 1 && dir * v[r[1]] > 0.01) r[1]++;
    }
    return m;
  }
  // Turning points of the bar: a top or a bottom only counts once the bar has reversed by at least D metres, so
  // breathing, steps, a wobble while paused at the bottom and tracking jitter are ignored (Priya Raman).
  function zigzag(y, D) {
    const ext = []; let dir = 0, iMin = -1, iMax = -1;
    for (let i = 0; i < y.length; i++) {
      if (!fin(y[i])) continue;
      if (iMin < 0) { iMin = iMax = i; continue; }
      if (dir >= 0 && y[i] > y[iMax]) iMax = i;
      if (dir <= 0 && y[i] < y[iMin]) iMin = i;
      if (dir === 0) { if (y[iMax] - y[i] >= D && iMax > iMin) { ext.push({i: iMin, k: 'v'}, {i: iMax, k: 'p'}); dir = -1; iMin = i; } else if (y[i] - y[iMin] >= D && iMin > iMax) { ext.push({i: iMax, k: 'p'}, {i: iMin, k: 'v'}); dir = 1; iMax = i; } else if (y[iMax] - y[i] >= D) { ext.push({i: iMax, k: 'p'}); dir = -1; iMin = i; } else if (y[i] - y[iMin] >= D) { ext.push({i: iMin, k: 'v'}); dir = 1; iMax = i; } continue; }
      if (dir > 0 && y[iMax] - y[i] >= D) { ext.push({i: iMax, k: 'p'}); dir = -1; iMin = i; }
      else if (dir < 0 && y[i] - y[iMin] >= D) { ext.push({i: iMin, k: 'v'}); dir = 1; iMax = i; }
    }
    if (dir > 0) ext.push({i: iMax, k: 'p', end: true}); else if (dir < 0) ext.push({i: iMin, k: 'v', end: true});
    // keep strictly alternating, in time order
    return ext.sort((a, b) => a.i - b.i).filter((e, j, A) => !j || e.k !== A[j - 1].k);
  }
  // From a bottom, the top of that push: the first moment the bar is within 1.5 cm of the cycle's highest point,
  // then on while it still creeps up. Later steps or breaths at the top add nothing.
  function topAfter(y, a, pk, v) {
    // most of the way up first, then on until the bar stops rising; later bumps (re-racking, walking) do not count
    const need = y[a] + 0.8 * (y[pk] - y[a]); let j = a; while (j < pk && !(y[j] >= need)) j++;
    let b = j; for (let k = j; k <= pk && k < y.length; k++) { if (!fin(y[k])) continue; if (y[k] > y[b]) b = k; if (fin(v[k]) && v[k] <= 0.02 && y[k] >= y[b] - 0.01) { break; } }
    return b;
  }
  function findReps(y, v, t, L, fps, opt = {}) {
    const ys = y.filter(fin); if (ys.length < 10) return {reps: [], dropped: []};
    const floor = pct(ys, 0.02), R = pct(ys, 0.98) - floor, D = Math.max(L.minRom * 0.7, 0.4 * R);
    const E = zigzag(y, D), reps = [], dropped = [];
    if (L.kind !== 'oly') {
      for (let j = 0; j < E.length; j++) {
        if (E[j].k !== 'v' || !E[j + 1]) continue;
        const a = E[j].i, pk = E[j + 1].i, b = topAfter(y, a, pk, v);
        if (L.kind === 'con' && y[a] - floor > Math.max(0.12, 0.25 * R)) continue; // a deadlift starts from the floor
        let top = null;
        if (L.kind === 'ecc') { const pp = E[j - 1]; if (!pp) { dropped.push({a, why: 'no way down before it'}); continue; } const tgt = y[pp.i] - 0.015; top = pp.i; for (let k = pp.i; k < a; k++) if (fin(y[k]) && y[k] >= tgt) top = k; }
        if (!(y[b] - y[a] >= L.minRom)) continue;
        reps.push({a, b, top, kind: 'con'});
      }
    } else {
      const up = runs(v, t, 1, 0.08, 0.02, 0.18, -0.15);
      for (let j = 0; j < E.length; j++) {
        if (E[j].k !== 'v' || y[E[j].i] - floor > 0.15) continue; // each pull starts from the floor
        const v0 = E[j].i, next = E.find(e => e.i > v0 && e.k === 'v' && y[e.i] - floor <= 0.15);
        const pkNext = E.find(e => e.i > v0 && e.k === 'p'), run = up.find(([a]) => a >= v0 - fps * 0.3 && a <= (pkNext ? pkNext.i : y.length)); if (!run) continue;
        const a = Math.max(v0, run[0]); let b = run[1];
        for (let k = run[1]; k < Math.min(y.length, run[1] + Math.round(fps * 0.5)); k++) { if (!fin(y[k])) continue; if (y[k] > y[b]) b = k; if (y[k] < y[b] - 0.01) break; }
        if (!(y[b] - y[a] >= L.minRom)) continue;
        reps.push({a, b, kind: 'pull'});
        if (L === LIFTS.cj) { // the jerk: the fastest drive from the shoulders before the bar comes back down
          const lim = next ? next.i : y.length; let best = null;
          for (const [a2, b2] of up) { if (a2 <= b + fps * 0.3 || a2 >= lim) continue; const pv = Math.max(...v.slice(a2, b2 + 1).filter(fin)), rom = y[b2] - y[a2];
            if (y[a2] - floor > 0.35 && rom > 0.15 && pv > 0.9 && (!best || pv > best.pv)) best = {a: a2, b: b2, pv}; }
          if (best) { let dipTop = best.a; for (let k = best.a; k >= Math.max(0, best.a - Math.round(fps * 0.8)); k--) if (y[k] > y[dipTop]) dipTop = k; reps.push({a: best.a, b: best.b, kind: 'jerk', dipTop}); }
        }
      }
    }
    return {reps, dropped, D};
  }

  /* ---------- Main analysis ----------
     input: {fps, t[], bar[[x,y]|null], barOk[], ends[[[x,y],[x,y]]|null] (front view), lm[33x[x,y,vis]|null],
             radii[] (plate radius px or null), lift, view 'side'|'front', loadKg, bodyKg, heightM, oneRM, plates} */
  function analyse(inp) {
    const L = LIFTS[inp.lift]; if (!L) throw new Error('Unknown lift');
    leanK = inp.view === 'angled' ? 1 / Math.SQRT1_2 : 1;
    const n = inp.t.length, fps = inp.fps || 30, t = inp.t;
    if (n < 10) throw new Error('This clip is too short to find a rep.');
    const sc = chooseScale(inp.lm, inp.radii || [], inp.heightM, inp.plates || L.plates);
    if (!sc) throw new Error('Hoptics could not work out the size of things in this video. Enter your height, and keep your whole body in the picture.');
    const mpp = sc.mpp, m = inp.loadKg > 0 ? inp.loadKg : NaN;
    // facing: + when the lifter faces right in the picture (side view): nose ahead of the ears
    const faceVotes = inp.lm.map(lm => lm && vis(lm, 0) > 0.5 && vis(lm, 7) + vis(lm, 8) > 0.6 ? Math.sign(lm[0][0] - (lm[7][0] + lm[8][0]) / 2) : NaN);
    const face = (mean(faceVotes) >= 0 ? 1 : -1);
    // bar in metres: x forward (direction the lifter faces), y up
    const bx = inp.bar.map(p => p ? p[0] : NaN), by = inp.bar.map(p => p ? p[1] : NaN);
    // one-frame outliers (a plate edge misread for a moment) are replaced by their neighbours before any speed is
    // worked out: a point that disagrees with the median around it by more than 1.2 cm (Hampel filter)
    const hampel = (a, m, lim) => a.map((v, i) => { if (!fin(v)) return v; const w = []; for (let k = Math.max(0, i - m); k <= Math.min(a.length - 1, i + m); k++) if (fin(a[k])) w.push(a[k]); const md = median(w), mad = median(w.map(x => Math.abs(x - md))) * 1.48; return Math.abs(v - md) > Math.max(3 * mad, lim) ? md : v; });
    const hm = Math.max(2, Math.round(fps / 15)), fx = fillGaps(hampel(bx, hm, 0.012 / mpp), Math.round(fps * 0.5)), fy = fillGaps(hampel(by, hm, 0.012 / mpp), Math.round(fps * 0.5));
    const x0 = median(fx.v), yLow = pct(fy.v, 0.97); // lowest bar point in the picture (largest image y)
    // position: local quadratic over ~0.12 s; speed: local slope over ~0.08 s; acceleration over ~0.15 s
    const mP = Math.max(1, Math.round(fps * 0.06)), mV = Math.max(1, Math.round(fps * 0.04)), mA = Math.max(2, Math.round(fps * 0.12)); // acceleration over ~0.25 s: force and power come from it
    const xm = sgSmooth(fx.v.map(v => (v - x0) * mpp * face), mP), ym = sgSmooth(fy.v.map(v => (yLow - v) * mpp), mP);
    const v = sgSlope(ym, t, mV), acc = sgSlope(sgSmooth(v, mV), t, mA), vx = sgSlope(xm, t, mV);
    // way down (Mira Lindqvist): a plate edge that flickers while partly hidden makes short bursts of impossible speed.
    // Downward speeds get a 7-frame median and may change by at most 10 m/s² (a hard braking bar), checked both ways and
    // averaged. Upward speeds, which every rep number comes from, are left exactly as measured.
    { const n = v.length, med = v.map((_, i) => { const w = []; for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) if (fin(v[j])) w.push(v[j]); return w.length ? median(w) : v[i]; });
      const lim = dir => { const o = med.slice(); for (let k = 1; k < n; k++) { const i = dir > 0 ? k : n - 1 - k, p = i - dir, dt = Math.abs(t[i] - t[p]) || 1 / fps, mx = 10 * dt; if (fin(o[i]) && fin(o[p])) o[i] = Math.max(o[p] - mx, Math.min(o[p] + mx, o[i])); } return o; };
      const fw = lim(1), bw = lim(-1); for (let i = 0; i < n; i++) if (fin(v[i]) && v[i] < 0 && fin(fw[i]) && fin(bw[i])) v[i] = Math.min(0, Math.max(v[i], (fw[i] + bw[i]) / 2)); }
    // peak speed: the fastest moment of a snatch is brief, so it is read from the unsmoothed track over ±1–2 frames
    const yRaw = fy.v.map(v => (yLow - v) * mpp), vf = sgSlope(yRaw, t, Math.max(1, Math.round(fps * 0.02)));
    const floorOff = (inp.plates || L.plates) === 'full' && (L.kind !== 'ecc') ? PLATE_R : 0; // bar height above the floor when plates rest on it
    const series = t.map((tt, i) => {
      const F = fin(m) ? m * (G + (fin(acc[i]) ? acc[i] : 0)) : NaN;
      return {t: tt, x: xm[i], y: ym[i], h: ym[i] + floorOff, v: v[i], vf: vf[i], vx: vx[i], a: acc[i], F, P: fin(F) && fin(v[i]) ? F * v[i] : NaN, est: fx.est[i] || !inp.barOk[i], px: [fx.v[i], fy.v[i]]};
    });
    // reps only while the bar is in your hands or on your back (before that it may be resting in the rack)
    const att = inp.attached && inp.attached.some(Boolean) ? inp.attached : null;
    const yRep = att ? ym.map((y, i) => att[i] ? y : NaN) : ym;
    const found = findReps(yRep, v, t, L, fps);
    const lmAt = i => inp.lm[i] || nearestLm(inp.lm, i, Math.round(fps * 0.2));
    // check each rep against the body and against physics before it counts (Mira Lindqvist, Jonas Ekberg)
    const hipH = inp.lm.map(l => l && vis(l, 23) > 0.3 && vis(l, 24) > 0.3 ? (yLow - (l[23][1] + l[24][1]) / 2) * mpp : NaN);
    const hipAt = i => { for (let d = 0; d <= Math.round(fps * 0.25); d++) { if (fin(hipH[i - d])) return hipH[i - d]; if (fin(hipH[i + d])) return hipH[i + d]; } return NaN; };
    const dropped = found.dropped.slice(), kept = [];
    for (const r of found.reps) {
      const rom = ym[r.b] - ym[r.a];
      if (L.kind === 'ecc' && inp.lift === 'squat' && r.top != null) { const hd = hipAt(r.top) - hipAt(r.a); if (fin(hd) && hd < 0.35 * rom) { dropped.push({a: r.a, why: 'the bar moved but your hips did not go down with it'}); continue; } }
      kept.push(r);
    }
    let reps = kept.map((r, k) => repMetrics(r, k, series, inp, L, mpp, face, lmAt, fps)).filter(Boolean);
    // faster than an empty bar would move is not a real rep: a tracking jump
    reps = reps.filter(r => { if (r.kind !== 'jerk' && L.kind !== 'oly' && r.mcv > L.lv[0] * 1.05) { dropped.push({a: r.a, why: `the bar seemed to move at ${r.mcv.toFixed(1)} m/s, faster than an empty bar`}); return false; } return true; });
    // the lifter said how many reps: keep that many of the biggest
    const want = inp.repsWanted > 0 ? Math.round(inp.repsWanted) : 0, main = reps.filter(r => r.kind !== 'jerk');
    if (want && main.length > want) { const keep = new Set(main.slice().sort((p, q) => q.rom - p.rom).slice(0, want)); reps = reps.filter(r => r.kind === 'jerk' || keep.has(r)); }
    reps.forEach((r, k) => { r.no = k + 1; });
    const set = setMetrics(reps, L, inp);
    const conf = confidence(inp, series, reps, sc, fps, L, {dropped, want, att, set});
    const tips = tipsFor(reps, set, L, inp);
    return {lift: inp.lift, L, view: inp.view, loadKg: inp.loadKg, bodyKg: inp.bodyKg, heightM: inp.heightM, oneRM: inp.oneRM, fps, scale: sc, face, series, reps, set, conf, tips, W: inp.W, H: inp.H, lm: inp.lm, hands: inp.hands || null, racked: inp.racked || [], ends: inp.ends, cam: inp.cam || null, attached: att, dropped, want, plateInfo: inp.plateInfo || null, oneEnd: inp.oneEnd ?? null};
  }
  function nearestLm(lms, i, r) { for (let d = 1; d <= r; d++) { if (lms[i - d]) return lms[i - d]; if (lms[i + d]) return lms[i + d]; } return null; }

  // Body measurements in metres from landmarks (image px)
  function sideJoints(lm) { // the side nearer the camera = the one the model sees better
    const l = vis(lm, 23) + vis(lm, 25) + vis(lm, 27) + vis(lm, 11), r = vis(lm, 24) + vis(lm, 26) + vis(lm, 28) + vis(lm, 12);
    return l >= r ? {sh: 11, el: 13, wr: 15, hip: 23, kn: 25, an: 27} : {sh: 12, el: 14, wr: 16, hip: 24, kn: 26, an: 28};
  }
  const angAt = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1]], w2 = [c[0] - b[0], c[1] - b[1]]; return Math.acos(clamp((u[0] * w2[0] + u[1] * w2[1]) / (Math.hypot(...u) * Math.hypot(...w2) || 1), -1, 1)) * 180 / Math.PI; };
  // torso lean from vertical (0 = upright), side view
  let leanK = 1; // 1 from the side; at 45° the forward lean looks smaller (its sideways part is shortened by cos 45°)
  const torsoLean = lm => { const sh = ptMid(lm, 11, 12), hp = ptMid(lm, 23, 24); return sh && hp ? Math.abs(Math.atan2((sh[0] - hp[0]) * leanK, hp[1] - sh[1])) * 180 / Math.PI : NaN; };

  // Concentric start and end by position, like a string sensor: the moment the bar leaves the bottom (1 cm up)
  // and the moment it reaches the top (1 cm short of the highest point), timed between frames.
  function conTimes(S, a, b, ip) { // searched outwards from the fastest moment, so a still bar at either end adds no time
    // the resting height at the bottom and at lockout: the median of the still frames there, not one noisy frame
    const near = (i0, dir, lim) => { const v = []; for (let i = i0; dir > 0 ? i <= lim : i >= lim; i += dir) { if (Math.abs(S[i].y - S[i0].y) > 0.006) break; v.push(S[i].y); } return v.length ? median(v) : S[i0].y; };
    const y0 = near(a, 1, ip), y1 = near(b, -1, ip), e = Math.min(0.01, (y1 - y0) * 0.04);
    const cross = (lvl, from, to, dir) => { for (let i = from; dir > 0 ? i < to : i > to; i += dir) { const p = S[i].y, q = S[i + dir].y; if ((p - lvl) * (q - lvl) <= 0 && p !== q) return S[i].t + (S[i + dir].t - S[i].t) * (lvl - p) / (q - p); } return S[to].t; };
    return {tA: cross(y0 + e, ip, a, -1), tB: cross(y1 - e, ip, b, 1), rom: y1 - y0 - 2 * e};
  }
  function repMetrics(r, k, S, inp, L, mpp, face, lmAt, fps) {
    const {a, b} = r, seg = S.slice(a, b + 1);
    const vs = seg.map(s => s.v), pv0 = Math.max(...vs), ipv = a + vs.indexOf(pv0), pv = L.kind === 'oly' ? Math.max(pv0, ...seg.map(s => s.vf).filter(fin)) : pct(vs, 0.95); // squat, bench, deadlift: a speed held for a moment, not one jumpy frame
    const ct = conTimes(S, a, b, ipv), rom = S[b].y - S[a].y, dur = ct.tB - ct.tA; if (!(dur > 0.05)) return null;
    const mcv = ct.rom / dur;
    const R = {no: k + 1, kind: r.kind, a, b, rom, dur, mcv, pv, tPv: S[ipv].t - S[a].t, ipv};
    if (fin(inp.loadKg) && inp.loadKg > 0) {
      const Fs = seg.map(s => s.F), Ps = seg.map(s => s.P);
      R.Fpeak = pct(Fs, 0.95); R.Fmean = inp.loadKg * (G + (S[b].v - S[a].v) / dur); R.Ppeak = pct(Ps, 0.95); R.Pmean = mean(Ps); // peaks held for a moment, not one jumpy frame
    }
    // where it was slow: mean speed in 10 slices of the way up
    const bins = Array.from({length: 10}, () => []);
    for (const s of seg) { const f = (s.y - S[a].y) / (rom || 1); if (f >= 0 && f <= 1) bins[Math.min(9, Math.floor(f * 10))].push(s.v); }
    R.bins = bins.map(mean);
    // sticking point: the deepest dip in speed between two faster moments of the same push
    if (L.kind !== 'oly') {
      const lMax = [], rMax = []; let m1 = -Infinity; for (let i = a; i <= b; i++) { m1 = Math.max(m1, S[i].v); lMax[i - a] = m1; } let m2 = -Infinity; for (let i = b; i >= a; i--) { m2 = Math.max(m2, S[i].v); rMax[i - a] = m2; }
      let im = -1, depth = 0; for (let i = a + 1; i < b; i++) { if (!(S[i].v <= S[i - 1].v && S[i].v <= S[i + 1].v) || !(S[i].v > 0)) continue; const d = Math.min(lMax[i - a], rMax[i - a]) - S[i].v; if (d > depth) { depth = d; im = i; } }
      if (im > 0 && depth > Math.max(0.03, 0.12 * pv)) R.stick = {i: im, v: S[im].v, h: S[im].y - S[a].y, f: (S[im].y - S[a].y) / (rom || 1), depth};
    }
    if (!R.stick && L.kind !== 'oly') { let lo = 0; R.bins.forEach((x, i) => { if (fin(x) && i > 0 && i < 9 && x < R.bins[lo]) lo = i; }); R.slowBin = lo; }
    // bar path: how far the bar wanders front-to-back (at 45° the forward direction looks shorter by cos 45°)
    const xs = seg.map(s => s.x), xk = inp.view === 'angled' ? 1 / Math.SQRT1_2 : 1;
    R.drift = (S[b].x - S[a].x) * xk; R.xRange = (Math.max(...xs) - Math.min(...xs)) * xk;
    R.xRms = Math.sqrt(mean(xs.map(x => (x - mean(xs)) ** 2))) * xk;
    if (L.kind === 'ecc' && r.top != null) {
      R.top = r.top; R.ecc = S[a].t - S[r.top].t;
      let p0 = a, p1 = a; while (p0 > r.top && Math.abs(S[p0 - 1].v) < 0.03) p0--; while (p1 < b && Math.abs(S[p1 + 1].v) < 0.03) p1++;
      R.pause = S[p1].t - S[p0].t;
    }
    if (L.kind === 'oly') {
      R.peakH = S[b].h; R.peakFrac = inp.heightM > 1 ? S[b].h / inp.heightM : NaN;
      // catch: after the peak the bar drops and stops
      let c = b; for (let i = b + 1; i < Math.min(S.length, b + Math.round(fps * 1.2)); i++) { if (S[i].y < S[c].y) c = i; if (S[i].v > -0.05 && S[c].y < S[b].y - 0.02 && i > c + 1) break; }
      R.catchI = c; R.drop = S[b].y - S[c].y; R.catchH = S[c].h; R.tCatch = S[c].t - S[b].t;
      // the loop: how far the bar swings forward away from the body after the fastest point
      let fwd = -Infinity; for (let i = ipv; i <= c; i++) fwd = Math.max(fwd, S[i].x - S[ipv].x); R.loop = fwd;
      let back = Infinity; for (let i = a; i <= ipv; i++) back = Math.min(back, S[i].x - S[a].x); R.toBody = -back;
      if (r.kind === 'jerk') { R.dip = S[r.dipTop].y - S[a].y; }
    }
    // body measures
    const view = inp.view;
    const bi = L.kind === 'oly' ? (R.catchI ?? b) : a; // the deepest moment
    const lmB = lmAt(bi);
    if (view !== 'front' && lmB) {
      const J = sideJoints(lmB);
      if (vis(lmB, J.hip) > 0.3 && vis(lmB, J.kn) > 0.3) {
        R.depthCm = (lmB[J.hip][1] - lmB[J.kn][1]) * mpp * 100; // + = hip below knee
        R.thigh = Math.atan2(lmB[J.kn][1] - lmB[J.hip][1], Math.abs(lmB[J.kn][0] - lmB[J.hip][0]) * leanK) * 180 / Math.PI; // 0 = level, + = hip above
        if (vis(lmB, J.an) > 0.3) R.knee = angAt(lmB[J.hip], lmB[J.kn], lmB[J.an]);
      }
      if (vis(lmB, J.sh) > 0.3 && vis(lmB, J.el) > 0.3 && vis(lmB, J.wr) > 0.3) R.elbow = angAt(lmB[J.sh], lmB[J.el], lmB[J.wr]);
      R.leanBottom = torsoLean(lmB);
      let mx = -Infinity; for (let i = a; i <= b; i += 2) { const l = lmAt(i); if (l) mx = Math.max(mx, torsoLean(l)); } R.leanMax = fin(mx) ? mx : NaN;
      const lmT = lmAt(L.kind === 'con' ? b : (r.top ?? b)); if (lmT) R.leanTop = torsoLean(lmT);
      if (L.kind === 'con') { // deadlift: do the hips rise faster than the shoulders off the floor?
        const i3 = a + Math.max(2, Math.round((b - a) / 3)), l0 = lmAt(a), l3 = lmAt(i3);
        if (l0 && l3) { const J0 = sideJoints(l0), dh = (l0[J0.hip][1] - l3[J0.hip][1]), ds = (l0[J0.sh][1] - l3[J0.sh][1]); if (ds > 2) R.hipRatio = dh / ds; }
      }
    }
    if (view === 'front') front(R, inp, lmAt, mpp, a, b, bi);
    return R;
  }

  // Front (or back) view: tilt of the bar, hip shift, knees, shoulders. Left and right are the lifter's own.
  function front(R, inp, lmAt, mpp, a, b, bi) {
    const tilt = [], dyc = []; let fromHands = 0;
    // a phone held a little crooked makes a level bar look tilted: the bar's look just before the rep (standing, level)
    // is taken as level, and only the change from it counts
    const f0 = Math.max(0, a - Math.round((inp.fps || 30) * 1.5)), f1 = Math.max(0, a - Math.round((inp.fps || 30) * 0.9)), base = [], baseDeg = [];
    for (let pass = 0; pass < 2; pass++) for (let i = pass ? a : f0; i <= (pass ? b : f1 - 1); i++) {
      const e = inp.ends && inp.ends[i]; let L = null, Rr = null;
      if (e && e[0] && e[1]) { [L, Rr] = e; } else { const l = lmAt(i), h = inp.hands && inp.hands[i]; if (l && (h ? h[0] === true && h[1] === true : vis(l, 15) > 0.7 && vis(l, 16) > 0.7)) { L = l[15]; Rr = l[16]; if (pass) fromHands++; } } // hands only when the bar is seen beside both
      if (!L) continue;
      const lm = lmAt(i); // which end is the lifter's left: the one on the side of the left hip
      if (lm && lm[23] && lm[24]) { const leftX = lm[23][0], rightX = lm[24][0]; if (Math.abs(L[0] - leftX) + Math.abs(Rr[0] - rightX) > Math.abs(Rr[0] - leftX) + Math.abs(L[0] - rightX)) [L, Rr] = [Rr, L]; }
      const dy = (L[1] - Rr[1]) * mpp * 100, dg = Math.atan2(L[1] - Rr[1], Math.abs(L[0] - Rr[0])) * 180 / Math.PI; // + = left end lower in the picture
      if (!pass) { base.push(dy); baseDeg.push(dg); continue; }
      dyc.push(dy); tilt.push(dg);
    }
    if (base.length >= 5) { const b0 = median(base), d0 = median(baseDeg); for (let k = 0; k < dyc.length; k++) { dyc[k] -= b0; tilt[k] -= d0; } }
    // the plates give a clean tilt; hands only when they are steady (a typical value, not the worst frame)
    const n = b - a + 1, handsOnly = fromHands > dyc.length / 2;
    // a handheld phone also rolls a little as it moves, and roll looks exactly like a tilted bar: when the picture moved
    // more than about 25 px during the rep, tilt is not reported (Kenji Sato)
    const cm = inp.cam ? inp.cam.slice(a, b + 1).filter(Boolean) : [], moved = cm.length ? Math.max(Math.max(...cm.map(c => c[1])) - Math.min(...cm.map(c => c[1])), Math.max(...cm.map(c => c[2])) - Math.min(...cm.map(c => c[2]))) : 0;
    if (moved > 25) R.tiltSkip = 'the phone moved during the lift';
    else if (dyc.length >= n * 0.4) {
      const md = median(dyc), big = pct(dyc.map(Math.abs), 0.9) * Math.sign(md || 1);
      if (!(handsOnly && (Math.abs(md) > 10 || pct(dyc.map(v => Math.abs(v - md)), 0.75) > 4))) { R.tiltCm = md; R.tiltMaxCm = handsOnly ? md : big; R.tiltDeg = median(tilt); R.tiltFrom = handsOnly ? 'hands' : 'plates'; }
    }
    const l0 = lmAt(R.top ?? b), lB = lmAt(bi);
    const shift = l => { if (!l || !l[23] || !l[24] || !l[27] || !l[28] || vis(l, 27) <= 0.3 || vis(l, 28) <= 0.3) return NaN; const hip = (l[23][0] + l[24][0]) / 2, an = (l[27][0] + l[28][0]) / 2, dir = Math.sign(l[27][0] - l[28][0]) || 1; return (hip - an) * dir * mpp * 100; }; // + = towards the left foot
    R.hipShiftCm = shift(lB) - (fin(shift(l0)) ? shift(l0) : 0);
    if (lB && vis(lB, 25) > 0.3 && vis(lB, 26) > 0.3 && vis(lB, 27) > 0.3 && vis(lB, 28) > 0.3) {
      const dir = Math.sign(lB[27][0] - lB[28][0]) || 1;
      R.kneeInL = (lB[27][0] - lB[25][0]) * dir * mpp * 100; // + = left knee inside the left ankle
      R.kneeInR = (lB[26][0] - lB[28][0]) * dir * mpp * 100;
      R.kneeRatio = Math.abs(lB[25][0] - lB[26][0]) / (Math.abs(lB[27][0] - lB[28][0]) || 1);
    }
    if (lB && lB[11] && lB[12]) R.shoulderCm = (lB[11][1] - lB[12][1]) * mpp * 100;
    const parts = [fin(R.tiltMaxCm) ? Math.abs(R.tiltMaxCm) * 5 : null, fin(R.hipShiftCm) ? Math.abs(R.hipShiftCm) * 3 : null, fin(R.kneeInL) && fin(R.kneeInR) ? Math.abs(R.kneeInL - R.kneeInR) * 2 : null].filter(v => v != null);
    if (parts.length >= 2) R.sym = clamp(Math.round(100 - parts.reduce((x, y) => x + y, 0) * 3 / parts.length), 0, 100); // scaled as if all three were measured
  }

  function setMetrics(reps, L, inp) {
    const main = reps.filter(r => r.kind !== 'jerk');
    const speed = r => L.kind === 'oly' ? r.pv : r.mcv;
    const vals = main.map(speed);
    const best = vals.length ? Math.max(...vals) : NaN, first = vals[0], last = vals[vals.length - 1];
    const S = {reps: main.length, best, first, last, curve: vals};
    if (vals.length >= 2) S.loss = (Math.max(...vals.slice(0, 2)) - last) / Math.max(...vals.slice(0, 2));
    // effort from velocity (general load–velocity line for this lift)
    const vRef = vals.length ? Math.max(...vals.slice(0, 2)) : NaN;
    if (inp.loadKg > 0 && inp.oneRM > 0) S.pct = inp.loadKg / inp.oneRM;
    if (fin(vRef)) {
      // only where the speed table holds (about 35–100% of a max); outside it, no guess is better than a wild one
      const p = (L.lv[0] - vRef) / L.lv[1];
      if (p >= 0.35 && p <= 1.15) { S.velPct = Math.min(1, p); if (inp.loadKg > 0) S.estMax = inp.loadKg / Math.min(1, p); }
      else S.velPctOut = p < 0.35 ? 'low' : 'high';
      // does the speed fit the weight you entered? A clear mismatch points at tracking, not at your strength
      if (fin(S.pct) && (S.pct >= 0.85 && p < 0.55 || fin(S.estMax) && (S.estMax > inp.oneRM * 1.3 || S.estMax < inp.oneRM * 0.7))) { S.setSane = false; delete S.estMax; }
    }
    if (L.kind !== 'oly' && fin(last)) {
      const drops = []; for (let i = 1; i < vals.length; i++) drops.push(vals[i - 1] - vals[i]);
      const per = Math.max(0.03, vals.length >= 3 ? mean(drops) : 0.05);
      S.rir = clamp((last - L.mvt) / per, 0, 10); S.nearMax = last < L.mvt + 0.06;
    }
    const p = S.pct ?? S.velPct; S.zone = !fin(p) ? '' : p >= 0.9 ? 'Max strength' : p >= 0.8 ? 'Strength' : p >= 0.6 ? 'Strength and speed' : 'Speed';
    const fr = reps.filter(r => fin(r.sym)); if (fr.length) {
      S.sym = Math.round(mean(fr.map(r => r.sym))); const tc = mean(fr.map(r => r.tiltMaxCm).filter(fin)), hs = mean(fr.map(r => r.hipShiftCm));
      const kl = mean(fr.map(r => r.kneeInL)), kr = mean(fr.map(r => r.kneeInR));
      // the side that lags: the lower bar end, otherwise the knee that caves more
      S.lagSide = fin(tc) && Math.abs(tc) >= 1.5 ? (tc > 0 ? 'left' : 'right') : (fin(kl) && fin(kr) && Math.abs(kl - kr) >= 2 ? (kl > kr ? 'left' : 'right') : null);
      S.tiltCm = tc; S.hipShiftCm = hs; S.kneeL = kl; S.kneeR = kr;
    }
    return S;
  }

  function confidence(inp, S, reps, sc, fps, L, extra = {}) {
    const why = []; let score = 100;
    const nMain = reps.filter(r => r.kind !== 'jerk').length;
    if (extra.want && nMain < extra.want) { score -= 25; why.push(`you said ${extra.want} rep${extra.want > 1 ? 's' : ''}, but only ${nMain} could be measured`); }
    if (extra.dropped && extra.dropped.length) { score -= Math.min(20, 8 * extra.dropped.length); why.push(`${extra.dropped.length} movement${extra.dropped.length > 1 ? 's were' : ' was'} left out (${extra.dropped[0].why})`); }
    if (inp.view === 'angled') why.push('filmed at an angle: lean and bar path are corrected for 45°, so they are a little less exact than from the side');
    if (inp.oneEnd != null) why.push(`only the plate on the ${inp.oneEnd === 0 ? 'right' : 'left'} of the picture was clearly visible, so the bar was measured from that one`);
    if (inp.camMove > 0.03) why.push(`the camera moved about ${Math.round(inp.camMove * 100)} cm during the clip; Hoptics took that out`);
    if (extra.set && extra.set.setSane === false) { score -= 20; why.push('the bar speed does not match the weight you entered'); }
    const inReps = []; for (const r of reps) for (let i = r.a; i <= r.b; i++) inReps.push(S[i].est ? 0 : 1);
    const tracked = inReps.length ? mean(inReps) : 0;
    if (tracked < 0.9) { score -= (0.9 - tracked) * 150; why.push(`the bar was hidden or unclear in ${Math.round((1 - tracked) * 100)}% of the lifting frames`); }
    const lmShare = inp.lm.filter((l, i) => l || inp.lm[i - 1] || inp.lm[i + 1]).length / inp.lm.length;
    if (lmShare < 0.7) { score -= 15; why.push('your body was found in only part of the video'); }
    if (L.kind === 'oly' && fps < 50) { score -= 20; why.push(`${Math.round(fps)} fps is low for snatches and cleans (60 fps or more is best)`); }
    else if (fps < 25) { score -= 20; why.push(`${Math.round(fps)} fps is low`); }
    if (sc.how === 'body') { score -= 8; why.push(sc.note || 'size taken from your height (plates were not measured)'); }
    else if (sc.agree != null && sc.agree > 0.12) { score -= 8; why.push('plate size and your height agree only roughly'); }
    if (!reps.length) { score = 0; why.push('no full rep was found'); }
    const level = score >= 75 ? 'High' : score >= 50 ? 'Medium' : 'Low';
    return {score: Math.round(clamp(score, 0, 100)), level, why, tracked};
  }

  /* ---------- Tips (Jonas "Jojo" Ekberg) ----------
     Plain, one idea each, most useful first. Only from what was measured clearly. */
  function tipsFor(reps, S, L, inp) {
    const T = [], mainR = reps.filter(r => r.kind !== 'jerk'); if (!mainR.length) return T;
    const avg = k => mean(mainR.map(r => r[k]));
    const add = (pri, h, t) => T.push({pri, h, t});
    if (inp.view !== 'front') {
      if (inp.lift === 'squat') {
        const d = avg('depthCm');
        if (fin(d) && d < -2) add(9, 'Go a little deeper', `Your hip stayed about ${Math.abs(d).toFixed(0)} cm above your knee at the bottom. Competition depth needs the hip crease below the top of the knee. This is an estimate from the video (about ±3 cm): a referee judges the real thing.`);
        else if (fin(d) && d >= 0) add(2, d >= 3 ? 'Depth looks there' : 'Depth is borderline', d >= 3 ? `Your hip went about ${d.toFixed(0)} cm below your knee (estimate, about ±3 cm). A referee judges the hip crease, so leave a little margin.` : `Your hip went about ${d.toFixed(0)} cm below your knee, within the estimate's ±3 cm. Go a little deeper to be sure a referee sees it.`);
        const lean = avg('leanBottom'); if (fin(lean) && lean > 55) add(6, 'Chest up out of the hole', `Your torso leaned about ${lean.toFixed(0)}° at the bottom. Brace harder and drive your back into the bar as you stand.`);
      }
      if (inp.lift === 'deadlift') {
        const hr = avg('hipRatio'); if (fin(hr) && hr > 1.6) add(8, 'Hips are rising first', `Off the floor your hips rose about ${hr.toFixed(1)}× faster than your shoulders. Push the floor away with your legs and keep your chest angle until the bar passes the knees.`);
        const lt = avg('leanTop'); if (fin(lt) && lt > 15) add(5, 'Finish tall', `You locked out with about ${lt.toFixed(0)}° of lean. Squeeze the glutes to stand fully upright.`);
      }
      if (L.kind !== 'oly') {
        const dr = avg('drift'); if (fin(dr) && Math.abs(dr) > 0.05) add(7, dr > 0 ? 'The bar drifts forward' : 'The bar drifts back', `It moved about ${(Math.abs(dr) * 100).toFixed(0)} cm ${dr > 0 ? 'forward' : 'back'} on the way up. A straight line over mid-foot is the shortest and strongest path.`);
        else if (fin(avg('xRange')) && avg('xRange') < 0.04 && inp.lift !== 'bench') add(2, 'Straight bar path', 'Your bar stayed within about 4 cm front-to-back. That is a very efficient path.');
      }
      if (inp.lift === 'bench') { const p = avg('pause'); if (fin(p) && p < 0.1) add(4, 'Touch and go?', 'The bar did not stop on your chest. For competition, practise a clear pause before pressing.'); }
      if (L.kind === 'oly') {
        const lp = avg('loop'); if (fin(lp) && lp > 0.12) add(8, 'Keep the bar closer', `After the second pull the bar swung about ${(lp * 100).toFixed(0)} cm forward. Finish the pull up, not out, and pull yourself under it.`);
        const dp = avg('drop'); if (fin(dp) && dp > 0.2) add(6, 'Get under it faster', `The bar fell about ${(dp * 100).toFixed(0)} cm before you caught it. A faster turnover catches it higher.`);
        const pf = avg('peakFrac'); if (fin(pf) && pf > 0.75 && inp.lift === 'snatch') add(3, 'Plenty of height', 'Your bar went higher than you need. You could handle more weight with this pull.');
      }
    }
    if (inp.view === 'front') {
      if (S.lagSide) add(8, `Your ${S.lagSide} side lags`, `The bar end on your ${S.lagSide} sat about ${Math.abs(S.tiltCm || 0).toFixed(1)} cm lower mid-lift. Single-side work (split squats, single-arm presses) on that side can even it out.`);
      if (fin(S.hipShiftCm) && Math.abs(S.hipShiftCm) > 3) add(6, `Hips shift to the ${S.hipShiftCm > 0 ? 'left' : 'right'}`, `At the bottom your hips moved about ${Math.abs(S.hipShiftCm).toFixed(0)} cm sideways. Film again from the side too: it can come from tight hips or a weaker side.`);
      if (fin(S.kneeL) && fin(S.kneeR) && Math.max(S.kneeL, S.kneeR) > 3) add(7, 'Knees cave in', `Your ${S.kneeL > S.kneeR ? 'left' : 'right'} knee came about ${Math.max(S.kneeL, S.kneeR).toFixed(0)} cm inside the ankle. Push the knees out in line with your toes.`);
      if (fin(S.sym) && S.sym >= 85 && !S.lagSide && !(fin(S.hipShiftCm) && Math.abs(S.hipShiftCm) > 3)) add(2, 'Even on both sides', `Symmetry score ${S.sym}/100: left and right are working evenly.`);
    }
    const st = mainR.filter(r => r.stick); if (st.length >= Math.max(1, mainR.length / 2)) {
      const f = mean(st.map(r => r.stick.f)), cm = mean(st.map(r => r.stick.h)) * 100;
      add(7, 'Sticking point found', `You slow down about ${cm.toFixed(0)} cm (${Math.round(f * 100)}% of the way) up. ${inp.lift === 'bench' ? 'Pin presses or board presses at that height' : inp.lift === 'squat' ? 'Pause squats or pin squats at that height' : 'Paused reps at that height'} build strength right where you need it.`);
    }
    if (fin(S.loss) && S.loss > 0.3 && L.kind !== 'oly') add(6, 'Big slowdown in the set', `Your last rep was ${Math.round(S.loss * 100)}% slower than your first. For strength without too much fatigue, many coaches stop sets at 20–30% loss.`);
    if (S.nearMax) add(5, 'That was close to your max', 'Your last rep was near the speed people reach at a 1-rep max. Choose your next set with care.');
    return T.sort((a, b) => b.pri - a.pri).slice(0, 5);
  }

  /* ---------- Bar tracker (Kenji Sato) ----------
     Follows a small patch of the picture (the end of the bar, or a plate's centre) from frame to frame by
     normalised cross-correlation on a grey, downscaled frame. Plates are found as circles. Pure pixel maths. */
  function patch(g, w, h, cx, cy, r) {
    const s = 2 * r + 1, out = new Float32Array(s * s); let k = 0;
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) out[k++] = g[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
    return out;
  }
  function normT(T) { const m = mean(T); let s = 0; const o = new Float32Array(T.length); for (let i = 0; i < T.length; i++) { o[i] = T[i] - m; s += o[i] * o[i]; } return {t: o, n: Math.sqrt(s) || 1}; }
  function ncc(g, w, h, cx, cy, r, NT) {
    const s = 2 * r + 1; let sum = 0, sq = 0, dot = 0, k = 0;
    if (cx - r < 0 || cy - r < 0 || cx + r >= w || cy + r >= h) return -1;
    for (let y = cy - r; y <= cy + r; y++) { const row = y * w; for (let x = cx - r; x <= cx + r; x++) { const p = g[row + x]; sum += p; sq += p * p; dot += p * NT.t[k++]; } }
    const N = s * s, varr = sq - sum * sum / N; return varr > 1e-6 ? dot / (Math.sqrt(varr) * NT.n) : -1;
  }
  class PointTracker {
    constructor(g, w, h, x, y, r) { this.r = Math.max(4, Math.round(r)); this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.T = patch(g, w, h, Math.round(x), Math.round(y), this.r); this.NT = normT(this.T); this.score = 1; this.lost = 0; }
    step(g, w, h, search) {
      const r = this.r, px = Math.round(this.x + this.vx), py = Math.round(this.y + this.vy), S = Math.round(search * (this.lost ? 2 : 1));
      let best = -2, bx = px, by = py;
      for (let dy = -S; dy <= S; dy += 2) for (let dx = -S; dx <= S; dx += 2) { const c = ncc(g, w, h, px + dx, py + dy, r, this.NT); if (c > best) { best = c; bx = px + dx; by = py + dy; } }
      const cx = bx, cy = by; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const c = ncc(g, w, h, cx + dx, cy + dy, r, this.NT); if (c > best) { best = c; bx = cx + dx; by = cy + dy; } }
      // sub-pixel: parabola through the neighbours
      const c0 = best, cxm = ncc(g, w, h, bx - 1, by, r, this.NT), cxp = ncc(g, w, h, bx + 1, by, r, this.NT), cym = ncc(g, w, h, bx, by - 1, r, this.NT), cyp = ncc(g, w, h, bx, by + 1, r, this.NT);
      const sx = (cxm - cxp) / (2 * (cxm - 2 * c0 + cxp) || 1), sy = (cym - cyp) / (2 * (cym - 2 * c0 + cyp) || 1);
      const nx = bx + (Math.abs(sx) < 1 ? sx : 0), ny = by + (Math.abs(sy) < 1 ? sy : 0);
      this.score = best;
      if (best >= 0.5) {
        this.vx = 0.6 * (nx - this.x) + 0.4 * this.vx; this.vy = 0.6 * (ny - this.y) + 0.4 * this.vy; this.x = nx; this.y = ny; this.lost = 0;
        if (best > 0.8) { const P = patch(g, w, h, Math.round(nx), Math.round(ny), r); for (let i = 0; i < P.length; i++) this.T[i] = 0.9 * this.T[i] + 0.1 * P[i]; this.NT = normT(this.T); }
        return {x: nx, y: ny, ok: true, score: best};
      }
      this.lost++; this.x += this.vx; this.y += this.vy; this.vx *= 0.7; this.vy *= 0.7;
      return {x: this.x, y: this.y, ok: false, score: best};
    }
    moveTo(x, y) { this.x = x; this.y = y; this.vx = 0; this.vy = 0; }
  }
  // Radius of a plate around a known centre, from the average brightness along 64 spokes. A plate has several
  // rings (face, rim, hub); its real 45 cm size is the outer edge, so the outermost strong edge wins. The centre is
  // nudged (±2 px) to where that edge is sharpest.
  function circleRadius(g, w, h, cx, cy, rMin, rMax) {
    const N = 64, st = 0.25, r0 = Math.max(2, rMin * 0.85), r1 = rMax * 1.1, K = Math.ceil((r1 - r0) / st);
    const bil = (x, y) => { if (x < 1 || y < 1 || x >= w - 2 || y >= h - 2) return NaN; const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, o = yi * w + xi; return (g[o] * (1 - fx) + g[o + 1] * fx) * (1 - fy) + (g[o + w] * (1 - fx) + g[o + w + 1] * fx) * fy; };
    const prof = (ox, oy) => { const P = new Float32Array(K + 1), ring = new Float32Array(K + 1); for (let k = 0; k <= K; k++) { const r = r0 + k * st; let s = 0, n = 0; for (let a = 0; a < N; a++) { const an = a / N * 2 * Math.PI, v = bil(ox + Math.cos(an) * r, oy + Math.sin(an) * r); if (fin(v)) { s += v; n++; } } P[k] = n > N * 0.6 ? s / n : NaN; } return P; };
    let best = null;
    for (let oy = -3.5; oy <= 3.5; oy += 0.5) for (let ox = -3.5; ox <= 3.5; ox += 0.5) {
      const P = prof(cx + ox, cy + oy), D = []; for (let k = 2; k <= K - 2; k++) D[k] = (P[k + 2] - P[k - 2]) / (4 * st);
      let mx = 0; for (let k = 2; k <= K - 2; k++) { const r = r0 + k * st; if (r >= rMin && r <= rMax && fin(D[k])) mx = Math.max(mx, Math.abs(D[k])); }
      if (!(mx > 2)) continue;
      // outermost local peak of the edge strength that is at least 45% of the strongest
      let pk = -1; for (let k = K - 3; k >= 3; k--) { const r = r0 + k * st; if (r < rMin || r > rMax || !fin(D[k])) continue; const a = Math.abs(D[k]); if (a >= 0.45 * mx && a >= Math.abs(D[k - 1] || 0) && a >= Math.abs(D[k + 1] || 0)) { pk = k; break; } }
      if (pk < 0) continue; const a = Math.abs(D[pk]);
      if (!best || a > best.a) { const am = Math.abs(D[pk - 1]), ap = Math.abs(D[pk + 1]), den = am - 2 * a + ap, off = den < 0 ? Math.max(-0.5, Math.min(0.5, (am - ap) / (2 * den))) : 0; best = {a, r: r0 + (pk + off) * st, cx: cx + ox, cy: cy + oy, mx}; }
    }
    if (!best) return {r: NaN, s: 0, ring: 0};
    // completeness: share of spokes that really cross an edge at that radius
    let hits = 0; for (let a = 0; a < N; a++) { const an = a / N * 2 * Math.PI, c = Math.cos(an), sn = Math.sin(an), i1 = bil(best.cx + c * (best.r - 1.5), best.cy + sn * (best.r - 1.5)), i2 = bil(best.cx + c * (best.r + 1.5), best.cy + sn * (best.r + 1.5)); if (fin(i1) && fin(i2) && Math.abs(i1 - i2) > 10) hits++; }
    return {r: best.r, s: best.a, cx: best.cx, cy: best.cy, ring: hits / N};
  }
  // A plate seen edge-on (front or back view) is a tall strip exactly 45 cm high. Its top and bottom edges give the
  // plate's centre in every frame, whatever is behind it, and the scale. Light falls unevenly on a plate (bright at
  // the top, dark at the bottom), so colour is compared, not brightness; plain black plates fall back to brightness.
  // rgba: RGBA pixels (w×h). Columns near (cx, cy) are scanned outwards until the colour clearly leaves the plate.
  function plateExtent(rgba, w, h, cx, cy, hh) {
    const px = (x, y) => { const o = (Math.max(0, Math.min(h - 1, Math.round(y))) * w + Math.max(0, Math.min(w - 1, x))) * 4, r = rgba[o], g2 = rgba[o + 1], b = rgba[o + 2], s = r + g2 + b + 1; return [r / s, g2 / s, b / s, s / 3]; };
    const ref = [0, 0, 0, 0], inner = []; for (let dx = -2; dx <= 2; dx++) for (let y = cy - hh * 0.25; y <= cy + hh * 0.25; y += 1) inner.push(px(Math.round(cx) + dx, y));
    for (let k = 0; k < 4; k++) ref[k] = median(inner.map(p => p[k]));
    const sat = Math.max(Math.abs(ref[0] - 1 / 3), Math.abs(ref[1] - 1 / 3), Math.abs(ref[2] - 1 / 3)), useCol = sat > 0.08;
    // colour: how far along the line from grey towards the plate's colour a pixel is (bright and shaded red both
    // count as red); anything grey, white or another colour is outside
    const ax = [ref[0] - 1 / 3, ref[1] - 1 / 3, ref[2] - 1 / 3], an = ax[0] ** 2 + ax[1] ** 2 + ax[2] ** 2 || 1;
    const d = p => { if (!useCol) return Math.abs(Math.log((p[3] + 12) / (ref[3] + 12))) / 0.7; const q = [p[0] - 1 / 3, p[1] - 1 / 3, p[2] - 1 / 3], a = (q[0] * ax[0] + q[1] * ax[1] + q[2] * ax[2]) / an, perp = Math.hypot(q[0] - a * ax[0], q[1] - a * ax[1], q[2] - a * ax[2]) / Math.sqrt(an); return a < 0.2 || perp > 0.2 ? 2 : 0; }; // perp: the wrong hue, e.g. orange wood behind a red plate
    const thr = 1, tops = [], bots = [], x0 = Math.round(cx);
    for (let dx = -2; dx <= 2; dx++) {
      const x = x0 + dx; if (x < 0 || x >= w) continue; const out = y => d(px(x, y)) > thr;
      let t = null, b = null;
      for (let y = Math.round(cy - hh * 0.3); y >= cy - hh * 1.5; y--) if (out(y) && out(y - 1) && out(y - 2)) { t = y + 0.5; break; }
      for (let y = Math.round(cy + hh * 0.3); y <= cy + hh * 1.5; y++) if (out(y) && out(y + 1) && out(y + 2)) { b = y - 0.5; break; }
      if (t != null && b != null) { tops.push(t); bots.push(b); }
    }
    if (tops.length < 3) return null;
    const t = median(tops), b = median(bots), half = (b - t) / 2;
    if (!(half > hh * 0.6 && half < hh * 1.45)) return null;
    if (pct(tops.map(v => Math.abs(v - t)), 0.6) > hh * 0.1 || pct(bots.map(v => Math.abs(v - b)), 0.6) > hh * 0.1) return null; // ragged = not a plate
    return {c: (t + b) / 2, half, top: t, bot: b, col: useCol};
  }
  // The plate near a point: columns across a sideways window and several starting heights; the biggest group of
  // looks that agree on the plate's centre and height wins (a plate edge-on is narrow, so the column matters)
  function plateFind(rgba, w, h, cx, cy, hh, xw = 0.35, step = 1) {
    const rs = [];
    for (let ox = -Math.round(hh * xw); ox <= Math.round(hh * xw); ox += step) for (const o of [-0.3, 0, 0.3]) { const r = plateExtent(rgba, w, h, cx + ox, cy + o * hh, hh); if (r) { r.x = cx + ox; rs.push(r); } }
    let best = null; for (const r of rs) { const ag = rs.filter(q => Math.abs(q.c - r.c) < hh * 0.06 && Math.abs(q.half - r.half) < hh * 0.06); if (!best || ag.length > best.length) best = ag; }
    return best && best.length >= 4 ? {x: median(best.map(r => r.x)), c: median(best.map(r => r.c)), half: median(best.map(r => r.half)), n: best.length, of: 3 * (2 * Math.floor(Math.round(hh * xw) / step) + 1)} : null;
  }
  // The bar seen from the front: a thin horizontal line, usually shinier (sometimes darker) than what is behind it.
  // Columns around x are searched near yPred for a ridge about the bar's thickness; they must agree.
  function barLineFind(g, w, h, x, yPred, R, halfT) {
    const t = Math.max(1, Math.round(halfT)), ys = [], sc = [];
    for (let dx = -3; dx <= 3; dx++) {
      const xx = Math.round(x + dx); if (xx < 1 || xx >= w - 1) continue; let best = 0, by = null;
      for (let y = Math.round(yPred - R); y <= Math.round(yPred + R); y++) { if (y - t - 2 < 0 || y + t + 2 >= h) continue;
        const sv = g[y * w + xx] - (g[(y - t - 2) * w + xx] + g[(y + t + 2) * w + xx]) / 2; if (Math.abs(sv) > Math.abs(best)) { best = sv; by = y; } }
      if (by != null && Math.abs(best) > 14) { ys.push(by); sc.push(Math.sign(best)); }
    }
    if (ys.length < 4 || Math.abs(sc.reduce((a, b) => a + b, 0)) < ys.length - 1) return null; // same kind of ridge in (almost) every column
    const m = median(ys); return pct(ys.map(y => Math.abs(y - m)), 0.75) <= 1.5 ? m : null;
  }
  // The end of an empty bar seen from the side: a small shiny disc. The brightest small spot near a point wins.
  function spotFind(g, w, h, cx, cy, R, r, rgba) {
    let best = null; r = Math.max(2, Math.round(r));
    // steel has no colour: with the colour picture at hand, skin, clothes and painted things are skipped
    const grey = (x, y) => { if (!rgba) return true; let mx = 0; for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const o = ((y + dy) * w + x + dx) * 4; mx = Math.max(mx, Math.max(rgba[o], rgba[o + 1], rgba[o + 2]) - Math.min(rgba[o], rgba[o + 1], rgba[o + 2])); } return mx < 40; };
    for (let y = Math.round(cy - R); y <= Math.round(cy + R); y++) for (let x = Math.round(cx - R); x <= Math.round(cx + R); x++) {
      if (x - 2 * r < 0 || y - 2 * r < 0 || x + 2 * r >= w || y + 2 * r >= h || !grey(x, y)) continue;
      let a = 0, n1 = 0, b = 0, n2 = 0; for (let dy = -2 * r; dy <= 2 * r; dy++) for (let dx = -2 * r; dx <= 2 * r; dx++) { const d = Math.hypot(dx, dy), v = g[(y + dy) * w + x + dx]; if (d <= r) { a += v; n1++; } else if (d > 1.4 * r && d <= 2 * r) { b += v; n2++; } }
      const c = a / n1 - b / n2; if (!best || c > best.c) best = {x, y, c};
    }
    return best && best.c > 25 ? best : null;
  }
  // A plate's true size is its outer edge, rim included: the vertical brightness profile through its centre (a few
  // columns averaged) is searched for the outermost strong edge above and below, between hMin and hMax from the centre
  function edgeExtent(g, w, h, cx, cy, hMin, hMax) {
    const x0 = Math.round(cx), prof = y => { let s = 0, n = 0; for (let dx = -2; dx <= 2; dx++) { const x = x0 + dx, yy = Math.round(y); if (x < 0 || x >= w || yy < 1 || yy >= h - 1) continue; s += g[yy * w + x]; n++; } return n ? s / n : NaN; };
    const side = dir => { const D = []; for (let r = Math.floor(hMin); r <= Math.ceil(hMax); r++) D.push([r, Math.abs(prof(cy + dir * (r + 1)) - prof(cy + dir * (r - 1)))]); const mx = Math.max(...D.map(d => d[1]).filter(fin)); if (!(mx > 12)) return null;
      for (let j = D.length - 2; j >= 1; j--) if (D[j][1] >= 0.45 * mx && D[j][1] >= D[j - 1][1] && D[j][1] >= D[j + 1][1]) { const a = D[j - 1][1], b = D[j][1], c = D[j + 1][1], den = a - 2 * b + c, off = den < 0 ? Math.max(-0.5, Math.min(0.5, (a - c) / (2 * den))) : 0; return D[j][0] + off; } return null; };
    const up = side(-1), dn = side(1); return up != null && dn != null ? {c: cy + (dn - up) / 2, half: (up + dn) / 2} : null;
  }
  // Find the strongest circle (a plate seen side-on) in a region: gradient voting along each edge's direction.
  function findCircle(g, w, h, box, rMin, rMax) {
    const x0 = Math.max(1, box.x | 0), y0 = Math.max(1, box.y | 0), x1 = Math.min(w - 2, (box.x + box.w) | 0), y1 = Math.min(h - 2, (box.y + box.h) | 0);
    const RB = 10, rs = Array.from({length: RB}, (_, k) => rMin + (rMax - rMin) * k / (RB - 1)), bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (bw < 8 || bh < 8) return null;
    const acc = new Float32Array(bw * bh * RB);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const gx = g[y * w + x + 1] - g[y * w + x - 1], gy = g[(y + 1) * w + x] - g[(y - 1) * w + x], m = Math.hypot(gx, gy);
      if (m < 16) continue; const ux = gx / m, uy = gy / m;
      for (let k = 0; k < RB; k++) for (const sgn of [1, -1]) { const cx = Math.round(x + sgn * ux * rs[k]) - x0, cy = Math.round(y + sgn * uy * rs[k]) - y0; if (cx >= 0 && cy >= 0 && cx < bw && cy < bh) acc[(cy * bw + cx) * RB + k] += 1; }
    }
    let best = null;
    for (let k = 0; k < RB; k++) for (let y = 1; y < bh - 1; y++) for (let x = 1; x < bw - 1; x++) {
      let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += acc[((y + dy) * bw + x + dx) * RB + k];
      const norm = s / (2 * Math.PI * rs[k]);
      if (!best || norm > best.s) best = {x: x + x0, y: y + y0, r: rs[k], s: norm};
    }
    if (!best || best.s < 0.35) return null;
    const ref = circleRadius(g, w, h, best.x, best.y, rMin, rMax);
    return fin(ref.r) && ref.ring > 0.4 ? {x: ref.cx, y: ref.cy, r: ref.r, s: best.s, ring: ref.ring} : {x: best.x, y: best.y, r: best.r, s: best.s, ring: 0};
  }

  // The bar as a ruler (Priya Raman): on standard bars the inner plate faces are 1.31 m apart, so seen from the front the
  // plate centres sit 2.8-4 plate radii either side of the middle, and both plates are the same size. Searching many
  // sizes for a left-right pair that obeys this needs no first guess from the body, so black gloves (plate-sized only
  // at the wrong scale) and a lifter who is partly hidden cannot fool it. (cx, cy) = middle of the bar, (ux, uy) = along it.
  function platePair(rgba, w, h, cx, cy, ux, uy, hh0) {
    // each side is searched over many sizes on its own, then any left and right candidates that fit together are paired,
    // so a plate partly hidden behind a rack upright (and so a little smaller) can still pair with the clear one
    const cand = [[], []];
    for (let hh = hh0 * 0.65; hh <= hh0 * 2.3; hh *= 1.1) for (const [k, s] of [[0, 1], [1, -1]]) {
      let b = null; for (let d = 2.8; d <= 4.0; d += 0.3) { const x = cx + s * ux * d * hh, y = cy + s * uy * d * hh; if (x < hh * 0.2 || x > w - hh * 0.2) continue;
        const p = plateFind(rgba, w, h, x, y, hh, 0.35, Math.max(1, Math.round(hh / 24))); if (p && p.half / hh > 0.8 && p.half / hh < 1.15 && Math.abs(p.c - y) < hh * 0.4 && (!b || p.n / p.of > b.n / b.of)) b = p; }
      if (b) cand[k].push(b);
    }
    let best = null;
    for (const A of cand[0]) for (const B of cand[1]) {
      const half = Math.max(A.half, B.half), sep = Math.hypot(A.x - B.x, A.c - B.c) / 2 / half, mid = [(A.x + B.x) / 2, (A.c + B.c) / 2];
      if (Math.abs(A.half / B.half - 1) > 0.2 || sep < 2.7 || sep > 4.1 || Math.hypot(mid[0] - cx, mid[1] - cy) > half * 0.8) continue;
      // score: share of samples that agree (so small and big sizes compete fairly), leaning to bigger: plates are the biggest round things on a bar
      const score = (Math.min(A.n / A.of, B.n / B.of) * 2 + A.n / A.of + B.n / B.of) * Math.sqrt(half / hh0);
      if (!best || score > best.score) best = {A, B, half, score};
    }
    return best;
  }
  root.HopLiftEngine = {util: {fin, clamp, dist, vis}, edgeExtent, plateExtent, plateFind, platePair, barLineFind, spotFind, LIFTS, analyse, findReps, chooseScale, bodyScale, smooth, fillGaps, PointTracker, circleRadius, findCircle, tipsFor, median, mean, PLATE_R};
})(self);

/*UI*/
// ---------- Lift screens (UX: Nora Sjöberg, visuals: Lea Novak, copy: Camille Laurent) ----------
(function (root) {
  'use strict';
  if (typeof document === 'undefined') return;
  const E = root.HopLiftEngine, LIFTS = E.LIFTS, {fin, vis, dist} = E.util; // the same small helpers as the engine (Oskar Berg)
  let C = null; // the app's shared parts (store, screens, pose model, video reader, saving)
  const $ = id => document.getElementById(id);
  const esc = x => String(x).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const f = (v, d = 2) => fin(v) ? v.toFixed(d) : '–';
  const ST = {lift: 'squat', view: 'side', file: null, src: null, W: 0, H: 0, i0: 0, i1: 0, first: null, athlete: null, bar: null, ends: null, plateR: null, R: null, cancel: false, rate: 0.5, rep: -1, busy: false};
  const MAX_S = 120; // longest set analysed in one go
  const COL = {cy: '#3ef2ff', mg: '#ff3ea5', li: '#c4ff3e', warn: '#ffcf3e', bad: '#ff5c5c', mute: '#9aa6c8', ink: '#e9f0ff'};

  const CSS = `
#lift{padding-block:22px}
#lift .lv{display:grid;gap:16px}
#lift h1{font-size:clamp(30px,6vw,46px)}#lift h1 em{font-style:normal;color:var(--cy)}
#lift .lhero{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:24px;align-items:start}
@media(max-width:760px){#lift .lhero{grid-template-columns:1fr}}
#lift .lpick{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
@media(max-width:560px){#lift .lpick{grid-template-columns:repeat(3,minmax(0,1fr))}}
#lift .lpick button{min-height:64px;display:grid;place-items:center;gap:2px;padding:6px;font-weight:600;font-size:14px;line-height:1.15}
#lift .lpick button svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#lift .lpick button[aria-pressed=true],#lift .lseg button[aria-pressed=true]{border-color:var(--cy);color:var(--cy);background:rgba(62,242,255,.1)}
#lift .lseg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}#lift .lseg button{line-height:1.15;padding:4px 6px}
#lift .lgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
#lift .lfield{display:grid;gap:4px}#lift .lfield label{font-weight:600;font-size:15px}
#lift .lfield input,#lift .lfield select{min-height:44px;font-size:16px;border-radius:10px;border:1px solid var(--line);background:#0a0f20;padding:0 12px;width:100%}
#lift .lnote{font-size:13px;color:var(--mute)}
#lift .lstage{position:relative;border-radius:14px;overflow:hidden;border:1px solid var(--line);background:#000}
#lift .lstage video,#lift .lstage canvas.lfr{display:block;width:100%;max-height:70vh;object-fit:contain}
#lift .lstage canvas.lov{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#lift .lctrl{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#lift .lctrl button[aria-pressed=true]{border-color:var(--cy);color:var(--cy)}
#lift .lctrl input[type=range]{flex:1;min-width:140px;accent-color:var(--cy);height:44px}
#lift .ltiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
#lift .ltile{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px}
#lift .ltile .k{font-size:13px;color:var(--mute)}#lift .ltile .v{font-family:"Chakra Petch",sans-serif;font-weight:700;font-size:26px;line-height:1.1}#lift .ltile .v small{font-size:13px;color:var(--mute);margin-left:3px}
#lift .ltile .s{font-size:12px;color:var(--mute)}
#lift .lreps{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scroll-snap-type:x mandatory}
#lift .lrep{flex:0 0 150px;scroll-snap-align:start;text-align:left;display:grid;gap:4px;padding:10px;border-radius:12px;min-height:0;align-content:start}
#lift .lrep[aria-pressed=true]{border-color:var(--cy);box-shadow:0 0 0 1px var(--cy) inset}
#lift .lrep b{font-family:"Chakra Petch",sans-serif;font-size:22px}#lift .lrep .k{font-size:12px;color:var(--mute)}
#lift .lheat{display:flex;height:14px;border-radius:4px;overflow:hidden}#lift .lheat i{flex:1}
#lift .lcards{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}
#lift .lchart{width:100%;height:190px;display:block}
#lift .ltips{display:grid;gap:10px}#lift .ltip{border-left:3px solid var(--cy);padding:2px 0 2px 12px}#lift .ltip b{display:block;font-family:"Chakra Petch",sans-serif;font-size:17px}
#lift .lconf{display:inline-flex;align-items:center;gap:6px;font-size:14px;padding:4px 10px;border-radius:999px;border:1px solid var(--line)}
#lift .lconf i{width:9px;height:9px;border-radius:50%}
#lift .lbig{font-family:"Chakra Petch",sans-serif;font-weight:700;font-size:clamp(40px,9vw,64px);line-height:1;color:var(--cy)}
#lift .lbig small{font-size:18px;color:var(--mute);margin-left:6px}
#lift .lhist{display:grid;gap:6px}#lift .lhist div{display:flex;justify-content:space-between;gap:10px;font-size:14px;border-top:1px solid var(--line);padding-top:6px}
#lift .lbar{height:12px;border-radius:6px;background:var(--panel);border:1px solid var(--line);overflow:hidden}#lift .lbar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--cy),var(--mg));transition:width .2s}
#lift .lfp{display:grid;grid-template-columns:minmax(0,300px) 1fr;gap:14px;align-items:start}@media(max-width:640px){#lift .lfp{grid-template-columns:1fr}}#lift .lrow2{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;font-size:15px}#lift .lrow2 span:nth-child(odd){color:var(--mute)}#lift .lbadges{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}#lift .lbadge{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:99px;border:1px solid #2a3356;color:#8a94b4;font-size:13px}#lift .lbadge svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#lift .lbadge.on{color:var(--li);border-color:var(--li)}#lift .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}#lift .lrate{display:flex;gap:6px;flex-wrap:wrap}#lift .lrate button{min-width:44px;min-height:44px;font-size:20px;padding:0 8px}#lift .lrate button[aria-pressed=true]{border-color:var(--cy);color:var(--cy)}#lift .lhoptic{width:150px;height:150px;flex:none}#lift .lrow2 span:nth-child(even){font-family:"Chakra Petch",sans-serif;font-weight:600;text-align:right}
#lift details summary{cursor:pointer;color:var(--cy)}
`;
  const ICON = {
    squat: '<svg viewBox="0 0 24 24"><path d="M3 7h18M5 5v4M19 5v4"/><circle cx="12" cy="4" r="1.6"/><path d="M12 7v5l-4 3 2 5M12 12l4 3-2 5"/></svg>',
    bench: '<svg viewBox="0 0 24 24"><path d="M3 9h18M5 7v4M19 7v4"/><path d="M8 9v4M16 9v4M4 16h16M7 16v3M17 16v3"/></svg>',
    deadlift: '<svg viewBox="0 0 24 24"><circle cx="12" cy="4" r="1.6"/><path d="M12 6v6M12 8l-4 5M12 8l4 5M12 12l-2 7M12 12l2 7M3 14h18M5 12v4M19 12v4"/></svg>',
    snatch: '<svg viewBox="0 0 24 24"><path d="M2 4h20M4 2v4M20 2v4M7 4l3 5M17 4l-3 5"/><circle cx="12" cy="10" r="1.6"/><path d="M12 12v4l-4 5M12 16l4 5"/></svg>',
    cj: '<svg viewBox="0 0 24 24"><path d="M2 5h20M4 3v4M20 3v4M8 5l2 4M16 5l-2 4"/><circle cx="12" cy="8.5" r="1.4"/><path d="M12 10v5l-5 6M12 15l5 6"/></svg>',
  };

  /* ---------- Saved settings and history (numbers only, on this device) ---------- */
  const LS = {
    get() { const d = C.store.get(); const l = d.lift && typeof d.lift === 'object' ? d.lift : {}; l.max = l.max && typeof l.max === 'object' ? l.max : {}; l.hist = Array.isArray(l.hist) ? l.hist : []; return l; },
    set(l) { const d = C.store.get(); d.lift = l; return C.store.set(d); },
  };

  /* ---------- Home ---------- */
  function homeHtml() {
    const d = C.store.get(), l = LS.get();
    return `<div class="lv" id="lHome">
  <div class="lhero"><div class="lv" style="gap:12px">
    <div style="display:flex;align-items:center;gap:8px;justify-content:space-between"><h1>See the physics of <em>every rep</em></h1><canvas class="lhoptic" id="lHoptic" width="300" height="300" aria-hidden="true"></canvas></div>
    <p class="small" style="margin:0">Film a set, and Hoptics follows the bar and your body: speed of every rep, where you slow down, depth, bar path, force and power, left against right, and how close you are to your max.</p>
    <div><div class="lnote" style="margin-bottom:6px">Your lift</div><div class="lpick" role="group" aria-label="Lift">${Object.entries(LIFTS).map(([k, L]) => `<button type="button" data-lift="${k}" aria-pressed="${k === ST.lift}">${ICON[k]}${esc(L.name)}</button>`).join('')}</div></div>
    <div><div class="lnote" style="margin-bottom:6px">Camera</div><div class="lseg" role="group" aria-label="Camera view"><button type="button" data-view="side" aria-pressed="${ST.view === 'side'}">From the side</button><button type="button" data-view="angled" aria-pressed="${ST.view === 'angled'}">At an angle (45°)</button><button type="button" data-view="front" aria-pressed="${ST.view === 'front'}">From the front or back</button></div>
      <p class="lnote" id="lViewTxt" style="margin:6px 0 0"></p></div>
    <div class="lgrid">
      <div class="lfield"><label for="lLoad">Weight on the bar (kg)</label><input id="lLoad" type="number" inputmode="decimal" min="1" max="500" step="0.5" placeholder="e.g. 100"></div>
      <div class="lfield"><label for="lMax">Your best single (kg)</label><input id="lMax" type="number" inputmode="decimal" min="1" max="500" step="0.5" placeholder="estimate is fine"></div>
      <div class="lfield"><label for="lBody">Body weight (kg)</label><input id="lBody" type="number" inputmode="decimal" min="25" max="250" value="${esc(d.mass || '')}" placeholder="e.g. 80"></div>
      <div class="lfield"><label for="lHeight">Height in shoes (cm)</label><input id="lHeight" type="number" inputmode="decimal" min="120" max="230" value="${esc(d.height || '')}" placeholder="e.g. 180"></div>
      <div class="lfield"><label for="lReps">Reps in this set</label><input id="lReps" type="number" inputmode="numeric" min="1" max="30" step="1" placeholder="optional"></div>
      <div class="lfield"><label for="lPlates">Plates on the bar</label><select id="lPlates"><option value="full">Full-size (45 cm)</option><option value="small">Smaller, or not sure</option><option value="none">No plates (empty bar)</option></select></div>
    </div>
    <div class="row"><label class="btn go" for="lFile">Choose a video</label><input id="lFile" type="file" accept="video/*" class="hidden"></div>
    <p class="small lsafe">Near-max sets need spotters or safety bars. Hoptics estimates; it does not judge whether a lift is safe.</p>
    <p id="lErr" class="err" role="alert" style="margin:0"></p>
    <details class="guide"><summary>How to film a set</summary><ul id="lGuide"></ul></details>
  </div>
  <div class="lv" style="gap:10px">
    <div class="panel"><h2 class="hud" style="font-size:18px">What you get</h2>
      <div class="lrow2"><span>Every rep</span><span>speed, height, time</span><span>Sticking point</span><span>where you slow down</span><span>Bar path</span><span>straight or drifting</span><span>Depth and angles</span><span>hip vs knee, torso</span><span>Force and power</span><span>on the bar</span><span>Left vs right</span><span>from the front</span><span>Effort</span><span>% of max, reps left</span></div></div>
    <div class="panel${l.hist.length ? '' : ' hidden'}" id="lRecBox"><h2 class="hud" style="font-size:18px">Your records</h2><div class="lhist" id="lRec"></div><div class="lbadges" id="lBadges"></div></div>
    <div class="panel${l.hist.length ? '' : ' hidden'}" id="lHistBox"><h2 class="hud" style="font-size:18px">Your recent sets</h2><div class="lhist" id="lHist"></div></div>
  </div></div>
</div>
<div class="lv hidden" id="lMark">
  <div class="row hdr" style="justify-content:space-between"><h2 id="lMarkH">Mark the bar</h2><button id="lMarkBack">Back</button></div>
  <p class="small" id="lMarkTxt" style="margin:0"></p>
  <div class="lstage"><canvas class="lfr" id="lFrame"></canvas><canvas class="lov" id="lFrameOv" aria-label="First frame: tap to mark the bar"></canvas></div>
  <div class="row"><button id="lPerson">Wrong person? Tap them</button><button id="lAuto">Find the bar again</button></div>
  <div class="panel"><h3 class="hud" style="font-size:16px">Part of the video to analyse</h3>
    <div class="lctrl"><span class="lnote" style="width:44px">Start</span><input type="range" id="lT0" min="0" max="1" step="0.01" value="0" aria-label="Start"><span id="lT0v" class="lnote" style="width:56px">0.0 s</span></div>
    <div class="lctrl"><span class="lnote" style="width:44px">End</span><input type="range" id="lT1" min="0" max="1" step="0.01" value="1" aria-label="End"><span id="lT1v" class="lnote" style="width:56px"></span></div>
    <p class="lnote" id="lTrimTxt" style="margin:0"></p></div>
  <div class="row"><button class="go" id="lGo">Analyse the set</button></div>
  <p id="lMarkErr" class="err" role="alert" style="margin:0"></p>
</div>
<div class="lv hidden" id="lProc">
  <h2>Measuring your set</h2>
  <div class="lbar"><i id="lProcBar"></i></div>
  <p class="small" id="lProcTxt" style="margin:0">Starting…</p>
  <div class="lstage" style="max-width:520px"><canvas class="lfr" id="lProcCv"></canvas></div>
  <div class="row"><button id="lCancel">Stop</button></div>
</div>
<div class="lv hidden" id="lRes"></div>`;
  }
  function guideFor() {
    const side = ST.view === 'side', L = LIFTS[ST.lift];
    return [
      'Phone completely still: on a tripod, a bench or a plate stack',
      side ? 'Exactly side-on, level with the bar at its middle height, so the near plate is a round circle' : ST.view === 'angled' ? 'About halfway between side-on and straight in front, level with the bar, with the plate nearest the camera fully in view' : 'Straight in front of (or behind) you, at about hip height, centred on the bar',
      'Your whole body and both ends of the bar in the picture the whole time, with a little space above for the top of the lift',
      L.kind === 'oly' ? '60 fps or more: the bar moves fast in the second pull' : '30 fps is enough; 60 fps is sharper',
      L.kind === 'oly' || ST.lift === 'deadlift' ? 'Start filming a moment before the first rep and stop after the last' : 'Start filming before you take the bar out of the rack (and keep it in when you trim): the still bar gives Hoptics the plate size it measures with',
      'Only you in the middle of the picture: Hoptics measures the person with the bar in the centre',
    ].map(x => `<li>${esc(x)}</li>`).join('');
  }
  function viewText() { return ST.view === 'side' ? 'Side view measures speed, sticking point, bar path, depth and angles.' : ST.view === 'angled' ? 'At about 45° between side and front: speed, sticking point, depth and angles (lean and bar path corrected for the angle). The plate nearest the camera must be fully in view.' : 'Front or back view measures left against right: bar tilt, hip shift and knees. Speed is measured too.'; }
  function renderHist() {
    const l = LS.get(), box = $('lHistBox'); if (!box) return;
    box.classList.toggle('hidden', !l.hist.length); renderRecords(l);
    $('lHist').innerHTML = l.hist.slice(-6).reverse().map(h => `<div><span>${esc(h.d)} · ${esc((LIFTS[h.lift] || {}).name || h.lift)}${fin(h.load) ? ' · ' + f(h.load, h.load % 1 ? 1 : 0) + ' kg' : ''}</span><span>${h.reps} rep${h.reps === 1 ? '' : 's'} · ${f(h.best)} m/s</span></div>`).join('');
  }
  // Records (Mateo Ruiz): per lift, the heaviest set, the best estimated max and the fastest rep, all from your own history
  function renderRecords(l) {
    const box = $('lRecBox'); if (!box) return; box.classList.toggle('hidden', !l.hist.length);
    const rows = Object.keys(LIFTS).map(k => { const h = l.hist.filter(x => x.lift === k); if (!h.length) return '';
      const heavy = h.filter(x => fin(x.load)).sort((a, b) => b.load - a.load || b.reps - a.reps)[0], est = Math.max(...h.map(x => x.est).filter(fin), -1), fast = Math.max(...h.map(x => x.best).filter(fin));
      return `<div><span>${esc(LIFTS[k].name)}</span><span>${heavy ? `${f(heavy.load, heavy.load % 1 ? 1 : 0)} kg × ${heavy.reps}` : '–'}${est > 0 ? ` · max ≈${est} kg` : ''} · fastest ${f(fast)} m/s</span></div>`; }).join('');
    $('lRec').innerHTML = rows;
    const got = (C.store.get().badges || {}), mine = (C.BADGES || []).filter(B => ['lift1', 'lift10', 'allfive', 'bw1', 'bw2', 'grind', 'pr'].includes(B.id));
    $('lBadges').innerHTML = mine.map(B => `<span class="lbadge${got[B.id] ? ' on' : ''}" title="${esc(B.how)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${B.icon}"/></svg>${esc(B.name)}<span class="sr">${got[B.id] ? ': earned' : ': not yet. ' + esc(B.how)}</span></span>`).join('');
  }
  // Hoptic with a bar (Tove Lindahl): the mascot squats a loaded bar on the lifting home, drawn with the jump
  // character's own art (characters.js, which loads with the jump code). Still when the phone asks for less motion.
  let hopRaf = 0;
  function hopticBar() {
    const cv = $('lHoptic'); if (!cv || !self.HopChars) return; cancelAnimationFrame(hopRaf);
    const x = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now();
    const frame = now => {
      if (!document.body.contains(cv)) return;
      const t = (now - t0) / 1000, d = still ? 0.15 : (1 - Math.cos(t * 1.6)) / 2 * 0.9; // 0 = standing, 1 = deep
      const dy = 52 * d, kx = 14 * d, hx = 7 * d, P = (x0, y0) => [x0, y0];
      const J = {head: P(150, 62 + dy), neck: P(150, 82 + dy), shL: P(127, 90 + dy), shR: P(173, 90 + dy), elL: P(112, 110 + dy), elR: P(188, 110 + dy), wrL: P(108, 86 + dy), wrR: P(192, 86 + dy),
        hipL: P(137 - hx, 160 + dy), hipR: P(163 + hx, 160 + dy), knL: P(133 - kx, 214 + dy * 0.25), knR: P(167 + kx, 214 + dy * 0.25), anL: P(131, 262), anR: P(169, 262), toL: P(123, 271), toR: P(177, 271)};
      x.clearRect(0, 0, 300, 300);
      const by = 84 + dy; // the bar across the shoulders, plates either side
      x.lineCap = 'round'; x.strokeStyle = '#c9d2e8'; x.lineWidth = 6; x.beginPath(); x.moveTo(36, by); x.lineTo(264, by); x.stroke();
      for (const px of [52, 66, 234, 248]) { x.fillStyle = '#141a33'; x.strokeStyle = '#3ef2ff'; x.lineWidth = 2.5; x.beginPath(); x.roundRect(px - 6, by - 42, 12, 84, 4); x.fill(); x.stroke(); }
      HopChars.drawFigure(x, J, 'hoptic', {t, W: 300, yaw: 0, near: 'L', floorY: 271, grounded: true, airborne: false, landing: false, vx: 0, est: false, hv: [0, 0]});
      if (!still) hopRaf = requestAnimationFrame(frame);
    };
    hopRaf = requestAnimationFrame(frame);
  }
  function syncHome() {
    for (const b of document.querySelectorAll('#lHome [data-lift]')) b.setAttribute('aria-pressed', b.dataset.lift === ST.lift);
    for (const b of document.querySelectorAll('#lHome [data-view]')) b.setAttribute('aria-pressed', b.dataset.view === ST.view);
    const l = LS.get(); $('lMax').value = l.max[ST.lift] || ''; $('lLoad').value = (l.load && l.load[ST.lift]) || '';
    $('lPlates').value = (l.plates && l.plates[ST.lift]) || LIFTS[ST.lift].plates;
    $('lViewTxt').textContent = viewText(); $('lGuide').innerHTML = guideFor();
  }
  function saveInputs() {
    const l = LS.get(), num = id => { const v = parseFloat($(id).value); return fin(v) && v > 0 ? v : null; };
    l.load = l.load || {}; l.plates = l.plates || {};
    const mx = num('lMax'), ld = num('lLoad'); if (mx) l.max[ST.lift] = mx; else delete l.max[ST.lift]; if (ld) l.load[ST.lift] = ld; else delete l.load[ST.lift];
    l.plates[ST.lift] = $('lPlates').value; l.lastLift = ST.lift; l.view = ST.view; LS.set(l);
    const d = C.store.get(), h = num('lHeight'), m = num('lBody'); if (h) d.height = h; if (m) d.mass = m; d.lift = l; C.store.set(d);
    if (h && $('height')) $('height').value = h; if (m && $('mass')) $('mass').value = m;
  }
  function sub(id) { for (const v of ['lHome', 'lMark', 'lProc', 'lRes']) $(v).classList.toggle('hidden', v !== id); window.scrollTo(0, 0); if (id !== 'lHome' && C && C.stepIn) C.stepIn(); }

  function mount(core) {
    C = core;
    if (!$('liftCss')) { const st = document.createElement('style'); st.id = 'liftCss'; st.textContent = CSS; document.head.appendChild(st); }
    const l = LS.get(); if (l.lastLift && LIFTS[l.lastLift]) ST.lift = l.lastLift; if (['front', 'side', 'angled'].includes(l.view)) ST.view = l.view;
    $('lift').innerHTML = homeHtml();
    syncHome(); renderHist();
    $('lHome').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.lift) { saveInputs(); ST.lift = b.dataset.lift; syncHome(); saveInputs(); }
      if (b.dataset.view) { ST.view = b.dataset.view; syncHome(); saveInputs(); }
    });
    for (const id of ['lLoad', 'lMax', 'lBody', 'lHeight', 'lPlates']) $(id).addEventListener('change', saveInputs);
    $('lFile').addEventListener('change', e => { const file = e.target.files[0]; e.target.value = ''; if (file) open(file); });
    $('lMarkBack').addEventListener('click', () => { sub('lHome'); });
    $('lCancel').addEventListener('click', () => { ST.cancel = true; $('lProcTxt').textContent = 'Stopping…'; });
    $('lGo').addEventListener('click', start);
    $('lAuto').addEventListener('click', () => autoBar().then(drawMark));
    $('lPerson').addEventListener('click', () => { ST.pickPerson = !ST.pickPerson; $('lPerson').setAttribute('aria-pressed', ST.pickPerson); $('lMarkTxt').textContent = ST.pickPerson ? 'Tap the person to measure.' : markText(); });
    $('lFrameOv').addEventListener('pointerdown', tapMark);
    let tm = 0; const trim = which => { clearTimeout(tm); const a = +$('lT0').value, b = +$('lT1').value; if (which === 0 && a > b - 1) $('lT0').value = Math.max(0, b - 1); if (which === 1 && b < a + 1) $('lT1').value = Math.min(+$('lT1').max, a + 1); trimText(); if (which === 0) tm = setTimeout(() => reframe(), 250); };
    $('lT0').addEventListener('input', () => trim(0)); $('lT1').addEventListener('input', () => trim(1));
  }
  function home() { if (!$('lHome')) return; syncHome(); renderHist(); sub('lHome'); C.show('lift'); if (C.jumpReady) setTimeout(() => C.jumpReady().then(hopticBar, () => {}), 2600); } // after the app's own background load starts

  /* ---------- Open a video, first frame, find the person and the bar ---------- */
  async function open(file) {
    $('lErr').textContent = ''; saveInputs();
    const l = LS.get(), d = C.store.get();
    if (!(d.height > 100)) { $('lErr').textContent = 'Enter your height first: it sets the real-world scale.'; $('lHeight').focus(); return; }
    if (ST.busy) return; ST.busy = true;
    try {
      $('lErr').textContent = 'Reading the video…';
      await C.probeVideo(file);
      const src = await C.AirVideo.VideoSource.open(file);
      if (src.fps < 24) throw new Error(`This video is ${Math.round(src.fps)} fps. Lifts need at least 25 fps (30 or 60 is best).`);
      await src.ready(); // reads the first picture for real, the quickest way this browser can
      const play = await C.AirVideo.playable(src, p => { $('lErr').textContent = `Making a copy to watch here… ${Math.round(p * 100)}%`; });
      const sc = Math.min(1, 1280 / Math.max(src.width, src.height));
      Object.assign(ST, {file, play, src, W: Math.round(src.width * sc), H: Math.round(src.height * sc), R: null, bar: null, ends: null, athlete: null, plateR: null, pickPerson: false});
      const dur = src.duration; $('lT0').max = $('lT1').max = dur.toFixed(2); $('lT0').value = 0; $('lT1').value = Math.min(dur, MAX_S).toFixed(2);
      trimText(); $('lErr').textContent = '';
      $('lMarkH').textContent = ST.view !== 'front' ? 'Mark the end of the bar' : 'Mark both ends of the bar';
      $('lGo').disabled = true; sub('lMark'); C.show('lift');
      await reframe();
    } catch (e) { $('lErr').textContent = e.message || String(e); sub('lHome'); }
    finally { ST.busy = false; }
  }
  function trimText() {
    const a = +$('lT0').value, b = +$('lT1').value; $('lT0v').textContent = a.toFixed(1) + ' s'; $('lT1v').textContent = b.toFixed(1) + ' s';
    $('lTrimTxt').textContent = b - a > MAX_S ? `That is ${(b - a).toFixed(0)} s. Hoptics measures up to ${MAX_S} s at a time: move the end in.` : `${(b - a).toFixed(1)} s will be measured.`;
    $('lGo').disabled = b - a > MAX_S || b - a < 1 || !!ST.reframing;
  }
  async function frameAt(index) {
    const c = document.createElement('canvas'); c.width = ST.W; c.height = ST.H; const x = c.getContext('2d');
    for await (const {frame} of ST.src.frames(index, index)) { ST.src.draw(x, frame, ST.W, ST.H); frame.close(); }
    return c;
  }
  const grayOf = (c, gw) => { const gh = Math.round(gw * c.height / c.width), g = document.createElement('canvas'); g.width = gw; g.height = gh; const x = g.getContext('2d', {willReadFrequently: true}); x.drawImage(c, 0, 0, gw, gh); const d = x.getImageData(0, 0, gw, gh).data, out = new Uint8Array(gw * gh); for (let i = 0, j = 0; j < out.length; i += 4, j++) out[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; return {g: out, w: gw, h: gh, k: gw / c.width}; };
  async function reframe() {
    const t0 = +$('lT0').value, go = $('lGo'); if (go) go.disabled = true; ST.reframing = (ST.reframing || 0) + 1;
    try { await reframe1(t0); } finally { if (!--ST.reframing && go) go.disabled = !ST.athlete || !(ST.bar || ST.ends) || +$('lT1').value - +$('lT0').value > MAX_S; }
  }
  async function reframe1(t0) {
    ST.i0 = ST.src.indexAt(ST.src.t0 + t0 * 1e6);
    const c = await frameAt(ST.i0); ST.first = c;
    const fr = $('lFrame'); fr.width = ST.W; fr.height = ST.H; fr.getContext('2d').drawImage(c, 0, 0);
    if (C.PW && !C.PW.sample) C.setSample(c);
    $('lMarkTxt').textContent = 'Looking for you and the bar…';
    try { await findPerson(c, null); } catch (e) { $('lMarkErr').textContent = e.message || String(e); }
    await autoBar(); drawMark();
  }
  const KEYS = [11, 12, 23, 24, 25, 26, 27, 28];
  function boxOf(lm) { const pts = lm.filter((p, i) => p && (p[2] ?? 1) > 0.3 && i !== 17 && i !== 18 && i !== 21 && i !== 22); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return {x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s: Math.max(x1 - x0, y1 - y0)}; }
  // The person to measure: the one nearest the tap, or the one in the middle of the picture (Ahmed Karimi's rule)
  async function findPerson(c, at) {
    const W = ST.W, H = ST.H, m = Math.min(W, H), cx = at ? at[0] : W / 2, cy = at ? at[1] : H / 2, cands = [];
    for (const s of [0.95, 0.7, 0.5]) cands.push({x: cx - m * s / 2, y: cy - m * s / 2, w: m * s});
    if (!at) for (const s of [0.6]) for (let y = 0; y < H; y += m * s * 0.5) for (let x = 0; x < W; x += m * s * 0.5) cands.push({x, y, w: m * s});
    let best = null;
    for (const r of cands) { const d = await C.detect(c, r, 0, true); if (!d || d.score < 0.45) continue; const b = boxOf(d.lm), dd = Math.hypot(b.cx - cx, b.cy - cy) / m - d.score * 0.3; if (!best || dd < best.dd) best = {lm: d.lm, dd}; if (at && best) break; }
    ST.athlete = best ? best.lm : null;
    if (!ST.athlete) throw new Error('No one was found in this frame. Move the start to a moment where you are in full view, or tap yourself with "Wrong person?".');
  }
  function mppGuess() { const lm = ST.athlete, h = C.store.get().height / 100; if (!lm || !(h > 1)) return null; const b = boxOf(lm); return h / Math.max(40, (b.y1 - b.y0) / 0.93); }
  async function autoBar() {
    ST.bar = null; ST.ends = null; ST.plateR = null; ST.mppPl = null; const lm = ST.athlete; if (!lm) return;
    const G = grayOf(ST.first, Math.min(640, ST.W)), k = G.k, mpp = mppGuess() || 0.004, b = boxOf(lm);
    if (ST.view === 'angled') {
      // at an angle the plate nearest the camera is an upright oval, 45 cm tall: the biggest plate found along the bar
      const near = ST.lift === 'squat' ? (lm[11][2] > lm[12][2] ? lm[11] : lm[12]) : (lm[15][2] > lm[16][2] ? lm[15] : lm[16]), hh = E.PLATE_R / mpp * k;
      const x = document.createElement('canvas'); x.width = G.w; x.height = G.h; const xc = x.getContext('2d', {willReadFrequently: true}); xc.drawImage(ST.first, 0, 0, G.w, G.h); const rgba = xc.getImageData(0, 0, G.w, G.h).data;
      let best = null; for (let dx = -1.0; dx <= 1.0; dx += 0.12) { const p = E.plateFind(rgba, G.w, G.h, near[0] * k + dx / mpp * k, near[1] * k, hh, 0.35); if (p && (!best || p.half > best.half)) best = p; }
      if (best) { const ex = E.edgeExtent(G.g, G.w, G.h, best.x, best.c, best.half * 0.85, best.half * 1.25); if (ex && Math.abs(ex.c - best.c) < best.half * 0.15) { best.c = ex.c; best.half = ex.half; } ST.bar = [best.x / k, best.c / k]; ST.plateR = best.half / k; } else ST.bar = [near[0], near[1]];
    } else if (ST.view === 'side') {
      // a plate seen side-on is a circle near the hands or shoulders
      const rpx = E.PLATE_R / mpp * k, plates = $('lPlates') ? $('lPlates').value : 'full';
      const box = {x: (b.x0 - b.s * 0.45) * k, y: (b.y0 - b.s * 0.25) * k, w: (b.x1 - b.x0 + b.s * 0.9) * k, h: (b.y1 - b.y0 + b.s * 0.35) * k};
      const near = ST.lift === 'squat' ? (lm[11][2] > lm[12][2] ? lm[11] : lm[12]) : (lm[15][2] > lm[16][2] ? lm[15] : lm[16]);
      if (plates === 'none') { // empty bar: the shiny end of the bar near the shoulders (squat) or the hands
        const cv2 = document.createElement('canvas'); cv2.width = G.w; cv2.height = G.h; const c2 = cv2.getContext('2d', {willReadFrequently: true}); c2.drawImage(ST.first, 0, 0, G.w, G.h);
        const sp = E.spotFind(G.g, G.w, G.h, near[0] * k, near[1] * k, 0.15 / mpp * k, 0.02 / mpp * k, c2.getImageData(0, 0, G.w, G.h).data); ST.bar = sp ? [sp.x / k, sp.y / k] : [near[0], near[1]];
        if (sp) { const r0 = 0.025 / mpp * k, c = E.circleRadius(G.g, G.w, G.h, sp.x, sp.y, r0 * 0.6, r0 * 1.6); if (c.ring > 0.6 && Math.hypot(c.cx - sp.x, c.cy - sp.y) < r0) ST.bar = [c.cx / k, c.cy / k]; } // centre of the round end, not its bright rim
      } else {
        const c = E.findCircle(G.g, G.w, G.h, box, plates === 'full' ? rpx * 0.7 : rpx * 0.3, rpx * 1.25);
        if (c && c.ring > 0.6) { ST.bar = [c.x / k, c.y / k]; ST.plateR = c.r / k; }
        else ST.bar = [near[0], near[1]];
      }
    } else {
      // squat: the bar lies across the shoulders, which the pose model finds far more reliably than hands hidden behind the head
      const sq = ST.lift === 'squat' && vis(lm, 11) > 0.5 && vis(lm, 12) > 0.5, L = sq ? [lm[11][0], lm[11][1] - 0.04 / mpp] : lm[15], R = sq ? [lm[12][0], lm[12][1] - 0.04 / mpp] : lm[16], mx = (L[0] + R[0]) / 2, my = (L[1] + R[1]) / 2, dx = L[0] - R[0], dy = L[1] - R[1], len = Math.hypot(dx, dy) || 1, empty = $('lPlates').value === 'none', half = empty ? len / 2 + 0.2 / mpp : 0.8 / mpp;
      ST.ends = [[mx + dx / len * half, my + dy / len * half], [mx - dx / len * half, my - dy / len * half]].map(p => [Math.max(4, Math.min(ST.W - 4, p[0])), Math.max(4, Math.min(ST.H - 4, p[1]))]);
      // snap each ring onto its plate (the colour strip 45 cm tall) when one is clearly there
      const x = document.createElement('canvas'); x.width = G.w; x.height = G.h; const xc = x.getContext('2d', {willReadFrequently: true}); xc.drawImage(ST.first, 0, 0, G.w, G.h); const rgba = xc.getImageData(0, 0, G.w, G.h).data, hh = E.PLATE_R / mpp * k;
      if (empty) ST.ends = ST.ends.map(p => { const y = E.barLineFind(G.g, G.w, G.h, p[0] * k, p[1] * k, 0.12 / mpp * k, 0.014 / mpp * k); return y != null ? [p[0], y / k] : p; }); // just outside each hand, on the bar
      else { const full = $('lPlates').value === 'full', fits = f => f && (!full || Math.abs(Math.log(f.half / hh)) < Math.log(1.6));
        // full plates: find the left-right pair by the bar's own geometry first (no size guess needed), on a half-size picture
        if (full) { const k2 = k / 2, w2 = Math.round(G.w / 2), h2 = Math.round(G.h / 2), x2 = document.createElement('canvas'); x2.width = w2; x2.height = h2; const c2 = x2.getContext('2d', {willReadFrequently: true}); c2.drawImage(ST.first, 0, 0, w2, h2);
          const P = E.platePair(c2.getImageData(0, 0, w2, h2).data, w2, h2, mx * k2, my * k2, dx / len, dy / len, E.PLATE_R / mpp * k2);
          if (P) { ST.ends = [[P.A.x / k2, P.A.c / k2], [P.B.x / k2, P.B.c / k2]]; ST.mppPl = E.PLATE_R / (P.half / k2); return; } }
        ST.ends = ST.ends.map(p => { let f2 = E.plateFind(rgba, G.w, G.h, p[0] * k, p[1] * k, hh, 1.2); if (!fits(f2)) { f2 = null; for (const d of [-0.25, 0.25, -0.45, 0.45]) { const g2 = E.plateFind(rgba, G.w, G.h, p[0] * k + d / mpp * k, p[1] * k, hh, 1.2); if (fits(g2)) { f2 = g2; break; } } } return f2 ? [f2.x / k, f2.c / k] : p; }); }
    }
  }
  const markText = () => ST.view !== 'front' ? ($('lPlates').value === 'none' ? 'The ring shows where Hoptics thinks the end of the bar is. Tap the shiny end of the bar if it is wrong.' : 'The ring shows where Hoptics thinks the end of the bar is. Tap the middle of the plate (the end of the bar) if it is wrong.') : 'The two rings should sit on the ends of the bar. Tap near a ring to move it to where you tap.';
  function ovMap() { const ov = $('lFrameOv'), r = ov.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); ov.width = Math.round(r.width * dpr); ov.height = Math.round(r.height * dpr); const k = Math.min(ov.width / ST.W, ov.height / ST.H), ox = (ov.width - ST.W * k) / 2, oy = (ov.height - ST.H * k) / 2; return {ov, k, ox, oy, dpr, to: p => [ox + p[0] * k, oy + p[1] * k], from: (cx, cy) => [((cx - r.left) * dpr - ox) / k, ((cy - r.top) * dpr - oy) / k]}; }
  function drawMark() {
    const M = ovMap(), x = M.ov.getContext('2d'); x.clearRect(0, 0, M.ov.width, M.ov.height);
    if (ST.athlete) drawBones(x, ST.athlete, M.to, 'rgba(196,255,62,.85)', 3 * M.dpr);
    const ring = (p, r) => { const [a, b] = M.to(p); x.lineWidth = 3 * M.dpr; x.strokeStyle = COL.cy; x.shadowColor = COL.cy; x.shadowBlur = 10; x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); x.shadowBlur = 0; x.beginPath(); x.arc(a, b, 3 * M.dpr, 0, 7); x.fillStyle = COL.cy; x.fill(); };
    if (ST.bar) ring(ST.bar, Math.max(14 * M.dpr, (ST.plateR || 0) * M.k));
    if (ST.ends) for (const p of ST.ends) ring(p, 16 * M.dpr);
    $('lMarkTxt').textContent = ST.athlete ? markText() : 'No one found yet.';
    $('lGo').disabled = !ST.athlete || !(ST.bar || ST.ends) || +$('lT1').value - +$('lT0').value > MAX_S || !!ST.reframing;
  }
  async function tapMark(e) {
    const M = ovMap(), p = M.from(e.clientX, e.clientY); if (!ST.first) return;
    if (ST.pickPerson) { ST.pickPerson = false; $('lPerson').setAttribute('aria-pressed', 'false'); try { await findPerson(ST.first, p); await autoBar(); } catch (err) { $('lMarkErr').textContent = err.message; } drawMark(); return; }
    if (ST.view !== 'front') { ST.bar = p; const G = grayOf(ST.first, Math.min(640, ST.W)), mpp = mppGuess() || 0.004, rpx = E.PLATE_R / mpp * G.k, c = E.circleRadius(G.g, G.w, G.h, p[0] * G.k, p[1] * G.k, rpx * 0.3, rpx * 1.3); ST.plateR = c.ring > 0.45 ? c.r / G.k : null; if (ST.plateR) ST.bar = [c.cx / G.k, c.cy / G.k]; }
    else { if (!ST.ends) ST.ends = [p, p]; const i = Math.hypot(ST.ends[0][0] - p[0], ST.ends[0][1] - p[1]) <= Math.hypot(ST.ends[1][0] - p[0], ST.ends[1][1] - p[1]) ? 0 : 1; ST.ends[i] = p; }
    drawMark();
  }
  const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
  function drawBones(x, lm, to, col, lw) { x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); for (const [a, b] of BONES) { if (!lm[a] || !lm[b] || (lm[a][2] ?? 1) < 0.3 || (lm[b][2] ?? 1) < 0.3) continue; const p = to(lm[a]), q = to(lm[b]); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); } x.stroke(); }

  /* ---------- Measuring: every frame, the bar tracker and the pose model ---------- */
  async function start() {
    if (ST.busy || ST.reframing) return; saveInputs(); $('lMarkErr').textContent = '';
    if (!ST.athlete || !(ST.bar || ST.ends)) { $('lMarkErr').textContent = 'Mark the bar first: tap the end of the bar in the picture.'; return; }
    const d = C.store.get(), l = LS.get(), num = id => { const v = parseFloat($(id).value); return fin(v) && v > 0 ? v : null; };
    const opts = {lift: ST.lift, view: ST.view, repsWanted: num('lReps'), loadKg: num('lLoad'), oneRM: num('lMax'), bodyKg: num('lBody'), heightM: (num('lHeight') || d.height) / 100, plates: $('lPlates').value};
    const t1 = +$('lT1').value; ST.i1 = Math.min(ST.src.pres.length - 1, ST.src.indexAt(ST.src.t0 + t1 * 1e6));
    ST.busy = true; ST.cancel = false; sub('lProc'); const tStart = performance.now();
    try { const inp = await measure(opts); if (ST.cancel) { sub('lMark'); return; } $('lProcTxt').textContent = 'Working out the numbers…'; await new Promise(r => setTimeout(r, 20));
      const R = E.analyse(inp); R.t0 = inp.t[0]; R.took = (performance.now() - tStart) / 1000; R.clipS = inp.t[inp.t.length - 1] - inp.t[0]; ST.R = R; record(R); showResults(R);
    } catch (e) { sub('lMark'); $('lMarkErr').textContent = e.message || String(e); }
    finally { ST.busy = false; }
  }
  async function measure(o) { AirVideo.awake(true); try { return await measureSet(o); } finally { AirVideo.awake(false); } } // the screen stays on while it works
  async function measureSet(o) {
    const src = ST.src, fps = src.fps, n = ST.i1 - ST.i0 + 1, W = ST.W, H = ST.H, side = ST.view !== 'front', angled = ST.view === 'angled', L = LIFTS[o.lift];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d');
    const gw = Math.min(640, W), gh = Math.round(gw * H / W), k = gw / W, gc = document.createElement('canvas'); gc.width = gw; gc.height = gh; const gx = gc.getContext('2d', {willReadFrequently: true});
    const pv = $('lProcCv'); pv.width = Math.round(480 * W / Math.max(W, H)); pv.height = Math.round(480 * H / Math.max(W, H)); const px = pv.getContext('2d');
    const mpp0 = ST.mppPl || mppGuess() || 0.004, maxStep = Math.ceil(3.0 / fps / mpp0 * k * 1.4) + 4; // fastest bar about 3 m/s
    const empty = o.plates === 'none', rT = Math.round(empty ? Math.max(4, 0.03 / mpp0 * k) : Math.max(6, Math.min(22, ST.plateR ? ST.plateR * k * 0.45 : 0.06 / mpp0 * k)));
    const poseEvery = fps > 40 ? 2 : 1, out = {t: [], bar: [], barOk: [], ends: [], lm: [], radii: [], attached: [], cam: []};
    let rgba = null; const toGray = () => { gx.drawImage(cv, 0, 0, gw, gh); const dd = gx.getImageData(0, 0, gw, gh).data, g = new Uint8Array(gw * gh); rgba = dd; for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (dd[i] * 77 + dd[i + 1] * 150 + dd[i + 2] * 29) >> 8; return g; };
    const med = a => E.median(a), pctl = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b[Math.round(p * (b.length - 1))]; };
    // the anchor: where the bar sits on this lifter (Jonas Ekberg): on the shoulders for a squat, in the hands otherwise
    const anchorOf = l => { if (!l) return null; const [a, b] = o.lift === 'squat' ? [11, 12] : [15, 16];
      if (side) { const j = vis(l, a) >= vis(l, b) ? a : b; return vis(l, j) > 0.3 ? [l[j][0], l[j][1]] : null; }
      return vis(l, a) > 0.3 && vis(l, b) > 0.3 ? [(l[a][0] + l[b][0]) / 2, (l[a][1] + l[b][1]) / 2] : null; };
    const torso = l => { const s1 = [(l[11][0] + l[12][0]) / 2, (l[11][1] + l[12][1]) / 2], h1 = [(l[23][0] + l[24][0]) / 2, (l[23][1] + l[24][1]) / 2]; return Math.max(20, dist(s1, h1)); };

    /* Camera motion (Kenji Sato): small patches of the background are followed from frame to frame; together they
       give how far the phone panned and zoomed. Every position is then put back into the first frame's view, so a
       shaky hand is not counted as bar movement. Patches on people or things that move are voted out. */
    const CAM = {s: 1, tx: 0, ty: 0, pts: [], max: 0};
    const personBox = l => { const b = boxOf(l); return {x0: (b.x0 - b.s * 0.25) * k, x1: (b.x1 + b.s * 0.25) * k, y0: (b.y0 - b.s * 0.2) * k, y1: (b.y1 + b.s * 0.1) * k}; };
    function camSeed(g, l, barG) {
      const bx = l ? personBox(l) : null, R = 9, cands = [];
      for (let y = 20; y < gh - 20; y += Math.round(gh / 14)) for (let x = 20; x < gw - 20; x += Math.round(gw / 10)) {
        if (bx && x > bx.x0 && x < bx.x1 && y > bx.y0 && y < bx.y1) continue;
        if (barG && Math.abs(x - barG[0]) < gw * 0.45 && Math.abs(y - barG[1]) < gh * 0.08) continue; // not on the bar or plates
        if (CAM.pts.some(p => Math.hypot(p.trk.x - x, p.trk.y - y) < 25)) continue;
        let s1 = 0, s2 = 0, nn = 0; for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) { const v = g[(y + dy) * gw + x + dx]; s1 += v; s2 += v * v; nn++; }
        const va = s2 / nn - (s1 / nn) ** 2; if (va > 120) cands.push({x, y, va});
      }
      cands.sort((p, q) => q.va - p.va);
      for (const c of cands) { if (CAM.pts.length >= 18) break; CAM.pts.push({trk: new E.PointTracker(g, gw, gh, c.x, c.y, R), ref: [(c.x - CAM.tx) / CAM.s, (c.y - CAM.ty) / CAM.s], bad: 0}); }
    }
    function camStep(g, l) {
      const bx = l ? personBox(l) : null, pairs = [];
      for (const p of CAM.pts) { const r = p.trk.step(g, gw, gh, 22); p.cur = [r.x, r.y]; p.ok = r.ok && r.score > 0.7 && !(bx && r.x > bx.x0 && r.x < bx.x1 && r.y > bx.y0 && r.y < bx.y1); if (p.ok) pairs.push(p); }
      let fit = null;
      for (let pass = 0; pass < 3 && pairs.length >= 4; pass++) {
        const use = pass ? pairs.filter(p => p.res < 2.5) : pairs; if (use.length < 4) break;
        const mr = [mean(use.map(p => p.ref[0])), mean(use.map(p => p.ref[1]))], mc = [mean(use.map(p => p.cur[0])), mean(use.map(p => p.cur[1]))];
        let num = 0, den = 0; for (const p of use) { const a = p.ref[0] - mr[0], b = p.ref[1] - mr[1]; num += a * (p.cur[0] - mc[0]) + b * (p.cur[1] - mc[1]); den += a * a + b * b; }
        let sc = den > 1 ? num / den : 1; if (!(sc > 0.8 && sc < 1.25)) sc = CAM.s;
        fit = {s: sc, tx: mc[0] - sc * mr[0], ty: mc[1] - sc * mr[1], n: use.length};
        for (const p of pairs) p.res = Math.hypot(fit.s * p.ref[0] + fit.tx - p.cur[0], fit.s * p.ref[1] + fit.ty - p.cur[1]);
      }
      if (fit && fit.n >= 4) { CAM.s = fit.s; CAM.tx = fit.tx; CAM.ty = fit.ty; }
      for (const p of CAM.pts) if (!p.ok || p.res > 4) p.bad++; else p.bad = 0;
      CAM.pts = CAM.pts.filter(p => p.bad < 6);
    }
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const toRef = p => p ? [(p[0] - CAM.tx / k) / CAM.s, (p[1] - CAM.ty / k) / CAM.s] : null; // full-size px, first frame's view

    let trk = null, trkE = null, lastLm = ST.athlete, lastLmI = 0, rejectT = 0, done = 0, t0 = performance.now();
    let plateHalf = null, plateHalfG = null; const PLATE_HALF = E.PLATE_R, endH = [[], []], endY = [[], []], plP = (ST.ends || []).map(p => [p[0] * k, p[1] * k]), plV = [[0, 0], [0, 0]], plMiss = [0, 0], plH = [[], []]; let angHalf = null; if (ST.view === 'angled' && ST.bar) plP[0] = [ST.bar[0] * k, ST.bar[1] * k];
    let att = false, attN = 0, attBuf = [], offs = [], offsE = [[], []], lastB = null, lastEnds = null, lastBAtLm = null;
    let attI = -1, offN = 0, yTop = Infinity; const evHist = []; out.hands = []; out.racked = []; // hands on the bar, and when the bar went back in the rack
    // Hands (Kenji Sato): a wrist counts as on the bar only when the bar itself is seen right beside it, so a misread
    // wrist or a spotter's hand is never trusted. From the side the bar is seen end-on: the hand must be at the bar.
    // true = on the bar, false = clearly away from it (a well-seen hand 20 cm or more from a well-seen bar), null = not sure.
    // Only a clear "away" can end a set.
    function handsState(l, Bev, evStrong, ends, g, gw, gh) {
      const m20 = 0.2 / mpp0 * CAM.s;
      return [0, 1].map(j => { const w = l && vis(l, 15 + j) > 0.5 ? l[15 + j] : null; if (!w) return null;
        if (side) return evStrong ? (dist(w, Bev) < 0.15 / mpp0 * CAM.s ? true : vis(l, 15 + j) > 0.8 && dist(w, Bev) > m20 * 1.5 ? false : null) : null;
        const o2 = l[16 - j], d = o2 ? Math.sign(w[0] - o2[0]) || 1 : 1;
        if (E.barLineFind(g, gw, gh, (w[0] + d * 0.07 / mpp0 * CAM.s) * k, w[1] * k, 0.07 / mpp0 * k * CAM.s, 0.014 / mpp0 * k * CAM.s) != null) return true;
        if (!evStrong || !ends || vis(l, 15 + j) <= 0.8) return null;
        const [p, q] = ends, u = (w[0] - p[0]) / ((q[0] - p[0]) || 1), by = p[1] + u * (q[1] - p[1]); // the bar's height where the hand is
        return u > -0.1 && u < 1.1 && Math.abs(w[1] - by) > m20 ? false : null; });
    }
    // Racked, the end of the set: the bar stands still near the top (squat, bench) or on the floor, and either both hands
    // have left it or the bar is clearly seen away from where it sits on the lifter. True = the bar is free again.
    function rackCheck(i, hands, Bev, evStrong, A) {
      if (att && evStrong) { const r0 = toRef(Bev); evHist.push([i, r0]); while (evHist.length && evHist[0][0] < i - Math.round(fps * 0.4)) evHist.shift(); yTop = Math.min(yTop, r0[1]); }
      if (!(att && A && i > attI + fps)) return false;
      const off = offs.length ? [med(offs.map(q => q[0])), med(offs.map(q => q[1]))] : [0, 0], P = [A[0] + off[0] * CAM.s, A[1] + off[1] * CAM.s];
      const still = evHist.length >= Math.round(fps * 0.3) && Math.max(...evHist.map(e => dist(e[1], evHist[evHist.length - 1][1]))) < 0.03 / mpp0;
      const rackLift = o.lift === 'squat' || o.lift === 'bench', nearTop = evHist.length && evHist[evHist.length - 1][1][1] < yTop + 0.12 / mpp0;
      const handsOff = hands.every(h => h === false), far = evStrong && dist(Bev, P) > 0.2 / mpp0 * CAM.s;
      offN = still && (rackLift ? nearTop && (handsOff || far) : far) ? offN + 1 : 0;
      if (offN >= Math.round(fps * 0.5)) { offN = 0; return true; }
      return false;
    }
    const mcv = document.createElement('canvas'); mcv.width = W; mcv.height = H; const mcx = mcv.getContext('2d');
    /* Body checks (Kenji Sato, Jonas Ekberg): a spotter standing close can lend the pose model a leg or a hip. During a
       lift the feet stay planted and the shins keep their length, so a foot that wanders off, a shin that suddenly
       changes length or a joint that jumps between frames belongs to someone else: a foot is put back on its planted
       spot, any other such joint is hidden (not drawn, not measured). Works from the side, front or back. */
    const BODY = {feet: [[], []], planted: null, shank: null, prev: null, tops: []};
    const fromRef = p => [p[0] * CAM.s + CAM.tx / k, p[1] * CAM.s + CAM.ty / k];
    function cleanBody(l, i) {
      if (!att) return l;
      const legs = [[23, 25, 27], [24, 26, 28]], gate = 0.12 / mpp0 * CAM.s;
      // is the bar down in a rep? (more than 8 cm below where it has been at the top over the last 3 s)
      const by = lastB ? toRef(lastB)[1] : null; if (by != null) { BODY.tops.push(by); if (BODY.tops.length > fps * 3) BODY.tops.shift(); }
      const inRep = by != null && by - Math.min(...BODY.tops) > 0.08 / mpp0;
      // from the front or back the shins stand close to upright: an "ankle" far out to the side of its knee is a spotter's shoe
      if (!side) legs.forEach(([, kn, an]) => { if (vis(l, kn) > 0.3 && vis(l, an) > 0.3 && Math.abs(l[an][0] - l[kn][0]) > 0.35 * Math.max(1, Math.abs(l[an][1] - l[kn][1]))) l[an][2] = 0.1; });
      // feet at rest: learn (or re-learn after walking out) where they stand
      legs.forEach(([, , an], j) => { const f = BODY.feet[j]; if (vis(l, an) > 0.5) f.push(toRef(l[an])); else f.push(null); if (f.length > fps * 0.4) f.shift(); });
      if (!inRep) { const still = BODY.feet.map(f => { const q = f.filter(Boolean); if (q.length < fps * 0.35) return null; const m = [med(q.map(p => p[0])), med(q.map(p => p[1]))]; return q.every(p => dist(p, m) < 0.015 / mpp0) ? m : null; });
        if (still[0] && still[1]) { BODY.planted = still; BODY.shank = legs.map(([, kn, an]) => vis(l, kn) > 0.5 && vis(l, an) > 0.5 ? dist(l[kn], l[an]) / CAM.s : (BODY.shank ? BODY.shank[legs.indexOf(legs.find(x => x[1] === kn))] : null)); } }
      legs.forEach(([hp, kn, an], j) => {
        // a foot that jumps between frames, or wanders off its planted spot during a rep, is someone else's
        const jumped = BODY.prev && BODY.prev[an] && l[an] && dist(l[an], BODY.prev[an]) > gate;
        if (BODY.planted && (jumped || (inRep && (!l[an] || dist(l[an], fromRef(BODY.planted[j])) > 0.10 / mpp0 * CAM.s)))) { const P = fromRef(BODY.planted[j]); l[an] = [P[0], P[1], 0.6]; }
        else if (jumped) l[an][2] = 0.1;
        const sh = BODY.shank && BODY.shank[j]; if (sh && l[kn] && vis(l, an) > 0.3) { const r = dist(l[kn], l[an]) / CAM.s / sh; if (r > 1.3 || r < 0.55) l[kn][2] = 0.1; }
      });
      if (BODY.prev) for (const j of [23, 24, 25, 26]) if (l[j] && BODY.prev[j] && vis(l, j) > 0.3 && dist(l[j], BODY.prev[j]) > gate) l[j][2] = 0.1;
      BODY.prev = l.map((p, j) => (p && (p[2] ?? 1) > 0.3 ? p : null) || (BODY.prev && BODY.prev[j]) || null);
      return l;
    }
    for await (const {frame, index, time} of C.AirVideo.prefetch(src.frames(ST.i0, ST.i1, {onSlow: s => { $('lProcTxt').textContent = `Waiting for the video decoder… ${s} s`; }}), 4)) {
      if (ST.cancel) { frame.close(); break; }
      src.draw(cx, frame, W, H); frame.close();
      const g = toGray(), i = out.t.length;
      out.t.push(time);
      if (i === 0) camSeed(g, lastLm, ST.bar ? [ST.bar[0] * k, ST.bar[1] * k] : ST.ends ? [(ST.ends[0][0] + ST.ends[1][0]) / 2 * k, (ST.ends[0][1] + ST.ends[1][1]) / 2 * k] : null);
      else { camStep(g, lastLm); if (CAM.pts.length < 10 && i % 5 === 0) camSeed(g, lastLm, lastB ? [lastB[0] * k, lastB[1] * k] : null); }
      CAM.max = Math.max(CAM.max, Math.hypot(CAM.tx, CAM.ty) / k * mpp0 / CAM.s);
      // pose: the box follows the lifter; a sudden jump to someone else (a spotter behind) is not accepted
      let lm = null;
      if (i % poseEvery === 0) {
        // once the bar is on the lifter, only the strip of the picture around the bar is shown to the pose model:
        // people beside the platform (judges, spotters off to the side) are blacked out (Ahmed Karimi's rule)
        let srcCv = cv;
        if (att && lastB) {
          const half = side ? 0.75 / mpp0 * CAM.s : Math.max(0.5 / mpp0 * CAM.s, lastEnds ? Math.abs(lastEnds[0][0] - lastEnds[1][0]) / 2 + 0.05 / mpp0 * CAM.s : 0);
          const x0 = Math.max(0, lastB[0] - half), x1 = Math.min(W, lastB[0] + half);
          mcx.drawImage(cv, 0, 0); mcx.fillStyle = '#000'; mcx.fillRect(0, 0, x0, H); mcx.fillRect(x1, 0, W - x1, H); srcCv = mcv;
        }
        const tryDet = async roi => { const det = await C.detect(srcCv, roi, 0, false); if (!det || det.score < 0.35) return null;
          if (lastLm) { const gap = i - lastLmI, J = [11, 12, 23, 24].filter(j => vis(det.lm, j) > 0.3 && vis(lastLm, j) > 0.3), mv = J.length ? mean(J.map(j => dist(det.lm[j], lastLm[j]))) : 0;
            if (mv > torso(lastLm) * Math.min(1.2, 0.18 + 0.06 * gap) && !(rejectT > fps * 1.0 && !att)) return null; }
          if (att && lastB) { const A2 = anchorOf(det.lm); if (A2) { // the lifter is the one under the bar: their learnt bar position must land on the bar
            if (offs.length >= 5) { const pb = [A2[0] + med(offs.map(q => q[0])) * CAM.s, A2[1] + med(offs.map(q => q[1])) * CAM.s]; if (dist(pb, lastB) > 0.15 / mpp0 * CAM.s) return null; }
            else if (dist(A2, lastB) > 0.4 / mpp0 * CAM.s) return null; } }
          return det.lm; };
        const b = lastLm ? boxOf(lastLm) : null, s = b ? Math.max(Math.min(W, H) * 0.3, b.s * 1.45) : Math.min(W, H);
        let got = await tryDet(b ? {x: b.cx - s / 2, y: b.cy - s / 2, w: s} : {x: (W - s) / 2, y: (H - s) / 2, w: s});
        if (!got && att && lastB && b && lastBAtLm) { // second look where the body must be now: moved with the bar since the last good pose
          const dy = lastB[1] - lastBAtLm[1], dx = lastB[0] - lastBAtLm[0];
          got = await tryDet({x: b.cx + dx - s / 2, y: b.cy + dy * 0.8 - s / 2, w: s});
        }
        if (got) { lm = cleanBody(got.map(p => p.slice()), i); lastLm = lm; lastLmI = i; rejectT = 0; lastBAtLm = null; } else rejectT++;
      }
      const curLm = lm || (i - lastLmI <= poseEvery ? lastLm : null), A = anchorOf(curLm);
      out.lm.push(lm);
      // bar: the tracker proposes, the body checks (Oskar Berg). Once the bar sits where it should on the lifter, it
      // cannot drift away from them: a tracker result too far from "anchor + learnt offset" is replaced by it.
      const gateA = 0.30 / mpp0 * CAM.s, gateL = (o.lift === 'squat' ? 0.10 : 0.15) / mpp0 * CAM.s, gateE = 0.12 / mpp0 * CAM.s;
      let B, ok, ends = null, evStrong = false;
      if (side) {
        if (!trk) trk = new E.PointTracker(g, gw, gh, ST.bar[0] * k, ST.bar[1] * k, rT);
        const r = i === 0 ? {x: trk.x, y: trk.y, ok: true} : trk.step(g, gw, gh, maxStep); B = [r.x / k, r.y / k]; ok = !!r.ok;
        if (angled && !empty) { // the near plate's top and bottom edges pin its centre every frame (and give the scale)
          const P = plP[0], hh = (plH[0].length >= 5 ? E.median(plH[0]) : (ST.plateR ? ST.plateR * k : PLATE_HALF / mpp0 * k)) * CAM.s, pr = P ? [P[0] + plV[0][0], P[1] + plV[0][1]] : [r.x, r.y];
          let f2 = E.plateFind(rgba, gw, gh, pr[0], pr[1], hh, 0.5); if (f2 && (Math.hypot(f2.x - pr[0], f2.c - pr[1]) > hh * 0.6 || (plH[0].length >= 5 && Math.abs(f2.half / CAM.s / E.median(plH[0]) - 1) > 0.2))) f2 = null;
          if (f2) { const ex = E.edgeExtent(g, gw, gh, f2.x, f2.c, f2.half * 0.85, f2.half * 1.25); if (ex && Math.abs(ex.c - f2.c) < f2.half * 0.15) { f2.c = ex.c; f2.half = ex.half; } // outer edge, rim included
            plH[0].push(f2.half / CAM.s); if (plH[0].length > 45) plH[0].shift(); if (P) plV[0] = [0.5 * (f2.x - P[0]) + 0.5 * plV[0][0], 0.5 * (f2.c - P[1]) + 0.5 * plV[0][1]]; plP[0] = [f2.x, f2.c]; B = [f2.x / k, f2.c / k]; ok = true; trk.moveTo(f2.x, f2.c); angHalf = f2.half / k / CAM.s; }
          else { angHalf = null; if (P) { plP[0] = pr; plV[0] = [plV[0][0] * 0.5, plV[0][1] * 0.5]; } }
        }
      } else {
        if (!trkE) trkE = ST.ends.map(p => new E.PointTracker(g, gw, gh, p[0] * k, p[1] * k, Math.max(8, rT)));
        const rs = trkE.map(T => i === 0 ? {x: T.x, y: T.y, ok: true} : T.step(g, gw, gh, maxStep));
        // each plate's own top and bottom edges pin its centre, whatever the background (and give the scale)
        // look first where the plate was last seen, moved on by its recent speed; only then where the tracker points
        // each plate keeps its own expected size (one may be farther away, or partly hidden)
        const strong = [false, false], hhOf = j => (plH[j].length >= 5 ? E.median(plH[j]) : (plateHalfG || PLATE_HALF / mpp0 * k)) * CAM.s, hh = hhOf(0);
        const pf = rs.map((r, j) => { if (empty) return null; const P = plP[j], hh = hhOf(j), sizeOk = f => f && (plH[j].length < 5 ? (o.plates !== 'full' || Math.abs(Math.log(f.half / (PLATE_HALF / mpp0 * k * CAM.s))) < Math.log(1.6)) : Math.abs(f.half / CAM.s / E.median(plH[j]) - 1) < 0.2); let f2 = null; // until a plate's own size is known it must fit a 45 cm plate on this lifter (not a black glove)
          if (P) { const pr = [P[0] + plV[j][0], P[1] + plV[j][1]]; f2 = E.plateFind(rgba, gw, gh, pr[0], pr[1], hh); if (f2 && (Math.hypot(f2.x - pr[0], f2.c - pr[1]) > hh * 0.6 || !sizeOk(f2))) f2 = null; }
          if (!f2) { f2 = E.plateFind(rgba, gw, gh, r.x, r.y, hh); if (f2 && (P && Math.hypot(f2.x - P[0], f2.c - P[1]) > hh * (0.6 + 0.3 * plMiss[j]) || !sizeOk(f2))) f2 = null; }
          if (f2) { plH[j].push(f2.half / CAM.s); if (plH[j].length > 45) plH[j].shift(); if (P) plV[j] = [0.5 * (f2.x - P[0]) + 0.5 * plV[j][0], 0.5 * (f2.c - P[1]) + 0.5 * plV[j][1]]; plP[j] = [f2.x, f2.c]; plMiss[j] = 0; }
          else if (P) { plP[j] = [P[0] + plV[j][0], P[1] + plV[j][1]]; plV[j] = [plV[j][0] * 0.5, plV[j][1] * 0.5]; plMiss[j]++; }
          return f2; });
        pf.forEach((p, j) => { if (p) { rs[j].x = p.x; rs[j].y = p.c; rs[j].ok = true; strong[j] = true; trkE[j].moveTo(p.x, p.c); } });
        // the shiny bar itself: just outside each hand on an empty bar, or the sleeve sticking out beyond a plate that
        // was not found this frame (black plates in front of something dark)
        const halfT = 0.014 / mpp0 * k * CAM.s;
        rs.forEach((r, j) => { if (strong[j]) return; const P = plP[j] || [r.x, r.y], pr = [P[0] + plV[j][0], P[1] + plV[j][1]]; let x = pr[0];
          if (empty) { if (curLm && vis(curLm, 15) > 0.3 && vis(curLm, 16) > 0.3) { const w = curLm[j === 0 ? 15 : 16], o = curLm[j === 0 ? 16 : 15], d = Math.sign(w[0] - o[0]) || 1; x = (w[0] + d * 0.15 / mpp0 * CAM.s) * k; } }
          else { const other = plP[1 - j], d = other ? Math.sign(pr[0] - other[0]) || 1 : 1; x = pr[0] + d * 0.1 / mpp0 * k * CAM.s; }
          const y = E.barLineFind(g, gw, gh, x, pr[1], 0.05 / mpp0 * k * CAM.s + Math.abs(plV[j][1]) * 1.5, halfT);
          if (y == null) { if (empty) { plP[j] = pr; plV[j] = [plV[j][0] * 0.5, plV[j][1] * 0.5]; plMiss[j]++; } return; }
          if (empty) { if (plP[j]) plV[j] = [0.5 * (x - P[0]) + 0.5 * plV[j][0], 0.5 * (y - P[1]) + 0.5 * plV[j][1]]; plP[j] = [x, y]; plMiss[j] = 0; rs[j].x = x; }
          rs[j].y = y; rs[j].ok = true; strong[j] = true; trkE[j].moveTo(rs[j].x, y); });
        if (false) (ST.dbg = ST.dbg || []).push({i, hh: +hh.toFixed(1), k, P: plP.map(p => p && p.map(v => +v.toFixed(1))), f: pf.map(p => p && [+p.x.toFixed(1), +p.c.toFixed(1), +p.half.toFixed(1)]), miss: plMiss.slice()});
        if (pf[0] && pf[1]) { const hm = 2 / (1 / pf[0].half + 1 / pf[1].half) / CAM.s; plateHalfG = plateHalfG ? 0.9 * plateHalfG + 0.1 * hm : hm; }
        endH.forEach((a, j) => a.push(strong[j] && pf[j] ? pf[j].half / k / CAM.s : NaN)); endY.forEach((a, j) => a.push(strong[j] ? toRef([rs[j].x / k, rs[j].y / k]) : null));
        plateHalf = pf[0] && pf[1] ? 2 / (1 / pf[0].half + 1 / pf[1].half) / k / CAM.s : null; // the bar's middle is halfway between the two plates in depth
        ends = rs.map(r => [r.x / k, r.y / k]); ok = rs.every(r => r.ok);
        if (att && A) ends = ends.map((e, j) => { const off = offsE[j].length ? [med(offsE[j].map(q => q[0])), med(offsE[j].map(q => q[1]))] : null; if (!off) return e; const pe = [A[0] + off[0] * CAM.s, A[1] + off[1] * CAM.s];
          if (rs[j].ok && dist(e, pe) < (strong[j] ? 0.4 / mpp0 * CAM.s : gateE)) { offsE[j].push([(e[0] - A[0]) / CAM.s, (e[1] - A[1]) / CAM.s]); if (offsE[j].length > 30) offsE[j].shift(); return e; }
          ok = false; trkE[j].moveTo(pe[0] * k, pe[1] * k); return pe; });
        B = [(ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2]; evStrong = strong[0] && strong[1];
      }
      if (side) evStrong = ok;
      const Bev = B;
      const hands = handsState(curLm, Bev, evStrong, ends, g, gw, gh);
      out.hands.push(hands);
      if (!att) {
        const cool = out.racked.length && i - out.racked[out.racked.length - 1] < fps * 1.5; // just racked: walking away is not a new lift
        if (ok && A && !cool && dist(B, A) < gateA) { attN++; attBuf.push([(B[0] - A[0]) / CAM.s, (B[1] - A[1]) / CAM.s]); if (!side) ends.forEach((e, j) => offsE[j].push([(e[0] - A[0]) / CAM.s, (e[1] - A[1]) / CAM.s])); } else { attN = 0; attBuf = []; offsE = [[], []]; }
        if (attN >= Math.round(fps * 0.3)) { att = true; attI = i; offN = 0; yTop = Infinity; evHist.length = 0; offs = attBuf.slice(-15); }
      } else if (A) {
        const off = [med(offs.map(q => q[0])), med(offs.map(q => q[1]))], P = [A[0] + off[0] * CAM.s, A[1] + off[1] * CAM.s];
        if (ok && dist(B, P) < gateL) { offs.push([(B[0] - A[0]) / CAM.s, (B[1] - A[1]) / CAM.s]); if (offs.length > 30) offs.shift(); }
        else { B = P; ok = false; if (side) trk.moveTo(P[0] * k, P[1] * k); }
      } else if (lastB && dist(B, lastB) > maxStep / k * 1.5) { B = lastB; ok = false; } // no body this frame: the bar cannot jump
      if (rackCheck(i, hands, Bev, evStrong, A)) { att = false; attN = 0; attBuf = []; offs = []; offsE = [[], []]; out.racked.push(i - Math.round(fps * 0.5) + 1); B = Bev; }
      lastB = B; lastEnds = ends; if (lm) lastBAtLm = B;
      out.bar.push(toRef(B)); out.barOk.push(ok); out.ends.push(ends ? ends.map(toRef) : null); out.attached.push(att);
      out.lm[i] = lm ? lm.map(p => [...toRef(p), p[2]]) : null;
      out.cam.push([CAM.s, CAM.tx / k, CAM.ty / k]);
      if (!side) out.radii.push(plateHalf);
      else if (angled) out.radii.push(angHalf);
      else if (i % 6 === 0 && ok && ST.plateR) { const c = E.circleRadius(g, gw, gh, B[0] * k, B[1] * k, ST.plateR * k * CAM.s * 0.75, ST.plateR * k * CAM.s * 1.25); out.radii.push(c.ring > 0.45 ? c.r / k / CAM.s : null); } else out.radii.push(null);
      done++;
      if (done % 3 === 0 || done === n) {
        px.drawImage(cv, 0, 0, pv.width, pv.height); const kk = pv.width / W;
        if (curLm) drawBones(px, curLm, p => [p[0] * kk, p[1] * kk], 'rgba(196,255,62,.8)', 2);
        px.strokeStyle = !att ? COL.mute : ok ? COL.cy : COL.warn; px.lineWidth = 3; px.beginPath(); px.arc(B[0] * kk, B[1] * kk, 8, 0, 7); px.stroke();
        if (ends) for (const e of ends) { px.beginPath(); px.arc(e[0] * kk, e[1] * kk, 6, 0, 7); px.stroke(); }
        const el = (performance.now() - t0) / 1000, left = el / done * (n - done);
        $('lProcBar').style.width = (done / n * 100).toFixed(1) + '%';
        $('lProcTxt').textContent = `Frame ${done} of ${n}${att ? '' : ' · waiting for the bar to be on you'}${done > 20 ? ` · about ${Math.ceil(left)} s left` : ''}`;
        await new Promise(r => setTimeout(r, 0));
      }
    }
    if (!ST.cancel && out.t.length < 10) throw new Error('Too few frames could be read from this part of the video.');
    // front view: is each plate clearly seen (found often, and always the same size)? A plate half hidden behind a
    // rack upright or a person changes size from frame to frame. If only one plate is clear, the bar is measured from
    // that plate alone, with its own size as the ruler; left against right then comes from the hands.
    if (!side) {
      const L2 = out.attached.map((a, i) => a ? i : -1).filter(i => i >= 0);
      const good = empty ? endY.map(a => { const share = L2.filter(i => a[i]).length / Math.max(1, L2.length); return {ok: share >= 0.5, share, iqr: 0}; }) // empty bar: found often enough is all
        : endH.map(a => { const hs = L2.map(i => a[i]).filter(fin), share = hs.length / Math.max(1, L2.length), m = E.median(hs), iqr = hs.length > 5 ? (pctl(hs, 0.75) - pctl(hs, 0.25)) / m : 1; const g = ST.mppPl || mppGuess(), fit = !g || !fin(m) || m <= 0 || Math.abs(Math.log(E.PLATE_R / m / g)) < Math.log(1.5); // a 45 cm plate must roughly fit the lifter's size, or it is something else (a rack upright, a smaller plate)
          return {ok: fit && share >= 0.5 && iqr <= 0.12, share, iqr, fit}; });
      out.plateInfo = good;
      if (empty) out.radii = out.radii.map(() => null);
      if (good[0].ok !== good[1].ok) {
        const j = good[0].ok ? 0 : 1; out.oneEnd = j;
        out.bar = out.bar.map((b, i) => endY[j][i] ? [endY[j][i][0], endY[j][i][1]] : null); // gaps are filled smoothly from the frames around them
        out.barOk = out.barOk.map((b, i) => !!endY[j][i]); out.radii = endH[j].map(h => fin(h) ? h : null); out.ends = out.ends.map(() => null);
      } else if (!good[0].ok) out.radii = out.radii.map(() => null);
    }
    return {...o, fps, ...out, W, H, camMove: CAM.max};
  }

  /* ---------- History ---------- */
  function record(R) {
    if (!R.reps.length) return; const l = LS.get();
    const prevLoads = l.hist.filter(h => h.lift === R.lift && fin(h.load)).map(h => h.load), bw = fin(R.bodyKg) ? R.bodyKg : null;
    l.hist.push({d: new Date().toISOString().slice(0, 10), lift: R.lift, load: R.loadKg || null, reps: R.set.reps, best: +f(R.set.best, 3), loss: fin(R.set.loss) ? +R.set.loss.toFixed(3) : null, est: fin(R.set.estMax) ? Math.round(R.set.estMax) : null, bw, view: R.view});
    l.hist = l.hist.slice(-200); LS.set(l);
    // badges (Mateo Ruiz), from this set and the history
    const ids = ['lift1']; if (l.hist.length >= 10) ids.push('lift10'); if (new Set(l.hist.map(h => h.lift)).size >= 5) ids.push('allfive');
    if (R.loadKg && bw) { if (R.loadKg >= bw) ids.push('bw1'); if (R.loadKg >= 2 * bw) ids.push('bw2'); }
    if (R.L.kind !== 'oly' && R.reps.some(r => r.kind !== 'jerk' && fin(r.mcv) && r.mcv < 0.2)) ids.push('grind');
    if (R.loadKg && prevLoads.length && R.loadKg > Math.max(...prevLoads)) ids.push('pr');
    ST.newBadges = C.award ? C.award(ids) : [];
    // battle proof: the stated weight, the measured speed and the rep it came from, so a friend's app can redo the estimate
    const key = BKEY[R.lift];
    if (key && fin(R.set.estMax) && R.loadKg && C.saveProof) {
      const main = R.reps.filter(r => r.kind !== 'jerk').slice(0, 2), sp = r => R.L.kind === 'oly' ? r.pv : r.mcv, top = main.reduce((a, r) => !a || sp(r) > sp(a) ? r : a, null);
      if (top) C.saveProof(key, Math.round(R.set.estMax), R.L.kind === 'oly' ? {ld: R.loadKg, sp: +sp(top).toFixed(3)} : {ld: R.loadKg, sp: +sp(top).toFixed(3), rom: +top.rom.toFixed(3), dur: +top.dur.toFixed(3)});
    }
  }
  const BKEY = {squat: 'sqMax', bench: 'bpMax', deadlift: 'dlMax', snatch: 'snMax', cj: 'cjMax'};
  function lastSame(R) { const h = LS.get().hist.filter(x => x.lift === R.lift); return h.length >= 2 ? h[h.length - 2] : null; }

  /* ---------- Results ---------- */
  function tile(k, v, u, s) { return `<div class="ltile"><div class="k">${esc(k)}</div><div class="v">${v}${u ? `<small>${esc(u)}</small>` : ''}</div>${s ? `<div class="s">${esc(s)}</div>` : ''}</div>`; }
  const heatCol = (v, lo, hi) => { const q = Math.max(0, Math.min(1, (v - lo) / ((hi - lo) || 1))); return `hsl(${Math.round(q * 185)},95%,${Math.round(55 - q * 3)}%)`; }; // red (slow) → yellow → cyan (fast)
  function showResults(R) {
    const L = R.L, S = R.set, oly = L.kind === 'oly', last = lastSame(R), side = R.view !== 'front';
    const confCol = R.conf.level === 'High' ? COL.li : R.conf.level === 'Medium' ? COL.warn : COL.bad;
    const vU = 'm/s', reps = R.reps.filter(r => r.kind !== 'jerk'), jerk = R.reps.filter(r => r.kind === 'jerk');
    const bestRep = reps.length ? reps.reduce((b, r) => ((oly ? r.pv : r.mcv) > (oly ? b.pv : b.mcv) ? r : b), reps[0]) : null;
    let effort = '';
    if (fin(S.pct)) effort += tile('Of your best single', Math.round(S.pct * 100) + '', '%', S.zone);
    if (fin(S.velPct)) effort += tile('Effort from bar speed', '≈' + Math.round(S.velPct * 100), '%', 'general speed table, ±10%');
    else if (S.velPctOut === 'low') effort += tile('Effort from bar speed', 'light', '', 'too fast for the speed table to estimate a max');
    if (S.setSane === false) effort += tile('Estimated max', '–', '', 'the bar speed does not fit the weight you entered: check that the ring followed the bar');
    if (fin(S.estMax)) effort += tile('Estimated max today', '≈' + Math.round(S.estMax), 'kg', R.oneRM ? (S.estMax > R.oneRM * 1.02 ? 'above your entered best: a strong day' : S.estMax < R.oneRM * 0.95 ? 'below your entered best' : 'in line with your best') : 'from the speed of your first reps');
    if (fin(S.rir)) effort += tile('Reps left in the tank', S.nearMax ? '0–1' : '≈' + Math.round(S.rir), '', 'estimate from your last rep');
    const body = []; const avg = k => E.mean(reps.map(r => r[k]));
    if (side) {
      if (R.lift === 'squat' || oly) { const dpt = avg('depthCm'); if (fin(dpt)) body.push(['Depth estimate (hip vs knee, ±3 cm)', `${dpt >= 3 ? '✓ ' + f(dpt, 0) + ' cm below' : dpt >= 0 ? f(dpt, 0) + ' cm below (borderline)' : f(-dpt, 0) + ' cm above'}`]); }
      if (fin(avg('leanBottom'))) body.push([oly ? 'Torso lean in the catch' : 'Torso lean at the bottom', f(avg('leanBottom'), 0) + '°']);
      if (fin(avg('leanMax')) && !oly) body.push(['Most torso lean', f(avg('leanMax'), 0) + '°']);
      if (fin(avg('knee'))) body.push(['Knee angle at the bottom', f(avg('knee'), 0) + '°']);
      if (R.lift === 'bench' && fin(avg('elbow'))) body.push(['Elbow angle at the bottom', f(avg('elbow'), 0) + '°']);
      if (R.lift === 'deadlift' && fin(avg('hipRatio'))) body.push(['Hips vs shoulders off the floor', f(avg('hipRatio'), 1) + '×']);
      if (R.lift === 'deadlift' && fin(avg('leanTop'))) body.push(['Lean at lockout', f(avg('leanTop'), 0) + '°']);
      if (!oly && fin(avg('xRange'))) body.push(['Bar path width', f(avg('xRange') * 100, 1) + ' cm']);
      if (!oly && fin(avg('drift'))) body.push(['Bar drift on the way up', `${f(Math.abs(avg('drift')) * 100, 1)} cm ${avg('drift') >= 0 ? 'forward' : 'back'}`]);
      if (oly) { body.push(['Peak bar height', f(avg('peakH'), 2) + ' m' + (fin(avg('peakFrac')) ? ` (${Math.round(avg('peakFrac') * 100)}% of you)` : '')], ['Drop under the bar', f(avg('drop') * 100, 0) + ' cm'], ['Bar loop forward', f(avg('loop') * 100, 0) + ' cm'], ['Pull to catch', f(avg('tCatch'), 2) + ' s']); if (jerk.length) body.push(['Jerk dip', f(E.mean(jerk.map(r => r.dip)) * 100, 0) + ' cm'], ['Jerk drive speed', f(E.mean(jerk.map(r => r.pv)), 2) + ' m/s']); }
      if (R.lift !== 'deadlift' && !oly && fin(avg('pause'))) body.push(['Pause at the bottom', f(avg('pause'), 2) + ' s']);
    } else {
      if (fin(S.sym)) body.push(['Symmetry', S.sym + ' / 100']);
      body.push(['Bar tilt mid-lift', !fin(S.tiltCm) ? (R.reps.some(r => r.tiltSkip) ? 'not measured (the phone moved during the lift)' : 'not measured (a plate was hidden)') : Math.abs(S.tiltCm) < 0.5 ? 'level' : `${f(Math.abs(S.tiltCm), 1)} cm lower on the ${S.tiltCm > 0 ? 'left' : 'right'}`]);
      if (fin(S.hipShiftCm)) body.push(['Hip shift at the bottom', Math.abs(S.hipShiftCm) < 1 ? 'centred' : `${f(Math.abs(S.hipShiftCm), 1)} cm to the ${S.hipShiftCm > 0 ? 'left' : 'right'}`]);
      const kn = v => Math.abs(v) < 0.5 ? 'over the ankle' : `${f(Math.abs(v), 1)} cm ${v > 0 ? 'inside' : 'outside'} the ankle`; // knees out over the toes is normal; caving in is what to watch
      if (fin(S.kneeL)) body.push(['Left knee at the bottom', kn(S.kneeL)], ['Right knee at the bottom', kn(S.kneeR)]);
      body.push(['Weaker side', S.lagSide ? `your ${S.lagSide}` : 'no clear difference']);
    }
    const forceRows = bestRep && fin(bestRep.Fpeak) ? [['Peak force on the bar', `${f(bestRep.Fpeak, 0)} N`], ['Peak force ÷ bar weight', `${f(bestRep.Fpeak / 9.81 / (R.loadKg || 1), 2)}×`], ['Mean power', f(bestRep.Pmean, 0) + ' W'], ['Peak power', f(bestRep.Ppeak, 0) + ' W']] : [];
    if (bestRep && fin(bestRep.Pmean) && R.bodyKg > 0) forceRows.push(['Peak power per kg body weight', f(bestRep.Ppeak / R.bodyKg, 1) + ' W/kg']);
    if (R.loadKg > 0 && R.bodyKg > 0) forceRows.push(['Bar weight ÷ body weight', f(R.loadKg / R.bodyKg, 2) + '×']);
    $('lRes').innerHTML = `
  <div class="row hdr" style="justify-content:space-between;align-items:flex-start"><div><h2>${esc(L.name)}${R.loadKg ? ` · ${f(R.loadKg, R.loadKg % 1 ? 1 : 0)} kg` : ''}</h2>
    <p class="small" style="margin:4px 0 0">${S.reps} rep${S.reps === 1 ? '' : 's'} found${R.want ? ` (you said ${R.want})` : ''}${jerk.length ? ` + ${jerk.length} jerk${jerk.length > 1 ? 's' : ''}` : ''} · ${R.view === 'side' ? 'side view' : R.view === 'angled' ? '45° view' : 'front view'} · <span class="lconf"><i style="background:${confCol}"></i>${R.conf.level} confidence</span></p></div>
    <button id="lNew">Analyse another set</button></div>
  ${reps.length ? `<div class="row ltop"><button id="lCardTop" class="go">Share card</button><button id="lClipTop">Save clip</button>${fin(S.estMax) && R.loadKg ? '<button id="lBattle">Challenge a friend</button>' : ''}</div>` : ''}
  ${(ST.newBadges || []).length ? `<div class="panel" role="status"><b>New badge${ST.newBadges.length > 1 ? 's' : ''}:</b> ${ST.newBadges.map(B => esc(B.name)).join(', ')}</div>` : ''}
  ${!reps.length ? `<div class="panel"><b>No full rep was found.</b><p class="small" style="margin:0">Check that the ring followed the end of the bar, that the whole lift is inside the part you chose, and that the lift you picked is right (${esc(L.name)}).</p></div>` : `
  <div class="ltiles">
    <div class="ltile" style="grid-column:span 2"><div class="k">${oly ? 'Fastest bar' : 'Best rep, mean speed up'}</div><div class="lbig">${f(S.best)}<small>m/s</small></div><div class="s">${last ? `last ${esc(L.name.toLowerCase())}${last.load ? ' at ' + f(last.load, last.load % 1 ? 1 : 0) + ' kg' : ''}: ${f(last.best)} m/s` : esc(oly ? 'peak upward bar speed in the pull' : 'average speed from the bottom to lockout')}</div></div>
    ${fin(S.loss) ? tile('Slowdown over the set', Math.round(S.loss * 100) + '', '%', 'first reps to last rep') : ''}
    ${bestRep && fin(bestRep.rom) ? tile(oly ? 'Bar travel up' : 'Range of motion', f(bestRep.rom * 100, 0), 'cm') : ''}
    ${effort}
  </div>`}
  <div class="lstage" id="lStage"><video id="lVid" playsinline muted preload="auto"></video><canvas class="lov" id="lHud"></canvas></div>
  <div class="lctrl"><button id="lPlay">▶ Play</button><button data-lr="0.25">¼×</button><button data-lr="0.5">½×</button><button data-lr="1">1×</button><input type="range" id="lScrub" min="0" max="1" step="0.001" value="0" aria-label="Scrub"></div>
  ${reps.length ? `<div><div class="lnote" style="margin-bottom:6px">Every rep (tap to jump to it). The strip is the way up, bottom on the left: cyan is fast, red is slow. Every rep starts and ends slow; a red patch in the middle is a sticking point.</div><div class="lreps" id="lReps">${R.reps.map((r, i) => {
      const bins = r.bins || [], lo = Math.min(...bins.filter(fin)), hi = Math.max(...bins.filter(fin));
      return `<button class="lrep" data-rep="${i}" aria-pressed="false"><span class="k">${r.kind === 'jerk' ? 'Jerk' : 'Rep ' + r.no}</span><b>${f(oly ? r.pv : r.mcv)} <span class="k">m/s</span></b>${bins.length && !oly ? `<div class="lheat">${bins.map(v => `<i style="background:${fin(v) ? heatCol(v, lo, hi) : '#222'}"></i>`).join('')}</div>` : ''}<span class="k">${r.stick ? `sticks ${f(r.stick.h * 100, 0)} cm up` : oly ? `peak ${f(r.peakH, 2)} m` : `${f(r.dur, 2)} s up`}${fin(r.depthCm) && R.lift === 'squat' ? ` · ${r.depthCm >= 0 ? 'depth ✓' : 'high'}` : ''}${fin(r.sym) ? ` · sym ${r.sym}` : ''}</span></button>`; }).join('')}</div></div>
  <div class="lcards">
    <div class="panel"><h3 class="hud" style="font-size:16px">Speed through the set</h3><canvas class="lchart" id="lChSet" aria-label="Speed of each rep"></canvas></div>
    <div class="panel"><h3 class="hud" style="font-size:16px" id="lChRepH">Speed during the rep</h3><canvas class="lchart" id="lChRep" aria-label="Bar speed during the selected rep"></canvas><p class="lnote" style="margin:0">Shaded: the way up. Red dot: where you slow down most.</p></div>
    <div class="panel"><h3 class="hud" style="font-size:16px">Bar path</h3><canvas class="lchart" id="lChPath" style="height:240px" aria-label="Path of the bar for every rep"></canvas><p class="lnote" style="margin:0">${R.view === 'side' ? 'Seen from the side, you facing right. A straight up-and-down line is the shortest path.' : R.view === 'angled' ? 'Seen at 45°: front-to-back and sideways movement are mixed in this picture.' : 'Seen from the front: height against left–right.'}</p></div>
    ${R.tips.length ? `<div class="panel"><h3 class="hud" style="font-size:16px">Tips</h3><div class="ltips">${R.tips.map(t => `<div class="ltip"><b>${esc(t.h)}</b><span class="small">${esc(t.t)}</span></div>`).join('')}</div></div>` : ''}
    ${body.length ? `<div class="panel"><h3 class="hud" style="font-size:16px">${side ? 'Body and bar' : 'Left against right'}</h3><div class="lrow2">${body.map(([k, v]) => `<span>${esc(k)}</span><span>${esc(v)}</span>`).join('')}</div>${side ? '' : '<p class="lnote" style="margin:0">Left and right are your own. Filmed from behind works the same.</p>'}</div>` : ''}
    ${forceRows.length ? `<div class="panel"><h3 class="hud" style="font-size:16px">Force and power (best rep)</h3><div class="lrow2">${forceRows.map(([k, v]) => `<span>${esc(k)}</span><span>${esc(v)}</span>`).join('')}</div><p class="lnote" style="margin:0">On the bar: its weight times gravity plus what it took to speed it up.</p></div>` : (R.loadKg ? '' : '<div class="panel"><h3 class="hud" style="font-size:16px">Force and power</h3><p class="small" style="margin:0">Enter the weight on the bar to see force and power.</p></div>')}
    <div class="panel"><h3 class="hud" style="font-size:16px">How sure is this?</h3><p class="small" style="margin:0"><span class="lconf"><i style="background:${confCol}"></i>${R.conf.level}</span> ${R.conf.why.length ? (R.conf.level === 'High' ? 'Good tracking. Note: ' : 'Because ') + esc(R.conf.why.join('; ')) + '.' : 'The bar and your body were tracked clearly the whole time.'}</p><p class="lnote" style="margin:0">Scale from ${R.scale.how === 'plates' ? 'the 45 cm plates (checked against your height)' : 'your height and body proportions'}.</p>${fin(R.took) ? `<p class="lnote" style="margin:4px 0 0">Analysed in ${f(R.took, 0)} s on this device (${f(R.clipS, 1)} s of video).</p>` : ''}</div>
  </div>
  <div class="panel"><h3 class="hud" style="font-size:16px">Your set fingerprint</h3><div class="lfp"><canvas id="lFp" width="720" height="720" style="width:100%;max-width:300px;border-radius:12px" aria-label="Set fingerprint: a picture unique to this set"></canvas><div>
    <p class="small" style="margin:0 0 8px">Your set, drawn as a picture. Time runs clockwise from the top. The ring is the bar's height, coloured by its speed (cyan fast, red slow), the spikes are the speed on the way up, gold stars are lockouts, red dots sticking points. The core glows hotter the closer you were to your max and the fewer reps you did.</p>
    <div class="row"><button id="lFpSave">Save fingerprint</button><button id="lBeat" class="go">▶ Play your beat</button><button id="lBeatVid">Add beat to video</button></div>
    <p class="small" id="lBeatTxt" role="status" style="margin:6px 0 0">Your set as music: easy sets with many reps get a calm lo-fi beat; heavy singles near your max get fast, chaotic metal. Lockouts hit on the real moments.</p></div></div></div>
  <div class="row"><button id="lClip">Save clip with overlay</button><button id="lCard">Make a share card</button><button id="lCsv">Save numbers (CSV)</button></div>
  <div class="panel"><h3 class="hud" style="font-size:16px">How was this analysis?</h3><div class="lrate" role="group" aria-label="Rate this analysis from 1 to 5">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-rate="${n}" aria-pressed="false" aria-label="${n} of 5">${'★'}</button>`).join('')}</div>
    <div class="lrate hidden" id="lRateWhy" role="group" aria-label="What stood out">${(C.WHY_OK || []).map(w => `<button type="button" data-why="${esc(w)}" aria-pressed="false" style="font-size:14px">${esc(w)}</button>`).join('')}</div><p class="small" id="lRateMsg" style="margin:6px 0 0"></p></div>
  <div class="panel hidden" id="lCardBox"><h3 class="hud" style="font-size:16px">Share card</h3>
    <canvas id="lCardCv" width="1080" height="1350" style="width:100%;max-width:380px;border-radius:12px;border:1px solid var(--line)" aria-label="Share card preview"></canvas>
    <div class="lctrl"><span class="lnote">Moment</span><input type="range" id="lCardT" aria-label="Pick the moment for the card"><span class="lnote" id="lCardWhen"></span></div>
    <p class="lnote" id="lCardList" style="margin:0"></p>
    <div class="row"><button class="go" id="lCardShare">Share</button><button id="lCardSave">Save image</button><button id="lCardClose">Close</button></div></div>
  <p class="small" id="lShareMsg" role="status" style="margin:0"></p>` : ''}`;
    sub('lRes'); C.show('lift');
    $('lNew').addEventListener('click', () => { beatStop(); $('lVid').pause(); home(); });
    const v = $('lVid'); v.src = URL.createObjectURL(ST.play || ST.file); v.playbackRate = ST.rate;
    v.addEventListener('loadedmetadata', () => { seek(R.series[0].t); sizeHud(); }); // iPhones send nothing later than this until the video is played
    v.addEventListener('loadeddata', () => drawHud(), {once: true});
    $('lPlay').addEventListener('click', () => { if (v.paused) { if (v.currentTime >= R.series[R.series.length - 1].t - 0.02) v.currentTime = R.series[0].t; v.play().catch(() => {}); } else v.pause(); });
    v.addEventListener('play', () => { $('lPlay').textContent = '❚❚ Pause'; loop(); }); v.addEventListener('pause', () => { $('lPlay').textContent = '▶ Play'; drawHud(); });
    for (const b of document.querySelectorAll('[data-lr]')) { b.setAttribute('aria-pressed', +b.dataset.lr === ST.rate); b.addEventListener('click', () => { ST.rate = +b.dataset.lr; v.playbackRate = ST.rate; for (const c of document.querySelectorAll('[data-lr]')) c.setAttribute('aria-pressed', +c.dataset.lr === ST.rate); }); }
    $('lScrub').addEventListener('input', e => { v.pause(); const a = R.series[0].t, b = R.series[R.series.length - 1].t; seek(a + (b - a) * +e.target.value); });
    if ($('lReps')) $('lReps').addEventListener('click', e => { const b = e.target.closest('[data-rep]'); if (!b) return; selRep(+b.dataset.rep, true); });
    if ($('lCardTop')) { $('lCardTop').addEventListener('click', saveCard); $('lClipTop').addEventListener('click', () => saveClip()); } // Nora: the two things people share, right under the headline
    if ($('lBattle')) $('lBattle').addEventListener('click', () => { $('lVid').pause(); C.battle(BKEY[R.lift]); });
    // one-tap rating, kept on the phone with the jump ratings (Henrik Wallin)
    let rated = 0; const rb = [...document.querySelectorAll('#lift [data-rate]')], wb = [...document.querySelectorAll('#lift [data-why]')];
    rb.forEach(b => b.addEventListener('click', () => { const again = rated > 0; rated = +b.dataset.rate; rb.forEach(x => { x.setAttribute('aria-pressed', String(+x.dataset.rate <= rated)); x.style.color = +x.dataset.rate <= rated ? 'var(--cy)' : ''; }); if (again) { const d = C.store.get(); if (Array.isArray(d.ratings) && d.ratings.length) { d.ratings[d.ratings.length - 1].s = rated; C.store.set(d); } } else C.rate(rated, null); $('lRateWhy').classList.remove('hidden'); $('lRateMsg').textContent = 'Thanks, saved on this phone. Anything that stood out?'; }));
    wb.forEach(b => b.addEventListener('click', () => { if (!rated) return; wb.forEach(x => x.setAttribute('aria-pressed', String(x === b))); const d = C.store.get(); if (Array.isArray(d.ratings) && d.ratings.length) { d.ratings[d.ratings.length - 1].why = b.dataset.why; C.store.set(d); } $('lRateMsg').textContent = 'Noted. Thank you.'; }));
    ST.newBadges = [];
    if ($('lFp')) { BEATL.forR = null; beatStop(); C.AirVideo.loadScript('beat.js').then(() => liftPrint(R, $('lFp'))).catch(() => liftPrint(R, $('lFp')));
      $('lFpSave').addEventListener('click', async () => { const c = liftPrint(R, document.createElement('canvas'), true), blob = await new Promise(r => c.toBlob(r, 'image/png')); if (blob) C.saveFile(`hoptics-${R.lift}-fingerprint.png`, blob, $('lBeatTxt')); });
      $('lBeat').addEventListener('click', beatPlay); $('lBeatVid').addEventListener('click', () => saveClip(true));
      v.addEventListener('pause', () => { if (BEATL.src) beatStop(); }); v.addEventListener('ratechange', () => { if (BEATL.src && v.playbackRate !== 1) beatStop(); }); }
    if ($('lClip')) { $('lClip').addEventListener('click', () => saveClip()); $('lCard').addEventListener('click', saveCard); $('lCsv').addEventListener('click', saveCsv);
      let ct = 0; $('lCardT').addEventListener('input', () => { clearTimeout(ct); ct = setTimeout(preview, 60); });
      $('lCardSave').addEventListener('click', () => cardOut(false)); $('lCardShare').addEventListener('click', () => cardOut(true)); $('lCardClose').addEventListener('click', () => $('lCardBox').classList.add('hidden')); CARD.i = -1; }
    ST.rep = -1; if (R.reps.length) selRep(R.reps.indexOf(bestRep), false);
    requestAnimationFrame(() => { sizeHud(); charts(); });
  }
  function selRep(i, go) {
    const R = ST.R; ST.rep = i; for (const b of document.querySelectorAll('#lReps [data-rep]')) b.setAttribute('aria-pressed', +b.dataset.rep === i);
    const r = R.reps[i]; if (!r) return; $('lChRepH').textContent = `Speed during ${r.kind === 'jerk' ? 'the jerk' : 'rep ' + r.no}`;
    if (go) { const v = $('lVid'); v.pause(); seek(R.series[Math.max(0, (r.top ?? r.a) - 5)].t); }
    charts();
  }
  function seek(t) { const v = $('lVid'); if (!v) return; try { v.currentTime = Math.max(0, t); } catch (e) {} const done = () => { v.removeEventListener('seeked', done); drawHud(); }; v.addEventListener('seeked', done); }
  function loop() { const v = $('lVid'); if (!v || v.paused) return; drawHud(); const R = ST.R; if (v.currentTime >= R.series[R.series.length - 1].t) { v.pause(); return; } 'requestVideoFrameCallback' in v ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(loop); }
  function sizeHud() { const c = $('lHud'); if (!c) return; const r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr)); drawHud(); }
  function idxAt(R, t) { const a = R.series; let lo = 0, hi = a.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m].t <= t + 1e-4) lo = m; else hi = m - 1; } return lo; }
  // the overlay: bar path of the current rep coloured by speed, the bar, live numbers (Kenji Sato, Lea Novak)
  function drawHudOn(x, W, H, to0, i, sc, card) {
    const R = ST.R, S = R.series, s = S[i], oly = R.L.kind === 'oly';
    // everything was measured in the first frame's view; put it back where the camera was at this moment
    const cm = R.cam && R.cam[i], to = cm ? p => to0([cm[0] * p[0] + cm[1], cm[0] * p[1] + cm[2]]) : to0;
    const rep = R.reps.find(r => i >= (r.top ?? r.a) - 2 && i <= (r.catchI ?? r.b) + Math.round(R.fps * 0.4)) || [...R.reps].reverse().find(r => (r.top ?? r.a) <= i);
    const vmax = Math.max(0.3, ...R.reps.map(r => r.pv));
    if (rep) { // trail
      const a = rep.top ?? Math.max(0, rep.a - Math.round(R.fps * 1.5)), b = Math.min(i, (rep.catchI ?? rep.b) + Math.round(R.fps * 0.3));
      x.lineCap = 'round'; x.lineWidth = 5 * sc;
      for (let k = a + 1; k <= b; k++) { const p = to(S[k - 1].px), q = to(S[k].px), sp = Math.abs(S[k].v); x.strokeStyle = S[k].v >= 0 ? heatCol(sp, 0, vmax) : 'rgba(154,166,200,.55)'; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); }
      if (rep.stick && i >= rep.stick.i) { const p = to(S[rep.stick.i].px); x.fillStyle = COL.bad; x.beginPath(); x.arc(p[0], p[1], 7 * sc, 0, 7); x.fill(); x.font = `700 ${13 * sc}px "Chakra Petch",sans-serif`; x.fillText('STICKING POINT', p[0] + 12 * sc, p[1] + 4 * sc); }
    }
    const lm = R.lm[i] || null;
    if (lm) drawBones(x, lm, to, 'rgba(196,255,62,.55)', 2.5 * sc);
    if (R.view === 'front' && R.ends && R.ends[i]) { const [p, q] = R.ends[i].map(to); x.strokeStyle = COL.warn; x.lineWidth = 3 * sc; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); }
    if (R.view !== 'front' && lm && (R.lift === 'squat' || oly) && rep) { // depth line through the knee at the bottom
      const bi = oly ? rep.catchI : rep.a; if (bi != null && i >= bi - 2 && i <= bi + Math.round(R.fps * 0.6)) { const l2 = R.lm[bi] || lm, j = (l2[23][2] ?? 1) >= (l2[24][2] ?? 1) ? [23, 25] : [24, 26], kn = to(l2[j[1]]), hp = to(l2[j[0]]), ok = rep.depthCm >= 3;
        x.setLineDash([8 * sc, 6 * sc]); x.strokeStyle = ok ? COL.li : COL.warn; x.lineWidth = 2.5 * sc; x.beginPath(); x.moveTo(kn[0] - 70 * sc, kn[1]); x.lineTo(kn[0] + 70 * sc, kn[1]); x.stroke(); x.setLineDash([]);
        x.fillStyle = ok ? COL.li : COL.warn; x.beginPath(); x.arc(hp[0], hp[1], 6 * sc, 0, 7); x.fill(); x.font = `700 ${14 * sc}px "Chakra Petch",sans-serif`; x.fillText(fin(rep.depthCm) ? (ok ? `DEPTH ✓ ~${rep.depthCm.toFixed(0)} cm` : rep.depthCm >= 0 ? `BORDERLINE ~${rep.depthCm.toFixed(0)} cm` : `~${(-rep.depthCm).toFixed(0)} cm HIGH`) : '', kn[0] + 76 * sc, kn[1] + 5 * sc); }
    }
    const bp = to(s.px); x.strokeStyle = s.est ? COL.warn : COL.cy; x.lineWidth = 3 * sc; x.shadowColor = x.strokeStyle; x.shadowBlur = 12;
    if (card && R.view === 'front') { // on the share card the bar centre sits on the face: mark it with |  | beside the head instead of a ring over it
      const hd = lm && vis(lm, 7) > 0.3 && vis(lm, 8) > 0.3 ? Math.abs(to(lm[7])[0] - to(lm[8])[0]) : 0, half = Math.max(16 * sc, hd * 0.75), nose = lm && vis(lm, 0) > 0.3 ? to(lm[0])[1] : NaN, hh = Math.max(12 * sc, half * 0.9, fin(nose) && nose < bp[1] ? (bp[1] - nose) * 1.6 : 0);
      x.lineCap = 'round'; for (const d of [-1, 1]) { const ex = bp[0] + d * half; x.beginPath(); x.moveTo(ex - d * 6 * sc, bp[1] - hh); x.lineTo(ex, bp[1] - hh); x.lineTo(ex, bp[1] + 4 * sc); x.lineTo(ex - d * 6 * sc, bp[1] + 4 * sc); x.stroke(); }
    } else { x.beginPath(); x.arc(bp[0], bp[1], 10 * sc, 0, 7); x.stroke(); }
    x.shadowBlur = 0;
    // panel (moved down under the logo in saved videos)
    x.save(); x.translate(0, C.hudTop || 0);
    const pad = 12 * sc, bw = 190 * sc, bh = 96 * sc; x.fillStyle = 'rgba(8,11,20,.72)'; x.strokeStyle = 'rgba(62,242,255,.35)'; x.lineWidth = 1; x.beginPath(); x.roundRect ? x.roundRect(pad, pad, bw, bh, 10 * sc) : x.rect(pad, pad, bw, bh); x.fill(); x.stroke();
    const repNo = rep ? (rep.kind === 'jerk' ? 'JERK' : `REP ${rep.no}/${R.set.reps}`) : 'SET';
    x.fillStyle = COL.mute; x.font = `600 ${12 * sc}px "Chakra Petch",sans-serif`; x.fillText(repNo + ' · BAR SPEED', pad + 12 * sc, pad + 20 * sc);
    x.fillStyle = s.v >= 0 ? COL.cy : COL.mute; x.font = `700 ${36 * sc}px "Chakra Petch",sans-serif`; x.fillText(`${fin(s.v) ? (s.v >= 0 ? '↑' : '↓') + Math.abs(s.v).toFixed(2) : '–'}`, pad + 12 * sc, pad + 58 * sc);
    x.fillStyle = COL.mute; x.font = `600 ${14 * sc}px "Chakra Petch",sans-serif`; x.fillText('m/s', pad + 140 * sc, pad + 58 * sc);
    x.fillStyle = COL.ink; x.font = `600 ${13 * sc}px "Chakra Petch",sans-serif`; x.fillText(rep ? (oly ? `PEAK ${rep.pv.toFixed(2)} m/s · ${rep.peakH.toFixed(2)} m` : `MEAN ${rep.mcv.toFixed(2)} m/s${fin(rep.Fpeak) ? ` · ${Math.round(rep.Fpeak)} N` : ''}`) : '', pad + 12 * sc, pad + 82 * sc);
    x.restore();
  }
  function mapper(c) { const v = $('lVid'), vw = ST.W, vh = ST.H, k = Math.min(c.width / vw, c.height / vh), ox = (c.width - vw * k) / 2, oy = (c.height - vh * k) / 2; return {k, to: p => [ox + p[0] * k, oy + p[1] * k]}; }
  function drawHud() {
    const c = $('lHud'), v = $('lVid'), R = ST.R; if (!c || !R) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
    const i = idxAt(R, v.currentTime), m = mapper(c), css = c.clientWidth || c.width; drawHudOn(x, c.width, c.height, m.to, i, (c.width / css) * (css < 500 ? 0.85 : Math.min(1.4, css / 620)));
    const a = R.series[0].t, b = R.series[R.series.length - 1].t; $('lScrub').value = Math.max(0, Math.min(1, (v.currentTime - a) / ((b - a) || 1)));
  }
  addEventListener('resize', () => { if (ST.R && $('lHud')) { sizeHud(); charts(); } });

  /* ---------- Charts (Lea Novak) ---------- */
  function cvs(id) { const c = $(id); if (!c) return null; const r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr)); const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); return {c, x, dpr, W: c.width, H: c.height}; }
  function axes(G, x0, x1, y0, y1, yl, fmt) { const {x, dpr, W, H} = G, L = 40 * dpr, B = 22 * dpr, T = 8 * dpr, Rr = 8 * dpr; x.font = `${11 * dpr}px Barlow,sans-serif`; x.fillStyle = COL.mute; x.strokeStyle = 'rgba(154,166,200,.18)'; x.lineWidth = 1;
    for (let k = 0; k <= 4; k++) { const v = y0 + (y1 - y0) * k / 4, yy = H - B - (H - B - T) * k / 4; x.beginPath(); x.moveTo(L, yy); x.lineTo(W - Rr, yy); x.stroke(); x.fillText(fmt(v), 2 * dpr, yy + 4 * dpr); }
    if (yl) x.fillText(yl, L, T + 8 * dpr);
    return {X: v => L + (W - L - Rr) * (v - x0) / ((x1 - x0) || 1), Y: v => H - B - (H - B - T) * (v - y0) / ((y1 - y0) || 1), L, B, T, Rr}; }
  function charts() {
    const R = ST.R; if (!R || !R.reps.length) return; const oly = R.L.kind === 'oly', reps = R.reps;
    // 1) speed per rep (fatigue curve)
    let G = cvs('lChSet'); if (G) { const vals = reps.map(r => oly ? r.pv : r.mcv), hi = Math.max(...vals) * 1.15, A = axes(G, 0, reps.length, 0, hi, 'm/s', v => v.toFixed(1)), bw = (A.X(1) - A.X(0)) * 0.6;
      reps.forEach((r, i) => { const v = vals[i], x0 = A.X(i + 0.5) - bw / 2; G.x.fillStyle = i === ST.rep ? COL.cy : 'rgba(62,242,255,.45)'; G.x.fillRect(x0, A.Y(v), bw, A.Y(0) - A.Y(v)); G.x.fillStyle = COL.ink; G.x.font = `600 ${11 * G.dpr}px "Chakra Petch",sans-serif`; G.x.fillText(v.toFixed(2), x0, A.Y(v) - 4 * G.dpr); G.x.fillStyle = COL.mute; G.x.fillText(r.kind === 'jerk' ? 'J' : String(r.no), x0 + bw / 2 - 3 * G.dpr, G.H - 6 * G.dpr); });
      if (!oly && R.L.mvt) { const y = A.Y(R.L.mvt); G.x.setLineDash([5 * G.dpr, 4 * G.dpr]); G.x.strokeStyle = COL.bad; G.x.beginPath(); G.x.moveTo(A.L, y); G.x.lineTo(G.W - A.Rr, y); G.x.stroke(); G.x.setLineDash([]); G.x.fillStyle = COL.bad; G.x.fillText('typical speed at a 1-rep max', A.L + 4 * G.dpr, y - 4 * G.dpr); } }
    // 2) speed during the selected rep, with the sticking point
    const r = reps[Math.max(0, ST.rep)]; G = cvs('lChRep'); if (G && r) { const S = R.series, a = Math.max(0, (r.top ?? r.a) - 3), b = Math.min(S.length - 1, (r.catchI ?? r.b) + 3), seg = S.slice(a, b + 1), hi = Math.max(...seg.map(s => s.v)) * 1.1, lo = Math.max(Math.min(0, ...seg.map(s => s.v)), -Math.max(0.3, hi)), A = axes(G, S[a].t, S[b].t, lo, hi, 'm/s', v => v.toFixed(1)); A.lo = lo; // the way down never squashes the way up
      G.x.strokeStyle = 'rgba(154,166,200,.5)'; G.x.beginPath(); G.x.moveTo(A.L, A.Y(0)); G.x.lineTo(G.W - A.Rr, A.Y(0)); G.x.stroke();
      G.x.lineWidth = 2.5 * G.dpr; for (let k = 1; k < seg.length; k++) { const p = seg[k - 1], q = seg[k], yy = v => A.Y(Math.max(A.lo ?? -9, v)); G.x.strokeStyle = q.v < 0 && p.v < 0 ? 'rgba(154,166,200,.55)' : COL.cy; G.x.beginPath(); G.x.moveTo(A.X(p.t), yy(p.v)); G.x.lineTo(A.X(q.t), yy(q.v)); G.x.stroke(); } // Lea: the way down in grey, so the way up (what counts) stands out
      G.x.fillStyle = 'rgba(62,242,255,.12)'; G.x.fillRect(A.X(S[r.a].t), A.T, A.X(S[r.b].t) - A.X(S[r.a].t), G.H - A.B - A.T);
      if (r.stick) { const X = A.X(S[r.stick.i].t), Y = A.Y(r.stick.v); G.x.fillStyle = COL.bad; G.x.beginPath(); G.x.arc(X, Y, 5 * G.dpr, 0, 7); G.x.fill(); G.x.font = `600 ${11 * G.dpr}px "Chakra Petch",sans-serif`; G.x.fillText(`slowest at ${(r.stick.h * 100).toFixed(0)} cm up`, Math.min(X + 8 * G.dpr, G.W - 130 * G.dpr), Y + 14 * G.dpr); }
      }
    // 3) bar path of every rep: x (cm) against height (cm), on the same scale both ways
    G = cvs('lChPath'); if (G) { const S = R.series, paths = reps.map(rr => S.slice(rr.top ?? Math.max(0, rr.a - Math.round(R.fps)), (rr.catchI ?? rr.b) + 1)), all = paths.flat();
      const xs = all.map(s => s.x * 100), ys = all.map(s => s.y * 100), xc = (Math.min(...xs) + Math.max(...xs)) / 2, y0 = Math.min(...ys), y1 = Math.max(...ys), span = Math.max(y1 - y0, 20) * 1.1, ar = (G.W - 48 * G.dpr) / (G.H - 30 * G.dpr), half = span * ar / 2;
      const A = axes(G, xc - half, xc + half, y0 - span * 0.05, y0 + span * 0.95, 'cm', v => v.toFixed(0));
      paths.forEach((p, k) => { const sel = k === ST.rep; G.x.lineWidth = (sel ? 3 : 1.5) * G.dpr; G.x.strokeStyle = sel ? COL.cy : `hsla(${190 + k * 25},90%,65%,.45)`; G.x.beginPath(); p.forEach((s, j) => { const X = A.X(s.x * 100), Y = A.Y(s.y * 100); j ? G.x.lineTo(X, Y) : G.x.moveTo(X, Y); }); G.x.stroke(); });
      G.x.setLineDash([4 * G.dpr, 4 * G.dpr]); G.x.strokeStyle = 'rgba(196,255,62,.5)'; const x0 = A.X(paths[0][0].x * 100); G.x.beginPath(); G.x.moveTo(x0, A.T); G.x.lineTo(x0, G.H - A.B); G.x.stroke(); G.x.setLineDash([]); }
  }

  /* ---------- Saving ---------- */
  async function saveCsv() {
    const R = ST.R, rows = [['time_s', 'bar_height_m', R.view === 'front' ? 'bar_sideways_m' : 'bar_forward_m', 'bar_speed_mps', 'bar_accel_mps2', 'force_n', 'power_w', 'rep', 'estimated']];
    R.series.forEach((s, i) => { const r = R.reps.find(q => i >= q.a && i <= q.b); rows.push([s.t.toFixed(4), s.y.toFixed(4), s.x.toFixed(4), f(s.v, 4), f(s.a, 3), f(s.F, 1), f(s.P, 1), r ? (r.kind === 'jerk' ? 'jerk' : r.no) : '', s.est ? 1 : 0]); });
    rows.push([]); rows.push(['rep', 'kind', 'mean_speed_mps', 'peak_speed_mps', 'range_m', 'time_up_s', 'sticking_height_m', 'peak_force_n', 'mean_power_w', 'depth_hip_below_knee_cm', 'torso_lean_bottom_deg', 'bar_drift_m', 'symmetry']);
    for (const r of R.reps) rows.push([r.no, r.kind, f(r.mcv, 3), f(r.pv, 3), f(r.rom, 3), f(r.dur, 3), r.stick ? f(r.stick.h, 3) : '', f(r.Fpeak, 0), f(r.Pmean, 0), f(r.depthCm, 1), f(r.leanBottom, 1), f(r.drift, 3), r.sym ?? '']);
    await C.saveFile(`hoptics-${R.lift}-${new Date().toLocaleDateString('sv-SE')}.csv`, rows.map(r => r.join(',')).join('\n'), $('lShareMsg'));
  }
  function seekWait(v, t) { return new Promise(res => { let ok = false; const d = () => { if (!ok) { ok = true; res(); } }; v.addEventListener('seeked', d, {once: true}); setTimeout(d, 1500); try { v.currentTime = t; } catch (e) { d(); } }); }
  /* ---------- Share card (Camille Laurent, Mateo Ruiz): you pick the moment; only your strong points are shown ---------- */
  function positives(R) {
    const L = R.L, S = R.set, oly = L.kind === 'oly', reps = R.reps.filter(r => r.kind !== 'jerk'), best = reps.reduce((b, r) => (oly ? r.pv : r.mcv) > (oly ? b.pv : b.mcv) ? r : b, reps[0]);
    const prior = LS.get().hist.filter(h => h.lift === R.lift).slice(0, -1), out = [], add = (p, k, v, badge) => out.push({p, k, v, badge}), kg = v => `${f(v, v % 1 ? 1 : 0)} kg`;
    if (R.loadKg > 0 && prior.length && R.loadKg > Math.max(...prior.map(h => h.load || 0))) add(100, 'NEW HEAVIEST', kg(R.loadKg), 'NEW BEST');
    const same = prior.filter(h => (h.load || 0) >= (R.loadKg || 0) && fin(h.best)); if (R.loadKg > 0 && same.length && S.best > Math.max(...same.map(h => h.best))) add(90, 'FASTEST AT THIS WEIGHT', `${f(S.best)} m/s`, 'NEW BEST');
    if (fin(S.pct) && S.pct > 1.0) add(95, 'ABOVE YOUR BEST', `+${kg(R.loadKg - R.oneRM)}`, 'NEW BEST'); else if (fin(S.pct) && S.pct >= 0.9) add(78, 'OF YOUR MAX', `${Math.round(S.pct * 100)}%`);
    if (fin(S.estMax) && (!R.oneRM || S.estMax >= R.oneRM * 0.98)) add(80, 'EST. MAX TODAY', `≈${Math.round(S.estMax)} kg`);
    if (best && fin(best.depthCm) && best.depthCm >= 3 && R.lift === 'squat') add(75, 'DEPTH (EST.)', `✓ ${f(best.depthCm, 0)} cm below`);
    if (R.loadKg > 0 && R.bodyKg > 0 && R.loadKg / R.bodyKg >= 1) add(65, 'LIFTED', `${f(R.loadKg / R.bodyKg, 2)}× body weight`);
    if (fin(S.sym) && S.sym >= 85) add(62, 'SYMMETRY', `${S.sym}/100`);
    if (best) add(60, oly ? 'PEAK BAR SPEED' : 'MEAN SPEED UP', `${f(oly ? best.pv : best.mcv)} m/s`);
    if (reps.length >= 3 && fin(S.loss) && S.loss < 0.15) add(58, 'STEADY SET', `${reps.length} reps, ${Math.round(S.loss * 100)}% slowdown`);
    if (R.view !== 'front' && best && !oly && fin(best.xRange) && best.xRange < 0.04) add(57, 'BAR PATH', 'straight');
    if (best && fin(best.Ppeak)) add(55, 'PEAK POWER', `${f(best.Ppeak, 0)} W`);
    if (oly && best && fin(best.peakH)) add(54, 'BAR HEIGHT', `${f(best.peakH)} m`);
    if (reps.length >= 2) add(50, 'REPS', String(reps.length));
    if (best && fin(best.rom)) add(40, oly ? 'BAR TRAVEL' : 'RANGE', `${f(best.rom * 100, 0)} cm`);
    return out.sort((a, b) => b.p - a.p).slice(0, 6);
  }
  const CARD = {i: -1, busy: false, t: 0};
  let logoP = null; // the same mark as in the header, drawn smaller in the card's top right
  function cardLogo() { return logoP || (logoP = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'logo.svg'; })); }
  async function renderCard(i, cv) {
    const R = ST.R, v = $('lVid'); v.pause(); await seekWait(v, R.series[i].t);
    const c = cv || document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'); x.fillStyle = '#080b14'; x.fillRect(0, 0, 1080, 1350);
    const vh = 860, k = Math.min(1080 / ST.W, vh / ST.H), ox = (1080 - ST.W * k) / 2, oy = (vh - ST.H * k) / 2;
    x.drawImage(v, ox, oy, ST.W * k, ST.H * k); drawHudOn(x, 1080, vh, p => [ox + p[0] * k, oy + p[1] * k], i, 1.7, true);
    const logo = await cardLogo(); if (logo) x.drawImage(logo, 1080 - 36 - 76, 30, 76, 76);
    const pos = positives(R), badge = pos.find(p => p.badge);
    x.fillStyle = COL.ink; x.font = '700 60px "Chakra Petch", sans-serif'; x.fillText('HOP', 60, 950); x.fillStyle = COL.cy; x.fillText('TICS', 60 + x.measureText('HOP').width, 950);
    x.textAlign = 'right'; x.fillStyle = COL.ink; x.font = '700 34px "Chakra Petch", sans-serif'; x.fillText(`${R.L.name.toUpperCase()}${R.loadKg ? ' · ' + f(R.loadKg, R.loadKg % 1 ? 1 : 0) + ' KG' : ''}`, 1020, 945);
    if (badge) { x.font = '700 30px "Chakra Petch", sans-serif'; const w = x.measureText(badge.badge).width + 36; x.fillStyle = COL.li; x.beginPath(); x.roundRect ? x.roundRect(1020 - w, 124, w, 54, 27) : x.rect(1020 - w, 124, w, 54); x.fill(); x.fillStyle = '#0b1020'; x.fillText(badge.badge, 1002, 162); }
    x.textAlign = 'left';
    pos.forEach(({k: l, v: val}, n) => { const cx = 60 + (n % 2) * 510, cy = 1030 + Math.floor(n / 2) * 95; x.fillStyle = COL.mute; x.font = '600 24px "Chakra Petch", sans-serif'; x.fillText(l, cx, cy); x.fillStyle = n === 0 ? COL.cy : COL.ink; x.font = '700 40px "Chakra Petch", sans-serif'; x.fillText(val, cx, cy + 44); });
    x.fillStyle = COL.mute; x.font = '24px Barlow, sans-serif'; x.fillText(`${new Date().toLocaleDateString('sv-SE')} · estimates from video`, 60, 1325);
    return c;
  }
  function saveCard() {
    const R = ST.R, box = $('lCardBox'); if (!R || !R.reps.length) return;
    const reps = R.reps.filter(r => r.kind !== 'jerk'), oly = R.L.kind === 'oly', best = reps.reduce((b, r) => (oly ? r.pv : r.mcv) > (oly ? b.pv : b.mcv) ? r : b, reps[0]);
    const lo = Math.max(0, (reps[0].top ?? reps[0].a) - Math.round(R.fps * 0.5)), hi = Math.min(R.series.length - 1, (R.reps[R.reps.length - 1].catchI ?? R.reps[R.reps.length - 1].b) + Math.round(R.fps)), sl = $('lCardT');
    sl.min = lo; sl.max = hi; sl.step = 1; sl.value = CARD.i >= lo && CARD.i <= hi ? CARD.i : Math.min(hi, (best.catchI ?? best.b) + 2);
    $('lCardList').textContent = 'Showing your best: ' + positives(R).map(p => p.k.toLowerCase()).join(', ') + '.';
    box.classList.remove('hidden'); box.scrollIntoView({behavior: 'smooth', block: 'nearest'}); preview();
  }
  async function preview() {
    const i = +$('lCardT').value; CARD.i = i; if (CARD.busy) { CARD.again = true; return; } CARD.busy = true;
    try { await renderCard(i, $('lCardCv')); $('lCardWhen').textContent = `${ST.R.series[i].t.toFixed(2)} s`; } finally { CARD.busy = false; drawHud(); if (CARD.again) { CARD.again = false; preview(); } }
  }
  async function cardOut(share) {
    const c = await renderCard(CARD.i), blob = await new Promise(r => c.toBlob(r, 'image/png')); drawHud(); if (!blob) { $('lShareMsg').textContent = 'Could not create the card.'; return; }
    const name = `hoptics-${ST.R.lift}.png`, file = typeof File === 'function' ? new File([blob], name, {type: 'image/png'}) : null;
    if (share && file && navigator.canShare && navigator.canShare({files: [file]})) { try { await navigator.share({files: [file], title: 'Hoptics'}); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    C.saveFile(name, blob, $('lShareMsg'));
  }

  // The clip is built frame by frame (decode, draw the overlay, encode): nothing depends on the video playing in
  // real time, which phones may pause or slow down (that cut earlier clips short)
  let recording = false;
  // The whole analysed part with the overlay and the logo top left; with the beat, also a small fingerprint
  // bottom left and the sound, and it opens in a player first.
  async function saveClip(withBeat) {
    withBeat = withBeat === true;
    if (recording) return; const R = ST.R, msg = $('lShareMsg'), btn = $('lClip');
    const first = R.reps[0]; if (!first) return;
    const i0 = 0, i1 = R.series.length - 1, src = ST.src, SW = ST.W, SH = ST.H, first0 = ST.i0; // the whole part of the video that was analysed, with the overlay
    const tb = $('lClipTop'), bb = $('lBeatVid'); recording = true; btn.disabled = true; if (tb) tb.disabled = true; if (bb) bb.disabled = true; $('lVid').pause(); beatStop();
    const say = t => { msg.textContent = t; if (withBeat && $('lBeatTxt')) $('lBeatTxt').textContent = t; };
    try {
      if (!self.Mediabunny) await C.AirVideo.loadScript('lib/mediabunny.min.js');
      const buf = withBeat ? await liftBeat(R) : null, fp = withBeat ? liftPrint(R, document.createElement('canvas')) : null, im = await C.logo();
      const MB = self.Mediabunny, W = Math.min(1280, SW) & ~1, H = Math.round(W * SH / SW) & ~1, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = W / SW;
      const vcodec = await MB.getFirstEncodableVideoCodec(['avc', 'vp9', 'av1', 'vp8'], {width: W, height: H}); if (!vcodec) throw new Error('this browser cannot make videos');
      const mp4 = vcodec === 'avc' || vcodec === 'av1', out = new MB.Output({format: mp4 ? new MB.Mp4OutputFormat({fastStart: 'in-memory'}) : new MB.WebMOutputFormat(), target: new MB.BufferTarget()});
      const fps = Math.min(60, Math.round(R.fps || 30)), slow = R.L.kind === 'oly' && !withBeat ? 2 : 1, vsrc = new MB.CanvasSource(c, {codec: vcodec, bitrate: MB.QUALITY_HIGH}); // with the beat: real speed, so it stays in time
      out.addVideoTrack(vsrc, {frameRate: fps});
      const acodec = buf ? await MB.getFirstEncodableAudioCodec(mp4 ? ['aac', 'opus'] : ['opus'], {numberOfChannels: 2, sampleRate: buf.sampleRate}) : null;
      const asrc = acodec ? new MB.AudioBufferSource({codec: acodec, bitrate: 160e3}) : null; if (asrc) out.addAudioTrack(asrc);
      await out.start();
      const a = first0 + i0, b = first0 + i1, t0 = R.series[i0].t, sc = W / 760; let n = 0;
      try {
        for await (const {frame, time} of src.frames(a, b)) {
          src.draw(x, frame, W, H); frame.close();
          C.hudTop = Math.max(0, C.brandTop(W, H) - 12 * sc); drawHudOn(x, W, H, p => [p[0] * k, p[1] * k], idxAt(R, time), sc); C.hudTop = 0; C.brandOn(x, W, H, im, fp);
          for (let r = 0; r < slow; r++) { await vsrc.add((time - t0) * slow + r / fps, 1 / fps); }
          if (++n % 10 === 0) { const pc = Math.round((time - t0) / (R.series[i1].t - t0) * 100); say(`Making the ${withBeat ? 'video' : 'clip'}… ${pc}%`); if (tb) tb.textContent = `Saving… ${pc}%`; }
        }
      } finally { C.hudTop = 0; }
      vsrc.close();
      if (asrc) { const len = Math.min(buf.length, Math.round((R.series[i1].t - t0 + 1.5) * buf.sampleRate)), ab = new AudioBuffer({numberOfChannels: 2, length: len, sampleRate: buf.sampleRate}); for (let ch = 0; ch < 2; ch++) ab.copyToChannel(buf.getChannelData(ch).subarray(0, len), ch); await asrc.add(ab); asrc.close(); }
      await out.finalize();
      const blob = new Blob([out.target.buffer], {type: mp4 ? 'video/mp4' : 'video/webm'}), ext = mp4 ? 'mp4' : 'webm';
      if (withBeat) { say(`Your video with the beat is ready (${(blob.size / 1e6).toFixed(1)} MB${asrc ? '' : ', without sound: this browser cannot encode audio'}).`); C.previewVideo(blob, `hoptics-${R.lift}-with-beat.${ext}`, BEATL.plan ? BEATL.plan.summary.join(' · ') : ''); }
      else await C.saveFile(`hoptics-${R.lift}${slow > 1 ? '-slowmo' : ''}.${ext}`, blob, msg);
    } catch (e) { say('The video could not be made here: ' + (e.message || e)); }
    finally { recording = false; btn.disabled = false; if (bb) bb.disabled = false; if (tb) { tb.disabled = false; tb.textContent = 'Save clip'; } drawHud(); }
  }
  // ---------- the set's fingerprint and its beat ----------
  // The fingerprint: time runs clockwise from the top. The ring is the bar's height (out = up), coloured by its speed
  // (cyan fast, red slow), the spikes are the speed on the way up, gold stars are lockouts, red dots sticking points.
  // The core glows calm cyan for easy sets and hot magenta-red near your max with few reps (the same intensity as
  // the beat).
  function liftFacts(R) {
    const S = R.series, t0 = S[0].t, t1 = S[S.length - 1].t, oly = R.L.kind === 'oly';
    const reps = R.reps.map((r, k) => { const tTop = S[r.b].t, tBottom = S[r.a].t, prev = k ? S[R.reps[k - 1].b].t : t0; return {tTop, tBottom, tDown: Math.max(prev, tBottom - 1.5, t0), speed: oly ? r.pv : r.mcv}; });
    const set = R.set, rel = fin(set.velPct) ? set.velPct : fin(set.pct) ? set.pct : set.velPctOut === 'low' ? 0.3 : set.velPctOut === 'high' ? 1 : NaN;
    return {lift: R.lift, t0, t1, reps, rel, mainReps: R.reps.filter(r => r.kind !== 'jerk').length};
  }
  function liftPrint(R, c, big) {
    const N = big ? 2160 : 720, Hh = big ? 2700 : 720; c.width = N; c.height = Hh;
    const x = c.getContext('2d'), u = N / 360, cx = N / 2, cy = big ? N * 0.55 : N / 2, Rmax = N * (big ? 0.40 : 0.38), TAU = Math.PI * 2;
    const S = R.series, n = S.length, Fx = liftFacts(R), I = self.AirBeat ? AirBeat.liftIntensity(Fx.rel, Fx.mainReps) : 0.5, t0 = Fx.t0, T = (Fx.t1 - t0) || 1;
    const ang = t => -Math.PI / 2 + (t - t0) / T * TAU, at = (t, r) => [cx + Math.cos(ang(t)) * r, cy + Math.sin(ang(t)) * r];
    let seed = 11; for (const r of R.reps) seed = (seed * 31 + Math.round((r.mcv || r.pv || 0) * 1000)) % 2147483647; const rnd = () => (seed = (seed * 16807 + 7) % 2147483647) / 2147483647;
    const bg = x.createLinearGradient(0, 0, 0, Hh); bg.addColorStop(0, '#0a0f1f'); bg.addColorStop(1, '#04060c'); x.fillStyle = bg; x.fillRect(0, 0, N, Hh);
    const hot = `hsl(${Math.round(185 + 175 * I) % 360},95%,60%)`; // cyan (calm) → magenta → red (max) with intensity
    const gl = x.createRadialGradient(cx, cy, 0, cx, cy, Rmax * 1.35); gl.addColorStop(0, hot.replace('60%)', '60%,.30)').replace('hsl', 'hsla')); gl.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gl; x.fillRect(0, 0, N, Hh);
    for (let k = 0; k < 40; k++) { x.fillStyle = `rgba(255,255,255,${0.03 + rnd() * 0.06})`; x.beginPath(); x.arc(rnd() * N, rnd() * Hh, (0.4 + rnd() * 1.6) * u, 0, TAU); x.fill(); }
    const ys = S.map(s => s.y).filter(fin), y0 = Math.min(...ys), y1 = Math.max(...ys), vs = S.map(s => Math.abs(s.v)).filter(fin), vmax = Math.max(0.2, ...vs);
    const rad = s => Rmax * (0.42 + 0.5 * (fin(s.y) ? (s.y - y0) / ((y1 - y0) || 1) : 0));
    // spikes: speed on the way up
    x.lineCap = 'round';
    for (let i = 0; i < n; i += Math.max(1, Math.round(n / 360))) { const s = S[i]; if (!(s.v > 0.03)) continue; const r0 = Rmax * 0.30, r1 = r0 + Rmax * 0.10 * s.v / vmax + Rmax * 0.02; const [a1, b1] = at(s.t, r0), [a2, b2] = at(s.t, r1); x.strokeStyle = heatCol(s.v, 0, vmax).replace('hsl', 'hsla').replace('%)', '%,.75)'); x.lineWidth = 1.6 * u; x.beginPath(); x.moveTo(a1, b1); x.lineTo(a2, b2); x.stroke(); }
    // the ring: bar height, glow then line, coloured by speed
    for (const [w, al] of [[7, 0.12], [2.4, 0.95]]) for (let i = 1; i < n; i++) { const p = S[i - 1], q = S[i]; if (!fin(p.y) || !fin(q.y)) continue; const [ax, ay] = at(p.t, rad(p)), [bx, by] = at(q.t, rad(q)); x.strokeStyle = heatCol(Math.abs(q.v), 0, vmax).replace('hsl', 'hsla').replace('%)', `%,${al})`); x.lineWidth = w * u; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); }
    // lockouts and sticking points
    const star = (px, py, r) => { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } x.closePath(); x.fill(); };
    for (const r of R.reps) { const s = S[r.b]; const [px, py] = at(s.t, rad(s) + 12 * u); x.fillStyle = '#ffcf3e'; x.shadowColor = '#ffcf3e'; x.shadowBlur = 10 * u; star(px, py, (6 + 6 * I) * u); x.shadowBlur = 0;
      if (r.stick) { const q = S[r.stick.i]; if (q) { const [sx, sy] = at(q.t, rad(q)); x.fillStyle = COL.bad; x.beginPath(); x.arc(sx, sy, 4.5 * u, 0, TAU); x.fill(); } } }
    // core: intensity (size, colour and jagged edge when it is chaotic)
    const cr = Rmax * (0.12 + 0.12 * I), cg = x.createRadialGradient(cx, cy, 0, cx, cy, cr); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.35, hot); cg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = cg; x.beginPath(); const spikes = 12 + Math.round(24 * I); for (let k = 0; k <= spikes * 2; k++) { const a = k / (spikes * 2) * TAU, rr = cr * (k % 2 ? 1 - 0.45 * I * (0.5 + rnd() * 0.5) : 1); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill();
    if (big) {
      x.fillStyle = '#e9f0ff'; x.font = `700 ${34 * u}px "Chakra Petch", sans-serif`; x.fillText('HOP', 40 * u, 52 * u); x.fillStyle = '#3ef2ff'; x.fillText('TICS', 40 * u + x.measureText('HOP').width, 52 * u);
      x.fillStyle = '#e9f0ff'; x.textAlign = 'center'; x.font = `700 ${22 * u}px "Chakra Petch", sans-serif`;
      x.fillText(`${R.L.name.toUpperCase()}${R.loadKg ? ' · ' + f(R.loadKg, R.loadKg % 1 ? 1 : 0) + ' KG' : ''} · ${Fx.mainReps} REP${Fx.mainReps === 1 ? '' : 'S'}`, cx, Hh - 120 * u);
      x.fillStyle = '#9aa6c8'; x.font = `${15 * u}px Barlow, sans-serif`; x.fillText(`Intensity ${Math.round(I * 100)}/100 · ${new Date().toLocaleDateString('sv-SE')} · a picture unique to this set`, cx, Hh - 88 * u); x.textAlign = 'left';
    }
    return c;
  }
  const BEATL = {forR: null, buf: null, plan: null, src: null, ctx: null};
  async function liftBeat(R) {
    if (BEATL.forR === R && BEATL.buf) return BEATL.buf;
    await C.AirVideo.loadScript('beatkit.js'); await C.AirVideo.loadScript('beat.js');
    const P = AirBeat.planLift(liftFacts(R)); BEATL.buf = await AirBeat.render(P); BEATL.forR = R; BEATL.plan = P;
    if ($('lBeatTxt')) $('lBeatTxt').textContent = P.summary.join(' · ') + '.';
    return BEATL.buf;
  }
  function beatStop() { if (BEATL.src) { try { BEATL.src.stop(); } catch (e) {} BEATL.src = null; } if ($('lBeat')) $('lBeat').textContent = '▶ Play your beat'; }
  async function beatPlay() {
    const R = ST.R, v = $('lVid'), btn = $('lBeat'); if (BEATL.src) { beatStop(); v.pause(); return; }
    btn.disabled = true; try {
      const buf = await liftBeat(R); const ctx = BEATL.ctx || (BEATL.ctx = new AudioContext()); await ctx.resume();
      ST.rate = 1; v.playbackRate = 1; for (const c of document.querySelectorAll('[data-lr]')) c.setAttribute('aria-pressed', +c.dataset.lr === 1);
      const t0 = R.series[0].t; v.currentTime = t0; await new Promise(r => v.addEventListener('seeked', r, {once: true}));
      const s = ctx.createBufferSource(); s.buffer = buf; s.connect(ctx.destination); BEATL.src = s; s.onended = () => { if (BEATL.src === s) beatStop(); };
      await v.play().catch(() => {}); s.start(0, Math.max(0, v.currentTime - t0)); btn.textContent = '■ Stop beat';
    } catch (e) { $('lBeatTxt').textContent = 'Could not play the beat: ' + (e.message || e); } finally { btn.disabled = false; }
  }


  root.HopLift = {mount, home}; // _ST/_core: read by the automated tests
})(self);
