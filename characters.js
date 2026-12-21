// Hoptics characters: draw the tracked pose as a stage-only skeleton or as one of the mascots
// (Hoptic). Pure canvas drawing, no network, no storage.
// The characters turn: st.yaw is the way the body faces (0 = towards the camera, +90° = towards the right of the
// picture, 180° = back to the camera), worked out from the 3D pose. Face, chest and back details move round the
// body with it, the far side is drawn first and darker, and the head tilts with the torso (so it turns in flips too).
// Input joints are canvas pixels: {head, neck, shL, shR, elL, elR, wrL, wrR, hipL, hipR, knL, knR, anL, anR, toL, toR}.
(function (root) {
  'use strict';
  if (self.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  if (self.OffscreenCanvasRenderingContext2D && !OffscreenCanvasRenderingContext2D.prototype.roundRect) OffscreenCanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  const TAU = Math.PI * 2;
  const mid = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const SKEL = [['shL', 'elL'], ['elL', 'wrL'], ['shR', 'elR'], ['elR', 'wrR'], ['hipL', 'knL'], ['knL', 'anL'], ['anL', 'toL'], ['hipR', 'knR'], ['knR', 'anR'], ['anR', 'toR'], ['shL', 'shR'], ['hipL', 'hipR'], ['shL', 'hipL'], ['shR', 'hipR']];
  const leg = s => ['hip' + s, 'kn' + s, 'an' + s, 'to' + s], arm = s => ['sh' + s, 'el' + s, 'wr' + s];
  function line(x, a, b, w, col, alpha = 1) { if (!(alpha > 0)) return; x.globalAlpha *= alpha; x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.globalAlpha /= alpha; }
  function dot(x, p, r, fill, alpha = 1) { if (!(alpha > 0)) return; x.globalAlpha *= alpha; x.fillStyle = fill; x.beginPath(); x.arc(p[0], p[1], Math.max(0.5, r), 0, TAU); x.fill(); x.globalAlpha /= alpha; }
  function ring(x, p, r, col, w, alpha = 1) { if (!(alpha > 0)) return; x.globalAlpha *= alpha; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(p[0], p[1], Math.max(0.5, r), 0, TAU); x.stroke(); x.globalAlpha /= alpha; }
  function oval(x, c, rx, ry, fill, alpha = 1) { if (!(alpha > 0)) return; x.globalAlpha *= alpha; x.fillStyle = fill; x.beginPath(); x.ellipse(c[0], c[1], Math.max(0.3, rx), Math.max(0.3, ry), 0, 0, TAU); x.fill(); x.globalAlpha /= alpha; }
  // torso outline along the spine; never thinner than a real chest seen from the side
  function quad(x, J, grow, fill, stroke, w) {
    const top = mid(J.shL, J.shR), bot = mid(J.hipL, J.hipR), ax = [top[0] - bot[0], top[1] - bot[1]], L = Math.hypot(ax[0], ax[1]) || 1, n = [-ax[1] / L, ax[0] / L];
    const half = (a, b, min) => Math.max(Math.abs((b[0] - a[0]) * n[0] + (b[1] - a[1]) * n[1]) / 2, min * L);
    const ht = half(J.shL, J.shR, 0.27) + grow, hb = half(J.hipL, J.hipR, 0.23) + grow;
    x.beginPath(); x.moveTo(top[0] - n[0] * ht, top[1] - n[1] * ht); x.lineTo(top[0] + n[0] * ht, top[1] + n[1] * ht); x.lineTo(bot[0] + n[0] * hb, bot[1] + n[1] * hb); x.lineTo(bot[0] - n[0] * hb, bot[1] - n[1] * hb); x.closePath();
    x.fillStyle = fill; x.fill(); if (stroke) { x.lineJoin = 'round'; x.strokeStyle = stroke; x.lineWidth = w; x.stroke(); }
  }
  const torsoLen = J => Math.max(24, dist(mid(J.shL, J.shR), mid(J.hipL, J.hipR)));
  // the body's frame on screen: up direction (from hips to shoulders) as an angle, and the turn
  function frame(J, st) {
    const sh = mid(J.shL, J.shR), hp = mid(J.hipL, J.hipR), T = J.T || torsoLen(J), u = T / 100; // J.T: steady size from the fixed skeleton
    const roll = Math.atan2(sh[0] - hp[0], hp[1] - sh[1]); // 0 = upright
    const yaw = st.yaw != null ? st.yaw : 0, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const near = st.near || (cy >= 0 ? 'R' : 'L'), far = near === 'L' ? 'R' : 'L';
    return {sh, hp, T, u, roll, yaw, cy, sy, near, far};
  }
  // a detail on the body at angle a (0 = front, +90° = the body's left, 180° = back): where it shows and how much
  const on = (F, a, r) => { const c = Math.cos(F.yaw + a); return {x: r * Math.sin(F.yaw + a), vis: c, sq: Math.abs(c)}; };
  // far limbs a little darker, as they are further away
  function farTone(x, fn) { const can = 'filter' in x; if (can) { x.save(); x.filter = 'brightness(0.72)'; } fn(); if (can) x.restore(); }
  // draw inside the head's own frame: origin at the head, turned with the torso
  function inHead(x, F, h, fn) { x.save(); x.translate(h[0], h[1]); x.rotate(F.roll); fn(); x.restore(); }
  // a point on the torso surface (front at a=0), in screen space: across the shoulders/hips, shifted round the body
  function onTorso(F, J, along, a, depth) {
    const top = mid(J.shL, J.shR), bot = mid(J.hipL, J.hipR), c = mid(top, bot, along), o = on(F, a, depth * F.u);
    return {p: [c[0] + o.x * Math.cos(F.roll), c[1] + o.x * Math.sin(F.roll)], vis: o.vis, sq: o.sq};
  }

  function drawStage(x, W, H) {
    const g = x.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#16204a'); g.addColorStop(1, '#080b14'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  }

  // ---------- Skeleton only ----------
  function drawSkeletonFig(x, J, st) {
    const T = J.T || torsoLen(J), w = Math.max(1, T * 0.05);
    (st.ghosts || []).forEach((G, k, arr) => { const a = 0.08 + 0.14 * (k + 1) / arr.length; for (const [p, q] of SKEL) line(x, G[p], G[q], w * 0.8, '#3ef2ff', a); ring(x, G.head, T * 0.17, '#3ef2ff', w * 0.8, a); });
    const col = st.est ? '#ffcf3e' : '#c4ff3e';
    x.save(); x.shadowColor = col; x.shadowBlur = st.est ? 0 : 12; if (st.est) x.setLineDash([w * 2, w * 2]);
    for (const [p, q] of SKEL) line(x, J[p], J[q], w, col); ring(x, J.head, T * 0.17, col, w); x.restore();
    for (const k of ['elL', 'elR', 'wrL', 'wrR', 'knL', 'knR', 'anL', 'anR']) dot(x, J[k], w * 0.9, '#ffffff');
  }

  // ---------- Hoptic ----------
  function drawHoptic(x, J, st) {
    const F = frame(J, st), u = F.u, h = J.head, t = st.t || 0;
    const hg = x.createRadialGradient(h[0], h[1], 0, h[0], h[1], 70 * u); hg.addColorStop(0, 'rgba(62,242,255,.35)'); hg.addColorStop(1, 'rgba(62,242,255,0)');
    x.fillStyle = hg; x.beginPath(); x.arc(h[0], h[1], 70 * u, 0, TAU); x.fill();
    const limb = (a, b, w) => {
      x.save(); x.shadowColor = '#3ef2ff'; x.shadowBlur = 8 * u; line(x, a, b, (w + 6) * u, '#3ef2ff', 0.85); x.restore();
      line(x, a, b, w * u, '#1b2550');
      x.save(); x.setLineDash([2 * u, 9 * u]); x.lineDashOffset = -t * 90 * u; line(x, a, b, 2.5 * u, '#9ff8ff', 0.95); x.restore();
    };
    const pad = (cc, a, b, r) => { x.save(); x.translate(cc[0], cc[1]); x.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); x.fillStyle = '#18214a'; x.strokeStyle = '#3ef2ff'; x.lineWidth = 2.5 * u; x.beginPath(); x.roundRect(-r * u, -r * 0.75 * u, 2 * r * u, 1.5 * r * u, r * 0.5 * u); x.fill(); x.stroke(); x.restore(); dot(x, cc, 2.6 * u, '#c4ff3e'); };
    const drawLeg = s => { const [a, b, cc, tt] = leg(s); limb(J[a], J[b], 20); limb(J[b], J[cc], 17); pad(J[b], J[a], J[cc], 10); line(x, J[cc], J[tt], 17 * u, '#c4ff3e'); line(x, [J[cc][0], J[cc][1] + 5 * u], [J[tt][0], J[tt][1] + 5 * u], 4 * u, '#ffffff', 0.85); dot(x, J[cc], 5 * u, '#3ef2ff'); };
    const drawArm = s => { const [a, b, w] = arm(s); limb(J[a], J[b], 16); limb(J[b], J[w], 14); pad(J[b], J[a], J[w], 8); dot(x, J[a], 11 * u, '#18214a'); ring(x, J[a], 11 * u, '#3ef2ff', 3 * u); dot(x, J[w], 9.5 * u, '#e9f0ff'); ring(x, J[w], 9.5 * u, '#3ef2ff', 2 * u); dot(x, J[w], 3 * u, '#3ef2ff'); };
    farTone(x, () => { drawLeg(F.far); drawArm(F.far); });
    drawLeg(F.near);
    x.save(); x.shadowColor = '#3ef2ff'; x.shadowBlur = 8 * u; quad(x, J, 4 * u, '#1a2352', '#3ef2ff', 3.5 * u); x.restore();
    // chest: emblem and collar on the front, back plate with two glowing vents and a spine light on the back
    const em = onTorso(F, J, 0.42, 0, 16);
    if (em.vis > 0.05) {
      x.save(); x.globalAlpha = clamp01(em.vis * 1.6); x.translate(em.p[0], em.p[1]); x.rotate(F.roll); x.scale(Math.max(0.15, em.sq), 1);
      x.setLineDash([1 * u, 7 * u]); x.strokeStyle = '#ff3ea5'; x.lineWidth = 4 * u; x.lineCap = 'round'; x.beginPath(); x.moveTo(-16 * u, 10 * u); x.quadraticCurveTo(0, -18 * u, 16 * u, 10 * u); x.stroke(); x.setLineDash([]);
      dot(x, [0, -5 * u], 6 * u, '#3ef2ff'); dot(x, [0, -5 * u], 2 * u, '#e9f0ff');
      x.strokeStyle = '#3ef2ff'; x.lineWidth = 3 * u; x.beginPath(); x.moveTo(-14 * u, -36 * u); x.quadraticCurveTo(0, -24 * u, 14 * u, -36 * u); x.stroke(); x.restore();
    }
    const bk = onTorso(F, J, 0.45, Math.PI, 16);
    if (bk.vis > 0.05) {
      x.save(); x.globalAlpha = clamp01(bk.vis * 1.6); x.translate(bk.p[0], bk.p[1]); x.rotate(F.roll); x.scale(Math.max(0.15, bk.sq), 1);
      x.fillStyle = '#111836'; x.strokeStyle = '#3ef2ff'; x.lineWidth = 2 * u; x.beginPath(); x.roundRect(-22 * u, -38 * u, 44 * u, 60 * u, 10 * u); x.fill(); x.stroke();
      x.save(); x.shadowColor = '#3ef2ff'; x.shadowBlur = 10 * u; for (const vx of [-11, 11]) { x.fillStyle = '#3ef2ff'; x.beginPath(); x.roundRect((vx - 5) * u, -28 * u, 10 * u, 22 * u, 5 * u); x.fill(); } x.restore();
      x.setLineDash([2 * u, 6 * u]); x.lineDashOffset = -t * 60 * u; line(x, [0, 0], [0, 20 * u], 3 * u, '#ff3ea5'); x.restore();
    }
    line(x, mid(J.hipL, J.hipR, -0.05), mid(J.hipL, J.hipR, 1.05), 5 * u, '#c4ff3e');
    line(x, J.neck, h, 11 * u, '#18214a'); line(x, J.neck, h, 2 * u, '#3ef2ff', 0.7);
    // trailing headband ends: they lag behind the head's movement and settle when it stops
    if (st.hv) { const vx = Math.max(-40 * u, Math.min(40 * u, st.hv[0] * 2.2)), vy = Math.max(-40 * u, Math.min(40 * u, st.hv[1] * 2.2)), back = on(F, Math.PI, 30 * u);
      const b0 = [h[0] + back.x * Math.cos(F.roll), h[1] - 26 * u];
      for (const [k, wd] of [[1, 4], [0.7, 3]]) { const e = [b0[0] - vx * k - Math.sin(F.yaw) * 10 * u * k, b0[1] - vy * k + 16 * u * k]; x.save(); x.strokeStyle = '#ff3ea5'; x.lineCap = 'round'; x.lineWidth = wd * u; x.globalAlpha = 0.9; x.beginPath(); x.moveTo(b0[0], b0[1]); x.quadraticCurveTo((b0[0] + e[0]) / 2 - vx * 0.3, (b0[1] + e[1]) / 2, e[0], e[1]); x.stroke(); x.restore(); } }
    const FH = st.headYaw != null ? {...F, yaw: st.headYaw} : F; // the head turns on its own, a little ahead of or behind the body
    inHead(x, F, h, () => {
      const R = 37 * u, pads = [Math.PI / 2, -Math.PI / 2].map(a => ({a, o: on(FH, a, R * 1.08)}));
      const drawPad = p => { x.fillStyle = '#ff3ea5'; const w = 10 * u * Math.max(0.35, p.o.sq) + 6 * u * (1 - p.o.sq); x.beginPath(); x.roundRect(p.o.x - w / 2, -12 * u, w, 24 * u, 4 * u); x.fill(); if (p.o.vis > 0) dot(x, [p.o.x, 0], 2.4 * u, '#3ef2ff'); };
      for (const p of pads) if (p.o.vis <= 0) drawPad(p); // pads on the far side, behind the head
      // headband over the top, from pad to pad
      x.strokeStyle = '#ff3ea5'; x.lineWidth = 5 * u; x.lineCap = 'round'; x.beginPath(); x.moveTo(pads[0].o.x, -6 * u); x.quadraticCurveTo((pads[0].o.x + pads[1].o.x) / 2, -66 * u, pads[1].o.x, -6 * u); x.stroke();
      dot(x, [0, 0], R, '#080b14'); x.save(); x.shadowColor = '#3ef2ff'; x.shadowBlur = 8 * u; ring(x, [0, 0], R, '#3ef2ff', 6 * u); x.restore();
      const L = on(FH, 0, R * 0.62);
      if (L.vis > -0.2) { // the lens, round from the front, a thin oval at the front edge from the side
        x.save(); x.globalAlpha *= clamp01((L.vis + 0.2) * 3); x.translate(L.x, 0); x.scale(Math.max(0.12, L.sq), 1);
        if (L.sq > 0.45) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(x, [Math.cos(a) * 29 * u, Math.sin(a) * 29 * u], [Math.cos(a) * 32 * u, Math.sin(a) * 32 * u], 1.6 * u, '#3ef2ff', 0.7); }
        const lg = x.createRadialGradient(-10 * u, -9 * u, 0, 0, 0, 25 * u); lg.addColorStop(0, '#b8fbff'); lg.addColorStop(0.45, '#3ef2ff'); lg.addColorStop(1, '#0a7f9a');
        dot(x, [0, 0], 25 * u, lg);
        const spin = t * 0.6; x.fillStyle = 'rgba(11,95,117,.55)';
        for (let i = 0; i < 6; i++) { const a0 = spin + i * Math.PI / 3 + 0.2, a1 = a0 + 0.87; x.beginPath(); x.moveTo(Math.cos(a0) * 10 * u, Math.sin(a0) * 10 * u); x.lineTo(Math.cos(a0) * 24 * u, Math.sin(a0) * 24 * u); x.lineTo(Math.cos(a1) * 24 * u, Math.sin(a1) * 24 * u); x.closePath(); x.fill(); }
        dot(x, [0, 0], 9 * u, '#062a35'); dot(x, [-8 * u, -9 * u], 4.5 * u, '#ffffff', 0.95); dot(x, [9 * u, 8 * u], 2 * u, '#ffffff', 0.7);
        x.restore();
      }
      const B = on(FH, Math.PI, R * 0.55);
      if (B.vis > 0) { // back of the head: shell with vents and a status light
        x.save(); x.globalAlpha = clamp01(B.vis * 3); x.translate(B.x, 0); x.scale(Math.max(0.12, B.sq), 1);
        for (const vy of [-12, -2, 8]) line(x, [-14 * u, vy * u], [14 * u, vy * u], 3.5 * u, '#3ef2ff', 0.55);
        x.save(); x.shadowColor = '#c4ff3e'; x.shadowBlur = 8 * u; dot(x, [0, 20 * u], 3.5 * u, '#c4ff3e'); x.restore(); x.restore();
      }
      for (const p of pads) if (p.o.vis > 0) drawPad(p);
    });
    drawArm(F.near);
  }

  // ---------- Swing Swoosh ----------
  const CHARS = {hoptic: {name: 'Hoptic', draw: drawHoptic}};
  // st: {t, yaw, near ('L'|'R'), floorY, ghosts: [J...], paths: {wrL: [[x,y]...]}, landing, grounded, airborne, vx, est, W}
  function drawFigure(x, J, view, st) {
    x.save();
    if (view === 'skeleton') drawSkeletonFig(x, J, st);
    else if (CHARS[view]) CHARS[view].draw(x, J, st);
    x.restore();
  }
  root.HopChars = {drawStage, drawFigure, CHARS, torsoLen};
})(self);
