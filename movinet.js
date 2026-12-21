/* AirAction: a general video-recognition model (MoViNet-A0, trained on 600 everyday actions from Kinetics-600).
   It looks at 16 small frames spread over about 3 seconds and says what kind of activity it sees.
   Used for: sport detection, finding where the action is (for trimming) and a second opinion on the physics.
   It does not give exact takeoff or landing frames and does not know parkour moves by name. */
(function (root) {
  const SIZE = 172, T = 16;
  const GROUPS = {
    parkour: ['parkour', 'swinging on something', 'pull ups', 'hurdling'],
    tricking: ['backflip (human)', 'somersaulting', 'cartwheeling', 'capoeira', 'breakdancing', 'high kick', 'side kick', 'drop kicking', 'gymnastics tumbling', 'standing on hands', 'head stand'],
    trampoline: ['bouncing on trampoline'],
    climbing: ['rock climbing', 'ice climbing', 'climbing a rope', 'climbing tree', 'climbing ladder']
  };
  // Anything with a jump, flip or airborne moment: used for the action bar and the second opinion
  const JUMPY = [].concat(GROUPS.parkour, GROUPS.tricking, GROUPS.trampoline, ['high jump', 'long jump', 'triple jump', 'pole vault', 'jumping into pool', 'jumping jacks', 'jumping bicycle', 'skateboarding', 'ski jumping', 'base jumping', 'bungee jumping', 'jumpstyle dancing', 'riding scooter']);
  // Only movement and sport actions count. The model knows 600 everyday actions (cooking, sledgehammer…); those are
  // never shown and are left out before the percentages, so a parkour line is not "11% sledgehammer".
  const MOVES = ['abseiling', 'backflip (human)', 'base jumping', 'bouncing on bouncy castle', 'bouncing on trampoline', 'breakdancing', 'capoeira', 'cartwheeling',
    'climbing a rope', 'climbing ladder', 'climbing tree', 'diving cliff', 'drop kicking', 'gymnastics tumbling', 'head stand', 'high jump', 'high kick', 'hurdling',
    'ice climbing', 'jogging', 'jumping into pool', 'jumping jacks', 'long jump', 'lunge', 'mountain climber (exercise)', 'parkour', 'pole vault', 'pull ups', 'push up',
    'rock climbing', 'running on treadmill', 'side kick', 'skateboarding', 'ski jumping', 'skipping rope', 'somersaulting', 'springboard diving', 'squat',
    'standing on hands', 'stretching arm', 'stretching leg', 'swinging on something', 'tai chi', 'tightrope walking', 'triple jump', 'yoga'];
  let ALLOW = null;
  // relevant share of a probability vector: q = renormalised over movement actions, mass = how much was movement at all
  function rel(p) { let m = 0; for (const i of ALLOW) m += p[i]; const q = new Float32Array(p.length); if (m > 0) for (const i of ALLOW) q[i] = p[i] / m; return {q, mass: m}; }
  let worker = null, labels = null, GI = null, JI = null, ready = null, failed = null, nid = 0;
  const pend = new Map();

  function call(type, data) {
    return new Promise((res, rej) => {
      const id = ++nid; pend.set(id, {res, rej});
      worker.postMessage({id, type, data}, data ? [data.buffer] : []);
    });
  }
  function load() {
    if (ready) return ready;
    ready = (async () => {
      // the worker loads these by itself, so check their fingerprints here first (the browser refuses a changed file)
      const SRI = self.__SRI || {};
      await Promise.all(['movinet-worker.js', 'ort/ort.wasm.min.js', 'ort/ort-wasm-simd-threaded.js', 'movinet_a0.js'].map(f => fetch(f, {integrity: SRI[f]}).then(r => { if (!r.ok) throw new Error('missing ' + f); return r.arrayBuffer(); })))
        .catch(() => { throw new Error('A file of the video AI failed its safety check, so it was not started.'); });
      labels = (await (await fetch('movinet-labels.txt', {integrity: SRI['movinet-labels.txt']})).text()).trim().split('\n').map(s => s.trim());
      ALLOW = [...new Set([...MOVES, ...Object.values(GROUPS).flat(), ...JUMPY])].map(n => labels.indexOf(n)).filter(i => i >= 0);
      const ix = n => { const i = labels.indexOf(n); if (i < 0) throw new Error('label missing: ' + n); return i; };
      GI = {}; for (const k in GROUPS) GI[k] = GROUPS[k].map(ix);
      JI = [...new Set(JUMPY)].map(ix);
      worker = new Worker('movinet-worker.js');
      worker.postMessage({type: 'sri', data: self.__SRI || {}});
      worker.onmessage = e => { const p = pend.get(e.data.id); if (!p) return; pend.delete(e.data.id); e.data.ok ? p.res(e.data) : p.rej(new Error(e.data.error)); };
      worker.onerror = () => { for (const p of pend.values()) p.rej(new Error('The video AI stopped.')); pend.clear(); };
      await call('load');
    })();
    ready.catch(e => { failed = e; });
    return ready;
  }
  function softmax(l) { let m = -Infinity; for (const v of l) m = Math.max(m, v); const p = new Float32Array(l.length); let z = 0; for (let i = 0; i < l.length; i++) z += (p[i] = Math.exp(l[i] - m)); for (let i = 0; i < p.length; i++) p[i] /= z; return p; }
  // frames: 16 Uint8Array, RGB, 172×172, values 0..255
  async function classify(frames) {
    const P = SIZE * SIZE, d = new Float32Array(3 * T * P);
    for (let t = 0; t < T; t++) { const f = frames[t]; for (let ch = 0; ch < 3; ch++) { const o = (ch * T + t) * P; for (let p = 0; p < P; p++) d[o + p] = f[p * 3 + ch] / 255; } }
    return softmax((await call('run', d)).logits);
  }
  function groups(p) { const g = {}; for (const k in GI) g[k] = GI[k].reduce((s, i) => s + p[i], 0); g.jump = JI.reduce((s, i) => s + p[i], 0); return g; }
  function top(p, n = 3) { return Array.from(p, (v, i) => [labels[i], v]).sort((a, b) => b[1] - a[1]).slice(0, n); }
  function isJumpy(label) { return JUMPY.includes(label); }
  // Which sport pack fits best (null when unsure). Backflips and somersaults also happen in parkour,
  // so tricking needs clearly more weight than parkour.
  function suggestSport(g) {
    if (g.trampoline >= 0.3) return {sport: 'trampoline', score: g.trampoline};
    if (g.climbing >= 0.3) return {sport: 'climbing', score: g.climbing};
    if (g.tricking >= 0.3 && g.tricking > 2 * g.parkour) return {sport: 'tricking', score: g.tricking};
    if (g.parkour + g.tricking >= 0.25) return {sport: 'parkour', score: g.parkour + g.tricking};
    return {sport: null, score: 0};
  }
  const cache = new Map();
  // Slide 3.2 s windows (step 1.6 s) over frames lo..hi, using the small colour frames saved by the scan.
  async function analyseRange(scan, lo, hi, fps, onWindow) {
    await load();
    const W = Math.round(3.2 * fps), step = Math.round(1.6 * fps), n = hi - lo + 1, out = [];
    const starts = []; if (n <= W) starts.push(lo); else { for (let a = lo; a + W - 1 <= hi; a += step) starts.push(a); if (starts[starts.length - 1] + W - 1 < hi) starts.push(hi - W + 1); }
    const nearest = i => { const s = scan.aiStride; let k = Math.round(i / s) * s; while (k > 0 && !scan.aiFrames[k]) k -= s; return scan.aiFrames[k]; };
    for (const a of starts) {
      const b = Math.min(hi, a + W - 1), key = a + '-' + b;
      let w = cache.get(key);
      if (!w) {
        const fr = []; for (let t = 0; t < T; t++) fr.push(nearest(Math.round(a + (b - a) * t / (T - 1))));
        if (fr.some(f => !f)) continue;
        const p = await classify(fr);
        const r = rel(p); w = {a, b, probs: p, rel: r.q, mass: r.mass, groups: groups(r.q), top: top(r.q, 3)}; cache.set(key, w);
      }
      out.push(w); if (onWindow) onWindow(out.length / starts.length);
    }
    return out;
  }
  // Overlap-weighted average over the windows that touch frames a..b
  function summarise(windows, a, b) {
    if (!windows || !windows.length || !labels) return null;
    const mean = new Float32Array(labels.length); let wsum = 0, peak = 0;
    for (const w of windows) {
      const ov = Math.min(b, w.b) - Math.max(a, w.a) + 1; if (ov <= 0) continue;
      for (let i = 0; i < mean.length; i++) mean[i] += w.probs[i] * ov; wsum += ov; peak = Math.max(peak, w.groups.jump);
    }
    if (!wsum) return null;
    for (let i = 0; i < mean.length; i++) mean[i] /= wsum;
    const r = rel(mean), g = groups(r.q);
    // too little movement in the whole clip: no sport suggestion
    return {probs: mean, rel: r.q, mass: r.mass, groups: g, top: top(r.q, 3), suggest: r.mass >= 0.2 ? suggestSport(g) : {sport: null, score: 0}, peakJump: peak};
  }
  root.AirAction = {load, analyseRange, summarise, suggestSport, isJumpy, top, get failed() { return failed; }, get labels() { return labels; }, GROUPS};
})(self);
