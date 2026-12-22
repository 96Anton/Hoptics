// Robust athlete tracker for one clip: follow, re-find after occlusion, rotated retries for inverted bodies,
// clothing-colour identity check, and a backward pass to fill frames where the athlete was briefly lost.
(function (root) {
  'use strict';
  const KEY = [11, 12, 23, 24, 25, 26, 27, 28];
  const com2 = lm => (self.Engine ? Engine.centreOfMass(lm) : [0, 0]);
  const bodySize = lm => { const xs = lm.map(p => p[0]), ys = lm.map(p => p[1]); return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); };

  // ---------- clothing colour identity ----------
  const sc = document.createElement('canvas'); sc.width = 48; sc.height = 96; const sx = sc.getContext('2d', {willReadFrequently: true});
  function histogram(source, lm) {
    const pts = lm.filter((p, i) => KEY.includes(i));
    const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    const w = Math.max(8, x1 - x0), h = Math.max(8, y1 - y0);
    sx.clearRect(0, 0, 48, 96);
    try { sx.drawImage(source, x0, y0, w, h, 0, 0, 48, 96); } catch (e) { return null; }
    const d = sx.getImageData(0, 0, 48, 96).data;
    const map = (p) => [Math.round((p[0] - x0) / w * 47), Math.round((p[1] - y0) / h * 95)];
    const H = new Float32Array(2 * 39);
    const sample = (a, b, c, dd, part) => { // quad a-b-c-d sampled on a 6x6 grid
      for (let u = 0.15; u < 0.9; u += 0.14) for (let v = 0.15; v < 0.9; v += 0.14) {
        const top = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], bot = [dd[0] + (c[0] - dd[0]) * u, dd[1] + (c[1] - dd[1]) * u];
        const ps = [top[0] + (bot[0] - top[0]) * v, top[1] + (bot[1] - top[1]) * v];
        if (ps[0] < 0 || ps[1] < 0 || ps[0] >= source.width || ps[1] >= source.height) continue; // body part outside the picture
        const q = map(ps);
        if (q[0] < 0 || q[1] < 0 || q[0] > 47 || q[1] > 95) continue;
        const k = (q[1] * 48 + q[0]) * 4, r = d[k] / 255, g = d[k + 1] / 255, bl = d[k + 2] / 255;
        const mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), s = mx ? (mx - mn) / mx : 0;
        let bin;
        if (s < 0.22) bin = 36 + Math.min(2, Math.floor(mx * 3));
        else { let hh = mx === r ? (g - bl) / (mx - mn) : mx === g ? 2 + (bl - r) / (mx - mn) : 4 + (r - g) / (mx - mn); hh = ((hh / 6) + 1) % 1; bin = Math.min(11, Math.floor(hh * 12)) * 3 + Math.min(2, Math.floor((s - 0.22) / 0.26)); }
        H[part * 39 + bin]++;
      }
    };
    sample(lm[11], lm[12], lm[24], lm[23], 0); // torso
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    sample(lm[23], lm[24], mid(lm[26], lm[24]), mid(lm[25], lm[23]), 1); // thighs
    let tot = 0; for (const v of H) tot += v; if (tot < 20) return null; // too little of the body visible to judge
    for (let i = 0; i < H.length; i++) H[i] /= tot;
    return H;
  }
  const bhatta = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.sqrt(a[i] * b[i]); return Math.sqrt(Math.max(0, 1 - s)); };
  class Identity {
    constructor() { this.ref = null; this.n = 0; this.ds = []; }
    dist(h) { return this.ref && h ? bhatta(this.ref, h) : 0; }
    ok(h) {
      if (!this.ref || !h || this.n < 4) return true;
      const d = this.dist(h), m = this.ds.length ? this.ds.reduce((a, b) => a + b, 0) / this.ds.length : 0.2;
      const sd = this.ds.length > 3 ? Math.sqrt(this.ds.reduce((a, b) => a + (b - m) ** 2, 0) / this.ds.length) : 0.08;
      return d < Math.max(0.35, m + 4 * sd + 0.08);
    }
    add(h) {
      if (!h) return;
      if (this.ref) { this.ds.push(this.dist(h)); if (this.ds.length > 60) this.ds.shift(); }
      const a = this.n < 10 ? 1 / (this.n + 1) : 0.05;
      this.ref = this.ref ? this.ref.map((v, i) => v * (1 - a) + h[i] * a) : Float32Array.from(h);
      this.n++;
    }
  }

  // ---------- camera motion (handheld) ----------
  // Background patches are matched between consecutive frames (on a 270-px-wide grey copy, athlete masked out);
  // the median shift is the camera's pan. Fixed cameras measure ~0.
  function CamMotion(W, H, focal) {
    const SW = 270, SH = Math.round(270 * H / W), c = document.createElement('canvas'); c.width = SW; c.height = SH;
    const x = c.getContext('2d', {willReadFrequently: true}), P = 12, R = 10, f = W / SW;
    let prev = null, cum = [0, 0];
    const ring = []; // the last few grey frames with the camera position at each, for finding what moves
    return {
      // roi: the square around the athlete. lm: their last known points, if fresh. Close to the camera the square can cover
      // the whole picture; then only the body itself is left out, so the background beside it still shows how the phone moved.
      step(source, roi, lm) {
        x.drawImage(source, 0, 0, SW, SH);
        const d = x.getImageData(0, 0, SW, SH).data, g = new Uint8Array(SW * SH);
        for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
        let shift = [0, 0], used = 0;
        if (prev) {
          const mx0 = roi ? roi.x / f - 6 : -1e9, my0 = roi ? roi.y / f - 6 : -1e9, mx1 = roi ? (roi.x + roi.w) / f + 6 : -1e9, my1 = roi ? (roi.y + roi.w) / f + 6 : -1e9;
          let limbs = null, br = 0;
          if (lm) { const ys = lm.map(p => p[1] / f), xs = lm.map(p => p[0] / f), size = Math.max(Math.max(...ys) - Math.min(...ys), Math.max(...xs) - Math.min(...xs)); br = 0.13 * size + P * 0.7; limbs = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [15, 19], [12, 14], [14, 16], [16, 20], [23, 25], [25, 27], [27, 31], [24, 26], [26, 28], [28, 32], [0, 11], [0, 12]].map(([a, b]) => [lm[a][0] / f, lm[a][1] / f, lm[b][0] / f, lm[b][1] / f]); }
          const onBody = (cx, cy) => limbs.some(([ax, ay, bx, by]) => { const vx = bx - ax, vy = by - ay, u = Math.max(0, Math.min(1, ((cx - ax) * vx + (cy - ay) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(cx - ax - u * vx, cy - ay - u * vy) < br; });
          const dxs = [], dys = [], big = limbs && (mx1 - mx0) > 0.45 * SW; // a big athlete leaves little background: look in more places
          for (let py = R + 2; py + P + R + 2 < SH; py += Math.floor((SH - 2 * R - P) / (big ? 16 : 9))) for (let px = R + 2; px + P + R + 2 < SW; px += Math.floor((SW - 2 * R - P) / (big ? 9 : 5))) {
            if (px + P > mx0 && px < mx1 && py + P > my0 && py < my1 && (!limbs || onBody(px + P / 2, py + P / 2))) continue; // athlete
            let mean = 0; for (let yy = 0; yy < P; yy++) for (let xx = 0; xx < P; xx++) mean += prev[(py + yy) * SW + px + xx]; mean /= P * P;
            let vr = 0; for (let yy = 0; yy < P; yy++) for (let xx = 0; xx < P; xx++) vr += (prev[(py + yy) * SW + px + xx] - mean) ** 2;
            if (vr / (P * P) < 60) continue; // flat wall: nothing to match
            let best = 1e12, bx = 0, by = 0, sum = 0, cnt = 0;
            const SAD = new Float64Array((2 * R + 1) ** 2);
            for (let oy = -R; oy <= R; oy++) for (let ox = -R; ox <= R; ox++) {
              let sad = 0; for (let yy = 0; yy < P; yy++) { const a = (py + yy) * SW + px, b = (py + yy + oy) * SW + px + ox; for (let xx = 0; xx < P; xx++) sad += Math.abs(prev[a + xx] - g[b + xx]); }
              SAD[(oy + R) * (2 * R + 1) + ox + R] = sad;
              sum += sad; cnt++; if (sad < best) { best = sad; bx = ox; by = oy; }
            }
            if (best < 0.5 * sum / cnt) {
              // sub-pixel: fit a parabola through the best match and its neighbours (keeps long pans from drifting)
              const at = (ox, oy) => SAD[(oy + R) * (2 * R + 1) + ox + R], sub = (m, c, p) => { const den = m - 2 * c + p; return den > 0 ? 0.5 * (m - p) / den : 0; };
              const fx = Math.abs(bx) < R ? sub(at(bx - 1, by), best, at(bx + 1, by)) : 0, fy = Math.abs(by) < R ? sub(at(bx, by - 1), best, at(bx, by + 1)) : 0;
              // when a phone turns, things near the picture's edge move further than things in the middle: take that out,
              // so the shift is the one at the middle of the picture (it is turned into an angle later)
              const X = focal ? ((px + P / 2) * f - W / 2) / focal : 0, Y = focal ? ((py + P / 2) * f - H / 2) / focal : 0;
              dxs.push((bx + fx) / (1 + X * X)); dys.push((by + fy) / (1 + Y * Y));
            }
          }
          used = dxs.length;
          if (used >= 6) { dxs.sort((a, b) => a - b); dys.sort((a, b) => a - b); shift = [dxs[used >> 1] * f, dys[used >> 1] * f]; }
        }
        prev = g; cum = [cum[0] + shift[0], cum[1] + shift[1]];
        ring.push({g, cum: cum.slice()}); if (ring.length > 6) ring.shift();
        return cum.slice();
      },
      // Moving regions in the current frame: each pixel is compared with the same spot of the background in 2 to 5
      // frames back, after the camera's own movement is taken out. A pixel counts as moving only if it differs from
      // all of them (noise and a single odd frame do not count). The athlete is almost always the thing in the line
      // that moves most, and is close to where they were last seen, so blobs are ranked by size and nearness.
      // near: [x, y] in full-frame pixels (or null), radius: how far from it to prefer. Returns full-frame boxes.
      movers(near, radius) {
        if (ring.length < 3) return [];
        const cur = ring[ring.length - 1], refs = ring.slice(Math.max(0, ring.length - 6), ring.length - 2);
        if (!refs.length) return [];
        const M = new Uint8Array(SW * SH).fill(255), seen0 = new Uint8Array(SW * SH);
        for (const rf of refs) {
          const dX = Math.round((cur.cum[0] - rf.cum[0]) / f), dY = Math.round((cur.cum[1] - rf.cum[1]) / f);
          for (let y = 0; y < SH; y++) {
            const yy = y - dY; if (yy < 0 || yy >= SH) continue;
            for (let x = 0; x < SW; x++) {
              const xx = x - dX; if (xx < 0 || xx >= SW) continue;
              const i = y * SW + x, d = Math.abs(cur.g[i] - rf.g[yy * SW + xx]);
              if (d < M[i]) M[i] = d; seen0[i] = 1;
            }
          }
        }
        // threshold, then join nearby pixels on a 3x-coarser grid (limbs and a blurred body become one blob)
        const C = 3, CW = Math.ceil(SW / C), CH = Math.ceil(SH / C), cnt = new Uint16Array(CW * CH);
        for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const i = y * SW + x; if (seen0[i] && M[i] > 22) cnt[((y / C) | 0) * CW + ((x / C) | 0)]++; }
        const on = new Uint8Array(CW * CH); for (let i = 0; i < on.length; i++) on[i] = cnt[i] >= 2 ? 1 : 0;
        const seen = new Uint8Array(on.length), blobs = [];
        for (let i = 0; i < on.length; i++) {
          if (!on[i] || seen[i]) continue;
          const st = [i]; seen[i] = 1; let n = 0, sx = 0, sy = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
          while (st.length) {
            const k = st.pop(), x = k % CW, y = (k / CW) | 0; n += cnt[k]; sx += x * cnt[k]; sy += y * cnt[k];
            if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= CW || yy >= CH) continue; const q = yy * CW + xx; if (on[q] && !seen[q]) { seen[q] = 1; st.push(q); } }
          }
          if (n < 12) continue; // a few flickering pixels
          const bx = (sx / n + 0.5) * C * f, by = (sy / n + 0.5) * C * f;
          const dist = near ? Math.hypot(bx - near[0], by - near[1]) : 0, w8 = near && radius ? Math.exp(-((dist / radius) ** 2)) : 1;
          blobs.push({x: bx, y: by, w: (x1 - x0 + 1) * C * f, h: (y1 - y0 + 1) * C * f, n, dist, score: n * (0.15 + w8)});
        }
        return blobs.sort((a, b) => b.score - a.score).slice(0, 4);
      }
    };
  }

  // ---------- tracker ----------
  // o: {src (AirVideo.VideoSource), clip {a,b,bgThumb}, scan {thumbs,TW,TH}, W, H, detect(source, roi, rot, fresh), start {index, lm},
  //     onFrame(k, total, info), cancelled()}
  async function trackClip(o) {
    const {src, clip, scan, W, H, detect} = o;
    const proc = document.createElement('canvas'); proc.width = W; proc.height = H; const pctx = proc.getContext('2d');
    const clampRoi = r => { const w = Math.min(Math.max(r.w, 96), Math.max(W, H)); return {x: Math.max(Math.min(r.x, W - w * 0.5), -w * 0.5), y: Math.max(Math.min(r.y, H - w * 0.5), -w * 0.5), w}; };
    const roiAround = (c, size) => clampRoi({x: c[0] - size / 2, y: c[1] - size / 2, w: size});
    // How much of the picture the model gets. Close to the body, a shadow or a wall is taken for a dark leg less often; too close,
    // and a body that opens up from a crouch or throws the arms up grows out of the crop. So: close, measured on the largest the
    // body has been during the last second, and more room as soon as it is not upright.
    const ZOOM = o.zoom || 1.32, TILT = o.zoomTilt || 1.6, sizes = [];
    const tiltOf = L => Math.abs(Math.atan2(L[11][0] + L[12][0] - L[23][0] - L[24][0], L[23][1] + L[24][1] - L[11][1] - L[12][1]));
    const roiFrom = lm => { const z = tiltOf(lm) > 0.6 ? TILT : ZOOM, s = Math.max(bodySize(lm), 0.85 * Math.max(0, ...sizes)) * z + 30, c = [(Math.min(...lm.map(p => p[0])) + Math.max(...lm.map(p => p[0]))) / 2, (Math.min(...lm.map(p => p[1])) + Math.max(...lm.map(p => p[1]))) / 2]; return roiAround(c, s); };
    const frames = [], ident = new Identity(), stats = {refinds: 0, rotated: 0, backfilled: 0, lost: 0, searches: 0};
    const hist = []; // accepted {t, c, size}
    const n = clip.b - clip.a + 1;
    let roi = o.start ? roiFrom(o.start.lm) : roiAround([W / 2, H / 2], Math.min(W, H));
    let lostSince = -1;
    const stableSize = () => { const a = hist.slice(-15).map(h => h.size).sort((x, y) => x - y); return a[a.length >> 1]; };
    const predict = t => {
      if (!hist.length) return null;
      const L = hist[hist.length - 1];
      if (hist.length < 3) return {c: L.c, size: stableSize(), gap: t - L.t, v: [0, 0]};
      const q = hist.slice(-4), dt = q[q.length - 1].t - q[0].t || 1 / 60;
      const v = [(q[q.length - 1].c[0] - q[0].c[0]) / dt, (q[q.length - 1].c[1] - q[0].c[1]) / dt];
      const gap = t - L.t;
      return {c: [L.c[0] + v[0] * gap, L.c[1] + v[1] * gap], size: stableSize(), gap, v};
    };
    const plausible = (d, pred) => {
      if (!pred) return true;
      const c = com2(d.lm), off = Math.hypot(c[0] - pred.c[0], c[1] - pred.c[1]);
      const tol = Math.max(0.035 * Math.min(W, H), pred.size * (0.6 + 3 * pred.gap)) + Math.hypot(...pred.v) * pred.gap * 0.6;
      const sizeOK = bodySize(d.lm) > pred.size * 0.35 && bodySize(d.lm) < pred.size * 2.8;
      return off < tol && sizeOK;
    };
    let budget = 99; // detection calls allowed for the current frame (keeps hard frames from stalling the run)
    // and a time limit per frame: on a slow or struggling device a hard frame is given up as lost after this long
    // instead of holding up the whole clip
    const FRAME_MS = o.frameMs || 4000; let frameT0 = performance.now();
    const overTime = () => performance.now() - frameT0 > FRAME_MS;
    const status = t => { if (o.onStatus) try { o.onStatus(t); } catch (e) {} };
    const attempt = async (source, r, pred, fresh, rotations) => {
      let best = null;
      const all = [];
      for (const rot of rotations) {
        if (budget-- <= 0 || overTime()) { if (overTime()) stats.timeLimited = (stats.timeLimited || 0) + 1; break; }
        const d = await detect(source, r, rot, fresh || rot !== 0);
        if (!d) continue;
        const h = histogram(source, d.lm);
        const idOK = pred && pred.gap < 0.1 ? true : ident.ok(h), plOK = plausible(d, pred);
        if (o.log) { const c = com2(d.lm); o.log(`  try rot ${rot} score ${d.score.toFixed(2)} id ${ident.dist(h).toFixed(2)}${idOK ? '' : ' REJECT-ID'} com ${c.map(v => v.toFixed(0))} pred ${pred ? pred.c.map(v => v.toFixed(0)) + ' gap ' + pred.gap.toFixed(2) : '-'}${plOK ? '' : ' REJECT-PLACE'} size ${bodySize(d.lm).toFixed(0)}`); }
        if (!idOK || !plOK) continue;
        all.push({lm: d.lm, w: d.w, score: d.score, rot});
        if (!best || d.score > best.d.score) best = {d, h, rot};
        if (d.score > 0.7) break;
      }
      if (best) best.all = all;
      return best;
    };
    // Did an arm or a leg jump away from where it was going? Then the picture is looked at again (closer and brighter, then turned
    // so that the body stands up) and every answer is kept: the check afterwards takes the one that fits, limb by limb.
    const LOOK = [[13, 0], [15, 0], [14, 0], [16, 0], [25, 1], [27, 1], [26, 1], [28, 1]];
    const jumpy = (lm, t) => {
      const g = []; for (let i = frames.length - 1; i >= 0 && g.length < 2 && t - frames[i].t < 0.12; i--) if (frames[i].ok && frames[i].lm) g.push(frames[i].lm); if (g.length < 2) return false;
      const c = (l, hip) => (hip ? [(l[23][0] + l[24][0]) / 2, (l[23][1] + l[24][1]) / 2] : [(l[11][0] + l[12][0]) / 2, (l[11][1] + l[12][1]) / 2]), T = Math.max(6, Math.max(...[lm, ...g].map(l => Math.hypot(c(l, 0)[0] - c(l, 1)[0], c(l, 0)[1] - c(l, 1)[1]))));
      return LOOK.some(([j, h]) => { const [p, a, b] = [lm, ...g].map(l => { const q = c(l, h); return [(l[j][0] - q[0]) / T, (l[j][1] - q[1]) / T]; }), v = [a[0] - b[0], a[1] - b[1]]; return Math.hypot(p[0] - a[0] - 0.6 * v[0], p[1] - a[1] - 0.6 * v[1]) > 0.24 + 0.5 * Math.hypot(v[0], v[1]); });
    };
    const lookAgain = async (source, best, t, pred) => {
      if (o.noLook || !jumpy(best.d.lm, t) || (stats.looks || 0) > 40 + 0.6 * frames.length) return;
      const L = best.d.lm, xs = L.map(p => p[0]), ys = L.map(p => p[1]), size = Math.max(bodySize(L), hist.length ? stableSize() : 0), c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], tilt = Math.atan2(L[11][0] + L[12][0] - L[23][0] - L[24][0], L[23][1] + L[24][1] - L[11][1] - L[12][1]) * 180 / Math.PI, rot = Math.abs(tilt) > 25 ? -tilt : 0;
      for (const [z, bright] of [[1.18, true], [1.4, false]]) { if (overTime()) break; const d = await detect(source, roiAround(c, size * z + 30), rot, true, bright); stats.looks = (stats.looks || 0) + 1; if (!d || !plausible(d, pred && {...pred, gap: Math.max(pred.gap, 0.05)})) continue; best.all.push({lm: d.lm, w: d.w, score: d.score, rot}); if (!jumpy(d.lm, t)) break; }
    };
    const accept = (best, t) => {
      const {d, h, rot} = best;
      if (rot) stats.rotated++;
      ident.add(h);
      hist.push({t, c: com2(d.lm), size: bodySize(d.lm)}); if (hist.length > 30) hist.shift(); sizes.push(bodySize(d.lm)); if (sizes.length > 60) sizes.shift();
      // Sticky crop: keep the same crop while the athlete still fits well inside it. A crop that re-centres on every
      // frame makes planted feet wobble in the result; a steady crop gives the model the same view each time.
      const nr = roiFrom(d.lm), xs = d.lm.map(p => p[0]), ys = d.lm.map(p => p[1]), m = 0.045 * roi.w;
      const fits = roi && nr.w > roi.w * 0.8 && nr.w < roi.w * 1.2 && Math.min(...xs) > roi.x + m && Math.max(...xs) < roi.x + roi.w - m && Math.min(...ys) > roi.y + m && Math.max(...ys) < roi.y + roi.w - m;
      if (!fits) roi = nr;
    };

    // Adaptive frame rate: in calm phases (upright, no big vertical motion) only every `stride`-th frame is
    // detected; skipped frames are kept as small snapshots. If the next detection is no longer calm, the skipped
    // frames are detected after all (nothing around a takeoff is missed); otherwise they are interpolated.
    const stride = Math.max(1, o.stride || 1);
    const cam = CamMotion(W, H, o.focal), camShift = [];
    let skipped = [], lastActiveT = -1e9;
    const motionState = () => {
      if (hist.length < 3 || lostSince >= 0) return {calm: false};
      const q = hist.slice(-4), dt = q[q.length - 1].t - q[0].t || 1 / 60, size = stableSize() || 1;
      const vx = (q[q.length - 1].c[0] - q[0].c[0]) / dt / size, vy = (q[q.length - 1].c[1] - q[0].c[1]) / dt / size;
      const L = frames.length ? [...frames].reverse().find(f => f.ok && f.lm) : null;
      if (!L) return {calm: false};
      const lm = L.lm, sh = [(lm[11][0] + lm[12][0]) / 2, (lm[11][1] + lm[12][1]) / 2], hp = [(lm[23][0] + lm[24][0]) / 2, (lm[23][1] + lm[24][1]) / 2];
      const upright = Math.abs(Math.atan2(sh[0] - hp[0], hp[1] - sh[1])) < 0.6;
      return {calm: upright && Math.abs(vy) < 0.5 && Math.hypot(vx, vy) < 3.5};
    };
    const lerpPose = (A, B, u) => A.map((p, j) => p.map((v, c) => v + (B[j][c] - v) * u));
    const settleSkipped = async (cur, curCalm) => {
      if (!skipped.length) return;
      const prevOk = (() => { for (let i = frames.length - 1; i >= 0; i--) { const f = frames[i]; if (f.ok && f.index < skipped[0].index) return f; } return null; })();
      if (cur && cur.ok && curCalm && prevOk) {
        for (const sk of skipped) {
          const u = (sk.time - prevOk.t) / ((cur.t - prevOk.t) || 1), f = frames.find(x => x.index === sk.index);
          Object.assign(f, {ok: true, how: 'interp', lm: lerpPose(prevOk.lm, cur.lm, u), w: prevOk.w && cur.w ? lerpPose(prevOk.w, cur.w, u) : (cur.w || prevOk.w), score: Math.min(prevOk.score || 0.8, cur.score || 0.8)});
        }
      } else {
        stats.caughtUp = (stats.caughtUp || 0) + skipped.length;
        for (const sk of skipped) {
          const f = frames.find(x => x.index === sk.index), pred = predict(sk.time);
          budget = 3; frameT0 = performance.now();
          const b = await attempt(sk.bmp, roi, pred && {...pred, gap: Math.abs(pred.gap)}, true, [0]); // out of order: fresh look
          if (b) Object.assign(f, {ok: true, how: 'tracked', lm: b.d.lm, w: b.d.w, score: b.d.score, cands: [{lm: b.d.lm, w: b.d.w, score: b.d.score, rot: 0}]});
          else Object.assign(f, {ok: false, how: 'lost'});
        }
      }
      for (const sk of skipped) sk.bmp.close();
      skipped = [];
    };

    let k = 0;
    const startIdx = o.start ? o.start.index : clip.a;
    const slowNote = s => status(`waiting for the video decoder (${s} s)…`);
    const decoded = self.AirVideo && AirVideo.prefetch ? AirVideo.prefetch(src.frames(startIdx, clip.b, {onSlow: slowNote}), 3) : src.frames(startIdx, clip.b, {onSlow: slowNote});
    const gaps = []; // stretches where the athlete was lost, filled in after this pass (one video decoder at a time)
    for await (const {frame, index, time} of decoded) {
      if (o.cancelled && o.cancelled()) { frame.close(); throw new Error('cancelled'); }
      src.draw(pctx, frame, W, H); frame.close();
      { const lf = frames.length ? frames[frames.length - 1] : null; camShift[index] = cam.step(proc, roi, lf && lf.ok ? lf.lm : null); }
      // Hints from outside (optional): where they say there is action every frame is detected; where they see nobody
      // moving, calm stretches may skip up to 3 frames.
      const act = o.actionAt ? o.actionAt(index) : null, sNow = act === 'action' ? 1 : act === 'quiet' ? Math.max(stride, 3) : stride;
      if (act) stats[act + 'Frames'] = (stats[act + 'Frames'] || 0) + 1;
      if (sNow > 1 && skipped.length < sNow - 1 && time - lastActiveT > 0.25 && motionState().calm) {
        skipped.push({index, time, bmp: await createImageBitmap(proc)});
        frames.push({t: time, index, ok: false, how: 'pending'});
        k++; if (o.onFrame) o.onFrame(k, clip.b - startIdx + 1, {proc, lm: null, stats, frames, camShift});
        continue;
      }
      frameT0 = performance.now();
      const pred = predict(time);
      const lostFor = lostSince >= 0 ? index - lostSince : 0;
      budget = lostFor > 60 ? (lostFor % 3 ? 1 : 6) : lostFor > 0 ? 8 : 5;
      // lost while the hint still says there is action: search harder; lost where it sees none: search rarely (saves time)
      const actL = lostFor > 0 && o.actionAt ? o.actionAt(index) : null;
      if (actL === 'action') budget = Math.max(budget, 10); else if (actL === 'quiet' && lostFor > 30) budget = lostFor % 15 ? 0 : 4;
      // Upside-down retries only when the body was last seen tilted or inverted, or when nothing was found.
      const lastPose = frames.length ? [...frames].reverse().find(f => f.ok) : null;
      const tilted = lastPose ? (() => { const L = lastPose.lm, sh = [(L[11][0] + L[12][0]) / 2, (L[11][1] + L[12][1]) / 2], hp = [(L[23][0] + L[24][0]) / 2, (L[23][1] + L[24][1]) / 2]; return Math.abs(Math.atan2(sh[0] - hp[0], hp[1] - sh[1])) > 1.0; })() : false;
      // 1. follow: same region, shifted by the predicted motion
      let r1 = roi;
      if (pred && hist.length >= 3) { const dx = pred.c[0] - hist[hist.length - 1].c[0], dy = pred.c[1] - hist[hist.length - 1].c[1]; if (Math.hypot(dx, dy) > 0.03 * roi.w) r1 = clampRoi({x: roi.x + dx, y: roi.y + dy, w: roi.w}); }
      let best = await attempt(proc, r1, pred, lostSince >= 0, [0]);
      // 2. inverted or blurred body: retry the same region rotated
      // A hint from outside (the hint says there is a flip around here): also try rotated crops whenever the body is not
      // clearly upright, even when the upright crop found something, and keep whichever fits best.
      const flipZone = !!(o.expectFlip && o.expectFlip(index));
      if (flipZone) stats.flipZoneFrames = (stats.flipZoneFrames || 0) + 1;
      if (!best || (best.d.score < 0.45 && tilted) || (flipZone && (tilted || best.d.score < 0.7))) { const b2 = await attempt(proc, r1, pred, true, tilted || flipZone ? [180, 90, 270] : [180]); if (b2) { const merged = [...(best ? best.all : []), ...b2.all]; if (!best || b2.d.score > best.d.score) best = b2; best.all = merged; } }
      // 3. lost: search the predicted spot and every moving region in the frame
      if (!best) {
        stats.searches++;
        const cands = [];
        const size = pred ? pred.size * 2.2 : Math.min(W, H) * 0.6;
        // first: whatever moves most near where the athlete was last seen (camera movement taken out)
        const lastSeen = hist.length ? hist[hist.length - 1].c : null, near = pred ? pred.c : lastSeen || [roi.x + roi.w / 2, roi.y + roi.w / 2];
        const radius = Math.max((pred ? pred.size : roi.w / 1.6) * (1.5 + 2 * Math.min(2, lostFor / 60)), 0.15 * Math.max(W, H));
        const moving = o.noMotion ? [] : cam.movers(near, radius).filter(b => b.dist < radius * 2.5).slice(0, 2).map(b => roiAround([b.x, b.y], Math.max(size, Math.max(b.w, b.h) * 1.5)));
        if (moving.length) stats.motionLooks = (stats.motionLooks || 0) + 1;
        if (pred) cands.push(roiAround(pred.c, size * 1.3));
        if (scan && scan.thumbs[index] && clip.bgThumb) {
          for (const b of AirVideo.motionBlobs(scan.thumbs[index], clip.bgThumb, scan.TW, scan.TH, W, H).slice(0, 6)) cands.push(roiAround([b.x, b.y], Math.max(size, Math.max(b.w, b.h) * 1.4)));
        }
        if (pred) cands.sort((a, b) => Math.hypot(a.x + a.w / 2 - pred.c[0], a.y + a.w / 2 - pred.c[1]) - Math.hypot(b.x + b.w / 2 - pred.c[0], b.y + b.w / 2 - pred.c[1]));
        cands.unshift(...moving);
        if (lostFor >= 6 && lostFor % (actL === 'action' ? 5 : 10) === 0 && budget > 0) { // occasional whole-frame sweep (more often while action continues)
          const s = Math.min(W, H) * 0.55; for (let y = 0; y < H; y += s * 0.7) for (let x = 0; x < W; x += s * 0.7) cands.push(clampRoi({x, y, w: s}));
        }
        const relaxed = pred ? {...pred, gap: pred.gap + 0.5} : null; // identity decides, distance only loosely
        for (let ci = 0; ci < Math.min(cands.length, 12); ci++) { if (budget <= 0 || overTime()) break; best = await attempt(proc, cands[ci], relaxed, true, [0]); if (best) { if (ci < moving.length) stats.motionRefinds = (stats.motionRefinds || 0) + 1; break; } }
      }
      if (best) await lookAgain(proc, best, time, pred);
      if (o.log) o.log(`frame ${index}: ${best ? 'OK ' + (best.rot || '') + ' score ' + best.d.score.toFixed(2) : 'LOST'}`);
      if (best) {
        accept(best, time);
        frames.push({t: time, index, ok: true, lm: best.d.lm, w: best.d.w, score: best.d.score, how: best.rot ? 'rotated' : 'tracked',
          cands: [{lm: best.d.lm, w: best.d.w, score: best.d.score, rot: best.rot}, ...(best.all || []).filter(c => c.lm !== best.d.lm)]});
        if (lostSince >= 0) {
          stats.refinds++;
          const gapA = lostSince, gapB = index - 1;
          const before = frames.slice().reverse().find(f => f.ok && f.lm && f.index < gapA);
          if (gapB - gapA + 1 <= 45) gaps.push({a: gapA, b: gapB, lmAfter: best.d.lm, lmBefore: before ? before.lm : null});
          lostSince = -1;
        }
      } else {
        frames.push({t: time, index, ok: false, how: 'lost'}); stats.lost++;
        if (lostSince < 0) lostSince = index;
        if (roi) roi = clampRoi({x: roi.x - roi.w * 0.1, y: roi.y - roi.w * 0.1, w: roi.w * 1.2});
      }
      const st = motionState();
      if (!st.calm) lastActiveT = time;
      await settleSkipped(frames[frames.length - 1], st.calm);
      k++;
      if (o.onFrame) o.onFrame(k, clip.b - startIdx + 1, {proc, lm: best ? best.d.lm : null, stats, frames, camShift});
    }
    await settleSkipped(null, false);
    // frames at the very end that the decoder never delivered: kept as 'not seen', so the clip keeps its full length
    for (let i = (frames.length ? frames[frames.length - 1].index : startIdx - 1) + 1; i <= clip.b; i++) {
      const prevT = frames.length ? frames[frames.length - 1].t : 0;
      frames.push({t: scan && scan.times && Number.isFinite(scan.times[i]) ? scan.times[i] : prevT + 1 / (src.fps || 60), index: i, ok: false, how: 'lost'}); stats.endMissing = (stats.endMissing || 0) + 1;
    }
    stats.interpolated = frames.filter(f => f.how === 'interp').length;
    // frames before the start point: walk backwards from the first good pose
    if (startIdx > clip.a) {
      const first = frames.find(f => f.ok);
      const pre = []; for (let i = clip.a; i < startIdx; i++) pre.push({t: scan ? scan.times[i] : 0, index: i, ok: false, how: 'lost'});
      frames.unshift(...pre);
      if (first && startIdx - clip.a <= 60) gaps.unshift({a: clip.a, b: startIdx - 1, lmAfter: first.lm, lmBefore: null});
    }
    // Fill the gaps now that the main pass has finished and closed its decoder: phones often cannot run two video
    // decoders at once, and doing this in the middle of the pass could stall it. Each gap has a time limit, shows
    // its progress, and is skipped (frames stay estimated) if anything goes wrong; it never stops the analysis.
    for (let gi = 0; gi < gaps.length; gi++) {
      if (o.cancelled && o.cancelled()) throw new Error('cancelled');
      const g = gaps[gi];
      try { await backfill(g.a, g.b, g.lmAfter, g.lmBefore, `filling in where the athlete was hidden (${gi + 1} of ${gaps.length})`); }
      catch (e) { if (e && e.message === 'cancelled') throw e; stats.backfillSkipped = (stats.backfillSkipped || 0) + 1; }
    }

    // Backward pass: re-decode the missed frames and track backwards from the pose where the athlete reappeared.
    async function backfill(a, b, lmAfter, lmBefore, label) {
      const bufs = [], GAP_MS = o.gapMs || 20000, g0 = performance.now();
      status(label + '…');
      // region that covers both the last-seen and the re-found athlete
      const boxes = [roiFrom(lmAfter)]; if (lmBefore) boxes.push(roiFrom(lmBefore));
      const x0 = Math.max(0, Math.min(...boxes.map(r => r.x)) - 60), y0 = Math.max(0, Math.min(...boxes.map(r => r.y)) - 60);
      const x1 = Math.min(W, Math.max(...boxes.map(r => r.x + r.w)) + 60), y1 = Math.min(H, Math.max(...boxes.map(r => r.y + r.w)) + 60);
      const scale = Math.min(1, 900 / Math.max(x1 - x0, y1 - y0));
      const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tctx = tmp.getContext('2d');
      for await (const {frame, index, time} of src.frames(a, b, {onSlow: slowNote})) {
        if (o.cancelled && o.cancelled()) { frame.close(); throw new Error('cancelled'); }
        src.draw(tctx, frame, W, H); frame.close();
        const bmp = await createImageBitmap(tmp, x0, y0, x1 - x0, y1 - y0, {resizeWidth: Math.round((x1 - x0) * scale), resizeHeight: Math.round((y1 - y0) * scale)});
        bufs.push({index, time, bmp});
      }
      const toSrc = lm => lm.map(p => [x0 + p[0] / scale, y0 + p[1] / scale, p[2]]);
      const toBuf = r => ({x: (r.x - x0) * scale, y: (r.y - y0) * scale, w: r.w * scale});
      let r = roiFrom(lmAfter), lastC = com2(lmAfter), lastSize = bodySize(lmAfter), lastT = bufs.length ? bufs[bufs.length - 1].time + 1 / 60 : 0;
      for (let q = bufs.length - 1; q >= 0; q--) {
        const {index, time, bmp} = bufs[q];
        if (performance.now() - g0 > GAP_MS) { stats.backfillCut = (stats.backfillCut || 0) + 1; break; } // the rest stays estimated
        if (o.cancelled && o.cancelled()) throw new Error('cancelled');
        if ((bufs.length - q) % 5 === 1) status(`${label} · frame ${bufs.length - q} of ${bufs.length}…`);
        const pred = {c: lastC, size: lastSize, gap: Math.abs(lastT - time), v: [0, 0]};
        let got = null;
        for (const rot of [0, 180]) {
          const d = await detect(bmp, toBuf(r), rot, true);
          if (!d) continue;
          const lm = toSrc(d.lm);
          const h = histogram(bmp, d.lm);
          const dd = {...d, lm};
          if (!ident.ok(h) || !plausible(dd, pred)) continue;
          got = {d: dd, rot}; break;
        }
        bmp.close();
        if (got) {
          const f = frames.find(fr => fr.index === index);
          if (f) Object.assign(f, {ok: true, lm: got.d.lm, w: got.d.w, how: 'backfilled'});
          stats.backfilled++; stats.lost = Math.max(0, stats.lost - 1);
          r = roiFrom(got.d.lm); lastC = com2(got.d.lm); lastSize = bodySize(got.d.lm); lastT = time;
        } else r = clampRoi({x: r.x - r.w * 0.08, y: r.y - r.w * 0.08, w: r.w * 1.16});
      }
      for (const x of bufs) try { x.bmp.close(); } catch (e) {}
    }
    // camera pan per frame (pre-start frames take the first known value)
    let lastC = null; for (const f of frames) { if (camShift[f.index]) lastC = camShift[f.index]; f.cam = camShift[f.index] || null; }
    let nextC = null; for (let i = frames.length - 1; i >= 0; i--) { if (frames[i].cam) nextC = frames[i].cam; else frames[i].cam = nextC || [0, 0]; }
    const ext = frames.reduce((m, f) => Math.max(m, Math.hypot(f.cam[0] - frames[0].cam[0], f.cam[1] - frames[0].cam[1])), 0);
    stats.cameraMoved = ext; // px over the clip
    return {frames, stats};
  }

  root.AirTracker = {trackClip, histogram, Identity, bodySize, CamMotion};
})(self);
