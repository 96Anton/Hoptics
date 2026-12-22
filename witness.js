// Witness protection: hides the faces of the people around you (and, if you like, puts a helmet on you) in a saved video.
// Loaded only when it is used. Uses the pose model that is already on the phone; nothing is sent anywhere.
// Made to fail safe: every person seen even once is covered for a while before and after, and one fixed set of large
// colour blocks is used through the whole clip, so frames cannot be combined to get the face back.
(function (root) {
  'use strict';
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function head(L) { const ears = mid(L[7], L[8]), c = [(ears[0] + L[0][0]) / 2, (ears[1] + L[0][1]) / 2], sh = dist(L[11], L[12]), tr = dist(mid(L[11], L[12]), mid(L[23], L[24])), r = Math.max(dist(L[7], L[8]) * 0.85, dist(ears, L[0]) * 1.1, sh * 0.34, tr * 0.3, 4); return {c, r, nose: L[0], ears}; }
  function tiles(W, H) { const out = [], big = Math.max(W, H); out.push([(W - big) / 2, (H - big) / 2, big]); for (const s of [Math.min(W, H) * 0.62, Math.min(W, H) * 0.36]) { const nx = Math.ceil((W - s) / (s * 0.72)) + 1, ny = Math.ceil((H - s) / (s * 0.72)) + 1; if (nx * ny > 24) continue; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) out.push([nx > 1 ? x * (W - s) / (nx - 1) : 0, ny > 1 ? y * (H - s) / (ny - 1) : 0, s]); } return out; }
  const one = (list, h) => list.find(q => dist(q.c, h.c) < Math.max(q.r, h.r) * 1.1);

  // Everybody in the picture, a few times a second
  async function scan(C, R, say, stop) {
    const {S, PW} = C, fps = S.src.fps || 30, step = Math.max(1, Math.round(fps / 5)), T = R.tracked, a = T[0].index, b = T[T.length - 1].index, at = new Map(T.map((f, i) => [f.index, i])), TL = tiles(S.W, S.H), cv = document.createElement('canvas'); cv.width = S.W; cv.height = S.H; const x = cv.getContext('2d'), sq = document.createElement('canvas'); sq.width = sq.height = 384; const q = sq.getContext('2d'), seen = []; let k = 0; const total = Math.floor((b - a) / step) + 1;
    if (!PW.worker) await C.loadPose(); if (!PW.worker) throw new Error('the pose model could not start');
    for (let idx = a; idx <= b; idx += step) {
      if (stop()) throw new Error('cancelled'); say(`Looking for faces… ${Math.round(k++ / total * 100)}%`); let got = false; for await (const {frame} of S.src.frames(idx, idx)) { S.src.draw(x, frame, S.W, S.H); frame.close(); got = true; } if (!got) continue;
      let i = at.get(idx); if (i == null) { i = T.findIndex(f => f.index >= idx); if (i < 0) i = T.length - 1; } const off = T[i].camOff || [0, 0], me = T[i].ok && T[i].lm ? head(T[i].lm) : null, here = [];
      for (const [tx, ty, s] of TL) { q.fillStyle = '#000'; q.fillRect(0, 0, 384, 384); const kk = 384 / s, sx = Math.max(0, tx), sy = Math.max(0, ty), ex = Math.min(S.W, tx + s), ey = Math.min(S.H, ty + s); q.drawImage(cv, sx, sy, ex - sx, ey - sy, (sx - tx) * kk, (sy - ty) * kk, (ex - sx) * kk, (ey - sy) * kk);
        const r = await PW.call(PW.worker, await createImageBitmap(sq), true, false, 5); PW.calls++; if (PW.calls >= PW.RESTART_EVERY) await PW.start(PW.level);
        for (const L0 of (r && r.all) || []) { const L = L0.map(p => [tx + p[0] * s, ty + p[1] * s, p[2]]), h = head(L); if (me && dist(me.c, h.c) < Math.max(me.r, h.r) * 1.3) continue; if (h.c[0] < -h.r || h.c[1] < -h.r || h.c[0] > S.W + h.r || h.c[1] > S.H + h.r) continue; const old = one(here, h); if (old) { if (h.r > old.r) { old.r = h.r; } } else here.push(h); } }
      for (const h of here) seen.push({i, c: [h.c[0] + off[0], h.c[1] + off[1]], r: h.r});
    }
    return seen;
  }
  // Sightings of the same person joined over time; gaps are bridged and both ends are stretched
  function people(seen, n, fs) {
    const tr = []; for (const s of seen) { let best = null, bd = 1e9; for (const t of tr) { const l = t[t.length - 1], gap = (s.i - l.i) / fs; if (gap <= 0 || gap > 1.6) continue; const d = dist(l.c, s.c); if (d < Math.max(l.r, s.r) * (2 + 3 * gap) && d < bd) { bd = d; best = t; } } if (best) best.push(s); else tr.push([s]); }
    return tr.map(t => ({t, a: t[0].i - (t[0].i < fs * 1.2 ? 1e9 : fs * 0.6), b: t[t.length - 1].i + (t[t.length - 1].i > n - fs * 1.2 ? 1e9 : fs * 0.6), at(i) { if (i < this.a || i > this.b) return null; const q = this.t; let k = 0; while (k < q.length - 1 && q[k + 1].i <= i) k++; const A = q[k], B = q[Math.min(q.length - 1, k + 1)], u = B.i > A.i ? Math.max(0, Math.min(1, (i - A.i) / (B.i - A.i))) : 0, far = Math.max(0, A.i - i, i - q[q.length - 1].i, B.i > A.i ? Math.min(i - A.i, B.i - i) : 0) / fs; return {c: [A.c[0] + (B.c[0] - A.c[0]) * u, A.c[1] + (B.c[1] - A.c[1]) * u], r: Math.max(A.r, B.r) * (1.35 + Math.min(0.6, far * 0.9))}; }}));
  }
  function cover(x, p, c, r) { // the block colours are taken once per person
    const n = 4; if (!p.col) { const t = document.createElement('canvas'); t.width = t.height = n; const y = t.getContext('2d', {willReadFrequently: true}); y.imageSmoothingEnabled = true; y.imageSmoothingQuality = 'high'; y.drawImage(x.canvas, c[0] - r, c[1] - r, 2 * r, 2 * r, 0, 0, n, n); const d = y.getImageData(0, 0, n, n).data; p.col = []; for (let k = 0; k < n * n; k++) p.col.push(d[k * 4 + 3] < 200 ? 'rgb(90,96,120)' : `rgb(${d[k * 4]},${d[k * 4 + 1]},${d[k * 4 + 2]})`); }
    x.save(); x.beginPath(); x.ellipse(c[0], c[1], r, r * 1.15, 0, 0, 7); x.clip(); const w = 2 * r / n, h = 2.3 * r / n; for (let k = 0; k < n * n; k++) { x.fillStyle = p.col[k]; x.fillRect(c[0] - r + (k % n) * w - 0.5, c[1] - 1.15 * r + Math.floor(k / n) * h - 0.5, w + 1, h + 1); } x.restore();
  }
  function helmet(x, L, k) { // the Hoptic helmet: dark shell, cyan lens where you look, pink headband
    const h = head(L), c = [h.c[0] * k, h.c[1] * k], r = h.r * k * 1.32, sh = mid(L[11], L[12]), up = Math.atan2(h.c[1] - sh[1], h.c[0] - sh[0]) + Math.PI / 2, dx = (h.nose[0] - h.ears[0]) * Math.cos(-up) - (h.nose[1] - h.ears[1]) * Math.sin(-up), s = Math.max(-1, Math.min(1, dx / Math.max(1, h.r * 0.8)));
    x.save(); x.translate(c[0], c[1]); x.rotate(up); const g = x.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r); g.addColorStop(0, '#3a4a86'); g.addColorStop(1, '#0c1228'); x.fillStyle = g; x.strokeStyle = '#3ef2ff'; x.lineWidth = Math.max(1, r * 0.07); x.beginPath(); x.ellipse(0, 0, r, r * 1.08, 0, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.ellipse(0, 0, r, r * 1.08, 0, 0, 7); x.clip(); x.fillStyle = '#ff3ea5'; x.fillRect(-r, -r * 0.62, 2 * r, r * 0.24); const lx = s * r * 0.42, q = x.createRadialGradient(lx, r * 0.12, 0, lx, r * 0.12, r * 0.55); q.addColorStop(0, '#fff'); q.addColorStop(0.25, '#3ef2ff'); q.addColorStop(1, '#0a4f7a'); x.fillStyle = q; x.beginPath(); x.ellipse(lx, r * 0.12, r * 0.55 * (1 - 0.35 * Math.abs(s)), r * 0.5, 0, 0, 7); x.fill(); x.restore();
  }
  // → {blob, ext, count}
  async function make(C, R, o) {
    const ppl = o.others ? people(await scan(C, R, o.say, o.stop), R.tracked.length, R.fs || 60) : [], T = R.tracked; const near = i => { for (let d = 0; d < 40; d++) for (const j of [i - d, i + d]) if (T[j] && T[j].ok && T[j].lm) return {f: T[j], d}; return null; };
    const v = await C.renderJumpVideo(R, null, null, o.say, (x, k, i) => { if (o.stop()) throw new Error('cancelled'); const off = T[i].camOff || [0, 0]; for (const p of ppl) { const h = p.at(i); if (h) cover(x, p, [(h.c[0] - off[0]) * k, (h.c[1] - off[1]) * k], h.r * k); } if (o.me) { const n = near(i); if (n) { const d = n.f.camOff || [0, 0]; helmet(x, n.f.lm.map(p => [p[0] + d[0] - off[0], p[1] + d[1] - off[1], p[2]]), k); } } }, {look: {view: 'video', skel: 'frame'}});
    return {...v, count: ppl.length};
  }
  root.HopWitness = {make, people, tiles, head};
})(self);
