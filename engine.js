// Physics engine for the sports video analyser.
// Pure functions: frames of pose landmarks in, metrics + time series out.
// Image coordinates: x right, y DOWN, pixels. Output heights/velocities use y UP, metres.
(function (root) {
  'use strict';
  const G = 9.81;
  const L = {nose:0, lEar:7, rEar:8, lSh:11, rSh:12, lEl:13, rEl:14, lWr:15, rWr:16, lIdx:19, rIdx:20,
    lHip:23, rHip:24, lKn:25, rKn:26, lAn:27, rAn:28, lHeel:29, rHeel:30, lToe:31, rToe:32};

  // de Leva (1996) segment mass fractions and CoM position from proximal end.
  const SEGMENTS = [
    // [proximal, distal, massFraction, comFromProximal]
    ['head', null, 0.0694, 0],
    ['trunk', null, 0.4346, 0.45],
    [L.lSh, L.lEl, 0.0271, 0.577], [L.rSh, L.rEl, 0.0271, 0.577],
    [L.lEl, L.lWr, 0.0162, 0.457], [L.rEl, L.rWr, 0.0162, 0.457],
    [L.lWr, L.lIdx, 0.0061, 0.79], [L.rWr, L.rIdx, 0.0061, 0.79],
    [L.lHip, L.lKn, 0.1416, 0.4095], [L.rHip, L.rKn, 0.1416, 0.4095],
    [L.lKn, L.lAn, 0.0433, 0.4459], [L.rKn, L.rAn, 0.0433, 0.4459],
    [L.lHeel, L.lToe, 0.0137, 0.44], [L.rHeel, L.rToe, 0.0137, 0.44],
  ];
  // Upright body proportions (fraction of standing height) for the ankle->nose chain.
  const CHAIN_FRACTION = 0.889;

  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const median = arr => { const s = arr.filter(Number.isFinite).sort((a, b) => a - b); if (!s.length) return NaN; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const mean = arr => { const s = arr.filter(Number.isFinite); return s.length ? s.reduce((a, b) => a + b, 0) / s.length : NaN; };

  // Fill frames where detection failed by linear interpolation between good frames.
  function fillGaps(frames) {
    const good = frames.map((f, i) => f.ok ? i : -1).filter(i => i >= 0);
    if (good.length < 5) throw new Error('The athlete was found in too few frames. Try a clearer clip or tap the athlete again.');
    const out = frames.map(f => ({...f}));
    for (let i = 0; i < out.length; i++) {
      if (out[i].ok) continue;
      let a = -1, b = -1;
      for (let k = i - 1; k >= 0; k--) if (frames[k].ok) { a = k; break; }
      for (let k = i + 1; k < frames.length; k++) if (frames[k].ok) { b = k; break; }
      const src = a < 0 ? frames[b] : b < 0 ? frames[a] : null;
      if (src) { out[i] = {...out[i], lm: src.lm, w: src.w, filled: true}; continue; }
      const f = (i - a) / (b - a);
      out[i] = {...out[i], filled: true,
        lm: frames[a].lm.map((p, j) => [p[0] + (frames[b].lm[j][0] - p[0]) * f, p[1] + (frames[b].lm[j][1] - p[1]) * f, Math.min(p[2], frames[b].lm[j][2])]),
        w: frames[a].w && frames[b].w ? frames[a].w.map((p, j) => p.map((v, c) => v + (frames[b].w[j][c] - v) * f)) : (frames[a].w || frames[b].w)};
    }
    return out;
  }

  // Whole-body centre of mass in image pixels.
  function centreOfMass(lm) {
    let x = 0, y = 0;
    for (const [p, d, m, c] of SEGMENTS) {
      let pt;
      if (p === 'head') pt = mid(lm[L.lEar], lm[L.rEar]);
      else if (p === 'trunk') pt = lerp(mid(lm[L.lSh], lm[L.rSh]), mid(lm[L.lHip], lm[L.rHip]), c);
      else pt = lerp(lm[p], lm[d], c);
      x += pt[0] * m; y += pt[1] * m;
    }
    return [x, y];
  }

  // Pixels per metre from body height: segment chain is length-invariant to joint flexion.
  function pixelsPerMetre(frames, heightM) {
    const chains = frames.filter(f => !f.filled).map(f => {
      const lm = f.lm;
      const shank = Math.max(dist(lm[L.lKn], lm[L.lAn]), dist(lm[L.rKn], lm[L.rAn]));
      const thigh = Math.max(dist(lm[L.lHip], lm[L.lKn]), dist(lm[L.rHip], lm[L.rKn]));
      const trunk = dist(mid(lm[L.lSh], lm[L.rSh]), mid(lm[L.lHip], lm[L.rHip]));
      const neck = dist(mid(lm[L.lSh], lm[L.rSh]), lm[L.nose]);
      return shank + thigh + trunk + neck;
    }).sort((a, b) => a - b);
    // Upper quartile: frames where segments are least foreshortened.
    const px = chains[Math.floor(chains.length * 0.75)];
    return px / (CHAIN_FRACTION * heightM);
  }

  // 2nd-order Butterworth low-pass, run forwards and backwards (zero lag).
  function butterFiltfilt(x, fs, fc) {
    if (fc >= fs / 2.2 || x.length < 6) return x.slice();
    const K = Math.tan(Math.PI * fc / fs), r2 = Math.SQRT2;
    const n = 1 / (1 + r2 * K + K * K);
    const b0 = K * K * n, b1 = 2 * b0, b2 = b0, a1 = 2 * (K * K - 1) * n, a2 = (1 - r2 * K + K * K) * n;
    const pad = Math.min(x.length - 1, Math.ceil(3 * fs / fc));
    const ext = [];
    for (let i = pad; i > 0; i--) ext.push(2 * x[0] - x[i]);
    ext.push(...x);
    for (let i = 1; i <= pad; i++) ext.push(2 * x[x.length - 1] - x[x.length - 1 - i]);
    const run = s => { const y = new Array(s.length); let x1 = s[0], x2 = s[0], y1 = s[0], y2 = s[0];
      for (let i = 0; i < s.length; i++) { const v = b0 * s[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = s[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
    const f = run(run(ext).reverse()).reverse();
    return f.slice(pad, pad + x.length);
  }

  function derivative(v, t) {
    const n = v.length, d = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      d[i] = (v[b] - v[a]) / (t[b] - t[a]);
    }
    return d;
  }

  // Least squares polynomial fit (degree 1 or 2) of y over t.
  function polyfit(t, y, deg) {
    const m = deg + 1, A = Array.from({length: m}, () => new Array(m).fill(0)), B = new Array(m).fill(0);
    for (let i = 0; i < t.length; i++) for (let r = 0; r < m; r++) { B[r] += y[i] * t[i] ** r; for (let c = 0; c < m; c++) A[r][c] += t[i] ** (r + c); }
    for (let c = 0; c < m; c++) { let p = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
      for (let r = 0; r < m; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < m; k++) A[r][k] -= f * A[c][k]; B[r] -= f * B[c]; } }
    return B.map((b, i) => b / A[i][i]);
  }

  function angle3(a, b, c) {
    const u = a.map((v, i) => v - b[i]), w = c.map((v, i) => v - b[i]);
    const dot = u.reduce((s, v, i) => s + v * w[i], 0), nu = Math.hypot(...u), nw = Math.hypot(...w);
    return Math.acos(Math.max(-1, Math.min(1, dot / (nu * nw)))) * 180 / Math.PI;
  }

  function kneeFlexion(f) {
    const src = f.w || f.lm.map(p => [p[0], p[1], 0]);
    const l = 180 - angle3(src[L.lHip], src[L.lKn], src[L.lAn]);
    const r = 180 - angle3(src[L.rHip], src[L.rKn], src[L.rAn]);
    return [l, r];
  }

  // Detect takeoff and landing frame indices from foot and CoM motion.
  function detectEvents(t, footY, footX, comVy, s) {
    const n = t.length;
    const fvy = derivative(footY, t).map(v => v / s);   // m/s, +down
    const fvx = derivative(footX, t).map(v => v / s);
    const speed = fvy.map((v, i) => Math.hypot(v, fvx[i]));
    // Landing: around the fastest downward CoM speed, the first frame where the feet stop falling.
    let peak = 0; for (let i = 1; i < n; i++) if (comVy[i] > comVy[peak]) peak = i;
    let peakFoot = 0; for (let i = Math.max(0, peak - Math.round(n * 0.1)); i <= Math.min(n - 1, peak + 2); i++) if (fvy[i] > fvy[peakFoot] || peakFoot === 0) peakFoot = i;
    let landing = peak;
    for (let i = peakFoot; i < Math.min(n, peak + 6); i++) { if (fvy[i] < 0.3 * fvy[peakFoot]) { landing = i; break; } }
    // Takeoff: walking back from landing, the last frame where the feet were still.
    const thr = 0.8;
    let takeoff = 0;
    for (let i = landing - 2; i > 0; i--) { if (speed[i] < thr && speed[i - 1] < thr) { takeoff = i; break; } }
    return {takeoff, landing, footSpeed: speed};
  }

  // Refine events with physics: in flight the CoM follows a parabola exactly.
  // Fit the middle of the rough flight, then grow outwards while the raw CoM still fits.
  function refineEvents(t, com, ev, s) {
    let {takeoff: T, landing: Lnd} = ev;
    const span = Lnd - T;
    if (span < 6) return ev;
    const m = Math.max(1, Math.round(span * 0.2));
    const core = []; for (let i = T + m; i <= Lnd - m; i++) core.push(i);
    if (core.length < 4) return ev;
    const t0 = t[core[0]];
    const px = polyfit(core.map(i => t[i] - t0), core.map(i => com[i][0]), 1);
    const py = polyfit(core.map(i => t[i] - t0), core.map(i => com[i][1]), 2);
    const res = core.map(i => { const u = t[i] - t0; return Math.hypot(com[i][0] - (px[0] + px[1] * u), com[i][1] - (py[0] + py[1] * u + py[2] * u * u)); });
    const tol = Math.max(0.02 * s, 3 * median(res));
    const dev = i => { const u = t[i] - t0; return Math.hypot(com[i][0] - (px[0] + px[1] * u), com[i][1] - (py[0] + py[1] * u + py[2] * u * u)); };
    // Need two frames in a row outside tolerance to end the flight (robust to single noisy frames).
    let a = core[0];
    while (a - 1 >= 0 && !(dev(a - 1) > tol && (a - 2 < 0 || dev(a - 2) > tol))) a--;
    let b = core[core.length - 1];
    while (b + 1 < t.length && !(dev(b + 1) > tol && (b + 2 >= t.length || dev(b + 2) > tol))) b++;
    // Takeoff = last support frame, landing = first contact frame.
    return {...ev, takeoff: Math.max(0, a - 1), landing: Math.min(t.length - 1, b + 1)};
  }

  // Final, sharp refinement with the raw foot contact point: contact begins the frame the
  // lowest foot point reaches the landing surface; takeoff ends the last frame it sits on the
  // support surface.
  function refineWithFeet(t, foot, ev, s) {
    const n = t.length, dt = median(t.slice(1).map((v, i) => v - t[i]));
    const win = k => Math.max(2, Math.round(k / dt));
    let {takeoff: T, landing: Lnd} = ev;
    const after = foot.slice(Lnd + 1, Math.min(n, Lnd + 1 + win(0.2)));
    const before = foot.slice(Math.max(0, T - win(0.25)), Math.max(1, T - win(0.03)));
    if (after.length >= 2) {
      const gy = median(after.map(p => p[1]));
      const noise = Math.sqrt(mean(after.map(p => (p[1] - gy) ** 2)));
      const tol = Math.min(0.04 * s, Math.max(0.01 * s, 3 * noise));
      for (let i = Math.max(T + 2, Lnd - win(0.12)); i <= Math.min(n - 1, Lnd + win(0.05)); i++) { if (foot[i][1] >= gy - tol) { Lnd = i; break; } }
    }
    if (before.length >= 2) {
      const sx = median(before.map(p => p[0])), sy = median(before.map(p => p[1]));
      const noise = Math.sqrt(mean(before.map(p => (p[0] - sx) ** 2 + (p[1] - sy) ** 2)));
      const tol = Math.min(0.05 * s, Math.max(0.012 * s, 3 * noise));
      let last = T;
      for (let i = Math.max(0, T - win(0.03)); i < Lnd - 1; i++) { if (Math.hypot(foot[i][0] - sx, foot[i][1] - sy) <= tol) last = i; else if (i > T) break; }
      T = last;
      // Slow departures (stepping off a ledge) cross the noise band late: extrapolate the
      // first airborne frames back to where the foot actually began to leave.
      const idx = []; for (let i = T + 1; i <= Math.min(Lnd - 2, T + 4); i++) idx.push(i);
      if (idx.length >= 3) {
        const d = idx.map(i => Math.hypot(foot[i][0] - sx, foot[i][1] - sy));
        const [a0, b0] = polyfit(idx.map(i => t[i]), d, 1);
        if (b0 > 0) { const t0 = -a0 / b0; let k = T; while (k > 0 && t[k] > t0 && (T - k) * dt < 0.04) k--; T = k; }
      }
    }
    return {...ev, takeoff: T, landing: Lnd};
  }

  function core(frames, opts, s) {
    const {massKg, type, fps} = opts;
    const n = frames.length;
    const t = frames.map(f => f.t - frames[0].t);
    const fsEff = 1 / median(t.slice(1).map((v, i) => v - t[i]));
    const com = frames.map(f => centreOfMass(f.lm));
    let cx = butterFiltfilt(com.map(c => c[0]), fsEff, 8);
    let cy = butterFiltfilt(com.map(c => c[1]), fsEff, 8);
    // Ground contact point: lowest foot landmark; x averaged over foot points near that level
    // so it does not jump between heel and toe on a flat foot.
    const foot = frames.map(f => { const pts = [L.lHeel, L.rHeel, L.lToe, L.rToe].map(i => f.lm[i]); const y = Math.max(...pts.map(p => p[1]));
      const near = pts.filter(p => p[1] >= y - 0.03 * s); return [mean(near.map(p => p[0])), y]; });
    const footY = butterFiltfilt(foot.map(p => p[1]), fsEff, 10);
    const footX = butterFiltfilt(foot.map(p => p[0]), fsEff, 10);
    let vy = derivative(cy, t).map(v => v / s);          // m/s, +down
    const ev = opts.events ? {...opts.events} : refineWithFeet(t, foot, refineEvents(t, com, detectEvents(t, footY, footX, vy, s), s), s);
    const {takeoff, landing} = ev;
    // Contact-aware smoothing: strong smoothing in flight and support (removes tracking jitter),
    // almost none in the ~80 ms around contact so the real impact is not flattened.
    const tc = t[landing] - 0.5 / fsEff;
    const w = t.map(tt => { const d = Math.abs(tt - tc); return d <= 0.08 ? 1 : d >= 0.14 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * (d - 0.08) / 0.06); });
    const fcHi = Math.min(25, fsEff / 2.5);
    const blend = (lo, hi) => lo.map((v, i) => v * (1 - w[i]) + hi[i] * w[i]);
    cx = blend(cx, butterFiltfilt(com.map(c => c[0]), fsEff, fcHi));
    cy = blend(cy, butterFiltfilt(com.map(c => c[1]), fsEff, fcHi));
    vy = derivative(cy, t).map(v => v / s);
    const vx = derivative(cx, t).map(v => v / s);
    const ayRaw = derivative(vy, t);
    const ay = blend(butterFiltfilt(ayRaw, fsEff, 6), butterFiltfilt(ayRaw, fsEff, fcHi)); // m/s^2, +down
    const groundY = footY[Math.min(n - 1, landing + 1)];

    // Flight: fit a parabola to the raw (unfiltered) CoM between takeoff and landing.
    const fl = []; for (let i = takeoff + 1; i <= landing - 1; i++) fl.push(i);
    let fit = null, v0 = null, vImp = null, gMeasured = NaN;
    if (fl.length >= 4) {
      const ft = fl.map(i => t[i] - t[takeoff]);
      const px = polyfit(ft, fl.map(i => com[i][0]), 1);
      const py = polyfit(ft, fl.map(i => com[i][1]), 2);
      fit = {t0: t[takeoff], px, py};
      gMeasured = 2 * py[2] / s;
      const tl = t[landing] - 0.5 / fsEff - t[takeoff];
      v0 = [px[1] / s, -py[1] / s];
      vImp = [px[1] / s, -(py[1] + 2 * py[2] * tl) / s];
    } else {
      v0 = [vx[takeoff + 1] || 0, -(vy[takeoff + 1] || 0)];
      vImp = [vx[landing], -vy[landing]];
    }
    // Events are frames; the real instants lie between support and flight frames.
    let flightTime = Math.max(0, t[landing] - t[takeoff] - 1 / fsEff);
    // Stepping off a ledge: flight starts where the fitted arc has its top (vertical speed ~0).
    // The feet leave too gently to see that moment directly, so use the arc.
    if (fit && type === 'drop') {
      const tApex = -fit.py[1] / (2 * fit.py[2]);
      if (tApex < 0 && tApex > -0.1) flightTime = (t[landing] - 0.5 / fsEff) - (t[takeoff] + tApex);
    }
    const dirX = Math.sign(footX[landing] - footX[takeoff]) || 1;
    const takeoffAngle = Math.atan2(v0[1], Math.abs(v0[0])) * 180 / Math.PI;
    const takeoffSpeed = Math.hypot(...v0);
    const impactSpeed = Math.hypot(...vImp);
    const impactVy = Math.abs(vImp[1]);

    const apexIdx = fl.length ? fl.reduce((a, i) => cy[i] < cy[a] ? i : a, fl[0]) : takeoff;
    const apexRise = (cy[takeoff] - cy[apexIdx]) / s;
    const comDrop = (cy[landing] - cy[takeoff]) / s;
    const footDrop = (footY[landing] - footY[takeoff]) / s;
    const horizDist = Math.abs(footX[landing] - footX[takeoff]) / s;

    // Landing absorption: CoM keeps going down after contact until its lowest point.
    const maxK = Math.min(n - 1, landing + Math.round(fsEff * 0.8));
    // Lowest point = where the CoM stops moving down (first time downward speed drops below 0.1 m/s).
    let low = maxK; for (let i = landing + 1; i <= maxK; i++) { if (vy[i] <= 0.1) { low = i; break; } }
    const absorbDist = Math.max(0, (cy[low] - cy[landing]) / s);
    const absorbTime = t[low] - t[landing];
    let grfAvg = NaN, grfPeakLo = NaN, grfPeakHi = NaN;
    if (absorbTime > 0 && absorbDist > 0.02) {
      const aTime = impactVy / absorbTime;                 // impulse estimate
      const aDist = impactVy * impactVy / (2 * absorbDist); // work-energy estimate
      const aAvg = (aTime + aDist) / 2;
      grfAvg = aAvg / G + 1;                               // ground reaction, body weights
      grfPeakLo = grfAvg;                                   // a peak is never below the average
      grfPeakHi = 2 * (Math.max(aTime, aDist) / G) + 1;
    }
    const grfPeak = Number.isFinite(grfAvg) ? (Math.PI / 2) * (grfAvg - 1) + 1 : NaN;
    let flexContact = kneeFlexion(frames[landing]);
    let flexMax = [0, 0];
    for (let i = landing; i <= Math.min(n - 1, low + 2); i++) { const k = kneeFlexion(frames[i]); flexMax = [Math.max(flexMax[0], k[0]), Math.max(flexMax[1], k[1])]; }
    const energyPerKg = 0.5 * impactSpeed ** 2 + G * absorbDist; // J/kg absorbed on landing

    // Confidence.
    const vis = mean(frames.filter(f => !f.filled).map(f => mean(f.lm.map(p => p[2]))));
    const filledShare = frames.filter(f => f.filled).length / n;
    const gErr = Number.isFinite(gMeasured) ? Math.abs(gMeasured - G) / G : NaN;
    const scaleOK = Number.isFinite(gErr) ? (gErr < 0.12 ? 'high' : gErr < 0.25 ? 'medium' : 'low') : 'low';
    const poseOK = vis > 0.8 && filledShare < 0.05 ? 'high' : vis > 0.6 && filledShare < 0.2 ? 'medium' : 'low';
    const fpsOK = fps >= 200 ? 'high' : fps >= 110 ? 'medium' : 'low';
    const lvl = {low: 0, medium: 1, high: 2}, name = ['low', 'medium', 'high'];
    const minOf = (...a) => name[Math.min(...a.map(x => lvl[x]))];
    const contactFrames = absorbTime * fsEff;
    const landingOK = minOf(fpsOK, poseOK, contactFrames >= 6 ? 'high' : contactFrames >= 3 ? 'medium' : 'low');
    const warnings = [];
    if (fl.length < 4) warnings.push('Very short flight phase: takeoff and impact speeds are rough.');
    if (scaleOK === 'low' && Number.isFinite(gMeasured)) warnings.push(`The flight arc implies gravity of ${gMeasured.toFixed(1)} m/s² instead of 9.81, so distances may be off by about ${Math.round(gErr * 100)}%. Check the height you entered and that the camera was side-on.`);
    if (filledShare > 0.1) warnings.push(`The athlete was lost in ${Math.round(filledShare * 100)}% of frames; those were interpolated.`);
    if (fps < 110) warnings.push('60 fps footage: landing forces are estimates with wide ranges. Film at 120 fps or more for tighter numbers.');
    if (!(absorbDist > 0.02)) warnings.push('Almost no downward movement after contact was found, so landing force could not be estimated.');

    const metrics = {
      type, flightTime, takeoffAngle, takeoffSpeed, impactSpeed, impactVy,
      apexRise, comDrop, footDrop, horizDist,
      absorbDist, absorbTime, grfAvg, grfPeak, grfPeakLo, grfPeakHi,
      kneeFlexContact: flexContact, kneeFlexMax: flexMax,
      energyPerKg, energy: massKg ? energyPerKg * massKg : NaN,
      forcePeakN: massKg && Number.isFinite(grfPeak) ? grfPeak * massKg * G : NaN,
      gMeasured, scalePxPerM: s,
      confidence: {pose: poseOK, scale: scaleOK, fps: fpsOK, landing: landingOK, flight: minOf(poseOK, fl.length >= 6 ? 'high' : fl.length >= 4 ? 'medium' : 'low')},
      warnings,
    };
    const series = t.map((tt, i) => ({
      t: tt, time: frames[i].t,
      comX: cx[i], comY: cy[i], rawCom: com[i],
      height: (groundY - cy[i]) / s,
      vUp: -vy[i], vX: vx[i] * dirX, speed: Math.hypot(vx[i], vy[i]),
      grf: -ay[i] / G + 1,
      footX: footX[i], footY: footY[i],
      knee: kneeFlexion(frames[i]),
      filled: !!frames[i].filled,
    }));
    return {metrics, series, events: {takeoff, landing, apex: apexIdx, low}, fit, frames, fs: fsEff, flightFrames: fl.length};
  }

  // Full analysis: clean the tracks, analyse with the height scale, then refine the scale with
  // gravity measured from the flight arc when the flight is long and clean enough to trust.
  function analyse(rawFrames, opts) {
    const cleaned = cleanTracks(rawFrames);
    const frames = fillGaps(cleaned.frames);
    const sH = pixelsPerMetre(frames, opts.heightM);
    let r = core(frames, opts, sH);
    const gPx = r.fit ? 2 * r.fit.py[2] : NaN;
    let wG = 0, sG = NaN;
    if (Number.isFinite(gPx) && gPx > 0) {
      sG = gPx / G;
      const ratio = sG / sH;
      // Trust gravity more with longer flights; never when it disagrees wildly with height.
      wG = 0.6 * Math.max(0, Math.min(1, (r.flightFrames - 8) / 30)) * (ratio > 0.75 && ratio < 1.33 ? 1 : 0);
      if (wG > 0) r = core(frames, {...opts, events: r.events}, Math.exp((1 - wG) * Math.log(sH) + wG * Math.log(sG)));
    }
    const m = r.metrics;
    m.scaleFromHeight = sH; m.scaleFromGravity = sG; m.gravityWeight = wG;
    m.scaleSource = wG > 0 ? 'height and flight arc' : 'body height';
    m.repairs = cleaned.stats;
    const maxKnee = Math.max(...m.kneeFlexMax);
    m.controlled = Number.isFinite(m.grfAvg) && m.grfAvg <= 4.5 && maxKnee >= 60;
    // Tracking quality is only surfaced when it is poor.
    const lost = frames.filter(f => f.filled).length / frames.length;
    m.trackingPoor = lost > 0.15 || cleaned.stats.pointShare > 0.08 || m.confidence.pose === 'low';
    m.warnings = m.warnings.filter(x => !/lost in/.test(x));
    if (m.trackingPoor) m.warnings.unshift(`Tracking was difficult in this clip (${Math.round(lost * 100)}% of frames lost, ${cleaned.stats.points} points repaired), so numbers are less reliable. Better light, a contrasting outfit and a still camera help.`);
    return r;
  }

  // ---------- Tracking cleanup ----------
  const LIMBS = [
    [[L.lKn, L.lAn, L.lHeel, L.lToe], [L.rKn, L.rAn, L.rHeel, L.rToe]],
    [[L.lEl, L.lWr, L.lIdx, 17, 21], [L.rEl, L.rWr, L.rIdx, 18, 22]],
  ];
  const BONES = [[L.lHip, L.lKn], [L.rHip, L.rKn], [L.lKn, L.lAn], [L.rKn, L.rAn], [L.lSh, L.lEl], [L.rSh, L.rEl], [L.lEl, L.lWr], [L.rEl, L.rWr]];

  function cleanTracks(raw) {
    const frames = raw.map(f => f.ok ? {...f, lm: f.lm.map(p => p.slice()), w: f.w ? f.w.map(p => p.slice()) : null} : {...f});
    const okIdx = frames.map((f, i) => f.ok ? i : -1).filter(i => i >= 0);
    const stats = {swaps: 0, points: 0, frames: 0, pointShare: 0};
    if (okIdx.length < 5) return {frames, stats};
    const body = median(okIdx.map(i => { const lm = frames[i].lm; return dist(mid(lm[L.lSh], lm[L.rSh]), mid(lm[L.lHip], lm[L.rHip])) / 0.288; }));
    const dtMed = median(okIdx.slice(1).map((v, k) => frames[v].t - frames[okIdx[k]].t));

    // 1. Left/right swaps. Predict each limb from the previous two frames (constant velocity).
    // A swap is fixed only when the swapped assignment fits the prediction far better. A real
    // 180/360 turn changes sides gradually, so the prediction follows it and nothing is swapped.
    for (let k = 2; k < okIdx.length; k++) {
      const i = okIdx[k], a = frames[okIdx[k - 1]].lm, b = frames[okIdx[k - 2]].lm, cur = frames[i].lm;
      const pred = j => [a[j][0] + 0.5 * (a[j][0] - b[j][0]), a[j][1] + 0.5 * (a[j][1] - b[j][1])];
      for (const [Lg, Rg] of LIMBS) {
        let keep = 0, swap = 0;
        Lg.forEach((l, q) => { const r = Rg[q]; keep += dist(cur[l], pred(l)) + dist(cur[r], pred(r)); swap += dist(cur[l], pred(r)) + dist(cur[r], pred(l)); });
        if (swap < 0.45 * keep && keep > 0.12 * body * Lg.length) {
          Lg.forEach((l, q) => { const r = Rg[q]; [cur[l], cur[r]] = [cur[r], cur[l]]; if (frames[i].w) [frames[i].w[l], frames[i].w[r]] = [frames[i].w[r], frames[i].w[l]]; });
          stats.swaps++;
        }
      }
    }

    // 2. Spikes: a point far from the median of its neighbours in time (Hampel filter).
    // The threshold scales with how fast that point is moving, so fast but smooth motion is kept.
    const bad = frames.map(() => new Array(33).fill(false));
    const W = 3;
    for (let j = 0; j < 33; j++) {
      for (let k = 0; k < okIdx.length; k++) {
        const lo = Math.max(0, k - W), hi = Math.min(okIdx.length - 1, k + W);
        const nb = []; for (let q = lo; q <= hi; q++) if (q !== k) nb.push(frames[okIdx[q]].lm[j]);
        if (nb.length < 3) continue;
        const mx = median(nb.map(p => p[0])), my = median(nb.map(p => p[1]));
        const spread = median(nb.map(p => Math.hypot(p[0] - mx, p[1] - my)));
        const p = frames[okIdx[k]].lm[j];
        const d = Math.hypot(p[0] - mx, p[1] - my);
        if (d > Math.max(0.12 * body, 4 * spread + 0.05 * body)) bad[okIdx[k]][j] = true;
      }
    }
    // A frame where many points jump at once is a lost athlete: drop the whole frame.
    for (const i of okIdx) {
      const nBad = bad[i].filter(Boolean).length;
      if (nBad >= 12) { frames[i].ok = false; stats.frames++; }
    }
    const good = j => frames.map((f, i) => f.ok && !bad[i][j] ? i : -1).filter(i => i >= 0);
    for (let j = 0; j < 33; j++) {
      const g = good(j);
      for (const i of okIdx) {
        if (!frames[i].ok || !bad[i][j]) continue;
        let a = -1, b = -1;
        for (const q of g) { if (q < i) a = q; else if (q > i) { b = q; break; } }
        if (a < 0 && b < 0) continue;
        const pa = frames[a < 0 ? b : a].lm[j], pb = frames[b < 0 ? a : b].lm[j];
        const f = a < 0 || b < 0 ? 0 : (frames[i].t - frames[a].t) / (frames[b].t - frames[a].t);
        frames[i].lm[j] = [pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f, Math.min(pa[2], pb[2]) * 0.9];
        if (frames[i].w && frames[a < 0 ? b : a].w && frames[b < 0 ? a : b].w) {
          const wa = frames[a < 0 ? b : a].w[j], wb = frames[b < 0 ? a : b].w[j];
          frames[i].w[j] = wa.map((v, c) => v + (wb[c] - v) * f);
        }
        stats.points++;
      }
    }

    // 3. Bones may look shorter (turned away from the camera) but never much longer.
    for (const [pj, dj] of BONES) {
      const lens = okIdx.filter(i => frames[i].ok).map(i => dist(frames[i].lm[pj], frames[i].lm[dj])).sort((x, y) => x - y);
      const ref = lens[Math.floor(lens.length * 0.9)];
      for (const i of okIdx) {
        if (!frames[i].ok) continue;
        const P = frames[i].lm[pj], D = frames[i].lm[dj], len = dist(P, D);
        if (len > 1.25 * ref) { const k = ref / len; frames[i].lm[dj] = [P[0] + (D[0] - P[0]) * k, P[1] + (D[1] - P[1]) * k, D[2]]; stats.points++; }
      }
    }
    stats.pointShare = stats.points / (okIdx.length * 33);
    return {frames, stats};
  }

  const api = {analyse, cleanTracks, butterFiltfilt, derivative, polyfit, centreOfMass, pixelsPerMetre, L, G};
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
