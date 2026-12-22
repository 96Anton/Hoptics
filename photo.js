// One photo, whole line: the athlete at a few moments of the whole clip in one picture (chronophotography, 1880s style),
// each in its true place and none touching another. A clip that stays on the spot is laid out side by side instead.
// A phone that turned to follow is handled first: its frames are laid side by side on a panorama. The background is
// pieced together from frames where the athlete is somewhere else. Made on the phone, in memory, only when asked for.
(function (root) {
  'use strict';
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const med = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
  const LIMBS = [[11, 13], [13, 15], [12, 14], [14, 16], [15, 19], [16, 20], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [29, 31], [30, 32], [11, 12], [23, 24], [11, 23], [12, 24], [11, 24], [12, 23]];
  // o: {R, m (the biggest flight, or null), W, H, frame(i) -> canvas W x H, mask(canvas 384) -> Float32Array 384 x 384 or null, onStep(text), cancelled(), brand(ctx, w, h)}
  async function make(o) {
    const {R, m, W, H} = o, tr = R.tracked, n = tr.length, fs = R.fs || 60, step = o.onStep || (() => {});
    const offOf = i => (tr[i] && tr[i].camOff) || [0, 0], a0 = 0, b0 = n - 1;
    const o0 = offOf(a0); let pan = false; for (let i = a0; i <= b0; i++) { const q = offOf(i); if (Math.hypot(q[0] - o0[0], q[1] - o0[1]) > 0.01 * Math.max(W, H)) pan = true; }
    const K = Math.min(1, (pan ? 1200 : 1440) / H, 1920 / W), w = Math.round(W * K), h = Math.round(H * K), f = R.camera.f * K, cx = w / 2, cy = h / 2;
    const lmOf = i => { const q = offOf(i); return tr[i].lm.map(p => [(p[0] + q[0]) * K, (p[1] + q[1]) * K, p[2]]); };
    const near = i => { for (let d = 0; d < 8; d++) for (const j of [i - d, i + d]) if (j >= 0 && j < n && tr[j].ok && tr[j].lm && !(R.series[j] && R.series[j].est)) return j; return -1; };
    const base = i => { const q = offOf(i); return pan ? [-(q[0] - o0[0]) * K, -(q[1] - o0[1]) * K] : [0, 0]; };
    // a turning phone sees a cylinder, not a plane: bend each frame so that neighbours fit together
    const half = pan ? f * Math.atan(cx / f) : cx;
    const bend = (u, v) => { if (!pan) return [u, v]; const t = Math.atan((u - cx) / f); return [f * t + half, (v - cy) * Math.cos(t) + cy]; };
    const warp = src => { if (!pan) return src; const c = mk(half * 2, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      for (let x = 0; x < c.width; x += 2) { const t0 = (x - half) / f, t1 = (x + 2 - half) / f, u0 = f * Math.tan(t0) + cx, u1 = f * Math.tan(t1) + cx, s = Math.cos((t0 + t1) / 2); g.drawImage(src, Math.max(0, u0), 0, Math.max(0.5, Math.min(w, u1) - Math.max(0, u0)), h, x, cy - cy * s, 2, h * s); }
      return c; };
    // ---- which moments: the best of the whole line, as far apart as they can be, never touching
    const pts = []; for (let i = a0; i <= b0; i++) { if (near(i) !== i) continue; const b = base(i), L = lmOf(i).map(p => { const q = bend(p[0], p[1]); return [q[0] + b[0], q[1] + b[1], p[2]]; }), xs = L.map(p => p[0]), ys = L.map(p => p[1]); pts.push({i, L, x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, bw: Math.max(...xs) - Math.min(...xs), bh: Math.max(...ys) - Math.min(...ys)}); }
    if (pts.length < 6) throw new Error('You were hidden for too much of this clip to make the photo.');
    const fl = R.moves.filter(z => z.kind === 'flight' && z.duration >= 0.2), inside = fl.length ? pts.filter(p => fl.some(z => p.i >= z.a && p.i <= z.b)) : pts, bh = med((inside.length ? inside : pts).map(p => p.bh)), size = Math.max(med((inside.length ? inside : pts).map(p => p.bw)), 0.45 * bh);
    const worth = p => { // how much a moment says about the line
      let v = 0.25; for (const z of R.moves) { if (p.i < z.a || p.i > z.b) continue; const u = (p.i - z.a) / Math.max(1, z.b - z.a); v = z.kind === 'flight' && z.duration >= 0.15 ? 0.75 + 0.35 * Math.min(1, z.duration / 0.5) - 0.7 * Math.abs(u - 0.5) : z.kind === 'swing' ? 0.8 - 0.3 * Math.abs(u - 0.5) : z.kind === 'hands' || z.kind === 'mixed' ? 0.6 : 0.3; }
      for (const z of fl) if (Math.abs(p.i - z.a) < fs * 0.06 || Math.abs(p.i - z.b) < fs * 0.06) v = Math.max(v, 0.6);
      return v + 0.25 * p.L.reduce((q, z) => q + z[2], 0) / 33; };
    const cand = pts.filter((p, k) => k % Math.max(1, Math.round(fs / 30)) === 0).map(p => ({...p, v: worth(p)})), KEY = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
    const apart = (p, q) => { const far = Math.max(Math.abs(p.x - q.x) - (p.bw + q.bw) / 2, Math.abs(p.y - q.y) - (p.bh + q.bh) / 2); if (far > bh) return far; let d = 1e9; for (const a of KEY) for (const b of KEY) d = Math.min(d, Math.hypot(p.L[a][0] - q.L[b][0], p.L[a][1] - q.L[b][1])); return d; };
    const choose = (air, away) => { const out = []; let pool = cand.slice(); while (out.length < 5 && pool.length) { const best = pool.reduce((z, p) => { const d = out.length ? Math.min(...out.map(q => Math.hypot(p.x - q.x, p.y - q.y))) : 0, sc = p.v + 0.5 * Math.min(1, d / (3 * size)); return !z || sc > z.sc ? {p, sc} : z; }, null).p; out.push(best); pool = pool.filter(p => Math.hypot(p.x - best.x, p.y - best.y) > away * bh && apart(p, best) > air * bh); } return out; };
    let picks = choose(0.3, 0.95); if (picks.length < 3) picks = choose(0.16, 0.6);
    const spread = picks.length < 3; // too little room in the real places: the same jump side by side
    if (spread) { const z = m || {a: a0, b: b0}, q = pts.filter(p => p.i >= z.a - fs * 0.1 && p.i <= z.b + fs * 0.12), use = q.length > 5 ? q : pts, N = 4; picks = []; for (let k = 0; k < N; k++) { const p = use[Math.round(k / (N - 1) * (use.length - 1))]; if (!picks.includes(p)) picks.push(p); }
      const up = p => (p.L[11][1] + p.L[12][1] - p.L[23][1] - p.L[24][1]) / Math.max(1, p.bh), inv = use.reduce((v, p) => up(p) > up(v) ? p : v); if (up(inv) > 0.25 && !picks.includes(inv) && picks.length === N) picks[2] = inv.i > picks[1].i ? inv : picks[2]; } // a flip is shown upside down
    picks.sort((p, q) => p.i - q.i);
    const P0 = picks[0], P1 = picks[picks.length - 1];
    // ---- frames for the background: the picks plus frames from the whole clip, where the athlete is out of the way
    const want = new Set(picks.map(p => p.i));
    if (!pan) { // the frames that together show the most of what is behind the athlete: worked out from the skeletons, before any frame is read
      const G = Math.max(6, Math.round(Math.max(w, h) / 160)), gw = Math.ceil(w / G), gh = Math.ceil(h / G), bodyAt = p => { const c = mk(gw, gh), x = c.getContext('2d', {willReadFrequently: true}); x.scale(1 / G, 1 / G); x.lineCap = 'round'; x.lineWidth = Math.max(0.16 * bh, 0.2 * p.bh); for (const [a, b] of LIMBS) { x.beginPath(); x.moveTo(p.L[a][0], p.L[a][1]); x.lineTo(p.L[b][0], p.L[b][1]); x.stroke(); } x.beginPath(); x.arc((p.L[7][0] + p.L[8][0]) / 2, (p.L[7][1] + p.L[8][1]) / 2, 0.13 * p.bh, 0, 7); x.fill(); const d = x.getImageData(0, 0, gw, gh).data, m2 = new Uint8Array(gw * gh); for (let i = 0; i < m2.length; i++) m2[i] = d[i * 4 + 3] > 20 ? 1 : 0; return m2; };
      const pool = []; for (let k = 0; k < 48; k++) { const p = pts[Math.round((pts.length - 1) * k / 47)]; if (!pool.some(z => z.p === p)) pool.push({p, m: bodyAt(p)}); }
      let hole = null; for (const p of picks) { const b = bodyAt(p); hole = hole ? hole.map((v, i) => v & b[i]) : b; }
      for (let k = 0; k < 10; k++) { let best = null, bs = 1e9; for (const z of pool) { if (want.has(z.p.i)) continue; let q = 0; for (let i = 0; i < hole.length; i++) q += hole[i] & z.m[i]; if (q < bs) { bs = q; best = z; } } if (!best) break; const left = hole.reduce((v, x) => v + x, 0); if (k > 3 && (left === 0 || bs >= left)) break; want.add(best.p.i); hole = hole.map((v, i) => v & best.m[i]); }
    }
    else { // enough overlap from one frame to the next to line them up, over the stretch the photo shows
      const A = Math.max(0, P0.i - Math.round(fs * 0.9)), B = Math.min(n - 1, P1.i + Math.round(fs * 0.9)); let last = null, li = A; const tight = Math.max(0.12 * w, (() => { let s = 0; for (let i = A + 3; i <= B; i += 3) s += Math.hypot(base(i)[0] - base(i - 3)[0], base(i)[1] - base(i - 3)[1]); return s / 16; })());
      for (let i = A; i <= B; i++) { const b = base(i); if (!last || Math.hypot(b[0] - last[0], b[1] - last[1]) > tight || i - li > fs * 0.6 || i === B) { want.add(i); last = b; li = i; } } }
    const list = [...want].filter(i => tr[i] && tr[i].index != null).sort((x, y) => x - y);
    // the athlete's outline in one frame: the model's mask, held to the area around the skeleton
    const outline = async (i, raw) => {
      const L = lmOf(i), xs = L.map(q => q[0]), ys = L.map(q => q[1]), s = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 1.45 + 20, rx = (Math.min(...xs) + Math.max(...xs)) / 2 - s / 2, ry = (Math.min(...ys) + Math.max(...ys)) / 2 - s / 2, D = 384, z = D / s;
      const crop = mk(D, D), cg = crop.getContext('2d'); cg.fillRect(0, 0, D, D); cg.drawImage(raw, -rx * z, -ry * z, w * z, h * z);
      let M = null;
      // a mask that misses the body (it happens now and then) is asked for once more, then the skeleton's own shape is used
      for (let q = 0; q < 2 && !M && o.mask; q++) { try { M = await o.mask(crop, tr[i].lm); } catch (err) { M = null; } if (M) { let hit = 0, all = 0; for (const [a, b] of LIMBS) for (let u = 0.1; u < 1; u += 0.2) { const X = Math.round((L[a][0] + (L[b][0] - L[a][0]) * u - rx) * z), Y = Math.round((L[a][1] + (L[b][1] - L[a][1]) * u - ry) * z); if (X < 0 || Y < 0 || X >= D || Y >= D) continue; all++; if (M[Y * D + X] > 0.5) hit++; } if (hit < 0.6 * all) M = null; } }
      // the body's own area, from the skeleton: keeps other people out of the cut-out (and is the cut-out if there is no mask)
      const T = Math.max(12, Math.hypot((L[11][0] + L[12][0] - L[23][0] - L[24][0]) / 2, (L[11][1] + L[12][1] - L[23][1] - L[24][1]) / 2), 0.2 * Math.max(...ys) - 0.2 * Math.min(...ys)) * z;
      const body = mk(D, D), bgc = body.getContext('2d', {willReadFrequently: true}); bgc.lineCap = 'round'; bgc.lineJoin = 'round';
      const fat = M ? 0.95 : 0.34; for (const [i1, i2] of LIMBS) { const A1 = L[i1], A2 = L[i2], tor = i1 > 10 && i2 < 25 && (i1 < 13 || i1 > 22) && (i2 < 13 || i2 > 22); bgc.lineWidth = T * (tor ? Math.max(fat, 0.5) : fat); bgc.beginPath(); bgc.moveTo((A1[0] - rx) * z, (A1[1] - ry) * z); bgc.lineTo((A2[0] - rx) * z, (A2[1] - ry) * z); bgc.stroke(); }
      { const hx = (L[7][0] + L[8][0]) / 2, hy = (L[7][1] + L[8][1]) / 2; bgc.beginPath(); bgc.arc((hx - rx) * z, (hy - ry) * z, T * (M ? 0.6 : 0.34), 0, 7); bgc.fill(); }
      const bd = bgc.getImageData(0, 0, D, D), dd = bd.data;
      if (M) for (let q = 0; q < D * D; q++) { const v = Math.max(0, Math.min(1, (M[q] - 0.42) / 0.4)); dd[q * 4 + 3] = dd[q * 4 + 3] / 255 * (v * v * (3 - 2 * v)) * 255; }
      bgc.putImageData(bd, 0, 0);
      if (M) { bgc.beginPath(); bgc.arc(((L[7][0] + L[8][0]) / 2 - rx) * z, ((L[7][1] + L[8][1]) / 2 - ry) * z, T * 0.2, 0, 7); bgc.fill(); } // a head in front of something its own colour is never dropped
      return {body, rx, ry, s, sure: !!M};
    };
    // ---- read, bend and line up
    const F = [], q4 = 6; let corr = [0, 0], prev = null, done = 0;
    const small = c => { const s = mk(c.width / q4, c.height / q4), g = s.getContext('2d', {willReadFrequently: true}); g.drawImage(c, 0, 0, s.width, s.height); const d = g.getImageData(0, 0, s.width, s.height).data, G = new Float32Array(s.width * s.height), al = new Uint8Array(G.length); for (let i = 0; i < G.length; i++) { G[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11; al[i] = d[i * 4 + 3] > 250 ? 1 : 0; } return {G, al, w: s.width, h: s.height}; };
    for (const i of list) {
      if (o.cancelled && o.cancelled()) throw new Error('cancelled');
      step(`Reading the line… ${++done} of ${list.length}`);
      const raw = await o.frame(i), fr = mk(w, h); fr.getContext('2d').drawImage(raw, 0, 0, w, h);
      const j = near(i), box = j < 0 ? null : (() => { const L = lmOf(j).map(p => bend(p[0], p[1])), xs = L.map(p => p[0]), ys = L.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), mx = 0.22 * Math.max(x1 - x0, 0.4 * (y1 - y0)) + 10, my = 0.16 * (y1 - y0) + 10; return [x0 - mx, y0 - my * 1.5, x1 + mx, y1 + my]; })();
      const c = warp(fr), b = base(i), e = {i, sil: j === i ? await outline(i, fr) : null, raw: picks.some(p => p.i === i) ? fr : null, c, box, x: b[0] + corr[0], y: b[1] + corr[1]};
      if (pan) { e.s = small(c);
        if (prev) { // the measured turn is the starting guess; the picture itself settles the last pixels
          const P = prev, inB = (x, y, Bx) => Bx && x * q4 > Bx[0] && x * q4 < Bx[2] && y * q4 > Bx[1] && y * q4 < Bx[3];
          const cost = (dx, dy) => { let s = 0, c2 = 0; for (let y = 3; y < e.s.h - 3; y += 4) for (let x = 3; x < e.s.w - 3; x += 3) { if (!e.s.al[y * e.s.w + x] || inB(x, y, box)) continue; const X = Math.round(x + dx), Y = Math.round(y + dy); if (X < 0 || Y < 0 || X >= P.s.w || Y >= P.s.h || !P.s.al[Y * P.s.w + X] || inB(X, Y, P.box)) continue; s += Math.min(60, Math.abs(e.s.G[y * e.s.w + x] - P.s.G[Y * P.s.w + X])); c2++; } return c2 > 80 ? s / c2 : 1e9; };
          const gx = (e.x - P.x) / q4, gy = (e.y - P.y) / q4; let best = [0, 0], bc = cost(gx, gy);
          for (let dy = -5; dy <= 5; dy++) for (let dx = -8; dx <= 8; dx++) { const v = cost(gx + dx, gy + dy) + 0.02 * Math.hypot(dx, dy); if (v < bc) { bc = v; best = [dx, dy]; } }
          if (bc < 1e8) { // finer than the small picture's pixels: a parabola through the best match
            const sub = (l, c3, r) => { const d = l - 2 * c3 + r; return d > 0 && l < 1e8 && r < 1e8 ? 0.5 * (l - r) / d : 0; }, ex = sub(cost(gx + best[0] - 1, gy + best[1]), bc, cost(gx + best[0] + 1, gy + best[1])), ey = sub(cost(gx + best[0], gy + best[1] - 1), bc, cost(gx + best[0], gy + best[1] + 1));
            const D = [(best[0] + Math.max(-0.5, Math.min(0.5, ex))) * q4, (best[1] + Math.max(-0.5, Math.min(0.5, ey))) * q4]; e.x += D[0]; e.y += D[1]; corr = [corr[0] + D[0], corr[1] + D[1]]; } }
        if (prev) { const P = prev, rt = [], gx = Math.round((e.x - P.x) / q4), gy = Math.round((e.y - P.y) / q4); for (let y = 2; y < e.s.h - 2; y += 5) for (let x = 2; x < e.s.w - 2; x += 5) { const X = x + gx, Y = y + gy; if (X < 0 || Y < 0 || X >= P.s.w || Y >= P.s.h || !e.s.al[y * e.s.w + x] || !P.s.al[Y * P.s.w + X]) continue; const a = e.s.G[y * e.s.w + x], b2 = P.s.G[Y * P.s.w + X]; if (a > 25 && a < 235 && b2 > 25 && b2 < 235) rt.push(b2 / a); } e.gain = (P.gain || 1) * (rt.length > 60 ? Math.max(0.9, Math.min(1.1, med(rt))) : 1); }
        prev = e; }
      F.push(e);
    }
    const byI = new Map(F.map(e => [e.i, e]));
    const x0 = Math.min(...F.map(e => e.x)), y0 = Math.min(...F.map(e => e.y)), PW = Math.max(...F.map(e => e.x)) - x0 + half * 2, PH = Math.max(...F.map(e => e.y)) - y0 + h;
    // a phone changes its exposure while it turns: bring every frame to the brightness of the middle one
    if (pan) { const xs = F.map(e => e.x).sort((p, q) => p - q), xm = xs[xs.length >> 1], g0 = F.reduce((v, e) => Math.abs(e.x - xm) < Math.abs(v.x - xm) ? e : v).gain || 1;
      const tone = (c, k) => { if (!c || Math.abs(k - 1) < 0.01) return; const x = c.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); if (k < 1) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(0,0,0,${1 - k})`; x.fillRect(0, 0, c.width, c.height); } else { const t = mk(c.width, c.height); t.getContext('2d').drawImage(c, 0, 0); x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, k - 1); x.drawImage(t, 0, 0); } x.restore(); };
      for (const e of F) { const k = Math.max(0.7, Math.min(1.4, (e.gain || 1) / g0)); tone(e.c, k); tone(e.raw, k); } }
    // ---- background: every frame goes under what is already there, with the athlete's spot cut out
    step('Building the background…');
    const bg = mk(PW, PH), bgx = bg.getContext('2d'); bgx.globalCompositeOperation = 'destination-over';
    const mid = (F[0].x + F[F.length - 1].x) / 2, order = F.slice().sort((p, q) => Math.abs(p.x - mid) - Math.abs(q.x - mid));
    const cutOut = (g, e) => { // the outline itself, a little enlarged (more when there was only a skeleton to go by)
      const q = mk(w, h), qx = q.getContext('2d'), gr = Math.max(4, bh * (e.sil.sure ? 0.04 : 0.1)); for (let a = 0; a < 12; a++) qx.drawImage(e.sil.body, e.sil.rx + gr * Math.cos(a * Math.PI / 6), e.sil.ry + gr * Math.sin(a * Math.PI / 6), e.sil.s, e.sil.s);
      g.drawImage(warp(q), 0, 0); };
    if (!pan) { // still camera: every point takes the middle value of all frames that saw it empty, so one bad frame leaves no trace
      const lay = order.map(e => { const L = mk(w, h), g = L.getContext('2d', {willReadFrequently: true}); g.drawImage(e.c, 0, 0); g.globalCompositeOperation = 'destination-out'; if (e.sil) cutOut(g, e); else if (e.box) g.fillRect(e.box[0], e.box[1], e.box[2] - e.box[0], e.box[3] - e.box[1]); return g; }), H2 = 48, v = [[], [], []];
      for (let y = 0; y < h; y += H2) { const hh = Math.min(H2, h - y), D = lay.map(g => g.getImageData(0, y, w, hh).data), im = bgx.createImageData(w, hh), o2 = im.data;
        for (let i = 0; i < o2.length; i += 4) { let c = 0; for (const d of D) if (d[i + 3] > 250) { v[0][c] = d[i]; v[1][c] = d[i + 1]; v[2][c] = d[i + 2]; c++; } if (!c) continue;
          for (let k = 0; k < 3; k++) { const a = v[k]; for (let p = 1; p < c; p++) { const t = a[p]; let q = p - 1; while (q >= 0 && a[q] > t) { a[q + 1] = a[q]; q--; } a[q + 1] = t; } o2[i + k] = c & 1 ? a[c >> 1] : (a[c >> 1] + a[(c >> 1) - 1]) / 2; } o2[i + 3] = 255; }
        bgx.putImageData(im, 0, y); if (y % (H2 * 8) === 0) await new Promise(r => setTimeout(r)); }
    } else for (const pass of [0, 1]) for (const e of order) {
      const L = mk(e.c.width, e.c.height), g = L.getContext('2d'); g.drawImage(e.c, 0, 0); g.globalCompositeOperation = 'destination-out';
      if (pass === 0) {
        if (e.box) { const s = 12, t = mk(L.width / s, L.height / s), tg = t.getContext('2d'); tg.fillRect(e.box[0] / s, e.box[1] / s, (e.box[2] - e.box[0]) / s, (e.box[3] - e.box[1]) / s); g.drawImage(t, 0, 0, t.width * s, t.height * s); g.fillRect(e.box[0] + 8, e.box[1] + 8, e.box[2] - e.box[0] - 16, e.box[3] - e.box[1] - 16); }
        { const ed = L.width * 0.1; for (const [p, q] of [[0, ed], [L.width, L.width - ed]]) { const gr = g.createLinearGradient(p, 0, q, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(Math.min(p, q), 0, ed, L.height); } }
      } else if (e.sil) cutOut(g, e); // what every frame's box covers: only the outline itself is cut away
      else if (e.box) { g.fillStyle = '#000'; g.fillRect(e.box[0], e.box[1], e.box[2] - e.box[0], e.box[3] - e.box[1]); }
      bgx.drawImage(L, e.x - x0, e.y - y0);
    }
    // a spot no frame saw empty is filled in softly from the picture around it, never with the athlete
    { let from = bg; const lv = []; for (let q = 0; q < 7; q++) { const t = mk(from.width / 2, from.height / 2), tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(from, 0, 0, t.width, t.height); lv.push(t); from = t; } bgx.imageSmoothingQuality = 'high'; for (const t of lv) for (let q = 0; q < 3; q++) bgx.drawImage(t, 0, 0, bg.width, bg.height); }
    // ---- the path through the air, behind the bodies
    const line = (g, T) => { g.save(); g.lineCap = 'round'; g.lineWidth = Math.max(3, bh * 0.018); g.strokeStyle = '#ff3ea5'; g.shadowColor = '#ff3ea5'; g.shadowBlur = 12; g.setLineDash([g.lineWidth * 0.1, g.lineWidth * 2.4]); g.beginPath(); T.forEach((p, i) => { const q = T.slice(Math.max(0, i - 2), i + 3), X = q.reduce((s, z) => s + z[0], 0) / q.length, Y = q.reduce((s, z) => s + z[1], 0) / q.length; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); g.restore(); };
    const trail0 = spread ? [] : fl.filter(z => z.b >= P0.i && z.a <= P1.i).map(z => { const T = []; for (let i = z.a; i <= z.b; i++) { if (near(i) !== i) continue; const L = lmOf(i), c = root.Engine.centreOfMass(L), q = bend(c[0], c[1]), e = F.reduce((v, y) => Math.abs(y.i - i) < Math.abs(v.i - i) ? y : v), b = base(i), be = base(e.i); T.push([q[0] + b[0] + (e.x - be[0]) - x0, q[1] + b[1] + (e.y - be[1]) - y0]); } return T; }).filter(T => T.length > 3);
    // ---- cut the athlete out of each moment
    const out = mk(PW, PH), g = out.getContext('2d'); g.drawImage(bg, 0, 0); const boxes = [];
    if (trail0.length) for (const T of trail0) line(g, T);
    // side by side: every body keeps its own width plus the same air between; fewer of them if the picture is too narrow
    if (spread) { const air = 0.14 * bh, tot = q => q.reduce((v, p) => v + p.bw, 0) + air * (q.length - 1); while (picks.length > 3 && tot(picks) > PW * 0.97) picks.splice(1, 1);
      const xm = med(picks.map(p => p.x)) - x0, W1 = tot(picks), sq = Math.min(1, PW * 0.97 / W1); let X = Math.max(PW * 0.015, Math.min(PW * 0.985 - W1 * sq, xm - W1 * sq / 2)); for (const p of P1.x >= P0.x ? picks : picks.slice().reverse()) { p.to = X + p.bw * sq / 2; X += (p.bw + air) * sq; } }
    let k = 0;
    for (const p of picks) {
      if (o.cancelled && o.cancelled()) throw new Error('cancelled');
      step(`Cutting you out… ${k + 1} of ${picks.length}`);
      const e = byI.get(p.i), L = lmOf(p.i), {body, rx, ry, s} = e.sil;
      // a still camera knows what is behind the athlete: at the rim, what looks just like the empty background is background
      if (!pan) { const D = body.width, z = D / s, at = c => { const t = mk(D, D), x = t.getContext('2d', {willReadFrequently: true}); x.drawImage(c, -rx * z, -ry * z, w * z, h * z); return x.getImageData(0, 0, D, D).data; }, A = at(e.raw), B = at(bg), core = mk(D, D), q = core.getContext('2d', {willReadFrequently: true}), T = 0.2 * p.bh * z; q.lineCap = 'round'; q.lineWidth = T * 0.4; for (const [a, b] of LIMBS) { q.beginPath(); q.moveTo((L[a][0] - rx) * z, (L[a][1] - ry) * z); q.lineTo((L[b][0] - rx) * z, (L[b][1] - ry) * z); q.stroke(); } q.beginPath(); q.arc(((L[7][0] + L[8][0]) / 2 - rx) * z, ((L[7][1] + L[8][1]) / 2 - ry) * z, T * 0.42, 0, 7); q.fill(); const C = q.getImageData(0, 0, D, D).data, bx = body.getContext('2d', {willReadFrequently: true}), im = bx.getImageData(0, 0, D, D), d = im.data;
        const df = new Float32Array(D * D), sm = new Float32Array(D * D); for (let i = 0; i < D * D; i++) df[i] = Math.max(Math.abs(A[i * 4] - B[i * 4]), Math.abs(A[i * 4 + 1] - B[i * 4 + 1]), Math.abs(A[i * 4 + 2] - B[i * 4 + 2]));
        for (let y = 1; y < D - 1; y++) for (let x = 1; x < D - 1; x++) { const i = y * D + x; let v = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) v += df[i + a * D + b]; sm[i] = v / 9; }
        // from the outside in, and only through what looks like background, so nothing inside the body is ever cut
        let st = [], nx = []; const seen = new Uint8Array(D * D); for (let i = 0; i < D * D; i++) if (!d[i * 4 + 3]) { seen[i] = 1; st.push(i); }
        for (let deep = 0; deep < 22 && st.length; deep++, st = nx, nx = []) for (const i of st) { const x = i % D, y = (i / D) | 0; for (const [X, Y] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (X < 1 || Y < 1 || X >= D - 1 || Y >= D - 1) continue; const k2 = Y * D + X; if (seen[k2]) continue; seen[k2] = 1; if (C[k2 * 4 + 3] > 128 || sm[k2] > 26) continue; d[k2 * 4 + 3] *= Math.max(0, Math.min(1, (sm[k2] - 10) / 16)); nx.push(k2); } }
        bx.putImageData(im, 0, 0); }
      const cut = mk(w, h), c2 = cut.getContext('2d'); c2.imageSmoothingQuality = 'high'; c2.drawImage(body, rx, ry, s, s); c2.globalCompositeOperation = 'source-in'; c2.drawImage(e.raw, 0, 0);
      const sx = spread ? p.to - (p.x - x0) : 0, X = e.x - x0 + sx, Y = e.y - y0; g.drawImage(warp(cut), X, Y);
      const BL = L.map(q => bend(q[0], q[1])), bx = BL.map(q => q[0]), by = BL.map(q => q[1]); boxes.push([Math.min(...bx) + X, Math.min(...by) + Y, Math.max(...bx) + X, Math.max(...by) + Y]); k++;
    }
    // ---- the crop
    let r = [Math.min(...boxes.map(b => b[0])) - 0.5 * bh, Math.min(...boxes.map(b => b[1])) - 0.45 * bh, Math.max(...boxes.map(b => b[2])) + 0.5 * bh, Math.max(...boxes.map(b => b[3])) + 0.3 * bh];
    // only where every column is covered: a panorama's frames sit at different heights
    const cv = pan ? [Math.max(0, r[0]), Math.max(...F.filter(e => e.x - x0 < r[2] && e.x - x0 + half * 2 > r[0]).map(e => e.y - y0 + cy * (1 - Math.cos(cx / f)))), Math.min(PW, r[2]), Math.min(...F.filter(e => e.x - x0 < r[2] && e.x - x0 + half * 2 > r[0]).map(e => e.y - y0 + h - cy * (1 - Math.cos(cx / f))))] : [0, 0, PW, PH];
    const topB = Math.min(...boxes.map(b => b[1])), botB = Math.max(...boxes.map(b => b[3]));
    cv[1] = Math.min(cv[1], Math.max(0, topB - 0.1 * bh)); cv[3] = Math.max(cv[3], Math.min(PH, botB + 0.08 * bh)); // never cut the athlete to get a clean edge
    r = [Math.max(cv[0], r[0]), Math.max(cv[1], r[1]), Math.min(cv[2], r[2]), Math.min(cv[3], r[3])];
    let rw = r[2] - r[0], rh = r[3] - r[1];
    if (rw < 0.8 * rh) { const add = 0.8 * rh - rw; r[0] = Math.max(cv[0], r[0] - add / 2); r[2] = Math.min(cv[2], r[0] + rw + add); } else if (rh < rw / 1.9) { const add = rw / 1.9 - rh; r[1] = Math.max(cv[1], r[1] - add * 0.6); r[3] = Math.min(cv[3], r[1] + rh + add); }
    rw = r[2] - r[0]; rh = r[3] - r[1];
    const Z = Math.min(3, Math.max(1, 1080 / Math.min(rw, rh)), 3000 / Math.max(rw, rh)), fin = mk(rw * Z, rh * Z), fg = fin.getContext('2d'); fg.imageSmoothingQuality = 'high'; fg.fillStyle = '#080b14'; fg.fillRect(0, 0, fin.width, fin.height); fg.drawImage(out, r[0], r[1], rw, rh, 0, 0, fin.width, fin.height);
    if (o.brand) o.brand(fg, fin.width, fin.height);
    return {canvas: fin, count: picks.length, spread, panorama: pan, at: picks.map(p => p.i)};
  }
  root.AirPhoto = {make};
})(self);
