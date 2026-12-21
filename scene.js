// Scene geometry from straight lines (floor edges, walls, bars, pipes):
// vertical vanishing point -> camera tilt (gravity direction), plus a horizontal one -> focal length.
(function (root) {
  'use strict';
  const LENS = {auto: null, normal: 0.714, ultra: 0.33, tele: 1.45}; // focal length as a fraction of the long image side

  function detectLines(img) {
    const {width: W, height: H, data} = img, g = new Float32Array(W * H);
    for (let i = 0; i < g.length; i++) g[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
    const gx = new Float32Array(W * H), gy = new Float32Array(W * H), mag = new Float32Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      gx[i] = (g[i - W + 1] + 2 * g[i + 1] + g[i + W + 1]) - (g[i - W - 1] + 2 * g[i - 1] + g[i + W - 1]);
      gy[i] = (g[i + W - 1] + 2 * g[i + W] + g[i + W + 1]) - (g[i - W - 1] + 2 * g[i - W] + g[i - W + 1]);
      mag[i] = Math.hypot(gx[i], gy[i]);
    }
    const sorted = Array.from(mag).sort((a, b) => b - a), thr = Math.max(40, sorted[Math.floor(sorted.length * 0.1)]);
    // Hough over edge pixels, voting only for angles close to each pixel's edge direction
    const NT = 180, diag = Math.ceil(Math.hypot(W, H)), NR = diag * 2 + 1, acc = new Uint16Array(NT * NR);
    const cosT = [], sinT = []; for (let k = 0; k < NT; k++) { cosT.push(Math.cos(k * Math.PI / NT)); sinT.push(Math.sin(k * Math.PI / NT)); }
    const edges = [];
    for (let i = 0; i < mag.length; i++) {
      if (mag[i] < thr) continue;
      const x = i % W, y = (i / W) | 0; edges.push(i);
      let th = Math.atan2(gy[i], gx[i]); if (th < 0) th += Math.PI; const k0 = Math.round(th / Math.PI * NT);
      for (let dk = -3; dk <= 3; dk++) { const k = (k0 + dk + NT) % NT; const r = Math.round(x * cosT[k] + y * sinT[k]) + diag; acc[k * NR + r]++; }
    }
    // peaks with non-maximum suppression
    const peaks = [];
    for (let k = 0; k < NT; k++) for (let r = 1; r < NR - 1; r++) { const v = acc[k * NR + r]; if (v >= 25) peaks.push([v, k, r]); }
    peaks.sort((a, b) => b[0] - a[0]);
    const lines = [], taken = [];
    for (const [v, k, r] of peaks) {
      if (lines.length >= 40) break;
      if (taken.some(([k2, r2]) => Math.min(Math.abs(k - k2), NT - Math.abs(k - k2)) <= 3 && Math.abs(r - r2) <= 6)) continue;
      taken.push([k, r]);
      // supporting pixels -> segment extent
      const c = cosT[k], s = sinT[k], rho = r - diag, pts = [];
      for (const i of edges) { const x = i % W, y = (i / W) | 0; if (Math.abs(x * c + y * s - rho) < 1.5) pts.push([x, y]); }
      if (pts.length < 25) continue;
      const dir = [-s, c], proj = pts.map(p => p[0] * dir[0] + p[1] * dir[1]).sort((a, b) => a - b);
      // longest dense run along the line
      let best = [0, 0], st = 0; for (let q = 1; q <= proj.length; q++) { if (q === proj.length || proj[q] - proj[q - 1] > 6) { if (proj[q - 1] - proj[st] > best[1] - best[0]) best = [proj[st], proj[q - 1]]; st = q; } }
      if (best[1] - best[0] < 30) continue;
      const p0 = [rho * c + best[0] * dir[0], rho * s + best[0] * dir[1]], p1 = [rho * c + best[1] * dir[0], rho * s + best[1] * dir[1]];
      lines.push({p0, p1, len: best[1] - best[0]});
    }
    return lines;
  }
  const homLine = (p, q) => [p[1] - q[1], q[0] - p[0], p[0] * q[1] - q[0] * p[1]];
  const crossH = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // angle between a line and the direction from its midpoint to a (homogeneous) point
  function lineErr(l, v) {
    const m = [(l.p0[0] + l.p1[0]) / 2, (l.p0[1] + l.p1[1]) / 2], d = [l.p1[0] - l.p0[0], l.p1[1] - l.p0[1]];
    const toV = Math.abs(v[2]) < 1e-9 ? [v[0], v[1]] : [v[0] / v[2] - m[0], v[1] / v[2] - m[1]];
    const a = Math.abs(Math.atan2(d[0] * toV[1] - d[1] * toV[0], d[0] * toV[0] + d[1] * toV[1]));
    return Math.min(a, Math.PI - a);
  }
  function ransacVP(lines, cap, minSpread, iters = 600) {
    if (lines.length < 2) return null;
    let best = null, seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let it = 0; it < iters; it++) {
      const a = lines[Math.floor(rnd() * lines.length)], b = lines[Math.floor(rnd() * lines.length)]; if (a === b) continue;
      const v = crossH(homLine(a.p0, a.p1), homLine(b.p0, b.p1));
      const inl = lines.filter(l => lineErr(l, v) < 0.035);
      // Many separate lines agreeing beats one long line (a slanted beam, a floor stripe).
      const score = inl.reduce((s, l) => s + Math.min(l.len, cap), 0);
      if (!best || score > best.score) best = {v, inl, score};
    }
    if (!best || best.inl.length < 3) return null;
    const xs = best.inl.map(l => (l.p0[0] + l.p1[0]) / 2), ys = best.inl.map(l => (l.p0[1] + l.p1[1]) / 2);
    const spread = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    return spread > minSpread ? best : null;
  }

  // Estimate the camera from a background image (bw x bh), returned in processing pixels (W x H).
  function estimate(bgImage, W, H, lens = 'auto') {
    const k = W / bgImage.width, lines0 = detectLines(bgImage);
    const lines = lines0.map(l => ({p0: [l.p0[0] * k, l.p0[1] * k], p1: [l.p1[0] * k, l.p1[1] * k], len: l.len * k}));
    const cx = W / 2, cy = H / 2, long = Math.max(W, H);
    const isVert = l => Math.abs(l.p1[0] - l.p0[0]) < Math.abs(l.p1[1] - l.p0[1]) * Math.tan(18 * Math.PI / 180);
    const vert = lines.filter(isVert), rest = lines.filter(l => !isVert(l));
    const vv = ransacVP(vert, 0.12 * long, 0.3 * W);
    const vh = ransacVP(rest, 0.12 * long, 0.3 * H);
    let f = null, source = 'lens default';
    const fin = v => v && Math.abs(v[2]) > 1e-9 ? [v[0] / v[2], v[1] / v[2]] : null;
    const pv = vv && fin(vv.v), ph = vh && fin(vh.v);
    if (lens !== 'auto') { f = LENS[lens] * long; source = 'chosen lens'; }
    else if (pv && ph) {
      const d = -((pv[0] - cx) * (ph[0] - cx) + (pv[1] - cy) * (ph[1] - cy));
      if (d > 0 && Math.sqrt(d) > 0.25 * long && Math.sqrt(d) < 2.2 * long) { f = Math.sqrt(d); source = 'scene lines'; }
    }
    if (!f) f = LENS.normal * long;
    // gravity (down) direction in camera coords from the vertical vanishing point
    let down = [0, 1, 0], tilt = 'assumed level';
    if (vv) {
      const v = vv.v;
      down = Math.abs(v[2]) < 1e-9 ? [v[0], v[1], 0] : [v[0] / v[2] - cx, v[1] / v[2] - cy, f];
      const n = Math.hypot(...down); down = down.map(x => x / n); if (down[1] < 0) down = down.map(x => -x);
      tilt = 'scene lines';
    }
    return {f, cx, cy, down, k1: 0, lines, vertical: vv ? vv.inl : [], horizontal: vh ? vh.inl : [], fSource: source, tiltSource: tilt, lens};
  }
  // Horizon: image line where rays are perpendicular to gravity. Returns y at the left and right edge.
  function horizon(cam, W) {
    const [dx, dy, dz] = cam.down;
    if (Math.abs(dy) < 1e-6) return null;
    const y = x => cam.cy - (dz * cam.f + dx * (x - cam.cx)) / dy;
    return [y(0), y(W)];
  }
  // Manual fix: move the horizon to height yh at the image centre (changes camera pitch, keeps roll).
  function setHorizon(cam, yh) {
    const [dx, dy] = cam.down;
    const dz = -(yh - cam.cy) * dy / cam.f;
    const n = Math.hypot(dx, dy, dz);
    return {...cam, down: [dx / n, dy / n, dz / n], tiltSource: 'adjusted by you'};
  }
  root.AirScene = {estimate, horizon, setHorizon, detectLines, LENS};
})(self);
