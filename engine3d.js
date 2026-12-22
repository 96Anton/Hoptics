// Hoptics line engine: 3D reconstruction from one camera, phases, contacts, swings, rotations, limbs.
// Input per clip: frames [{t, ok, lm:[[u,v,vis]x33] (pixels), w:[[x,y,z]x33] (MediaPipe world, metres, camera axes)}]
// camera {f, cx, cy, down:[x,y,z] (gravity direction in camera coords, image y down), k1}
// World output frame (right-handed): x right, y UP, z towards the camera (gravity aligned).
(function (root) {
  'use strict';
  const E = typeof module !== 'undefined' ? require('./engine.js') : root.Engine;
  const G = 9.81;
  const J = {nose: 0, lEar: 7, rEar: 8, lSh: 11, rSh: 12, lEl: 13, rEl: 14, lWr: 15, rWr: 16, lIdx: 19, rIdx: 20,
    lHip: 23, rHip: 24, lKn: 25, rKn: 26, lAn: 27, rAn: 28, lHeel: 29, rHeel: 30, lToe: 31, rToe: 32};
  // de Leva segment fractions [proximal, distal, mass, com-from-proximal]
  const SEG = [[J.lSh, J.lEl, .0271, .577], [J.rSh, J.rEl, .0271, .577], [J.lEl, J.lWr, .0162, .457], [J.rEl, J.rWr, .0162, .457],
    [J.lWr, J.lIdx, .0061, .79], [J.rWr, J.rIdx, .0061, .79], [J.lHip, J.lKn, .1416, .4095], [J.rHip, J.rKn, .1416, .4095],
    [J.lKn, J.lAn, .0433, .4459], [J.rKn, J.rAn, .0433, .4459], [J.lHeel, J.lToe, .0137, .44], [J.rHeel, J.rToe, .0137, .44]];

  // ---------- small vector helpers ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => Math.hypot(a[0], a[1], a[2]);
  const unit = a => { const n = norm(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
  const lerp3 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  const mid3 = (a, b) => lerp3(a, b, 0.5);
  const median = arr => { const s = arr.filter(Number.isFinite).sort((a, b) => a - b); if (!s.length) return NaN; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const matT = M => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]];
  const matMul = (A, B) => A.map(r => [0, 1, 2].map(c => r[0] * B[0][c] + r[1] * B[1][c] + r[2] * B[2][c]));
  const matVec = (M, v) => [dot(M[0], v), dot(M[1], v), dot(M[2], v)];
  // axis-angle vector (radians) of rotation matrix
  function logRot(R) {
    const c = Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2)), th = Math.acos(c);
    if (th < 1e-6) return [0, 0, 0];
    const k = th / (2 * Math.sin(th));
    return [(R[2][1] - R[1][2]) * k, (R[0][2] - R[2][0]) * k, (R[1][0] - R[0][1]) * k];
  }
  const filt = (arr, fs, fc) => E.butterFiltfilt(arr, fs, fc);
  const deriv = (arr, t) => E.derivative(arr, t);
  const vecSeries = (P, fn) => [0, 1, 2].map(c => fn(P.map(p => p[c])));
  const zip3 = (X, Y, Z) => X.map((x, i) => [x, Y[i], Z[i]]);

  // ---------- camera model ----------
  // Rotation from camera coords (x right, y down, z forward) to world (x right, y up, z forward-ish), gravity aligned.
  function worldRotation(down) {
    const up = unit(mul(down, -1));
    let x = [1, 0, 0]; x = unit(sub(x, mul(up, dot(x, up))));
    const z = cross(x, up);
    return [x, up, z]; // rows: world axes expressed in camera coords
  }
  // A phone that follows the athlete turns; it does not slide sideways. camOff is how far the background has moved in the
  // picture since the first frame, so the phone has turned left/right by about -x/f and up/down by y/f. This gives that
  // frame's own camera-to-world rotation: turn around the vertical, on top of the first frame's tilt.
  function frameRotation(Rw, off, f) {
    if (!off || (!off[0] && !off[1])) return Rw;
    const yaw = -off[0] / f, pit = off[1] / f, c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    return matMul([[c, 0, -s], [0, 1, 0], [s, 0, c]], matMul(Rw, [[1, 0, 0], [0, cp, -sp], [0, sp, cp]]));
  }
  function undistort(u, v, cam) {
    if (!cam.k1) return [u, v];
    const x = (u - cam.cx) / cam.f, y = (v - cam.cy) / cam.f, r2 = x * x + y * y, k = 1 / (1 + cam.k1 * r2);
    return [cam.cx + x * k * cam.f, cam.cy + y * k * cam.f];
  }

  // ---------- 1. per-joint cleanup: low visibility and spikes become gaps, then fill in time ----------
  function prepare(frames, cam, plausible) {
    const out = frames.map(f => f.ok ? {...f, lm: f.lm.map(p => p.slice()), w: f.w ? f.w.map(p => p.slice()) : null, hid: new Array(33).fill(false)} : {...f});
    // Reuse the 2D cleanup (swaps, spikes, bone lengths)
    const cleaned = E.cleanTracks(out).frames;
    // Whole-body outliers: a frame whose centre of mass jumps away from its neighbours (another person, a mis-track).
    const okI = cleaned.map((f, i) => f.ok ? i : -1).filter(i => i >= 0);
    const c2 = okI.map(i => E.centreOfMass(cleaned[i].lm));
    const sz = okI.map(i => { const xs = cleaned[i].lm.map(p => p[0]), ys = cleaned[i].lm.map(p => p[1]); return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); });
    const bodyMed = median(sz);
    const drop = [];
    for (let k = 0; k < okI.length; k++) {
      const nb = []; for (let q = Math.max(0, k - 4); q <= Math.min(okI.length - 1, k + 4); q++) if (q !== k) nb.push(c2[q]);
      if (nb.length < 4) continue;
      const mx = median(nb.map(p => p[0])), my = median(nb.map(p => p[1]));
      if (Math.hypot(c2[k][0] - mx, c2[k][1] - my) > 0.35 * bodyMed) drop.push(okI[k]);
    }
    for (const i of drop) cleaned[i] = {t: cleaned[i].t, ok: false, how: 'rejected'};
    for (let i = 0; i < cleaned.length; i++) { if (cleaned[i].ok) { cleaned[i].hid = cleaned[i].lm.map(p => p[2] < 0.3); } }
    // Partly hidden: a joint the model can't see is filled from the frames where it was visible (short gaps),
    // otherwise the model's own guess is kept (it is inferred from the visible body).
    for (let j = 0; j < 33; j++) {
      let i = 0;
      while (i < cleaned.length) {
        const f = cleaned[i];
        if (!f.ok || !f.hid[j]) { i++; continue; }
        let k = i; while (k < cleaned.length && cleaned[k].ok && cleaned[k].hid[j]) k++;
        const a = i - 1, b = k;
        if (a >= 0 && b < cleaned.length && cleaned[a].ok && cleaned[b].ok && k - i <= 15) {
          for (let q = i; q < k; q++) {
            const s = (cleaned[q].t - cleaned[a].t) / (cleaned[b].t - cleaned[a].t);
            const pa = cleaned[a].lm[j], pb = cleaned[b].lm[j];
            cleaned[q].lm[j] = [pa[0] + (pb[0] - pa[0]) * s, pa[1] + (pb[1] - pa[1]) * s, 0.3];
            if (cleaned[q].w && cleaned[a].w && cleaned[b].w) cleaned[q].w[j] = lerp3(cleaned[a].w[j], cleaned[b].w[j], s);
          }
        }
        i = k;
      }
    }
    if (plausible && cam) plausibleBody(cleaned, cam);
    return cleaned;
  }

  // ---------- impossible poses ----------
  // A body cannot fold through itself: the torso cannot shrink to nothing (shoulders on the hips), the head cannot sit
  // on the hips, a thigh or shin cannot stretch beyond its length, and a leg cannot fold up onto the shoulders.
  // Such frames are not drawn or measured: the joints are taken out and filled from the frames around them.
  // Legs that leave the picture (or stay unseen too long to fill) are predicted instead of guessed by the model:
  // they carry on from the hips in the direction and curve of the shoulders-to-hips line, knees slightly bent (15°).
  function plausibleBody(F, cam) {
    const W = 2 * cam.cx, H = 2 * cam.cy, n = F.length, ok = F.map(f => f.ok);
    const m2 = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const LEG = {l: [J.lHip, J.lKn, J.lAn, J.lHeel, J.lToe], r: [J.rHip, J.rKn, J.rAn, J.rHeel, J.rToe]}, SH = {l: J.lSh, r: J.rSh};
    const torso = F.map(f => f.ok ? d2(m2(f.lm[J.lSh], f.lm[J.rSh]), m2(f.lm[J.lHip], f.lm[J.rHip])) : NaN);
    const local = (arr, i, w) => { const v = []; for (let k = Math.max(0, i - w); k <= Math.min(n - 1, i + w); k++) if (Number.isFinite(arr[k])) v.push(arr[k]); return v.length ? median(v) : NaN; };
    // a handheld clip's joints are moved into the first frame's view (camOff): the real picture edge is where that frame's
    // camera pointed, so the offset is added back before checking (otherwise, once the camera has panned, every leg
    // looks out of the picture and stays guessed for the rest of the clip)
    const inPic = (f, j) => { const o = f.camOff || [0, 0], x = f.lm[j][0] + o[0], y = f.lm[j][1] + o[1]; return x >= 0 && x <= W && y >= 0 && y <= H; }, seen = (f, j) => f.lm[j][2] >= 0.3 && inPic(f, j);
    // typical leg proportions for this athlete, from frames where the leg is fully seen (fallback: body averages)
    const ratio = (a, b) => { const v = []; for (const f of F) if (f.ok && seen(f, a) && seen(f, b)) { const tq = d2(m2(f.lm[J.lSh], f.lm[J.rSh]), m2(f.lm[J.lHip], f.lm[J.rHip])); if (tq > 5) v.push(d2(f.lm[a], f.lm[b]) / tq); } return v.length >= 10 ? v.sort((x, y) => x - y)[Math.floor(v.length * 0.8)] : null; };
    const thighR = ratio(J.lHip, J.lKn) || ratio(J.rHip, J.rKn) || 0.82, shinR = ratio(J.lKn, J.lAn) || ratio(J.rKn, J.rAn) || 0.82;
    const stats = {torsoCollapse: 0, headOnHips: 0, legImpossible: 0, legPredicted: 0};
    // each leg bone's usual length in the picture around this moment (85th percentile over about a second): a bone can
    // look shorter (turned towards the camera) but never longer
    const bone2 = (a, b) => F.map(f => f.ok ? d2(f.lm[a], f.lm[b]) : NaN), pct = (arr, i, w, p) => { const v = []; for (let k = Math.max(0, i - w); k <= Math.min(n - 1, i + w); k++) if (Number.isFinite(arr[k])) v.push(arr[k]); if (v.length < 10) return NaN; v.sort((x, y) => x - y); return v[Math.floor(v.length * p)]; };
    const BL2 = {l: [bone2(J.lHip, J.lKn), bone2(J.lKn, J.lAn)], r: [bone2(J.rHip, J.rKn), bone2(J.rKn, J.rAn)]};
    // 3D (the model's own metric pose): is a short torso or a head near the hips just the body pointing at the camera?
    const towardCam = (f, a, b) => { if (!f.w) return true; const v = sub(f.w[b], f.w[a]); return Math.abs(v[2]) > 0.6 * (norm(v) || 1); };
    const mid3w = (f, a, b) => mid3(f.w[a], f.w[b]);
    const badLeg = {l: new Array(n).fill(false), r: new Array(n).fill(false)};
    for (let i = 0; i < n; i++) {
      const f = F[i]; if (!f.ok) continue;
      const T = local(torso, i, 15);
      const tw = f.w ? sub(mid3w(f, J.lSh, J.rSh), mid3w(f, J.lHip, J.rHip)) : null, tPointing = !tw || Math.abs(tw[2]) > 0.6 * (norm(tw) || 1);
      if (!(torso[i] > 0.5 * T) && !tPointing) { F[i] = {t: f.t, ok: false, how: 'implausible'}; stats.torsoCollapse++; continue; } // shoulders on the hips, while the body is not pointing at the camera
      const sh = m2(f.lm[J.lSh], f.lm[J.rSh]), hp = m2(f.lm[J.lHip], f.lm[J.rHip]);
      const nw = f.w ? sub(f.w[J.nose], mid3w(f, J.lHip, J.rHip)) : null, nPointing = !nw || Math.abs(nw[2]) > 0.6 * (norm(nw) || 1);
      if (d2(f.lm[J.nose], hp) < 0.6 * T && !nPointing) { for (let j = 0; j <= 10; j++) f.hid[j] = true; stats.headOnHips++; } // head on the hips
      for (const s of ['l', 'r']) {
        const [hi, kn, an] = LEG[s], thigh = d2(f.lm[hi], f.lm[kn]), shin = d2(f.lm[kn], f.lm[an]);
        const mT = pct(BL2[s][0], i, 60, 0.85), mS = pct(BL2[s][1], i, 60, 0.85);
        const stretched = (thigh > 1.4 * mT) || (shin > 1.4 * mS);
        const onShoulder = d2(f.lm[kn], f.lm[SH[s]]) < 0.3 * torso[i] && d2(f.lm[an], sh) < 0.6 * torso[i];
        if (stretched || onShoulder) { badLeg[s][i] = true; stats.legImpossible++; for (const j of LEG[s].slice(1)) f.hid[j] = true; }
      }
    }
    // fill short gaps from the frames around them; predict long gaps and legs out of the picture
    for (const s of ['l', 'r']) {
      const js = LEG[s].slice(1);
      const need = F.map((f, i) => f.ok && (badLeg[s][i] || !inPic(f, js[0]) || !inPic(f, js[1]))); // impossible, or out of the picture (a leg merely hard to see keeps the model's guess)
      const guess = new Uint8Array(n); let i = 0;
      while (i < n) {
        if (!need[i]) { i++; continue; }
        let k = i; while (k < n && need[k]) k++;
        const a = i - 1, b = k, short = k - i <= 15 && a >= 0 && b < n && F[a].ok && F[b].ok && !need[a] && !need[b];
        for (let q = i; q < k; q++) {
          const f = F[q]; if (!f.ok) continue;
          if (short) { const u = (f.t - F[a].t) / (F[b].t - F[a].t); for (const j of js) { const pa = F[a].lm[j], pb = F[b].lm[j]; f.lm[j] = [pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u, 0.3]; if (f.w && F[a].w && F[b].w) f.w[j] = lerp3(F[a].w[j], F[b].w[j], u); } continue; }
          // only when the leg itself is not seen or impossible: a seen, possible leg is kept
          if (!badLeg[s][q] && inPic(f, js[0]) && inPic(f, js[1])) continue;
          predictLeg(f, s, thighR, shinR, pct(BL2[s][0], q, 60, 0.85), pct(BL2[s][1], q, 60, 0.85)); stats.legPredicted++; guess[q] = 1;
        }
        i = k;
      }
      // A leg at the edge of the picture is seen in one frame and guessed in the next. The guess bends to what was seen around it,
      // so the leg does not flick between the two.
      const smooth = guess.includes(1) && (typeof AirConsistency !== 'undefined' ? AirConsistency : require('./consistency.js')).smoothPath;
      if (smooth) for (let a = 0; a < n;) { if (!guess[a]) { a++; continue; } let b = a, gap = 0; while (b + 1 < n && gap <= 8) { b++; gap = guess[b] ? 0 : gap + 1; } const lo = Math.max(0, a - 10), hi = Math.min(n - 1, b + 2), N = hi - lo + 1; if (F.slice(lo, hi + 1).filter(f => f.ok).length > 6) for (const j of js) for (const c of [0, 1]) { let last = null; const z = [], w = []; for (let q = lo; q <= hi; q++) { const f = F[q]; if (f.ok) last = f.lm[j][c] - f.lm[LEG[s][0]][c]; z.push(last == null ? 0 : last); w.push(f.ok ? (guess[q] ? 0.02 : 1) : 0); } const x = smooth(Float64Array.from(z), Float64Array.from(w), 0.16); for (let q = lo; q <= hi; q++) if (guess[q] && F[q].ok) F[q].lm[j][c] = F[q].lm[LEG[s][0]][c] + x[q - lo]; } a = b + 1; }
    }
    F.plausible = stats;
  }
  // Leg carried on from the hips along the shoulders-to-hips line (keeping its curve), knee bent 15° towards the front.
  function predictLeg(f, s, thighR, shinR, thPx, shPx) {
    const [hi, kn, an, he, to] = s === 'l' ? [J.lHip, J.lKn, J.lAn, J.lHeel, J.lToe] : [J.rHip, J.rKn, J.rAn, J.rHeel, J.rToe];
    const L = f.lm, sh = [(L[J.lSh][0] + L[J.rSh][0]) / 2, (L[J.lSh][1] + L[J.rSh][1]) / 2], hp = [(L[J.lHip][0] + L[J.rHip][0]) / 2, (L[J.lHip][1] + L[J.rHip][1]) / 2];
    const T = Math.hypot(hp[0] - sh[0], hp[1] - sh[1]) || 1, dn = [(hp[0] - sh[0]) / T, (hp[1] - sh[1]) / T];
    // curve: the torso's bend (mid-torso off the shoulder-hip line) carried on into the legs
    const midT = [(L[J.lSh][0] + L[J.rSh][0] + L[J.lHip][0] + L[J.rHip][0]) / 4, (L[J.lSh][1] + L[J.rSh][1] + L[J.lHip][1] + L[J.rHip][1]) / 4];
    // front of the body: the side the nose is on, across the torso line
    const nrm = [-dn[1], dn[0]], side = Math.sign((L[J.nose][0] - sh[0]) * nrm[0] + (L[J.nose][1] - sh[1]) * nrm[1]) || 1, fwd = [nrm[0] * side, nrm[1] * side];
    const bend = Math.max(-0.35, Math.min(0.35, ((midT[0] - (sh[0] + hp[0]) / 2) * nrm[0] + (midT[1] - (sh[1] + hp[1]) / 2) * nrm[1]) / T * 2));
    const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
    const toward = (v, a) => { const r1 = rot(v, a), r2 = rot(v, -a); return (r1[0] * fwd[0] + r1[1] * fwd[1]) > (r2[0] * fwd[0] + r2[1] * fwd[1]) ? r1 : r2; }; // turn v by a towards the front
    const base = rot(dn, -bend * side), thighD = toward(base, 7.5 * Math.PI / 180), shinD = toward(base, -7.5 * Math.PI / 180);
    const tl = thPx > 0 ? thPx : thighR * T, sl = shPx > 0 ? shPx : shinR * T; // the leg's own usual length in the picture when known
    const P0 = L[hi], K = [P0[0] + thighD[0] * tl, P0[1] + thighD[1] * tl], A = [K[0] + shinD[0] * sl, K[1] + shinD[1] * sl];
    L[kn] = [K[0], K[1], 0.3]; L[an] = [A[0], A[1], 0.3];
    L[he] = [A[0] - fwd[0] * 0.08 * T + dn[0] * 0.08 * T, A[1] - fwd[1] * 0.08 * T + dn[1] * 0.08 * T, 0.3];
    L[to] = [A[0] + fwd[0] * 0.25 * T + dn[0] * 0.1 * T, A[1] + fwd[1] * 0.25 * T + dn[1] * 0.1 * T, 0.3];
    if (f.w) { // the same in 3D (metres): straight on from the hips along the torso line, knee 15° towards the front
      const w = f.w, s3 = [(w[J.lSh][0] + w[J.rSh][0]) / 2, (w[J.lSh][1] + w[J.rSh][1]) / 2, (w[J.lSh][2] + w[J.rSh][2]) / 2], h3 = [(w[J.lHip][0] + w[J.rHip][0]) / 2, (w[J.lHip][1] + w[J.rHip][1]) / 2, (w[J.lHip][2] + w[J.rHip][2]) / 2];
      const d3 = unit(sub(h3, s3)), Tm = norm(sub(h3, s3)), across = sub(w[J.rSh], w[J.lSh]), f3a = unit(cross(across, mul(d3, -1))), nose = sub(w[J.nose], s3), f3 = dot(f3a, nose) >= 0 ? f3a : mul(f3a, -1);
      const c = Math.cos(7.5 * Math.PI / 180), sn = Math.sin(7.5 * Math.PI / 180), td = add(mul(d3, c), mul(f3, sn)), sd = add(mul(d3, c), mul(f3, -sn));
      const k3 = add(w[hi], mul(td, thighR * Tm)), a3 = add(k3, mul(sd, shinR * Tm));
      w[kn] = k3; w[an] = a3; w[he] = add(add(a3, mul(f3, -0.08 * Tm)), mul(d3, 0.08 * Tm)); w[to] = add(add(a3, mul(f3, 0.25 * Tm)), mul(d3, 0.1 * Tm));
    }
  }

  // ---------- 2. depth and 3D joints ----------
  const PAIRS = [[J.lSh, J.rSh], [J.lHip, J.rHip], [J.lSh, J.lHip], [J.rSh, J.rHip], [J.lHip, J.lKn], [J.rHip, J.rKn], [J.lKn, J.lAn], [J.rKn, J.rAn], [J.lSh, J.lEl], [J.rSh, J.rEl], [J.lEl, J.lWr], [J.rEl, J.rWr]];
  function modelScale(frames, heightM) {
    // MediaPipe world landmarks are roughly metric for an average adult; rescale to this athlete.
    const lens = frames.filter(f => f.ok && f.w).map(f => {
      const w = f.w, d = (a, b) => norm(sub(w[a], w[b]));
      return Math.max(d(J.lKn, J.lAn), d(J.rKn, J.rAn)) + Math.max(d(J.lHip, J.lKn), d(J.rHip, J.rKn)) + norm(sub(mid3(w[J.lSh], w[J.rSh]), mid3(w[J.lHip], w[J.rHip]))) + norm(sub(mid3(w[J.lSh], w[J.rSh]), w[J.nose]));
    });
    const chain = median(lens);
    return Number.isFinite(chain) && chain > 0.3 ? (0.889 * heightM) / chain : 1;
  }
  // Root position by linear least squares (a PnP with known orientation: MediaPipe world landmarks are camera-aligned).
  // For each joint: (u-cx)(Z0+wz) = f (X0+wx) and (v-cy)(Z0+wz) = f (Y0+wy).
  function rootOf(f, cam, ws) {
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
    const hip = mid3(f.w[J.lHip], f.w[J.rHip]), o = f.camOff || [0, 0]; // back to where the joint really was in this frame's picture
    let n = 0;
    for (let j = 0; j < 33; j++) {
      if (f.hid[j] || (j > 0 && j < 11)) continue; // skip hidden joints and face details
      // joints outside the picture or barely visible are guesses: they must not set the depth
      const px = f.lm[j][0] + o[0], py = f.lm[j][1] + o[1];
      if (f.lm[j][2] < 0.5 || px < 2 || py < 2 || px > 2 * cam.cx - 2 || py > 2 * cam.cy - 2) continue;
      const [u, v] = undistort(px, py, cam), w = mul(sub(f.w[j], hip), ws), du = u - cam.cx, dv = v - cam.cy;
      const rows = [[[cam.f, 0, -du], du * w[2] - cam.f * w[0]], [[0, cam.f, -dv], dv * w[2] - cam.f * w[1]]];
      for (const [r, y] of rows) { for (let p = 0; p < 3; p++) { b[p] += r[p] * y; for (let q = 0; q < 3; q++) A[p][q] += r[p] * r[q]; } }
      n++;
    }
    if (n < 8) return null;
    const det = M => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    const D = det(A); if (Math.abs(D) < 1e-9) return null;
    const col = (k) => A.map((r, i) => r.map((v, c) => c === k ? b[i] : v));
    return [det(col(0)) / D, det(col(1)) / D, det(col(2)) / D];
  }

  // ---------- rigid skeleton (test option, off): one length per bone for the whole clip ----------
  // Tested on the owner's six calibration clips on 2026-12-19: it did not bring heights or distances closer to the
  // tape-measured values, so the physics keeps the measured pose. The drawing uses a rigid skeleton (app.js).
  const RIG = {arm: [[J.lSh, J.lEl, J.lWr, [17, J.lIdx, 21]], [J.rSh, J.rEl, J.rWr, [18, J.rIdx, 22]]], leg: [[J.lHip, J.lKn, J.lAn, [J.lHeel, J.lToe]], [J.rHip, J.rKn, J.rAn, [J.rHeel, J.rToe]]]};
  function boneLengths(frames) {
    const ws = frames.filter(f => f.ok && f.w).map(f => f.w), med2 = (a, b) => median(ws.map(w => norm(sub(w[a], w[b]))));
    const L = {sp: median(ws.map(w => norm(sub(mid3(w[J.lSh], w[J.rSh]), mid3(w[J.lHip], w[J.rHip]))))), sh: med2(J.lSh, J.rSh), hp: med2(J.lHip, J.rHip)};
    for (const [a, b, c, ends] of [...RIG.arm, ...RIG.leg]) { L[a + '-' + b] = med2(a, b); L[b + '-' + c] = med2(b, c); for (const e of ends) L[c + '-' + e] = med2(c, e); }
    return L;
  }
  // Rebuild a 3D pose with those lengths, keeping every bone's direction (from the hips outwards).
  function rigidPose(w, L) {
    const g = w.map(p => p.slice()), mh = mid3(w[J.lHip], w[J.rHip]), ms0 = mid3(w[J.lSh], w[J.rSh]), sp = sub(ms0, mh), ms = add(mh, mul(sp, L.sp / (norm(sp) || 1)));
    const sd = sub(w[J.rSh], w[J.lSh]), hd = sub(w[J.rHip], w[J.lHip]), sn = norm(sd) || 1, hn = norm(hd) || 1;
    g[J.lSh] = add(ms, mul(sd, -L.sh / 2 / sn)); g[J.rSh] = add(ms, mul(sd, L.sh / 2 / sn)); g[J.lHip] = add(mh, mul(hd, -L.hp / 2 / hn)); g[J.rHip] = add(mh, mul(hd, L.hp / 2 / hn));
    const shift = sub(ms, ms0); for (let k = 0; k <= 10; k++) g[k] = add(w[k], shift);
    for (const [a, b, c, ends] of [...RIG.arm, ...RIG.leg]) {
      const d1 = sub(w[b], w[a]), d2 = sub(w[c], w[b]); g[b] = add(g[a], mul(d1, L[a + '-' + b] / (norm(d1) || 1))); g[c] = add(g[b], mul(d2, L[b + '-' + c] / (norm(d2) || 1)));
      for (const e of ends) { const d3 = sub(w[e], w[c]); g[e] = add(g[c], mul(d3, L[c + '-' + e] / (norm(d3) || 1))); }
    }
    return g;
  }
  // Keep each joint exactly on its line of sight in the picture, and slide it along that line (nearer or further)
  // until the bone has its fixed length: the picture stays exact, the depth comes from foreshortening.
  function rayFix(Pi, cam, Rw, lm, L, s) {
    const dirOf = j => { const [u, v] = undistort(lm[j][0], lm[j][1], cam); return matVec(Rw, [(u - cam.cx) / cam.f, (v - cam.cy) / cam.f, 1]); };
    const place = (p, j, len) => {
      const d = dirOf(j), dd = dot(d, d), dp = dot(d, p), z0 = dot(Pi[j], d) / dd, c = dot(p, p) - len * len, disc = dp * dp - dd * c;
      let z; if (disc < 0) z = dp / dd; else { const r = Math.sqrt(disc), z1 = (dp - r) / dd, z2 = (dp + r) / dd; z = Math.abs(z1 - z0) < Math.abs(z2 - z0) ? z1 : z2; }
      Pi[j] = mul(d, z);
    };
    for (const [a, b, c, ends] of [...RIG.arm, ...RIG.leg]) { place(Pi[a], b, L[a + '-' + b] * s); place(Pi[b], c, L[b + '-' + c] * s); for (const e of ends) place(Pi[c], e, L[c + '-' + e] * s); }
  }

  // ---------- 3. main ----------
  // Two passes: find free flights first, then use them to check the scale (|g| must be 9.81) and the vertical.
  function analyseLine(rawFrames, cam, opts) {
    // pass 1 without the physics constraints: gravity in the raw motion is what checks the scale, so it must not be forced
    const first = analysePass(rawFrames, cam, {...opts, phys: false}, {k: 1, R: null, flights: 0});
    const cal = calibrateFromFlights(first, opts.tiltWeight != null ? opts.tiltWeight : 0.6);
    // Scale comes from the athlete's height. The gravity-based scale correction is off: on the owner's six measured
    // calibration clips (2026-12-19) every tape-measured height and distance was as close or closer without it
    // (2.50 m drop 2.43 -> 2.49 m, 1.40 m wall drop 2.03 -> 1.52 m). Gravity still levels the world and checks each flight.
    if (!opts.gravScale) cal.k = 1;
    if (opts.tiltFix === false) cal.R = null; // test option
    if (opts.floor === true) { cal.floor = floorFrom(first); first.floor = cal.floor; } // test option: not safe yet (see tests/calibration-2026-12-19.md)
    if (opts.floorTilt && cal.floor && cal.floor.ok) { // test option: level the world by the floor instead of by gravity
      const nn = cal.floor.n, axis = cross(nn, [0, 1, 0]), s = norm(axis), c = dot(nn, [0, 1, 0]);
      if (s > 1e-4) { const u = mul(axis, 1 / s), ang = Math.atan2(s, c), cs = Math.cos(ang), sn = Math.sin(ang), C = 1 - cs; cal.R = [[cs + u[0] * u[0] * C, u[0] * u[1] * C - u[2] * sn, u[0] * u[2] * C + u[1] * sn], [u[1] * u[0] * C + u[2] * sn, cs + u[1] * u[1] * C, u[1] * u[2] * C - u[0] * sn], [u[2] * u[0] * C - u[1] * sn, u[2] * u[1] * C + u[0] * sn, cs + u[2] * u[2] * C]]; }
    }
    const need = cal.flights || (cal.floor && cal.floor.ok) || opts.phys === true;
    return need ? Object.assign(analysePass(rawFrames, cam, opts, cal), {floor: cal.floor}) : first;
  }
  function calibrateFromFlights(r, tw = 0.6) {
    const fl = [];
    for (const m of r.moves) {
      if (m.kind !== 'flight' || m.b - m.a < 10) continue;
      const idx = []; for (let i = m.a + 2; i <= m.b - 2; i++) if (!r.series[i].est) idx.push(i);
      if (idx.length < 8) continue;
      const tt = idx.map(i => r.series[i].t), a = [0, 1, 2].map(c => 2 * E.polyfit(tt, idx.map(i => r.com[i][c]), 2)[2]);
      if (norm(a) > 4 && norm(a) < 20 && a[1] < 0) fl.push({a, w: idx.length});
    }
    if (!fl.length) return {k: 1, R: null, flights: 0};
    const W = fl.reduce((q, f) => q + f.w, 0), aMean = fl.reduce((q, f) => add(q, mul(f.a, f.w / W)), [0, 0, 0]);
    const wgt = Math.min(0.8, W / 60); // ~1 s of clean flight -> trust gravity 80%
    const k = Math.exp(wgt * Math.log(G / norm(aMean)));
    const down = unit(aMean), axis = cross(down, [0, -1, 0]), sn0 = norm(axis);
    let R = null;
    if (sn0 > 1e-4) {
      const ang = Math.atan2(sn0, dot(down, [0, -1, 0])) * wgt * tw, u = mul(axis, 1 / sn0), cs = Math.cos(ang), sn = Math.sin(ang), C = 1 - cs;
      R = [[cs + u[0] * u[0] * C, u[0] * u[1] * C - u[2] * sn, u[0] * u[2] * C + u[1] * sn], [u[1] * u[0] * C + u[2] * sn, cs + u[1] * u[1] * C, u[1] * u[2] * C - u[0] * sn], [u[2] * u[0] * C - u[1] * sn, u[2] * u[1] * C + u[0] * sn, cs + u[2] * u[2] * C]];
    }
    return {k, R, flights: fl.length, flightFrames: W};
  }
  // ---------- floor from the feet (safe: used only when every check passes) ----------
  // Every planted foot is a point on a surface. The lowest surface touched in several places, far enough apart, is
  // the floor: a plane in 3D. Then, in the second pass, a foot on that floor fixes the body's distance from the camera
  // exactly where its line of sight meets the floor. Checks: at least 12 foot points from at least 2 separate contacts,
  // spread at least 0.5 m apart, lying flat to within 8 degrees of level and within 4 cm of one plane. Otherwise no floor.
  function floorFrom(r) {
    const P = r.P, S = r.series, n = P.length, pts = [], runs = new Set();
    for (const [k, js] of [['lFoot', [J.lToe, J.lHeel]], ['rFoot', [J.rToe, J.rHeel]]]) {
      let run = -1, prev = false;
      for (let i = 0; i < n; i++) { const on = (S[i].contacts || []).includes(k) && !S[i].est; if (on && !prev) run++; prev = on; if (on) for (const j of js) pts.push({p: P[i][j], i, run: k + run}); }
    }
    const why = msg => ({ok: false, why: msg});
    if (pts.length < 12) return why('too few planted feet');
    const ys = pts.map(q => q.p[1]).sort((x, y) => x - y), y10 = ys[Math.floor(ys.length * 0.1)];
    const low = pts.filter(q => q.p[1] < y10 + 0.1);
    for (const q of low) runs.add(q.run);
    if (low.length < 12 || runs.size < 2) return why('the lowest surface was touched only once');
    const xs = low.map(q => q.p[0]), zs = low.map(q => q.p[2]), spread = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    if (spread < 0.5) return why('the floor contacts are too close together');
    // least squares y = a x + b z + c
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bb = [0, 0, 0];
    for (const q of low) { const row = [q.p[0], q.p[2], 1]; for (let u = 0; u < 3; u++) { bb[u] += row[u] * q.p[1]; for (let v = 0; v < 3; v++) A[u][v] += row[u] * row[v]; } }
    const det = M => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    const D = det(A); if (Math.abs(D) < 1e-9) return why('the floor contacts lie on a line');
    const col = k => A.map((row, i) => row.map((v, c) => c === k ? bb[i] : v)), co = [0, 1, 2].map(k => det(col(k)) / D);
    const nrm = unit([-co[0], 1, -co[1]]), tilt = Math.acos(Math.min(1, nrm[1])) * 180 / Math.PI, d = co[2] * nrm[1];
    const rms = Math.sqrt(low.reduce((s, q) => s + (dot(nrm, q.p) - d) ** 2, 0) / low.length);
    if (tilt > 8) return why(`the floor came out tilted ${tilt.toFixed(0)}°`);
    if (rms > 0.04) return why(`the floor contacts do not lie on one plane (${(rms * 100).toFixed(0)} cm)`);
    const on = S.map(() => []); for (const q of low) { const k = q.run.startsWith('l') ? 'lFoot' : 'rFoot'; if (!on[q.i].includes(k)) on[q.i].push(k); }
    return {ok: true, n: nrm, d, tilt, rms, points: low.length, contacts: runs.size, on};
  }
  // ---------- sound as a clock: the landing's bang, when the room is quiet enough to hear it ----------
  // Finds the touchdown sound near the video's touchdown (allowing for the time sound takes to reach the camera).
  // Refused when the background is busy (music, chatter, machines: a wide spread of levels) or the bang is not
  // clearly louder than the room. Then the video's own timing stays.
  function soundTouchdown(aud, tv, fs, delay) {
    if (!aud || !aud.db || !aud.rate) return null;
    const r = aud.rate, db = aud.db, ix = x => Math.round((x - aud.t0) * r), c = tv + delay;
    const bg = []; for (let k = Math.max(0, ix(c - 0.6)); k < Math.min(db.length, ix(c - 0.08)); k++) if (Number.isFinite(db[k])) bg.push(db[k]);
    if (bg.length < r * 0.3) return {why: 'no sound'};
    bg.sort((x, y) => x - y);
    const base = bg[bg.length >> 1], spread = bg[Math.floor(bg.length * 0.9)] - bg[Math.floor(bg.length * 0.1)];
    if (spread > 12) return {why: 'busy background'};
    const lo = Math.max(1, ix(c - 1.5 / fs)), hi = Math.min(db.length - 20, ix(c + 1.5 / fs));
    for (let k = lo; k <= hi; k++) {
      if (!(db[k] - base >= 15)) continue;
      let pk = -Infinity; for (let q = k; q < k + Math.round(r * 0.02); q++) if (db[q] > pk) pk = db[q];
      if (pk - base < 20) continue;
      let s = k; while (s > lo - Math.round(r * 0.01) && db[s - 1] - base >= 8) s--;
      return {t: aud.t0 + s / r - delay, snr: pk - base};
    }
    return {why: 'no clear landing sound'};
  }
  function analysePass(rawFrames, cam, opts, cal) {
    const heightM = opts.heightM, mass = opts.massKg || 75;
    let frames = prepare(rawFrames, cam, opts.plausible !== false);
    const BL = opts.rigid ? (opts.boneL || boneLengths(frames)) : null;
    if (opts.rigid) frames = frames.map(f => f.ok && f.w ? {...f, w: rigidPose(f.w, BL)} : f);
    const n = frames.length, t = frames.map(f => f.t - frames[0].t);
    const fs = 1 / median(t.slice(1).map((v, i) => v - t[i]));
    const ws = modelScale(frames, heightM);
    const Rw = worldRotation(cam.down);
    const offs = frames.map(f => f.camOff || null), RwAt = offs.map(o => frameRotation(Rw, o, cam.f)); // per frame, for a phone that turns
    // Depth of the body per frame (robust), smoothed hard: depth from one camera is the noisiest axis.
    const roots = frames.map(f => f.ok && f.w ? rootOf(f, cam, ws) : null);
    let Z = roots.map(r => r && r[2] > 0.3 ? r[2] : NaN);
    const okZ = Z.map(Number.isFinite);
    Z = fillLinear(Z);
    Z = hampel(Z, Math.round(fs * 0.4), 2.5);
    // nobody moves towards or away from the camera faster than ~6 m/s
    for (let i = 1; i < n; i++) { const mx = 6 * (t[i] - t[i - 1]); Z[i] = Math.max(Z[i - 1] - mx, Math.min(Z[i - 1] + mx, Z[i])); }
    for (let i = n - 2; i >= 0; i--) { const mx = 6 * (t[i + 1] - t[i]); Z[i] = Math.max(Z[i + 1] - mx, Math.min(Z[i + 1] + mx, Z[i])); }
    Z = filt(Z, fs, 1.0);
    // World landmarks jitter frame to frame: smooth each coordinate in time (used for depth offsets and orientation).
    const okIdx = frames.map((f, i) => f.ok ? i : -1).filter(i => i >= 0);
    const smoothJoint = (get, fc) => { const out = []; for (let j = 0; j < 33; j++) out.push([0, 1, 2].map(c => filt(fillLinear(frames.map(f => f.ok && get(f) ? get(f)[j][c] : NaN)), fs, fc))); return out; };
    const wS = smoothJoint(f => f.w, 5), lS = smoothJoint(f => f.lm, 12);
    const W3 = i => wS.map(c => [c[0][i], c[1][i], c[2][i]]), L2 = i => lS.map(c => [c[0][i], c[1][i]]);
    let floorUsed = null;
    if (cal.floor && cal.floor.ok) { // a foot on the floor: the body's distance is where that foot's line of sight meets the floor
      const fl = cal.floor, off = new Array(n).fill(NaN);
      for (let i = 0; i < n; i++) {
        if (!frames[i].ok || !fl.on[i] || !fl.on[i].length) continue;
        const w = W3(i), l = L2(i), hz = (w[J.lHip][2] + w[J.rHip][2]) / 2, ds = [];
        for (const k of fl.on[i]) for (const j of k === 'lFoot' ? [J.lToe, J.lHeel] : [J.rToe, J.rHeel]) {
          const [u, v] = undistort(l[j][0] + (offs[i] ? offs[i][0] : 0), l[j][1] + (offs[i] ? offs[i][1] : 0), cam), dir = matVec(RwAt[i], [(u - cam.cx) / cam.f, (v - cam.cy) / cam.f, 1]), den = dot(fl.n, dir);
          if (Math.abs(den) < 1e-3) continue; const zNew = fl.d / den; if (!(zNew > 0.3)) continue;
          ds.push(zNew - (Z[i] + (w[j][2] - hz) * ws));
        }
        if (ds.length) { ds.sort((x, y) => x - y); off[i] = ds[ds.length >> 1]; }
      }
      const got = off.filter(Number.isFinite);
      const medZ = median(Z.filter(Number.isFinite)), medOff = got.length ? median(got.map(Math.abs)) : Infinity;
      if (got.length >= 6 && medOff < 0.3 * medZ) {
        const filled = filt(fillLinear(off), fs, 1.0); Z = Z.map((z, i) => z + Math.max(-0.25 * z, Math.min(0.25 * z, filled[i])));
        floorUsed = {frames: got.length, meanShift: got.reduce((s, x) => s + x, 0) / got.length};
      }
    }
    // 3D joints: image position (smoothed lightly) + depth = body depth + the joint's own depth offset from the 3D pose
    const back = (i, u0, v0, z) => { const o = offs[i], [u, v] = undistort(o ? u0 + o[0] : u0, o ? v0 + o[1] : v0, cam); return matVec(RwAt[i], [(u - cam.cx) * z / cam.f, (v - cam.cy) * z / cam.f, z]); };
    const P = frames.map((f, i) => {
      if (!f.ok) return null;
      const w = W3(i), l = L2(i), hz = (w[J.lHip][2] + w[J.rHip][2]) / 2;
      const Pi = l.map((p, j) => back(i, p[0], p[1], Z[i] + (w[j][2] - hz) * ws));
      if (opts.rigid === 2) rayFix(Pi, cam, Rw, l, BL, ws);
      return Pi;
    });
    // Centre of mass: from the 2D landmarks (precise in the picture) at the body's depth
    let com = frames.map((f, i) => { if (!f.ok) return null; const c = E.centreOfMass(f.lm); return back(i, c[0], c[1], Z[i]); });
    // Lost frames: fill whole-body with physics (ballistic in flight, pendulum on a bar, smooth otherwise)
    const est = frames.map(f => !f.ok);
    fillLost(P, com, t, est);
    if (cal.k !== 1 || cal.R) {
      const tf = p => mul(cal.R ? matVec(cal.R, p) : p, cal.k);
      for (let i = 0; i < n; i++) { P[i] = P[i].map(tf); com[i] = tf(com[i]); }
    }
    // Kinematics with contact-aware smoothing
    let comS = vecSeries(com, x => filt(x, fs, 7));
    let comHi = vecSeries(com, x => filt(x, fs, Math.min(22, fs / 2.6)));
    let vel = comS.map(x => deriv(x, t)), acc = vel.map(v => filt(deriv(v, t), fs, 6));
    let accHi = comHi.map(x => filt(deriv(deriv(x, t), t), fs, Math.min(18, fs / 3)));
    // Contact force per unit mass: F/m = a + (0, g, 0)
    let fmLo = t.map((_, i) => [acc[0][i], acc[1][i] + G, acc[2][i]]);
    // Effectors
    const eff = {lHand: [J.lWr, J.lIdx], rHand: [J.rWr, J.rIdx], lFoot: [J.lHeel, J.lToe, J.lAn], rFoot: [J.rHeel, J.rToe, J.rAn]};
    const effPos = {}, effVel = {};
    for (const k in eff) {
      const pts = P.map(p => mul(eff[k].reduce((s, j) => add(s, p[j]), [0, 0, 0]), 1 / eff[k].length));
      effPos[k] = vecSeries(pts, x => filt(x, fs, 6));
      effVel[k] = effPos[k].map(x => deriv(x, t));
    }
    const speedOf = (V, i) => Math.hypot(V[0][i], V[1][i], V[2][i]);
    // Contacts: an effector that stays still while the body is not in free fall.
    let fBW = fmLo.map(f => norm(f) / G);
    let fBWs = filt(fBW, fs, 4);
    const contact = {};
    for (const k in eff) {
      // A still hand only counts as support when it is placed (above the shoulders, or away from the hip),
      // not when it simply hangs by the side while standing.
      const hip = k[0] === 'l' ? J.lHip : J.rHip, sh = k[0] === 'l' ? J.lSh : J.rSh;
      const still = t.map((_, i) => speedOf(effVel[k], i) < (k.includes('Hand') ? 0.7 : 0.6) &&
        (!k.includes('Hand') || P[i][eff[k][0]][1] > P[i][sh][1] || norm(sub(P[i][eff[k][0]], P[i][hip])) > 0.4));
      const holding = i => k.includes('Hand') && P[i][eff[k][0]][1] > P[i][sh][1];
      contact[k] = runFilter(still.map((s, i) => s && (fBWs[i] > 0.2 || holding(i))), Math.max(3, Math.round(fs * 0.05)));
    }
    // Holding a bar: a hand above the shoulders that stays in place (smoothed) for a moment.
    const holdBar = t.map(() => false);
    for (const [hk, shJ] of [['lHand', J.lSh], ['rHand', J.rSh]]) {
      const hp = vecSeries(effPos[hk].length ? t.map((_, i) => [effPos[hk][0][i], effPos[hk][1][i], effPos[hk][2][i]]) : [], x => filt(x, fs, 3));
      const w2 = Math.max(3, Math.round(fs * 0.12));
      for (let i = 0; i < n; i++) {
        if (P[i][eff[hk][0]][1] < P[i][shJ][1]) continue;
        let mxd = 0; for (let q = Math.max(0, i - w2); q <= Math.min(n - 1, i + w2); q++) mxd = Math.max(mxd, Math.hypot(hp[0][q] - hp[0][i], hp[1][q] - hp[1][i], hp[2][q] - hp[2][i]));
        if (mxd < 0.35) holdBar[i] = true;
      }
    }
    // Hands above the head = hanging from something (bar, ledge)
    const handsUp = t.map((_, i) => { const head = P[i][J.nose][1]; return (P[i][J.lWr][1] > head - 0.05 || P[i][J.rWr][1] > head - 0.05); });
    // Free fall: in a short sliding window the CoM path is a parabola with gravity-like vertical acceleration.
    const ff = new Array(n).fill(false), hw = Math.max(3, Math.round(fs * 0.07));
    for (let i = hw; i < n - hw; i++) {
      const id = []; for (let k = i - hw; k <= i + hw; k++) id.push(k);
      const tt = id.map(k => t[k] - t[i]);
      const co = [0, 1, 2].map(c => E.polyfit(tt, id.map(k => com[k][c]), 2));
      const ay = 2 * co[1][2], ah = Math.hypot(2 * co[0][2], 2 * co[2][2]);
      const rms = Math.sqrt(id.reduce((q, k, z) => q + [0, 1, 2].reduce((r2, c) => r2 + (com[k][c] - (co[c][0] + co[c][1] * tt[z] + co[c][2] * tt[z] ** 2)) ** 2, 0), 0) / id.length);
      if (ay < -6 && ay > -15 && ah < 5 && rms < 0.035) for (let k = i - hw; k <= i + hw; k++) ff[k] = true;
    }
    // Contacts from the picture (more precise than depth); fall back to the 3D estimate where the picture has no answer.
    const okF = frames.map(f => f.ok), c2 = contacts2D(lS, okF, t, fs, n, opts.touch === false ? null : frames, ff);
    for (const k in contact) contact[k] = contact[k].map((v, i) => c2.okB[i] ? c2[k][i] : false);
    // Flights: stretches with nothing in contact, checked against physics.
    // Holding a bar: a hand that is still in the picture and above the shoulders (the bar does not move; a hand
    // gripping the shins in a tuck moves with the body).
    for (let i = 0; i < n; i++) holdBar[i] = c2.okB[i] && ((c2.lHand[i] && P[i][J.lWr][1] > P[i][J.lSh][1]) || (c2.rHand[i] && P[i][J.rWr][1] > P[i][J.rSh][1]));
    const anyContact = t.map((_, i) => Object.keys(contact).some(k => contact[k][i]) || holdBar[i]);
    const flightRun = new Array(n).fill(false), fits = [];
    const falls = id => id.length < 5 || 2 * E.polyfit(id.map(k => t[k] - t[id[0]]), id.map(k => com[k][1]), 2)[2] < -0.46 * G; // at least about half of real gravity
    // True gravity arcs inside a stretch without visible contacts: the longest window (0.28 to 1.5 s) in which the body falls
    // at real gravity along one smooth arc, in the picture (height and sideways; depth is too noisy to judge by). Both ends
    // must also lie on the arc of the middle part: a push-off or a landing leaves it within a few frames.
    const gravityArcs = (a, b) => {
      const out = [], mn = Math.round(fs * 0.28), mx = Math.round(fs * 1.5), RMS = 0.03, TOL = 0.2, END = 0.03;
      const seen = (p, q) => { const id = []; for (let z = p; z <= q; z++) if (!est[z]) id.push(z); return id; };
      const find = (lo, hi) => {
        for (let L = Math.min(mx, hi - lo); L >= mn; L--) {
          let best = null;
          for (let p = lo; p + L <= hi; p++) {
            const q = p + L; if (est[p] || est[q]) continue;
            const id = seen(p, q); if (id.length < 0.5 * (L + 1) || id.length < 10) continue;
            const tt = id.map(z => t[z] - t[p]), g = -2 * E.polyfit(tt, id.map(z => com[z][1]), 2)[2];
            if (Math.abs(g / G - 1) > TOL) continue;
            const fit = ballisticFit(tt, id.map(z => com[z])); let e = 0; id.forEach((z, k) => { const m = fit.at(tt[k]); e += (com[z][0] - m[0]) ** 2 + (com[z][1] - m[1]) ** 2; });
            const rms = Math.sqrt(e / id.length); if (rms > RMS || (best && rms >= best.rms)) continue;
            const c = Math.max(3, Math.round(L * 0.2)), mid = seen(p + c, q - c); if (mid.length < 5) continue;
            const f2 = ballisticFit(mid.map(z => t[z] - t[p]), mid.map(z => com[z])), k3 = Math.max(3, Math.round(fs * 0.05));
            const endOff = zs => { let x = 0, y = 0; for (const z of zs) { const m = f2.at(t[z] - t[p]); x += com[z][0] - m[0]; y += com[z][1] - m[1]; } return zs.length ? Math.hypot(x, y) / zs.length : 0; };
            if (endOff(seen(p, p + k3 - 1)) > END || endOff(seen(q - k3 + 1, q)) > END) continue;
            best = {a: p, b: q, fit, rms};
          }
          if (best) {
            // trim the ends: frames already drifting off the middle's arc belong to the push-off or the landing
            const c = Math.max(3, Math.round(L * 0.2)), mid = seen(best.a + c, best.b - c), p0 = best.a, f2 = ballisticFit(mid.map(z => t[z] - t[p0]), mid.map(z => com[z]));
            const off = z => { const m = f2.at(t[z] - t[p0]); return Math.hypot(com[z][0] - m[0], com[z][1] - m[1]); }, TRIM = 0.025;
            let p = best.a, q = best.b; while (p < best.a + c && (est[p] || off(p) > TRIM)) p++; while (q > best.b - c && (est[q] || off(q) > TRIM)) q--;
            const id = seen(p, q); best = {a: p, b: q, rms: best.rms, fit: ballisticFit(id.map(z => t[z] - t[p]), id.map(z => com[z]))};
            out.push(best); if (best.a - lo > mn) find(lo, best.a - 2); if (hi - best.b > mn) find(best.b + 2, hi); return; }
        }
      };
      find(a, b); return out;
    };
    for (let i = 0; i < n;) {
      if (anyContact[i]) { i++; continue; }
      let j = i; while (j < n && !anyContact[j]) j++;
      const a = i, b = j - 1, len = b - a + 1, dur = t[b] - t[a];
      i = j;
      if (len < Math.max(4, Math.round(fs * 0.08)) || dur > 2.5) continue;
      const good = []; for (let k = a; k <= b; k++) if (!est[k]) good.push(k);
      const bounded = a > 0 && j < n, ffShare = good.filter(k => ff[k]).length / Math.max(1, good.length);
      let ok = false, fit = null;
      let bad = false;
      if (good.length >= 5) {
        const tt = good.map(k => t[k] - t[a]);
        const ay = 2 * E.polyfit(tt, good.map(k => com[k][1]), 2)[2];
        fit = ballisticFit(tt, good.map(k => com[k]));
        // one parabola with real gravity must explain the whole stretch (a moving camera can hide contacts)
        bad = fit.rms > Math.max(0.1, 0.12 * dur);
        ok = !bad && (ffShare > 0.3 || (ay < -3.5 && ay > -20));
        // Well tracked, yet falling at less than half of real gravity: something is holding the body up (running, climbing), not a flight.
        if (ok && good.length >= 0.7 * len && !falls(good)) ok = false;
      }
      if (!ok && !bad && good.length < len * 0.5 && bounded && dur < 1.3) ok = true; // mostly unseen but between two contacts
      if (!ok) {
        // no clean contacts (e.g. a handheld camera): fall back to free-fall windows inside this stretch
        // the longest true gravity arc inside it first (a push-off or a landing the feet did not show is left outside)
        if (bad) for (const w of gravityArcs(a, b)) { for (let z = w.a; z <= w.b; z++) flightRun[z] = true; fits.push({a: w.a, b: w.b, t0: t[w.a], fit: w.fit}); }
        if (bad) { let q = a; while (q <= b) { if (!ff[q] || est[q] || flightRun[q]) { q++; continue; } let r2 = q; while (r2 <= b && ff[r2] && !flightRun[r2]) r2++; if (r2 - q >= Math.round(fs * 0.12)) { const id = []; for (let z = q; z < r2; z++) if (!est[z]) id.push(z); if (!falls(id)) { q = r2; continue; } for (let z = q; z < r2; z++) flightRun[z] = true; fits.push({a: q, b: r2 - 1, t0: t[q], fit: ballisticFit(id.map(z => t[z] - t[q]), id.map(z => com[z]))}); } q = r2; } }
        continue;
      }
      // A touch the feet and hands did not show (a foot sliding on a wall): split the flight there.
      const touch = hiddenTouch(good, com, t, a, b, fs);
      if (touch) {
        for (const [p, q, last] of [[a, touch.from - 1, false], [touch.to + 1, b, true]]) {
          const id = good.filter(k => k >= p && k <= q); if (id.length < 5 || t[q] - t[p] < 0.12) continue;
          const g2 = -2 * E.polyfit(id.map(k => t[k] - t[p]), id.map(k => com[k][1]), 2)[2]; if (last && !(g2 > 0.6 * G && g2 < 1.5 * G)) continue; // sliding down the wall is not a flight
          for (let k = p; k <= q; k++) flightRun[k] = true;
          fits.push({a: p, b: q, t0: t[p], fit: ballisticFit(id.map(k => t[k] - t[p]), id.map(k => com[k])), touch: !last});
        }
        continue;
      }
      if (good.length >= 5) { // pushed sideways and not falling at real gravity the whole time: sliding along a wall, not flying
        const tt = good.map(k => t[k] - t[a]), q2 = c => 2 * E.polyfit(tt, good.map(k => com[k][c]), 2)[2], g1 = -q2(1);
        if (Math.abs(q2(0)) > 6 && !(g1 > 0.75 * G && g1 < 1.3 * G)) continue;
      }
      for (let k = a; k <= b; k++) flightRun[k] = true;
      fits.push({a, b, t0: t[a], fit});
    }
    // Every flight is known now, so outside them something carries the body. Where no foot or hand was found to do it, the foot that
    // moves least does, as long as it hardly moves (this only fills in what is touched: no flight and no timing changes with it).
    for (let i = 0; i < n; i++) if (!flightRun[i] && !holdBar[i] && !est[i] && !Object.keys(contact).some(k => contact[k][i])) for (const k of ['lFoot', 'rFoot']) if (c2.soft[k] && c2.soft[k][i]) contact[k][i] = true;
    if (typeof process !== 'undefined' && process.env.DBGC) for (let i = 0; i < n; i++) console.log('c', i, t[i].toFixed(2), okF[i] ? 'ok' : '--', est[i] ? 'est' : '   ', ['lFoot', 'rFoot', 'lHand', 'rHand'].map(k => contact[k][i] ? k : '.'.padEnd(k.length)).join(' '), holdBar[i] ? 'BAR' : '', flightRun[i] ? 'FLIGHT' : '');
    // Physics-constrained flights (PhysCap-style): in the air only gravity acts, so the centre of mass follows the
    // fitted parabola exactly and the whole body moves with it; the noisy per-frame guesses are replaced.
    const comRaw = com.map(p => p.slice()); // kept for the gravity check
    if (opts.phys === true && fits.length) { // test option: did not improve the calibration clips
      for (const f of fits) { if (!f.fit) continue; for (let i = f.a; i <= f.b; i++) { const dlt = sub(f.fit.at(t[i] - f.t0), com[i]); com[i] = add(com[i], dlt); P[i] = P[i].map(p => add(p, dlt)); } }
      comS = vecSeries(com, x => filt(x, fs, 7)); comHi = vecSeries(com, x => filt(x, fs, Math.min(22, fs / 2.6)));
      vel = comS.map(x => deriv(x, t)); acc = vel.map(v => filt(deriv(v, t), fs, 6)); accHi = comHi.map(x => filt(deriv(deriv(x, t), t), fs, Math.min(18, fs / 3)));
      fmLo = t.map((_, i) => [acc[0][i], acc[1][i] + G, acc[2][i]]); fBW = fmLo.map(f => norm(f) / G); fBWs = filt(fBW, fs, 4);
      for (const k in eff) { const pts = P.map(p => mul(eff[k].reduce((s, j) => add(s, p[j]), [0, 0, 0]), 1 / eff[k].length)); effPos[k] = vecSeries(pts, x => filt(x, fs, 6)); effVel[k] = effPos[k].map(x => deriv(x, t)); }
    }
    const phase = t.map((_, i) => {
      const hand = contact.lHand[i] || contact.rHand[i], foot = contact.lFoot[i] || contact.rFoot[i];
      if (flightRun[i]) return 'flight';
      if ((holdBar[i] || (hand && handsUp[i])) && !foot) return 'swing';
      // the hint says there is swinging here: hands up and no foot down is a swing even when the hands move with the bar (giants, kips)
      if (opts.zoneAt && handsUp[i] && !foot && opts.zoneAt(i) === 'swing') return 'swing';
      if (hand && foot) return 'mixed';
      if (hand) return 'hands';
      if (foot) return 'feet';
      return 'contact';
    });
    // A short contact between two flights is either a tracking blip (one parabola runs through it: merge) or a real
    // quick touch, like a tic-tac or a hand on a wall (the body leaves it with another speed: keep them apart).
    const velOver = (a, b, u) => { const id = []; for (let i = a; i <= b; i++) if (!est[i]) id.push(i); return id.length < 5 ? null : ballisticFit(id.map(i => t[i]), id.map(i => com[i])).vAt(u); };
    const realTouch = (p, s, q) => { if (Math.min(t[p.b] - t[p.a], t[q.b] - t[q.a]) < 0.2) return false; /* too short to measure a speed */ const u = (t[s.a] + t[s.b]) / 2, v0 = velOver(p.a, p.b, u), v1 = velOver(q.a, q.b, u); return !!(v0 && v1 && Math.hypot(v1[0] - v0[0], v1[1] - v0[1]) > 1.2); };
    const segs = segments(phase, t, fs, realTouch);
    for (const sg of segs) { // last look at each flight as a whole: well tracked but not falling = not a flight
      if (sg.kind !== 'flight') continue;
      const id = []; for (let i = sg.a; i <= sg.b; i++) if (!est[i]) id.push(i);
      if (id.length >= 0.7 * (sg.b - sg.a + 1) && !falls(id)) { sg.kind = 'contact'; for (let i = sg.a; i <= sg.b; i++) phase[i] = 'contact'; }
    }
    for (let k = 1; k < segs.length; k++) if (segs[k].kind === segs[k - 1].kind && segs[k].kind !== 'flight') { segs[k - 1].b = segs[k].b; segs.splice(k--, 1); }
    for (const sg of segs) if (sg.kind === 'flight') { const f = fits.find(q => q.a <= sg.b && q.b >= sg.a); if (f && f.fit) sg.fit = f; }
    // Rotations: body frame per frame, angular velocity on body axes
    const RB = P.map(p => bodyFrame(p));
    // Left/right mix-ups flip the body frame by ~180 degrees in one frame, which no real rotation can do: undo them.
    for (let i = 1; i < n; i++) if (dot(RB[i][0], RB[i - 1][0]) < -0.3) RB[i] = [mul(RB[i][0], -1), RB[i][1], mul(RB[i][2], -1)];
    // RB rows = body axes (right, up, forward) in world coords. Body-frame angular velocity = log(B_a B_b^T)/dt.
    const dw = Math.max(1, Math.round(fs / 60));
    const omegaW = t.map((_, i) => { const a = Math.max(0, i - dw), b = Math.min(n - 1, i + dw); const w = logRot(matMul(RB[a], matT(RB[b]))); return mul(w, 1 / (t[b] - t[a])); });
    const omS = vecSeries(omegaW, x => filt(x, fs, 4));
    const rot = t.map((_, i) => ({flip: omS[0][i], twist: omS[1][i], side: omS[2][i]})); // rad/s about right (flip), up (twist), forward (side)
    const inertiaLayout = layoutInertia(heightM);
    const tuck = P.map((p, i) => transverseInertia(p, com[i], RB[i]) / inertiaLayout);
    // In the air the body's angular momentum stays the same: spin x inertia is constant, so tucking speeds the spin
    // up and opening slows it down. The spin is rebuilt from that rule (inertia from the pose, momentum = median).
    if (opts.phys === true) {
      const Is = filt(tuck.map(v => Number.isFinite(v) ? v : 1), fs, 3);
      for (const sg of segs) {
        if (sg.kind !== 'flight' || t[sg.b] - t[sg.a] < 0.3) continue;
        const id = []; for (let i = sg.a; i <= sg.b; i++) if (!est[i]) id.push(i);
        if (id.length < 8) continue;
        const wm = i => Math.hypot(omS[0][i], omS[1][i], omS[2][i]), med2 = v => { const s = v.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
        if (med2(id.map(wm)) < 2) continue; // not spinning: nothing to fix
        const L = med2(id.map(i => Is[i] * wm(i)));
        for (let i = sg.a; i <= sg.b; i++) { const w = wm(i); if (w < 1e-3) continue; const s = Math.max(0.5, Math.min(2, (L / Is[i]) / w)); for (let c = 0; c < 3; c++) omS[c][i] *= s; rot[i] = {flip: omS[0][i], twist: omS[1][i], side: omS[2][i]}; }
      }
    }
    // Limb speeds (world) and relative to CoM
    const limbs = t.map((_, i) => {
      const v = k => speedOf(effVel[k], i), rel = k => norm(sub([effVel[k][0][i], effVel[k][1][i], effVel[k][2][i]], [vel[0][i], vel[1][i], vel[2][i]]));
      return {lFoot: v('lFoot'), rFoot: v('rFoot'), lHand: v('lHand'), rHand: v('rHand'), lFootRel: rel('lFoot'), rFootRel: rel('rFoot'), lHandRel: rel('lHand'), rHandRel: rel('rHand')};
    });
    // Per-frame series
    const series = t.map((tt, i) => {
      const v = [vel[0][i], vel[1][i], vel[2][i]], fm = fmLo[i];
      const wvec = [omS[0][i], omS[1][i], omS[2][i]], wmag = norm(wvec);
      const head = sub(P[i][J.nose], com[i]), feet = sub(mid3(P[i][J.lAn], P[i][J.rAn]), com[i]);
      const perp = r => { const wu = wmag > 1e-6 ? mul(wvec, 1 / wmag) : [0, 0, 0]; return norm(sub(r, mul(wu, dot(r, wu)))); };
      return {
        t: tt, time: frames[i].t, est: est[i], depthOK: okZ[i],
        com: [comS[0][i], comS[1][i], comS[2][i]], vel: v, speed: norm(v), hSpeed: Math.hypot(v[0], v[2]), vUp: v[1],
        force: fBW[i], forceS: fBWs[i], power: dot(mul(fm, mass), v) / mass, // W/kg
        phase: phase[i], contacts: Object.keys(contact).filter(k => contact[k][i]),
        omega: wmag, flip: rot[i].flip, twist: rot[i].twist, side: rot[i].side, tuck: tuck[i],
        gHead: wmag * wmag * perp(head) / G, gFeet: wmag * wmag * perp(feet) / G,
        limbs: limbs[i],
      };
    });
    const aud = opts.audio && opts.audio.db ? {t0: opts.audio.t0 - frames[0].t, rate: opts.audio.rate, db: opts.audio.db} : null;
    const moves = segs.map((s, k) => moveMetrics(s, k, segs, series, P, com, t, fs, mass, accHi, effPos, opts.flipHint, opts.pin !== false, aud, Z, comRaw)); // pin: planted-feet averaging, on unless turned off (tested on the calibration clips 2026-12-19)
    const counts = {};
    for (const m of moves) { counts[m.kind] = (counts[m.kind] || 0) + 1; m.name = `${m.label} ${counts[m.kind]}`; }
    const conf = {
      tracked: frames.filter(f => f.ok).length / n,
      estimatedFrames: est.filter(Boolean).length,
      depthVaries: (Math.max(...Z) - Math.min(...Z)) / median(Z) > 0.25,
      gravityScale: cal.k, gravityFlights: cal.flights,
    };
    return {series, moves, P, com, conf, fs, frames, camera: cam, Rw, cal, floorUsed};
  }

  // ---------- helpers ----------
  // In the air nothing can change the body's sideways speed. When a stretch without visible contacts does not fall at
  // real gravity AND its sideways speed (in the picture, not depth) changes by more than 1.2 m/s partway, something was
  // touched there. Both signs are required, so a flight that is only badly tracked is left alone.
  function hiddenTouch(good, com, t, a, b, fs) {
    if (t[b] - t[a] < 0.35 || good.length < 12) return null;
    const g = -2 * E.polyfit(good.map(k => t[k] - t[a]), good.map(k => com[k][1]), 2)[2];
    if (g > 0.75 * G && g < 1.3 * G) return null;
    const h = Math.max(3, Math.round(fs * 0.08)), ax = {};
    for (const i of good) {
      if (i < a + h || i > b - h) continue; // the push-off and the landing themselves
      const id = good.filter(k => Math.abs(k - i) <= h); if (id.length < h + 2) continue;
      ax[i] = 2 * E.polyfit(id.map(k => t[k] - t[i]), id.map(k => com[k][0]), 2)[2];
    }
    let best = null;
    for (let i = a + h; i <= b - h;) {
      if (!(Math.abs(ax[i]) > 6)) { i++; continue; }
      const sg = Math.sign(ax[i]); let j = i, dv = 0;
      while (j <= b - h && (ax[j] === undefined || ax[j] * sg > 6)) { if (ax[j] !== undefined) dv += Math.abs(ax[j]) * (t[j] - t[j - 1]); j++; }
      if (dv > 1.2 && (!best || dv > best.dv)) best = {from: i, to: j - 1, dv};
      i = j;
    }
    return best;
  }
  function ballisticFit(tt, pts) {
    // per axis: p = p0 + v0 t + 0.5 a t^2 with a = (0, -G, 0)
    const acc = [0, -G, 0], co = [0, 1, 2].map(c => {
      const y = pts.map((p, i) => p[c] - 0.5 * acc[c] * tt[i] * tt[i]);
      const [p0, v0] = E.polyfit(tt, y, 1); return [p0, v0];
    });
    const at = u => [0, 1, 2].map(c => co[c][0] + co[c][1] * u + 0.5 * acc[c] * u * u);
    const vAt = u => [0, 1, 2].map(c => co[c][1] + acc[c] * u);
    const rms = Math.sqrt(pts.reduce((q, p, i) => q + norm(sub(p, at(tt[i]))) ** 2, 0) / pts.length);
    return {at, vAt, rms};
  }
  function fillLinear(a) {
    const out = a.slice(), idx = a.map((v, i) => Number.isFinite(v) ? i : -1).filter(i => i >= 0);
    if (!idx.length) return a.map(() => 5);
    for (let i = 0; i < a.length; i++) {
      if (Number.isFinite(out[i])) continue;
      let p = -1, q = -1; for (const k of idx) { if (k < i) p = k; else { q = k; break; } }
      out[i] = p < 0 ? a[q] : q < 0 ? a[p] : a[p] + (a[q] - a[p]) * (i - p) / (q - p);
    }
    return out;
  }
  function hampel(a, w, k) {
    return a.map((v, i) => { const nb = a.slice(Math.max(0, i - w), i + w + 1), m = median(nb), s = 1.4826 * median(nb.map(x => Math.abs(x - m))); return Math.abs(v - m) > k * s + 1e-9 ? m : v; });
  }
  function centreOfMass3(p) {
    let c = [0, 0, 0];
    const head = mid3(p[J.lEar], p[J.rEar]);
    c = add(c, mul(head, 0.0694));
    c = add(c, mul(lerp3(mid3(p[J.lSh], p[J.rSh]), mid3(p[J.lHip], p[J.rHip]), 0.45), 0.4346));
    for (const [a, b, m, k] of SEG) c = add(c, mul(lerp3(p[a], p[b], k), m));
    return c;
  }
  function bodyFrame(p) {
    const up = unit(sub(mid3(p[J.lSh], p[J.rSh]), mid3(p[J.lHip], p[J.rHip])));
    let right = sub(mid3(p[J.rHip], p[J.rSh]), mid3(p[J.lHip], p[J.lSh]));
    right = unit(sub(right, mul(up, dot(right, up))));
    const fwd = cross(right, up);
    return [right, up, fwd];
  }
  function segPoints(p) {
    const pts = [[mid3(p[J.lEar], p[J.rEar]), 0.0694], [lerp3(mid3(p[J.lSh], p[J.rSh]), mid3(p[J.lHip], p[J.rHip]), 0.45), 0.4346]];
    for (const [a, b, m, k] of SEG) pts.push([lerp3(p[a], p[b], k), m]);
    return pts;
  }
  function transverseInertia(p, c, B) {
    // About the body's right (somersault) axis through the CoM; point masses at segment centres.
    let I = 0; const ax = B[0];
    for (const [q, m] of segPoints(p)) { const r = sub(q, c); const d = sub(r, mul(ax, dot(r, ax))); I += m * dot(d, d); }
    return I;
  }
  function layoutInertia(h) { // straight body, arms down: segment centres along the long axis
    const ys = [0.93, 0.62, 0.73, 0.73, 0.56, 0.56, 0.44, 0.44, 0.42, 0.42, 0.18, 0.18, 0.02, 0.02].map(y => y * h);
    const ms = [0.0694, 0.4346, .0271, .0271, .0162, .0162, .0061, .0061, .1416, .1416, .0433, .0433, .0137, .0137];
    const cy = ys.reduce((s, y, i) => s + y * ms[i], 0);
    return ys.reduce((s, y, i) => s + ms[i] * (y - cy) ** 2, 0);
  }
  function runFilter(b, minLen) { // remove runs shorter than minLen
    const out = b.slice(); let i = 0;
    while (i < b.length) { let j = i; while (j < b.length && b[j] === b[i]) j++; if (j - i < minLen) for (let k = i; k < j; k++) out[k] = !b[i]; i = j; }
    return out;
  }
  // Contacts from the picture: a foot or hand that stays still in the image (fixed camera) is on something.
  // The image is far more precise than depth, so takeoff and landing are found here. Speed is in torso lengths per
  // second so it works at any distance; stillness must last ~0.1 s, longer than a foot "pauses" at the top of a jump.
  function contacts2D(lS, okRaw, t, fs, n, raw, free) {
    // short tracking gaps (up to 3 frames) are bridged: a planted foot does not lift because one frame was dropped
    const okF = okRaw.slice();
    for (let i = 0; i < n;) { if (okRaw[i]) { i++; continue; } let j = i; while (j < n && !okRaw[j]) j++; if (i > 0 && j < n && j - i <= 3) for (let k = i; k < j; k++) okF[k] = true; i = j; }
    const P2 = (j, i) => [lS[j][0][i], lS[j][1][i]], mid2 = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const torsoRaw = t.map((_, i) => okF[i] ? d2(mid2(P2(J.lSh, i), P2(J.rSh, i)), mid2(P2(J.lHip, i), P2(J.rHip, i))) : NaN);
    const w = Math.max(3, Math.round(fs * 0.25)), torso = torsoRaw.map((_, i) => { const v = []; for (let k = Math.max(0, i - w); k <= Math.min(n - 1, i + w); k++) if (Number.isFinite(torsoRaw[k])) v.push(torsoRaw[k]); return v.length ? median(v) : NaN; });
    // bent forward towards the camera a torso looks short, and everything measured in torso lengths would look fast: the body
    // is never taken for smaller than 80% of what it measured within 1.5 s
    const w15 = Math.round(fs * 1.5), top = torso.map((_, i) => { const v = []; for (let k = Math.max(0, i - w15); k <= Math.min(n - 1, i + w15); k += 3) if (Number.isFinite(torso[k])) v.push(torso[k]); v.sort((a, b) => a - b); return v.length ? v[Math.floor(v.length * 0.8)] : NaN; });
    const seenT = fillLinear(torso), tor = fillLinear(torso.map((v, i) => (Number.isFinite(v) ? Math.max(v, 0.8 * top[i]) : v))), h = Math.max(1, Math.round(fs / 30));
    const speed = (j, size) => t.map((_, i) => { const a = Math.max(0, i - h), b = Math.min(n - 1, i + h), p = P2(j, a), q = P2(j, b); return d2(p, q) / (t[b] - t[a]) / size[i]; });
    const run = (arr, len) => { const out = arr.slice().fill(false); let i = 0; while (i < n) { if (!arr[i]) { i++; continue; } let j = i; while (j < n && arr[j]) j++; if (j - i >= len) for (let k = i; k < j; k++) out[k] = true; i = j; } return out; };
    const minRun = Math.max(5, Math.round(fs * 0.1)), still = 0.6, SOFT = 0.9;
    const pts = {lFoot: [J.lToe, J.lHeel, J.lAn], rFoot: [J.rToe, J.rHeel, J.rAn], lHand: [J.lWr, J.lIdx], rHand: [J.rWr, J.rIdx]};
    const out = {}, held = [], soft2 = {};
    for (const k in pts) {
      const sp = pts[k].map(j => speed(j, k.includes('Hand') ? seenT : tor));
      // a gripping hand turns around the bar (wrist moves a little), so hands get a looser limit than planted feet
      const lim = k.includes('Hand') ? 1.8 : still;
      const ok = t.map((_, i) => okF[i] && pts[k].some((j, z) => sp[z][i] < lim));
      if (typeof process !== 'undefined' && process.env.DBGS && k === process.env.DBGS) for (let i = 0; i < n; i++) console.log('s', i, t[i].toFixed(2), okF[i] ? 'ok' : '--', pts[k].map((j, z) => sp[z][i].toFixed(2)).join(' '), tor[i].toFixed(0));
      // One shaky frame does not lift a planted foot: the contact holds while the foot stays nearly still, as long as it was
      // really still for the full 0.1 s in all. (The top of a jump is that slow for about half as long.)
      let c;
      if (k.includes('Hand')) c = run(ok, minRun);
      else { c = ok.slice().fill(false); const soft = t.map((_, i) => okF[i] && pts[k].some((j, z) => sp[z][i] < SOFT)); let i = 0; while (i < n) { if (!soft[i]) { i++; continue; } let j = i, q = 0; while (j < n && soft[j]) { if (ok[j]) q++; j++; } if (q >= minRun) for (let e = i; e < j; e++) c[e] = true; i = j; }
        // A small or blurred foot trembles in the picture although it stands. Where the body is clearly not falling, something carries
        // it: there a foot counts as planted when its average movement over 0.15 s is close to nothing, tremble or not.
        if (free) { const w = Math.max(3, Math.round(fs * 0.07)), q = [0, 1].map(d => t.map((_, i) => pts[k].reduce((x, j) => x + lS[j][d][i], 0) / 3)), v = t.map((_, i) => { const a = Math.max(0, i - w), b = Math.min(n - 1, i + w); let sx = 0, m = 0; for (let e = a; e <= b; e++) { sx += t[e]; m++; } sx /= m; let xx = 0; const g = [0, 0]; for (let e = a; e <= b; e++) { xx += (t[e] - sx) ** 2; for (const d of [0, 1]) g[d] += (t[e] - sx) * q[d][e]; } return Math.hypot(g[0], g[1]) / xx / tor[i]; }), hipY = i => (lS[J.lHip][1][i] + lS[J.rHip][1][i]) / 2, below = i => okF[i] && Math.max(...pts[k].map(j => lS[j][1][i])) - hipY(i) > 0.35 * tor[i];
          const calm = run(t.map((_, i) => !free[i] && v[i] < 1.5 && below(i)), minRun);
          for (let i = 0; i < n;) { if (!calm[i]) { i++; continue; } let j = i, e = -1; while (j < n && calm[j]) { if (v[j] < 0.9 || c[j]) e = j; j++; } for (let q = i; q <= (e < 0 ? j - 1 : e); q++) c[q] = true; i = j; } // where the foot starts to go is where it was last really still
          soft2[k] = run(t.map((_, i) => v[i] < 2.2 && below(i)), minRun); }
      }
      // Edges: a landing foot is still settling (impact, smoothing) for a moment after touchdown, and a foot
      // starts moving a little before it leaves. Extend each still run back while the foot is clearly slowing
      // down into it (touchdown), and forward while it only starts to move (takeoff).
      const vmin = i => Math.min(...sp.map(a => a[i]));
      const back = Math.round(fs * 0.15), fwd = Math.round(fs * 0.06);
      for (let i = 0; i < n; i++) {
        if (!c[i] || (i > 0 && c[i - 1])) continue;
        for (let k = i - 1; k >= Math.max(0, i - back) && okF[k] && vmin(k) < 4.5 && !c[k]; k--) c[k] = true;
      }
      for (let i = n - 1; i >= 0; i--) {
        if (!c[i] || (i < n - 1 && c[i + 1])) continue;
        for (let k = i + 1; k <= Math.min(n - 1, i + fwd) && okF[k] && vmin(k) < 2.5 && !c[k]; k++) c[k] = true;
      }
      if (k.includes('Hand')) { // a still hand only supports when placed: above the shoulders or reaching away from the hips
        const sh = k[0] === 'l' ? J.lSh : J.rSh, hip = k[0] === 'l' ? J.lHip : J.rHip, wr = pts[k][0];
        // ...and it is reaching away from the body's centre: a hand gripping the shins in a tuck sits near the CoM
        // and can look still at the top of a flight
        const cm = i => { const hm = mid2(P2(J.lHip, i), P2(J.rHip, i)), sm = mid2(P2(J.lSh, i), P2(J.rSh, i)); return [hm[0] + 0.4 * (sm[0] - hm[0]), hm[1] + 0.4 * (sm[1] - hm[1])]; };
        c = c.map((v, i) => v && d2(P2(wr, i), cm(i)) > 1.1 * seenT[i] && (lS[wr][1][i] < lS[sh][1][i] || d2(P2(wr, i), P2(hip, i)) > 0.8 * seenT[i]));
      }
      // Touchdown from the foot's height in the picture (raw, unsmoothed): a landing foot is down from the first frame
      // it reaches the level it then stands at. The speed rule above reacts 2-3 frames late at touchdown (checked
      // frame by frame on the calibration clips), so contacts may only start earlier here, by at most 4 frames.
      if (raw && k.includes('Foot')) {
        const fy = q => { const f = raw[q]; if (!f || !f.ok) return NaN; return Math.max(...pts[k].slice(0, 2).map(j => f.lm[j][1])); };
        let i = 0;
        while (i < n) {
          if (!c[i]) { i++; continue; } let e = i; while (e < n && c[e]) e++; e--;
          const ys = []; for (let q = i; q <= Math.min(e, i + Math.round(fs * 0.2)); q++) { const y = fy(q); if (Number.isFinite(y)) ys.push(y); }
          if (ys.length >= 3 && i > 0 && !c[i - 1]) {
            ys.sort((x, y) => x - y); const g = ys[ys.length >> 1], tol = 0.05 * tor[i];
            for (let q = i - 1; q >= Math.max(0, i - 4) && Number.isFinite(fy(q)) && fy(q) >= g - tol && !c[q]; q--) c[q] = true;
          }
          i = e + 1;
        }
      }
      out[k] = c;
      // The body was unreadable for a moment (up to 0.2 s), but the foot stood in the same place before and after: it never left
      for (let i = 1; i < n;) { if (okF[i]) { i++; continue; } let j = i; while (j < n && !okF[j]) j++; if (j < n && j - i <= Math.round(fs * 0.2)) { const at = q => [0, 1].map(d => pts[k].reduce((x, z) => x + lS[z][d][q], 0) / pts[k].length), near = c[i - 1] || c[i - 2] || c[j] || c[j + 1]; if (near && k.includes('Foot') && d2(at(i - 1), at(j)) < 0.2 * tor[i]) { for (let q = i - 1; q <= j; q++) c[q] = true; for (let q = i; q < j; q++) held.push(q); } } i = j; }
    }
    out.soft = soft2; out.okB = okF.slice(); for (const q of held) out.okB[q] = true;
    return out;
  }

  function segments(phase, t, fs, realTouch) {
    let segs = []; let i = 0;
    while (i < phase.length) { let j = i; while (j < phase.length && phase[j] === phase[i]) j++; segs.push({kind: phase[i], a: i, b: j - 1}); i = j; }
    // merge very short segments into neighbours
    const minLen = k => Math.round(fs * (k === 'flight' ? 0.07 : 0.1));
    let changed = true;
    while (changed && segs.length > 1) {
      changed = false;
      for (let k = 0; k < segs.length; k++) {
        const s = segs[k]; if (s.b - s.a + 1 >= minLen(s.kind)) continue;
        const prev = segs[k - 1], next = segs[k + 1];
        if (s.kind !== 'flight' && prev && next && prev.kind === 'flight' && next.kind === 'flight' && realTouch && realTouch(prev, s, next)) continue;
        // Never grow a flight with leftover contact frames: flights are set by physics.
        const cands = [prev, next].filter(Boolean), nonFlight = cands.filter(c => c.kind !== 'flight');
        const pool = s.kind !== 'flight' && nonFlight.length ? nonFlight : cands;
        const into = pool.length === 1 ? pool[0] : (pool[0].b - pool[0].a > pool[1].b - pool[1].a ? pool[0] : pool[1]);
        into.a = Math.min(into.a, s.a); into.b = Math.max(into.b, s.b); segs.splice(k, 1); changed = true; break;
      }
      for (let k = 1; k < segs.length; k++) if (segs[k].kind === segs[k - 1].kind) { segs[k - 1].b = segs[k].b; segs.splice(k, 1); changed = true; break; }
    }
    return segs;
  }

  // Fill lost frames: CoM by physics, pose carried from the nearest good frames.
  function fillLost(P, com, t, est) {
    const n = P.length;
    let i = 0;
    while (i < n) {
      if (!est[i]) { i++; continue; }
      let j = i; while (j < n && est[j]) j++;
      const a = i - 1, b = j; // good frames around the gap
      if (a < 0 && b >= n) throw new Error('The athlete was not found in this clip.');
      if (a < 0 || b >= n) { const src = a < 0 ? b : a; for (let k = i; k < j; k++) { P[k] = P[src].map(p => p.slice()); com[k] = com[src].slice(); } i = j; continue; }
      const T = t[b] - t[a];
      // Is this a hang (hands nearly at the same place before and after, above the head)?
      const hand = p => mid3(p[J.lWr], p[J.rWr]);
      const handV = q => q > 0 && q < n - 1 && !est[q - 1] && !est[q + 1] ? norm(sub(hand(P[q + 1]), hand(P[q - 1]))) / (t[q + 1] - t[q - 1]) : (q > 0 && !est[q - 1] ? norm(sub(hand(P[q]), hand(P[q - 1]))) / (t[q] - t[q - 1]) : 0);
      const hanging = norm(sub(hand(P[a]), hand(P[b]))) < 0.25 && hand(P[a])[1] > P[a][J.nose][1] && hand(P[b])[1] > P[b][J.nose][1] && handV(a) < 0.8 && handV(b) < 0.8;
      const vfit = (lo, hi) => { const id = []; for (let q = lo; q <= hi; q++) if (q >= 0 && q < n && !est[q] && com[q]) id.push(q); if (id.length < 2) return [0, 0, 0]; return [0, 1, 2].map(c => E.polyfit(id.map(q => t[q]), id.map(q => com[q][c]), 1)[1]); };
      const va = vfit(a - 4, a), vb = vfit(b, b + 4);
      const ballistic = Math.abs((vb[1] - va[1]) / T + G) < 4; // vertical speed change matches gravity
      for (let k = i; k < j; k++) {
        const s = (t[k] - t[a]) / T, tau = t[k] - t[a];
        let c;
        if (hanging) {
          const bar = mid3(hand(P[a]), hand(P[b])), ra = sub(com[a], bar), rb = sub(com[b], bar);
          const r = norm(ra) + (norm(rb) - norm(ra)) * s;
          c = add(bar, mul(unit(lerp3(unit(ra), unit(rb), s)), r));
        } else if (ballistic) {
          const v0 = mul(add(sub(com[b], com[a]), [0, 0.5 * G * T * T, 0]), 1 / T);
          c = add(add(com[a], mul(v0, tau)), [0, -0.5 * G * tau * tau, 0]);
        } else { // cubic Hermite
          const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
          c = add(add(mul(com[a], h00), mul(va, h10 * T)), add(mul(com[b], h01), mul(vb, h11 * T)));
        }
        const pose = P[a].map((p, q) => lerp3(sub(p, com[a]), sub(P[b][q], com[b]), s));
        P[k] = pose.map(p => add(p, c)); com[k] = c;
      }
      i = j;
    }
  }

  // Find free-flight windows and use them to correct scale (|g| = 9.81) and the vertical direction.
  function gravityCalibrate(com, t, fs, est) {
    const n = com.length, w = Math.max(6, Math.round(fs * 0.12));
    const fits = [];
    for (let i = 0; i + w < n; i += Math.max(2, w >> 1)) {
      const idx = []; for (let k = i; k < i + w; k++) if (!est[k]) idx.push(k);
      if (idx.length < w * 0.8) continue;
      const tt = idx.map(k => t[k] - t[i]);
      const a = [0, 1, 2].map(c => 2 * E.polyfit(tt, idx.map(k => com[k][c]), 2)[2]);
      const co = [0, 1, 2].map(c => E.polyfit(tt, idx.map(k => com[k][c]), 2));
      const rms = Math.sqrt(idx.reduce((q, k, z) => q + [0, 1, 2].reduce((r2, c) => r2 + (com[k][c] - (co[c][0] + co[c][1] * tt[z] + co[c][2] * tt[z] * tt[z])) ** 2, 0), 0) / idx.length);
      const mag = norm(a);
      if (rms < 0.025 && mag > 5 && mag < 16 && a[1] < 0 && Math.abs(a[1]) / mag > 0.8) fits.push({a, mag, i});
    }
    // Consistent free-fall windows: near-identical acceleration vectors
    if (fits.length < 2) return {k: 1, R: null, flights: 0};
    const mags = fits.map(f => f.mag), m = median(mags);
    const good = fits.filter(f => Math.abs(f.mag - m) / m < 0.2);
    if (good.length < 2) return {k: 1, R: null, flights: 0};
    const aMean = good.reduce((s, f) => add(s, f.a), [0, 0, 0]).map(x => x / good.length);
    const wgt = Math.min(0.7, good.length / 12);
    const k = Math.exp(wgt * Math.log(G / norm(aMean)));
    // Rotate so measured gravity points straight down (blend by weight)
    const down = unit(aMean), target = [0, -1, 0];
    const axis = cross(down, target), s = norm(axis), c = dot(down, target);
    let R = null;
    if (s > 1e-4) {
      const ang = Math.atan2(s, c) * wgt, u = mul(axis, 1 / s), cs = Math.cos(ang), sn = Math.sin(ang), C = 1 - cs;
      R = [[cs + u[0] * u[0] * C, u[0] * u[1] * C - u[2] * sn, u[0] * u[2] * C + u[1] * sn], [u[1] * u[0] * C + u[2] * sn, cs + u[1] * u[1] * C, u[1] * u[2] * C - u[0] * sn], [u[2] * u[0] * C - u[1] * sn, u[2] * u[1] * C + u[0] * sn, cs + u[2] * u[2] * C]];
    }
    return {k, R, flights: good.length};
  }

  // ---------- per move metrics ----------
  const LABEL = {flight: 'Flight', swing: 'Swing', feet: 'Feet contact', hands: 'Hands contact', mixed: 'Hands + feet', contact: 'Moving'};
  function moveMetrics(s, k, segs, S, P, com, t, fs, mass, accHi, effPos, flipHint, pin, aud, Zd, comRaw) {
    const n = S.length;
    const r = S.slice(s.a, s.b + 1), dur = t[s.b] - t[s.a] + 1 / fs;
    // Robust peak: 95th percentile of tracked frames (single-frame glitches must not become 'peaks')
    const rt = r.filter(x => !x.est), base = rt.length >= 3 ? rt : r;
    const max = (f) => { const v = base.map(f).filter(Number.isFinite).sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * 0.95))] : NaN; };
    const boneCV = (() => { // how much the limbs change length in this stretch (a steady body = a trustworthy pose)
      const pairs = [[J.lHip, J.lKn], [J.rHip, J.rKn], [J.lKn, J.lAn], [J.rKn, J.rAn], [J.lSh, J.lEl], [J.rSh, J.rEl], [J.lEl, J.lWr], [J.rEl, J.rWr]];
      let sum = 0, cnt = 0; for (const [p, q] of pairs) { const v = []; for (let i = s.a; i <= s.b; i++) if (!S[i].est) v.push(norm(sub(P[i][p], P[i][q]))); if (v.length < 4) continue; const mu = v.reduce((x, y) => x + y, 0) / v.length; sum += Math.sqrt(v.reduce((x, y) => x + (y - mu) ** 2, 0) / v.length) / (mu || 1); cnt++; }
      return cnt ? sum / cnt : NaN; })();
    const m = {kind: s.kind, label: LABEL[s.kind] || 'Phase', a: s.a, b: s.b, t0: t[s.a], t1: t[s.b], duration: dur, boneCV,
      estimatedShare: r.filter(x => x.est).length / r.length, depthShare: r.filter(x => !x.depthOK).length / r.length};
    m.peakSpeed = max(x => x.speed);
    m.peakForce = max(x => x.forceS); m.avgForce = r.reduce((q, x) => q + x.forceS, 0) / r.length;
    m.peakForceN = m.peakForce * mass * G;
    m.peakPower = max(x => x.power) * mass; m.avgPower = r.reduce((q, x) => q + Math.max(0, x.power), 0) / r.length * mass;
    m.peakFoot = max(x => Math.max(x.limbs.lFoot, x.limbs.rFoot)); m.peakHand = max(x => Math.max(x.limbs.lHand, x.limbs.rHand));
    m.peakFootRel = max(x => Math.max(x.limbs.lFootRel, x.limbs.rFootRel)); m.peakHandRel = max(x => Math.max(x.limbs.lHandRel, x.limbs.rHandRel));
    // Rotation (any phase, most relevant in flight)
    const deg = x => x * 180 / Math.PI;
    m.peakFlip = deg(max(x => Math.abs(x.flip))); m.peakTwist = deg(max(x => Math.abs(x.twist))); m.peakSide = deg(max(x => Math.abs(x.side)));
    m.peakOmega = deg(max(x => x.omega));
    m.minTuck = r.reduce((q, x) => Math.min(q, x.tuck), Infinity);
    m.peakGHead = max(x => x.gHead); m.peakGFeet = max(x => x.gFeet);
    const sum = key => r.reduce((q, x) => q + x[key], 0) / fs;
    m.totalFlip = deg(sum('flip')); m.totalTwist = deg(sum('twist')); m.totalSide = deg(sum('side')); m.rawFlip = m.totalFlip;
    if (s.kind === 'flight' && dur > 0.35) {
      // Whole turns: a flight that starts and ends upright and is upside down in between turned a whole number of
      // times. Count the upside-down episodes seen in tracked frames (and the measured rotation), then scale the
      // rotation-speed profile so it adds up to those turns. Inverted bodies are where pose models fail most, so
      // the raw rotation is unreliable exactly there; whole turns are not.
      const upY = i => { const p = P[i], u = sub(mid3(p[J.lSh], p[J.rSh]), mid3(p[J.lHip], p[J.rHip])); return u[1] / (norm(u) || 1); };
      let episodes = 0, inv = false, lastGood = -1;
      for (let i = s.a; i <= s.b; i++) {
        if (S[i].est) continue;
        const y = upY(i);
        if (!inv && y < -0.3) { inv = true; episodes++; } else if (inv && y > 0.3) inv = false;
        lastGood = i;
      }
      // upright shortly before takeoff and shortly after landing (landing poses can be deep and leaning)
      const w3 = Math.round(fs * 0.3), upAny = (a, b) => { for (let i = Math.max(0, a); i <= Math.min(n - 1, b); i++) if (!S[i].est && upY(i) > 0.5) return true; return false; };
      const startUp = upAny(s.a - w3, s.a), endUp = upAny(s.b, s.b + w3);
      // Rotation seen in the picture plane (side views): unwrap the torso angle over tracked frames; across an
      // untracked stretch keep turning the way the body was already turning (a flip does not reverse in the air).
      let ang2 = 0, prevA = null, dirn = 0, gap = 0;
      for (let i = Math.max(0, s.a - 1); i <= Math.min(n - 1, s.b + 1); i++) {
        if (S[i].est) { gap++; continue; }
        const p = P[i], u = sub(mid3(p[J.lSh], p[J.rSh]), mid3(p[J.lHip], p[J.rHip])), a = Math.atan2(u[0], u[1]);
        if (prevA !== null) {
          let d = a - prevA; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
          if (gap > 0 && Math.abs(d) > Math.PI / 2 && dirn && Math.sign(d) !== dirn) d += dirn * 2 * Math.PI;
          ang2 += d; if (Math.abs(ang2) > 0.3) dirn = Math.sign(ang2);
        }
        prevA = a; gap = 0;
      }
      const turns2D = Math.round(Math.abs(ang2) / (2 * Math.PI) - 0.15);
      const measured = Math.abs(m.totalFlip) / 360;
      let turns = Math.max(turns2D, episodes ? Math.max(episodes, Math.round(measured)) : (measured > 0.6 ? Math.round(measured) : 0));
      // Hint (the raw tracking saw the body upside down in these seconds): a long flight that starts and ends upright and
      // visibly turned (a third of the way round, or 40° with much of it hidden) is counted as one whole flip, even if the upside-down
      // frames were hidden (back views, motion blur).
      if (!turns && flipHint && flipHint(s.a, s.b) && dur > 0.6 && (measured >= 0.3 || (m.estimatedShare >= 0.3 && measured >= 0.11))) { turns = 1; m.flipFromHint = true; }
      if (turns && startUp && endUp) {
        // Profile from physics: in the air angular momentum is conserved, so turning speed is inversely proportional
        // to the body's moment of inertia (tight tuck = fast). The tuck is measured on tracked frames and filled
        // across unseen ones; the curve is then scaled so it adds up to the whole turns.
        const tk = fillLinear(r.map(x => x.est || !Number.isFinite(x.tuck) ? NaN : Math.min(1.3, Math.max(0.25, x.tuck))));
        const okTuck = tk.every(Number.isFinite);
        const w = okTuck ? tk.map(v => 1 / v) : r.map(x => x.est ? NaN : Math.abs(x.flip)), wf = okTuck ? w : fillLinear(w);
        m.flipModel = okTuck ? 'angular momentum' : 'measured';
        const area = wf.reduce((q, v) => q + v, 0) / fs / (2 * Math.PI);
        if (area > 0.05) {
          const k = turns / area, old = m.peakFlip;
          m.peakFlip = deg(Math.max(...wf.map(v => v * k).sort((a, b) => a - b).slice(0, Math.max(1, Math.ceil(wf.length * 0.95)))));
          // sanity limit: even a very tight tuck turns at most ~2.2x its average speed over the flight
          m.peakFlip = Math.min(m.peakFlip, 2.2 * turns * 360 / dur);
          m.peakOmega = Math.max(m.peakFlip, Math.min(m.peakOmega, m.peakFlip * 1.3));
          // centrifugal g at head and feet from the corrected peak speed and how close they were held to the
          // CoM (tucked radius from tracked frames)
          const om = m.peakFlip * Math.PI / 180, rads = j => { const v = []; for (let i = s.a; i <= s.b; i++) if (!S[i].est) v.push(norm(sub(j(P[i]), com[i]))); v.sort((a, b) => a - b); return v.length ? v[Math.floor(v.length * 0.25)] : NaN; };
          const rH = rads(p => p[J.nose]), rF = rads(p => mid3(p[J.lAn], p[J.rAn]));
          if (Number.isFinite(rH)) m.peakGHead = om * om * rH / G;
          if (Number.isFinite(rF)) m.peakGFeet = om * om * rF / G;
          // twist measured while upside down is mostly left/right confusion: keep it only if clearly real
          if (m.peakTwist > 0.8 * m.peakFlip && episodes) m.twistUnsure = true;
        }
        m.flipTurns = turns; m.totalFlip = Math.sign(m.totalFlip || 1) * turns * 360;
      }
    }
    if (s.kind === 'flight') {
      let v0 = S[s.a].vel, v1 = S[s.b].vel;
      if (s.fit) { v0 = s.fit.fit.vAt(t[s.a] - s.fit.t0 - 0.5 / fs); v1 = s.fit.fit.vAt(t[s.b] - s.fit.t0 + 0.5 / fs); m.duration = t[s.b] - t[s.a] + 1 / fs; m.fitted = true; }
      m.takeoffSpeed = norm(v0); m.takeoffAngle = deg(Math.atan2(v0[1], Math.hypot(v0[0], v0[2])));
      m.impactSpeed = norm(v1); m.impactVy = -v1[1];
      if (m.fitted) {
        // In the air only gravity acts: with the flight time from the picture (precise) and the fitted takeoff
        // velocity, height, drop and distance follow from physics instead of from noisy positions.
        const T = m.duration;
        m.rise = Math.max(0, v0[1]) ** 2 / (2 * G);
        m.drop = -(v0[1] * T - 0.5 * G * T * T);
        m.distance = Math.hypot(v0[0], v0[2]) * T;
        // Sound as a clock: a clear landing bang in a quiet room times the touchdown between frames.
        if (aud) { const st = soundTouchdown(aud, t[s.b] + 0.5 / fs, fs, (Zd && Zd[s.b] ? Zd[s.b] : 3) / 343);
          if (st && Number.isFinite(st.t) && Math.abs(st.t - (t[s.b] + 0.5 / fs)) <= 1.5 / fs) { const T2 = st.t - (t[s.a] - 0.5 / fs); m.soundShiftMs = (T2 - T) * 1000; m.soundSnr = st.snr; m.duration = T2; m.drop = -(v0[1] * T2 - 0.5 * G * T2 * T2); m.distance = Math.hypot(v0[0], v0[2]) * T2; }
          else if (st && st.why) m.soundSkip = st.why; }
        // feet travel: toes before takeoff to toes after landing (what you'd measure with a tape, e.g. edge to edge)
        const toe = i => mid3(P[i][J.lToe], P[i][J.rToe]), ia = Math.max(0, s.a - 1), ib = Math.min(n - 1, s.b + 2);
        if (pin) { // planted feet: average where each foot stood over its whole contact, not one frame
          const feetOn = (i0, dir, maxF) => { const pts = []; for (let q = 0, i = i0; q < maxF && i >= 0 && i < n; q++, i += dir) { const c = S[i].contacts || []; if (!c.includes('lFoot') && !c.includes('rFoot')) { if (pts.length) break; continue; } if (S[i].est) continue; const ps = []; if (c.includes('lFoot')) ps.push(P[i][J.lToe]); if (c.includes('rFoot')) ps.push(P[i][J.rToe]); pts.push(ps.length > 1 ? mid3(ps[0], ps[1]) : ps[0]); } return pts.length >= 2 ? [0, 1, 2].map(cc => pts.reduce((q, p) => q + p[cc], 0) / pts.length) : null; };
          const A = feetOn(s.a - 1, -1, Math.round(fs * 0.3)), B = feetOn(s.b + 1, 1, Math.round(fs * 0.12));
          if (A && B) { const d = sub(B, A); m.feetDistance = Math.hypot(d[0], d[2]); m.feetDrop = -d[1]; }
          else if (!S[ia].est && !S[ib].est) { const d = sub(toe(ib), toe(ia)); m.feetDistance = Math.hypot(d[0], d[2]); m.feetDrop = -d[1]; }
        } else if (!S[ia].est && !S[ib].est) { const d = sub(toe(ib), toe(ia)); m.feetDistance = Math.hypot(d[0], d[2]); m.feetDrop = -d[1]; }
        // Same-level jump: height from flight time alone (h = g T^2 / 8), the standard lab method; no depth needed.
        // Only when takeoff and landing really are level: the feet say so AND the fitted rise agrees with the flight
        // time. A step up or down onto something (a box, a wall) gets its rise instead, never the level formula.
        const jh = G * m.duration * m.duration / 8;
        if (Number.isFinite(m.feetDrop) && Math.abs(m.feetDrop) < 0.15 && Math.abs(m.drop) < 0.12 && Math.abs(jh - m.rise) <= Math.max(0.06, 0.35 * jh)) m.jumpHeight = jh;
        else if (Number.isFinite(m.feetDrop) && Math.abs(m.feetDrop) < 0.15) m.heightCheck = 'levels differ';
      } else {
        m.rise = Math.max(...r.map(x => x.com[1])) - S[s.a].com[1];
        m.drop = S[s.a].com[1] - S[s.b].com[1];
        m.distance = Math.hypot(S[s.b].com[0] - S[s.a].com[0], S[s.b].com[2] - S[s.a].com[2]);
      }
      // Gravity check: a free parabola through the raw centre of mass in the tracked frames must fall at about 9.81 m/s².
      // A big miss means the scale, the frame timing or the tracking is off for this flight.
      { const id = []; for (let i = s.a; i <= s.b; i++) if (!S[i].est) id.push(i);
        if (id.length >= 6 && t[s.b] - t[s.a] > 0.15) { const tt = id.map(i => t[i] - t[s.a]), ay = 2 * E.polyfit(tt, id.map(i => (comRaw || com)[i][1]), 2)[2]; m.gFit = -ay; m.gRatio = -ay / G; } }
      const next = segs[k + 1];
      if (next && next.kind !== 'flight') { // landing / catch
        // Average force from the momentum to stop (robust), peak from the less-filtered acceleration,
        // kept within what a real landing curve allows (peak is ~1.2-2.2x the average).
        const vin = Math.max(0, -v1[1]), lim = Math.min(n - 1, s.b + Math.round(fs * 0.7));
        // the landing ends when the CoM reaches its lowest point (end of the absorption)
        // (first point where it stops going down for a moment; real landings take at least ~0.1 s to absorb)
        let stop = s.b + 1, flat = 0;
        for (let i = s.b + 2; i <= lim; i++) { if (S[i].com[1] < S[stop].com[1] - 0.004) { stop = i; flat = 0; } else if (++flat >= Math.round(fs * 0.05)) break; }
        const dts = Math.max(0.1, t[stop] - t[s.b]);
        m.landingEstimated = S.slice(Math.max(0, s.b - Math.round(fs * 0.1)), Math.min(n, s.b + Math.round(fs * 0.1))).some(x => x.est) || t[stop] - t[s.b] < 0.1;
        const avg = vin / dts / G + 1;
        let hi = 0; for (let i = s.b + 1; i <= Math.min(stop + 2, n - 1); i++) if (!S[i].est) hi = Math.max(hi, Math.hypot(accHi[0][i], accHi[1][i] + G, accHi[2][i]) / G);
        m.landingAvg = avg; m.landingStop = dts;
        m.landingPeak = Math.min(2.2 * avg, Math.max(1.2 * avg, hi || 1.57 * avg));
        // pushed sideways without being stopped from below, and no foot or hand seen planted: that is a wall, not the floor
        const nid = []; for (let i = next.a; i <= Math.min(next.b, next.a + Math.round(fs * 0.2)); i++) if (!S[i].est) nid.push(i);
        const wall = next.kind === 'contact' && nid.length >= 5 && (() => { const tt = nid.map(i => t[i] - t[next.a]), q2 = c => 2 * E.polyfit(tt, nid.map(i => com[i][c]), 2)[2]; return Math.abs(q2(0)) > 6 && q2(1) < 5; })();
        m.landingWith = wall || (s.fit && s.fit.touch) ? 'a wall' : next.kind === 'swing' || next.kind === 'hands' ? 'hands' : next.kind === 'mixed' ? 'hands and feet' : 'feet';
        if (m.landingWith === 'feet') {
          // Landing technique (sports science): absorption depth and time, deepest knee bend and left/right
          // difference, how far apart the feet touched down, and whether the knees move inward (knee-to-ankle
          // separation ratio below ~0.8 is the usual warning sign; only measurable when facing the camera).
          const win = []; for (let i = s.b; i <= Math.min(n - 1, stop + Math.round(fs * 0.1)); i++) if (!S[i].est) win.push(i);
          m.absorbDepth = S[s.b].com[1] - S[stop].com[1];
          const flex = (p, h, kn, an) => { const a = sub(p[h], p[kn]), b = sub(p[an], p[kn]); return 180 - Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (norm(a) * norm(b) || 1)))) * 180 / Math.PI; };
          if (win.length >= 3) {
            const fl = win.map(i => flex(P[i], J.lHip, J.lKn, J.lAn)), fr = win.map(i => flex(P[i], J.rHip, J.rKn, J.rAn));
            m.kneeBendL = Math.max(...fl); m.kneeBendR = Math.max(...fr); m.kneeBend = (m.kneeBendL + m.kneeBendR) / 2; m.kneeAsym = Math.abs(m.kneeBendL - m.kneeBendR);
            const hipv = sub(P[win[0]][J.rHip], P[win[0]][J.lHip]), frontal = Math.abs(hipv[0]) / (norm(hipv) || 1) > 0.8;
            if (frontal) { const r2 = win.map(i => { const as = Math.abs(P[i][J.lAn][0] - P[i][J.rAn][0]); return as > 0.1 ? Math.abs(P[i][J.lKn][0] - P[i][J.rKn][0]) / as : NaN; }).filter(Number.isFinite); if (r2.length >= 3) m.kneeAnkleRatio = Math.min(...r2); }
          }
          const first = side => { for (let i = s.b; i <= Math.min(n - 1, s.b + Math.round(fs * 0.3)); i++) if (S[i].contacts.includes(side)) return i; return -1; };
          const fL = first('lFoot'), fR = first('rFoot');
          if (fL >= 0 && fR >= 0) m.touchdownGapMs = Math.abs(t[fL] - t[fR]) * 1000;
        }
      }
    }
    if (s.kind === 'swing') {
      const bar = mul(r.reduce((q, x, i) => add(q, mid3(P[s.a + i][J.lWr], P[s.a + i][J.rWr])), [0, 0, 0]), 1 / r.length);
      m.bar = bar;
      const sw = r.map((x, i) => {
        const rv = sub(x.com, bar), rad = norm(rv), cosT = Math.max(-1, Math.min(1, -rv[1] / rad));
        const vperp = sub(x.vel, mul(unit(rv), dot(x.vel, unit(rv)))), om = norm(vperp) / rad;
        return {rad, theta: deg(Math.acos(cosT)), cent: om * om * rad / G, gripModel: cosT + om * om * rad / G, gripMeasured: x.forceS};
      });
      m.radius = median(sw.map(q => q.rad));
      m.peakCentrifugal = Math.max(...sw.map(q => q.cent));
      m.peakGripModel = Math.max(...sw.map(q => q.gripModel));
      m.peakGrip = Math.max(...sw.map(q => q.gripMeasured));
      m.amplitude = (() => { const th = sw.map(q => q.theta).sort((x, y) => x - y); return th[Math.floor(th.length * 0.95)]; })();
      // rhythm: time between swing extremes (local maxima of theta)
      const th = sw.map(q => q.theta), ext = []; for (let i = 2; i < th.length - 2; i++) if (th[i] > th[i - 1] && th[i] >= th[i + 1] && th[i] > 25) ext.push(t[s.a + i]);
      m.halfPeriod = ext.length >= 2 ? median(ext.slice(1).map((v, i) => v - ext[i])) : NaN;
      m.swing = sw;
      const next = segs[k + 1];
      if (next && next.kind === 'flight') { const v = S[s.b].vel; m.releaseSpeed = norm(v); m.releaseAngle = deg(Math.atan2(v[1], Math.hypot(v[0], v[2]))); }
    }
    if (s.kind !== 'flight') {
      // push/pull force carried by the limbs in contact (whole-body contact force shared between them; wide estimate)
      const c = {}; for (const x of r) for (const e of x.contacts) c[e] = (c[e] || 0) + 1;
      m.limbsInContact = Object.keys(c).filter(e => c[e] > r.length * 0.3);
      m.forcePerLimb = m.limbsInContact.length ? m.peakForce / m.limbsInContact.length : NaN;
    }
    return m;
  }

  const api = {_boneLengths: boneLengths, _prepare: prepare, analyseLine, worldRotation, frameRotation, centreOfMass3, bodyFrame, J, _rootOf: rootOf, _modelScale: modelScale};
  if (typeof module !== 'undefined') module.exports = api; else root.Engine3D = api;
})(this);
