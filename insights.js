// Hoptics insights: data beyond force, rotation and distance.
// Landing sound, flow and hesitation, rhythm, movement habits, the line map, and the sport packs
// (trampoline, tricking, climbing). Pure functions over the physics result; no tracking needed, so a
// sport switch or a new height recomputes instantly.
(function (root) {
  'use strict';
  const G = 9.81;
  const J = {nose: 0, lSh: 11, rSh: 12, lEl: 13, rEl: 14, lWr: 15, rWr: 16, lHip: 23, rHip: 24, lKn: 25, rKn: 26, lAn: 27, rAn: 28};
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = a => Math.hypot(a[0], a[1], a[2]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const fin = v => v.filter(Number.isFinite);
  const median = v => { const s = fin(v).sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
  const pct = (v, p) => { const s = fin(v).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))] : NaN; };
  const mean = v => { const s = fin(v); return s.length ? s.reduce((a, b) => a + b, 0) / s.length : NaN; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const angle = (a, b, c) => { const u = sub(a, b), w = sub(c, b), d = norm(u) * norm(w); return d ? Math.acos(clamp(dot(u, w) / d, -1, 1)) * 180 / Math.PI : NaN; };
  const smooth = (x, w) => { if (w < 1) return x.slice(); const o = new Array(x.length); for (let i = 0; i < x.length; i++) { let s = 0, c = 0; for (let k = Math.max(0, i - w); k <= Math.min(x.length - 1, i + w); k++) if (Number.isFinite(x[k])) { s += x[k]; c++; } o[i] = c ? s / c : NaN; } return o; };
  const runs = (flags) => { const r = []; let i = 0; while (i < flags.length) { if (!flags[i]) { i++; continue; } let j = i; while (j < flags.length && flags[j]) j++; r.push([i, j - 1]); i = j; } return r; };

  // ---------- shared pieces ----------
  function flightsOf(R, good) { return R.moves.filter(m => (!good || good(m)) && m.kind === 'flight' && m.duration >= 0.15); }
  function activeWindow(R) {
    const s = R.series, v = s.map(x => x.speed);
    let a = 0, b = s.length - 1;
    while (a < b && !(v[a] > 0.6)) a++;
    while (b > a && !(v[b] > 0.6)) b--;
    return [a, b];
  }
  const upY = p => { const u = sub(mid(p[J.lSh], p[J.rSh]), mid(p[J.lHip], p[J.rHip])); return u[1] / (norm(u) || 1); };
  // Whole turns of flip in a stretch (same idea as the engine: upside-down episodes + picture-plane unwrap)
  function turnsIn(R, a, b) {
    const S = R.series, P = R.P; let episodes = 0, inv = false, ang = 0, prev = null, dir = 0, gap = 0;
    for (let i = Math.max(0, a); i <= Math.min(S.length - 1, b); i++) {
      if (S[i].est) { gap++; continue; }
      const y = upY(P[i]); if (!inv && y < -0.3) { inv = true; episodes++; } else if (inv && y > 0.3) inv = false;
      const u = sub(mid(P[i][J.lSh], P[i][J.rSh]), mid(P[i][J.lHip], P[i][J.rHip])), an = Math.atan2(u[0], u[1]);
      if (prev !== null) { let d = an - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (gap && Math.abs(d) > Math.PI / 2 && dir && Math.sign(d) !== dir) d += dir * 2 * Math.PI; ang += d; if (Math.abs(ang) > 0.3) dir = Math.sign(ang); }
      prev = an; gap = 0;
    }
    return Math.max(episodes, Math.round(Math.abs(ang) / (2 * Math.PI) - 0.15));
  }
  const integ = (R, a, b, key) => { let s = 0; for (let i = a; i <= b; i++) s += R.series[i][key] || 0; return s / R.fs * 180 / Math.PI; };

  // ---------- A1 landing sound ----------
  // env: {t0, rate, db[]} in clip media seconds. Loudness above the clip's own background, so the phone's
  // microphone level matters less; still best compared in the same spot with the camera at the same distance.
  function landingSound(R, fl, env) {
    if (!env || !env.db || !env.db.length) return null;
    const db = env.db, floor = pct(db, 0.2), at = t => Math.round((t - env.t0) * env.rate);
    if (!Number.isFinite(floor) || floor < -95) return null;
    if (floor > -32) return {floor, hasAudio: true, noisy: true, landings: []}; // music or wind: landings drown
    const S = R.series, out = [];
    for (const m of fl) {
      if (!Number.isFinite(m.landingPeak) || m.landingWith !== 'feet') continue;
      const i = Math.min(S.length - 1, m.b + 1), tt = S[i].time, a = at(tt - 0.1);
      // onset = first loud bin (phones record sound slightly late, ~0.1 s); peak = loudest bin just after it
      let on = -1; for (let k = Math.max(0, a); k <= Math.min(db.length - 1, at(tt + 0.35)); k++) if (db[k] > floor + 20) { on = k; break; }
      if (on < 0) continue;
      let pk = -Infinity; for (let k = on; k <= Math.min(db.length - 1, on + Math.round(env.rate * 0.15)); k++) pk = Math.max(pk, db[k]);
      const pkAt = env.t0 + on / env.rate;
      const rise = pk - floor;
      out.push({i, t: tt, peakDb: pk, rise, offsetMs: (pkAt - tt) * 1000, score: Math.round(clamp(100 - (rise - 20) * 2, 0, 100))});
    }
    if (!out.length) return {floor, landings: [], hasAudio: true};
    const best = out.reduce((a, b) => (b.score > a.score ? b : a)), worst = out.reduce((a, b) => (b.score < a.score ? b : a));
    return {floor, hasAudio: true, landings: out, score: Math.round(mean(out.map(x => x.score))), best, worst, syncMs: median(out.map(x => x.offsetMs))};
  }
  // Short loud sounds (foot scrapes, slaps) in a stretch, for climbing's quiet feet
  function noiseEvents(env, t0, t1) {
    if (!env) return NaN;
    const db = env.db, base = smooth(db, Math.round(env.rate * 0.5)); let c = 0, last = -1e9;
    for (let k = 1; k < db.length - 1; k++) { const t = env.t0 + k / env.rate; if (t < t0 || t > t1) continue; if (db[k] > base[k] + 15 && db[k] >= db[k - 1] && db[k] >= db[k + 1] && t - last > 0.25) { c++; last = t; } }
    return c;
  }

  // ---------- A2 flow and hesitation ----------
  // After the parkour fluency study: smoothness = turning points of the jerk curve; hesitation = how much
  // centre-of-mass speed drops between moves. Lower is better for both.
  function flow(R, win) {
    const S = R.series, fs = R.fs, [a, b] = win || activeWindow(R);
    if (b - a < fs * 0.8) return null;
    const w = Math.max(1, Math.round(fs * 0.06));
    const v = smooth(S.map(x => x.hSpeed), w), com = [0, 1, 2].map(c => smooth(S.map(x => x.com[c]), w));
    const d = (x) => x.map((_, i) => i && i < x.length - 1 ? (x[i + 1] - x[i - 1]) * fs / 2 : 0);
    const acc = [0, 1, 2].map(c => smooth(d(d(com[c])), w)), jerk = acc.map(x => smooth(d(x), w));
    const jm = S.map((_, i) => Math.hypot(jerk[0][i], jerk[1][i], jerk[2][i]));
    const thr = Math.max(5, pct(jm.slice(a, b + 1), 0.5));
    let turns = 0; for (let i = a + 1; i < b; i++) if (jm[i] > thr && jm[i] >= jm[i - 1] && jm[i] > jm[i + 1]) turns++;
    const dur = (b - a) / fs, turnRate = turns / dur;
    // speed drops: each local max followed by its next local min
    const ext = []; for (let i = a + 1; i < b; i++) { if (v[i] >= v[i - 1] && v[i] > v[i + 1]) ext.push([i, 'max']); else if (v[i] <= v[i - 1] && v[i] < v[i + 1]) ext.push([i, 'min']); }
    const drops = [], pauses = [];
    for (let k = 0; k < ext.length - 1; k++) {
      if (ext[k][1] !== 'max') continue;
      const hi = v[ext[k][0]]; if (!(hi > 1)) continue;
      let lo = ext[k + 1][0]; for (let q = k + 1; q < ext.length && ext[q][1] === 'min'; q++) lo = ext[q][0];
      const frac = (hi - v[lo]) / hi; if (frac < 0.15) continue;
      if (!v.slice(lo, b + 1).some(x => x > 0.8 * hi && x > 0.8)) continue; // the stop that ends the line is not a hesitation
      drops.push(frac);
      // a real pause: slow for 0.3 s or more, then moving again (a stop at the very end is just the line ending)
      let s0 = lo, s1 = lo; while (s0 > a && v[s0 - 1] < 0.6 * hi) s0--; while (s1 < b && v[s1 + 1] < 0.6 * hi) s1++;
      if ((s1 - s0) / fs >= 0.3 && frac > 0.4 && !pauses.some(p => Math.abs(p.i - lo) < fs * 0.3)) pauses.push({i: lo, t: S[lo].time, dur: (s1 - s0) / fs, drop: frac});
    }
    const moves = R.moves.filter(m => m.kind === 'flight' && m.duration >= 0.15).length + R.moves.filter(m => m.kind === 'swing').length;
    if (moves < 2 && dur < 4) return {short: true, dur};
    const hes = drops.length ? mean(drops) : 0;
    const score = Math.round(clamp(100 - 70 * hes - 4 * Math.max(0, turnRate - 3) - 6 * pauses.length / Math.max(1, dur / 5), 0, 100));
    return {score, hesitation: hes, turnRate, pauses, kept: 1 - hes, dur};
  }

  // ---------- A3 rhythm and tempo ----------
  function rhythm(R, fl) {
    const S = R.series, strip = [];
    for (const m of R.moves) strip.push({t0: S[m.a].time, t1: S[m.b].time + 1 / R.fs, kind: m.kind === 'flight' ? 'air' : m.kind === 'swing' ? 'swing' : m.kind === 'hands' || m.kind === 'mixed' ? 'hands' : 'ground'});
    if (fl.length < 2) return {strip, beats: fl.length};
    const ints = [], gaps = [];
    for (let k = 1; k < fl.length; k++) { ints.push(fl[k].t0 - fl[k - 1].t0); const g = fl[k].t0 - fl[k - 1].t1; if (g > 0 && g < 1.5) gaps.push(g); }
    const mi = median(ints), cv = ints.length > 1 ? Math.sqrt(mean(ints.map(x => (x - mean(ints)) ** 2))) / mean(ints) : NaN;
    return {strip, beats: fl.length, bpm: 60 / mi, interval: mi, steadiness: Number.isFinite(cv) ? Math.round(clamp(100 * (1 - cv), 0, 100)) : NaN,
      contact: median(gaps), rebounds: gaps.filter(g => g < 0.25).length, gaps: gaps.length};
  }

  // ---------- B2 movement habits ----------
  function habits(R, fl) {
    const S = R.series, fs = R.fs, h = {takeoff: [], landing: [], twist: [], flip: []};
    const has = (i, k) => S[i] && S[i].contacts.includes(k);
    for (const m of fl) {
      // takeoff foot: the foot that leaves the ground last
      let lL = -1, lR = -1; for (let i = m.a - 1; i >= Math.max(0, m.a - Math.round(fs * 0.25)); i--) { if (lL < 0 && has(i, 'lFoot')) lL = i; if (lR < 0 && has(i, 'rFoot')) lR = i; }
      if (lL >= 0 || lR >= 0) h.takeoff.push(lL >= 0 && lR >= 0 && Math.abs(lL - lR) <= Math.max(1, fs * 0.03) ? 'both' : lL > lR ? 'left' : 'right');
      if (m.landingWith === 'feet') {
        let fL = -1, fR = -1; for (let i = m.b + 1; i <= Math.min(S.length - 1, m.b + Math.round(fs * 0.3)); i++) { if (fL < 0 && has(i, 'lFoot')) fL = i; if (fR < 0 && has(i, 'rFoot')) fR = i; }
        if (fL >= 0 || fR >= 0) h.landing.push(fL >= 0 && fR >= 0 && Math.abs(fL - fR) <= Math.max(1, fs * 0.03) ? 'both' : fL >= 0 && (fR < 0 || fL < fR) ? 'left' : 'right');
      }
      if (Math.abs(m.totalTwist) > 150 && !m.twistUnsure) h.twist.push(m.totalTwist > 0 ? 'left' : 'right');
      if (m.flipTurns && !m.flipFromHint) h.flip.push(m.totalFlip > 0 ? 'back' : 'front');
    }
    return h;
  }

  // ---------- B3 route map and line fingerprint ----------
  // Side view of the line along its main direction of travel; flights, swings and landings marked.
  function route(R, fl) {
    const S = R.series, xs = S.map(x => x.com[0]), zs = S.map(x => x.com[2]);
    const mx = mean(xs), mz = mean(zs); let sxx = 0, szz = 0, sxz = 0;
    for (let i = 0; i < S.length; i++) { const dx = xs[i] - mx, dz = zs[i] - mz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
    const th = 0.5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(th), uz = Math.sin(th);
    let along = S.map((_, i) => (xs[i] - mx) * ux + (zs[i] - mz) * uz);
    if (along[along.length - 1] < along[0]) along = along.map(v => -v);
    const a0 = Math.min(...along), y0 = Math.min(...S.map(x => x.com[1]));
    const pts = S.map((x, i) => ({x: along[i] - a0, y: x.com[1] - y0, phase: x.phase, est: x.est}));
    const marks = [];
    for (const m of fl) {
      const mm = Math.round((m.a + m.b) / 2), top = S.slice(m.a, m.b + 1).reduce((q, x, k) => (x.com[1] > S[q].com[1] ? m.a + k : q), m.a);
      marks.push({i: top, kind: 'flight', label: `${m.duration.toFixed(2)} s`, sub: Number.isFinite(m.feetDrop) && m.feetDrop > 0.3 ? `↓ ${m.feetDrop.toFixed(1)} m` : Number.isFinite(m.feetDistance) && m.feetDistance > 0.4 ? `→ ${m.feetDistance.toFixed(1)} m` : '', mid: mm});
      if (Number.isFinite(m.landingPeak)) marks.push({i: Math.min(S.length - 1, m.b + 1), kind: 'landing', label: `${m.landingPeak.toFixed(1)} BW`});
    }
    const span = Math.max(...pts.map(p => p.x)), rise = Math.max(...pts.map(p => p.y));
    return {pts, marks, span, rise};
  }

  // ---------- sport pack: trampoline ----------
  // Bounces from physics: free fall = contact force near zero. The bed moves the feet, so foot stillness
  // (the parkour contact rule) does not work on a trampoline.
  function shapeAt(R, a, b) {
    let best = -1, bt = Infinity; for (let i = a; i <= b; i++) if (!R.series[i].est && R.series[i].tuck < bt) { bt = R.series[i].tuck; best = i; }
    if (best < 0) return {shape: '/', name: 'straight'};
    const p = R.P[best], kn = (angle(p[J.lHip], p[J.lKn], p[J.lAn]) + angle(p[J.rHip], p[J.rKn], p[J.rAn])) / 2;
    const hip = (angle(p[J.lSh], p[J.lHip], p[J.lKn]) + angle(p[J.rSh], p[J.rHip], p[J.rKn])) / 2;
    if (kn < 115) return {shape: 'o', name: 'tuck', kn, hip};
    if (hip < 115) return {shape: '<', name: 'pike', kn, hip};
    return {shape: '/', name: 'straight', kn, hip};
  }
  function trampoline(R) {
    const S = R.series, fs = R.fs;
    // flights the engine found, plus free-fall stretches it missed (bed contact force is several body weights,
    // so a contact force under 0.65 BW for a third of a second is clearly in the air)
    const iv = R.moves.filter(m => m.kind === 'flight' && m.duration >= 0.3).map(m => [m.a, m.b]);
    for (const [a, b] of runs(S.map(x => x.forceS < 0.65))) if ((b - a + 1) / fs >= 0.35 && !iv.some(([c, d]) => a <= d && b >= c)) iv.push([a, b]);
    iv.sort((x, y) => x[0] - y[0]);
    const bounces = iv.map(([a, b]) => {
      const T = (b - a + 1) / fs, turns = turnsIn(R, a - 1, b + 1);
      const tw = integ(R, a, b, 'twist'), inverted = turns > 0;
      const halfTw = Math.abs(tw) >= 150 && !(inverted && Math.abs(tw) > 0.8 * turns * 360) ? Math.round(Math.abs(tw) / 180) : 0;
      const sh = shapeAt(R, a, b), q = turns * 4;
      let dd = 0.1 * q + 0.1 * halfTw + 0.1 * turns; if (turns === 1 && !halfTw && sh.shape !== 'o') dd += 0.1;
      const fig = turns ? `${q}${turns > 1 ? '0'.repeat(turns - 1) : ''}${halfTw}${sh.shape}` : halfTw ? `0${halfTw}` : '';
      const dirW = integ(R, a, b, 'flip') > 0 ? 'Back' : 'Front';
      const name = turns ? `${dirW} ${turns > 1 ? (turns === 2 ? 'Double' : turns + '×') + ' ' : ''}somersault${halfTw ? ` with ${halfTw / 2} twist${halfTw > 2 ? 's' : ''}` : ''}, ${sh.name}` : halfTw ? `${halfTw * 180}° twist jump` : `${sh.name === 'straight' ? 'Straight' : sh.name[0].toUpperCase() + sh.name.slice(1)} jump`;
      const land = S[Math.min(S.length - 1, b + 1)].com;
      return {a, b, t: S[a].time, tof: T, height: G * T * T / 8, turns, halfTw, shape: sh.name, fig, name, dd: Math.round(dd * 10) / 10, land};
    });
    if (!bounces.length) return {bounces: []};
    const c = bounces[0].land;
    for (const x of bounces) x.drift = Math.hypot(x.land[0] - c[0], x.land[2] - c[2]);
    const skills = bounces.filter(x => x.turns || x.halfTw);
    const hs = bounces.map(x => x.height), cv = hs.length > 2 ? Math.sqrt(mean(hs.map(h => (h - mean(hs)) ** 2))) / mean(hs) : NaN;
    return {bounces, tof: bounces.reduce((q, x) => q + x.tof, 0), maxHeight: Math.max(...hs), avgHeight: mean(hs), steadiness: Number.isFinite(cv) ? Math.round(clamp(100 * (1 - 2 * cv), 0, 100)) : NaN,
      dd: Math.round(skills.reduce((q, x) => q + x.dd, 0) * 10) / 10, skills: skills.length, maxDrift: Math.max(...bounces.map(x => x.drift)), avgDrift: mean(bounces.map(x => x.drift))};
  }

  // ---------- sport pack: tricking ----------
  function tricking(R, fl) {
    const S = R.series, fs = R.fs;
    const tricks = fl.filter(m => m.duration >= 0.25).map(m => {
      const turns = m.flipTurns || turnsIn(R, m.a - 1, m.b + 1);
      const twD = Math.abs(integ(R, m.a, m.b, 'twist')), sideD = Math.abs(integ(R, m.a, m.b, 'side')), flipD = Math.abs(integ(R, m.a, m.b, 'flip'));
      const twistOk = !(turns && twD > 0.8 * Math.max(360, flipD));
      const tw = twistOk ? twD / 360 : 0;
      const w = S.slice(Math.max(0, m.a - Math.round(fs * 0.3)), m.b + 1).filter(x => !x.est && x.limbs);
      const kick = pct(w.map(x => Math.max(x.limbs.lFootRel, x.limbs.rFootRel)), 0.95);
      let name;
      if (turns >= 1 && sideD > 1.2 * flipD && tw < 0.5) name = turns > 1 ? 'Double aerial' : 'Aerial / side flip';
      else if (turns >= 1 && tw >= 0.75) name = sideD > 0.6 * flipD ? 'Cork' : (Math.round(tw) >= 2 ? 'Double full' : 'Full');
      else if (turns >= 1) name = turns > 1 ? 'Double flip' : m.flipFromHint ? 'Flip' : (m.totalFlip > 0 ? 'Back flip' : 'Front flip'); // direction unknown when the turn was hidden
      else if (tw >= 1.75) name = '720 kick';
      else if (tw >= 1.25) name = kick > 6 ? '540 kick' : '540';
      else if (tw >= 0.75) name = kick > 6 ? 'Tornado / 360 kick' : '360 spin';
      else name = kick > 7 ? 'Jump kick' : 'Jump';
      // landing: one foot or two, and steps taken to stay up
      const after = S.slice(m.b + 1, Math.min(S.length, m.b + 1 + Math.round(fs * 0.9)));
      let steps = 0; for (const k of ['lFoot', 'rFoot']) { let on = false; for (const x of after) { const c = x.contacts.includes(k); if (c && !on) steps++; on = c; } }
      const oneFoot = Number.isFinite(m.touchdownGapMs) ? m.touchdownGapMs > 120 : false;
      return {i: m.a, t: S[m.a].time, end: m.b, name, turns, twists: Math.round(tw * 2) / 2, kick, air: m.duration, height: m.jumpHeight ?? m.rise, oneFoot, clean: steps <= 2, landing: m.landingPeak, guessTwist: !twistOk};
    });
    const combos = []; let cur = [];
    for (let k = 0; k < tricks.length; k++) { if (cur.length && S[tricks[k].i].time - S[tricks[k - 1].end].time > 0.8) { combos.push(cur); cur = []; } cur.push(tricks[k]); }
    if (cur.length) combos.push(cur);
    const longest = combos.reduce((a, c) => (c.length > a.length ? c : a), []);
    return {tricks, combos: combos.length, longestCombo: longest.length, comboNames: longest.map(x => x.name), topKick: fin(tricks.map(x => x.kick)).length ? Math.max(...fin(tricks.map(x => x.kick))) : NaN, clean: tricks.filter(x => x.clean).length};
  }

  // ---------- sport pack: climbing ----------
  function climbing(R, env, fl) {
    const S = R.series, P = R.P, fs = R.fs, n = S.length, w = Math.max(1, Math.round(fs * 0.15));
    const com = [0, 1, 2].map(c => smooth(S.map(x => x.com[c]), w));
    const sp = S.map((_, i) => i ? Math.hypot(com[0][i] - com[0][i - 1], com[1][i] - com[1][i - 1], com[2][i] - com[2][i - 1]) * fs : 0);
    const spS = smooth(sp, w), hands = S.map(x => x.limbs ? Math.max(x.limbs.lHand, x.limbs.rHand) : NaN);
    const state = S.map((x, i) => spS[i] > 0.15 ? 'moving' : hands[i] > 0.6 ? 'reaching' : 'resting');
    for (const m of fl) for (let i = m.a; i <= m.b; i++) state[i] = 'dyno';
    const share = k => state.filter(s => s === k).length / n;
    const y0 = median(com[1].slice(0, Math.max(3, Math.round(fs * 0.5)))), top = pct(com[1], 0.98), height = top - y0;
    const moveT = state.filter(s => s === 'moving' || s === 'dyno').length / fs;
    // hand moves and foot placements = contacts that start
    const starts = k => { let c = 0, on = false; for (const x of S) { const v = x.contacts.includes(k); if (v && !on) c++; on = v; } return c; };
    const handMoves = starts('lHand') + starts('rHand'), footMoves = starts('lFoot') + starts('rFoot');
    // straight arms while holding: elbow over 150° with the hand above the shoulder
    let hold = 0, straight = 0, hipWall = [];
    for (let i = 0; i < n; i++) {
      if (S[i].est) continue; const p = P[i];
      for (const [sh, el, wr, k] of [[J.lSh, J.lEl, J.lWr, 'lHand'], [J.rSh, J.rEl, J.rWr, 'rHand']]) {
        if (!(S[i].contacts.includes(k) || p[wr][1] > p[sh][1])) continue;
        hold++; if (angle(p[sh], p[el], p[wr]) > 150) straight++;
      }
      // wall plane from the hands in contact (camera facing the wall: depth = distance from the wall)
      const hz = []; if (S[i].contacts.includes('lHand')) hz.push(p[J.lWr][2]); if (S[i].contacts.includes('rHand')) hz.push(p[J.rWr][2]);
      if (hz.length) hipWall.push(Math.abs(mid(p[J.lHip], p[J.rHip])[2] - mean(hz)));
    }
    const rests = runs(state.map(s => s === 'resting')).map(([a, b]) => (b - a + 1) / fs).filter(d => d >= 1.5);
    const fluency = flow(R, [0, n - 1]);
    let falls = 0; for (const m of fl) if (Number.isFinite(m.feetDrop) ? m.feetDrop > 1 : m.drop > 1) falls++;
    return {state, height, time: (n - 1) / fs, moveTime: moveT, vSpeed: moveT > 1 ? height / moveT * 60 : NaN,
      moving: share('moving'), reaching: share('reaching'), resting: share('resting'), handMoves, footMoves,
      footPerMeter: height > 0.5 ? footMoves / height : NaN, straightArms: hold ? straight / hold : NaN, hipWall: median(hipWall),
      rests: rests.length, longestRest: rests.length ? Math.max(...rests) : 0, smoothness: fluency && fluency.turnRate,
      dynos: fl.filter(m => !(Number.isFinite(m.feetDrop) && m.feetDrop > 1)).map(m => ({t: S[m.a].time, air: m.duration, speed: m.takeoffSpeed, catchBW: m.landingPeak})), falls,
      footNoise: env ? noiseEvents(env, S[0].time, S[n - 1].time) : NaN};
  }

  // Which extra cards a clip gets is read from the movement itself, never guessed from the picture:
  // - flips and spins: only turns that were really measured (a whole flip, or a whole spin seen clearly)
  // - bounces: four or more high flights in a row from the same spot, with short ground contact
  // - climbing: hands holding on for at least half the clip, going up, hardly any flying
  function spins(R, fl) {
    const T = tricking(R, fl), k = T.tricks.filter(x => x.turns >= 1 || (x.twists >= 1 && !x.guessTwist)); if (!k.length) return null;
    const S = R.series, runs2 = []; let cur = []; for (const x of k) { if (cur.length && S[x.i].time - S[cur[cur.length - 1].end].time > 0.8) { runs2.push(cur); cur = []; } cur.push(x); } runs2.push(cur);
    const best = runs2.reduce((a, c) => (c.length > a.length ? c : a), []);
    return {tricks: k, combos: runs2.length, longestCombo: best.length, comboNames: best.map(x => x.name), topKick: NaN, clean: k.filter(x => x.clean).length};
  }
  function isBouncing(R, T) {
    const b = T.bounces; if (b.length < 4) return false;
    const gaps = b.slice(1).map((x, i) => R.series[x.a].time - R.series[b[i].b].time);
    return median(b.map(x => x.tof)) >= 0.75 && median(gaps) < 0.45 && Math.max(...gaps) < 1 && T.maxDrift < 2.5;
  }
  function isClimbing(R, fl) {
    const S = R.series, t = S[S.length - 1].time - S[0].time; if (t < 5) return false;
    const hold = S.filter(x => x.contacts.includes('lHand') || x.contacts.includes('rHand')).length / S.length, air = fl.reduce((q, m) => q + m.duration, 0) / t, ys = S.map(x => x.com[1]);
    return hold >= 0.5 && air < 0.2 && pct(ys, 0.98) - pct(ys, 0.02) > 1 && !R.moves.some(m => m.kind === 'swing' && m.duration > 0.5);
  }
  function compute(R, opt = {}) {
    const fl = flightsOf(R, opt.good), out = {flow: flow(R), rhythm: rhythm(R, fl), habits: habits(R, fl), route: route(R, fl), sound: landingSound(R, fl, opt.audio)};
    try { const T = trampoline(R); if (isBouncing(R, T)) out.trampoline = T; else { const k = spins(R, fl); if (k) out.tricking = k; } if (isClimbing(R, fl)) out.climbing = climbing(R, opt.audio, fl); } catch (e) { /* extra cards are optional */ }
    return out;
  }

  const api = {compute, flow, rhythm, habits, route, landingSound, trampoline, tricking, climbing, turnsIn, _smooth: smooth};
  if (typeof module !== 'undefined') module.exports = api; else root.AirInsights = api;
})(typeof self !== 'undefined' ? self : this);
