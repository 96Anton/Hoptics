// Hoptics main app script (moved out of index.html so the page can paint first)
{
const $ = id => document.getElementById(id);
const START_LINK = /^#b=/.test(location.hash); // opened from a battle link (the hash is cleared later)
// Every program file must have loaded; a missing one means it failed its fingerprint check (or did not arrive)
{ const need = {AirVideo: 'video.js'}; // the jump modules load on their own, below (jumpReady)
  const bad = Object.keys(need).filter(k => !self[k]).map(k => need[k]);
  if (bad.length) { const b = document.createElement('div'); b.setAttribute('role', 'alert'); b.style.cssText = 'position:fixed;inset:0 0 auto 0;z-index:99;background:#3a0d18;color:#fff;padding:14px;font:16px sans-serif';
    b.textContent = `Hoptics stopped: ${bad.join(', ')} failed the safety check (the file does not match the tested version) or did not load. Reload the page; if it keeps happening, the app has been changed and should not be used.`; document.body.prepend(b); throw new Error('files failed: ' + bad.join(', ')); } }
const SRI = self.__SRI = /*SRI*/{"witness.js":"sha384-Q5iAQ3r0ur+x16JRClPufv82q9iaOCfm9fGa18Qb73as3vcfLSvtrhBltoWluBBB","sig.js":"sha384-duDt3wXs0f6lJjYGw3Z+9lZ6HfQzG979+HgAcZznrXpbELod9qnLmH+U5Z268N1N","lab.js":"sha384-pfPGLA1TySMb4nY2CUMEIVjdJ1fYJ5xgg37tpMMtg5D/qwss8lO0vS6bfDJy04Ro","stage3d.js":"sha384-9KLUgwV1HaUi+Ft4jEV1trZ2OVTnHJSLiWUMFwhD+oHHCEG/hCs6ESbFbNeusrMn","moves.js":"sha384-9xf+hkYC4563IXyrSfy4/7UpQjCCmdLEXOPRrWkNJFry2S27jqGTuY5rzTJwT8S6","lib/three.min.js":"sha384-dmE0ocq0txMeQMpWspwZ7ZNDVPnRehWsEvxMU8p2m02e3t6sVO8GquDhyFAiY6j8","extras.js":"sha384-FU41ySyWokv4A18NQReSCPF40wtm+nJu3tHkK02IGh9z9whpxzVZGBKx+q6bsKSO","rangework.js":"sha384-MGd3a9j76BeAkQ1l4hzY5r8jEs1nxGbqEjfho4viOpy/T0Oi0QXWWYL9mo6OXxET","photo.js":"sha384-VPbqIVpL/FyFt3PxQX3ve1/DtRPJVuhzzAjKZYKT8h3RO+bHaoT8pWBY/d55cR1Y","lift.js":"sha384-8HlodA4DBiTgepwhso4rJk6mZj67xDQ7tVO/mLr7MNP9r6xNObbAC93ef4AhA7HM","engine.js":"sha384-2bOelTnkf3yhdGt/u/en130wtWxRZzoPOXu7FXShO1hSoDE6IkJWJ0yMsSVsmK9G","engine3d.js":"sha384-t3CzDmyE+Wp5jLmXuC0bB01BVrfkBTonmEt+bxtiwto1SOhxOaiigmYZtyYCdgQ5","video.js":"sha384-XdJqd8yKyBJ6rW7xRPQSE/BB3nK4YSdBko/5wOPExc25RrKBj6+dg2GZv7him4vV","scene.js":"sha384-F6U8z2adnPE2UuvZEogC2tDvJOjPhvP5DHz28gCtfUH8gA+ANOUgx9TPL9SijQhT","tracker.js":"sha384-SRbdgHFhWgtq7p7LRGWK+pd+p4X/or3BFZooLfAkOBX1+YMCTw+f/nekDFUe+W2g","consistency.js":"sha384-egsyfi324RPc7oJC2xi3e51gY5mVMf8xEu1Vu0sw9+VqjDGv4YAR/gk9rUb5mEBp","insights.js":"sha384-W+uzHBKbTgMGxCvX90wAQjrytwFww7j/zS//TRHRDPiFWe+Md8fULXrsBU2rpSAG","posework.js":"sha384-8HuiaGqc1Ajwi0t7MBitzzxv6/AJFXfdAKGpnaOrTtftlrjlhKyknPZ+RYmYo1ma","probework.js":"sha384-Lj8KCOGQvdIkO4iQ5UJlm9IRJnKcS0Yczc+LblJIAaWWiBYp+vlDfgJW15vhQCt7","lib/mediabunny.min.js":"sha384-SEF8MimGKMKovEV20DE+ckATffpoq8mXBJjyUnk59WDyoLKPyHvMeAj8edRsJ0W9","mpt/vision_bundle.js":"sha384-y7ix6KszRf4y/2HhwHSvStGbargoLilxhSjeZAsTLo9MMWPS4dBNHOAWlOqqoxJr","mpt/vision_wasm_internal.js":"sha384-1htDoe0DSURKIKXZUzvs/M0J1waXG5mPy6xzjnWy/ePkBOGAzG1WL5oRnc1Mvxmt","mpt/vision_wasm_internal.wasm":"sha384-91ZwdQ513oxh14wrzNxsT6Sdy7K+AL5uw4wabSZTqM/UaRipfuujVW7j2XBjq1yi","beat.js":"sha384-LHiqgZIDASbmVTj5fM52MEryVFRM5hS5p54jLtmmmvppyGkPYRualAZz1f5zbLEF","sample-line.js":"sha384-KIaLgmc/MA8Xp8nfB5MNWygdUqLNYhsCQTngJ+ae9pgZeNxNrIrVBbr6LTPIEcFf","beatkit.js":"sha384-OtKf3hBmMyhsMImovC9BxW/w+eEBA/u8zOHfU+xWA82xqt6Dd6rNK5TMpk7cOvIB","characters.js":"sha384-KwkcB+LX1ym7BTQzoxqzroTTPnnYDxUt5h05MG+Wc/CYGZkbZt1bbV65CXPXFyJu","mpt/pose_full.bin":"sha384-TnmKzKfh4Xj5j84nUfA/LcKXEuKq42dsmooUVR0Qa883BAvbhqAyQeqi5rkzaodx","mpt/pose_heavy.bin":"sha384-X4KBAEMyK3OGUpPWJbha6IzWAbi/D7xOpSLJF+cR8o5i1WHeZwg+D28U6/gJzd3C","lib/mediabunny-prores.min.js":"sha384-eteMVpJK3cCMPdBBaJ2j8R8XojWGSdFeuEeg+jBWzX9EioTYgpzVTtoUdioXj4M3"}/*SRI*/; // file fingerprints, filled in at build time
const S = {file: null, play: null, src: null, scan: null, clips: [], W: 0, H: 0, model: 1, speed: 'bal', pose: null, cancel: false, results: [], sel: 0, selMove: -1, prev: null, compareNext: false, rate: 0.25};
const SCREENS = ['load', 'prep', 'clips', 'proc', 'res', 'spot', 'battle', 'data', 'how', 'explore', 'lift', 'legal', 'lab'];
const show = id => { for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id); window.scrollTo(0, 0); if (typeof menuSync === 'function') menuSync(id); if (id !== 'load' && id !== 'lift') stepIn(); };
// The phone's own Back button (and the swipe) steps back inside the app instead of closing it. While anything but the home
// page is open, one extra step is kept in the browser's history. Not inside Claude, where the page sits in a frame.
let stepped = !!(history.state && history.state.hoptics);
function stepIn() { if (stepped || window.top !== window) return; try { history.pushState({hoptics: 1}, ''); stepped = true; } catch (e) { /* Back then simply leaves, as before */ } }
addEventListener('popstate', () => {
  if (window.top !== window || !stepped) return; stepped = false; const open = id => $(id) && !$(id).classList.contains('hidden'), at = SCREENS.find(open);
  if (open('vidPrev')) { closePreview(); stepIn(); return; } if (open('winFx')) { $('winClose').click(); stepIn(); return; } if (open('menu')) { $('menuBtn').click(); if (at !== 'load') stepIn(); return; }
  if (at === 'proc') { S.cancel = true; stepIn(); return; } if (at === 'lab' && self.HopLab) { HopLab.close(); return; } if (at === 'lift' && !open('lHome')) { const c = [...$('lift').querySelectorAll('button')].find(b => b.offsetParent && /cancel/i.test(b.id)); if (c) { c.click(); stepIn(); } else HopLift.home(); return; }
  if (at === 'load' || at === 'lift') { history.back(); return; } goHome();
});
const CONN = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,29],[29,31],[27,31],[28,30],[30,32],[28,32]];
const fmt = (v, d = 2) => Number.isFinite(v) ? v.toFixed(d) : '–';
const esc = x => String(x).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const KIND = {flight: '#3ef2ff', swing: '#ff3ea5', feet: '#c4ff3e', hands: '#ffcf3e', mixed: '#ff9a3e', contact: '#56607e'};
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 4500); }
const store = {
  get() { try { let v = localStorage.getItem('hoptics'); if (v === null && (v = localStorage.getItem('airtime')) !== null) { localStorage.setItem('hoptics', v); localStorage.removeItem('airtime'); } return JSON.parse(v || '{}') || {}; } catch (e) { return {}; } },
  set(o) { try { localStorage.setItem('hoptics', JSON.stringify(o)); return true; } catch (e) { return false; } },
};
(() => { const d = store.get(); if (d.height) $('height').value = d.height; if (d.mass) $('mass').value = d.mass; if (d.expert) $('expert').checked = true; })();

/* ---------- Home demo: drag across it (or use the slider) to scrub, it resumes by itself ---------- */
{
  const v = $('demoVid'), box = $('demoBox'), sl = $('demoScrub'); let idle = 0, drag = false;
  // play it from memory, so seeking works on any host (some servers cannot serve parts of a file)
  const plain = () => { if (!v.src) { v.src = 'demo.mp4'; v.play().catch(() => {}); } };
  fetch('demo.mp4').then(r => r.ok ? r.blob() : null).then(b => { if (b && b.size < 5e6) { v.src = URL.createObjectURL(b); v.play().catch(() => {}); } else plain(); }).catch(plain);
  const resume = () => { clearTimeout(idle); idle = setTimeout(() => { if (!drag) v.play().catch(() => {}); }, 2500); };
  const seek = f => { if (!v.duration) return; v.pause(); v.currentTime = Math.max(0, Math.min(0.999, f)) * v.duration; sl.value = f; resume(); };
  v.addEventListener('timeupdate', () => { if (v.duration && !v.paused) sl.value = v.currentTime / v.duration; });
  sl.addEventListener('input', () => seek(+sl.value));
  const fx = e => { const r = box.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
  box.addEventListener('pointerdown', e => { drag = true; box.setPointerCapture(e.pointerId); seek(fx(e)); });
  box.addEventListener('pointermove', e => { if (drag) seek(fx(e)); });
  for (const ev of ['pointerup', 'pointercancel']) box.addEventListener(ev, () => { drag = false; resume(); });
}

/* ---------- Pose model (MediaPipe; model files are served from memory) ---------- */
const loadScript = AirVideo.loadScript;
// Jump-only modules (Marcus Holm): not needed by Lifts, so they no longer block start-up. They download in parallel and
// run in order, each checked against its fingerprint; jump users start loading at once, lifters a moment after the
// lifting screen is up. Anything that analyses a jump first awaits jumpReady().
const JUMP_FILES = ['engine.js', 'engine3d.js', 'scene.js', 'tracker.js', 'consistency.js', 'insights.js', 'extras.js', 'characters.js', 'sig.js'];
let jumpP = null;
function jumpReady() {
  return jumpP || (jumpP = Promise.all(JUMP_FILES.map(f => new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = AirVideo.versioned(f, SRI[f]); s.async = false; if (SRI[f]) s.integrity = SRI[f];
    s.onload = res; s.onerror = () => rej(new Error(f)); document.head.appendChild(s);
  }))).catch(e => { const b = document.createElement('div'); b.setAttribute('role', 'alert'); b.style.cssText = 'position:fixed;inset:0 0 auto 0;z-index:99;background:#3a0d18;color:#fff;padding:14px;font:16px sans-serif';
    b.textContent = `Hoptics stopped: ${e.message} failed the safety check (the file does not match the tested version) or did not load. Reload the page; if it keeps happening, the app has been changed and should not be used.`; document.body.prepend(b); jumpP = null; throw e; }));
}
let posePromise = null;
// Start the pose model again (frees its GPU memory, which grows over long runs).
async function restartPose() { await PW.start(S.model || 1); }
/* ---------- Pose engine: MediaPipe Pose Landmarker in a background thread (GPU or CPU, whichever is faster here).
   No other engine: if it cannot start, the app says so. ---------- */
const PW = window.__PW = {worker: null, ready: null, delegate: null, level: 1, seq: 0, pending: new Map(), calls: 0, failed: false,
  RESTART_EVERY: 1500, // memory guard: a fresh worker frees everything the model allocated
  spawn(delegate, level) {
    const w = new Worker('posework.js');
    const ready = new Promise((res, rej) => {
      const to = setTimeout(() => rej(new Error('pose worker did not start')), 60000);
      w.onmessage = e => {
        const m = e.data;
        if (m.type === 'ready') { clearTimeout(to); res(m); }
        else if (m.type === 'result' || (m.type === 'error' && m.id != null)) { const p = PW.pending.get(m.id); if (p) { PW.pending.delete(m.id); clearTimeout(p.to); p.res(m.type === 'result' ? m : null); } }
        else if (m.type === 'error') { clearTimeout(to); rej(new Error(m.message)); }
      };
      w.onerror = e => { clearTimeout(to); rej(new Error(e.message || 'pose worker failed')); };
    });
    w.postMessage({type: 'init', base: new URL('mpt', location.href).href, level, delegate, sri: SRI});
    return {w, ready};
  },
  sample: null, // a real crop of the athlete, so the GPU/CPU comparison runs the full model
  async bench(w) { // time a few detections
    let c = PW.sample; if (!c) { c = new OffscreenCanvas(384, 384); const x = c.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, 384, 384); }
    let t = 0; for (let i = 0; i < 4; i++) { const b = await createImageBitmap(c); const t0 = performance.now(); await PW.call(w, b); if (i) t += performance.now() - t0; } return t / 3;
  },
  call(w, bitmap, fresh = true, mask = false, many = 0) {
    const id = ++PW.seq;
    return new Promise(res => { const to = setTimeout(() => { PW.pending.delete(id); res(null); }, 8000); PW.pending.set(id, {res, to}); w.postMessage({type: 'detect', id, bitmap, fresh, mask, many}, [bitmap]); });
  },
  // Fingerprint check of the files the worker loads by itself (its own script, the MediaPipe runtime). The model
  // and the wasm are checked inside the worker as they are fetched.
  verified: null,
  verify() {
    if (!PW.verified) PW.verified = Promise.all(['posework.js', 'mpt/vision_bundle.js', 'mpt/vision_wasm_internal.js'].map(f => fetch(f, {integrity: SRI[f]}).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); })))
      .then(() => true, e => { console.warn('Safety check failed:', e.message); PW.badFile = true; return false; });
    return PW.verified;
  },
  async start(level) {
    if (PW.failed || typeof Worker === 'undefined') return false;
    if (!(await PW.verify())) { PW.failed = true; return false; }
    PW.stop(); PW.level = level;
    let pref = null; try { pref = store.get().delegate; } catch (e) {}
    try {
      if (!pref && !PW.sample) return false; // wait until a real athlete crop exists for the comparison
      if (!pref) { // first time on this device: try both and keep the faster one
        const res = []; let last = null;
        for (const d of ['GPU', 'CPU']) { try { const s1 = PW.spawn(d, level); await s1.ready; res.push({d, ms: await PW.bench(s1.w)}); s1.w.terminate(); } catch (e) { last = e; /* that delegate is unavailable */ } }
        if (!res.length) throw last || new Error('no pose engine');
        pref = res.sort((a, b) => a.ms - b.ms)[0].d; const dd = store.get(); dd.delegate = pref; store.set(dd);
      }
      const sp = PW.spawn(pref, level); await sp.ready; PW.worker = sp.w; PW.delegate = pref; PW.calls = 0;
      return true;
    } catch (e) { console.warn('Pose worker unavailable:', e.message); if (/safety check/.test(e.message)) PW.badFile = true; if (/no graphics/.test(e.message)) PW.old = true; PW.failed = true; PW.stop(); return false; }
  },
  stop() { if (PW.worker) PW.worker.terminate(); PW.worker = null; for (const p of PW.pending.values()) { clearTimeout(p.to); p.res(null); } PW.pending.clear(); },
  async detect(canvas, fresh) {
    if (PW.calls >= PW.RESTART_EVERY) await PW.start(PW.level);
    PW.calls++;
    const r = await PW.call(PW.worker, await createImageBitmap(canvas), fresh);
    if (!r && PW.noRestart) { PW.stuck = true; return null; } // optional extra pass: give up on it instead of reloading a big model
    if (!r) { // stuck or crashed: start fresh, and say so (this can take a few seconds)
      const el = $('procTxt'), was = el.textContent; el.textContent = 'The tracker stopped responding; restarting it…';
      const ok = await PW.start(PW.level); el.textContent = was;
      if (!ok) throw new Error('The tracker stopped working on this device and could not be restarted. Close other tabs and apps, then try again.');
      return null;
    }
    return r;
  }
};
function loadPose() {
  if (posePromise) return posePromise;
  posePromise = (async () => {
    if (await PW.start(S.model || 1)) { S.pose = {worker: true}; return S.pose; }
    throw new Error(PW.badFile ? 'A file of the app failed its safety check (it does not match the version that was tested), so the tracker was not started. Reload the page; if it keeps happening, the app has been changed and should not be used.' : PW.old ? 'This browser is too old for the body tracking, so no video can be measured here. Update it (on iPhone: iOS 17 or newer), or use a recent Chrome, Edge, Safari or Firefox with graphics acceleration on.' : PW.failed ? 'The tracking engine could not start in this browser. Hoptics needs a recent Chrome, Edge, Safari or Firefox with background workers and WebAssembly allowed.' : 'The tracking engine is not ready yet.');
  })().catch(err => { posePromise = null; throw err; });
  return posePromise;
}
async function useModel(level) {
  if (PW.worker && PW.level !== level) { if (level === 2) $('procTxt').textContent = 'Loading the precise model (about 40 MB, first time only)…'; if (!(await PW.start(level))) throw new Error('The precise model could not start on this device. Choose Standard.'); }
}
const crop = document.createElement('canvas'), cctx = crop.getContext('2d');
const KEYJ = [11, 12, 23, 24, 25, 26, 27, 28];
// Detect a pose inside roi (square, source pixels) of source (canvas or ImageBitmap), optionally rotated.
// bright: dark clothes against a dark wall are lifted out of the shadow first (only as much as a dark crop needs).
const dimC = document.createElement('canvas'); dimC.width = dimC.height = 16; const dimX = dimC.getContext('2d', {willReadFrequently: true});
async function detect(source, roi, rot = 0, fresh = false, bright = false) {
  // one fixed crop size: a canvas that changes size makes the pose model re-allocate GPU textures on every call (memory grows)
  const side = 384, k = side / roi.w, a = rot * Math.PI / 180;
  if (crop.width !== side) { crop.width = side; crop.height = side; }
  cctx.fillStyle = '#000'; cctx.fillRect(0, 0, side, side);
  const sw = source.width, sh = source.height, sx = Math.max(0, roi.x), sy = Math.max(0, roi.y), ex = Math.min(sw, roi.x + roi.w), ey = Math.min(sh, roi.y + roi.w);
  if (ex <= sx || ey <= sy) return null;
  cctx.save(); cctx.translate(side / 2, side / 2); cctx.rotate(a);
  cctx.drawImage(source, sx, sy, ex - sx, ey - sy, (sx - roi.x) * k - side / 2, (sy - roi.y) * k - side / 2, (ex - sx) * k, (ey - sy) * k);
  if (bright) { dimX.drawImage(source, sx, sy, ex - sx, ey - sy, 0, 0, 16, 16); const d = dimX.getImageData(0, 0, 16, 16).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; const gain = Math.max(0, Math.min(1, 150 / Math.max(20, m / 256) - 1));
    if (gain > 0.1) { cctx.globalCompositeOperation = 'lighter'; cctx.globalAlpha = gain; cctx.drawImage(source, sx, sy, ex - sx, ey - sy, (sx - roi.x) * k - side / 2, (sy - roi.y) * k - side / 2, (ex - sx) * k, (ey - sy) * k); } }
  cctx.restore();
  if (!PW.worker) await loadPose();
  const m = await PW.detect(crop, fresh || rot !== 0);
  const r = m && m.lm ? {poseLandmarks: m.lm.map(q => ({x: q[0], y: q[1], visibility: q[2]})), poseWorldLandmarks: m.w ? m.w.map(q => ({x: q[0], y: q[1], z: q[2]})) : null} : null;
  if (!r || !r.poseLandmarks) return null;
  const ca = Math.cos(-a), sa = Math.sin(-a);
  const lm = r.poseLandmarks.map(q => { const px = q.x * side - side / 2, py = q.y * side - side / 2; const ux = px * ca - py * sa, uy = px * sa + py * ca; return [roi.x + (ux + side / 2) / k, roi.y + (uy + side / 2) / k, q.visibility ?? 0]; });
  const score = KEYJ.reduce((s, j) => s + lm[j][2], 0) / KEYJ.length;
  if (score < 0.3) return null;
  const w = r.poseWorldLandmarks ? r.poseWorldLandmarks.map(q => [q.x * ca - q.y * sa, q.x * sa + q.y * ca, q.z]) : null;
  return {lm, w, score};
}

/* ---------- Sealed first look at an uploaded video ---------- */
// The file's container is parsed first in a throwaway worker with limits. A broken or hostile file can only crash
// or hang that worker; the app then refuses the file instead of parsing it itself.
const LIMITS = {maxBytes: 2e9, maxSeconds: 600, maxFrames: 600 * 240, maxPixels: 7680 * 4320};
let probeOk = null;
async function probeVideo(file) {
  if (typeof Worker === 'undefined') throw new Error('This browser cannot check videos safely (no background workers). Try a recent Chrome, Edge, Safari or Firefox.');
  if (file.size > LIMITS.maxBytes) throw new Error(`This file is ${(file.size / 1e9).toFixed(1)} GB. Hoptics takes videos up to 2 GB: trim it on your phone first.`);
  if (!probeOk) probeOk = Promise.all(['probework.js', 'lib/mediabunny.min.js'].map(f => fetch(f, {integrity: SRI[f]}).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }))).then(() => true, () => false);
  if (!(await probeOk)) throw new Error('A file of the app failed its safety check, so no video was opened. Reload the page; if it keeps happening, the app has been changed and should not be used.');
  const w = new Worker('probework.js');
  try {
    const r = await new Promise(res => {
      const to = setTimeout(() => res({ok: false, message: 'Reading this file took too long, so Hoptics stopped. The file may be damaged.'}), 30000);
      w.onmessage = e => { clearTimeout(to); res(e.data); };
      w.onerror = () => { clearTimeout(to); res({ok: false, message: 'This file could not be read safely, so Hoptics did not open it. The file may be damaged.'}); };
      w.postMessage({file, limits: LIMITS});
    });
    if (!r || !r.ok) throw new Error((r && r.message) || 'This file could not be read.');
    return r.info;
  } finally { w.terminate(); }
}
/* ---------- Load & prepare ---------- */
const vid2 = $('vid2');
function stages(list) { $('stages').innerHTML = list.map(([id, t]) => `<li id="st_${id}"><i></i><div>${esc(t)}<small id="stt_${id}"></small><div class="bar hidden" id="stb_${id}"><i></i></div></div></li>`).join(''); }
function stage(id, state, text, frac) {
  const li = $('st_' + id); if (!li) return;
  li.className = state; if (text != null) $('stt_' + id).textContent = text;
  const b = $('stb_' + id); if (frac != null) { b.classList.remove('hidden'); b.firstChild.style.width = (frac * 100).toFixed(1) + '%'; } else if (state === 'done') b.classList.add('hidden');
}
// A 30 fps video has too few pictures of a landing or a flip. Says how to get 60 on a phone, and why a slo-mo clip can arrive as 30.
const SLOW_FPS = f => `This video is ${Math.round(f)} fps. Hoptics needs at least 60 fps so landings and flips are not lost between frames. On iPhone: Settings > Camera > Record Video > 1080p at 60 fps. A Slo-mo clip picked from Photos arrives as a slowed-down 30 fps copy, so film in Video mode instead.`;
$('file').addEventListener('change', e => e.target.files[0] && prepare(e.target.files[0]));
$('sampleBtn').addEventListener('click', instantSample);
// Opens a finished result for the sample clip in about a second: its athlete was tracked ahead of time, so there is
// no model download and no tracking wait. Nothing from the sample is saved to history, records or challenges.
async function instantSample() {
  await jumpReady();
  const btn = $('sampleBtn'); if (btn.disabled) return; btn.disabled = true; const label = btn.textContent; btn.textContent = 'Opening the sample…';
  $('loadErr').textContent = '';
  try {
    const [b] = await Promise.all([fetch('sample-line.mp4').then(r => { if (!r.ok) throw new Error('the sample video is missing'); return r.blob(); }), self.AirSampleLine ? null : AirVideo.loadScript('sample-line.js')]);
    const file = new File([b], 'sample-line.mp4', {type: 'video/mp4'}), D = self.AirSampleLine, src = await AirVideo.VideoSource.open(file);
    S.file = file; S.play = file; S.src = src; S.W = src.width; S.H = src.height; S.scan = null; S.isSample = true; S.compareNext = false;
    vid2.src = URL.createObjectURL(file);
    const n = D.f.length, clip = {a: 0, b: n - 1, lo: 0, hi: n - 1, include: true, lens: 'auto', cam: {...D.cam, lines: []}};
    S.clips = [clip];
    const R = physicsFor(sampleLineFrames(D), clip, 1, {speed: 'max', sample: true, handheld: true}, D.h, null);
    try { R.audio = await src.audioEnvelope(0, src.duration); } catch (e) { R.audio = null; }
    S.results = [withInsights(R)];
    showResults();
    $('rcHeight').value = Math.round(D.h * 100); $('rcMass').value = '';
  } catch (e) { S.isSample = false; $('loadErr').textContent = 'The sample could not be opened here: ' + (e.message || e); }
  finally { btn.disabled = false; btn.textContent = label; }
}
$('prepBack').addEventListener('click', () => { $('file').value = ''; show('load'); });
async function prepare(file) {
  await jumpReady();
  $('loadErr').textContent = ''; $('prepErr').textContent = ''; $('prepBack').classList.add('hidden');
  S.file = file; S.results = []; S.clips = []; S.isSample = false;
  stages([['read', 'Reading the video'], ['scan', 'Scanning the video (cuts, motion)'], ['scene', 'Reading the scene'], ['find', 'Finding the athlete']]);
  show('prep');
  try {
    loadPose().catch(() => {});
    stage('read', 'run', file.name);
    await probeVideo(file);
    let src = await AirVideo.VideoSource.open(file);
    if (src.fps < 50) throw new Error(SLOW_FPS(src.fps));
    stage('read', 'run', `${src.width}×${src.height}, ${Math.round(src.fps)} fps, ${src.format}`);
    const way = await src.ready(); // reads the first picture for real, the quickest way this browser can
    S.play = await AirVideo.playable(src, p => stage('read', 'run', `Making a copy to watch here… ${Math.round(p * 100)}%`, p));
    stage('read', 'done', `${src.width}×${src.height}, ${Math.round(src.fps)} fps, ${src.duration.toFixed(1)} s, ${src.format}${way === 'player' ? '. This browser reads it picture by picture, so it takes longer; the numbers are the same.' : ''}`);
    S.src = src;
    // Track at native resolution up to 4K: small athletes in wide shots need every pixel.
    const sc = Math.min(1, 3840 / Math.max(src.width, src.height));
    S.W = Math.round(src.width * sc); S.H = Math.round(src.height * sc);
    stage('scan', 'run', '', 0);
    S.scan = await AirVideo.scan(src, p => stage('scan', 'run', `${Math.round(p * 100)}%`, p));
    stage('scan', 'done', `${S.scan.clips.length} clip${S.scan.clips.length > 1 ? 's' : ''} found${S.scan.cuts.length ? ' (cuts at ' + S.scan.cuts.map(i => S.scan.times[i].toFixed(2) + ' s').join(', ') + ')' : ''}.`);
    stage('scene', 'run');
    S.clips = S.scan.clips.map(c => ({...c, lo: c.a, hi: c.b, include: true, lens: 'auto', cam: AirScene.estimate(c.background, S.W, S.H, 'auto')}));
    stage('scene', 'done', S.clips.map((c, i) => `Clip ${i + 1}: ${c.cam.tiltSource === 'scene lines' ? 'tilt from scene lines' : 'camera assumed level'}`).join(' · '));
    stage('find', 'run', 'Loading the tracking model…');
    if (!PW.sample) { // first run on this device: compare GPU and CPU on a real frame of this video
      const fc = await frameCanvas(S.clips[0].a), side = Math.min(S.W, S.H), sm = new OffscreenCanvas(384, 384);
      sm.getContext('2d').drawImage(fc, (S.W - side) / 2, (S.H - side) / 2, side, side, 0, 0, 384, 384); PW.sample = sm;
    }
    await loadPose();
    for (let i = 0; i < S.clips.length; i++) { stage('find', 'run', `Clip ${i + 1} of ${S.clips.length}…`, i / S.clips.length); await autoPick(S.clips[i]); }
    stage('find', 'done', S.clips.map((c, i) => `Clip ${i + 1}: ${c.start ? 'found' : 'tap the athlete'}`).join(' · '));
    vid2.src = URL.createObjectURL(S.play);
    renderClips(); show('clips');
  } catch (err) {
    const msg = err.message || String(err);
    $('prepErr').textContent = /^decod|EncodingError|DataError/i.test(msg) || /decoding error/i.test(msg) ? 'Part of the picture data in this video is damaged, so Hoptics stopped reading it. Try exporting the video again from your phone.' : msg; $('prepBack').classList.remove('hidden');
  }
}
// Draw one frame (presentation index) to a fresh canvas at processing size.
async function frameCanvas(index) {
  const c = document.createElement('canvas'); c.width = S.W; c.height = S.H; const x = c.getContext('2d');
  for await (const {frame} of S.src.frames(index, index)) { S.src.draw(x, frame, S.W, S.H); frame.close(); }
  return c;
}
const bodySize = lm => AirTracker.bodySize(lm);
const roiAt = (cx, cy, s) => ({x: cx - s / 2, y: cy - s / 2, w: s});
// Idle start/end: the picture barely changes while the athlete stands still (a moving camera never looks idle,
// so nothing is trimmed then). Keeps 0.75 s on each side.
function trimClip(clip) {
  const d = S.scan.diff, n = clip.b - clip.a + 1, fps = S.src.fps || 30, pad = Math.round(fps * 0.75);
  if (!d || n < fps * 2) return {a: clip.a, b: clip.b};
  const sm = i => { let s = 0, c = 0; for (let k = Math.max(clip.a + 1, i - 2); k <= Math.min(clip.b, i + 2); k++) { s += d[k]; c++; } return c ? s / c : 0; };
  const v = []; for (let i = clip.a + 1; i <= clip.b; i++) v.push(sm(i)); const so = v.slice().sort((x, y) => x - y);
  // threshold from the camera's noise floor (quietest 5%), not from typical motion: a small athlete far away
  // changes the picture only a little, and must not be mistaken for standing still
  const floor = so[Math.floor(so.length * 0.05)], thr = Math.max(0.0006, 2 * floor);
  let a1 = -1, b1 = -1; for (let i = clip.a + 1; i <= clip.b; i++) if (sm(i) > thr) { if (a1 < 0) a1 = i; b1 = i; }
  if (a1 < 0) return {a: clip.a, b: clip.b};
  const a = Math.max(clip.a, a1 - pad), b = Math.min(clip.b, b1 + pad);
  return (a - clip.a) + (clip.b - b) >= fps * 0.4 && b - a >= fps ? {a, b} : {a: clip.a, b: clip.b};
}
async function autoPick(clip) {
  // first frames with movement: detect around the largest moving region
  const tries = [];
  for (let i = clip.a; i <= Math.min(clip.b, clip.a + 180); i += 6) { const bl = AirVideo.motionBlobs(S.scan.thumbs[i], clip.bgThumb, S.scan.TW, S.scan.TH, S.W, S.H); if (bl.length) tries.push({i, b: bl[0]}); if (tries.length >= 4) break; }
  if (!tries.length) tries.push({i: clip.a, b: null});
  for (const {i, b} of tries) {
    const c = await frameCanvas(i);
    const cands = b ? [roiAt(b.x, b.y, Math.max(b.w, b.h) * 1.8 + 60), roiAt(b.x, b.y, Math.min(S.W, S.H) * 0.7)] : [];
    const s = Math.min(S.W, S.H) * 0.6; for (let y = 0; y < S.H; y += s * 0.6) for (let x = 0; x < S.W; x += s * 0.6) cands.push({x, y, w: s});
    for (const r of cands) { const d = await detect(c, r, 0, true); if (d && d.score > 0.5) { clip.start = {index: i, lm: d.lm}; clip.preview = c; return; } }
    clip.preview = c;
  }
}

/* ---------- Clip check screen ---------- */
function drawClip(k) {
  const clip = S.clips[k], cv = $('cc' + k); if (!cv || !clip.preview) return;
  cv.width = 360; cv.height = Math.round(360 * S.H / S.W);
  const x = cv.getContext('2d'), s = cv.width / S.W;
  x.drawImage(clip.preview, 0, 0, cv.width, cv.height);
  x.lineWidth = 2; x.strokeStyle = '#3ef2ff';
  for (const l of clip.cam.vertical) { x.beginPath(); x.moveTo(l.p0[0] * s, l.p0[1] * s); x.lineTo(l.p1[0] * s, l.p1[1] * s); x.stroke(); }
  const hz = AirScene.horizon(clip.cam, S.W);
  if (hz) { x.strokeStyle = '#ff3ea5'; x.lineWidth = 3; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(0, hz[0] * s); x.lineTo(cv.width, hz[1] * s); x.stroke(); x.setLineDash([]); }
  if (clip.start) drawSkeleton(x, {to: (a, b) => [a * s, b * s]}, clip.start.lm, '#c4ff3e', true, 3);
}
// The horizon is the height in the picture where the camera looks straight ahead (level). It tells the app how the
// camera is tilted, so it knows which way is up: what is a height and what is a distance. It is found automatically from
// upright lines in the scene (posts, door frames, wall edges), and refined during analysis by the way the body falls in
// every jump (gravity always points straight down). Moving it by hand is only for when both have nothing to go on.
function hzText(c) {
  const n = (c.cam.vertical || []).length;
  if (c.cam.tiltSource === 'adjusted by you') return 'Horizon set by you. The way the body falls in your jumps still checks it.';
  if (c.cam.tiltSource === 'scene lines') return `Horizon found automatically from ${n} upright line${n === 1 ? '' : 's'} in the scene (cyan). Your jumps fine-tune it during the analysis.`;
  return 'No upright lines found, so the camera is first taken as level. Your jumps (how the body falls) correct the tilt during the analysis.';
}
function renderClips() {
  $('clipsInfo').textContent = `${S.clips.length} clip${S.clips.length > 1 ? 's' : ''} · ${S.src.duration.toFixed(1)} s · ${Math.round(S.src.fps)} fps`;
  $('clipList').innerHTML = S.clips.map((c, k) => {
    const hz = AirScene.horizon(c.cam, S.W), hy = hz ? (hz[0] + hz[1]) / 2 : S.H / 2;
    return `<div class="clipcard ${c.include ? '' : 'off'}" id="card${k}">
      <h3>Clip ${k + 1} <span class="small" id="ch${k}">${fmt(c.t0, 1)}–${fmt(c.t1, 1)} s</span></h3>
      <div class="cv"><canvas id="cc${k}" data-k="${k}" aria-label="First frame of clip ${k + 1}; tap the athlete to select"></canvas></div>
      <div class="status"><span class="dot ${c.start ? 'ok' : 'bad'}" id="cd${k}"></span><span id="ct${k}">${c.start ? 'Athlete found. Tap someone else to change.' : 'No athlete found. Tap the athlete in the picture.'}</span></div>
      <div class="trim" id="trim${k}">
        <div class="strip" id="sp${k}" aria-label="Clip ${k + 1} timeline">
          <canvas id="sc${k}" aria-hidden="true"></canvas>
          <div class="shade l" id="sl${k}"></div><div class="shade r" id="sr${k}"></div>
          <div class="sibs" id="sb${k}"></div>
          <div class="ph" id="pp${k}" aria-hidden="true"></div>
          <div class="hnd s" id="hs${k}" role="slider" tabindex="0" aria-label="Start of clip ${k + 1}"><i></i></div>
          <div class="hnd e" id="he${k}" role="slider" tabindex="0" aria-label="End of clip ${k + 1}"><i></i></div>
        </div>
        <div class="trow"><button type="button" id="pb${k}" aria-label="One frame back">◀</button><button type="button" id="pf${k}" aria-label="One frame forward">▶</button><button type="button" id="tx${k}">✂ Split</button><button type="button" id="tr${k}" class="hidden">Reset</button></div>
        <span class="small" id="tt${k}"></span>
      </div>
      <p class="small hzs" id="hzs${k}">${hzText(c)}</p>
      <details class="hzd"><summary>Adjust the horizon by hand</summary><label for="hz${k}">Horizon height</label><input type="range" id="hz${k}" data-k="${k}" min="${-S.H}" max="${2 * S.H}" step="1" value="${Math.round(hy)}"><button type="button" id="hzr${k}">Back to automatic</button></details>
      <label for="ln${k}">Lens <select id="ln${k}" data-k="${k}"><option value="auto">Auto (from scene)</option><option value="normal">Main camera (1×)</option><option value="ultra">Ultra-wide (0.5×)</option><option value="tele">Telephoto (2× or more)</option></select></label>
      <label><input type="checkbox" id="inc${k}" data-k="${k}" ${c.include ? 'checked' : ''}> Analyse this clip</label>
    </div>`;
  }).join('');
  S.clips.forEach((c, k) => {
    drawClip(k);
    $('ln' + k).value = c.lens;
    $('cc' + k).addEventListener('click', e => tapClip(k, e));
    $('hz' + k).addEventListener('input', e => { c.cam = AirScene.setHorizon(c.cam, +e.target.value); $('hzs' + k).textContent = hzText(c); drawClip(k); });
    $('hzr' + k).addEventListener('click', () => { c.cam = AirScene.estimate(c.background, S.W, S.H, c.lens); const hz = AirScene.horizon(c.cam, S.W); $('hz' + k).value = Math.round(hz ? (hz[0] + hz[1]) / 2 : S.H / 2); $('hzs' + k).textContent = hzText(c); drawClip(k); });
    $('ln' + k).addEventListener('change', e => { c.lens = e.target.value; const keepDown = c.cam.tiltSource === 'adjusted by you' ? c.cam.down : null; c.cam = AirScene.estimate(c.background, S.W, S.H, c.lens); if (keepDown) c.cam.down = keepDown; drawClip(k); });
    $('inc' + k).addEventListener('change', e => { c.include = e.target.checked; $('card' + k).classList.toggle('off', !c.include); updReady(); });
    trimUi(k);
  });
  updReady();
}
/* ---------- Trim and split: analyse only what you want ---------- */
const MINF = () => Math.max(20, Math.round((S.src.fps || 60) * 0.4)); // shortest clip: 0.4 s
/* ---------- Trim (UX: Nora Sjöberg) ----------
   One strip per clip: drag the two handles to set start and end, tap or drag anywhere else to look at that moment.
   Pink under the strip = where the hint says there is action. Split cuts at the white playhead. */
const ANALYSE_MS = () => { const d = store.get(); return d.msPerFrame || ({fast: 25, bal: 45, max: 90}[S.speed] || 45); }; // learnt from your last analysis
function trimLabel(k) {
  const c = S.clips[k], T = S.scan.times, len = T[c.b] - T[c.a], span = c.hi - c.lo || 1, pc = i => ((i - c.lo) / span * 100) + '%';
  c.t0 = T[c.a]; c.t1 = T[c.b];
  $('ch' + k).textContent = `${fmt(c.t0, 1)}–${fmt(c.t1, 1)} s`;
  const est = (c.b - c.a + 1) * ANALYSE_MS() / 1000;
  $('tt' + k).textContent = `${fmt(len, 1)} s selected (${fmt(c.t0, 2)}–${fmt(c.t1, 2)} s) · about ${est < 60 ? Math.max(5, Math.round(est / 5) * 5) + ' s' : Math.round(est / 60) + ' min'} to analyse`;
  $('hs' + k).style.left = pc(c.a); $('he' + k).style.left = pc(c.b);
  $('sl' + k).style.width = pc(c.a); $('sr' + k).style.left = pc(c.b);
  for (const [h, v] of [['hs', c.a], ['he', c.b]]) { const el = $(h + k); el.setAttribute('aria-valuemin', c.lo); el.setAttribute('aria-valuemax', c.hi); el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', `${fmt(T[v], 2)} seconds`); }
  $('pp' + k).style.left = pc(c.play ?? c.a);
  // other parts of the same recording (after a split): shown with their clip number, tap to go to that clip
  const sb = $('sb' + k); if (sb) sb.innerHTML = S.clips.map((o, j) => j === k || o.lo !== c.lo || o.hi !== c.hi ? '' : `<button type="button" class="sib" data-j="${j}" style="left:${pc(o.a)};width:calc(${pc(o.b)} - ${pc(o.a)})" aria-label="Clip ${j + 1}">${j + 1}</button>`).join('');
  $('tr' + k).classList.toggle('hidden', c.a === c.lo0 && c.b === c.hi0);
}
// filmstrip from the small colour frames the scan already made (no extra decoding)
function drawStrip(k) {
  const c = S.clips[k], cv = $('sc' + k); if (!cv) return;
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
  const x = cv.getContext('2d'), H = cv.height, tw = Math.max(8, Math.round(H * S.W / S.H)), n = Math.ceil(cv.width / tw), A = S.scan.strip, st = S.scan.stripStride || 1;
  x.fillStyle = '#0c1124'; x.fillRect(0, 0, cv.width, H);
  if (!A) return;
  const im = x.createImageData(172, 172), tmp = document.createElement('canvas'); tmp.width = 172; tmp.height = 172; const tx = tmp.getContext('2d');
  for (let q = 0; q < n; q++) {
    const i = Math.round(c.lo + (c.hi - c.lo) * (q + 0.5) / n); let kk = Math.round(i / st) * st; while (kk > 0 && !A[kk]) kk -= st; const f = A[kk]; if (!f) continue;
    for (let p = 0, o = 0; p < f.length; p += 3, o += 4) { im.data[o] = f[p]; im.data[o + 1] = f[p + 1]; im.data[o + 2] = f[p + 2]; im.data[o + 3] = 255; }
    tx.putImageData(im, 0, 0); x.drawImage(tmp, q * tw, 0, tw, H);
  }

}
function trimUi(k) {
  const c = S.clips[k], strip = $('sp' + k);
  if (c.lo0 == null) { c.lo0 = c.a; c.hi0 = c.b; }
  c.play = c.play ?? c.a;
  requestAnimationFrame(() => drawStrip(k));
  trimLabel(k);
  let busy = false, want = null;
  const look = async () => { // show the frame under the finger (one decode at a time; the latest wins)
    if (busy) return; busy = true;
    while (want != null) { const i = want; want = null; try { const f = await frameCanvas(i); const cv = $('cc' + k); if (!cv) break; cv.getContext('2d').drawImage(f, 0, 0, cv.width, cv.height); c.viewing = i === c.a ? null : i; } catch (e) { break; } }
    busy = false;
  };
  const idxAtX = x => { const r = strip.getBoundingClientRect(); return Math.round(c.lo + Math.min(1, Math.max(0, (x - r.left) / r.width)) * (c.hi - c.lo)); };
  const setPlay = i => { c.play = Math.min(c.hi, Math.max(c.lo, i)); $('pp' + k).style.left = ((c.play - c.lo) / (c.hi - c.lo || 1) * 100) + '%'; want = c.play; look(); };
  // dragging: a handle moves start or end; anywhere else moves the playhead
  let drag = null;
  const startChanged = async () => { await refind(k); };
  strip.addEventListener('pointerdown', e => {
    const sib = e.target.closest('.sib'); if (sib) { $('card' + sib.dataset.j).scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
    const t = e.target.closest('.hnd'); drag = t ? (t.classList.contains('s') ? 'a' : 'b') : 'p'; strip.setPointerCapture(e.pointerId); move(e); e.preventDefault();
  });
  const move = e => {
    if (!drag) return; const i = idxAtX(e.clientX), m = MINF();
    if (drag === 'a') { c.a = Math.max(c.lo, Math.min(i, c.b - m)); setPlay(c.a); }
    else if (drag === 'b') { c.b = Math.min(c.hi, Math.max(i, c.a + m)); setPlay(c.b); }
    else setPlay(i);
    trimLabel(k);
  };
  strip.addEventListener('pointermove', move);
  const up = async () => { const d = drag; drag = null; if (d === 'a') await startChanged(); else if (d === 'b') { c.viewing = null; drawClip(k); } };
  strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up);
  // keyboard: arrows move a handle by a frame, Shift+arrow by 10
  for (const [h, key] of [['hs', 'a'], ['he', 'b']]) $(h + k).addEventListener('keydown', async e => {
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0; if (!d) return; e.preventDefault();
    const st = e.shiftKey ? 10 : 1, m = MINF();
    if (key === 'a') c.a = Math.max(c.lo, Math.min(c.a + d * st, c.b - m)); else c.b = Math.min(c.hi, Math.max(c.b + d * st, c.a + m));
    setPlay(c[key]); trimLabel(k); clearTimeout(c.kt); if (key === 'a') c.kt = setTimeout(startChanged, 600);
  });
  $('pb' + k).addEventListener('click', () => setPlay(c.play - 1));
  $('pf' + k).addEventListener('click', () => setPlay(c.play + 1));
  $('tx' + k).addEventListener('click', async () => {
    const i = c.play; if (i < c.a + MINF() || i > c.b - MINF()) { toast('Move the white playhead inside the selection, at least 0.4 s from its start and end, then split.'); return; }
    const second = {...c, a: i, b: c.b, start: null, preview: null, viewing: null, play: i, lo0: i, hi0: c.b, cam: {...c.cam}};
    c.b = i - 1; c.hi0 = c.b;
    S.clips.splice(k + 1, 0, second);
    renderClips(); toast(`Split at ${fmt(S.scan.times[i], 2)} s: now clip ${k + 1} and clip ${k + 2}.`);
    await refind(k + 1);
  });
  $('tr' + k).addEventListener('click', async () => { const moved = c.a !== c.lo0; c.a = c.lo0; c.b = c.hi0; c.play = c.a; trimLabel(k); if (moved) await refind(k); else drawClip(k); });
}
addEventListener('resize', () => { if (!$('clips').classList.contains('hidden')) S.clips.forEach((_, k) => drawStrip(k)); });
async function refind(k) { // the athlete must be found again on the new first frame
  const c = S.clips[k]; c.start = null; c.preview = null; c.viewing = null;
  $('cd' + k).className = 'dot warn'; $('ct' + k).textContent = 'Finding the athlete at the new start…'; updReady();
  await autoPick(c);
  drawClip(k); c.play = c.a; if ($('pp' + k)) trimLabel(k);
  $('cd' + k).className = 'dot ' + (c.start ? 'ok' : 'bad'); $('ct' + k).textContent = c.start ? 'Athlete found. Tap someone else to change.' : 'No athlete found. Tap the athlete in the picture.';
  updReady();
}
async function tapClip(k, e) {
  const clip = S.clips[k], cv = $('cc' + k), r = cv.getBoundingClientRect();
  if (clip.viewing != null) { clip.viewing = null; drawClip(k); clip.play = clip.a; trimLabel(k); $('ct' + k).textContent = 'Back on the first frame: tap the athlete here.'; return; }
  const x = (e.clientX - r.left) / r.width * S.W, y = (e.clientY - r.top) / r.height * S.H;
  $('cd' + k).className = 'dot warn'; $('ct' + k).textContent = 'Looking…';
  const idx = clip.start ? clip.start.index : clip.a, c = clip.preview || await frameCanvas(idx);
  let found = null;
  for (const f of [0.35, 0.55, 0.8]) { const s = Math.min(S.W, S.H) * f; const d = await detect(c, roiAt(x, y, s), 0, true); if (d) { const cm = Engine.centreOfMass(d.lm); if (Math.hypot(cm[0] - x, cm[1] - y) < bodySize(d.lm) * 0.7) { found = d; break; } } }
  if (found) { clip.start = {index: idx, lm: found.lm}; $('cd' + k).className = 'dot ok'; $('ct' + k).textContent = 'Athlete selected. Tap again to change.'; }
  else { $('cd' + k).className = 'dot bad'; $('ct' + k).textContent = 'No one found there. Tap right on the body.'; }
  drawClip(k); updReady();
}
const press = (ids, on) => ids.forEach(id => $(id).setAttribute('aria-pressed', id === on));
const SPEEDS = {fast: {id: 'spFast', stride: 3, txt: 'Every frame around jumps, flips and landings; every 3rd frame while walking, standing or running in. Calm parts get less detail.'}, bal: {id: 'spBal', stride: 2, txt: 'Every frame around jumps, flips and landings; every 2nd frame while walking or standing.'}, max: {id: 'spMax', stride: 1, txt: 'Every frame, all the way. Slowest.'}};
function setSpeed(k) { S.speed = SPEEDS[k] ? k : 'bal'; press(Object.values(SPEEDS).map(v => v.id), SPEEDS[S.speed].id); $('spTxt').textContent = SPEEDS[S.speed].txt; const d = store.get(); d.speed = S.speed; store.set(d); }
for (const [k, v] of Object.entries(SPEEDS)) $(v.id).addEventListener('click', () => setSpeed(k));
(() => { const d = store.get(); if (d.speed && SPEEDS[d.speed]) { S.speed = d.speed; press(Object.values(SPEEDS).map(v => v.id), SPEEDS[d.speed].id); $('spTxt').textContent = SPEEDS[d.speed].txt; } })();
// A heads-up before big one-time downloads when the phone says it is on mobile data or saving data
const dataNote = mb => { const c = navigator.connection; return c && (c.saveData || c.type === 'cellular') ? ` You seem to be on mobile data: the first analysis downloads about ${mb} MB once, so Wi-Fi is better.` : ''; };
$('modTxt').textContent += dataNote(28);
$('modStd').addEventListener('click', () => { S.model = 1; press(['modStd', 'modPre'], 'modStd'); $('modTxt').textContent = 'Fast, good for most clips.' + dataNote(28); });
$('modPre').addEventListener('click', () => { S.model = 2; press(['modStd', 'modPre'], 'modPre'); $('modTxt').textContent = 'Better on fast, twisting moves. About 40 MB extra download and 2–3× slower.' + dataNote(40); });
$('height').addEventListener('input', updReady); $('mass').addEventListener('input', updReady);
$('back1').addEventListener('click', () => { $('file').value = ''; show('load'); });
function updReady() {
  const h = +$('height').value, ms = $('mass').value;
  const okH = h >= 120 && h <= 220, okM = ms === '' || (+ms >= 25 && +ms <= 200);
  const inc = S.clips.filter(c => c.include), okC = inc.length && inc.every(c => c.start);
  $('analyseBtn').disabled = !(okH && okM && okC);
  $('setupMsg').textContent = !okH ? 'Enter your height in cm (120–220).' : !okM ? 'Body mass should be 25–200 kg, or leave it empty.' : !inc.length ? 'Choose at least one clip.' : !okC ? 'Tap the athlete in every clip you want analysed.' : `Ready: ${inc.length} clip${inc.length > 1 ? 's' : ''}, ${inc.reduce((s, c) => s + c.b - c.a + 1, 0)} frames.`;
}

/* ---------- Processing ---------- */
const TIPS = [
  ['Physics', 'In the air your centre of mass follows a perfect parabola, whatever your arms and legs do. Hoptics uses that to check its own scale.'],
  ['How it works', 'When you disappear behind something, Hoptics predicts where you are, searches the whole frame and checks your clothing colours to find you again.'],
  ['Physics', 'On a bar, your hands carry your weight plus the centripetal force of the swing: grip force = m(g·cosθ + ω²r).'],
  ['Physics', 'Tucking tighter speeds up a flip: angular momentum stays the same while your moment of inertia drops.'],
  ['Filming tip', 'Side-on is best: depth is the one direction a single camera sees least clearly.'],
  ['Filming tip', '120 fps catches twice as many frames of each landing and flip as 60 fps.'],
  ['Filming tip', 'Film from about hip height and keep the camera level: steep upward angles shrink measured heights.'],
  ['Physics', 'Spinning at 2 rev/s, your feet about 1 m from your centre of mass feel about 16 g of centrifugal pull.'],
  ['Training', 'Film the same line a few times: consistency says more than one perfect run.'],
];
let tipI = 0, tipTimer = 0;
/* ---------- First look: a real number while the rest is still tracking ---------- */
// Every ~90 tracked frames, run the physics on what is tracked so far. Only a flight that has clearly ended
// (0.35 s of frames after the landing) and was well tracked is shown, labelled as a first look.
const TEASE = {cost: 0, best: 0};
function teaserReset() { TEASE.cost = 0; TEASE.best = 0; $('teaser').classList.add('hidden'); $('teaser').innerHTML = ''; }
function teaser(frames, clip, sc, fps, camShift, cn) {
  if (TEASE.cost > 300 || !frames) return;
  { const c = Object.values(camShift || {}).filter(Array.isArray); if (c.some(v => Math.hypot(v[0] - c[0][0], v[1] - c[0][1]) > 0.01 * Math.max(S.W, S.H) * sc)) return; } // handheld: wait for the full analysis
  const h = +$('height').value; if (!(h >= 120 && h <= 220)) return;
  const t0 = performance.now();
  try {
    const fr = frames.map(f => ({t: f.t, index: f.index, how: f.how, score: f.score, ok: !!(f.ok && f.lm && f.w),
      lm: f.lm ? f.lm.map(p => [p[0] / sc, p[1] / sc, p[2]]) : undefined, w: f.w ? f.w.map(p => p.slice()) : undefined}));
    if (fr.filter(f => f.ok).length < fps) return;
    const R = Engine3D.analyseLine(fr, clip.cam, {heightM: h / 100, massKg: null}), n = R.series.length;
    const est = m => { let b = 0; for (let i = m.a; i <= m.b; i++) if (R.series[i] && R.series[i].est) b++; return b / (m.b - m.a + 1); };
    const fl = R.moves.filter(m => m.kind === 'flight' && m.b < n - fps * 0.35 && m.duration >= 0.15 && m.duration < 3 && est(m) < 0.3);
    if (!fl.length) return;
    const m = fl.reduce((a, b) => b.duration > a.duration ? b : a);
    if (m.duration <= TEASE.best + 0.005) return;
    TEASE.best = m.duration;
    const land = Number.isFinite(m.landingPeak) && m.landingPeak > 1 ? ` · landing about ${fmt(m.landingPeak, 1)} × body weight` : '';
    $('teaser').innerHTML = `<div class="k">First look${S.clips.filter(c => c.include).length > 1 ? ` · clip ${cn}` : ''}</div><div class="v">${fmt(m.duration, 2)}<small>s in the air</small></div><p>Found ${fl.length} jump${fl.length > 1 ? 's' : ''} so far${land}. Rough first look: the final numbers come when tracking is done.</p>`;
    $('teaser').classList.remove('hidden');
  } catch (e) { TEASE.cost = 1e9; } // never let the preview disturb the analysis
  finally { TEASE.cost = Math.max(TEASE.cost, performance.now() - t0); }
}
// Now and then one of the facts is about you: something you did, never something you did not do
function ownFact() {
  const H = (store.get().history || []).filter(h => h && typeof h.d === 'string'); if (H.length < 2) return null;
  const best = k => H.filter(h => Number.isFinite(h[k]) && h[k] > 0).sort((a, b) => b[k] - a[k])[0], on = h => { const d = new Date(h.d.slice(0, 10)); return isNaN(d) ? '' : ` on ${d.toLocaleDateString('en-GB', {day: 'numeric', month: 'long'})}`; };
  const a = best('longest'), b = best('rot'), out = []; if (a) out.push(`Your longest flight so far: ${fmt(a.longest, 2)} s${on(a)}.`); if (b && b.rot > 0.4) out.push(`Your fastest spin so far: ${fmt(b.rot, 2)} turns a second${on(b)}.`);
  return out.length ? ['You', out[Math.floor(tipI / 4) % out.length]] : null;
}
function nextTip() { const own = tipI % 4 === 2 ? ownFact() : null, [h, t] = own || TIPS[tipI % TIPS.length]; tipI++; $('tipBox').innerHTML = `<b>${esc(h)}</b>${esc(t)}`; }
$('analyseBtn').addEventListener('click', run);
$('rcBtn').addEventListener('click', recalc);
$('cancelBtn').addEventListener('click', () => { S.cancel = true; });
const pv = $('pv'), pctx = pv.getContext('2d');
// Lines and joint dots scale with the body's size in the picture (bodyPx: torso length on screen), so a far-away
// athlete gets a fine skeleton instead of dots bigger than their joints. lw is the most they can be.
function drawSkeleton(ctx, m, lm, color, glow, lw, dashed, bodyPx) {
  if (!bodyPx) { const a = m.to((lm[11][0] + lm[12][0]) / 2, (lm[11][1] + lm[12][1]) / 2), b = m.to((lm[23][0] + lm[24][0]) / 2, (lm[23][1] + lm[24][1]) / 2); bodyPx = Math.hypot(a[0] - b[0], a[1] - b[1]); }
  lw = Math.max(1, Math.min(lw || 3, bodyPx * 0.045));
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = lw; if (dashed) ctx.setLineDash([lw * 2, lw * 2]);
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = Math.min(12, lw * 4); }
  ctx.beginPath(); for (const [a, b] of CONN) { const p = m.to(lm[a][0], lm[a][1]), q = m.to(lm[b][0], lm[b][1]); ctx.moveTo(...p); ctx.lineTo(...q); } ctx.stroke();
  ctx.setLineDash([]); ctx.fillStyle = '#fff'; ctx.shadowBlur = 0; for (const i of [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) { const p = m.to(lm[i][0], lm[i][1]); ctx.beginPath(); ctx.arc(p[0], p[1], lw * 0.9, 0, 7); ctx.fill(); }
  ctx.restore();
}
// Flips are checked once more with the precise model, only where the tracker itself saw the body upside down (and 0.3 s
// around it), and only the frames that were hard to see. A frame is replaced only when the precise result fits clearly better.
function flipFrames(tr) {
  const up = f => { const L = f.lm; return (L[11][1] + L[12][1] - L[23][1] - L[24][1]) / Math.max(1, Math.max(...L.map(p => p[1])) - Math.min(...L.map(p => p[1]))); }, inv = tr.frames.map(f => !!(f.ok && f.lm && up(f) > 0.12)), pad = Math.round(((S.src && S.src.fps) || 60) * 0.3);
  if (inv.filter(Boolean).length < 3) return null;
  const on = new Set(); inv.forEach((v, i) => { if (v && (inv[i - 1] || inv[i + 1])) for (let k = Math.max(0, i - pad); k <= Math.min(inv.length - 1, i + pad); k++) on.add(tr.frames[k].index); });
  return on.size ? i => on.has(i) : null;
}
async function refineFlips(tr, clip, cn) {
  const hint = flipFrames(tr); if (!hint || S.model === 2 || !PW.worker) return 0;
  // only the hard frames inside the flip stretch: not found, unsure, or body not upright (plus 3 frames around them)
  const upright = f => { const L = f.lm; if (!L) return false; const sx = (L[11][0] + L[12][0]) / 2 - (L[23][0] + L[24][0]) / 2, sy = (L[11][1] + L[12][1]) / 2 - (L[23][1] + L[24][1]) / 2; return -sy > Math.abs(sx) * 1.2; };
  const hard = tr.frames.map(f => f.index != null && hint(f.index) && (!f.ok || (f.score || 0) < 0.6 || !upright(f)));
  const want = new Map(); tr.frames.forEach((f, i) => { if (f.index != null && hard.slice(Math.max(0, i - 3), i + 4).some(Boolean) && hint(f.index)) want.set(f.index, i); });
  if (want.size < 5) return 0;
  // An optional extra pass, so it has a time limit: it must never hold up the analysis. Whatever it improved
  // before the limit is kept. A detection that hangs ends the pass instead of restarting the big model.
  const until = performance.now() + 30000, txt = $('procTxt');
  txt.textContent = `Clip ${cn}: loading the precise model to check the complex movement…`;
  if (!(await PW.start(2))) { await PW.start(1); return 0; }
  if (S.cancel) { await PW.start(1); return 0; }
  PW.noRestart = true; PW.stuck = false; let done = 0;
  const keys = [...want.keys()], a = Math.min(...keys), b = Math.max(...keys), cv = document.createElement('canvas'); cv.width = S.W; cv.height = S.H; const cx = cv.getContext('2d');
  const near = i => { for (let d = 0; d < 30; d++) for (const j of [i - d, i + d]) { const f = tr.frames[j]; if (f && f.ok && f.lm) return f.lm; } return null; };
  let better = 0;
  try {
    for await (const {frame, index} of S.src.frames(a, b)) {
      if (S.cancel || PW.stuck || performance.now() > until) { frame.close(); break; }
      const i = want.get(index); if (i == null) { frame.close(); continue; }
      txt.textContent = `Clip ${cn}: checking the complex movement with the precise model · frame ${++done} of ${want.size}`;
      S.src.draw(cx, frame, S.W, S.H); frame.close();
      const f = tr.frames[i], ref = f.ok && f.lm ? f.lm : near(i); if (!ref) continue;
      const xs = ref.map(p => p[0]), ys = ref.map(p => p[1]), size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 1.7 + 30;
      const c0 = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2], roi = {x: c0[0] - size / 2, y: c0[1] - size / 2, w: size};
      let best = null;
      for (const rot of [0, 180, 90, 270]) { if (rot === 90 && best && best.score >= 0.5) break; if (S.cancel || PW.stuck || performance.now() > until) break; const d = await detect(cv, roi, rot, true); if (d && (!best || d.score > best.score)) best = {...d, rot}; }
      if (!best) continue;
      const bx = best.lm.map(p => p[0]), by = best.lm.map(p => p[1]), c1 = [(Math.max(...bx) + Math.min(...bx)) / 2, (Math.max(...by) + Math.min(...by)) / 2];
      if (Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) > size * 0.35) continue; // someone else
      if (!f.ok || best.score > (f.score || 0) + 0.05) {
        const cands = [{lm: best.lm, w: best.w, score: best.score, rot: best.rot}, ...(f.cands || [])];
        Object.assign(f, {ok: true, lm: best.lm, w: best.w, score: best.score, how: 'precise', cands}); better++;
      }
    }
  } finally { PW.noRestart = false; PW.stuck = false; await PW.start(1); }
  return better;
}
async function run() { AirVideo.awake(true); try { await analyseClips(); } finally { AirVideo.awake(false); } } // the screen stays on while it works
async function analyseClips() {
  const d0 = store.get(); d0.height = +$('height').value; d0.mass = $('mass').value ? +$('mass').value : null; store.set(d0);
  show('proc'); S.cancel = false; teaserReset(); nextTip(); clearInterval(tipTimer); tipTimer = setInterval(nextTip, 7000);
  pv.width = Math.min(720, S.W); pv.height = Math.round(pv.width * S.H / S.W);
  const pm = {to: (x, y) => [x * pv.width / S.W, y * pv.height / S.H]};
  if (!PW.worker && !PW.failed && typeof Worker !== 'undefined') {
    // First run on this device: compare GPU and CPU on a real crop of the athlete, keep the faster
    const c0 = S.clips.find(c => c.include && c.start && c.preview);
    if (c0) {
      const lm = c0.start.lm, xs = lm.map(p => p[0]), ys = lm.map(p => p[1]), size = AirTracker.bodySize(lm) * 1.6 + 30;
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, oc = new OffscreenCanvas(384, 384), ox = oc.getContext('2d');
      ox.drawImage(c0.preview, cx - size / 2, cy - size / 2, size, size, 0, 0, 384, 384); PW.sample = oc;
      $('procTxt').textContent = 'Finding the fastest way to run the tracker on this device (first time only)…';
      await PW.start(S.model || 1);
    }
  }
  try { await useModel(S.model); } catch (e) { S.model = 1; toast(e.message); await PW.start(1); }
  const clips = S.clips.filter(c => c.include), total = clips.reduce((s, c) => s + c.b - c.a + 1, 0);
  let doneFrames = 0; const t0 = performance.now(); S.results = [];
  try {
    for (let ci = 0; ci < clips.length; ci++) {
      const clip = clips[ci], cn = S.clips.indexOf(clip) + 1;
      if (ci > 0) { $('procTxt').textContent = `Clip ${cn}: getting the tracker ready…`; await restartPose(); }
      $('procTitle').textContent = `Tracking clip ${cn}`;
      // Skip standing still at the start and end (keeps 0.5 s), and track at 1080p unless the athlete is small.
      // 0.3 s of context on each side of your trim (if the video has it): a takeoff or landing right at the edge
      // needs the moment before/after it to be measured
      const lead = Math.round((S.src.fps || 60) * 0.3), lo = clip.lo ?? clip.a, hi = clip.hi ?? clip.b;
      const tc = trimClip({...clip, a: Math.max(lo, clip.a - lead), b: Math.min(hi, clip.b + lead)}), big = clip.start && AirTracker.bodySize(clip.start.lm) >= 0.22 * Math.max(S.W, S.H);
      const sc = big ? Math.min(1, 1920 / Math.max(S.W, S.H)) : 1, W2 = Math.round(S.W * sc), H2 = Math.round(S.H * sc);
      const scl = (lm, f) => lm && lm.map(p => [p[0] * f, p[1] * f, p[2]]);
      const st0 = clip.start ? {index: Math.max(tc.a, Math.min(tc.b, clip.start.index)), lm: scl(clip.start.lm, sc)} : null;
      const pm2 = {to: (x, y) => [x * pv.width / W2, y * pv.height / H2]};
      const tr = await AirTracker.trackClip({src: S.src, clip: {...clip, a: tc.a, b: tc.b}, scan: S.scan, W: W2, H: H2, focal: clip.cam && clip.cam.f * sc, start: st0, stride: SPEEDS[S.speed].stride,
        detect, cancelled: () => S.cancel,
        onStatus: t => { $('procTxt').textContent = `Clip ${cn}: ${t}`; },
        onFrame: (k, n, info) => {
          const all = doneFrames + k, el = (performance.now() - t0) / 1000, eta = el / all * (total - all);
          if (k % 3 === 0) { pctx.drawImage(info.proc, 0, 0, pv.width, pv.height); if (info.lm) drawSkeleton(pctx, pm2, info.lm, '#c4ff3e', true, 3); }
          $('procBar').style.width = (all / total * 100).toFixed(1) + '%';
          $('procTxt').textContent = `Clip ${cn}: frame ${k} of ${n} · ${info.stats.refinds} re-found, ${info.stats.rotated} upside-down retries · about ${Math.ceil(eta / 60)} min left`;
          if (k % 90 === 0) teaser(info.frames, clip, sc, S.src.fps || 60, info.camShift, cn);
        }});
      doneFrames += clip.b - clip.a + 1; $('procBar').style.width = (doneFrames / total * 100).toFixed(1) + '%'; // trimmed still parts count as done
      if (S.cancel) throw new Error('cancelled');
      if (sc !== 1) for (const f of tr.frames) { if (f.lm) f.lm = scl(f.lm, 1 / sc); if (f.cands) f.cands = f.cands.map(c => ({...c, lm: scl(c.lm, 1 / sc)})); if (f.cam) f.cam = f.cam.map(v => v / sc); }
      // Handheld camera: express every pose in a steadied picture (camera pan removed), so a planted foot stays still
      // in the numbers. The overlay adds the pan back when drawing on the moving video.
      tr.stats.precise = await refineFlips(tr, clip, cn);
      if (S.cancel) throw new Error('cancelled'); // Cancel means stop: never go on to results
      const handheld = (tr.stats.cameraMoved || 0) / (sc || 1) > 0.01 * Math.max(S.W, S.H);
      tr.stats.handheld = handheld;
      if (handheld) { const c0 = tr.frames[0].cam; for (const f of tr.frames) { const dx = f.cam[0] - c0[0], dy = f.cam[1] - c0[1]; f.camOff = [dx, dy]; const mv = lm => lm && lm.map(p => [p[0] - dx, p[1] - dy, p[2]]); if (f.lm) f.lm = mv(f.lm); if (f.cands) f.cands = f.cands.map(c => ({...c, lm: mv(c.lm)})); } }
      tr.stats.speed = S.speed; tr.stats.trimmed = (S.scan.times[tc.a] - S.scan.times[clip.a]) + (S.scan.times[clip.b] - S.scan.times[tc.b]); tr.stats.scale = sc;
      $('procTxt').textContent = `Clip ${cn}: checking that the movement is consistent…`;
      await new Promise(r => setTimeout(r, 20));
      $('procTxt').textContent = `Clip ${cn}: analysing physics…`;
      await new Promise(r => setTimeout(r, 20));
      const R1 = physicsFor(tr.frames, clip, cn, tr.stats, +$('height').value / 100, $('mass').value ? +$('mass').value : null);
      try { $('procTxt').textContent = `Clip ${cn}: listening to the landings…`; R1.audio = await S.src.audioEnvelope(Math.max(0, R1.series[0].time - 0.3), R1.series[R1.series.length - 1].time + 0.5); } catch (e) { R1.audio = null; }
      S.results.push(withInsights(R1));
      if (S.cancel) throw new Error('cancelled');
    }
  } catch (err) {
    clearInterval(tipTimer);
    if (err.message === 'cancelled') { show('clips'); return; }
    show('clips'); $('setupMsg').textContent = 'Analysis stopped: ' + (err.message || err); return;
  }
  clearInterval(tipTimer);
  { const d = store.get(), ms = (performance.now() - t0) / Math.max(1, total); if (ms > 1 && ms < 2000) { d.msPerFrame = d.msPerFrame ? Math.round(0.6 * d.msPerFrame + 0.4 * ms) : Math.round(ms); store.set(d); } }
  showResults();
}

const max2 = (a, b) => Number.isFinite(a) ? (Number.isFinite(b) ? Math.max(a, b) : a) : b;
/* ---------- Move quality: share of frames the safeguard kept (balanced bar: 50%) ---------- */
function moveQuality(m, R) { const n = m.b - m.a + 1; let bad = 0; for (let i = m.a; i <= m.b; i++) if (R.series[i] && R.series[i].est) bad++; return 1 - bad / n; }
const QBAR = 0.5, good = m => !Number.isFinite(m.quality) || m.quality >= QBAR;

/* ---------- Results ---------- */
const hud = $('hud'), hctx = hud.getContext('2d');
const deg = r => r * 180 / Math.PI;
// Project a world point back to processing pixels (inverse of the engine's camera model).
const pans = R => R._pans != null ? R._pans : (R._pans = !!(R.tracked && R.tracked.some(f => f.camOff && (f.camOff[0] || f.camOff[1]))));
function projector(R) {
  const cam = R.camera, k = R.cal.k || 1, Rc = R.cal.R, Rw = R.Rw;
  const T = M => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]], mv = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  // Handheld clips: the phone turns to follow the athlete, so the point is seen through the camera as it was turned in
  // the frame on screen (R.curOff). With the view held at the first frame (R._lockOff), points beyond that frame's edges
  // are laid out as in a panorama, so a long line stays in proportion.
  const T0 = T(Rw), RcT = Rc && T(Rc), pin = q => [cam.cx + cam.f * q[0] / q[2], cam.cy + cam.f * q[1] / q[2]], edge = Math.atan(cam.cx / cam.f);
  let key = null, Mt = T0;
  return p => {
    let q = p.map(x => x / k); if (RcT) q = mv(RcT, q);
    if (R._lockOff) {
      if (!pans(R)) return pin(mv(T0, q));
      const a = Math.atan2(q[0], -q[2]), e = a - Math.max(-edge, Math.min(edge, a)), c = Math.cos(e), s = Math.sin(e), r = pin(mv(T0, [c * q[0] + s * q[2], q[1], -s * q[0] + c * q[2]]));
      return [r[0] + cam.f * e, r[1]];
    }
    const o = R.curOff; if (o !== key) { key = o; Mt = o ? T(Engine3D.frameRotation(Rw, o, cam.f)) : T0; }
    return pin(mv(Mt, q));
  };
}
// How far each move's numbers can be trusted, from checks that cost nothing: how much was tracked, whether the flight
// falls at real gravity, whether the limbs kept their lengths, and how much of the move ran towards the camera.
function moveConfidence(m, R) {
  const why = []; let score = 1 - (m.estimatedShare || 0);
  if ((m.estimatedShare || 0) > 0.2) why.push(`${Math.round(m.estimatedShare * 100)}% of it was hidden and filled in`);
  if (Number.isFinite(m.gRatio)) { const off = Math.abs(m.gRatio - 1); if (off > 0.35) { score *= 0.55; why.push(`falls at ${fmt(m.gFit, 1)} m/s² instead of 9.8`); } else if (off > 0.2) { score *= 0.8; why.push(`falls at ${fmt(m.gFit, 1)} m/s² instead of 9.8`); } }
  if ((m.depthShare || 0) > 0.4) { score *= 0.8; why.push('much of it moves towards or away from the camera'); }
  if (Number.isFinite(m.boneCV) && m.boneCV > 0.18) { score *= 0.85; why.push('the pose was unsteady'); }
  if ((R.fs || 60) < 100 && m.kind === 'flight' && Number.isFinite(m.landingPeak)) why.push('landing peaks need 120 fps or more to be sharp');
  return {level: score >= 0.75 ? 'High' : score >= 0.5 ? 'Medium' : 'Low', why};
}
function moveRows(m, R) {
  const rows = [];
  const add = (k, v, u) => { if (v !== '–' && v != null) rows.push([k, v, u]); };
  add('Duration', fmt(m.duration, 2), 's');
  { const c = moveConfidence(m, R); add('Confidence', c.level + (c.why.length ? ': ' + c.why.join('; ') : ''), ''); }
  if (Number.isFinite(m.gFit)) add('Gravity check', `${fmt(m.gFit, 1)} m/s² (real: 9.8)`, '');
  if (m.kind === 'flight') {
    add('Takeoff', `${fmt(m.takeoffSpeed, 1)} m/s at ${fmt(m.takeoffAngle, 0)}°`, '');
    if (Number.isFinite(m.jumpHeight)) add('Jump height (from flight time)', fmt(m.jumpHeight, 2), 'm'); else if (m.rise > 0.05) add('Rise', fmt(m.rise, 2), 'm');
    if (m.drop > 0.05) add('Drop', fmt(m.drop, 2), 'm');
    add('Distance (body)', fmt(m.distance, 2), 'm');
    if (Number.isFinite(m.feetDistance)) add('Feet travel', fmt(m.feetDistance, 2), 'm');
    if (Number.isFinite(m.feetDrop) && Math.abs(m.feetDrop) > 0.1) add(m.feetDrop > 0 ? 'Feet drop' : 'Feet climb', fmt(Math.abs(m.feetDrop), 2), 'm');
    add('Impact speed', fmt(m.impactSpeed, 1), 'm/s');
    if (Number.isFinite(m.absorbDepth) && !m.landingEstimated) {
      add('Absorption', `${fmt(m.absorbDepth * 100, 0)} cm in ${fmt(m.landingStop, 2)} s`, '');
      if (Number.isFinite(m.kneeBend)) add('Deepest knee bend', `${fmt(m.kneeBend, 0)}° (L ${fmt(m.kneeBendL, 0)}° · R ${fmt(m.kneeBendR, 0)}°)`, '');
      if (Number.isFinite(m.touchdownGapMs)) add('Feet touched down', m.touchdownGapMs < 20 ? 'together' : `${fmt(m.touchdownGapMs, 0)} ms apart`, '');
      if (Number.isFinite(m.kneeAnkleRatio)) add('Knees at landing', m.kneeAnkleRatio < 0.8 ? `moving inward (ratio ${fmt(m.kneeAnkleRatio, 2)})` : `in line (ratio ${fmt(m.kneeAnkleRatio, 2)})`, '');
    }
    if (Number.isFinite(m.landingAvg)) add(`Landing on ${m.landingWith}${m.landingEstimated ? ' (estimated)' : ''}`, `${m.landingEstimated ? '≈' : ''}${fmt(m.landingAvg, 1)} avg · ${fmt(m.landingPeak, 1)} peak`, 'BW');
    if (m.peakOmega > 150) {
      add(m.flipTurns ? `Flip speed (${m.flipTurns} full turn${m.flipTurns > 1 ? 's' : ''})` : 'Flip speed', fmt(m.peakFlip / 360, 2), 'rev/s'); if (!m.twistUnsure) add('Twist speed', fmt(m.peakTwist / 360, 2), 'rev/s'); add('Side speed', fmt(m.peakSide / 360, 2), 'rev/s');
      add('Tuck tightness', fmt(m.minTuck * 100, 0), '% of straight'); add('Centrifugal g, head', fmt(m.peakGHead, 1), 'g'); add('Centrifugal g, feet', fmt(m.peakGFeet, 1), 'g');
    }
    add('Fastest foot', fmt(m.peakFoot, 1), 'm/s'); add('Fastest hand', fmt(m.peakHand, 1), 'm/s');
  } else if (m.kind === 'swing') {
    add('Grip force (measured)', fmt(m.peakGrip, 1), 'BW'); add('Grip force (swing model)', fmt(m.peakGripModel, 1), 'BW');
    add('Peak centrifugal', fmt(m.peakCentrifugal, 2), 'g'); add('Swing radius', fmt(m.radius, 2), 'm'); add('Amplitude', fmt(m.amplitude, 0), '°');
    if (Number.isFinite(m.halfPeriod)) add('Swing rhythm', fmt(m.halfPeriod, 2), 's per half-swing');
    if (Number.isFinite(m.releaseSpeed)) add('Release', `${fmt(m.releaseSpeed, 1)} m/s at ${fmt(m.releaseAngle, 0)}°`, '');
    if (R.massGiven) add('Grip force', fmt(m.peakGrip * R.mass * 9.81 / 10, 0) + '0', 'N');
    add('Fastest foot', fmt(m.peakFoot, 1), 'm/s');
  } else {
    add('Force', `${fmt(m.avgForce, 1)} avg · ${fmt(m.peakForce, 1)} peak`, 'BW');
    if (R.massGiven) add('Peak force', fmt(m.peakForceN, 0), 'N');
    if (m.limbsInContact && m.limbsInContact.length) add('Per limb (wide estimate)', fmt(m.forcePerLimb, 1), `BW · ${m.limbsInContact.map(x => x.replace(/^l/, 'left ').replace(/^r/, 'right ').toLowerCase()).join(', ')}`);
    if (R.massGiven) add('Peak power', fmt(m.peakPower, 0), 'W'); else add('Peak power', fmt(m.peakPower / R.mass, 1), 'W/kg');
    add('Fastest foot', fmt(m.peakFoot, 1), 'm/s'); add('Fastest hand', fmt(m.peakHand, 1), 'm/s');
    if (m.peakFootRel > 4) add('Kick speed (vs body)', fmt(m.peakFootRel, 1), 'm/s');
  }
  return rows;
}
// Consistency check + physics from saved tracking. Tracking is the slow part, so changing height or mass
// afterwards only re-runs this (about a second).
function physicsFor(tracked, clip, cn, stats, heightM, massKg) {
  const cc = AirConsistency.check(tracked);
  const frames = cc.frames.map(f => { const g = {...f}; delete g.cands; return g; });
  // Did the tracker itself see the body upside down (hips above the shoulders) for a while? Then a long flight that starts and
  // ends upright was a flip, even when those frames were too unsure to measure from (filmed from behind, motion blur).
  const turned = tracked.map(f => { const L = f.ok && f.lm; if (!L || (f.score || 0) < 0.6) return false; const d = (L[11][1] + L[12][1] - L[23][1] - L[24][1]) / 2; return d > 0.8 * Math.hypot((L[11][0] + L[12][0] - L[23][0] - L[24][0]) / 2, d) && d > 0; }), need = Math.max(4, 0.08 * (S.src && S.src.fps || 60));
  const R = Engine3D.analyseLine(frames, clip.cam, {heightM, massKg, flipHint: (a, b) => { let n = 0; for (let i = a; i <= b; i++) if (turned[i]) n++; return n >= need; }});
  R._in = {frames, cam: clip.cam, opt: {heightM, massKg}};
  R.clip = clip; R.clipNo = cn; R.stats = stats; R.massGiven = massKg != null; R.tracked = tracked; R.consistency = cc.stats;
  R.raw = tracked.map(f => { const g = {...f}; delete g.cands; return g; });
  R.excluded = cc.frames.map(f => f.how === 'excluded');
  R.mass = massKg || 75;
  for (const m of R.moves) m.quality = moveQuality(m, R);
  return R;
}
function recalc() {
  const h = +$('rcHeight').value, mkg = $('rcMass').value ? +$('rcMass').value : null;
  if (!(h >= 120 && h <= 220)) { toast('Enter a height between 120 and 220 cm.'); return; }
  $('height').value = h; $('mass').value = mkg || '';
  const d = store.get(); d.height = h; d.mass = mkg; store.set(d);
  const t0 = performance.now();
  S.results = S.results.map(R => { const N = physicsFor(R.tracked, R.clip, R.clipNo, R.stats, h / 100, mkg); N.audio = R.audio; return withInsights(N); });
  selectClip(Math.min(S.sel, S.results.length - 1));
  toast(`Recalculated in ${((performance.now() - t0) / 1000).toFixed(1)} s, no new tracking needed.`);
}
/* ---------- Instant sample: a real line, tracked ahead of time (data in sample-line.js) ---------- */
function sampleLineFrames(D) {
  return D.f.map((f, index) => {
    if (!f) return {t: index / 60, index, ok: false, how: 'lost'};
    const [t, sc, off, L, Wm] = f, lm = [], w = [], dx = off[0] / 10, dy = off[1] / 10;
    for (let j = 0; j < 33; j++) { lm.push([L[j * 3] / 10 - dx, L[j * 3 + 1] / 10 - dy, L[j * 3 + 2] / 10]); /* steadied picture, like live tracking */ w.push([Wm[j * 3] / 1000, Wm[j * 3 + 1] / 1000, Wm[j * 3 + 2] / 1000]); }
    return {t, index, ok: true, lm, w, score: sc / 100, how: 'tracked', camOff: [dx, dy], cam: [dx, dy]};
  });
}
function showResults() {
  S.view = 'video'; S.skel = 'frame'; setView(null, null, true);
  const tabs = S.results.map((R, k) => `<button role="tab" aria-selected="${k === 0}" data-k="${k}">Clip ${R.clipNo}</button>`).join('');
  $('tabs').innerHTML = tabs + (S.results.length > 1 ? '' : '');
  for (const b of $('tabs').querySelectorAll('button')) b.addEventListener('click', () => selectClip(+b.dataset.k));
  for (const R of S.results) R.mass = $('mass').value ? +$('mass').value : 75;
  $('rcHeight').value = $('height').value; $('rcMass').value = $('mass').value;
  const rec = S.isSample ? {unlocked: [], done: []} : recordLine(); if (!S.isSample) { addHabits(); storeProofs(); } renderProgress();
  const msgs = S.isSample ? [] : [...(rec.unlocked.length ? ['Unlocked: ' + rec.unlocked.join(', ')] : []), ...rec.done.map(x => 'Challenge done: ' + x), ...checkBattlesAndWeekly({...lineSummary(), ...insightSummary()})];
  if (msgs.length) setTimeout(() => toast(msgs.join(' · ')), 700);
  $('expertBox').classList.toggle('hidden', !$('expert').checked);
  $('resBattle').classList.toggle('hidden', !!S.isSample);
  show('res'); rateReset(); selectClip(0); setupDownloads();
}
/* ---------- One-tap rating (kept on this device; listed in Your data, exported and deleted with the rest) ---------- */
const RATE = {at: -1};
function rateReset() { RATE.at = -1; for (const b of document.querySelectorAll('#rateBox button')) b.setAttribute('aria-pressed', 'false'); $('rateWhy').classList.add('hidden'); $('rateMsg').textContent = 'One tap. Saved on this phone only.'; }
function rateSave(patch) {
  const d = store.get(), list = Array.isArray(d.ratings) ? d.ratings : [];
  if (RATE.at < 0 || RATE.at >= list.length) { list.push({d: new Date().toISOString().slice(0, 10), s: 0, why: null, sport: S.sport || 'parkour', sample: !!S.isSample}); RATE.at = list.length - 1; }
  Object.assign(list[RATE.at], patch); d.ratings = list.slice(-100); RATE.at = Math.min(RATE.at, d.ratings.length - 1);
  return store.set(d);
}
for (const b of document.querySelectorAll('#rateBox .stars button')) b.addEventListener('click', () => {
  const r = +b.dataset.r; for (const x of document.querySelectorAll('#rateBox .stars button')) x.setAttribute('aria-pressed', String(+x.dataset.r === r));
  $('rateMsg').textContent = rateSave({s: r}) ? 'Thanks! Saved on this phone.' : 'Could not save: the browser storage is full.'; $('rateWhy').classList.remove('hidden');
});
for (const b of document.querySelectorAll('#rateWhy button')) b.addEventListener('click', () => {
  const on = b.getAttribute('aria-pressed') !== 'true'; for (const x of document.querySelectorAll('#rateWhy button')) x.setAttribute('aria-pressed', String(on && x === b));
  rateSave({why: on ? b.dataset.w : null}); $('rateMsg').textContent = 'Thanks, noted.';
});

/* ---------- Headline number: the one figure people see first ---------- */
function renderHero(sm, P, R) {
  const deep = R && R.conf && R.conf.depthVaries; // moving towards or away from the camera: heights are the least certain number, so they are not headlined
  const ok = v => Number.isFinite(v) && v > 0;
  const cand = [
    ok(sm.longest) && sm.flights ? {k: 'Longest time in the air', v: fmt(sm.longest, 2), u: 's', n: sm.longest, p: P && P.longest} : null,
    ok(sm.peakForce) ? {k: 'Peak landing', v: fmt(sm.peakForce, 1), u: '× body weight', n: sm.peakForce, p: P && P.peakForce, low: true} : null,
    !deep && ok(sm.jump) && sm.jump >= 0.15 ? {k: 'Jump height', v: fmt(sm.jump, 2), u: 'm', n: sm.jump, p: P && P.jump} : null,
    ok(sm.rot) && sm.rot > 0.4 ? {k: 'Fastest rotation', v: fmt(sm.rot, 2), u: 'rev/s', n: sm.rot, p: P && P.rot} : null,
    ok(sm.peakSpeed) ? {k: 'Top speed', v: fmt(sm.peakSpeed, 1), u: 'm/s', n: sm.peakSpeed, p: P && P.peakSpeed} : null,
    ok(sm.grip) ? {k: 'Peak grip force', v: fmt(sm.grip, 1), u: '× body weight', n: sm.grip, p: P && P.grip} : null,
  ].filter(Boolean);
  if (!cand.length) { $('heroStat').innerHTML = ''; return; }
  const dl = c => Number.isFinite(c.p) ? `<div class="dlt">${(c.n - c.p >= 0 ? '+' : '') + (c.n - c.p).toFixed(c.u === 's' || c.u === 'm' ? 2 : 1)} vs last${(c.low ? c.n < c.p : c.n > c.p) ? ' ✓' : ''}</div>` : '';
  const [a, ...rest] = cand;
  $('heroStat').innerHTML = `<div class="big"><div class="k">${esc(a.k)}</div><div class="v">${esc(a.v)}<small>${esc(a.u)}</small></div>${dl(a)}</div>` +
    `<div class="sub">${rest.slice(0, 2).map(c => `<div>${esc(c.k)}<b>${esc(c.v)} <small class="small">${esc(c.u)}</small></b>${dl(c)}</div>`).join('')}</div>` +
    (S.isSample ? `<div class="samp"><b>This is the sample clip.</b> Your own jump gets the same numbers. <label class="btn go" for="file">Analyse your own video</label></div>` : '') +
    (S.isSample ? '' : `<div class="act"><button class="go" id="heroShare"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="margin-right:8px;vertical-align:-3px"><path d="M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>Share</button><button class="ghost" id="heroAgain">Try again</button></div>`);
  if ($('heroShare')) $('heroShare').addEventListener('click', shareCard);
  if ($('heroAgain')) $('heroAgain').addEventListener('click', () => $('againCmp').click());
}
function selectClip(k) {
  S.sel = k; S.selMove = -1; const R = S.results[k];
  for (const b of $('tabs').querySelectorAll('button')) b.setAttribute('aria-selected', +b.dataset.k === k);
  R.project = R.project || projector(R);
  const ser = R.series, mv = R.moves.filter(good);
  const flights = mv.filter(m => m.kind === 'flight'), swings = mv.filter(m => m.kind === 'swing');
  const maxOf = (arr, f) => { const v = arr.map(f).filter(Number.isFinite).sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * 0.98))] : NaN; };
  const P = S.compareNext && S.prev ? S.prev[k] : null;
  const chip = (k2, v, u, prevV, lowBetter) => `<div class="chip"><div class="k">${k2}</div><div class="v">${v}<small>${u}</small></div>${Number.isFinite(prevV) && v !== '–' ? `<div class="small">${(+v - prevV >= 0 ? '+' : '') + (+v - prevV).toFixed(1)} vs last${(lowBetter ? +v < prevV : +v > prevV) ? ' ✓' : ''}</div>` : ''}</div>`;
  const sm = {flights: flights.length, longest: maxOf(flights, m => m.duration), peakForce: max2(maxOf(ser.filter(s => !s.est), s => s.forceS), maxOf(flights.filter(m => Number.isFinite(m.landingPeak)), m => m.landingPeak)), peakSpeed: maxOf(ser.filter(s => !s.est), s => s.speed), jump: maxOf(flights, m => m.jumpHeight ?? m.rise), rot: maxOf(mv.filter(m => m.kind === 'flight'), m => m.peakOmega / 360), grip: maxOf(swings, m => m.peakGrip), foot: maxOf(mv, m => m.peakFoot)};
  R.summary = sm; renderHero(sm, P, R);
  $('chips').innerHTML = chip('Flights', String(sm.flights), '') + chip('Longest flight', fmt(sm.longest, 2), 's', P && P.longest) + chip('Peak contact force', fmt(sm.peakForce, 1), 'BW', P && P.peakForce, true) + chip('Top speed', fmt(sm.peakSpeed, 1), 'm/s', P && P.peakSpeed) +
    (Number.isFinite(sm.rot) && sm.rot > 0.4 ? chip('Fastest rotation', fmt(sm.rot, 2), 'rev/s', P && P.rot) : '') + (swings.length ? chip('Peak grip force', fmt(sm.grip, 1), 'BW', P && P.grip) : '') + chip('Fastest foot', fmt(sm.foot, 1), 'm/s', P && P.foot);
  const warn = [];
  const st = R.stats || {}, how = [];
  if (st.sample) how.push('This is the sample clip, a real line up a wall and back down. The body was found ahead of time so it opens at once, and nothing from it is saved');
  if (st.trimmed > 0.3) how.push(`${fmt(st.trimmed, 1)} s of standing still at the start and end was skipped`);
  if (st.interpolated) how.push(`${st.interpolated} calm frames were filled in between measured ones (${st.speed === 'fast' ? 'Fast' : st.speed === 'max' ? 'Max accuracy' : 'Balanced'} setting)`);
  if (st.handheld) how.push('The phone moved, so its movement was measured from the background and taken out');
  const more = how.map(x => x[0].toUpperCase() + x.slice(1) + '.'), pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (R.conf.estimatedFrames) { const pc = Math.round(R.conf.estimatedFrames / ser.length * 100), t = `${pl(R.conf.estimatedFrames, 'frame')} of ${ser.length} (${pc}%) could not be seen well, so the path there is filled in from the frames around it: striped on the timeline, a dashed trail on the video. They count in no number.`; (pc >= 15 ? warn : more).push(t); }
  if (R.moves.some(m => m.kind === 'flight' && m.duration >= 0.15 && !good(m))) warn.push('Jumps that were hidden for more than half the time are marked low quality and stay out of your records.');
  if (R.consistency && R.consistency.excluded) more.push(`${pl(R.consistency.excluded, 'impossible pose')} (a body cannot snap or teleport) ${R.consistency.excluded === 1 ? 'was' : 'were'} thrown out${R.consistency.switched ? `, and ${R.consistency.switched} swapped for a better one` : ''}.`);
  if (R.stats && R.stats.refinds) more.push(`You were lost and found again ${pl(R.stats.refinds, 'time')}.`);
  if (R.conf.depthVaries) warn.push('You move towards or away from the camera here. Speeds and forces in that direction are less certain.');
  if (!R.conf.gravityFlights) warn.push('There was no clear jump to check the scale against gravity, so distances rest on your height alone.');
  $('warnBox').classList.toggle('hidden', !warn.length); $('warnBox').innerHTML = warn.map(x => `<p>${esc(x)}</p>`).join('');
  $('howBox').classList.toggle('hidden', !more.length); $('howBoxTxt').innerHTML = more.map(x => `<p>${esc(x)}</p>`).join('');
  $('moves').innerHTML = R.ins && R.ins.climbing ? renderClimb(R) : renderSummary(R);
  $('insights').innerHTML = renderLanding(R) + renderMine(R) + renderInsights(R); renderRoute(R); howSure(R);
  if (typeof BEAT !== 'undefined' && BEAT.forR !== R) { beatOff(); $('beatSave').classList.add('hidden'); $('beatTxt').textContent = 'Your line as music, in time with the video: hard underground hip hop, turning into hard rock or metal when you land hard and move fast. Landings hit, the music muffles while you are in the air.'; }
  renderMoments(R);
  $('tips').innerHTML = tipsFor(R).map(x => `<li>${esc(x)}</li>`).join('');
  renderTimeline();
  $('scrub').min = ser[0].time; $('scrub').max = ser[ser.length - 1].time;
  vid2.playbackRate = S.rate;
  const go = () => seekTo(vid2, ser[0].time).then(() => sizeRes());
  if (vid2.readyState >= 1) go(); else vid2.addEventListener('loadedmetadata', go, {once: true});
}
/* ---------- Key moments and the clip summary ---------- */
const EVC = {takeoff: '#3ef2ff', landing: '#c4ff3e', catch: '#c4ff3e', swing: '#ff3ea5', flip: '#ffcf3e', pause: '#ff8a3e'};
const EVS = {takeoff: '▲', landing: '▼', catch: '▼', swing: '◆', flip: '↻', pause: '⏸'};
function momentsOf(R) {
  const ser = R.series, base = ser[0].time, ev = [];
  for (const m of R.moves.filter(good)) {
    if (m.kind === 'flight' && m.duration >= 0.15) {
      ev.push({i: m.a, kind: 'takeoff', label: m.mine && !m.flipTurns ? m.mine : 'Takeoff', val: Number.isFinite(m.takeoffSpeed) ? `${fmt(m.takeoffSpeed, 1)} m/s` : ''});
      if (m.flipTurns) ev.push({i: Math.round((m.a + m.b) / 2), kind: 'flip', label: m.mine || (m.flipTurns > 1 ? `${m.flipTurns} flips` : 'Flip'), val: `${fmt(m.peakFlip / 360, 1)} rev/s`});
      if (Number.isFinite(m.landingPeak)) ev.push({i: Math.min(ser.length - 1, m.b + 1), kind: m.landingWith === 'feet' ? 'landing' : 'catch', label: m.landingWith === 'feet' ? 'Landing' : 'Catch', val: `${fmt(m.landingPeak, 1)} BW${m.landingEstimated ? ' ≈' : ''}`});
    } else if (m.kind === 'swing' && m.duration >= 0.2) ev.push({i: Math.round((m.a + m.b) / 2), kind: 'swing', label: 'Swing', val: Number.isFinite(m.peakGrip) ? `${fmt(m.peakGrip, 1)} BW grip` : ''});
  }
  const I = R.ins || {};
  if (I.flow && I.flow.pauses) for (const p of I.flow.pauses) ev.push({i: p.i, kind: 'pause', label: 'Hesitation', val: `−${Math.round(p.drop * 100)}% speed`});
  const named = I.trampoline ? I.trampoline.bounces.filter(b => b.turns || b.halfTw).map(b => ({a: b.a, b: b.b, name: b.fig ? `${b.fig} · ${b.name.split(',')[0]}` : b.name})) : I.tricking ? I.tricking.tricks.map(x => ({a: x.i, b: x.end, name: x.name})) : [];
  for (const nm of named) { const e = ev.find(e => e.kind === 'flip' && e.i >= nm.a - 2 && e.i <= nm.b + 2); if (e) { if (!R.moves.some(m => m.mine === e.label)) e.label = nm.name; } else ev.push({i: Math.round((nm.a + nm.b) / 2), kind: 'flip', label: nm.name, val: ''}); }
  ev.sort((a, b) => a.i - b.i);
  return ev.filter((e, k) => !k || e.i - ev[k - 1].i > R.fs * 0.06 || e.kind !== ev[k - 1].kind).map(e => ({...e, t: base + ser[e.i].t}));
}
async function renderMoments(R) {
  const ev = R.moments = momentsOf(R), box = $('moments'), my = S.sel;
  box.innerHTML = ev.length ? ev.map((e, k) => `<button class="moment" style="--c:${EVC[e.kind]}" data-k="${k}"><canvas width="104" height="${Math.round(104 * S.H / S.W)}"></canvas><div><b>${EVS[e.kind]} ${esc(e.label)}</b>${fmt(e.t, 2)} s${e.val ? ' · ' + esc(e.val) : ''}</div></button>`).join('') : '<p class="small">No jumps, landings or swings found in this clip.</p>';
  box.querySelectorAll('.moment').forEach(b => b.addEventListener('click', () => { vid2.pause(); seekRes(ev[+b.dataset.k].t); }));
  // thumbnails, filled in one by one (decoding a frame takes a moment)
  const cvs = [...box.querySelectorAll('canvas')];
  for (let k = 0; k < ev.length; k++) {
    if (S.sel !== my) return;
    const fi = R.tracked && R.tracked[ev[k].i] ? R.tracked[ev[k].i].index : null; if (fi == null) continue;
    try { const c = await frameCanvas(fi); cvs[k].getContext('2d').drawImage(c, 0, 0, cvs[k].width, cvs[k].height); } catch (e) { /* thumbnail is optional */ }
  }
}
/* ---------- Landing: score out of 10, and where the energy went (ankles, knees, hips) ---------- */
const JOINTS = ['Ankles', 'Knees', 'Hips'], JCOL = v => `hsl(${Math.round(75 - 75 * Math.min(1, v / 0.7))} 100% 60%)`; // lime = little, red = most of it
const landingsOf = R => R._land || (R._land = R.moves.filter(m => good(m)).map(m => ({m, s: HopExtras.landingScore(R, m), c: HopExtras.crumple(R, m), b: HopExtras.balance(R, m)})).filter(x => x.s || (x.c && x.c.ok) || x.b));
const pctJ = v => v < 0.1 ? 'under 10%' : `${Math.round(v * 20) * 5}%`; // rounded to 5: one camera cannot do better
// The evaluation bar: from just before touchdown, is this landing being won? Middle = you can stop here, right = your weight runs on, left = it falls back
const BALW = {back: 'BOUNCE', stuck: 'STICK', on: 'OVERSHOOT'}, BALC = {stuck: '#c4ff3e', on: '#3ef2ff', back: '#ff8a3e'};
function drawBalance(ctx, W, H, R, i, sc) {
  const L = landingsOf(R).find(x => x.b && i >= x.b.a && i <= x.b.b + R.fs * 0.3); if (!L) return;
  const B = L.b, w = Math.min(W * 0.72, 330 * sc), x0 = (W - w) / 2, h = 12 * sc, y = H - 34 * sc, mid = x0 + w / 2, X = v => mid + Math.max(-1, Math.min(1, v / 0.8)) * w / 2, wonI = B.won != null ? B.touch + B.won * R.fs : null, done = i >= (wonI != null ? Math.max(wonI, B.touch) : B.b - 2);
  ctx.save(); ctx.fillStyle = 'rgba(8,11,20,.78)'; ctx.fillRect(x0 - 10 * sc, y - 24 * sc, w + 20 * sc, 52 * sc);
  const g = ctx.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, '#ff8a3e'); g.addColorStop(0.38, '#1b2445'); g.addColorStop(0.62, '#1b2445'); g.addColorStop(1, '#3ef2ff'); ctx.fillStyle = g; ctx.fillRect(x0, y, w, h);
  ctx.fillStyle = '#c4ff3e'; if (done && B.result === 'stuck') { ctx.shadowColor = '#c4ff3e'; ctx.shadowBlur = 16 * sc; } ctx.fillRect(X(-0.08), y, X(0.08) - X(-0.08), h); ctx.shadowBlur = 0;
  const v = B.at(i), px = X(v); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#080b14'; ctx.lineWidth = 2 * sc; ctx.beginPath(); ctx.moveTo(px, y - 5 * sc); ctx.lineTo(px + 7 * sc, y + h / 2); ctx.lineTo(px, y + h + 5 * sc); ctx.lineTo(px - 7 * sc, y + h / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.textBaseline = 'alphabetic'; for (const [k, al, x] of [['back', 'left', x0], ['stuck', 'center', mid], ['on', 'right', x0 + w]]) { const hit = done && B.result === k; ctx.textAlign = al; ctx.fillStyle = hit ? BALC[k] : done ? 'rgba(154,166,200,.75)' : '#c9d3ee'; ctx.font = `700 ${(hit ? 15 : 11.5) * sc}px "Chakra Petch", sans-serif`; ctx.fillText(BALW[k], x, y - 8.5 * sc); }
  ctx.restore();
}
function balanceCard(R, B) {
  const W = 300, H = 96, n = B.v.length, X = k => 8 + k / (n - 1) * (W - 16), Y = v => H / 2 - Math.max(-1, Math.min(1, v / 0.8)) * (H / 2 - 6), T = B.touch - B.a, k = B.won != null ? T + B.won * R.fs : null, cm = v => Math.round(Math.abs(v) * 100);
  const how = B.result === 'stuck' ? (B.won <= 0 ? 'You were already in balance when your feet touched down.' : `Won ${fmt(B.won, 2)} s after touchdown: from there you could stop.`) : B.result === 'on' ? `Your weight ran ${cm(B.end)} cm ahead of your toes, so you had to move on. Perfect in the middle of a line. To stick it, land with your feet further in front of you.` : `Your weight ended ${cm(B.end)} cm behind your heels. Reach forward with your arms, or let your hips come over your feet sooner.`;
  return `<div style="margin:8px 0 2px;display:flex;justify-content:space-between"><b>Balance</b><b style="color:${BALC[B.result]}">${{stuck: 'Stick', on: 'Overshoot', back: 'Bounce'}[B.result]}</b></div><svg viewBox="0 0 ${W} ${H}" style="width:100%;display:block" role="img" aria-label="Balance from just before touchdown until just after"><rect x="0" y="0" width="${W}" height="${H}" rx="8" fill="#0c1124"/><rect x="0" y="${Y(0.08)}" width="${W}" height="${Y(-0.08) - Y(0.08)}" fill="#c4ff3e" opacity=".22"/><path d="M${X(T)} 0 V${H}" stroke="#56607e" stroke-dasharray="3 4"/><path d="M${B.v.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' L')}" fill="none" stroke="#e9f0ff" stroke-width="2.5" stroke-linejoin="round"/>${k != null ? `<circle cx="${X(k).toFixed(1)}" cy="${Y(B.v[Math.round(k)] || 0).toFixed(1)}" r="5.5" fill="#c4ff3e"/>` : ''}<g fill="#9aa6c8" font-size="10"><text x="${W - 8}" y="13" text-anchor="end">overshoot</text><text x="${W - 8}" y="${H - 6}" text-anchor="end">bounce</text><text x="${X(T) + 4}" y="${H - 6}">touchdown</text></g></svg><p class="small">${how}${B.legs > 0.15 ? ` Bringing your legs forward in the air won ${cm(B.legs)} cm of it before you landed.` : ''}</p>`;
}
function renderLanding(R) {
  if (R.ins && R.ins.climbing) return '';
  return landingsOf(R).slice(0, 4).map(({m, s, c, b}) => {
    const when = `${esc(m.name)}, lands at ${fmt(R.series[Math.min(m.b, R.series.length - 1)].time, 1)} s`;
    let body = `<p class="small" style="margin:0 0 6px">${when}</p>`;
    if (c && c.ok) { const top = c.share.indexOf(Math.max(...c.share)), g = (x, y, v) => `<circle cx="${x}" cy="${y}" r="${(5 + 13 * Math.sqrt(v)).toFixed(1)}" fill="${JCOL(v)}" opacity=".85"/>`;
      body += `<div class="crum"><svg viewBox="0 0 120 130" width="120" height="130" aria-hidden="true"><g fill="none" stroke="#9aa6c8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M66 38 L42 72 L80 82 L64 116 L84 118"/><path d="M64 44 L92 58"/></g><circle cx="74" cy="22" r="10" fill="#9aa6c8"/>${g(42, 72, c.share[2])}${g(80, 82, c.share[1])}${g(64, 114, c.share[0])}</svg><div>${[2, 1, 0].map(k => `<div class="srow"><span>${JOINTS[k]}</span><span class="v" style="color:${JCOL(c.share[k])}">${pctJ(c.share[k])}</span></div>`).join('')}</div></div><p class="small">Your ${JOINTS[top].toLowerCase()} took most of this landing. <button type="button" class="linkbtn seeLand" data-t="${R.series[Math.max(0, c.a - 2)].time}">See it on your body</button></p>`; }
    if (b) body += balanceCard(R, b);
    if (s) body += s.part.map(p => kv(p.name, `${p.pts} of 2`, esc(p.note))).join('');
    return `<div class="icard"><div class="ih"><h3>Landing</h3>${s ? `<b style="color:#c4ff3e">${fmt(s.score, s.score % 1 ? 1 : 0)}<small>/10</small></b>` : ''}</div>${s ? scoreBar(s.score * 10, '#c4ff3e') : ''}${body}<p class="small">${s ? 'Each check gives up to 2 points; checks the camera could not see are left out. ' : ''}${c && c.ok ? 'The split is an estimate from how much each joint folded while you sank.' : ''}</p></div>`;
  }).join('');
}
$('insights').addEventListener('click', e => { const b = e.target.closest('.seeLand'); if (!b) return; $('resStage').scrollIntoView({behavior: 'smooth', block: 'center'}); vid2.pause(); seekTo(vid2, +b.dataset.t).then(() => { vid2.playbackRate = S.rate; vid2.play().catch(() => {}); }); });
// On the video: the joints light up as they take the landing, and stay lit for a moment
function drawLanding(ctx, W, R, i, m, sc) {
  const L = landingsOf(R).find(x => x.c && x.c.ok && i >= x.c.a && i <= x.c.b + R.fs * 0.8); if (!L) return;
  const c = L.c, sh = c.at(i), fade = i <= c.b ? 1 : Math.max(0, 1 - (i - c.b) / (R.fs * 0.8)), J = jointsAt(R, i, m), T = J.T, all = [J.anL, J.anR, J.knL, J.knR, J.hipL, J.hipR];
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  [[J.anL, J.anR], [J.knL, J.knR], [J.hipL, J.hipR]].forEach((pr, k) => { const v = sh[k]; if (v < 0.05) return; for (const p of pr) { const r = T * (0.16 + 0.5 * Math.sqrt(v)), g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r), h = Math.round(75 - 75 * Math.min(1, v / 0.7)); g.addColorStop(0, `hsla(${h},100%,65%,${0.95 * fade})`); g.addColorStop(0.35, `hsla(${h},100%,55%,${0.55 * fade})`); g.addColorStop(1, `hsla(${h},100%,50%,0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); } });
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = fade; ctx.font = `700 ${14 * sc}px "Chakra Petch", sans-serif`; ctx.textBaseline = 'middle'; ctx.shadowColor = '#000'; ctx.shadowBlur = 5 * sc;
  const right = Math.max(...all.map(p => p[0])) + T * 0.45, left = Math.min(...all.map(p => p[0])) - T * 0.45, on = right + 145 * sc < W; ctx.textAlign = on ? 'left' : 'right'; let last = -1e9;
  [[J.hipL, J.hipR, 2], [J.knL, J.knR, 1], [J.anL, J.anR, 0]].forEach(([a, b, k]) => { if (sh[k] < 0.1) return; last = Math.max((a[1] + b[1]) / 2, last + 18 * sc); ctx.fillStyle = JCOL(sh[k]); ctx.fillText(`${JOINTS[k].toUpperCase()} ${Math.round(sh[k] * 20) * 5}%`, on ? right : left, last); });
  ctx.restore();
}
// A faint warm glow in hips, knees and ankles while the legs push off, stronger the harder the push
function drawPush(ctx, R, i, m) {
  const f = R.moves.find(x => x.kind === 'flight' && good(x) && x.duration >= 0.2 && i >= x.a - R.fs * 0.3 && i <= x.a + R.fs * 0.12); if (!f || R.series[i].est) return;
  const fade = i <= f.a ? 1 : 1 - (i - f.a) / (R.fs * 0.12), v = Math.max(0, Math.min(1, (R.series[Math.min(i, f.a)].forceS - 1.1) / 2.6)) * fade; if (v < 0.04) return;
  const J = jointsAt(R, i, m), T = J.T; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [p, w] of [[J.hipL, 0.8], [J.hipR, 0.8], [J.knL, 1], [J.knR, 1], [J.anL, 0.9], [J.anR, 0.9]]) { const r = T * (0.22 + 0.34 * v) * w, g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); g.addColorStop(0, `rgba(255,214,150,${0.42 * v})`); g.addColorStop(0.45, `rgba(255,120,150,${0.18 * v})`); g.addColorStop(1, 'rgba(255,62,165,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); }
  ctx.restore();
}
// The landing sight: from the moment the feet leave, a ring on the ground closes in on the spot where they come down
function sightsOf(R) {
  return R._sight || (R._sight = R.moves.filter(m => m.kind === 'flight' && good(m) && m.duration >= 0.25 && m.landingWith === 'feet' && m.b + 2 < R.series.length).map(m => { let p = [0, 0, 0], n = 0, lo = 1e9; for (let k = m.b + 1; k <= Math.min(R.series.length - 1, m.b + 4); k++) { if (R.series[k].est) continue; for (const j of [27, 28, 31, 32]) { const q = R.P[k][j]; p = [p[0] + q[0], p[1], p[2] + q[2]]; lo = Math.min(lo, q[1]); n++; } } return n >= 4 ? {m, at: [p[0] / n, lo - 0.03, p[2] / n]} : null; }).filter(Boolean));
}
function drawSight(ctx, R, i, m, sc) {
  const s = sightsOf(R).find(q => i >= q.m.a && i <= q.m.b + R.fs * 0.35); if (!s) return; setOff(R, i);
  const T = s.m.b - s.m.a, u = Math.min(1, (i - s.m.a) / T), down = i > s.m.b, fade = down ? 1 - (i - s.m.b) / (R.fs * 0.35) : Math.min(1, (i - s.m.a) / (R.fs * 0.06)), at = (r, a) => m.to(...R.project([s.at[0] + r * Math.cos(a), s.at[1], s.at[2] + r * Math.sin(a)])), arc = (r, a, b) => { ctx.beginPath(); for (let k = 0; k <= 10; k++) { const p = at(r, a + (b - a) * k / 10); k ? ctx.lineTo(...p) : ctx.moveTo(...p); } ctx.stroke(); };
  ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = 0.85 * fade; ctx.strokeStyle = down ? '#c4ff3e' : '#3ef2ff'; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 8 * sc; ctx.lineWidth = 2 * sc;
  const r = 0.24 + 0.5 * (1 - u) ** 1.5, tw = (1 - u) * 1.4; for (let k = 0; k < 4; k++) arc(r, tw + k * Math.PI / 2 + 0.25, tw + (k + 1) * Math.PI / 2 - 0.25); if (down) arc(0.24 + 0.5 * (1 - fade), 0, 2 * Math.PI);
  ctx.lineWidth = 1.5 * sc; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, p = at(0.05, a), q = at(0.15, a); ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke(); } ctx.restore();
}
/* ---------- How sure: the likely range of each headline number, filled in a moment after the results show ---------- */
const SURE = [['Longest flight', 'duration', 's', 2], ['Highest jump (centre of mass)', 'jumpHeight', 'm', 2], ['Biggest drop (feet)', 'feetDrop', 'm', 2], ['Longest jump (feet travel)', 'feetDistance', 'm', 2], ['Hardest landing', 'landingPeak', 'BW', 1]];
function howSure(R) {
  if (R.sure) { showSure(R); return; }
  if (R._sureOn || !R._in || typeof Worker === 'undefined' || R.series.length > 2400 || !R.moves.some(m => m.kind === 'flight')) return; R._sureOn = true;
  setTimeout(() => {
    if (!S.results.includes(R)) return; let w; try { w = new Worker('rangework.js'); } catch (e) { return; }
    const to = setTimeout(() => w.terminate(), 90000), end = () => { clearTimeout(to); w.terminate(); }, {f, cx, cy, down, k1} = R._in.cam;
    w.onmessage = e => { end(); if (!e.data.ok) { console.warn('range', e.data.message); return; } R.sure = e.data.list; if (S.results[S.sel] === R) showSure(R); }; w.onerror = end;
    w.postMessage({frames: R._in.frames, cam: {f, cx, cy, down, k1}, opt: R._in.opt, runs: 8, scale: Math.max(cx, cy) / 1920, sri: SRI});
  }, 1500);
}
function showSure(R) {
  const fl = R.moves.filter(m => good(m) && m.kind === 'flight' && m.duration >= 0.15);
  for (const [label, key, u, d] of SURE) {
    const top = fl.filter(m => Number.isFinite(m[key])).sort((a, b) => b[key] - a[key])[0], q = top && R.sure.find(z => Math.abs(z.t0 - top.t0) < 1e-6), r = q && q[key]; if (!r) continue;
    const row = [...$('moves').querySelectorAll('.srow')].find(e => e.firstElementChild && e.firstElementChild.textContent === label); if (!row || row.querySelector('.sure')) continue;
    if (Math.abs(parseFloat(row.querySelector('.v').textContent) - top[key]) > 0.06) continue; // the row shows another measure
    const c = document.createElement('span'); c.className = 'c sure'; c.textContent = `most likely between ${fmt(Math.max(0, r[0]), d)} and ${fmt(r[1], d)} ${u}`; row.append(c);
  }
}
function renderSummary(R) {
  const ser = R.series, mv = R.moves.filter(good), fl = mv.filter(m => m.kind === 'flight' && m.duration >= 0.15), sw = mv.filter(m => m.kind === 'swing');
  const lands = fl.filter(m => Number.isFinite(m.landingPeak)), feetLands = lands.filter(m => m.landingWith === 'feet' && !m.landingEstimated);
  const tracked = ser.filter(x => !x.est), mx = (a, f) => { const v = a.map(f).filter(Number.isFinite); return v.length ? Math.max(...v) : NaN; }, avg = (a, f) => { const v = a.map(f).filter(Number.isFinite); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : NaN; };
  const p95 = (a, f) => { const v = a.map(f).filter(Number.isFinite).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length * 0.98)] : NaN; };
  const row = (label, v, unit, ctx) => Number.isFinite(v) ? `<div class="srow"><span>${label}</span><span class="v">${fmt(v, unit === 's' || unit === 'm' ? 2 : 1)} ${unit}</span>${ctx ? `<span class="c">${ctx}</span>` : ''}</div>` : '';
  const flips = fl.reduce((q, m) => q + (m.flipTurns || 0), 0), air = fl.reduce((q, m) => q + m.duration, 0), dur = ser[ser.length - 1].t - ser[0].t;
  let path = 0; for (let i = 1; i < ser.length; i++) if (!ser[i].est && !ser[i - 1].est) path += Math.hypot(R.com[i][0] - R.com[i - 1][0], R.com[i][2] - R.com[i - 1][2]);
  const speed = p95(tracked, x => x.speed), jump = mx(fl, m => m.jumpHeight ?? m.rise), drop = mx(fl, m => m.feetDrop), far = mx(fl, m => m.feetDistance);
  const land = mx(lands, m => m.landingPeak), rot = mx(fl, m => m.peakOmega / 360), // round any axis, the same number as at the top
    gHead = mx(fl.filter(m => m.flipTurns), m => m.peakGHead), grip = mx(sw, m => m.peakGrip);
  // limb speeds: a high percentile over tracked frames, so one mis-tracked frame cannot set the record
  const limb = (a, b) => p95(tracked.filter(x => x.limbs), x => Math.max(x.limbs[a], x.limbs[b]));
  const foot = limb('lFoot', 'rFoot'), hand = limb('lHand', 'rHand'), knee = mx(feetLands, m => m.kneeBend);
  // ground contact between consecutive flights (rhythm of a line)
  const gaps = []; for (let k = 1; k < fl.length; k++) { const g = fl[k].t0 - fl[k - 1].t1; if (g > 0 && g < 1.5) gaps.push(g); }
  const peaks = [
    row('Top speed', speed, 'm/s', `${fmt(speed * 3.6, 0)} km/h`),
    row('Longest flight', mx(fl, m => m.duration), 's'),
    row('Highest jump (centre of mass)', jump, 'm'),
    row('Biggest drop (feet)', drop > 0.15 ? drop : NaN, 'm'),
    row('Longest jump (feet travel)', far > 0.3 ? far : NaN, 'm'),
    row('Hardest landing', land, 'BW', `${fmt(land, 1)} × your body weight at the peak`),
    row('Fastest rotation', rot > 0.4 ? rot : NaN, 'rev/s', rot > 0.4 ? `a full turn every ${fmt(1 / rot, 2)} s at its fastest` : ''),
    row('Centrifugal pull at the head', gHead > 1 ? gHead : NaN, 'g'),
    row('Strongest grip', grip, 'BW'),
    row('Fastest foot', foot, 'm/s'), row('Fastest hand', hand, 'm/s'),
    row('Deepest knee bend on landing', knee, '°')].join('');
  const avgs = [
    row('Flight time', fl.length > 1 ? avg(fl, m => m.duration) : NaN, 's'),
    row('Takeoff speed', fl.length > 1 ? avg(fl, m => m.takeoffSpeed) : NaN, 'm/s'),
    row('Landing force (peak)', lands.length > 1 ? avg(lands, m => m.landingPeak) : NaN, 'BW'),
    row('Landing force (average over the absorption)', lands.length ? avg(lands, m => m.landingAvg) : NaN, 'BW'),
    row('Absorption time', feetLands.length ? avg(feetLands, m => m.landingStop) : NaN, 's', 'longer is softer on the joints'),
    row('Grip force', sw.length > 1 ? avg(sw, m => m.peakGrip) : NaN, 'BW'),
    row('Ground contact between jumps', gaps.length ? avg(gaps, g => g) : NaN, 's', 'the rhythm of the line')].join('');
  const extra = [
    `<div class="srow"><span>Moves</span><span class="v">${[fl.length && `${fl.length} jump${fl.length > 1 ? 's' : ''}`, lands.length && `${lands.length} landing${lands.length > 1 ? 's' : ''}`, sw.length && `${sw.length} swing${sw.length > 1 ? 's' : ''}`, flips && `${flips} flip${flips > 1 ? 's' : ''}`].filter(Boolean).join(' · ') || '–'}</span></div>`,
    row('Time in the air', air, 's', dur > 0 ? `${Math.round(air / dur * 100)}% of the clip` : ''),
    row('Distance covered', path > 0.5 ? path : NaN, 'm', 'horizontal path of your centre of mass'),
    row('Total landing load', lands.length > 1 ? lands.reduce((q, m) => q + m.landingPeak, 0) : NaN, 'BW', 'sum of landing peaks in this clip')].join('');
  return `<div class="sgroup"><h3>Peaks</h3>${peaks || '<p class="small">Nothing measured.</p>'}</div>${avgs ? `<div class="sgroup"><h3>Averages</h3>${avgs}</div>` : ''}<div class="sgroup"><h3>Also worth knowing</h3>${extra}</div>`;
}
function selectMove(i, seek) {
  S.selMove = i; const R = S.results[S.sel], m = R.moves[i];
  for (const b of document.querySelectorAll('#moves .move')) b.setAttribute('aria-current', +b.dataset.i === i);
  if (seek) { vid2.pause(); seekRes(R.series[m.a].time); }
}
function renderTimeline() {
  const R = S.results[S.sel], ser = R.series, t0 = ser[0].t, t1 = ser[ser.length - 1].t || 1;
  const pct = t => ((t - t0) / (t1 - t0) * 100).toFixed(3) + '%';
  let html = (R.moments || momentsOf(R)).map(e => `<span class="ev" style="left:${pct(ser[e.i].t)};--c:${EVC[e.kind]}"><b>${EVS[e.kind]}</b></span>`).join('');
  // estimated stretches
  let i = 0; while (i < ser.length) { if (!ser[i].est) { i++; continue; } let j = i; while (j < ser.length && ser[j].est) j++; html += `<div style="left:${pct(ser[i].t)};width:calc(${pct(ser[j - 1].t + 1 / R.fs)} - ${pct(ser[i].t)});background:repeating-linear-gradient(45deg,rgba(255,255,255,.75) 0 2px,transparent 2px 5px)"></div>`; i = j; }
  $('timeline').innerHTML = html + '<span class="ph" id="tlph"></span>';
}
$('timeline').addEventListener('pointerdown', e => {
  const R = S.results[S.sel], r = $('timeline').getBoundingClientRect(), ser = R.series;
  const t = ser[0].time + (e.clientX - r.left) / r.width * (ser[ser.length - 1].t);
  vid2.pause(); seekRes(t);
  const i = idxAt(R, t), mi = R.moves.findIndex(m => i >= m.a && i <= m.b); if (mi >= 0) selectMove(mi, false);
});
function tipsFor(R) {
  const out = [];
  for (const m of R.moves) {
    if (m.kind === 'flight' && Number.isFinite(m.landingPeak) && m.landingPeak > 6 && m.landingWith === 'feet') { out.push(`${m.name}: hard landing (${fmt(m.landingPeak, 1)} BW peak). Land on the balls of your feet and let your hips sink longer, or roll.`); break; }
  }
  // landing technique cues (one per kind, from the best-tracked landings)
  const lands = R.moves.filter(m => m.kind === 'flight' && m.landingWith === 'feet' && !m.landingEstimated && good(m));
  const knees = lands.find(m => m.kneeAnkleRatio < 0.8);
  if (knees) out.push(`${knees.name}: your knees moved inward as you landed. Push them out over your toes as you absorb; it protects the knee ligaments.`);
  const stiff = lands.find(m => m.landingStop < 0.15 && m.drop > 0.3);
  if (stiff) out.push(`${stiff.name}: you stopped in ${fmt(stiff.landingStop, 2)} s. Spreading a landing over more time lowers the peak force: sink the hips further, or roll.`);
  const split = lands.find(m => m.touchdownGapMs > 60);
  if (split) out.push(`${split.name}: your feet touched down ${fmt(split.touchdownGapMs, 0)} ms apart, so one leg took the first hit alone. Aim to land both feet together.`);
  const lop = lands.find(m => m.kneeAsym > 15);
  if (lop) out.push(`${lop.name}: one knee bent ${fmt(lop.kneeAsym, 0)}° more than the other. Check whether you favour one leg.`);
  const sw = R.moves.filter(m => m.kind === 'swing').sort((a, b) => b.peakGrip - a.peakGrip)[0];
  if (sw && sw.peakGrip > 2.2) out.push(`${sw.name}: your hands held ${fmt(sw.peakGrip, 1)}× your body weight at the bottom of the swing. Grip strength is the limit for bigger swings.`);
  const fl = R.moves.filter(m => m.kind === 'flight' && m.peakOmega > 300).sort((a, b) => b.peakOmega - a.peakOmega)[0];
  if (fl && fl.minTuck > 0.7) out.push(`${fl.name}: you rotated at ${fmt(fl.peakOmega / 360, 2)} rev/s fairly open (${fmt(fl.minTuck * 100, 0)}% of straight). A tighter tuck spins you faster.`);
  if (!out.length) out.push('Film the same line again and use "Try again and compare" to see what changed.');
  return out.slice(0, 3);
}

/* ---------- Progress: history, bests, achievements, challenges ---------- */
const ACH = [
  ['first', 'First line', 'Analyse your first video', (s) => true],
  ['multi', 'Director', 'Analyse a video with 3 or more clips', (s) => s.clips >= 3],
  ['airtime', 'Hang time', '600 ms or more in one flight', (s) => s.longest >= 0.6],
  ['spin', 'Spinner', 'Rotate at 1.5 rev/s or faster', (s) => s.rot >= 1.5],
  ['grip', 'Iron grip', 'Hold 2× your body weight on a bar', (s) => s.grip >= 2],
  ['kick', 'Whip kick', 'Foot speed of 10 m/s or more', (s) => s.foot >= 10],
  ['soft', 'Soft lander', 'Land every flight in a clip under 5 body weights', (s) => s.allSoft],
  ['ten', 'Ten sessions', 'Analyse 10 videos', (s, h) => h.length >= 10],
];
function lineSummary() {
  const all = S.results.map(R => R.summary || {}), mx = k => { const v = all.map(s => s[k]).filter(Number.isFinite); return v.length ? Math.max(...v) : NaN; };
  const landings = S.results.flatMap(R => R.moves.filter(m => good(m) && m.kind === 'flight' && Number.isFinite(m.landingPeak)).map(m => m.landingPeak));
  return {...insightSummary(), clips: S.results.length, longest: mx('longest'), rot: mx('rot'), grip: mx('grip'), foot: mx('foot'), peakForce: mx('peakForce'), allSoft: landings.length > 0 && landings.every(x => x < 5)};
}
function recordLine() {
  for (const R of S.results) if (!R.summary) { const k = S.sel; S.sel = S.results.indexOf(R); try { const ser = R.series, mv = R.moves.filter(good), fl = mv.filter(m => m.kind === 'flight'), sw = mv.filter(m => m.kind === 'swing'); const maxOf = (arr, f) => arr.length ? Math.max(...arr.map(f).filter(Number.isFinite)) : NaN; R.summary = {flights: fl.length, longest: maxOf(fl, m => m.duration), peakForce: max2(maxOf(ser.filter(s => !s.est), s => s.forceS), maxOf(fl.filter(m => Number.isFinite(m.landingPeak)), m => m.landingPeak)), peakSpeed: maxOf(ser.filter(s => !s.est), s => s.speed), jump: maxOf(fl, m => m.jumpHeight ?? m.rise), rot: maxOf(fl, m => m.peakOmega / 360), grip: maxOf(sw, m => m.peakGrip), foot: maxOf(mv, m => m.peakFoot)}; } finally { S.sel = k; } }
  const d = store.get(); d.history = d.history || []; d.ach = d.ach || {}; d.chal = d.chal || [];
  const s = lineSummary(), when = new Date().toLocaleString('sv-SE').slice(0, 16);
  const done = [];
  for (const c of d.chal) if (!c.done && Number.isFinite(s[c.key]) && (c.op === '<' ? s[c.key] < c.v : s[c.key] > c.v)) { c.done = when; done.push(c.text); }
  d.history.push({d: when, ...s}); if (d.history.length > 200) d.history = d.history.slice(-200);
  const unlocked = [];
  for (const [id, name, , test] of ACH) if (!d.ach[id] && test(s, d.history)) { d.ach[id] = when; unlocked.push(name); }
  const ch = [];
  if (Number.isFinite(s.rot) && s.rot > 0.4) ch.push({key: 'rot', op: '>', v: s.rot * 1.1, text: `Rotate 10% faster: over ${fmt(s.rot * 1.1, 2)} rev/s`});
  if (Number.isFinite(s.longest)) ch.push({key: 'longest', op: '>', v: s.longest + 0.05, text: `Stay in the air longer: one flight over ${fmt(s.longest + 0.05, 2)} s`});
  if (Number.isFinite(s.peakForce) && s.peakForce > 3) ch.push({key: 'peakForce', op: '<', v: s.peakForce * 0.9, text: `Same line, softer: peak contact force under ${fmt(s.peakForce * 0.9, 1)} BW`});
  d.chal = [...d.chal.filter(c => c.done).slice(-6), ...ch.slice(0, 2)];
  store.set(d);
  return {unlocked, done};
}
function renderProgress() {
  if (store.get().pin && !S.unlocked) { $('progressHome').innerHTML = ''; $('progressRes').innerHTML = ''; return; }
  const d = store.get(), h = d.history || [];
  const best = (k, low) => h.filter(x => Number.isFinite(x[k])).reduce((b, x) => (!b || (low ? x[k] < b[k] : x[k] > b[k]) ? x : b), null);
  const B = [['Longest flight', best('longest'), x => fmt(x.longest, 2) + ' s'], ['Fastest rotation', best('rot'), x => fmt(x.rot, 2) + ' rev/s'], ['Peak grip force', best('grip'), x => fmt(x.grip, 1) + ' BW'], ['Fastest foot', best('foot'), x => fmt(x.foot, 1) + ' m/s']];
  const html = !h.length ? '' : `<div class="prog"><h2>Your progress</h2>
    <div class="pb">${B.map(([k, x, f]) => `<div><span class="small">${k}</span><b>${x ? esc(f(x)) : '–'}</b>${x ? `<span class="small">${esc(x.d.slice(0, 10))}</span>` : ''}</div>`).join('')}</div>
    <div class="chal"><h3 class="hud" style="font-size:18px;margin-bottom:8px">Challenges</h3>${(d.chal || []).slice(-4).reverse().map(c => `<div class="${c.done ? 'done' : ''}">${c.done ? '✓' : '◎'} ${esc(c.text)}</div>`).join('')}</div>
    <div><h3 class="hud" style="font-size:18px;margin-bottom:8px">Achievements ${Object.keys(d.ach || {}).length}/${ACH.length}</h3><div class="ach">${ACH.map(([id, name, desc]) => `<div class="${d.ach && d.ach[id] ? 'got' : ''}"><i></i><p style="margin:0"><strong>${esc(name)}</strong><span>${esc(desc)}</span></p></div>`).join('')}</div></div>
    <p class="small">${h.length} video${h.length > 1 ? 's' : ''} analysed. Saved on this device only.</p></div>`;
  $('progressHome').innerHTML = html; $('progressRes').innerHTML = html;
}
renderProgress();

/* ---------- Insights: worked out from the movement itself, no sport to choose ---------- */
S.sport = 'parkour';
function withInsights(R) {
  try { R.ins = AirInsights.compute(R, {good, audio: R.audio}); } catch (e) { console.warn('insights', e); R.ins = null; }
  findMine(R); return R;
}
/* ---------- Signature moves: name one once, and it is found in later videos (sig.js) ---------- */
function findMine(R) {
  const L = store.get().sigs || []; if (!self.HopSig || (R.ins && R.ins.climbing)) return;
  for (const m of R.moves) if (m.kind === 'flight' && good(m) && m.duration >= 0.18) { if (m.sig === undefined) try { m.sig = HopSig.sign(R, m); } catch (e) { m.sig = null; } const f = HopSig.find(m.sig, L); m.mine = f && !(m.notMine || []).includes(f.name) ? f.name : null; }
}
function renderMine(R) {
  const fl = R.moves.filter(m => m.sig); if (!fl.length) return ''; const t = m => fmt(R.series[m.a].time, 1), L = store.get().sigs || [];
  return `<div class="icard" id="mineCard"><div class="ih"><h3>Your moves</h3></div>${fl.slice(0, 12).map(m => { const i = R.moves.indexOf(m); return `<div class="srow"><span><button class="linkbtn" data-see="${i}">${t(m)} s</button> ${m.mine ? `<b style="color:#c4ff3e">${esc(m.mine)}</b>` : esc(m.flipTurns ? (m.flipTurns > 1 ? `${m.flipTurns} flips` : 'Flip') : 'Jump')}</span><span class="v">${m.mine ? `<button data-not="${i}">Not this one</button>` : `<button data-nm="${i}">Name it</button>`}</span></div>`; }).join('')}<p class="small">${L.length ? 'Named moves are found by how your body moves. This is new: it can miss one, or pick the wrong one.' : 'Name a move once, and Hoptics finds it in your next videos.'} Name it again in another clip to make it surer.</p></div>`;
}
function redrawMine() { const R = S.results[S.sel]; for (const r of S.results) findMine(r); const c = $('mineCard'); if (c) c.outerHTML = renderMine(R); renderMoments(R); drawAll(); }
$('insights').addEventListener('click', e => {
  const b = e.target.closest('#mineCard button'); if (!b) return; const R = S.results[S.sel], q = b.dataset, m = R.moves[+(q.see || q.not || q.nm)]; if (!m) return;
  if (q.see) { vid2.pause(); seekRes(R.series[m.a].time); $('resStage').scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
  if (q.not) { (m.notMine = m.notMine || []).push(m.mine); redrawMine(); return; }
  const names = (store.get().sigs || []).map(s => s.name), row = b.closest('.srow'); row.innerHTML = `<input maxlength="40" list="mineL" placeholder="Name of the move" aria-label="Name of the move" style="flex:1;min-width:0"><datalist id="mineL">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist><button class="go">Save</button>`;
  const inp = row.querySelector('input'), save = () => { const nm = inp.value.trim().slice(0, 40); if (!nm) { redrawMine(); return; } const d = store.get(); d.sigs = d.sigs || []; let s = d.sigs.find(z => z.name.toLowerCase() === nm.toLowerCase()); if (!s) d.sigs.push(s = {name: nm, date: new Date().toISOString().slice(0, 10), s: []}); s.s = [...s.s, m.sig].slice(-5); d.sigs = d.sigs.slice(-40); if (!store.set(d)) { toast('The browser storage is full, so it was not saved.'); return; } m.notMine = []; redrawMine(); toast(`“${nm}” is saved. Hoptics will look for it in your videos.`); };
  row.querySelector('.go').addEventListener('click', ev => { ev.stopPropagation(); save(); }); inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') save(); if (ev.key === 'Escape') redrawMine(); }); inp.focus();
});
const pctS = v => `${Math.round(v * 100)}%`;
const scoreBar = (v, col) => `<div class="sbar"><i style="width:${Math.max(2, Math.min(100, v))}%;background:${col}"></i></div>`;
function icard(title, score, col, body, note) {
  return `<div class="icard"><div class="ih"><h3>${title}</h3>${Number.isFinite(score) ? `<b style="color:${col}">${Math.round(score)}<small>/100</small></b>` : ''}</div>${Number.isFinite(score) ? scoreBar(score, col) : ''}${body}${note ? `<p class="small">${note}</p>` : ''}</div>`;
}
const kv = (k, v, c) => v == null || v === '' || v === '–' ? '' : `<div class="srow"><span>${k}</span><span class="v">${v}</span>${c ? `<span class="c">${c}</span>` : ''}</div>`;
const LR = {left: 'left', right: 'right', both: 'both feet', back: 'backwards', front: 'forwards'};
function mostOf(arr) { if (!arr.length) return null; const c = {}; for (const a of arr) c[a] = (c[a] || 0) + 1; const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return {k, n: c[k], of: arr.length}; }
function renderInsights(R) {
  const I = R.ins; if (!I) return '';
  const out = [];
  if (I.trampoline) out.push(renderTrampoline(I.trampoline));
  if (I.tricking) out.push(renderTricking(I.tricking));
  // flow
  const F = I.flow;
  if (F && !F.short) out.push(icard('Flow', F.score, '#3ef2ff',
    kv('Speed kept between moves', pctS(F.kept), 'how much of your speed survives each move') + kv('Hesitations', String(F.pauses.length), F.pauses.length ? 'marked ⏸ on the timeline' : 'none: you kept moving') + kv('Smoothness', `${fmt(F.turnRate, 1)} /s`, 'jerk turning points per second, fewer is smoother'),
    'Based on a parkour fluency study: smoothness from the jerk of your centre of mass, hesitation as the drop in its speed.'));
  else if (F && F.short && !I.climbing) out.push(icard('Flow', NaN, '', '<p class="small">Flow needs a line with two or more moves. This clip is one move.</p>'));
  // rhythm
  const Rh = I.rhythm;
  if (Rh && Rh.strip.length) {
    const t0 = Rh.strip[0].t0, t1 = Rh.strip[Rh.strip.length - 1].t1 || t0 + 1, col = {air: '#3ef2ff', swing: '#ff3ea5', hands: '#ffcf3e', ground: '#c4ff3e'};
    const strip = `<div class="rstrip" role="img" aria-label="Rhythm: time in the air and on the ground">${Rh.strip.map(s => `<i style="left:${((s.t0 - t0) / (t1 - t0) * 100).toFixed(2)}%;width:${Math.max(0.4, (s.t1 - s.t0) / (t1 - t0) * 100).toFixed(2)}%;background:${col[s.kind]}"></i>`).join('')}</div><div class="legend" style="margin:4px 0 8px"><span style="--c:#3ef2ff">air</span><span style="--c:#c4ff3e">ground</span><span style="--c:#ff3ea5">swing</span><span style="--c:#ffcf3e">hands</span></div>`;
    const body = strip + (Rh.beats >= 2 ? kv('Tempo', `${fmt(Rh.bpm, 0)} jumps/min`, `one jump every ${fmt(Rh.interval, 2)} s`) + kv('Ground contact between jumps', Number.isFinite(Rh.contact) ? `${fmt(Rh.contact, 2)} s` : '', Rh.rebounds ? `${Rh.rebounds} quick rebound${Rh.rebounds > 1 ? 's' : ''} under 0.25 s` : '') : '<p class="small">Tempo needs two or more jumps.</p>');
    out.push(icard('Rhythm', Rh.beats >= 3 ? Rh.steadiness : NaN, '#c4ff3e', body, Rh.beats >= 3 ? 'The score is how even the beat is: 100 = every jump the same time apart.' : ''));
  }
  // landing sound
  const Sd = I.sound;
  if (!Sd) out.push(icard('Landing silence', NaN, '', '<p class="small">No sound in this video, so landings could not be heard.</p>'));
  else if (Sd.noisy) out.push(icard('Landing silence', NaN, '', '<p class="small">The background is too loud (music, wind or talking) to hear the landings. Film without music for this one.</p>'));
  else if (Sd.landings.length) out.push(icard('Landing silence', Sd.score, '#c4ff3e',
    Sd.landings.map((l, k) => kv(`Landing ${k + 1} at ${fmt(l.t, 2)} s`, `${l.score}/100`, `${fmt(l.rise, 0)} dB above the background`)).join(''),
    'Quiet landings usually mean better absorption. Compare clips filmed in the same spot with the camera at the same distance.'));
  // habits
  const H = I.habits, hl = [];
  const tk = mostOf(H.takeoff), ld = mostOf(H.landing), fp = mostOf(H.flip), tw = mostOf(H.twist);
  if (tk) hl.push(kv('Takeoff', tk.k === 'both' ? 'both feet' : `${tk.k} foot`, `${tk.n} of ${tk.of}`));
  if (ld) hl.push(kv('First foot down', LR[ld.k], `${ld.n} of ${ld.of}`));
  if (fp) hl.push(kv('Flips', LR[fp.k], `${fp.n} of ${fp.of}`));
  if (tw) hl.push(kv('Twists', `to the ${tw.k}`, `${tw.n} of ${tw.of}`));
  const all = (store.get().habits) || {}, allL = [];
  const share = (o, a, b, la, lb) => { const t = (o[a] || 0) + (o[b] || 0); return t >= 4 ? `${Math.round((o[a] || 0) / t * 100)}% ${la} · ${Math.round((o[b] || 0) / t * 100)}% ${lb} (${t})` : ''; };
  if (all.takeoff) allL.push(kv('Takeoff foot, all sessions', share(all.takeoff, 'left', 'right', 'left', 'right')));
  if (all.landing) allL.push(kv('First foot down, all sessions', share(all.landing, 'left', 'right', 'left', 'right')));
  if (all.twist) allL.push(kv('Twist side, all sessions', share(all.twist, 'left', 'right', 'left', 'right')));
  if (hl.length || allL.join('')) out.push(icard('Movement habits', NaN, '', hl.join('') + allL.join(''), 'Left and right are your own sides. A strong preference is normal; training the other side builds a more complete mover.'));
  return out.join('');
}
function renderTrampoline(T) {
  if (!T.bounces.length) return icard('Trampoline', NaN, '', '<p class="small">No bounces found. Film the whole bed from the side, with the camera still.</p>');
  const rows = T.bounces.map((b, k) => `<tr><td>${k + 1}</td><td>${esc(b.name)}</td><td>${b.fig || '–'}</td><td>${fmt(b.tof, 2)}</td><td>${fmt(b.height, 2)}</td><td>${fmt(b.drift, 2)}</td><td>${b.dd ? fmt(b.dd, 1) : '–'}</td></tr>`).join('');
  return icard('Bounces', NaN, '', kv('Time of flight', `${fmt(T.tof, 2)} s`, `${T.bounces.length} bounce${T.bounces.length === 1 ? "" : "s"}`) + kv('Estimated difficulty', T.skills ? fmt(T.dd, 1) : '', `${T.skills} skill${T.skills === 1 ? '' : 's'}`) + kv('Highest bounce', `${fmt(T.maxHeight, 2)} m`) + kv('Height steadiness', Number.isFinite(T.steadiness) ? `${T.steadiness}/100` : '') + kv('Drift from first landing', `${fmt(T.maxDrift, 2)} m max`, `${fmt(T.avgDrift, 2)} m average`) +
    `<div class="tscroll"><table class="ttab"><thead><tr><th>#</th><th>Skill</th><th>FIG</th><th>Flight s</th><th>Height m</th><th>Drift m</th><th>DD</th></tr></thead><tbody>${rows}</tbody></table></div>`,
    'Difficulty follows the FIG count (0.1 per quarter somersault, 0.1 per half twist, plus somersault bonuses). Twists are hard to see on video: check them. Drift towards or away from the camera is less certain.');
}
function renderTricking(T) {
  if (!T.tricks.length) return '';
  const rows = T.tricks.map((x, k) => kv(`${k + 1}. ${esc(x.name)}${x.guessTwist ? ' (twist unsure)' : ''}`, `${fmt(x.air, 2)} s air`, [Number.isFinite(x.height) ? `${fmt(x.height, 2)} m high` : '', Number.isFinite(x.kick) ? `kick ${fmt(x.kick, 1)} m/s` : '', x.clean ? 'clean landing' : 'stepped out', x.oneFoot ? 'one foot' : ''].filter(Boolean).join(' · '))).join('');
  return icard('Flips and spins', NaN, '', rows + kv('In a row', T.longestCombo > 1 ? T.comboNames.map(esc).join(' → ') : '', `${T.longestCombo} moves`) + kv('Clean landings', `${T.clean} of ${T.tricks.length}`),
    'Names are worked out from the flips and twists that were measured.');
}
function renderClimb(R) {
  const C = R.ins.climbing, sh = (v, c) => `<i style="width:${(v * 100).toFixed(1)}%;background:${c}"></i>`;
  const bar = `<div class="cbar">${sh(C.moving, '#3ef2ff')}${sh(C.reaching, '#ffcf3e')}${sh(C.resting, '#56607e')}</div><div class="legend" style="margin:4px 0 10px"><span style="--c:#3ef2ff">moving ${pctS(C.moving)}</span><span style="--c:#ffcf3e">reaching ${pctS(C.reaching)}</span><span style="--c:#56607e">resting ${pctS(C.resting)}</span></div>`;
  const g = (h, x) => x ? `<div class="sgroup"><h3>${h}</h3>${x}</div>` : '';
  return g('Route', kv('Height climbed', C.height > 0.3 ? `${fmt(C.height, 1)} m` : '') + kv('Time', `${fmt(C.time, 1)} s`) + kv('Climbing speed', Number.isFinite(C.vSpeed) ? `${fmt(C.vSpeed, 1)} m/min` : '', 'while moving') + kv('Hand moves', String(C.handMoves)) + kv('Foot placements', String(C.footMoves), Number.isFinite(C.footPerMeter) ? `${fmt(C.footPerMeter, 1)} per metre` : '')) +
    g('Efficiency', bar + kv('Straight arms while holding', Number.isFinite(C.straightArms) ? pctS(C.straightArms) : '', 'more is cheaper on the forearms') + kv('Hips from the wall', Number.isFinite(C.hipWall) ? `${fmt(C.hipWall, 2)} m` : '', 'estimate; closer is usually more efficient') + kv('Foot noise', Number.isFinite(C.footNoise) ? `${C.footNoise} sound${C.footNoise === 1 ? '' : 's'}` : '', 'scrapes and slaps heard; fewer = quieter feet')) +
    g('Fluency', kv('Smoothness', Number.isFinite(C.smoothness) ? `${fmt(C.smoothness, 1)} /s` : '', 'jerk turning points per second, fewer is smoother') + kv('Rests', String(C.rests), C.rests ? `longest ${fmt(C.longestRest, 1)} s` : 'no stops of 1.5 s or more') + kv('Dynos', C.dynos.length ? C.dynos.map(d => `${fmt(d.air, 2)} s`).join(', ') : '', C.dynos.length ? 'time in the air' : '') + kv('Falls', C.falls ? String(C.falls) : ''));
}

/* ---------- Line map and fingerprint ---------- */
function renderRoute(R) {
  drawFingerprint(R, $('fpCv'));
  const box = $('routeBox'); const r = R.ins && R.ins.route; if (!r || r.span + r.rise < 0.5) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  const W = 640, Hh = 240, pad = 26, sx = (W - 2 * pad) / Math.max(r.span, 2), sy = (Hh - 2 * pad - 14) / Math.max(r.rise, 1), k = Math.min(sx, sy), ox = pad + (W - 2 * pad - r.span * k) / 2;
  const X = x => ox + x * k, Y = y => Hh - pad - y * k;
  let grid = ''; for (let m = 0; m <= Math.ceil(r.rise); m++) grid += `<line x1="${pad}" x2="${W - pad}" y1="${Y(m)}" y2="${Y(m)}" class="gl"/><text x="2" y="${Y(m) + 4}" class="gt">${m} m</text>`;
  const col = p => p === 'flight' ? '#3ef2ff' : p === 'swing' ? '#ff3ea5' : '#c4ff3e';
  let segs = '', cur = null, pts = [];
  const flush = () => { if (pts.length > 1) segs += `<polyline points="${pts.join(' ')}" stroke="${cur.c}" ${cur.est ? 'stroke-dasharray="4 4" opacity=".6"' : ''}/>`; };
  r.pts.forEach((p, i) => { const c = col(p.phase), key = c + p.est; if (!cur || cur.key !== key) { flush(); pts = pts.length ? [pts[pts.length - 1]] : []; cur = {c, est: p.est, key}; } pts.push(`${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`); });
  flush();
  const ser = R.series, marks = r.marks.map(m => { const p = r.pts[m.i]; return m.kind === 'flight' ? `<g class="mk" data-t="${ser[m.i].time}"><text x="${X(p.x)}" y="${Y(p.y) - 12}" text-anchor="middle" class="ml">${m.label}</text>${m.sub ? `<text x="${X(p.x)}" y="${Y(p.y) - 26}" text-anchor="middle" class="ms">${m.sub}</text>` : ''}</g>` : `<g class="mk" data-t="${ser[m.i].time}"><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4" fill="#c4ff3e"/><text x="${X(p.x)}" y="${Y(p.y) + 16}" text-anchor="middle" class="ms">${m.label}</text></g>`; }).join('');
  $('routeSvg').innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Side view of your line: path of your centre of mass with flights and landings">${grid}<g fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${segs}</g>${marks}</svg>`;
  $('routeSvg').querySelectorAll('.mk').forEach(g => g.addEventListener('click', () => { vid2.pause(); seekRes(+g.dataset.t); }));
}
// Every line grows its own flower. Time runs clockwise from the top. Three rings of petals (34, 21 and 13, the
// Fibonacci counts real flowers use) are your speed, your height and the force through your body, each petal one
// slice of the line, coloured by what you were doing (cyan flight, magenta swing, lime feet, gold hands). The seed
// head in the middle holds every frame, laid out on the golden angle like a sunflower. Stamens are landings (longer
// = harder), gold whorls are flips. A short code made from the line's own numbers names the flower.
function fpCode(R) { // stable 4-character code from the line's numbers
  let h = 2166136261; const s = R.series; for (let i = 0; i < s.length; i += 3) { h ^= Math.round((s[i].speed || 0) * 100) + i; h = Math.imul(h, 16777619) >>> 0; }
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let o = ''; for (let k = 0; k < 4; k++) { o += A[h % A.length]; h = Math.floor(h / A.length) + k * 7919; } return o;
}
function drawFingerprint(R, c, big) {
  const N = big ? 2160 : 720, Hh = big ? 2700 : 720; c.width = N; c.height = Hh;
  const x = c.getContext('2d'), u = N / 360, cx = N / 2, cy = big ? N * 0.55 : N / 2 + 6 * u, Rmax = N * (big ? 0.40 : 0.37);
  const ser = R.series, n = ser.length, TAU = Math.PI * 2, ang = f => -Math.PI / 2 + f * TAU;
  const hex = (h, al) => { const v = parseInt(h.slice(1), 16); return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${al})`; };
  let seed = 7; for (const ch of fpCode(R)) seed = seed * 31 + ch.charCodeAt(0); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // night sky: gradient, soft glow behind the bloom, out-of-focus lights and grain
  const bg = x.createLinearGradient(0, 0, 0, Hh); bg.addColorStop(0, '#0a0f1f'); bg.addColorStop(1, '#04060c'); x.fillStyle = bg; x.fillRect(0, 0, N, Hh);
  const gl = x.createRadialGradient(cx, cy, 0, cx, cy, Rmax * 1.4); gl.addColorStop(0, 'rgba(62,242,255,.16)'); gl.addColorStop(0.45, 'rgba(255,62,165,.07)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gl; x.fillRect(0, 0, N, Hh);
  for (let k = 0; k < 26; k++) { const bx = rnd() * N, by = rnd() * Hh, br = (4 + rnd() * 26) * u, cc = ['#3ef2ff', '#ff3ea5', '#c4ff3e', '#ffcf3e'][k % 4], g2 = x.createRadialGradient(bx, by, 0, bx, by, br); g2.addColorStop(0, hex(cc, 0.07 + rnd() * 0.06)); g2.addColorStop(1, hex(cc, 0)); x.fillStyle = g2; x.beginPath(); x.arc(bx, by, br, 0, TAU); x.fill(); }
  x.fillStyle = 'rgba(233,240,255,.05)'; for (let k = 0; k < (big ? 4000 : 900); k++) { const q = rnd() * 1.2 * u; x.fillRect(rnd() * N, rnd() * Hh, q, q); }
  // the data behind the petals, each scaled to this line's own range
  const smooth = arr => arr.map((_, i) => { let t = 0, w = 0; for (let k = -4; k <= 4; k++) { const j = Math.min(n - 1, Math.max(0, i + k)), g = 5 - Math.abs(k); if (Number.isFinite(arr[j])) { t += arr[j] * g; w += g; } } return w ? t / w : 0; });
  const norm01 = arr => { const v = arr.filter(Number.isFinite), lo = Math.min(...v), hi = Math.max(...v); return arr.map(a => hi - lo > 1e-6 ? (a - lo) / (hi - lo) : 0.5); };
  const speed = norm01(smooth(ser.map(s => s.speed))), height = norm01(smooth(ser.map(s => s.com ? s.com[1] : 0))), force = norm01(smooth(ser.map(s => Math.min(6, s.forceS || 0))));
  const sliceOf = (arr, a, b) => { let t = 0, m = 0; for (let i = a; i <= b; i++) { t += arr[i]; m = Math.max(m, arr[i]); } return 0.6 * t / (b - a + 1) + 0.4 * m; };
  const phaseOf = (a, b) => { const cnt = {}; let est = 0; for (let i = a; i <= b; i++) { cnt[ser[i].phase] = (cnt[ser[i].phase] || 0) + (ser[i].phase === 'flight' ? 2.5 : 1); if (ser[i].est) est++; } const ph = Object.keys(cnt).sort((p, q) => cnt[q] - cnt[p])[0]; return {col: KIND[ph] || '#3ef2ff', flight: ph === 'flight', est: est > (b - a + 1) / 2}; };
  const petal = (a0, L, Wd, col, alpha, curl, est, layer) => { // one petal: pointed tip, a gradient from a dark heart to a bright edge, veins
    x.save(); x.translate(cx, cy); x.rotate(a0);
    const path = () => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * 0.28, Wd * 1.05, L * 0.78, Wd * (0.85 + curl), L, curl * Wd * 0.6); x.bezierCurveTo(L * 0.8, -Wd * (0.75 - curl), L * 0.3, -Wd * 1.0, 0, 0); x.closePath(); };
    const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(10,15,31,0.0)'); g.addColorStop(0.35, hex(col, alpha * 0.35)); g.addColorStop(0.85, hex(col, alpha * 0.85)); g.addColorStop(1, hex(col, alpha));
    path(); x.fillStyle = g; x.fill();
    x.globalCompositeOperation = 'lighter';
    x.lineWidth = (big ? 1.1 : 0.9) * u * (est ? 0.6 : 1); x.strokeStyle = hex(col, est ? 0.25 : 0.75); path(); x.stroke();
    // veins: a midrib and fine side veins
    x.strokeStyle = hex(col, est ? 0.12 : 0.35); x.lineWidth = 0.5 * u;
    x.beginPath(); x.moveTo(L * 0.06, 0); x.quadraticCurveTo(L * 0.6, curl * Wd * 0.3, L * 0.96, curl * Wd * 0.55); x.stroke();
    const nv = big ? 7 : 4; for (let v = 1; v <= nv; v++) { const t0 = v / (nv + 1), px = L * t0, py = curl * Wd * 0.3 * t0, wv = Wd * Math.sin(Math.PI * Math.min(1, t0 * 1.1)) * 0.8;
      for (const sg of [1, -1]) { x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + L * 0.08, py + sg * wv * 0.5, px + L * 0.16, py + sg * wv * 0.85); x.stroke(); } }
    // a bright dew point at the tip of flight petals
    if (layer === 0 && !est && col === KIND.flight && L > Rmax * 0.85) { const tg = x.createRadialGradient(L, curl * Wd * 0.6, 0, L, curl * Wd * 0.6, 7 * u); tg.addColorStop(0, 'rgba(255,255,255,.9)'); tg.addColorStop(1, 'rgba(62,242,255,0)'); x.fillStyle = tg; x.beginPath(); x.arc(L, curl * Wd * 0.6, 7 * u, 0, TAU); x.fill(); }
    x.restore();
  };
  // fine filaments behind the petals: one hair per frame, its length your speed at that moment
  x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  for (let i = 0; i < n; i += big ? 1 : 2) { const a = ang(i / Math.max(1, n - 1)), L = Rmax * (0.5 + 0.62 * speed[i]), col = KIND[ser[i].phase] || '#3ef2ff', bend = Math.sin(i * 0.37) * 0.06;
    x.strokeStyle = hex(col, ser[i].est ? 0.05 : 0.16); x.lineWidth = 0.45 * u; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a + bend) * L * 0.6, cy + Math.sin(a + bend) * L * 0.6, cx + Math.cos(a) * L, cy + Math.sin(a) * L); x.stroke();
    if (i % 3 === 0 && !ser[i].est) { x.fillStyle = hex(col, 0.35); x.beginPath(); x.arc(cx + Math.cos(a) * L, cy + Math.sin(a) * L, 0.9 * u, 0, TAU); x.fill(); } }
  x.restore();
  // three rings of petals, outer first so inner ones lie on top
  const rings = [{count: 34, data: speed, r0: 0.42, r1: 1.0, w: 1.9, a: 0.8, curl: 0.12}, {count: 21, data: height, r0: 0.34, r1: 0.74, w: 1.7, a: 0.85, curl: -0.1}, {count: 13, data: force, r0: 0.28, r1: 0.52, w: 1.5, a: 0.9, curl: 0.08}];
  const twist = rnd() * 0.3;
  rings.forEach((rg, layer) => {
    for (let p = 0; p < rg.count; p++) {
      const a = Math.floor(p / rg.count * (n - 1)), b = Math.max(a, Math.floor((p + 1) / rg.count * (n - 1)) - 1), v = sliceOf(rg.data, a, b), ph = phaseOf(a, b);
      const L = Rmax * (rg.r0 + (rg.r1 - rg.r0) * v), Wd = Math.tan(Math.PI / rg.count) * L * 0.55 * rg.w * (0.75 + 0.25 * v);
      petal(ang((p + 0.5) / rg.count) + twist * (layer - 1), L, Wd, ph.col, rg.a * (ph.est ? 0.35 : 1), rg.curl * (p % 2 ? 1 : -1), ph.est, layer);
    }
  });
  // flights: thin bright arcs hugging the outer petals
  const ok = R.moves.filter(good), fi = i => i / Math.max(1, n - 1);
  x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  for (const m of ok) if (m.kind === 'flight') { x.strokeStyle = 'rgba(62,242,255,.85)'; x.lineWidth = 1.6 * u; x.beginPath(); x.arc(cx, cy, Rmax * 1.1, ang(fi(m.a)), ang(fi(m.b))); x.stroke(); x.lineWidth = 0.6 * u; x.beginPath(); x.arc(cx, cy, Rmax * 1.13, ang(fi(m.a)), ang(fi(m.b))); x.stroke(); }
  // landings: stamens, long thin filaments with a glowing anther; longer = harder
  for (const m of ok) if (m.kind === 'flight' && Number.isFinite(m.landingPeak)) {
    const a = ang(fi(Math.min(n - 1, m.b + 1))), L = Rmax * (0.3 + 0.085 * Math.min(10, m.landingPeak)), ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L;
    const sw = (rnd() - 0.5) * 0.25, mx = cx + Math.cos(a + sw) * L * 0.55, my = cy + Math.sin(a + sw) * L * 0.55;
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 0.8 * u; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
    const ag = x.createRadialGradient(ex, ey, 0, ex, ey, 10 * u); ag.addColorStop(0, 'rgba(255,255,255,1)'); ag.addColorStop(0.35, 'rgba(255,240,200,.6)'); ag.addColorStop(1, 'rgba(255,207,62,0)'); x.fillStyle = ag; x.beginPath(); x.arc(ex, ey, 10 * u, 0, TAU); x.fill();
    if (big) { x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(233,240,255,.9)'; x.font = `600 ${14 * u}px "Chakra Petch", sans-serif`; x.textAlign = 'center'; x.fillText(m.landingPeak.toFixed(1), ex + Math.cos(a) * 18 * u, ey + Math.sin(a) * 18 * u + 5 * u); x.globalCompositeOperation = 'lighter'; }
  }
  // flips: gold whorls, one turn of the spiral per turn in the air
  for (const m of ok) if (m.flipTurns) { const a = ang(fi(Math.round((m.a + m.b) / 2))), px = cx + Math.cos(a) * Rmax * 1.2, py = cy + Math.sin(a) * Rmax * 1.2;
    x.strokeStyle = 'rgba(255,207,62,.9)'; x.lineWidth = 1.2 * u; x.beginPath(); const T2 = m.flipTurns * TAU; for (let q = 0; q <= 80; q++) { const t = q / 80 * T2, r = (2 + t * 2.2) * u; q ? x.lineTo(px + Math.cos(t + a) * r, py + Math.sin(t + a) * r) : x.moveTo(px, py); } x.stroke(); }
  // seed head: every frame on the golden angle, sized by speed, coloured by phase
  const sr = Rmax * 0.24, GA = Math.PI * (3 - Math.sqrt(5)), disc = x.createRadialGradient(cx, cy, 0, cx, cy, sr * 1.15); disc.addColorStop(0, 'rgba(8,11,20,.95)'); disc.addColorStop(1, 'rgba(8,11,20,0)');
  x.globalCompositeOperation = 'source-over'; x.fillStyle = disc; x.beginPath(); x.arc(cx, cy, sr * 1.15, 0, TAU); x.fill(); x.globalCompositeOperation = 'lighter';
  for (let k = 0; k < n; k++) { const r = sr * Math.sqrt((k + 0.5) / n), t = k * GA, s = ser[k], col = KIND[s.phase] || '#3ef2ff', dr = (0.5 + 1.5 * speed[k]) * u * (big ? 1 : 1.2);
    x.fillStyle = hex(col, s.est ? 0.25 : 0.85); x.beginPath(); x.arc(cx + Math.cos(t) * r, cy + Math.sin(t) * r, dr, 0, TAU); x.fill(); }
  x.restore();
  // header
  x.textAlign = 'left'; x.font = `700 ${N * 0.045}px "Chakra Petch", sans-serif`; x.fillStyle = '#e9f0ff'; x.fillText('HOP', N * 0.05, big ? N * 0.085 : N * 0.075); x.fillStyle = '#3ef2ff'; x.fillText('TICS', N * 0.05 + x.measureText('HOP').width, big ? N * 0.085 : N * 0.075);
  x.textAlign = 'right'; x.font = `600 ${N * 0.026}px "Chakra Petch", sans-serif`; x.fillStyle = 'rgba(154,166,200,.9)'; x.fillText(`#${fpCode(R)}`, N * 0.95, big ? N * 0.083 : N * 0.072);
  if (big) {
    const k = N / 1080; x.textAlign = 'center'; x.fillStyle = 'rgba(154,166,200,.8)'; x.font = `500 ${26 * k}px Barlow, sans-serif`; x.fillText('L I N E   F I N G E R P R I N T', cx, 160 * k);
    const dur = ser[n - 1].time - ser[0].time, sm2 = R.summary || {}, fl = ok.filter(m => m.kind === 'flight'), hard = fl.reduce((q, m) => Math.max(q, m.landingPeak || 0), 0);
    const st = [[dur.toFixed(1) + ' s', 'line'], [fmt(sm2.longest, 2) + ' s', 'longest flight'], [fmt(sm2.peakSpeed, 1) + ' m/s', 'top speed'], [hard ? hard.toFixed(1) + ' BW' : '–', 'hardest landing']];
    x.strokeStyle = 'rgba(154,166,200,.18)'; x.lineWidth = 2 * k; x.beginPath(); x.moveTo(90 * k, 1130 * k); x.lineTo(N - 90 * k, 1130 * k); x.stroke();
    st.forEach(([v, l], q) => { const px = N * (0.14 + q * 0.24); x.fillStyle = '#e9f0ff'; x.font = `700 ${44 * k}px "Chakra Petch", sans-serif`; x.fillText(v, px, 1195 * k); x.fillStyle = '#9aa6c8'; x.font = `${24 * k}px Barlow, sans-serif`; x.fillText(l, px, 1230 * k); });
    x.fillStyle = '#9aa6c8'; x.font = `${21 * k}px Barlow, sans-serif`; x.fillText('outer petals: speed  ·  middle: height  ·  inner: force  ·  seeds: every frame  ·  stamens: landings', cx, 1280 * k);
    x.fillStyle = '#56607e'; x.font = `${21 * k}px Barlow, sans-serif`; x.fillText(`${new Date().toLocaleDateString('sv-SE')} · grown with Hoptics`, cx, 1322 * k);
  }
}
$('fpBtn').addEventListener('click', () => {
  const R = S.results[S.sel], c = document.createElement('canvas'); drawFingerprint(R, c, true);
  c.toBlob(b => b ? save(`hoptics-fingerprint-clip${R.clipNo}.png`, b) : ($('shareMsg').textContent = 'Could not create the image.'), 'image/png');
});


/* ---------- Your line as a beat (sounds: public-domain recordings, beatkit.js) ---------- */
const BEAT = {ctx: null, buf: null, forR: null, src: null, on: false, rate0: null};
async function beatFor(R) {
  if (BEAT.forR === R && BEAT.buf) return BEAT.buf;
  await AirVideo.loadScript('beatkit.js'); await AirVideo.loadScript('beat.js');
  const P = AirBeat.plan(R, S.sport);
  $('beatTxt').textContent = 'Mixing your beat…';
  BEAT.buf = await AirBeat.render(P); BEAT.forR = R; BEAT.plan = P;
  $('beatTxt').textContent = P.summary.join(' · ') + '.';
  return BEAT.buf;
}
function beatStop(keepTail) {
  if (BEAT.src && !keepTail) { try { BEAT.src.stop(); } catch (e) {} }
  BEAT.src = null;
}
function beatStart() {
  const R = S.results[S.sel]; if (!BEAT.on || BEAT.forR !== R || !BEAT.ctx) return;
  beatStop(); const off = vid2.currentTime - R.series[0].time; if (off < 0 || off > BEAT.buf.duration) return;
  const s = BEAT.ctx.createBufferSource(); s.buffer = BEAT.buf; s.connect(BEAT.ctx.destination); s.start(BEAT.ctx.currentTime + 0.02, off + 0.02); BEAT.src = s;
}
function beatOff() { BEAT.on = false; beatStop(); BEAT.src = null; $('beatBtn').textContent = '▶ Play your beat'; if (BEAT.rate0 != null) { S.rate = BEAT.rate0; vid2.playbackRate = S.rate; BEAT.rate0 = null; for (const o of document.querySelectorAll('[data-rate]')) o.setAttribute('aria-pressed', +o.dataset.rate === S.rate); } }
$('beatBtn').addEventListener('click', async () => {
  if (BEAT.on) { vid2.pause(); beatOff(); return; }
  try {
    BEAT.ctx = BEAT.ctx || new (window.AudioContext || window.webkitAudioContext)(); await BEAT.ctx.resume(); // must start from a tap
    $('beatBtn').disabled = true; const R = S.results[S.sel]; await beatFor(R); $('beatSave').classList.remove('hidden');
    // the beat plays at real speed, so the video does too
    BEAT.rate0 = S.rate; S.rate = 1; vid2.playbackRate = 1; for (const o of document.querySelectorAll('[data-rate]')) o.setAttribute('aria-pressed', o.dataset.rate === '1');
    BEAT.on = true; $('beatBtn').textContent = '■ Stop beat';
    await seekTo(vid2, R.series[0].time); try { await vid2.play(); } catch (e) {} loop();
  } catch (e) { $('beatTxt').textContent = 'The beat could not be made here: ' + (e.message || e); beatOff(); }
  finally { $('beatBtn').disabled = false; }
});
vid2.addEventListener('play', () => { if (BEAT.on) { if (vid2.playbackRate !== 1) { beatOff(); return; } beatStart(); } });
vid2.addEventListener('pause', () => {
  if (!BEAT.on) return; const R = S.results[S.sel], atEnd = vid2.currentTime >= R.series[R.series.length - 1].time - 0.05;
  if (!atEnd) { beatStop(); return; } // paused by you: the beat waits and picks up where the video is
  BEAT.src = null; beatOff(); // the clip ended: let the last bar ring out
});
vid2.addEventListener('ratechange', () => { if (BEAT.on && vid2.playbackRate !== 1) beatOff(); });
// Smaller audio files: AAC in .m4a (plays everywhere, iPhone included), else Opus in .ogg, else WAV.
// At these bit rates the difference from the WAV is not audible for this kind of music.
// (Mediabunny is loaded once only: loading it again would break the open video's reader)
async function encodeAudio(buf) {
  if (!self.Mediabunny) await AirVideo.loadScript('lib/mediabunny.min.js');
  const MB = Mediabunny, tries = [['aac', () => new MB.Mp4OutputFormat({fastStart: 'in-memory'}), 'm4a', 'audio/mp4', 160e3], ['opus', () => new MB.OggOutputFormat(), 'ogg', 'audio/ogg', 128e3]];
  for (const [codec, fmt, ext, type, bitrate] of tries) {
    try {
      if (!(await MB.canEncodeAudio(codec, {numberOfChannels: 2, sampleRate: buf.sampleRate, bitrate}))) continue;
      const out = new MB.Output({format: fmt(), target: new MB.BufferTarget()}), src = new MB.AudioBufferSource({codec, bitrate});
      out.addAudioTrack(src); await out.start(); await src.add(buf); src.close(); await out.finalize();
      return {blob: new Blob([out.target.buffer], {type}), ext};
    } catch (e) { console.warn('audio encode', codec, e); }
  }
  return {blob: AirBeat.wav(buf), ext: 'wav'};
}
$('beatSave').addEventListener('click', async () => {
  const R = S.results[S.sel];
  try { $('beatSave').disabled = true; const b = await beatFor(R), a = await encodeAudio(b); save(`hoptics-beat-clip${R.clipNo}.${a.ext}`, a.blob); $('beatTxt').textContent = `Saved as .${a.ext} (${(a.blob.size / 1e6).toFixed(1)} MB).`; }
  catch (e) { $('beatTxt').textContent = 'Could not save the beat: ' + (e.message || e); } finally { $('beatSave').disabled = false; }
});
// Saved videos carry the logo in the top-left corner (the readout moves down under it) and, with a beat, a small
// copy of the fingerprint in the bottom-left corner: the force meter sits top right, so these corners are free.
function brandOn(x, W, H, im, fp) {
  const u = Math.max(26, Math.round(Math.min(W, H) / 13)), m = Math.round(u * 0.3);
  x.save(); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = u * 0.25;
  if (im) x.drawImage(im, m, m, u, u);
  const f = Math.round(u * 0.5); x.font = `700 ${f}px "Chakra Petch", sans-serif`; x.textBaseline = 'middle';
  const tx = m + (im ? u + u * 0.2 : 0), ty = m + u / 2; x.fillStyle = '#e9f0ff'; x.fillText('HOP', tx, ty); x.fillStyle = '#3ef2ff'; x.fillText('TICS', tx + x.measureText('HOP').width, ty);
  if (fp) { // a small square cut from the middle of the fingerprint picture (the bloom), with a thin frame
    const fs = Math.round(Math.min(W, H) * 0.17), y = H - fs - m, sw = Math.min(fp.width, fp.height);
    x.globalAlpha = 0.92; x.beginPath(); x.roundRect ? x.roundRect(m, y, fs, fs, fs * 0.12) : x.rect(m, y, fs, fs); x.save(); x.clip();
    x.drawImage(fp, (fp.width - sw) / 2, (fp.height - sw) / 2, sw, sw, m, y, fs, fs); x.restore();
    x.globalAlpha = 1; x.shadowBlur = 0; x.strokeStyle = 'rgba(62,242,255,.55)'; x.lineWidth = Math.max(1, fs / 120); x.stroke();
  }
  x.restore(); return m + u + m * 0.6; // where the readout can start
}
// A finished video opens in a player first; you save or share it from there (Nora: no surprise downloads).
let vpURL = null;
function previewVideo(blob, name, note) {
  if (vpURL) URL.revokeObjectURL(vpURL); vpURL = URL.createObjectURL(blob);
  const v = $('vpVid'), pic = /^image/.test(blob.type), im = $('vpImg'); $('vpH').textContent = pic ? 'Your photo' : 'Your video'; v.classList.toggle('hidden', pic); im.classList.toggle('hidden', !pic); if (pic) im.src = vpURL; else v.src = vpURL; $('vpTxt').textContent = note || ''; $('vidPrev').classList.remove('hidden');
  const file = (() => { try { return new File([blob], name, {type: blob.type}); } catch (e) { return null; } })();
  $('vpShare').classList.toggle('hidden', !(file && navigator.canShare && navigator.canShare({files: [file]})));
  $('vpSave').onclick = async () => { if (await core.saveFile(name, blob, $('vpTxt'))) $('vpTxt').textContent = 'Saved.'; };
  $('vpShare').onclick = async () => { try { await navigator.share({files: [file], title: 'Hoptics'}); } catch (e) {} };
  setTimeout(() => $('vpSave').focus(), 30);
}
function closePreview() { const v = $('vpVid'); $('vpImg').removeAttribute('src'); v.pause(); v.removeAttribute('src'); v.load(); $('vidPrev').classList.add('hidden'); if (vpURL) { URL.revokeObjectURL(vpURL); vpURL = null; } }
$('vpClose').addEventListener('click', closePreview);
$('vidPrev').addEventListener('keydown', e => { if (e.key === 'Escape') closePreview(); });
// The whole analysed clip, as shown in the player (video, skeleton or Hoptic), at real speed, made frame by frame
// (not recorded live, so nothing is dropped and the beat sits exactly on the landings).
// The look (video, skeleton or Hoptic, and its background) is fixed when the button is pressed: switching views while the
// video is being made changes only the player, never the saved file.
const lookNow = () => ({view: S.view || 'video', skel: S.skel});
function oneVideo() { if (S.making) { toast('One video at a time. This one is still being made.'); return false; } S.making = true; return true; }
// after: draws on the picture before the numbers go on top (hiding faces). slow: 4 = a quarter of real speed. t0, t1: only this part.
async function renderJumpVideo(R, buf, fp, msg, after, o = {}) {
  const look = o.look || lookNow(), src = S.src, SW = S.W, SH = S.H, slow = o.slow || 1;
  if (look.view !== 'video' && look.skel === 'frame' && !stillFor(R)) for (let k = 0; k < 100 && !R._still && R._stillLoading; k++) await new Promise(r => setTimeout(r, 150)); // the still background must be there from the first frame
  if (!self.Mediabunny) await AirVideo.loadScript('lib/mediabunny.min.js'); const MB = Mediabunny;
  const W = Math.min(1280, SW) & ~1, H = Math.round(W * SH / SW) & ~1, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const vcodec = await MB.getFirstEncodableVideoCodec(['avc', 'vp9', 'av1', 'vp8'], {width: W, height: H});
  if (!vcodec) throw new Error('this browser cannot make videos');
  const mp4 = vcodec === 'avc' || vcodec === 'av1', acodec = buf ? await MB.getFirstEncodableAudioCodec(mp4 ? ['aac', 'opus'] : ['opus'], {numberOfChannels: 2, sampleRate: buf.sampleRate}) : null;
  const out = new MB.Output({format: mp4 ? new MB.Mp4OutputFormat({fastStart: 'in-memory'}) : new MB.WebMOutputFormat(), target: new MB.BufferTarget()});
  const sf = src.fps || 30, fps = slow > 1 ? 30 : Math.min(60, Math.round(sf)), vsrc = new MB.CanvasSource(c, {codec: vcodec, bitrate: MB.QUALITY_HIGH});
  out.addVideoTrack(vsrc, {frameRate: fps});
  const asrc = acodec ? new MB.AudioBufferSource({codec: acodec, bitrate: 160e3}) : null; if (asrc) out.addAudioTrack(asrc);
  await out.start();
  const im = await logo(), ser = R.series, t0 = o.t0 == null ? ser[0].time : o.t0, t1 = o.t1 == null ? ser[ser.length - 1].time : o.t1, near = t => R.tracked[idxAt(R, t)].index, a = o.t0 == null ? R.tracked[0].index : near(t0), b = o.t1 == null ? R.tracked[R.tracked.length - 1].index : near(t1), k = W / SW, mm = {k, to: (px, py) => [px * k, py * k]};
  let last = -1, held = 0;
  try {
    for await (const {frame, index, time} of src.frames(a, b)) {
      const ts = Math.max(0, time - t0); if (ts < last + 0.5 / fps - 1e-6) { frame.close(); continue; } // keep at most the output frame rate
      src.draw(x, frame, W, H); frame.close(); if (after) after(x, k, idxAt(R, time));
      core.hudTop = Math.max(0, brandTop(W, H) - 8 * (W / 700)); drawHudOn(x, W, H, mm, R, idxAt(R, time), W / 700, false, look); core.hudTop = 0; brandOn(x, W, H, im, fp);
      if (slow > 1) { while (held / fps < (ts + 1 / sf) * slow - 1e-6) { await vsrc.add(held / fps, 1 / fps); held++; } } else await vsrc.add(ts, 1 / fps);
      last = ts;
      if (index % 10 === 0) msg(`Making the video… ${Math.round(ts / (t1 - t0) * 100)}%`);
    }
  } finally { core.hudTop = 0; }
  vsrc.close();
  if (asrc) { // the beat, cut to the clip plus its last bar ringing out
    const len = Math.min(buf.length, Math.round((t1 - t0 + 1.5) * buf.sampleRate)), ab = new AudioBuffer({numberOfChannels: 2, length: len, sampleRate: buf.sampleRate});
    for (let ch = 0; ch < 2; ch++) ab.copyToChannel(buf.getChannelData(ch).subarray(0, len), ch);
    await asrc.add(ab); asrc.close();
  }
  await out.finalize(); drawAll();
  return {blob: new Blob([out.target.buffer], {type: mp4 ? 'video/mp4' : 'video/webm'}), ext: mp4 ? 'mp4' : 'webm', sound: !!asrc};
}
function brandTop(W, H) { const u = Math.max(26, Math.round(Math.min(W, H) / 13)), m = Math.round(u * 0.3); return m + u + m * 0.6; }
const VIEW_NAME = {video: 'video', skeleton: 'skeleton', character: 'Hoptic'};
function vidSaveLabel() { const b = $('vidSave'); if (b && !b.disabled) b.textContent = `⤓ Save video${S.view && S.view !== 'video' ? ` (${VIEW_NAME[S.view]})` : ''}`; }
$('vidSave').addEventListener('click', async () => {
  const R = S.results[S.sel], btn = $('vidSave'), look = lookNow(); if (!R || btn.disabled || !oneVideo()) return;
  btn.disabled = true; vid2.pause(); const msg = t => { btn.textContent = t.replace('Making the video… ', 'Saving… '); };
  try {
    const v = await renderJumpVideo(R, null, null, msg, null, {look}), name = `hoptics-clip${R.clipNo}-${look.view === 'character' ? 'hoptic' : look.view}.${v.ext}`;
    toast((await core.saveFile(name, v.blob, $('shareMsg'))) ? `Video saved (${(v.blob.size / 1e6).toFixed(1)} MB).` : 'Could not save the video.');
  } catch (e) { toast('Could not make the video: ' + (e.message || e)); }
  finally { S.making = false; btn.disabled = false; vidSaveLabel(); }
});
$('beatVid').addEventListener('click', async () => {
  const R = S.results[S.sel], btn = $('beatVid'), look = lookNow(); if (btn.disabled || !oneVideo()) return;
  btn.disabled = true; vid2.pause(); const msg = t => { $('beatTxt').textContent = t; };
  try {
    msg('Mixing your beat…'); const buf = await beatFor(R), fp = document.createElement('canvas'); drawFingerprint(R, fp);
    const v = await renderJumpVideo(R, buf, fp, msg, null, {look});
    msg(`Your video with the beat is ready (${(v.blob.size / 1e6).toFixed(1)} MB${v.sound ? '' : ', without sound: this browser cannot encode audio'}).`);
    previewVideo(v.blob, `hoptics-clip${R.clipNo}-with-beat.${v.ext}`, BEAT.plan ? BEAT.plan.summary.join(' · ') : '');
  } catch (e) { msg('Could not make the video: ' + (e.message || e)); }
  finally { S.making = false; btn.disabled = false; }
});
/* ---------- Weekly challenges and friend battles ---------- */
function isoWeek(d = new Date()) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return `${t.getUTCFullYear()}-W${String(Math.ceil(((t - y) / 864e5 + 1) / 7)).padStart(2, '0')}`; }
const WEEKLY = [
  {key: 'quiet', sport: '*', text: 'Ninja feet: a landing-silence score of 70 or more', test: s => s.quiet >= 70},
  {key: 'flow', sport: '*', text: 'Flow state: a flow score of 75 or more', test: s => s.flow >= 75},
  {key: 'hang', sport: '*', text: 'Hang time: one flight of 0.6 s or more', test: s => s.longest >= 0.6},
  {key: 'beat', sport: '*', text: 'Metronome: rhythm steadiness of 80 or more over 3+ jumps', test: s => s.steady >= 80},
  {key: 'soft', sport: '*', text: 'Feather: 3 or more landings, all under 4 body weights', test: s => s.soft3},
  {key: 'spin', sport: '*', text: 'Spin cycle: rotate at 1.5 rev/s or faster', test: s => s.rot >= 1.5},
  {key: 'dropsoft', sport: 'parkour', text: 'Big drop, soft touch: a 1.5 m+ drop landed under 6 body weights', test: s => s.dropSoft},
  {key: 'combo', sport: '*', text: 'Combo: 3 flips or spins in a row', test: s => s.combo >= 3},
];
function weeklySet() {
  const wk = isoWeek(); let h = 0; for (const ch of wk) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const gen = WEEKLY.filter(w => w.sport === '*'), sp = WEEKLY.filter(w => w.sport === 'parkour');
  const a = gen[h % gen.length], b = gen[(h >>> 4) % gen.length] === a ? gen[(h % gen.length + 1) % gen.length] : gen[(h >>> 4) % gen.length];
  return {wk, list: [a, b, sp[0] || gen[(h >>> 8) % gen.length]].filter((x, i, arr) => arr.indexOf(x) === i)};
}
// numbers a battle or challenge can be about (higher is better unless lo)
const BM = {
  longest: {name: 'Longest flight', u: 's', d: 2}, jump: {name: 'Highest jump', u: 'm', d: 2}, speed: {name: 'Top speed', u: 'm/s', d: 1}, rot: {name: 'Fastest rotation', u: 'rev/s', d: 2},
  foot: {name: 'Fastest foot', u: 'm/s', d: 1}, quiet: {name: 'Landing silence', u: '/100', d: 0}, flow: {name: 'Flow score', u: '/100', d: 0}, steady: {name: 'Rhythm steadiness', u: '/100', d: 0},
  tof: {name: 'Trampoline time of flight', u: 's', d: 2}, combo: {name: 'Most flips in a row', u: 'flips', d: 0}, climbSpeed: {name: 'Climbing speed', u: 'm/min', d: 1},
  jumpLeg: {name: 'Highest jump, in leg lengths', u: 'legs', d: 2, fair: 1}, fairSpeed: {name: 'Top speed, size-adjusted', u: 'm/s*', d: 1, fair: 1},
  // lifting (Mateo Ruiz): estimated max from measured bar speed. The weight on the bar is the lifter's own word, so lifting
  // battles are for friends you trust; the proof shows the speed and the maths behind the estimate add up.
  sqMax: {name: 'Squat, estimated max', u: 'kg', d: 0}, bpMax: {name: 'Bench, estimated max', u: 'kg', d: 0}, dlMax: {name: 'Deadlift, estimated max', u: 'kg', d: 0},
  snMax: {name: 'Snatch, estimated max', u: 'kg', d: 0}, cjMax: {name: 'Clean & jerk, estimated max', u: 'kg', d: 0},
};
// lifting battle keys, the lift each belongs to, and the general load–speed line used for the estimate (as in lift.js)
const LIFT_BM = {sqMax: ['squat', 1.68, 1.36], bpMax: ['bench', 1.69, 1.52], dlMax: ['deadlift', 1.45, 1.30], snMax: ['snatch', 2.55, 0.90], cjMax: ['cj', 2.15, 0.80]};
function insightSummary() {
  const ins = S.results.map(R => R.ins || {}), mx = f => { const v = ins.map(f).filter(Number.isFinite); return v.length ? Math.max(...v) : NaN; };
  const lands = S.results.flatMap(R => R.moves.filter(m => good(m) && m.kind === 'flight' && Number.isFinite(m.landingPeak)));
  return {
    quiet: mx(I => I.sound && I.sound.landings && I.sound.landings.length ? Math.max(...I.sound.landings.map(l => l.score)) : NaN),
    flow: mx(I => I.flow && !I.flow.short ? I.flow.score : NaN), steady: mx(I => I.rhythm && I.rhythm.beats >= 3 ? I.rhythm.steadiness : NaN),
    soft3: lands.length >= 3 && lands.every(m => m.landingPeak < 4), dropSoft: lands.some(m => m.feetDrop >= 1.5 && m.landingPeak < 6),
    combo: mx(I => I.tricking ? I.tricking.longestCombo : NaN), tof: mx(I => I.trampoline && I.trampoline.bounces.length ? I.trampoline.tof : NaN),
    climbOk: ins.some(I => I.climbing && I.climbing.height >= 3 && I.climbing.moving >= 0.7), climbSpeed: mx(I => I.climbing ? I.climbing.vSpeed : NaN),
    jump: mx(I => NaN), speed: NaN,
    ...(() => { const sm = S.results.map(R => R.summary || {}), m2 = k => { const v = sm.map(x => x[k]).filter(Number.isFinite); return v.length ? Math.max(...v) : NaN; }; return {jump: m2('jump'), speed: m2('peakSpeed')}; })(),
  };
}
// Battle codes: plain text anyone can paste in a chat. Honour system (no server); the check letters only catch typos.
const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
const chk = s => { let h = 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) % 1296; return h.toString(36).padStart(2, '0').toUpperCase(); };

/* ---------- Proof codes: a battle number travels with the measurements it came from ---------- */
// The receiver recomputes the number from those measurements. A typed-in number has no proof, and a proof that
// does not add up is flagged. A determined cheat could still forge consistent data; casual cheating stops.
const r3 = v => Math.round(v * 1000) / 1000;
function bestProofs() {
  const P = {}, put = (k, v, p) => { if (Number.isFinite(v) && (!P[k] || v > P[k].v)) P[k] = {v, p}; };
  for (const R of S.results) {
    const ser = R.series, fl = R.moves.filter(m => good(m) && m.kind === 'flight' && m.duration >= 0.15), I = R.ins || {};
    for (const m of fl) {
      const n = 12, ys = [], ts = []; for (let q = 0; q < n; q++) { const i = Math.round(m.a + (m.b - m.a) * q / (n - 1)); ts.push(r3(ser[i].t - ser[m.a].t)); ys.push(r3(ser[i].com[1])); }
      put('longest', m.duration, {T: r3(m.duration), ts, ys});
      const jv = m.jumpHeight ?? m.rise; if (Number.isFinite(jv)) put('jump', jv, {T: r3(m.duration), ts, ys, jh: m.jumpHeight != null ? 1 : 0});
      if (m.flipTurns) put('rot', m.peakOmega / 360, {turns: m.flipTurns, T: r3(m.duration)});
    }
    const tr = ser.map((x, i) => [x, i]).filter(([x]) => !x.est);
    if (tr.length) { const vs = tr.map(([x]) => x.speed).sort((a, b) => a - b), v = vs[Math.min(vs.length - 1, Math.floor(vs.length * 0.98))], i0 = tr.find(([x]) => x.speed >= v)[1];
      const pts = []; for (let i = Math.max(0, i0 - 6); i <= Math.min(ser.length - 1, i0 + 6); i++) pts.push([r3(ser[i].t), ...ser[i].com.map(r3)]); put('speed', v, {pts}); }
    if (I.sound && I.sound.landings) for (const l of I.sound.landings) { const k0 = Math.round((l.t - R.audio.t0) * R.audio.rate); put('quiet', l.score, {floor: r3(I.sound.floor), db: R.audio.db.slice(Math.max(0, k0 - 10), k0 + 36).map(v => Math.round(v * 10) / 10)}); }
    if (I.rhythm && I.rhythm.beats >= 3) put('steady', I.rhythm.steadiness, {t0s: fl.map(m => r3(m.t0))});
    if (I.flow && !I.flow.short) put('flow', I.flow.score, {hes: r3(I.flow.hesitation), tr: r3(I.flow.turnRate), np: I.flow.pauses.length, dur: r3(I.flow.dur)});
    if (I.trampoline && I.trampoline.bounces.length) put('tof', I.trampoline.tof, {ds: I.trampoline.bounces.map(b => r3(b.tof))});
    if (I.tricking && I.tricking.tricks.length) put('combo', I.tricking.longestCombo, {tt: I.tricking.tricks.map(x => [r3(x.t), r3(ser[x.end].time)])});
    if (I.climbing && Number.isFinite(I.climbing.vSpeed)) put('climbSpeed', I.climbing.vSpeed, {h: r3(I.climbing.height), mt: r3(I.climbing.moveTime)});
  }
  return P;
}
function storeProofs() { const d = store.get(); d.proofs = d.proofs || {}; for (const [k, x] of Object.entries(bestProofs())) if (!d.proofs[k] || x.v > d.proofs[k].v) d.proofs[k] = x; store.set(d); }
function checkProof(k, v, p) {
  if (!p || typeof p !== 'object') return 'none';
  if (FAIR[k]) return p.L >= 0.5 && p.L <= 1.25 ? checkProof(FAIR[k][0], v / FAIR[k][1](p.L), p) : 'bad';
  const near = (a, b, tol) => Number.isFinite(a) && Math.abs(a - b) <= tol, arr = x => Array.isArray(x) && x.every(Number.isFinite);
  try {
    if (k === 'longest' || k === 'jump') {
      if (!arr(p.ts) || !arr(p.ys) || p.ts.length !== p.ys.length || p.ts.length < 6 || !Number.isFinite(p.T)) return 'bad';
      // free fall: heights must follow a parabola with gravity, over the stated time
      const g = 9.81, n = p.ts.length, Y = p.ys.map((y, i) => y + g / 2 * p.ts[i] ** 2), mt = p.ts.reduce((a, b) => a + b) / n, my = Y.reduce((a, b) => a + b) / n;
      let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (p.ts[i] - mt) * (Y[i] - my); sxx += (p.ts[i] - mt) ** 2; }
      const b = sxx ? sxy / sxx : 0, a = my - b * mt, rms = Math.sqrt(p.ts.reduce((q, t, i) => q + (a + b * t - g / 2 * t * t - p.ys[i]) ** 2, 0) / n);
      if (rms > Math.max(0.1, 0.12 * p.T) || p.ts[n - 1] < p.T * 0.8 || p.ts[n - 1] > p.T * 1.05) return 'bad';
      if (k === 'longest') return near(p.T, v, 0.011) ? 'ok' : 'bad';
      const h = p.jh ? g * p.T * p.T / 8 : b * b / (2 * g);
      return near(h, v, Math.max(0.05, v * 0.15)) ? 'ok' : 'bad';
    }
    if (k === 'rot') { if (!(p.turns >= 1 && p.T > 0)) return 'bad'; const avg = p.turns / p.T; return v >= avg * 0.95 && v <= avg * 2.2 + 0.05 ? 'ok' : 'bad'; }
    if (k === 'speed') {
      if (!Array.isArray(p.pts) || p.pts.length < 5 || !p.pts.every(arr)) return 'bad';
      let mx = 0; for (let i = 2; i < p.pts.length; i++) { const A = p.pts[i - 2], B = p.pts[i]; mx = Math.max(mx, Math.hypot(B[1] - A[1], B[2] - A[2], B[3] - A[3]) / (B[0] - A[0])); }
      return near(mx, v, Math.max(0.5, v * 0.25)) ? 'ok' : 'bad';
    }
    if (k === 'quiet') {
      if (!arr(p.db) || !Number.isFinite(p.floor)) return 'bad';
      const on = p.db.findIndex(x => x > p.floor + 20); if (on < 0) return 'bad';
      const pk = Math.max(...p.db.slice(on, on + 16)), sc = Math.round(Math.min(100, Math.max(0, 100 - (pk - p.floor - 20) * 2)));
      return near(sc, v, 1) ? 'ok' : 'bad';
    }
    if (k === 'steady') {
      if (!arr(p.t0s) || p.t0s.length < 3) return 'bad';
      const iv = p.t0s.slice(1).map((t, i) => t - p.t0s[i]), m = iv.reduce((a, b) => a + b) / iv.length, sd = Math.sqrt(iv.reduce((q, x) => q + (x - m) ** 2, 0) / iv.length);
      return near(iv.length > 1 ? Math.round(Math.min(100, Math.max(0, 100 * (1 - sd / m)))) : NaN, v, 1) ? 'ok' : 'bad';
    }
    if (k === 'flow') { const sc = Math.round(Math.min(100, Math.max(0, 100 - 70 * p.hes - 4 * Math.max(0, p.tr - 3) - 6 * p.np / Math.max(1, p.dur / 5)))); return near(sc, v, 1) ? 'ok' : 'bad'; }
    if (k === 'tof') return arr(p.ds) && p.ds.every(x => x > 0 && x < 3) && near(p.ds.reduce((a, b) => a + b, 0), v, 0.02) ? 'ok' : 'bad';
    if (k === 'combo') {
      if (!Array.isArray(p.tt) || !p.tt.every(arr)) return 'bad';
      let best = 0, cur = 0; p.tt.forEach((x, i) => { cur = i && x[0] - p.tt[i - 1][1] <= 0.8 ? cur + 1 : 1; best = Math.max(best, cur); });
      return best === v ? 'ok' : 'bad';
    }
    if (k === 'climbSpeed') return p.mt > 1 && near(p.h / p.mt * 60, v, Math.max(0.2, v * 0.02)) ? 'ok' : 'bad';
    if (LIFT_BM[k]) { // the estimate is recomputed from the stated weight and the measured speed; the speed must fit the rep's travel and time
      const [, a0, a1] = LIFT_BM[k]; if (!(p.ld > 0 && p.ld <= 600 && p.sp > 0 && p.sp < 4)) return 'bad';
      if (Number.isFinite(p.rom) && Number.isFinite(p.dur) && (p.rom < 0.1 || p.rom > 1.5 || p.dur <= 0 || Math.abs(p.rom / p.dur - p.sp) > p.sp * 0.2)) return 'bad';
      const pc = (a0 - p.sp) / a1; if (pc < 0.35 || pc > 1.15) return 'bad';
      return near(p.ld / Math.min(1, pc), v, Math.max(1.5, v * 0.01)) ? 'ok' : 'bad';
    }
  } catch (e) { return 'bad'; }
  return 'none';
}
const PROOF_TXT = {ok: '✓ measurements add up', bad: '⚠ the numbers in this code do not add up', none: 'no proof: typed in or from an older code'};
function proofFor(k, v) { const x = (store.get().proofs || {})[k]; return x && Math.abs(x.v - v) <= Math.max(0.01, Math.abs(v) * 0.005) ? x.p : undefined; }

/* ---------- Battles: 1v1, Best of 3 and Crew, rivals, streaks, badges (all on this device; codes travel as text or links) ---------- */
// Code formats (JSON inside HOPTICS-<base64>-<check>):
//   1v1:       {n, k, v, d, p?, r?}            r = an answer to a battle you sent
//   Best of 3: {f:'b3', n, ks:[3], vs:[3], ps?:[3], d, r?}
//   Crew:      {f:'c', i, n, k, b:[[name, value]...], p?, d}   the leaderboard travels with the code
const FMT_NAME = {d: '1v1', b3: 'Best of 3', c: 'Crew'};
function battleCode(o) { const p = b64u(JSON.stringify(o)); return `HOPTICS-${p}-${chk(p)}`; }
const cleanName = x => { const n = String(x).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40) || 'A friend'; return ['__proto__', 'constructor', 'prototype'].includes(n) ? n + ' ' : n; };
function readCode(txt) {
  if (String(txt).length > 20000) throw new Error('That text is too long to be a battle code.');
  const m = String(txt).match(/(?:HOPTICS|AIRTIME)-([A-Za-z0-9_-]+)-([0-9A-Z]{2})/); if (!m) throw new Error('No battle code found in that text.');
  if (chk(m[1]) !== m[2]) throw new Error('The code is incomplete or has a typo. Copy the whole code again.');
  let o; try { o = JSON.parse(unb64u(m[1])); } catch (e) { throw new Error('That code is damaged. Copy the whole code again.'); }
  const bad = () => { throw new Error('That code is not one Hoptics understands.'); };
  if (!o || typeof o !== 'object' || Array.isArray(o) || typeof o.n !== 'string') bad();
  const okK = k => typeof k === 'string' && Object.hasOwn(BM, k);
  if (o.f === undefined) { if (!okK(o.k) || !Number.isFinite(o.v)) bad(); }
  else if (o.f === 'b3') {
    if (!Array.isArray(o.ks) || !Array.isArray(o.vs) || o.ks.length !== 3 || o.vs.length !== 3 || !o.ks.every(okK) || new Set(o.ks).size !== 3 || !o.vs.every(Number.isFinite)) bad();
    if (o.ps !== undefined && (!Array.isArray(o.ps) || o.ps.length !== 3)) bad();
  } else if (o.f === 'c') {
    if (!okK(o.k) || typeof o.i !== 'string' || !/^[a-z0-9]{6,12}$/.test(o.i) || !Array.isArray(o.b) || !o.b.length || o.b.length > 30) bad();
    if (!o.b.every(e => Array.isArray(e) && e.length === 2 && typeof e[0] === 'string' && Number.isFinite(e[1]))) bad();
  } else bad();
  return o;
}
// Fair battles (dinosaur maths: palaeontologists compare the speed of animals of different size through their leg length).
// Worked out from the ordinary bests and your height, so nothing extra is stored. Size-adjusted = as if your legs were 0.94 m.
const FAIR = {jumpLeg: ['jump', L => 1 / L], fairSpeed: ['speed', L => Math.sqrt(0.94 / L)]}, legLen = () => { const h = store.get().height; return h >= 100 && h <= 230 ? Math.round(h * 0.53) / 100 : NaN; };
function myBest(k) {
  if (FAIR[k]) return myBest(FAIR[k][0]) * FAIR[k][1](legLen());
  if (LIFT_BM[k]) { const v = ((store.get().lift || {}).hist || []).filter(x => x.lift === LIFT_BM[k][0]).map(x => x.est).filter(Number.isFinite); return v.length ? Math.max(...v) : NaN; }
  const h = store.get().history || [];
  const v = h.map(x => x[k]).filter(Number.isFinite);
  return v.length ? Math.max(...v) : NaN;
}
const BT = {f: 'd', sel: [], incoming: null, fx: [], lastCode: '', lastK: null};
const hash32 = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36); };
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), x => (x % 36).toString(36)).join('');
const showV = (k, v) => `${fmt(v, BM[k].d)} ${BM[k].u}`;

/* --- Streaks and badges --- */
function prevWeek(n) { return isoWeek(new Date(Date.now() - n * 7 * 864e5)); }
function streak(d = store.get()) {
  const done = new Set(d.weeksDone || []); let n = 0, w = done.has(prevWeek(0)) ? 0 : 1;
  while (done.has(prevWeek(w))) { n++; w++; }
  return n;
}
const BADGES = [
  {id: 'first', name: 'First win', how: 'Win a battle', icon: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z'},
  {id: 'five', name: 'Five wins', how: 'Win 5 battles', icon: 'M5 4h14v4a7 7 0 0 1-14 0zM9 18h6M12 15v3M5 6H3a3 3 0 0 0 3 3M19 6h2a3 3 0 0 1-3 3'},
  {id: 'nemesis', name: 'Nemesis', how: 'Beat the same friend 3 times', icon: 'M4 20l7-7M20 20l-7-7M4 4l6 6M20 4l-6 6M3 17l4 4M17 21l4-4'},
  {id: 'bo3', name: 'Best of three', how: 'Win a Best of 3', icon: 'M4 18h4V9H4zM10 18h4V5h-4zM16 18h4v-7h-4z'},
  {id: 'sweep', name: 'Clean sweep', how: 'Win a Best of 3 by 3–0', icon: 'M4 12l5 5L20 6'},
  {id: 'crew', name: 'Crew starter', how: 'Start a crew battle', icon: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a6 6 0 0 1 12 0M10 20a6 6 0 0 1 12 0'},
  {id: 'king', name: 'Crew king', how: 'Top a crew board of 3 or more', icon: 'M3 8l4 4 5-7 5 7 4-4-2 11H5z'},
  {id: 'fire3', name: 'On fire', how: '3-week challenge streak', icon: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5'},
  {id: 'fire8', name: 'Unstoppable', how: '8-week challenge streak', icon: 'M12 2c1 5 7 6 7 12a7 7 0 0 1-14 0c0-4 3-5 3-9 2 1 4 4 4 7M12 22a3 3 0 0 0 3-3c0-2-3-3-3-5-1 2-3 3-3 5a3 3 0 0 0 3 3z'},
  {id: 'proven', name: 'Proven', how: 'Beat a number whose measurements add up', icon: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 12l3 3 5-6'},
  // lifting (Mateo Ruiz)
  {id: 'lift1', name: 'First set', how: 'Analyse a lifting set', icon: 'M3 12h18M5 8v8M8 6v12M16 6v12M19 8v8'},
  {id: 'lift10', name: 'Ten sets', how: 'Analyse 10 lifting sets', icon: 'M3 12h18M6 7v10M18 7v10M10 9h4v6h-4z'},
  {id: 'allfive', name: 'All five', how: 'Analyse all five lifts', icon: 'M4 18h3V8H4zM10.5 18h3V5h-3zM17 18h3v-7h-3zM3 21h18'},
  {id: 'bw1', name: 'Body weight', how: 'Lift your own body weight', icon: 'M12 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM4 10h16M7 10v9M17 10v9M12 8v13'},
  {id: 'bw2', name: 'Double body weight', how: 'Lift twice your body weight', icon: 'M8 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM16 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM3 10h18M5 10v9M19 10v9'},
  {id: 'grind', name: 'Grinder', how: 'Finish a rep slower than 0.20 m/s', icon: 'M12 21V9M7 14l5-5 5 5M5 4h14'},
  {id: 'pr', name: 'New heaviest', how: 'Beat your heaviest set in a lift', icon: 'M12 3l3 6 6 .5-4.5 4 1.5 6.5L12 17l-6 3 1.5-6.5L3 9.5 9 9z'},
];
const totalWins = d => Object.values(d.rivals || {}).reduce((a, r) => a + (r.w || 0), 0);
function award(d, id) { d.badges = d.badges || {}; if (d.badges[id]) return; d.badges[id] = new Date().toISOString().slice(0, 10); const B = BADGES.find(b => b.id === id); BT.fx.push({kind: 'badge', B}); }
function checkBadges(d) {
  if (totalWins(d) >= 1) award(d, 'first'); if (totalWins(d) >= 5) award(d, 'five');
  if (Object.values(d.rivals || {}).some(r => r.w >= 3)) award(d, 'nemesis');
  const st = streak(d); if (st >= 3) award(d, 'fire3'); if (st >= 8) award(d, 'fire8');
}
function rival(d, name, won, k) { d.rivals = d.rivals || {}; if (!Object.hasOwn(d.rivals, name)) d.rivals[name] = undefined; const r = d.rivals[name] || (d.rivals[name] = {w: 0, l: 0}); won ? r.w++ : r.l++; r.k = k; r.at = new Date().toISOString().slice(0, 10); const keys = Object.keys(d.rivals); if (keys.length > 100) delete d.rivals[keys[0]]; }

/* --- Scoring a battle against my current bests --- */
function score(b) {
  if (b.f === 'b3') { const me = b.ks.map(k => myBest(k)), mine = me.filter((v, i) => v > b.vs[i]).length, theirs = 3 - mine; return {me, mine, theirs}; }
  if (b.f === 'c') return {};
  const me = myBest(b.k); return {me, ahead: me > b.v};
}
// Decide open battles after new bests; returns messages and queues win moments
function settle(d) {
  const msgs = [];
  for (const b of d.battles || []) {
    if (b.status !== 'open') continue;
    if (b.f === 'b3') { const s = score(b); if (s.mine >= 2) { b.status = 'won'; rival(d, b.from, true, b.ks[0]); award(d, 'bo3'); if (s.mine === 3) award(d, 'sweep'); if (b.proof === 'ok') award(d, 'proven'); BT.fx.push({kind: 'win', b}); msgs.push(`You won the Best of 3 against ${b.from}!`); } }
    else if (b.f === 'c') {
      const me = myBest(b.k), my = b.board.find(e => e.me);
      if (my && me > my.v) { my.v = me; b.dirty = 1; msgs.push(`New crew score: ${showV(b.k, me)}. Send the update to your crew.`); }
      const top = b.board.slice().sort((x, y) => y.v - x.v)[0]; if (b.board.length >= 3 && top && top.me) award(d, 'king');
    } else if (!b.reply && myBest(b.k) > b.v) { b.status = 'won'; rival(d, b.from, true, b.k); if (b.proof === 'ok') award(d, 'proven'); BT.fx.push({kind: 'win', b}); msgs.push(`You beat ${b.from}'s ${BM[b.k].name.toLowerCase()}!`); }
  }
  checkBadges(d); return msgs;
}

/* --- Accepting a code --- */
function accept(o, d = store.get()) {
  d.battles = d.battles || []; d.seen = d.seen || [];
  const h = hash32(JSON.stringify(o)); if (d.seen.includes(h) && o.f !== 'c') return {dup: true};
  d.seen.push(h); if (d.seen.length > 200) d.seen = d.seen.slice(-200);
  const from = cleanName(o.n), at = new Date().toISOString().slice(0, 10); let b, msg;
  if (o.f === 'c') {
    b = d.battles.find(x => x.f === 'c' && x.id === o.i);
    if (!b) { b = {f: 'c', id: o.i, k: o.k, from, at, status: 'open', board: []}; d.battles.push(b); }
    for (const [nm, v] of o.b) { const n2 = cleanName(nm), e = b.board.find(x => x.n === n2 && !x.me); if (e) e.v = Math.max(e.v, v); else if (n2 !== d.name || !b.board.some(x => x.me)) b.board.push({n: n2, v}); }
    b.board = b.board.slice(0, 40); b.last = from; b.at = at;
    if (o.p) { const pr = checkProof(o.k, (o.b.find(e => cleanName(e[0]) === from) || [])[1], o.p); const e = b.board.find(x => x.n === from && !x.me); if (e) e.pr = pr; }
    msg = `${from}'s crew: ${BM[b.k].name}, ${b.board.length} on the board.`;
  } else if (o.f === 'b3') {
    const proofs = o.ks.map((k, i) => checkProof(k, o.vs[i], o.ps && o.ps[i])), proof = proofs.includes('bad') ? 'bad' : proofs.every(x => x === 'ok') ? 'ok' : 'none';
    b = {f: 'b3', from, ks: o.ks, vs: o.vs, at, reply: !!o.r, status: 'open', proof};
    d.battles.push(b);
    const s = score(b);
    if (b.reply) { b.status = s.mine >= 2 ? 'won' : 'lost'; rival(d, from, b.status === 'won', o.ks[0]); if (b.status === 'won') { award(d, 'bo3'); if (s.mine === 3) award(d, 'sweep'); BT.fx.push({kind: 'win', b}); } msg = `${from} answered your Best of 3: ${s.mine}–${3 - s.mine}.`; }
    else msg = `Best of 3 from ${from}: win two of the three to take it.`;
  } else {
    b = {f: 'd', from, k: o.k, v: o.v, at, reply: !!o.r, status: 'open', proof: checkProof(o.k, o.v, o.p)};
    d.battles.push(b);
    if (b.reply) { const won = !(o.v > myBest(o.k)); b.status = won ? 'won' : 'lost'; rival(d, from, won, o.k); if (won) BT.fx.push({kind: 'win', b}); msg = won ? `${from} answered with ${showV(o.k, o.v)}. You are still ahead!` : `${from} beat your number with ${showV(o.k, o.v)}. Your move!`; }
    else msg = `Battle on: beat ${showV(o.k, o.v)} (${BM[o.k].name}).`;
  }
  if (d.battles.length > 60) d.battles = d.battles.slice(-60);
  const more = settle(d); store.set(d);
  if (!b.reply && b.status === 'won' && more.length) msg = '';
  return {b, msg: (b.proof === 'bad' ? '⚠ The numbers in this code do not add up, so it may be edited. ' : '') + msg, more};
}

/* --- Making codes --- */
function proofOf(k) { if (FAIR[k]) { const q = proofOf(FAIR[k][0]), L = legLen(); return q && L > 0 ? {v: q.v * FAIR[k][1](L), p: {...q.p, L}} : null; } const pr = (store.get().proofs || {})[k], best = myBest(k); return pr && !(best > pr.v * 1.02) ? pr : null; }
function valOf(k) { const pr = proofOf(k); return +fmt(pr ? pr.v : myBest(k), BM[k].d); }
function codeFor(k, name, reply) { const pr = proofOf(k), o = {n: name, k, v: valOf(k), d: new Date().toISOString().slice(0, 10)}; if (pr) o.p = pr.p; if (reply) o.r = 1; return battleCode(o); }
function codeB3(ks, name, reply) { const o = {f: 'b3', n: name, ks, vs: ks.map(valOf), d: new Date().toISOString().slice(0, 10)}; const ps = ks.map(k => (proofOf(k) || {}).p || 0); if (ps.some(Boolean)) o.ps = ps; if (reply) o.r = 1; return battleCode(o); }
function codeCrew(b, name) { const o = {f: 'c', i: b.id, n: name, k: b.k, b: b.board.slice().sort((x, y) => y.v - x.v).slice(0, 30).map(e => [e.me ? name : e.n, e.v]), d: new Date().toISOString().slice(0, 10)}; const pr = proofOf(b.k); if (pr) o.p = pr.p; return battleCode(o); }
// A link opens Hoptics on the battle. Inside Claude a link cannot open the app, so the code is sent instead.
const linkable = () => !inClaude() && location.protocol === 'https:' && window.top === window;
const linkFor = code => linkable() ? `${location.origin}${location.pathname}#b=${code}` : '';
function shareText(code, line) { const u = linkFor(code); return u ? `${line} ${u}` : `${line} Paste this in Hoptics under Battles:\n${code}`; }
function myName() { const n = $('bName').value.trim(); if (n) { const d = store.get(); if (d.name !== n) { d.name = n.slice(0, 40); store.set(d); } } return n; }
async function sendCode(code, line, k, card) {
  BT.lastCode = code; BT.lastK = k; const txt = shareText(code, line);
  $('bOut').classList.remove('hidden'); $('bCode').value = txt; if (navigator.share) $('bShare').classList.remove('hidden');
  if (navigator.share) {
    try {
      const c = card ? await card() : null, file = c && typeof File === 'function' ? new File([c], 'hoptics-battle.png', {type: 'image/png'}) : null;
      if (file && navigator.canShare && navigator.canShare({files: [file]})) await navigator.share({files: [file], text: txt}); else await navigator.share({text: txt});
      $('bMsg').textContent = 'Sent. Your battle is on!'; return;
    } catch (e) { if (e && e.name === 'AbortError') { $('bMsg').textContent = 'Not sent yet: tap Copy, or Send again.'; return; } }
  }
  try { await navigator.clipboard.writeText(txt); $('bMsg').textContent = 'Copied. Paste it in a chat with your friend.'; } catch (e) { $('bMsg').textContent = 'Copy the text below and send it to your friend.'; $('bOut').querySelector('details').open = true; }
}

/* --- Duel card image (1080×1350) --- */
let logoImg = null; const brandFonts = () => (document.fonts ? Promise.all(['700 20px "Chakra Petch"', '600 20px "Chakra Petch"', '400 20px Barlow', '600 20px Barlow'].map(f => document.fonts.load(f))).catch(() => {}) : Promise.resolve()); // canvas text needs the fonts before it is drawn
const logo = () => brandFonts().then(() => logoImg || (logoImg = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'logo.svg'; })));
async function duelCard(spec) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1080, 1350); g.addColorStop(0, '#120a1f'); g.addColorStop(0.55, '#080b14'); g.addColorStop(1, '#06121a'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
  const glow = (cx, cy, r, col) => { const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(0, 0, 1080, 1350); };
  glow(180, 260, 620, 'rgba(255,62,165,.28)'); glow(940, 1150, 640, 'rgba(62,242,255,.22)');
  const L = await logo(); if (L) x.drawImage(L, 60, 56, 96, 96);
  x.font = '700 56px "Chakra Petch", sans-serif'; x.fillStyle = '#e9f0ff'; x.fillText('HOP', 172, 124); x.fillStyle = '#3ef2ff'; x.fillText('TICS', 172 + x.measureText('HOP').width, 124);
  x.textAlign = 'right'; x.font = '700 30px "Chakra Petch", sans-serif'; x.fillStyle = '#ff3ea5'; x.fillText(spec.kick.toUpperCase(), 1020, 118); x.textAlign = 'left';
  let fs = 112; do { x.font = `700 ${fs}px "Chakra Petch", sans-serif`; fs -= 4; } while (x.measureText(spec.title).width > 960 && fs > 40); x.fillStyle = '#e9f0ff'; x.fillText(spec.title, 60, 330);
  x.font = '600 40px Barlow, sans-serif'; x.fillStyle = '#9aa6c8'; x.fillText(spec.sub, 64, 392);
  let y = 470;
  for (const r of spec.rows) {
    x.fillStyle = 'rgba(255,255,255,.04)'; x.strokeStyle = r.hi ? '#c4ff3e' : '#232b4a'; x.lineWidth = 3; x.beginPath(); x.roundRect(60, y, 960, r.big ? 300 : 170, 28); x.fill(); x.stroke();
    x.font = '600 30px "Chakra Petch", sans-serif'; x.fillStyle = '#9aa6c8'; x.fillText(r.label.toUpperCase(), 100, y + 58);
    x.font = `700 ${r.big ? 150 : 80}px "Chakra Petch", sans-serif`; x.fillStyle = r.hi ? '#c4ff3e' : '#e9f0ff'; x.fillText(r.value, 96, y + (r.big ? 230 : 140));
    if (r.right) { x.textAlign = 'right'; x.font = '600 40px "Chakra Petch", sans-serif'; x.fillStyle = '#ff3ea5'; x.fillText(r.right, 980, y + (r.big ? 230 : 136)); x.textAlign = 'left'; }
    y += (r.big ? 300 : 170) + 24;
  }
  x.font = '700 64px "Chakra Petch", sans-serif'; x.fillStyle = '#ff3ea5'; x.fillText(spec.cta, 60, Math.max(y + 80, 1170));
  x.font = '28px Barlow, sans-serif'; x.fillStyle = '#9aa6c8'; x.fillText(spec.foot, 60, 1290);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
function cardSpecFor(kind, name) {
  if (BT.f === 'b3' || kind === 'b3') { const ks = BT.sel; return {kick: 'Best of 3', title: `${name || 'I'} challenge${name ? 's' : ''} you`, sub: 'Win two of three to take it', rows: ks.map(k => ({label: BM[k].name, value: showV(k, valOf(k))})), cta: 'Can you take two?', foot: 'Open the link, or paste the code in Hoptics → Battles'}; }
  const k = BT.sel[0]; return {kick: BT.f === 'c' ? 'Crew battle' : '1v1 battle', title: BT.f === 'c' ? 'Join the crew' : 'Beat this', sub: `${name || 'A friend'} · ${BM[k].name}`, rows: [{label: BM[k].name, value: showV(k, valOf(k)), big: 1, hi: 1}, {label: BT.f === 'c' ? 'Your spot on the board' : 'Your number', value: '?', right: BT.f === 'c' ? 'join in' : 'your move'}], cta: BT.f === 'c' ? 'Get on the board.' : 'Can you beat it?', foot: 'Open the link, or paste the code in Hoptics → Battles'};
}

/* --- Win moment --- */
function confetti() {
  const cv = $('winConf'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) { cv.width = 0; return; }
  const W = cv.width = innerWidth, H = cv.height = innerHeight, x = cv.getContext('2d'), cols = ['#c4ff3e', '#3ef2ff', '#ff3ea5', '#ffcf3e'];
  const P = Array.from({length: 120}, () => ({x: W / 2, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, s: 4 + Math.random() * 6, r: Math.random() * 6, c: cols[Math.random() * 4 | 0]}));
  let t = 0; const step = () => { x.clearRect(0, 0, W, H); for (const p of P) { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += 0.2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); } if (++t < 110 && !$('winFx').classList.contains('hidden')) requestAnimationFrame(step); else x.clearRect(0, 0, W, H); };
  requestAnimationFrame(step);
}
function nextFx() {
  const f = BT.fx.shift(); if (!f) { $('winFx').classList.add('hidden'); return; }
  const fx = $('winFx'); fx.classList.remove('hidden'); BT.cur = f;
  if (f.kind === 'badge') {
    $('winKick').textContent = 'Badge unlocked'; $('winTitle').textContent = f.B.name;
    $('winBody').innerHTML = `<svg viewBox="0 0 24 24" style="width:72px;height:72px;fill:none;stroke:#ffcf3e;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round"><path d="${f.B.icon}"/></svg><p>${esc(f.B.how)}</p>`;
    $('winAct').classList.add('hidden'); $('winShare').classList.add('hidden');
  } else {
    const b = f.b; $('winKick').textContent = b.f === 'b3' ? 'Best of 3' : '1v1 battle'; $('winTitle').textContent = 'You win!';
    const rv = (store.get().rivals || {})[b.from] || {w: 0, l: 0};
    const line = b.f === 'b3' ? `${score(b).mine}–${3 - score(b).mine} against ${b.from}` : `${showV(b.k, myBest(b.k))} beats ${b.from}'s ${showV(b.k, b.v)}`;
    $('winBody').innerHTML = `<p style="font-size:18px">${esc(line)}</p><p class="small">Head to head: <b style="color:var(--li)">${rv.w}</b>–<b style="color:var(--bad)">${rv.l}</b></p>`;
    $('winAct').textContent = 'Send my answer'; $('winAct').classList.remove('hidden'); $('winShare').classList.remove('hidden');
  }
  confetti(); setTimeout(() => $('winClose').focus(), 50);
}
function playFx() { if (BT.fx.length && $('winFx').classList.contains('hidden')) nextFx(); }
$('winClose').addEventListener('click', nextFx);
$('winFx').addEventListener('keydown', e => { if (e.key === 'Escape') nextFx(); });
$('winAct').addEventListener('click', () => { const b = BT.cur && BT.cur.b; if (!b) return; const nm = myName() || store.get().name || 'A friend'; nextFx(); answer(b, nm); });
$('winShare').addEventListener('click', async () => {
  const b = BT.cur && BT.cur.b; if (!b) return; const nm = store.get().name || '';
  const blob = await duelCard(b.f === 'b3' ? {kick: 'Best of 3 · won', title: 'I won', sub: `${nm || 'Me'} vs ${b.from}`, rows: b.ks.map((k, i) => ({label: BM[k].name, value: showV(k, myBest(k)), right: `vs ${fmt(b.vs[i], BM[k].d)}`, hi: myBest(k) > b.vs[i]})), cta: 'Who is next?', foot: 'Measured with Hoptics · estimates from video'}
    : {kick: '1v1 · won', title: 'I won', sub: `${nm || 'Me'} vs ${b.from}`, rows: [{label: BM[b.k].name, value: showV(b.k, myBest(b.k)), right: `vs ${fmt(b.v, BM[b.k].d)}`, big: 1, hi: 1}], cta: 'Who is next?', foot: 'Measured with Hoptics · estimates from video'});
  const file = blob && typeof File === 'function' ? new File([blob], 'hoptics-win.png', {type: 'image/png'}) : null;
  if (file && navigator.canShare && navigator.canShare({files: [file]})) { try { await navigator.share({files: [file]}); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  if (blob) saveFile('hoptics-win.png', blob, $('bMsg'));
});

/* --- Answer, rematch, crew update --- */
function answer(b, nm) {
  show('battle'); renderBattles();
  if (b.f === 'b3') { BT.f = 'b3'; BT.sel = b.ks.slice(); return sendCode(codeB3(b.ks, nm, true), `My answer to your Best of 3 in Hoptics:`, b.ks[0]); }
  BT.f = 'd'; BT.sel = [b.k]; sendCode(codeFor(b.k, nm, true), `My answer in Hoptics: ${BM[b.k].name} ${showV(b.k, valOf(b.k))}.`, b.k);
}
function rematch(k) { BT.f = 'd'; BT.sel = [k]; renderBattles(); $('bTiles').scrollIntoView({behavior: 'smooth', block: 'center'}); $('bMsg').textContent = `${BM[k].name} is picked. Tap Send battle.`; }

/* --- Page --- */
function tileKeys() { return Object.keys(BM).filter(k => Number.isFinite(myBest(k))); }
function renderStart() {
  const keys = tileKeys(), fromClip = BT.fromClip || new Set();
  for (const b of document.querySelectorAll('.bseg button')) b.setAttribute('aria-checked', b.dataset.f === BT.f);
  BT.sel = BT.sel.filter(k => keys.includes(k)); if (BT.f !== 'b3') BT.sel = BT.sel.slice(0, 1);
  $('bHint').textContent = !keys.length ? 'Analyse a clip first. Your best numbers show up here as battle tiles.'
    : BT.f === 'b3' ? (keys.length < 3 ? 'Best of 3 needs three of your numbers. Analyse a few more clips.' : `Pick three numbers (${BT.sel.length} of 3). Your friend has to beat two of them.`)
    : BT.sel.some(k => BM[k].fair) ? 'Fair battle: your leg length is part of the maths, so short and tall meet on equal terms. It is estimated from your height, and it travels with the code. A playful handicap, not science for children: they do not move like small adults.'
    : BT.f === 'c' ? 'Pick one number. Everyone in your group chat joins one leaderboard and sends it on.' : 'Pick one number. Your friend has to beat it.';
  $('bTiles').innerHTML = keys.map(k => `<button class="btile" data-k="${k}" aria-pressed="${BT.sel.includes(k)}"><small>${esc(BM[k].name)}</small><b>${fmt(myBest(k), BM[k].d)}</b><i>${esc(BM[k].u)}</i>${fromClip.has(k) ? '<span class="bnew">This clip</span>' : ''}</button>`).join('');
  const ready = BT.f === 'b3' ? BT.sel.length === 3 : BT.sel.length === 1;
  $('bStart').disabled = !ready; $('bCard').disabled = !ready;
  $('bStart').textContent = BT.f === 'c' ? 'Start crew battle' : 'Send battle';
}
function vsDuel(b, k) {
  const s = score(b), won = b.status === 'won', lost = b.status === 'lost', pct = Number.isFinite(s.me) ? Math.min(100, Math.round(100 * s.me / b.v)) : 0;
  const need = Number.isFinite(s.me) && !s.ahead ? `You need ${fmt(b.v - s.me + 10 ** -BM[b.k].d, BM[b.k].d)} ${BM[b.k].u} more` : '';
  const chip = won ? '<span class="chip win">You win</span>' : lost ? '<span class="chip lose">They lead</span>' : '<span class="chip live">Your move</span>';
  return `<div class="vs ${won ? 'win' : lost ? 'lose' : 'live'}"><div class="vshead"><b>${esc(b.from)}</b>${chip}</div>
    <div class="vsrow"><div class="me"><small>You</small><strong class="${s.ahead ? 'lead' : ''}">${fmt(s.me, BM[b.k].d)}</strong></div><em>VS</em><div class="them"><small>${esc(b.from)}</small><strong class="${!s.ahead ? 'lead' : ''}">${fmt(b.v, BM[b.k].d)}</strong></div></div>
    <div class="vsmetric">${esc(BM[b.k].name)} · ${esc(BM[b.k].u)}</div>${won || lost ? '' : `<div class="vsbar"><span style="width:${pct}%"></span></div>`}
    <p class="vsnote" style="color:${b.proof === 'ok' ? 'var(--li)' : b.proof === 'bad' ? '#ff3e6c' : 'var(--mute)'}">${PROOF_TXT[b.proof || 'none']}${need ? ' · ' + esc(need) : ''}</p>
    <div class="row">${!won ? '<button class="go" data-act="film">Film my attempt</button>' : ''}${Number.isFinite(s.me) ? `<button data-act="answer" data-i="${k}">${won ? 'Send my answer' : 'Send my number'}</button>` : ''}${won || lost ? `<button data-act="rematch" data-k="${b.k}">Rematch</button>` : ''}</div></div>`;
}
function vsB3(b, k) {
  const s = score(b), won = b.status === 'won', lost = b.status === 'lost';
  const chip = won ? '<span class="chip win">You win</span>' : lost ? '<span class="chip lose">They win</span>' : `<span class="chip live">${s.mine}–${s.theirs}</span>`;
  return `<div class="vs ${won ? 'win' : lost ? 'lose' : 'live'}"><div class="vshead"><b>${esc(b.from)} · Best of 3</b>${chip}</div>
    ${b.ks.map((kk, i) => `<div class="vsrow"><div class="me"><small>${esc(BM[kk].name)}</small><strong class="${s.me[i] > b.vs[i] ? 'lead' : ''}">${fmt(s.me[i], BM[kk].d)}</strong></div><em>${s.me[i] > b.vs[i] ? '✓' : 'VS'}</em><div class="them"><small>${esc(BM[kk].u)}</small><strong class="${!(s.me[i] > b.vs[i]) ? 'lead' : ''}">${fmt(b.vs[i], BM[kk].d)}</strong></div></div>`).join('')}
    <p class="vsnote">${won ? 'Two or more beaten. It is yours.' : `Beat ${Math.max(0, 2 - s.mine)} more to win.`} ${b.proof === 'bad' ? '<span style="color:#ff3e6c">⚠ numbers do not add up</span>' : ''}</p>
    <div class="row">${!won ? '<button class="go" data-act="film">Film my attempt</button>' : ''}${s.me.some(Number.isFinite) ? `<button data-act="answer" data-i="${k}">Send my answer</button>` : ''}</div></div>`;
}
function vsCrew(b, k) {
  const me = myBest(b.k), rows = b.board.slice().sort((x, y) => y.v - x.v), rank = rows.findIndex(e => e.me) + 1;
  return `<div class="vs live"><div class="vshead"><b>${esc(b.from)}'s crew · ${esc(BM[b.k].name)}</b><span class="chip crew">${rank ? `You are #${rank}` : 'Not on it yet'}</span></div>
    <div class="board">${rows.slice(0, 8).map((e, n) => `<div class="${e.me ? 'me' : ''}"><b>${n + 1}</b><span>${esc(e.me ? 'You' : e.n)}${e.pr === 'ok' ? ' <span style="color:var(--li)">✓</span>' : ''}</span><b>${fmt(e.v, BM[b.k].d)}</b></div>`).join('')}</div>
    <p class="vsnote">${rows.length} on the board${rows.length > 8 ? ' · top 8 shown' : ''}. Send the newest code back to the group so everyone sees it.</p>
    <div class="row">${Number.isFinite(me) ? `<button class="go" data-act="crew" data-i="${k}">${rank ? (b.dirty ? 'Send my new score' : 'Send the board') : 'Join with my best'}</button>` : '<button class="go" data-act="film">Film my attempt</button>'}</div></div>`;
}
function renderBattles() {
  const d = store.get(), ws = weeklySet(), wd = (d.weekly && d.weekly.wk === ws.wk) ? d.weekly.done || {} : {}, st = streak(d);
  const rv = Object.values(d.rivals || {}), W = rv.reduce((a, r) => a + r.w, 0), L = rv.reduce((a, r) => a + r.l, 0);
  $('bStats').innerHTML = `<div><b>${W}–${L}</b><span>Wins–losses</span></div><div class="fire"><b>${st}</b><span>Week streak</span></div><div><b>${Object.keys(d.badges || {}).length}/${BADGES.length}</b><span>Badges</span></div>`;
  if (!$('bName').value) $('bName').value = d.name || '';
  renderStart();
  const bl = d.battles || [];
  $('bList').innerHTML = bl.length ? bl.map((b, k) => [b, k]).reverse().map(([b, k]) => (b.f === 'b3' ? vsB3 : b.f === 'c' ? vsCrew : vsDuel)({...b, f: b.f || 'd'}, k)).join('') : '<p class="small">No battles yet. Pick a tile above and send one, or open a link a friend sent you.</p>';
  const rows = Object.entries(d.rivals || {}).sort((a, b) => (b[1].w + b[1].l) - (a[1].w + a[1].l)).slice(0, 10);
  $('bRivals').innerHTML = rows.length ? rows.map(([n, r]) => `<div class="rival"><div><b>${esc(n)}</b><small>${r.w > r.l ? 'You lead' : r.w < r.l ? 'They lead' : 'All square'}${r.k && BM[r.k] ? ' · last: ' + esc(BM[r.k].name) : ''}</small></div><div class="rec"><span class="w">${r.w}</span>–<span class="l">${r.l}</span></div>${r.k && BM[r.k] && Number.isFinite(myBest(r.k)) ? `<button data-act="rematch" data-k="${r.k}">Rematch</button>` : '<span></span>'}</div>`).join('') : '<p class="small">Win or lose a battle and your head-to-head record with each friend shows up here.</p>';
  const left = (() => { const now = new Date(), day = (now.getDay() + 6) % 7, end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7 - day), h = Math.max(0, Math.round((end - now) / 36e5)); return h > 48 ? `${Math.round(h / 24)} days left` : `${h} h left`; })();
  $('bStreak').textContent = st ? `${st}-week streak · ${left}` : left;
  $('weekList').innerHTML = `<p class="small">Week ${ws.wk.slice(-2)} · finish one each week to keep your streak</p>` + ws.list.map(w => `<div class="${wd[w.key] ? 'done' : ''}">${wd[w.key] ? '✓' : '◎'} ${esc(w.text)}</div>`).join('');
  $('bBadges').innerHTML = BADGES.map(B => { const on = (d.badges || {})[B.id]; return `<div class="badge ${on ? 'on' : ''}" title="${esc(B.how)}"><svg viewBox="0 0 24 24" fill="none" stroke="${on ? '#ffcf3e' : '#6f7ca3'}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${B.icon}"/></svg><b>${esc(B.name)}</b><small>${on ? esc(on) : esc(B.how)}</small></div>`; }).join('');
  renderIncoming();
}
function renderIncoming() {
  const o = BT.incoming, box = $('bIncoming'); if (!o) { box.classList.add('hidden'); return; }
  const from = cleanName(o.n);
  const what = o.f === 'b3' ? `Best of 3: ${o.ks.map((k, i) => `${BM[k].name} ${showV(k, o.vs[i])}`).join(' · ')}` : o.f === 'c' ? `Crew battle · ${BM[o.k].name} · ${o.b.length} on the board` : `${BM[o.k].name}: ${showV(o.k, o.v)}`;
  box.innerHTML = `<div class="winkick" style="color:var(--mg)">${o.r ? 'An answer' : 'New battle'}</div><h3>${esc(from)} ${o.r ? 'answered you' : o.f === 'c' ? 'invites you to a crew' : 'challenges you'}</h3><p class="small" style="margin:0">${esc(what)}</p><div class="row"><button class="go" id="inAccept">${o.r ? 'See the result' : 'Accept battle'}</button><button id="inLater">Not now</button></div>`;
  box.classList.remove('hidden');
  $('inAccept').onclick = () => { const r = accept(o); BT.incoming = null; $('bMsg').textContent = r.dup ? 'You already have this battle.' : [r.msg, ...(r.more || [])].join(' '); renderBattles(); playFx(); };
  $('inLater').onclick = () => { BT.incoming = null; renderIncoming(); };
}
document.querySelector('.bseg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; BT.f = b.dataset.f; $('bOut').classList.add('hidden'); $('bMsg').textContent = ''; renderStart(); });
$('bTiles').addEventListener('click', e => {
  const t = e.target.closest('.btile'); if (!t) return; const k = t.dataset.k;
  if (BT.f === 'b3') { BT.sel = BT.sel.includes(k) ? BT.sel.filter(x => x !== k) : BT.sel.length < 3 ? [...BT.sel, k] : BT.sel; } else BT.sel = [k];
  $('bOut').classList.add('hidden'); renderStart();
});
$('bStart').addEventListener('click', () => {
  const nm = myName(); if (!nm) { $('bMsg').textContent = 'Add your name first, so your friend knows who it is from.'; $('bName').focus(); return; }
  if (BT.f === 'b3') { if (BT.sel.length !== 3) return; sendCode(codeB3(BT.sel, nm), `${nm} challenges you to a Best of 3 in Hoptics: ${BT.sel.map(k => `${BM[k].name} ${showV(k, valOf(k))}`).join(', ')}. Win two to take it.`, BT.sel[0]); return; }
  const k = BT.sel[0]; if (!k) return;
  if (BT.f === 'c') {
    const d = store.get(); d.battles = d.battles || []; const b = {f: 'c', id: uid(), k, from: nm, at: new Date().toISOString().slice(0, 10), status: 'open', board: [{n: nm, v: valOf(k), me: 1}]};
    d.battles.push(b); award(d, 'crew'); store.set(d); renderBattles(); playFx();
    sendCode(codeCrew(b, nm), `${nm} started a Hoptics crew battle: ${BM[k].name}. Add your best and send it back to the group!`, k); return;
  }
  sendCode(codeFor(k, nm), `${nm} challenges you in Hoptics: beat my ${BM[k].name.toLowerCase()} of ${showV(k, valOf(k))}!`, k);
});
$('bCard').addEventListener('click', async () => {
  const nm = myName(), blob = await duelCard(cardSpecFor(BT.f, nm)); if (!blob) { $('bMsg').textContent = 'Could not make the card.'; return; }
  const file = typeof File === 'function' ? new File([blob], 'hoptics-battle.png', {type: 'image/png'}) : null;
  if (file && navigator.canShare && navigator.canShare({files: [file]})) { try { await navigator.share({files: [file]}); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  saveFile('hoptics-battle.png', blob, $('bMsg'));
});
$('bList').addEventListener('click', e => {
  const t = e.target.closest('button[data-act]'); if (!t) return; const d = store.get(), act = t.dataset.act, nm = myName() || d.name || '';
  if (act === 'film') { show('load'); toast('Film your attempt and analyse it. The battle updates by itself.'); return; }
  if (act === 'rematch') { rematch(t.dataset.k); return; }
  const b = (d.battles || [])[+t.dataset.i]; if (!b) return;
  if (!nm) { $('bMsg').textContent = 'Add your name first.'; $('bName').focus(); $('bName').scrollIntoView({block: 'center'}); return; }
  if (act === 'answer') answer({...b, f: b.f || 'd'}, nm);
  if (act === 'crew') {
    const me = valOf(b.k), my = b.board.find(x => x.me); if (my) my.v = Math.max(my.v, me); else b.board.push({n: nm, v: me, me: 1}); b.dirty = 0; store.set(d); renderBattles();
    sendCode(codeCrew(b, nm), `${nm}'s update for the Hoptics crew battle (${BM[b.k].name}). Paste or open it, add yours and send it on!`, b.k);
  }
});
$('bRivals').addEventListener('click', e => { const t = e.target.closest('button[data-act=rematch]'); if (t) rematch(t.dataset.k); });
$('bCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('bCode').value); $('bMsg').textContent = 'Copied. Send it to a friend.'; } catch (e) { $('bCode').select(); $('bMsg').textContent = 'Select the text and copy it.'; } });
$('bShare').addEventListener('click', () => navigator.share({text: $('bCode').value}).catch(() => {}));
$('bAccept').addEventListener('click', () => {
  try {
    const o = readCode($('bIn').value), r = accept(o);
    $('bIn').value = ''; $('bMsg').textContent = r.dup ? 'You already have this battle.' : [r.msg, ...(r.more || [])].join(' ');
    renderBattles(); playFx();
  } catch (e) { $('bMsg').textContent = e.message; }
});
function checkBattlesAndWeekly(s) {
  const d = store.get(), msgs = settle(d);
  const ws = weeklySet(); if (!d.weekly || d.weekly.wk !== ws.wk) d.weekly = {wk: ws.wk, done: {}};
  for (const w of ws.list) if (!d.weekly.done[w.key] && w.test(s)) { d.weekly.done[w.key] = new Date().toISOString().slice(0, 10); msgs.push('Weekly challenge done: ' + w.text.split(':')[0]); }
  if (Object.keys(d.weekly.done).length) { d.weeksDone = d.weeksDone || []; if (!d.weeksDone.includes(ws.wk)) { d.weeksDone.push(ws.wk); d.weeksDone = d.weeksDone.slice(-60); msgs.push(`Week streak: ${streak(d)}`); } }
  checkBadges(d); store.set(d); setTimeout(playFx, 1200); return msgs;
}
// A battle link (…#b=HOPTICS-…) opens the Battles page with the battle ready to accept
function openFromLink() {
  const m = location.hash.match(/^#b=(.+)$/); if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  try { BT.incoming = readCode(decodeURIComponent(m[1])); renderBattles(); show('battle'); } catch (e) { toast(e.message); }
}
addEventListener('hashchange', openFromLink);

function addHabits() {
  const d = store.get(); d.habits = d.habits || {};
  for (const R of S.results) { const H = R.ins && R.ins.habits; if (!H) continue; for (const k of ['takeoff', 'landing', 'twist', 'flip']) { d.habits[k] = d.habits[k] || {}; for (const v of H[k]) d.habits[k][v] = (d.habits[k][v] || 0) + 1; } }
  store.set(d);
}
$('battleBtn').addEventListener('click', () => { renderBattles(); show('battle'); });
$('resBattle').addEventListener('click', () => {
  const v = {...lineSummary(), ...insightSummary()}, keys = ['jump', 'longest', 'speed', 'rot', 'quiet', 'flow', 'steady', 'foot', 'tof', 'combo', 'climbSpeed'].filter(k => Object.hasOwn(BM, k) && Number.isFinite(v[k]));
  BT.fromClip = new Set(keys); BT.f = 'd'; BT.sel = keys.length ? [keys[0]] : []; try { vid2.pause(); } catch (e) {}
  renderBattles(); show('battle'); $('bMsg').textContent = keys.length ? 'Numbers from this clip are marked. Pick one and send it.' : '';
});
openFromLink();
$('battleBack').addEventListener('click', () => goHome());

/* ---------- Measure a spot ---------- */
const SP = {img: null, lm: null, scale: null, pts: [], items: [], refMode: false, vid: null};
function spotDraw() {
  const c = $('spotCv'), x = c.getContext('2d'); if (!SP.img) return;
  x.drawImage(SP.img, 0, 0, c.width, c.height);
  const lw = Math.max(2, c.width / 400);
  if (SP.lm) drawSkeleton(x, {k: 1, to: (a, b) => [a, b]}, SP.lm, '#c4ff3e', true, lw, false);
  if (SP.ruler) { const [a, b] = SP.ruler; x.strokeStyle = '#c4ff3e'; x.lineWidth = lw; x.setLineDash([lw * 3, lw * 3]); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); x.setLineDash([]); }
  const label = (p, q, t, col) => { x.strokeStyle = col; x.lineWidth = lw * 1.5; x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); for (const r of [p, q]) { x.beginPath(); x.arc(r[0], r[1], lw * 3, 0, 7); x.fillStyle = col; x.fill(); } if (t) { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, f = Math.max(14, c.width / 40); x.font = `700 ${f}px "Chakra Petch", sans-serif`; const w = x.measureText(t).width; x.fillStyle = 'rgba(8,11,20,.8)'; x.fillRect(mx - w / 2 - 6, my - f, w + 12, f * 1.35); x.fillStyle = col; x.textAlign = 'center'; x.fillText(t, mx, my + f * 0.15); x.textAlign = 'left'; } };
  for (const it of SP.items) label(it.p, it.q, `${fmt(it.m, 2)} m`, '#3ef2ff');
  if (SP.pts.length === 1) { x.beginPath(); x.arc(SP.pts[0][0], SP.pts[0][1], lw * 4, 0, 7); x.fillStyle = SP.refMode ? '#ffcf3e' : '#3ef2ff'; x.fill(); }
  if (SP.refLine) label(SP.refLine[0], SP.refLine[1], 'ruler', '#ffcf3e');
  $('spotList').innerHTML = SP.items.map((it, k) => kv(`Measurement ${k + 1}`, `${fmt(it.m, 2)} m`, `${Math.round(it.m * 100)} cm`)).join('');
  $('spotSave').disabled = !SP.items.length;
}
async function spotLoad(src) {
  const c = $('spotCv'), w0 = src.videoWidth || src.naturalWidth || src.width, h0 = src.videoHeight || src.naturalHeight || src.height, k = Math.min(1, 1600 / Math.max(w0, h0));
  c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  const off = document.createElement('canvas'); off.width = c.width; off.height = c.height; off.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  SP.img = off; SP.lm = null; SP.scale = null; SP.items = []; SP.pts = []; SP.ruler = null; SP.refLine = null; spotDraw();
  $('spotTools').classList.remove('hidden');
  $('spotMsg').textContent = 'Looking for a person standing in the picture…';
  const hcm = +$('height').value || +(store.get().height) || 0;
  try {
    const side = Math.max(c.width, c.height);
    if (!PW.sample) { const s = new OffscreenCanvas(384, 384); s.getContext('2d').drawImage(off, (side - c.width) / -2 * 384 / side, (side - c.height) / -2 * 384 / side, c.width * 384 / side, c.height * 384 / side); PW.sample = s; }
    await loadPose();
    let r = await detect(off, {x: (c.width - side) / 2, y: (c.height - side) / 2, w: side}, 0, true);
    if (r) { const xs = r.lm.map(p => p[0]), ys = r.lm.map(p => p[1]), bw = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 1.5, cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2; const r2 = await detect(off, {x: cx - bw / 2, y: cy - bw / 2, w: bw}, 0, true); if (r2) r = r2; }
    if (!r) { $('spotMsg').textContent = 'No one found standing in the picture. Set the ruler by hand: tap both ends of something you know the length of.'; return; }
    const lm = r.lm, ground = Math.max(lm[29][1], lm[30][1], lm[31][1], lm[32][1]), nose = lm[0], up = ((lm[23][1] + lm[24][1]) / 2 - (lm[11][1] + lm[12][1]) / 2) > 0;
    if (!up || ground - nose[1] < 40) { $('spotMsg').textContent = 'The person is not standing upright, so their height cannot be the ruler. Set the ruler by hand.'; return; }
    SP.lm = lm;
    if (!hcm) { $('spotMsg').textContent = 'Found you. Enter your height on the analysis screen first (it is the ruler), or set the ruler by hand.'; spotDraw(); return; }
    // nose height ≈ 91% of standing height (body proportions)
    const pxH = (ground - nose[1]) / 0.91; SP.scale = hcm / 100 / pxH;
    const fx = (lm[29][0] + lm[30][0]) / 2; SP.ruler = [[fx + pxH * 0.18, ground], [fx + pxH * 0.18, ground - pxH]];
    $('spotMsg').textContent = `Found a person: their ${hcm} cm height is the ruler. Tap two points to measure. Works best for things at the same distance from the camera as the person.`;
  } catch (e) { $('spotMsg').textContent = 'The person finder could not start here (' + (e.message || e) + '). Set the ruler by hand.'; }
  spotDraw();
}
$('spotFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return; const url = URL.createObjectURL(f);
  if (/^video\//.test(f.type) || (!f.type && /\.(mov|mp4|m4v|webm)$/i.test(f.name))) {
    const v = SP.vid = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = url;
    try { await AirVideo.wake(v); } catch (err) { $('spotMsg').textContent = err.message; return; }
    $('spotTime').max = v.duration || 0; $('spotTime').value = 0; $('spotTimeRow').classList.remove('hidden');
    await new Promise(r => { v.onseeked = r; v.currentTime = Math.min(0.1, v.duration || 0); });
    spotLoad(v);
  } else {
    $('spotTimeRow').classList.add('hidden'); const im = new Image(); im.onload = () => { spotLoad(im); URL.revokeObjectURL(url); }; im.onerror = () => { $('spotMsg').textContent = 'This picture could not be opened.'; }; im.src = url;
  }
});
$('spotUse').addEventListener('click', async () => { const v = SP.vid; if (!v) return; await new Promise(r => { v.onseeked = r; v.currentTime = +$('spotTime').value; }); spotLoad(v); });
$('spotTime').addEventListener('input', async () => { const v = SP.vid; if (!v || !SP.img) return; await new Promise(r => { v.onseeked = r; v.currentTime = +$('spotTime').value; }); const c = $('spotCv'); SP.img.getContext('2d').drawImage(v, 0, 0, c.width, c.height); SP.lm = null; SP.ruler = null; spotDraw(); $('spotMsg').textContent = 'Press "Use this frame" to find the person again.'; });
$('spotCv').addEventListener('pointerdown', e => {
  if (!SP.img) return; const c = $('spotCv'), r = c.getBoundingClientRect(), p = [(e.clientX - r.left) / r.width * c.width, (e.clientY - r.top) / r.height * c.height];
  SP.pts.push(p);
  if (SP.pts.length === 2) {
    const [a, b] = SP.pts, px = Math.hypot(b[0] - a[0], b[1] - a[1]); SP.pts = [];
    if (SP.refMode) { SP.refLine = [a, b]; SP.refPx = px; $('spotRefRow').classList.remove('hidden'); $('spotRefLen').focus(); $('spotMsg').textContent = 'How long is that, in centimetres?'; }
    else if (!SP.scale) $('spotMsg').textContent = 'Set the ruler first: no person was found to measure with.';
    else SP.items.push({p: a, q: b, m: px * SP.scale});
  }
  spotDraw();
});
$('spotRef').addEventListener('click', () => { SP.refMode = true; SP.pts = []; $('spotMsg').textContent = 'Tap both ends of something you know the length of (a bench, a door, a friend).'; });
$('spotRefOk').addEventListener('click', () => { const cm = +$('spotRefLen').value; if (!(cm > 1) || !SP.refPx) { $('spotMsg').textContent = 'Enter the length in centimetres.'; return; } SP.scale = cm / 100 / SP.refPx; SP.refMode = false; SP.ruler = null; $('spotRefRow').classList.add('hidden'); $('spotMsg').textContent = `Ruler set: ${cm} cm. Tap two points to measure.`; spotDraw(); });
$('spotUndo').addEventListener('click', () => { SP.items.pop(); SP.pts = []; spotDraw(); });
$('spotSave').addEventListener('click', () => {
  if (!SP.items.length) return;
  const t = document.createElement('canvas'), c = $('spotCv'), k = 320 / Math.max(c.width, c.height); t.width = Math.round(c.width * k); t.height = Math.round(c.height * k); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
  const d = store.get(); d.spots = d.spots || [];
  d.spots.push({name: $('spotName').value.trim() || `Spot ${d.spots.length + 1}`, date: new Date().toISOString().slice(0, 10), m: SP.items.map(i => +i.m.toFixed(2)), thumb: t.toDataURL('image/jpeg', 0.7)});
  if (d.spots.length > 30) d.spots = d.spots.slice(-30);
  store.set(d); $('spotName').value = ''; renderSpots(); $('spotMsg').textContent = 'Saved to your spot book on this device.';
});
function renderSpots() {
  const sp = store.get().spots || [];
  $('spotBook').innerHTML = sp.length ? sp.slice().reverse().map((s, ri) => `<div class="spot"><img src="${s.thumb}" alt=""><div><b>${esc(s.name)}</b><div class="small">${esc(s.date)}</div><div>${s.m.map(v => `${fmt(v, 2)} m`).join(' · ')}</div><button data-k="${sp.length - 1 - ri}" class="spDel">Delete</button>${s.m.length ? ` <button type="button" class="spTwin" data-n="${esc(s.name)}" data-m="${Math.max(...s.m)}">Build it in the gym</button>` : ''}</div></div>`).join('') : '<p class="small">No saved spots yet.</p>';
  $('spotBook').querySelectorAll('.spDel').forEach(b => b.addEventListener('click', () => { const d = store.get(); d.spots.splice(+b.dataset.k, 1); store.set(d); renderSpots(); }));
}
/* ---------- Gym twin: rebuild a gap with boxes ---------- */
const cleanKit = a => (Array.isArray(a) ? a : []).map(Number).filter(v => Number.isFinite(v) && v >= 5 && v <= 250).map(Math.round).slice(0, 10), kitOf = () => cleanKit($('twKit').value.split(/[^0-9]+/).filter(Boolean));
let twToes = false; // the gap came from a filmed jump: measured from toes to toes, not from edge to edge
const KIT0 = [90, 60, 60, 45, 30, 30], numOf = id => +$(id).value.replace(',', '.');
function renderTwin() {
  const dir = $('twDir').value, gap = numOf('twGap'), dy = (numOf('twDy') || 0) * (dir === 'down' ? -1 : dir === 'up' ? 1 : 0), kit = kitOf(), out = $('twOut');
  $('twDyL').classList.toggle('hidden', dir === 'level');
  if (!(gap > 0.3 && gap < 8) || !(Math.abs(dy) < 4)) { out.innerHTML = $('twGap').value ? '<p class="small">Type a gap between 0.3 and 8 m, and a height under 4 m.</p>' : ''; return; }
  if (!kit.length) { out.innerHTML = '<p class="small">Type the heights of the boxes you have, in cm, with a space between.</p>'; return; }
  const r = HopExtras.recipe(gap, dy, kit), st = b => b.boxes.length ? `${b.h} cm${b.boxes.length > 1 ? ` (${b.boxes.join(' + ')})` : ''}` : 'the floor', W = 340, k = Math.min((W - 130) / gap, 110 / Math.max(0.6, r.takeoff.h / 100, r.landing.h / 100)), y0 = 150, x1 = (W - gap * k) / 2, x2 = x1 + gap * k;
  const pile = (b, x, d) => { let y = y0; return b.boxes.map(h => { const hh = h / 100 * k; y -= hh; return `<rect x="${(d < 0 ? x - 48 : x).toFixed(1)}" y="${y.toFixed(1)}" width="48" height="${hh.toFixed(1)}" rx="3" fill="#1b2445" stroke="#3ef2ff"/>` + (hh > 13 ? `<text x="${(d < 0 ? x - 24 : x + 24).toFixed(1)}" y="${(y + hh / 2 + 4).toFixed(1)}" fill="#e9f0ff" font-size="11" text-anchor="middle">${h}</text>` : ''); }).join(''); };
  const t = y0 - r.takeoff.h / 100 * k, l = y0 - r.landing.h / 100 * k;
  const top = Math.max(0, Math.round(Math.min(t, l) - 40));
  out.innerHTML = `<svg viewBox="0 ${top} ${W} ${180 - top}" style="width:100%;max-width:460px;display:block" role="img" aria-label="Side view of the boxes"><path d="M4 ${y0} H${W - 4}" stroke="#56607e" stroke-width="2"/>${pile(r.takeoff, x1, -1)}${pile(r.landing, x2, 1)}<path d="M${x1} ${t} Q${(x1 + x2) / 2} ${Math.max(-20, Math.min(t, l) - 46)} ${x2} ${l}" fill="none" stroke="#ff3ea5" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/><path d="M${x1} ${y0 + 10} H${x2} M${x1} ${y0 + 5} v10 M${x2} ${y0 + 5} v10" stroke="#c4ff3e" stroke-width="2"/><text x="${(x1 + x2) / 2}" y="${y0 + 27}" fill="#c4ff3e" font-size="13" text-anchor="middle">${fmt(gap, 2)} m</text></svg>` +
    kv('Take off from', st(r.takeoff)) + kv('Land on', st(r.landing), Math.abs(r.off) >= 3 ? `the closest your boxes get: the landing is ${Math.abs(r.off)} cm ${r.off > 0 ? 'higher' : 'lower'} than in the real spot` : 'same height difference as the real spot') + kv(twToes ? 'Toes to toes' : 'Gap between the edges', `${fmt(gap, 2)} m`, twToes ? 'from where your toes leave to where they land, so the gap itself is a little shorter' : '') +
    `<p class="small" style="margin:10px 0 4px">Work up to it:</p>` + r.steps.map((s, i) => kv(['First', 'Then', 'Full size'][i], `${fmt(s.gap, 2)} m`)).join('') + `<p class="small">Check that every box stands firm and put a mat at the landing. The real place still has its own surface, edges and wind.</p>`;
}
function openTwin(gap, dy, from) {
  const d = store.get(), lvl = !Number.isFinite(dy) || Math.abs(dy) < 0.1; $('twKit').value = (d.kit && d.kit.length ? d.kit : KIT0).join(' ');
  $('twGap').value = Number.isFinite(gap) ? fmt(gap, 2) : ''; $('twDir').value = lvl ? 'level' : dy < 0 ? 'down' : 'up'; $('twDy').value = lvl ? '' : fmt(Math.abs(dy), 2); $('twFrom').textContent = from || ''; twToes = /^From your jump/.test(from || ''); renderTwin();
}
for (const id of ['twGap', 'twDy', 'twDir', 'twKit']) $(id).addEventListener('input', renderTwin);
$('twGap').addEventListener('input', () => { twToes = false; $('twFrom').textContent = ''; renderTwin(); });
$('twKit').addEventListener('change', () => { const k = kitOf(); if (k.length) { const d = store.get(); d.kit = k; store.set(d); } });
$('twinBtn').addEventListener('click', async () => {
  await jumpReady(); const m = selMove(); if (!m || m.kind !== 'flight' || !(m.feetDistance >= 0.3)) { $('shareMsg').textContent = 'This one needs a jump that travelled at least 30 cm, with your feet seen at takeoff and landing.'; return; }
  renderSpots(); show('spot'); openTwin(m.feetDistance, -(m.feetDrop || 0), `From your jump: ${fmt(m.feetDistance, 2)} m, toes to toes.`); $('twin').scrollIntoView({block: 'start'});
});
$('spotBook').addEventListener('click', e => { const b = e.target.closest('.spTwin'); if (!b) return; jumpReady().then(() => { openTwin(+b.dataset.m, NaN, `From ${b.dataset.n}. Is the landing higher or lower? Set it below.`); $('twin').scrollIntoView({behavior: 'smooth', block: 'start'}); }); });
$('spotBtn').addEventListener('click', () => { renderSpots(); show('spot'); jumpReady().then(() => openTwin(NaN, NaN, '')); });
$('spotBack').addEventListener('click', () => {
  // the full picture is only ever held in memory while measuring; saved spots keep a small re-drawn preview (no GPS or camera data)
  if (SP.vid) { URL.revokeObjectURL(SP.vid.src); SP.vid.removeAttribute('src'); SP.vid = null; }
  SP.img = null; SP.lm = null; SP.items = []; SP.pts = []; $('spotFile').value = ''; const c = $('spotCv'); c.width = 10; c.height = 10; $('spotTools').classList.add('hidden'); $('spotTimeRow').classList.add('hidden'); $('spotMsg').textContent = '';
  goHome();
});


/* ---------- Your data: inventory, export/import, PIN lock, delete ---------- */
const WHY_OK = ["Numbers look wrong", "Hard to understand", "Too slow", "Missing something", "Loved the numbers", "Fun to share"];
const KEEP = {height: 'number', mass: 'number', expert: 'boolean', sport: 'string', name: 'string', delegate: 'string', history: 'array', ach: 'object', chal: 'array', habits: 'object', ratings: 'array', battles: 'array', spots: 'array', kit: 'array', moves: 'array', sigs: 'array', weekly: 'object', proofs: 'object', pin: 'object', rivals: 'object', weeksDone: 'array', badges: 'object', seen: 'array', mode: 'string', lift: 'object'};
function renderData() {
  const d = store.get(), n = k => (d[k] || []).length, bytes = (localStorage.getItem('hoptics') || '').length;
  $('dataList').innerHTML = [kv('Analysed videos (numbers only)', String(n('history'))), kv('Achievements', String(Object.keys(d.ach || {}).length)), kv('Saved spots', String(n('spots')), 'small previews, no location data'), kv('Gym boxes', String(n('kit')), 'heights only'), kv('Moves you built', String(n('moves')), store.get().moveDraft ? 'and the line you are working on' : ''), kv('Signature moves', String(n('sigs')), 'the name and body angles of moves you named, no pictures'),
    kv('Battles', String(n('battles'))), kv('Rivals and badges', `${Object.keys(d.rivals || {}).length} rivals (names and win–loss), ${Object.keys(d.badges || {}).length} badges, ${(d.weeksDone || []).length} challenge weeks`), kv('Your ratings', String(n('ratings')), 'score 1–5 and an optional reason, per result'), kv('Movement habits', d.habits ? 'counts of left/right' : 'none'), kv('Settings', [d.height && `height ${d.height} cm`, d.mass && `mass ${d.mass} kg`, d.sport, d.name && `name “${esc(d.name)}”`].filter(Boolean).join(', ') || 'none'),
    kv('Lifting', d.lift ? `${(d.lift.hist || []).length} analysed sets, ${Object.keys(d.lift.max || {}).length} saved best lifts` : 'none', 'numbers only: weights, speeds and rep counts'), kv('Space used', `${Math.ceil(bytes / 1024)} kB`)].join('');
  $('pinOff').classList.toggle('hidden', !d.pin); $('pinSet').textContent = d.pin ? 'Change PIN' : 'Set PIN';
}
async function dataSave(name, blob) { return saveFile(name, blob, $('dataMsg')); }

$('dataExport').addEventListener('click', () => { const d = store.get(); delete d.pin; dataSave(`hoptics-data-${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify({app: 'hoptics', v: 1, data: d})], {type: 'application/json'})); });
// Import only what Hoptics itself writes, checked field by field (a file from elsewhere could hold anything)
function cleanImport(o) {
  if (!o || (o.app !== 'hoptics' && o.app !== 'airtime') || typeof o.data !== 'object' || Array.isArray(o.data)) throw new Error('This is not a Hoptics data file.');
  const out = {};
  for (const [k, t] of Object.entries(KEEP)) {
    if (k === 'pin' || !(k in o.data)) continue; const v = o.data[k];
    if (t === 'array' ? !Array.isArray(v) : t === 'object' ? (typeof v !== 'object' || !v || Array.isArray(v)) : typeof v !== t) continue;
    out[k] = v;
  }
  if (typeof out.name === 'string') out.name = out.name.slice(0, 40);
  if (out.kit) out.kit = cleanKit(out.kit);
  if (out.moves) out.moves = HopSig.cleanMoves(out.moves);
  if (out.sigs) out.sigs = HopSig.clean(out.sigs);
  if (out.spots) out.spots = out.spots.filter(x => x && typeof x.name === 'string' && typeof x.thumb === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.thumb) && x.thumb.length < 200000 && Array.isArray(x.m)).map(x => ({name: x.name.slice(0, 60), date: String(x.date || '').slice(0, 10), m: x.m.filter(Number.isFinite).slice(0, 20), thumb: x.thumb})).slice(-30);
  const okK = k => typeof k === 'string' && Object.hasOwn(BM, k), nm = x => String(x).slice(0, 40), day = x => String(x || '').slice(0, 10), st = x => ['won', 'lost'].includes(x) ? x : 'open', pf = x => ['ok', 'bad', 'none'].includes(x) ? x : 'none';
  if (out.battles) out.battles = out.battles.filter(b => b && typeof b.from === 'string').map(b => {
    if (b.f === 'b3') return Array.isArray(b.ks) && Array.isArray(b.vs) && b.ks.length === 3 && b.ks.every(okK) && b.vs.length === 3 && b.vs.every(Number.isFinite) ? {f: 'b3', from: nm(b.from), ks: b.ks.slice(), vs: b.vs.slice(), at: day(b.at), reply: !!b.reply, status: st(b.status), proof: pf(b.proof)} : null;
    if (b.f === 'c') return okK(b.k) && typeof b.id === 'string' && /^[a-z0-9]{6,12}$/.test(b.id) && Array.isArray(b.board) ? {f: 'c', id: b.id, k: b.k, from: nm(b.from), at: day(b.at), status: 'open', board: b.board.filter(e => e && typeof e.n === 'string' && Number.isFinite(e.v)).slice(0, 40).map(e => ({n: nm(e.n), v: e.v, ...(e.me ? {me: 1} : {}), ...(e.pr ? {pr: pf(e.pr)} : {})}))} : null;
    return okK(b.k) && Number.isFinite(b.v) ? {f: 'd', from: nm(b.from), k: b.k, v: b.v, at: day(b.at), reply: !!b.reply, status: st(b.status), proof: pf(b.proof)} : null;
  }).filter(Boolean).slice(-60);
  if (out.rivals) out.rivals = Object.fromEntries(Object.entries(out.rivals).filter(([n, r]) => n !== '__proto__' && r && Number.isInteger(r.w) && Number.isInteger(r.l) && r.w >= 0 && r.l >= 0).slice(-100).map(([n, r]) => [nm(n), {w: r.w, l: r.l, ...(okK(r.k) ? {k: r.k} : {}), at: day(r.at)}]));
  if (out.weeksDone) out.weeksDone = out.weeksDone.filter(w => typeof w === 'string' && /^\d{4}-W\d{2}$/.test(w)).slice(-60);
  if (out.badges) out.badges = Object.fromEntries(Object.entries(out.badges).filter(([k]) => BADGES.some(B => B.id === k)).map(([k, v]) => [k, day(v)]));
  if (out.seen) out.seen = out.seen.filter(x => typeof x === 'string' && x.length <= 12).slice(-200);
  if (out.history) out.history = out.history.filter(h => h && typeof h === 'object').slice(-200);
  if (out.mode && !['jump', 'lift'].includes(out.mode)) delete out.mode;
  if (out.lift) { // lifting: saved bests, last weights and set history, numbers only
    const L = out.lift, LK = ['squat', 'bench', 'deadlift', 'snatch', 'cj'], kg = v => Number.isFinite(v) && v > 0 && v <= 600 ? v : null, pick = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([k, v]) => LK.includes(k) && ok(v)));
    out.lift = {max: pick(L.max, kg), load: pick(L.load, kg), plates: pick(L.plates, v => v === 'full' || v === 'small' || v === 'none'), lastLift: LK.includes(L.lastLift) ? L.lastLift : undefined, view: ['side', 'front', 'angled'].includes(L.view) ? L.view : undefined,
      hist: (Array.isArray(L.hist) ? L.hist : []).filter(h => h && LK.includes(h.lift) && Number.isInteger(h.reps) && h.reps >= 0 && h.reps < 100 && Number.isFinite(h.best)).slice(-200).map(h => ({d: String(h.d || '').slice(0, 10), lift: h.lift, load: kg(h.load), reps: h.reps, best: h.best, loss: Number.isFinite(h.loss) ? h.loss : null, est: kg(h.est), bw: kg(h.bw), view: ['front', 'angled'].includes(h.view) ? h.view : 'side'}))};
  }
  if (out.ratings) out.ratings = out.ratings.filter(r => r && Number.isInteger(r.s) && r.s >= 1 && r.s <= 5).map(r => ({d: String(r.d || '').slice(0, 10), s: r.s, why: WHY_OK.includes(r.why) ? r.why : null, sport: ['parkour', 'tricking', 'trampoline', 'climbing', 'lifting'].includes(r.sport) ? r.sport : 'parkour', sample: !!r.sample})).slice(-100);
  return out;
}
$('dataImport').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    if (f.size > 5e6) throw new Error('That file is too big to be a Hoptics data file.'); await jumpReady();
    const d = cleanImport(JSON.parse(await f.text())), cur = store.get(); if (cur.pin) d.pin = cur.pin;
    if (!store.set(d)) throw new Error('The browser storage is full, so nothing was imported.'); renderData(); renderProgress(); $('dataMsg').textContent = 'Imported. Your data from the file has replaced what was here.';
  } catch (err) { $('dataMsg').textContent = err instanceof SyntaxError ? 'That file is not readable as Hoptics data.' : err.message; }
});
$('dataDel').addEventListener('click', () => { $('dataDel2').classList.remove('hidden'); $('dataMsg').textContent = 'Are you sure? This cannot be undone.'; });
function wipe() { try { localStorage.removeItem('hoptics'); localStorage.removeItem('airtime'); } catch (e) {} for (const k of ['height', 'mass']) $(k).value = ''; renderProgress(); }
$('dataDel2').addEventListener('click', () => { wipe(); $('dataDel2').classList.add('hidden'); renderData(); $('dataMsg').textContent = 'All Hoptics data on this device is deleted.'; });
async function pinHash(pin, salt) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin)); return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''); }
$('pinSet').addEventListener('click', async () => {
  const p = $('pin1').value; if (!/^\d{4,8}$/.test(p)) { $('dataMsg').textContent = 'Use 4 to 8 digits.'; return; }
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, '0')).join(''), d = store.get();
  d.pin = {salt, h: await pinHash(p, salt)}; if (!store.set(d)) { $('dataMsg').textContent = 'The browser storage is full, so the PIN could not be saved. Delete some data first.'; return; } S.unlocked = true; $('pin1').value = ''; renderData(); $('dataMsg').textContent = 'PIN set. Hoptics asks for it each time it opens.';
});
$('pinOff').addEventListener('click', () => { const d = store.get(); delete d.pin; store.set(d); renderData(); $('dataMsg').textContent = 'PIN removed.'; });
let pinTries = 0, pinWait = 0;
$('pinGo').addEventListener('click', async () => {
  if (Date.now() < pinWait) { $('pinMsg').textContent = 'Too many tries. Wait a moment.'; return; }
  const d = store.get(); if (!d.pin) { $('lock').classList.add('hidden'); return; }
  if (await pinHash($('pinIn').value, d.pin.salt) === d.pin.h) { S.unlocked = true; $('lock').classList.add('hidden'); $('pinIn').value = ''; pinTries = 0; renderProgress(); return; }
  pinTries++; if (pinTries >= 5) { pinWait = Date.now() + 30000 * (pinTries - 4); }
  $('pinMsg').textContent = 'Wrong PIN.'; $('pinIn').value = '';
});
$('pinIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('pinGo').click(); });
$('pinReset').addEventListener('click', () => { wipe(); $('lock').classList.add('hidden'); });
if (store.get().pin) { $('lock').classList.remove('hidden'); setTimeout(() => $('pinIn').focus(), 50); }
$('dataBtn').addEventListener('click', () => { renderData(); show('data'); });
$('dataBack').addEventListener('click', () => goHome());
$('howBtn').addEventListener('click', () => show('how'));
$('howBack').addEventListener('click', () => goHome());
$('exploreBtn').addEventListener('click', () => show('explore'));
$('exploreBack').addEventListener('click', () => goHome());
$('legalBtn').addEventListener('click', () => show('legal'));
$('legalBack').addEventListener('click', () => goHome());
$('legalData').addEventListener('click', () => $('dataBtn').click());
$('howToExplore').addEventListener('click', () => show('explore'));
// Top-right menu: the main pages, one tap away from anywhere (hidden while an analysis runs).
const PAGE_OF = {load: 'load', res: 'res', spotBtn: 'spot', battleBtn: 'battle', howBtn: 'how', exploreBtn: 'explore', dataBtn: 'data', legalBtn: 'legal', labBtn: 'lab'};
function menuOpen(on) {
  $('menu').classList.toggle('hidden', !on); $('menuBtn').setAttribute('aria-expanded', on);
  if (on) { $('menuRes').classList.toggle('hidden', !S.results.length); $('menu').querySelector('button:not(.hidden)').focus(); }
}
function menuSync(id) {
  menuOpen(false); $('menuBtn').classList.toggle('hidden', id === 'proc');
  for (const b of $('menu').querySelectorAll('button')) b.toggleAttribute('aria-current', PAGE_OF[b.dataset.go] === id || (b.dataset.go === 'load' && id === 'lift')), b.getAttribute('aria-current') !== null && b.setAttribute('aria-current', 'page');
}
$('menuBtn').addEventListener('click', e => { e.stopPropagation(); menuOpen($('menu').classList.contains('hidden')); });
$('menu').addEventListener('click', e => {
  const go = e.target.closest('button')?.dataset.go; if (!go) return;
  try { vid2.pause(); } catch {}
  if (go === 'load') goHome();
  else if (go === 'mode') setMode(mode() === 'lift' ? 'jump' : 'lift');
  else if (go === 'res') { if (S.results.length) show('res'); }
  else $(go).click();
});
document.addEventListener('click', e => { if (!$('menu').classList.contains('hidden') && !e.target.closest('#menu')) menuOpen(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('menu').classList.contains('hidden')) { menuOpen(false); $('menuBtn').focus(); } });
// Article randomizer on the News & research page: a fixed, checked list (no network), shuffled so nothing repeats until all are shown.
const ARTICLES = [["Parkour","Parkour landings soften the impact","Puddle & Maulder, 2013 · J Sports Sci Med","On a force plate, precision and roll landings gave lower peak forces and loading rates than a standard landing.","https://pmc.ncbi.nlm.nih.gov/articles/PMC3761764/"],["Parkour","How traceurs land compared with everyone else","Standing & Maulder, 2015 · J Sports Sci Med","From drops of a quarter and half body height, traceurs landed on the forefoot only, with lower forces, slower loading and less noise.","https://www.jssm.org/jssm-14-723.xml-abst"],["Parkour","Who are the traceurs?","Grosprêtre & Lepers, 2016 · Eur J Sport Sci","Traceurs out-jumped both gymnasts and power athletes in the standing long jump and drop jump.","https://pubmed.ncbi.nlm.nih.gov/26267256/"],["Parkour","Traceurs as ultra-power athletes","Grosprêtre et al., 2018 · Eur J Appl Physiol","The extra force traceurs produce comes from both the nervous system and the muscles themselves.","https://pubmed.ncbi.nlm.nih.gov/29679247/"],["Parkour","Inside the kong vault take-off","2020 · Comput Methods Biomech Biomed Eng","The first inverse-dynamics study of the kong vault take-off, measured on eleven trained traceurs.","https://doi.org/10.1080/10255842.2020.1714932"],["Parkour","What makes parkour unique?","Pagnon et al., 2022 · Sports Medicine","A broad review of parkour science: physiology, biomechanics, injuries, psychology and culture.","https://link.springer.com/article/10.1007/s40279-022-01642-x"],["Parkour","Training habits and knee & ankle injuries","Grosprêtre & El Khattabi, 2022 · Mov Sport Sci","A survey of traceurs on training load, conditioning and lower-limb injuries.","https://doi.org/10.1051/sm/2021024"],["Parkour","A parkour-specific fitness test","Padulo et al., 2019 · Frontiers in Physiology","A sprint shuttle test with four competition moves built in, checked for validity and reliability on high-level traceurs.","https://doi.org/10.3389/fphys.2019.01362"],["Parkour","Parkour athletes and the energy cost of apes","Halsey et al., 2016 · Biology Letters","Researchers timed traceurs moving through tree-like courses to learn how great apes save energy.","https://doi.org/10.1098/rsbl.2016.0608"],["Parkour","What traceurs around the world train for","Elizondo-Donado et al., 2025 · Kinesiology","An international survey: practitioners rate precision, adaptability and technique as the top performance factors.","https://hrcak.srce.hr/file/477617"],["Flips","The physics of twisting somersaults","Yeadon, 2000 · Physics World","How flips and twists work in the air, and why tucking, arms and tilt change how fast you turn.","https://www.lboro.ac.uk/microsites/ssehs/biomechanics/papers/twistphysics00.pdf"],["Flips","Where a double back gets its spin","Kerwin, Webb & Yeadon · ISBS","How gymnasts' take-off actions build the linear and angular momentum a double backward somersault needs.","https://ojs.ub.uni-konstanz.de/cpa/article/view/1618"],["Flips","Speed, height and spin in back somersaults","Hraski · ISBS","More horizontal speed and less height at take-off went with more angular momentum in the air.","https://ojs.ub.uni-konstanz.de/cpa/article/view/670"],["Flips","The back handspring, segment by segment","Small & Neptune, 2024 · Sports Biomechanics","Simulations of gymnasts show which take-off techniques produce the spin of a back handspring.","https://doi.org/10.1080/14763141.2024.2392129"],["Flips","Spin at take-off in six skating jumps","Yamaguchi & Sakurai · PubMed Central","Different jumps build their rotation with different body parts at take-off.","https://pmc.ncbi.nlm.nih.gov/articles/PMC12426178"],["Flips","The swing leg in kicking pullovers","Int J Sport Health Sci","The swinging leg gave 64% of the upward and 43% of the rotational momentum at take-off.","https://www.jstage.jst.go.jp/article/ijshs/18/0/18_201933/_article/-char/en"],["Swings","Swinging around the high bar","Hiley & Yeadon, 2001 · Physics Education","The mechanics of the giant circle explained with simple models of a gymnast and a bar.","https://www.lboro.ac.uk/microsites/ssehs/biomechanics/research-biomech/papers/hibarswing01.pdf"],["Swings","Measuring the forces on a high bar","Kerwin & Hiley, 2003 · Sports Engineering","Estimating bar forces from video of how much the bar bends, checked against strain gauges.","https://core.ac.uk/download/288387856.pdf"],["Swings","Mechanics of the inverted giant swing","Prassas & Kelley · ISBS","Includes the classic finding that forces in a giant swing reach about five times body weight.","https://ojs.ub.uni-konstanz.de/cpa/article/view/1477/1321"],["Swings","Giant swings before big dismounts","Knoll, 2001 · ISBS","How the force peaks in the swing before a release decide the dismount.","https://ojs.ub.uni-konstanz.de/cpa/article/view/3757/3479"],["Landings","Bend more, hit softer","Open-access study · PubMed Central","Flexed landings cut peak vertical force by about a fifth compared with normal landings.","https://pmc.ncbi.nlm.nih.gov/articles/PMC6364912"],["Landings","How tiredness changes your landings","2021 · Journal of Human Kinetics","As fatigue builds, a different joint takes over as the main driver of landing force.","https://pmc.ncbi.nlm.nih.gov/articles/PMC7877277"],["Landings","Lean forward or land upright?","Open-access study · PubMed Central","Leaning the trunk forward on landing raised shock absorption and lowered load on the knee ligament.","https://pmc.ncbi.nlm.nih.gov/articles/PMC12269904"],["Falling","Why cats land on their feet","Kesten · Santa Clara University","The two physics ideas behind the falling cat, the same ones a twisting flip uses.","https://scu.edu/illuminate/thought-leaders/phil-kesten/why-do-cats-always-land-on-their-feet.html"],["Method","BlazePose","Bazarevsky et al., 2020 · Google Research","The pose AI that finds 33 body points per frame on a phone.","https://arxiv.org/abs/2006.10204"],["Method","Body segment weights","de Leva, 1996 · Journal of Biomechanics","Mass and centre of each body part, used for centre of mass and landing force.","https://doi.org/10.1016/0021-9290(95)00178-6"],["Method","Jump height from flight time","Pueo et al., 2023 · Biology of Sport","How exact video flight timing is at different frame rates.","https://doi.org/10.5114/biolsport.2023.118023"]];
(() => {
  let deck = [], seen = 0;
  const next = () => {
    if (!deck.length) deck = ARTICLES.map((_, i) => i).sort(() => Math.random() - 0.5);
    const [tag, title, by, text, url] = ARTICLES[deck.pop()]; seen++;
    const c = $('rndCard'); c.href = url; c.classList.remove('spin'); void c.offsetWidth; c.classList.add('spin');
    $('rndTag').textContent = tag; $('rndTitle').textContent = title; c.removeAttribute('aria-label'); c.title = 'Opens in a new tab'; $('rndBy').textContent = by; $('rndText').textContent = text;
    $('rndGo').textContent = 'Read it ↗'; $('rndCount').textContent = `${(seen - 1) % ARTICLES.length + 1} of ${ARTICLES.length}`;
  };
  $('rndBtn').addEventListener('click', next);
  $('exploreBtn').addEventListener('click', () => { if (!seen) next(); });
  $('howToExplore').addEventListener('click', () => { if (!seen) next(); });
})();

/* ---------- HUD ---------- */
function sizeCanvas(c) { const r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr)); }
function mapperFor(c) { // processing pixels -> canvas pixels (video drawn with object-fit: contain)
  const vw = vid2.videoWidth || S.W, vh = vid2.videoHeight || S.H, k = Math.min(c.width / vw, c.height / vh), ox = (c.width - vw * k) / 2, oy = (c.height - vh * k) / 2, s = vw / S.W;
  return {k: k * s, to: (x, y) => [ox + x * s * k, oy + y * s * k]};
}
// idxAt also notes how far the time is between that frame and the next, so the drawing right after it can blend
// the two poses (smooth slow motion and smooth on 90-120 Hz screens) instead of jumping frame to frame.
function idxAt(R, t) { const a = R.series; let lo = 0, hi = a.length - 1; while (lo < hi) { const mI = (lo + hi + 1) >> 1; if (a[mI].time <= t + 1e-4) lo = mI; else hi = mI - 1; }
  const nx = a[lo + 1]; R._fi = {i: lo, f: nx && nx.time > a[lo].time ? Math.max(0, Math.min(1, (t - a[lo].time) / (nx.time - a[lo].time))) : 0}; return lo; }
const setOff = (R, i) => { R.curOff = R._lockOff || (R.tracked && R.tracked[i] && R.tracked[i].camOff) || null; }; // _lockOff: still background, camera fixed at the first frame
// ---------- Display pose: what the skeleton and Hoptic are drawn from (the numbers keep using the full analysis) ----------
// 1. Adaptive smoothing (One Euro filter, run forwards and backwards so it does not lag): strong when a joint moves
//    slowly (no trembling while standing), light when it moves fast (arm swings and landings stay sharp).
// 2. Rigid skeleton: every bone gets one length for the whole clip (the median), and each frame is rebuilt from the
//    hips outwards keeping each bone's direction. Arms and legs no longer stretch and shrink.
// 3. Planted feet and hands: while a foot or hand is in contact it is held at its contact point (blended in and out
//    over a few frames), and the knee or elbow is placed by two-bone IK so the limb keeps its lengths.
const PD = {sh: [11, 12], hip: [23, 24], arm: [[11, 13, 15, [17, 19, 21]], [12, 14, 16, [18, 20, 22]]], leg: [[23, 25, 27, [29, 31]], [24, 26, 28, [30, 32]]]};
function oneEuro(xs, ts, minCut, beta) {
  const out = new Array(xs.length); let x0 = xs[0], dx0 = 0; out[0] = x0;
  const al = (c, dt) => { const r = 2 * Math.PI * c * dt; return r / (r + 1); };
  for (let i = 1; i < xs.length; i++) { const dt = Math.max(1e-3, Math.abs(ts[i] - ts[i - 1])), dx = (xs[i] - x0) / dt; dx0 += al(1, dt) * (dx - dx0); const c = minCut + beta * Math.abs(dx0); x0 += al(c, dt) * (xs[i] - x0); out[i] = x0; }
  return out;
}
function dispPose(R) {
  if (R.Pd) return R.Pd;
  const P = R.P, n = P.length, J = P[0].length, ts = R.series.map(s => s.time);
  const V = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = v => Math.hypot(v[0], v[1], v[2]) || 1e-9, add = (a, v, k = 1) => [a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  // 1. smoothing, per joint and axis (metres): 1 Hz when still, up to ~1 + 0.6 x speed (m/s)
  const Ps = P.map(f => f.map(p => p.slice()));
  const rts = ts.slice().reverse();
  for (let j = 0; j < J; j++) for (let c = 0; c < 3; c++) {
    const xs = P.map(f => f[j][c]), fw = oneEuro(xs, ts, 1.0, 0.6), bw = oneEuro(xs.slice().reverse(), rts, 1.0, 0.6).reverse();
    for (let i = 0; i < n; i++) Ps[i][j][c] = (fw[i] + bw[i]) / 2;
  }
  // 2. one length per bone, from frames the tracker saw well
  const good = R.series.map(s => !s.est), med = v => { const w = v.filter(Number.isFinite).sort((x, y) => x - y); return w.length ? w[w.length >> 1] : 0; };
  const len = (a, b) => med(Ps.filter((_, i) => good[i]).map(f => L(V(f[a], f[b]))));
  const midHip = f => mid(f[23], f[24]), midSh = f => mid(f[11], f[12]);
  const Lsp = med(Ps.filter((_, i) => good[i]).map(f => L(V(midHip(f), midSh(f))))), Lsh = len(11, 12), Lhp = len(23, 24);
  const bone = {}; for (const ch of [...PD.arm, ...PD.leg]) { bone[ch[0] + '-' + ch[1]] = len(ch[0], ch[1]); bone[ch[1] + '-' + ch[2]] = len(ch[1], ch[2]); for (const e of ch[3]) bone[ch[2] + '-' + e] = len(ch[2], e); }
  const out = Ps.map(f => {
    const g = f.map(p => p.slice()), mh = midHip(f), ms0 = midSh(f), sp = V(mh, ms0), ms = add(mh, sp, Lsp / L(sp));
    const shd = V(f[11], f[12]), hpd = V(f[23], f[24]);
    g[11] = add(ms, shd, -Lsh / 2 / L(shd)); g[12] = add(ms, shd, Lsh / 2 / L(shd)); g[23] = add(mh, hpd, -Lhp / 2 / L(hpd)); g[24] = add(mh, hpd, Lhp / 2 / L(hpd));
    for (let k = 0; k <= 10; k++) g[k] = add(f[k], V(ms0, ms)); // head moves with the shoulders
    for (const [a, b, c, ends] of [...PD.arm, ...PD.leg]) {
      const d1 = V(f[a], f[b]), d2 = V(f[b], f[c]); g[b] = add(g[a], d1, bone[a + '-' + b] / L(d1)); g[c] = add(g[b], d2, bone[b + '-' + c] / L(d2));
      for (const e of ends) { const d3 = V(f[c], f[e]); g[e] = add(g[c], d3, bone[c + '-' + e] / L(d3)); }
    }
    return g;
  });
  // 3. planted feet and hands
  const ik = (A, K0, T, a, b) => { // hip/shoulder A, old knee/elbow K0, target T, lengths a, b
    let d = V(A, T), dl = L(d); const dc = Math.max(Math.abs(a - b) + 1e-3, Math.min(a + b - 1e-3, dl)); const u = d.map(x => x / dl);
    const along = (a * a - b * b + dc * dc) / (2 * dc), h = Math.sqrt(Math.max(0, a * a - along * along));
    let p = V(A, K0); const pu = p[0] * u[0] + p[1] * u[1] + p[2] * u[2]; p = [p[0] - u[0] * pu, p[1] - u[1] * pu, p[2] - u[2] * pu]; const pl = L(p);
    const K = add(add(A, u, along), pl > 1e-6 ? p : [0, 0, 1], h / (pl > 1e-6 ? pl : 1)), E = add(A, u, dc); return [K, E];
  };
  const limbs = {lFoot: PD.leg[0], rFoot: PD.leg[1], lHand: PD.arm[0], rHand: PD.arm[1]}, RAMP = 3;
  for (const k in limbs) {
    const [a, b, c, ends] = limbs[k], w = new Float32Array(n), tgt = new Array(n);
    let i = 0;
    while (i < n) {
      if (!(R.series[i].contacts || []).includes(k)) { i++; continue; }
      let j = i, miss = 0; while (j < n && miss <= 2) { if ((R.series[j].contacts || []).includes(k)) miss = 0; else miss++; j++; }
      const a0 = i, b0 = j - miss - 1; i = j; if (b0 - a0 < 2) continue;
      // held where it stands around that moment (1.5 s each way). The further the foot has to be moved to get there, the
      // longer it takes to ease in and out, so a leg is never snatched to a surface or away from it.
      const hw = Math.max(3, Math.round((R.fs || 60) * 1.5)), src = []; for (let q = a0; q <= b0; q++) src.push(out[q][c].slice());
      const hold = q => { const x = Math.max(0, Math.min(src.length - 1, q - a0)), u = Math.max(0, x - hw), v = Math.min(src.length - 1, x + hw), T = [0, 0, 0]; for (let e = u; e <= v; e++) for (let cc = 0; cc < 3; cc++) T[cc] += src[e][cc] / (v - u + 1); return T; };
      const ramp = q => Math.max(RAMP, Math.min(12, Math.round(L(V(out[q][c], hold(q))) / 0.025))), ra = ramp(a0), rb = ramp(b0), sm = u => u * u * (3 - 2 * u);
      for (let q = Math.max(0, a0 - ra); q <= Math.min(n - 1, b0 + rb); q++) { const ww = sm(q < a0 ? 1 - (a0 - q) / (ra + 1) : q > b0 ? 1 - (q - b0) / (rb + 1) : 1); if (ww > w[q]) { w[q] = ww; tgt[q] = hold(q); } }
    }
    for (let q = 0; q < n; q++) if (w[q] > 0) {
      const g = out[q], T = add(g[c], V(g[c], tgt[q]), w[q]), [K, E] = ik(g[a], g[b], T, bone[a + '-' + b], bone[b + '-' + c]), sh = V(g[c], E);
      g[b] = K; for (const e of [c, ...ends]) g[e] = add(g[e], sh);
    }
  }
  R.Pd = out; R.Pd.spine = Lsp; return out;
}
// On the video itself the skeleton sits exactly on the body: it is drawn from the points the tracker saw in each frame
// (lightly smoothed), not from the 3D body, so nothing in the 3D model can shift it. Where the athlete was hidden, the 3D
// pose is used, moved and scaled to meet the seen frames on both sides. Points are kept without the phone's movement.
function videoPose(R) {
  if (R.Pv) return R.Pv;
  const fr = R._in && R._in.frames, n = R.P.length; if (!fr || fr.length !== n) return R.Pv = null;
  const Pd = dispPose(R), ok = fr.map((f, i) => !!(f.ok && f.lm && !R.series[i].est)), ts = R.series.map(s => s.time), KEY = [11, 12, 23, 24, 25, 26, 27, 28];
  const lock = R._lockOff, cur = R.curOff, q3 = i => { R._lockOff = null; R.curOff = (R.tracked[i] && R.tracked[i].camOff) || null; const o = R.curOff || [0, 0]; return Pd[i].map(p => { const q = R.project(p); return [q[0] - o[0], q[1] - o[1]]; }); };
  const tor = i => { const L = fr[i].lm; return Math.hypot((L[11][0] + L[12][0] - L[23][0] - L[24][0]) / 2, (L[11][1] + L[12][1] - L[23][1] - L[24][1]) / 2); };
  const out = new Array(n), J = Pd[0].length;
  let i = 0; while (i < n) { // each seen stretch: smooth it both ways, in body lengths, so a small far body and a big near one are treated alike
    if (!ok[i]) { i++; continue; } let j = i; while (j < n && ok[j]) j++;
    const sz = Math.max(8, [...Array(j - i).keys()].map(k => tor(i + k)).sort((a, b) => a - b)[Math.floor((j - i) * 0.7)]) * 2, t = ts.slice(i, j), rt = t.slice().reverse(); for (let k = i; k < j; k++) out[k] = fr[k].lm.map(() => [0, 0]);
    for (let p = 0; p < J; p++) for (let c = 0; c < 2; c++) { const xs = []; for (let k = i; k < j; k++) xs.push(fr[k].lm[p][c] / sz); const fw = oneEuro(xs, t, 2.5, 1.2), bw = oneEuro(xs.slice().reverse(), rt, 2.5, 1.2).reverse(); for (let k = i; k < j; k++) out[k][p][c] = (fw[k - i] + bw[k - i]) / 2 * sz; }
    i = j; }
  const fit = k => { // how the 3D pose has to be moved and scaled to sit on the seen body in frame k
    const Q = q3(k), a = [0, 0], b = [0, 0]; for (const p of KEY) { a[0] += Q[p][0] / 8; a[1] += Q[p][1] / 8; b[0] += out[k][p][0] / 8; b[1] += out[k][p][1] / 8; } let sa = 0, sb = 0; for (const p of KEY) { sa += Math.hypot(Q[p][0] - a[0], Q[p][1] - a[1]); sb += Math.hypot(out[k][p][0] - b[0], out[k][p][1] - b[1]); } return {d: [b[0] - a[0], b[1] - a[1]], s: Math.max(0.5, Math.min(2, sb / (sa || 1)))}; };
  i = 0; while (i < n) { if (ok[i]) { i++; continue; } let j = i; while (j < n && !ok[j]) j++; const A = i > 0 ? fit(i - 1) : null, B = j < n ? fit(j) : null;
    for (let k = i; k < j; k++) { const u = A && B ? (k - i + 1) / (j - i + 1) : A ? 0 : 1, a = A || B, b = B || A, Q = q3(k); if (!a) { out[k] = Q; continue; } const s = a.s + (b.s - a.s) * u, d = [a.d[0] + (b.d[0] - a.d[0]) * u, a.d[1] + (b.d[1] - a.d[1]) * u], m = [0, 0]; for (const p of KEY) { m[0] += Q[p][0] / 8; m[1] += Q[p][1] / 8; } out[k] = Q.map(q => [m[0] + (q[0] - m[0]) * s + d[0], m[1] + (q[1] - m[1]) * s + d[1]]); }
    i = j; }
  R._lockOff = lock; R.curOff = cur; return R.Pv = out;
}
function poseAt(R, i) {
  if (!R._lockOff) { const V = videoPose(R); if (V) { setOff(R, i); const fi = R._fi, f = fi && fi.i === i && i + 1 < V.length ? fi.f : 0, o = R.curOff || [0, 0], n1 = R.tracked && R.tracked[i + 1], o1 = f > 0 && n1 && n1.camOff || o, O = [o[0] + (o1[0] - o[0]) * f, o[1] + (o1[1] - o[1]) * f]; if (R.curOff) R.curOff = O; return V[i].map((p, j) => { const q = f > 0 ? V[i + 1][j] : p; return [p[0] + (q[0] - p[0]) * f + O[0], p[1] + (q[1] - p[1]) * f + O[1], 1]; }); } }
  const Pd = dispPose(R), pr = R.project, fi = R._fi, f = fi && fi.i === i && i + 1 < Pd.length ? fi.f : 0;
  setOff(R, i);
  if (f > 0) { // between two frames: blend the pose and the camera's pan
    if (!R._lockOff && R.tracked && R.tracked[i + 1] && R.curOff) { const o1 = R.tracked[i + 1].camOff || R.curOff; R.curOff = [R.curOff[0] + (o1[0] - R.curOff[0]) * f, R.curOff[1] + (o1[1] - R.curOff[1]) * f]; }
    const A = Pd[i], B = Pd[i + 1]; return A.map((p, j) => { const q = pr([p[0] + (B[j][0] - p[0]) * f, p[1] + (B[j][1] - p[1]) * f, p[2] + (B[j][2] - p[2]) * f]); return [q[0], q[1], 1]; });
  }
  return Pd[i].map(p => { const q = pr(p); return [q[0], q[1], 1]; });
}
 // for the performance test only: reads, never changes, a result
// ---------- Views: video (default), skeleton only, or a character drawn on the pose ----------
// Not saved: every result opens on Video; a character shows only when picked.
S.view = 'video'; S.char = 'hoptic'; S.skel = 'frame'; // skel: the animation's background, 'frame' (still first frame) or 'surfaces' (a map of what was touched)
// Skeleton and Hoptic's background: the clip's first frame, still, with the athlete removed. Made once per result from a
// second, hidden copy of the video, so the player is not disturbed.
function stillFor(R) {
  if (R._still) return R._still;
  if (R._stillLoading) return null;
  // Frames are read with the app's own decoder (exact frames) when the result's video is the one loaded; otherwise
  // (the built-in sample) from a hidden copy of the video, waiting until the sought frame has really been drawn,
  // because some browsers still show the old frame when the seek reports done.
  const dec = !S.isSample && S.src && R.tracked && R.tracked[0] && R.tracked[0].index != null;
  if (!dec && !(vid2.currentSrc || vid2.src)) return null;
  R._stillLoading = true;
  let v = null;
  const fin = c => { R._still = c; if (v) { v.removeAttribute('src'); v.load(); v.remove(); } if (S.results.length) drawAll(); };
  const grabDec = async j => { const c = await frameCanvas(R.tracked[j].index); return c; };
  const grabVid = t => new Promise((ok, no) => {
    const w = Math.min(1280, v.videoWidth), h = Math.round(w * v.videoHeight / v.videoWidth); let doneF = false;
    const tm = setTimeout(() => { if (!doneF) { doneF = true; no(new Error('seek')); } }, 6000);
    const snap = () => { if (doneF) return; doneF = true; clearTimeout(tm); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h); ok(c); };
    v.addEventListener('seeked', () => { if (v.requestVideoFrameCallback) { v.requestVideoFrameCallback(() => snap()); setTimeout(snap, 500); } else setTimeout(snap, 150); }, {once: true});
    v.currentTime = Math.max(0, t);
  });
  const run = async () => {
    let f0 = null;
    try {
      const at = j => (dec ? grabDec(j) : grabVid(R.series[j].time));
      f0 = await at(0);
      const k = f0.width / S.W, keep = R._lockOff; R._lockOff = null; // real camera positions here, not the held one
      const off = j => (R.tracked && R.tracked[j] && R.tracked[j].camOff) || [0, 0], o0 = off(0);
      const boxAt = j => { const lm = poseAt(R, j), xs = lm.map(p => p[0] * k), ys = lm.map(p => p[1] * k), bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
        return [Math.min(...xs) - bw * 0.45 - 14, Math.min(...ys) - bh * 0.45 - 14, Math.max(...xs) + bw * 0.45 + 14, Math.max(...ys) + bh * 0.15 + 14]; }; // landmarks stop at the eyes: room for the head
      const box0 = boxAt(0), cands = [], step = Math.max(1, Math.round((R.fs || 60) / 5));
      for (let j = step; j < R.P.length; j += step) { if (R.series[j].est) continue; const o = off(j); cands.push({t: R.series[j].time, j, box: boxAt(j), shift: [(o[0] - o0[0]) * k, (o[1] - o0[1]) * k]}); }
      R._lockOff = keep;
      fin(await cleanStill(q => at(q.j), f0, box0, cands));
    } catch (e) { fin(f0); }
  };
  if (dec) run();
  else {
    v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none'; v.setAttribute('aria-hidden', 'true'); document.body.appendChild(v);
    v.src = vid2.currentSrc || vid2.src;
    AirVideo.wake(v).then(run, () => { R._stillLoading = false; v.remove(); });
  }
  return null;
}
// Removes the athlete from frame f0. box0: where they are in f0. cands: later frames, each with where the athlete is in
// that frame (box) and the camera's measured pan since f0 (shift). Each candidate frame is lined up with f0 by matching
// the picture around the athlete's spot (the measured pan is only the starting guess), then the spot is filled cell by
// cell from frames where that cell is in the picture and the athlete is elsewhere. Cells no frame can fill are smudged.
async function cleanStill(grab, f0, box0, cands) {
  const w = f0.width, h = f0.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(f0, 0, 0);
  const b = [Math.max(0, box0[0]), Math.max(0, box0[1]), Math.min(w, box0[2]), Math.min(h, box0[3])], bw = b[2] - b[0], bh = b[3] - b[1];
  if (!(bw > 6 && bh > 6)) return c;
  const gray = cv => { const d = cv.getContext('2d').getImageData(0, 0, w, h).data, o = new Uint8Array(w * h); for (let i = 0, p = 0; i < o.length; i++, p += 4) o[i] = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8; return o; };
  const G0 = gray(f0), mx = bw * 0.5 + 20, my = bh * 0.35 + 20, ring = [], st = Math.max(2, Math.round(Math.max(bw, bh) / 60));
  for (let y = Math.max(0, b[1] - my); y < Math.min(h, b[3] + my); y += st) for (let x = Math.max(0, b[0] - mx); x < Math.min(w, b[2] + mx); x += st) if (x < b[0] || x >= b[2] || y < b[1] || y >= b[3]) ring.push(x | 0, y | 0);
  const inBox = (x, y, B) => x >= B[0] && x < B[2] && y >= B[1] && y < B[3];
  const cost = (G, dx, dy, B, every) => { let s = 0, n = 0; for (let i = 0; i < ring.length; i += 2 * every) { const x = ring[i] + dx, y = ring[i + 1] + dy; if (x < 0 || y < 0 || x >= w || y >= h || inBox(x, y, B)) continue; s += Math.abs(G[y * w + x] - G0[ring[i + 1] * w + ring[i]]); n++; } return n > ring.length / 2 * 0.25 / every ? s / n : 1e9; };
  const nx = Math.max(2, Math.round(bw / 36)), ny = Math.max(2, Math.round(bh / 36)), cw = bw / nx, ch = bh / ny, done = new Array(nx * ny).fill(false);
  const P = document.createElement('canvas'); P.width = Math.ceil(bw); P.height = Math.ceil(bh); const pg = P.getContext('2d');
  // farthest-away athlete first; at most 12 frames are read
  const order = cands.map(q => { const r = [b[0] + q.shift[0], b[1] + q.shift[1], b[2] + q.shift[0], b[3] + q.shift[1]], cx = (q.box[0] + q.box[2]) / 2 - (r[0] + r[2]) / 2, cy = (q.box[1] + q.box[3]) / 2 - (r[1] + r[3]) / 2; return {...q, d: Math.hypot(cx, cy)}; })
    .filter(q => q.d > Math.max(bw, bh) * 0.35).sort((p, q) => q.d - p.d);
  const picked = []; for (const q of order) { if (picked.length >= 12) break; if (picked.every(p => Math.abs(p.t - q.t) > 0.3)) picked.push(q); }
  for (const q of picked) {
    if (done.every(Boolean)) break;
    let f; try { f = await grab(q); } catch (e) { break; }
    const G = gray(f), A = [q.box[0] - 6, q.box[1] - 6, q.box[2] + 6, q.box[3] + 6];
    // line up: coarse search around the measured pan, then fine
    let best = [Math.round(q.shift[0]), Math.round(q.shift[1])], bc = cost(G, best[0], best[1], A, 2);
    const R0 = Math.round(Math.max(24, Math.min(w, h) * 0.06));
    for (let dy = -R0; dy <= R0; dy += 4) for (let dx = -R0; dx <= R0; dx += 4) { const v2 = cost(G, Math.round(q.shift[0]) + dx, Math.round(q.shift[1]) + dy, A, 3); if (v2 < bc) { bc = v2; best = [Math.round(q.shift[0]) + dx, Math.round(q.shift[1]) + dy]; } }
    const c0 = best.slice(); for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const v2 = cost(G, c0[0] + dx, c0[1] + dy, A, 1); if (v2 < bc) { bc = v2; best = [c0[0] + dx, c0[1] + dy]; } }
    if (bc > 26) continue; // the picture around the spot does not match: the frame cannot be lined up
    for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
      const k = iy * nx + ix; if (done[k]) continue;
      const x0 = b[0] + ix * cw - 2, y0 = b[1] + iy * ch - 2, x1 = x0 + cw + 4, y1 = y0 + ch + 4, sx = x0 + best[0], sy = y0 + best[1];
      if (sx < 0 || sy < 0 || sx + cw + 4 > w || sy + ch + 4 > h) continue;
      if (!(sx + cw + 4 <= A[0] || sx >= A[2] || sy + ch + 4 <= A[1] || sy >= A[3])) continue; // the athlete is on that cell in this frame
      pg.drawImage(f, sx, sy, x1 - x0, y1 - y0, x0 - b[0], y0 - b[1], x1 - x0, y1 - y0); done[k] = true;
    }
  }
  if (!done.every(Boolean)) { // leftovers: smudge from the surroundings
    const sm = document.createElement('canvas'), sw = Math.max(2, Math.round(nx)), sh = Math.max(2, Math.round(ny)); sm.width = sw; sm.height = sh;
    const ex = Math.max(0, b[0] - mx / 2), ey = Math.max(0, b[1] - my / 2), ew = Math.min(w, b[2] + mx / 2) - ex, eh = Math.min(h, b[3] + my / 2) - ey;
    sm.getContext('2d').drawImage(f0, ex, ey, ew, eh, 0, 0, sw, sh);
    const big = document.createElement('canvas'); big.width = w; big.height = h; const bg = big.getContext('2d'); bg.imageSmoothingQuality = 'high'; bg.drawImage(sm, 0, 0, sw, sh, ex, ey, ew, eh);
    for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) if (!done[iy * nx + ix]) { const x0 = b[0] + ix * cw - 2, y0 = b[1] + iy * ch - 2; pg.drawImage(big, x0, y0, cw + 4, ch + 4, x0 - b[0], y0 - b[1], cw + 4, ch + 4); }
  }
  // soft edge around the filled spot
  pg.globalCompositeOperation = 'destination-in'; pg.save(); pg.translate(bw / 2, bh / 2); pg.scale(bw / 2, bh / 2);
  const rg = pg.createRadialGradient(0, 0, 0.8, 0, 0, 1.12); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); pg.fillStyle = rg; pg.fillRect(-1, -1, 2, 2); pg.restore();
  g.drawImage(P, b[0], b[1]);
  return c;
}
function drawStill(ctx, W, H, img) { // same placement as the video (fit inside, centred), slightly dimmed so the character stands out
  const vw = vid2.videoWidth || img.width, vh = vid2.videoHeight || img.height, k = Math.min(W / vw, H / vh), ox = (W - vw * k) / 2, oy = (H - vh * k) / 2;
  ctx.fillStyle = '#080b14'; ctx.fillRect(0, 0, W, H); ctx.drawImage(img, ox, oy, vw * k, vh * k); ctx.fillStyle = 'rgba(8,11,20,.25)'; ctx.fillRect(ox, oy, vw * k, vh * k);
}
// Which way the body faces, from the 3D pose: 0 = towards the camera, +90° = towards the right of the picture, 180° = away.
function camFn(R, i) { // world point -> as seen by the camera in frame i
  const k = R.cal.k || 1, Rc = R.cal.R, f0 = R.tracked && R.tracked[i], Rw = Engine3D.frameRotation(R.Rw, f0 && f0.camOff, R.camera.f);
  const T = M => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]], mv = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  const A = T(Rw), B = Rc && T(Rc); return p => { let q = p.map(v => v / k); if (B) q = mv(B, q); return mv(A, q); };
}
function facingAt(R, i) {
  if (!R._yaw) { const yawOf = f => Math.atan2(f[0], -f[2]); R._yaw = dispPose(R).map((P, j) => { try { const C = camFn(R, j);
    const L = C(P[11]), Rr = C(P[12]), hl = C(P[23]), hr = C(P[24]), r = [Rr[0] - L[0], Rr[1] - L[1], Rr[2] - L[2]];
    const up = [(L[0] + Rr[0] - hl[0] - hr[0]) / 2, (L[1] + Rr[1] - hl[1] - hr[1]) / 2, (L[2] + Rr[2] - hl[2] - hr[2]) / 2];
    const f = [up[1] * r[2] - up[2] * r[1], up[2] * r[0] - up[0] * r[2], up[0] * r[1] - up[1] * r[0]];
    // the head's own turn: from between the ears towards the nose
    const no = C(P[0]), e1 = C(P[7]), e2 = C(P[8]), hf = [no[0] - (e1[0] + e2[0]) / 2, 0, no[2] - (e1[2] + e2[2]) / 2];
    return {yaw: yawOf(f), head: Math.hypot(hf[0], hf[2]) > 1e-4 ? yawOf(hf) : yawOf(f), near: L[2] < Rr[2] ? 'L' : 'R'}; } catch (e) { return {yaw: 0, head: 0, near: 'R'}; } }); }
  const sm = key => { let sx = 0, cx = 0; for (let j = Math.max(0, i - 3); j <= Math.min(R._yaw.length - 1, i + 3); j++) { sx += Math.sin(R._yaw[j][key]); cx += Math.cos(R._yaw[j][key]); } return Math.atan2(sx, cx); }; // smoothed, so it does not flicker
  const body = sm('yaw'); let head = sm('head'), dh = Math.atan2(Math.sin(head - body), Math.cos(head - body));
  dh = Math.max(-1.2, Math.min(1.2, dh)); // a neck turns about 70 degrees each way
  return {yaw: body, headYaw: body + dh, near: R._yaw[i].near};
}
function jointsAt(R, i, m) { // canvas-space joints for the character drawings
  const lm = poseAt(R, i), P = k => m.to(lm[k][0], lm[k][1]), J = {shL: P(11), shR: P(12), elL: P(13), elR: P(14), wrL: P(15), wrR: P(16), hipL: P(23), hipR: P(24), knL: P(25), knR: P(26), anL: P(27), anR: P(28), toL: P(31), toR: P(32)};
  const sh = [(J.shL[0] + J.shR[0]) / 2, (J.shL[1] + J.shR[1]) / 2], ear = [(P(7)[0] + P(8)[0]) / 2, (P(7)[1] + P(8)[1]) / 2], hp = [(J.hipL[0] + J.hipR[0]) / 2, (J.hipL[1] + J.hipR[1]) / 2];
  // steady size: the fixed spine length stood upright at the body's depth, not the leaning, shortening one on screen
  const Pd = dispPose(R), f = R._fi && R._fi.i === i ? R._fi.f : 0, B = Pd[Math.min(Pd.length - 1, i + (f > 0.5 ? 1 : 0))], root = [(B[23][0] + B[24][0]) / 2, (B[23][1] + B[24][1]) / 2, (B[23][2] + B[24][2]) / 2];
  const r0 = m.to(...R.project(root)), r1 = m.to(...R.project([root[0], root[1] + Pd.spine, root[2]]));
  const T = Math.max(24, Math.hypot(r1[0] - r0[0], r1[1] - r0[1]) || Math.hypot(sh[0] - hp[0], sh[1] - hp[1])), dx = ear[0] - sh[0], dy = ear[1] - sh[1], L = Math.hypot(dx, dy) || 1;
  J.head = [sh[0] + dx / L * T * 0.56, sh[1] + dy / L * T * 0.56]; J.neck = [sh[0] + dx / L * T * 0.16, sh[1] + dy / L * T * 0.16]; J.T = T;
  return J;
}
function floorAt(R, i, m) { // lowest foot nearby = the ground, in canvas pixels
  if (!R._footY) R._footY = R.P.map((_, j) => { const lm = poseAt(R, j); return Math.max(lm[27][1], lm[28][1], lm[31][1], lm[32][1]); });
  let y = -1e9; const w = Math.round((R.fs || 60) * 0.4);
  for (let j = Math.max(0, i - w); j <= Math.min(R._footY.length - 1, i + w); j++) if (R._footY[j] > y) y = R._footY[j];
  setOff(R, i); return m.to(0, y)[1] + 4;
}
function figState(R, i, m, W, view) {
  const fs = R.fs || 60, st = {t: R.series[i].t, W, est: !!R.series[i].est, floorY: floorAt(R, i, m), vx: R.series[i].vel ? R.series[i].vel[0] : 0, ...facingAt(R, i)};
  const mv = R.moves.find(x => i >= x.a && i <= x.b), word = hudState(R, i, mv);
  st.landing = word === 'LANDING'; st.airborne = !!mv && mv.kind === 'flight' && mv.duration >= 0.15; st.grounded = !st.airborne && word !== 'SWING';
  if (i > 0) { const fi = R._fi, h1 = jointsAt(R, i, m).head, h0 = (R._fi = null, jointsAt(R, i - 1, m).head); R._fi = fi; st.hv = [h1[0] - h0[0], h1[1] - h0[1]]; } // head movement per frame, for Hoptic's trailing headband
  setOff(R, i); return st;
}
function setView(v, sk, noDraw) {
  if (v) S.view = v; if (sk) S.skel = sk; vidSaveLabel();
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-checked', String(b.dataset.view === S.view));
  for (const b of document.querySelectorAll('[data-skel]')) b.setAttribute('aria-checked', String(b.dataset.skel === S.skel));
  $('skelChips').classList.toggle('hidden', S.view === 'video');
  if (S.view !== 'video' && S.skel === 'frame' && S.results.length && S.results[S.sel]) stillFor(S.results[S.sel]);
  const bg = S.skel === 'surfaces' ? 'among the surfaces you touched' : 'on the first frame of the clip', names = {video: 'Video with physics overlay', skeleton: `Your skeleton ${bg}, with physics overlay`, character: `Hoptic doing your move ${bg}, with physics overlay`};
  hud.setAttribute('aria-label', names[S.view] || names.video);
  if (!noDraw && S.results.length) drawAll();
}
const keepNote = () => { if (S.making) toast('The video being made keeps the look it started with.'); };
for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => { setView(b.dataset.view); keepNote(); });
for (const b of document.querySelectorAll('[data-skel]')) b.addEventListener('click', () => { setView(null, b.dataset.skel); keepNote(); });
// ---------- Surfaces: what the athlete touched, as a simple map (no video) ----------
// Every contact (a foot or hand that stays put for a few frames) is placed in 3D and sorted by where it sits against
// the body: under the body = a floor (flat circle), beside it = a wall (wide line), a hand above the shoulders or a
// swing = a rail (straight line). Nearby contacts of the same kind are merged. Drawn with the camera fixed at the
// first frame, so the surfaces stay put and the skeleton moves through them.
function surfacesOf(R) {
  if (R._surf) return R._surf;
  const S = R.series, P = R.P, n = P.length, fs = R.fs || 60, out = [], lock = (R.tracked && R.tracked[0] && R.tracked[0].camOff) || [0, 0];
  const end = {lFoot: [27, 31], rFoot: [28, 32], lHand: [15, 19], rHand: [16, 20]}, shoulder = {lHand: 11, rHand: 12};
  const avg = (ps) => [0, 1, 2].map(c => ps.reduce((q, p) => q + p[c], 0) / ps.length);
  for (const k in end) {
    let i = 0;
    while (i < n) {
      if (!(S[i].contacts || []).includes(k)) { i++; continue; }
      let j = i, miss = 0; const fr = [];
      while (j < n && miss <= 2) { if ((S[j].contacts || []).includes(k)) { miss = 0; if (!S[j].est) fr.push(j); } else miss++; j++; }
      const a0 = i, b0 = j - miss - 1; i = j;
      if (fr.length < 3) continue;
      const pts = fr.map(f => avg(end[k].map(q => P[f][q]))), pt = avg(pts), com = avg(fr.map(f => R.com[f]));
      const d = [com[0] - pt[0], com[1] - pt[1], com[2] - pt[2]], dh = Math.hypot(d[0], d[2]);
      let kind = d[1] > 0.8 * dh ? 'floor' : 'wall';
      if (shoulder[k] && fr.some(f => S[f].phase === 'swing' || P[f][end[k][0]][1] > P[f][shoulder[k]][1])) kind = 'rail';
      out.push({kind, pt, n: dh > 1e-6 ? [d[0] / dh, 0, d[2] / dh] : [0, 0, 1], runs: [[a0, b0]], pts: [pt]});
    }
  }
  // merge nearby contacts of the same kind
  const near = (A, B) => A.kind === B.kind && A.kind !== 'top' && Math.hypot(A.pt[0] - B.pt[0], A.pt[2] - B.pt[2]) < (A.kind === 'rail' ? 0.9 : 0.55) && Math.abs(A.pt[1] - B.pt[1]) < (A.kind === 'wall' ? 0.8 : 0.2);
  for (let changed = true; changed;) { changed = false;
    for (let x = 0; x < out.length && !changed; x++) for (let y = x + 1; y < out.length; y++) if (near(out[x], out[y])) {
      const A = out[x], B = out[y]; A.pts.push(...B.pts); A.runs.push(...B.runs); A.pt = avg(A.pts); A.n = avg([A.n, B.n]); out.splice(y, 1); changed = true; break; } }
  for (const s of out) s.r = Math.min(0.7, Math.max(0.3, ...s.pts.map(p => Math.hypot(p[0] - s.pt[0], p[2] - s.pt[2]) + 0.22)));
  // The ground is the lowest floor level; anything stood or pushed on higher up is the top of a box or wall: a wide line
  // along the way the athlete travels.
  const fl = out.filter(s => s.kind === 'floor'), ground = fl.length ? Math.min(...fl.map(s => s.pt[1])) : 0;
  const c0 = R.com[0], c1 = R.com[n - 1], tv = [c1[0] - c0[0], c1[2] - c0[2]], tl = Math.hypot(tv[0], tv[1]), dir = tl > 0.3 ? [tv[0] / tl, 0, tv[1] / tl] : [1, 0, 0];
  for (const s of fl) if (s.pt[1] - ground > 0.3) { s.kind = 'top'; s.dir = dir; }
  for (let changed = true; changed;) { changed = false;
    for (let x = 0; x < out.length && !changed; x++) for (let y = x + 1; y < out.length; y++) { const A = out[x], B = out[y];
      if (A.kind === 'top' && B.kind === 'top' && Math.abs(A.pt[1] - B.pt[1]) < 0.2 && Math.hypot(A.pt[0] - B.pt[0], A.pt[2] - B.pt[2]) < 1.5) { A.pts.push(...B.pts); A.runs.push(...B.runs); A.pt = avg(A.pts); out.splice(y, 1); changed = true; break; } } }
  // framing: everything the body and the surfaces cover, with the camera fixed at the first frame
  const xs = [], ys = [], keep = R._lockOff; R._lockOff = lock; setOff(R, 0);
  const step = Math.max(1, Math.round(fs / 15));
  for (let f = 0; f < n; f += step) { if (S[f].est) continue; for (const q of [0, 11, 12, 15, 16, 23, 24, 27, 28, 31, 32]) { const p = R.project(P[f][q]); xs.push(p[0]); ys.push(p[1]); } }
  const sx = [], sy = []; for (const s of out) for (let q = 0; q < 12; q++) { const t = q / 12 * Math.PI * 2, r = s.kind === 'floor' ? s.r : s.kind === 'top' ? 0.9 : 0.6, p = R.project([s.pt[0] + Math.cos(t) * r, s.pt[1] + (s.kind === 'wall' ? Math.sin(t) * 0.6 : 0), s.pt[2] + Math.sin(t) * r]); sx.push(p[0]); sy.push(p[1]); } // every surface fits whole
  R._lockOff = keep;
  const pc = (v, t) => { const w = v.slice().sort((p, q) => p - q); return w[Math.min(w.length - 1, Math.max(0, Math.floor(w.length * t)))]; };
  const box = xs.length ? [Math.min(pc(xs, 0.01), ...sx), Math.min(pc(ys, 0.01), ...sy), Math.max(pc(xs, 0.99), ...sx), Math.max(pc(ys, 0.99), ...sy)] : [0, 0, S.W || 1, S.H || 1];
  return (R._surf = {list: out, box, lock});
}
function surfaceFrame(R, W, H) { // fixed framing that fits the whole line on the canvas
  const b = surfacesOf(R).box, bw = Math.max(40, b[2] - b[0]), bh = Math.max(40, b[3] - b[1]);
  const k = Math.min(W * 0.84 / bw, H * 0.72 / bh), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
  return {k, to: (x, y) => [W / 2 + (x - cx) * k, H * 0.56 + (y - cy) * k]};
}
function drawSurfaces(ctx, R, i, m) {
  const pr = R.project, P2 = p => m.to(...pr(p)), meter = p => { const a = P2(p), b = P2([p[0], p[1] + 1, p[2]]); return Math.max(4, Math.hypot(a[0] - b[0], a[1] - b[1])); };
  const COL = {floor: '#3ef2ff', wall: '#c4ff3e', top: '#c4ff3e', rail: '#ff3ea5'};
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const order = {floor: 0, top: 1, wall: 1, rail: 2};
  for (const s of surfacesOf(R).list.slice().sort((A, B) => order[A.kind] - order[B.kind])) {
    const live = s.runs.some(([a, b]) => i >= a && i <= b), done = s.runs.some(([a]) => i >= a), u = meter(s.pt), col = COL[s.kind];
    ctx.globalAlpha = live ? 1 : done ? 0.75 : 0.4; ctx.shadowColor = col; ctx.shadowBlur = live ? 18 : 0;
    if (s.kind === 'floor') { // a flat circle lying on the surface
      ctx.beginPath(); for (let q = 0; q <= 24; q++) { const t = q / 24 * Math.PI * 2, p = P2([s.pt[0] + Math.cos(t) * s.r, s.pt[1], s.pt[2] + Math.sin(t) * s.r]); q ? ctx.lineTo(...p) : ctx.moveTo(...p); }
      ctx.closePath(); ctx.fillStyle = 'rgba(62,242,255,.22)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, u * 0.03); ctx.stroke();
    } else if (s.kind === 'top') { // the top of a box or wall: a wide line along the way the athlete travels, through where they touched
      const d = s.dir, xs = s.pts.map(p => (p[0] - s.pt[0]) * d[0] + (p[2] - s.pt[2]) * d[2]), lo = Math.min(...xs) - 0.4, hi = Math.max(...xs) + 0.4;
      const a = P2([s.pt[0] + d[0] * lo, s.pt[1], s.pt[2] + d[2] * lo]), b = P2([s.pt[0] + d[0] * hi, s.pt[1], s.pt[2] + d[2] * hi]);
      ctx.strokeStyle = col; ctx.globalAlpha *= 0.85; ctx.lineWidth = Math.max(8, u * 0.16); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
      ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(8,11,20,.55)'; ctx.lineWidth = Math.max(2, u * 0.03); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
    } else if (s.kind === 'wall') { // a wide line standing where the foot or hand pushed, across the push direction
      const lo = Math.min(...s.pts.map(p => p[1])) - 0.5, hi = Math.max(...s.pts.map(p => p[1])) + 0.6, a = P2([s.pt[0], lo, s.pt[2]]), b = P2([s.pt[0], hi, s.pt[2]]);
      ctx.strokeStyle = col; ctx.globalAlpha *= 0.85; ctx.lineWidth = Math.max(8, u * 0.16); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
      ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(8,11,20,.55)'; ctx.lineWidth = Math.max(2, u * 0.03); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
    } else { // a rail: straight line through the grip, across the direction the body faced
      const t = [-s.n[2], 0, s.n[0]], xs = s.pts.map(p => (p[0] - s.pt[0]) * t[0] + (p[2] - s.pt[2]) * t[2]), h = Math.max(0.6, (Math.max(...xs) - Math.min(...xs)) / 2 + 0.45);
      const a = P2([s.pt[0] - t[0] * h, s.pt[1], s.pt[2] - t[2] * h]), b = P2([s.pt[0] + t[0] * h, s.pt[1], s.pt[2] + t[2] * h]);
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(3, u * 0.045); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
    }
  }
  ctx.restore();
}
function drawHudOn(ctx, W, H, m, R, i, sc, compact, look = lookNow()) {
  const view = look.view, map = view !== 'video' && look.skel === 'surfaces';
  // Skeleton and Character: the camera is held at the first frame. Over the still first frame (with the athlete
  // removed), or, for Surfaces, on a dark stage framed to fit the whole line.
  R._lockOff = view !== 'video' ? ((R.tracked && R.tracked[0] && R.tracked[0].camOff) || [0, 0]) : null;
  if (view !== 'video' && self.HopChars) {
    if (map) { HopChars.drawStage(ctx, W, H); m = surfaceFrame(R, W, H); setOff(R, i); drawSurfaces(ctx, R, i, m); }
    else { const still = stillFor(R); if (still) drawStill(ctx, W, H, still); else { ctx.fillStyle = '#080b14'; ctx.fillRect(0, 0, W, H); } }
  }
  const bodyT = jointsAt(R, i, m).T, bs = sc * Math.max(0.3, Math.min(1, bodyT / 90)); // trail, dot and arrow sizes follow the body's size in the picture
  setOff(R, i); const s = R.series[i], pr = R.project;
  // trail
  ctx.save(); ctx.lineCap = 'round'; ctx.shadowColor = '#ff3ea5'; ctx.shadowBlur = 10;
  const st = Math.max(0, i - Math.round(R.fs * 0.8));
  for (let k = st + 1; k <= i; k++) { const p = m.to(...pr(R.com[k - 1])), q = m.to(...pr(R.com[k])), ex = R.series[k].est; const a = (k - st) / (i - st + 1); ctx.strokeStyle = `rgba(255,62,165,${ex ? a * 0.35 : a})`; ctx.lineWidth = (ex ? 2 : 4) * bs; ctx.setLineDash(ex ? [5 * sc, 5 * sc] : []); ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke(); } ctx.setLineDash([]);
  ctx.restore();
  // swing: line from bar to CoM
  const mv = R.moves.find(x => i >= x.a && i <= x.b);
  if (mv && mv.kind === 'swing' && mv.bar) { const b = m.to(...pr(mv.bar)), c = m.to(...pr(R.com[i])); ctx.save(); ctx.strokeStyle = '#ff3ea5'; ctx.setLineDash([6 * sc, 6 * sc]); ctx.lineWidth = 2 * sc; ctx.beginPath(); ctx.moveTo(...b); ctx.lineTo(...c); ctx.stroke(); ctx.restore(); }
  // skeleton (dashed yellow when estimated)
  if (view === 'video' || !self.HopChars) { drawSkeleton(ctx, m, poseAt(R, i), s.est ? '#ffcf3e' : '#c4ff3e', !s.est, 3 * sc, s.est, bodyT); } // J0.T: the fixed spine at the body's depth, steady through bends
  else { HopChars.drawFigure(ctx, jointsAt(R, i, m), view === 'character' ? 'hoptic' : view, figState(R, i, m, W, view)); setOff(R, i); }
  if (!(R.ins && R.ins.climbing)) { drawPush(ctx, R, i, m); drawSight(ctx, R, i, m, sc); setOff(R, i); }
  if (self.HopExtras && !(R.ins && R.ins.climbing)) { drawLanding(ctx, W, R, i, m, sc); drawBalance(ctx, W, H, R, i, sc); setOff(R, i); }
  // velocity arrow
  const c0 = pr(R.com[i]), c1 = pr(R.com[i].map((v, k) => v + s.vel[k] * 0.12)), p0 = m.to(...c0), p1 = m.to(...c1);
  arrow(ctx, p0[0], p0[1], p1[0] - p0[0], p1[1] - p0[1], '#3ef2ff', bs);
  if (view !== 'character') { ctx.fillStyle = '#ff3ea5'; ctx.beginPath(); ctx.arc(p0[0], p0[1], 6 * bs, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * bs; ctx.stroke(); }
  // panel
  const lines = [`${fmt(s.speed, 1)} m/s`];
  if (s.omega > 2.5) lines.push(`SPIN ${fmt(s.omega / (2 * Math.PI), 2)} rev/s`);
  if (mv && mv.kind === 'swing') lines.push(`GRIP ${fmt(s.forceS, 1)} BW`);
  const word = hudState(R, i, mv) + (s.est ? ' · EST' : '');
  ctx.save(); ctx.font = `700 ${15 * sc}px "Chakra Petch", sans-serif`; const pw = Math.max((compact ? 132 : 170) * sc, ctx.measureText(word).width + 18 * sc), ph = (22 + lines.length * 19) * sc, px = 8 * sc, py = 8 * sc + (core.hudTop || 0); // hudTop: room for the logo in saved videos
  ctx.fillStyle = 'rgba(8,11,20,.75)'; ctx.strokeStyle = KIND[s.phase] || '#3ef2ff'; ctx.lineWidth = 1.5; ctx.fillRect(px, py, pw, ph); ctx.strokeRect(px, py, pw, ph);
  ctx.font = `700 ${15 * sc}px "Chakra Petch", sans-serif`; ctx.fillStyle = KIND[s.phase] || '#3ef2ff'; ctx.fillText(word, px + 9 * sc, py + 19 * sc);
  ctx.fillStyle = '#e9f0ff'; ctx.font = `600 ${13 * sc}px "Chakra Petch", sans-serif`;
  lines.forEach((l, k) => ctx.fillText(l, px + 9 * sc, py + (38 + k * 19) * sc));
  ctx.restore();
  // force meter
  const gw = 18 * sc, gx = W - gw - 14 * sc, gy = 12 * sc, gh = H * 0.45, gmax = 8, g = Math.max(0, Math.min(gmax, s.forceS));
  ctx.save(); ctx.fillStyle = 'rgba(8,11,20,.75)'; ctx.fillRect(gx - 6 * sc, gy - 6 * sc, gw + 12 * sc, gh + 34 * sc); ctx.strokeStyle = '#3a4570'; ctx.strokeRect(gx, gy, gw, gh);
  const fillH = gh * g / gmax, grd = ctx.createLinearGradient(0, gy + gh, 0, gy); grd.addColorStop(0, '#c4ff3e'); grd.addColorStop(0.5, '#ffcf3e'); grd.addColorStop(1, '#ff3ea5');
  ctx.fillStyle = grd; ctx.shadowColor = '#ff3ea5'; ctx.shadowBlur = g > 2 ? 14 : 0; ctx.fillRect(gx, gy + gh - fillH, gw, fillH);
  ctx.shadowBlur = 0; ctx.fillStyle = '#e9f0ff'; ctx.font = `700 ${13 * sc}px "Chakra Petch", sans-serif`; ctx.textAlign = 'center'; ctx.fillText(fmt(s.forceS, 1) + ' BW', gx + gw / 2, gy + gh + 20 * sc);
  ctx.restore();
  R._lockOff = null;
}
// What is happening right now, in words (no phase names): in the air, flipping, swinging, or landing.
function hudState(R, i, mv) {
  const s = R.series[i];
  if (R.ins && R.ins.climbing) return {moving: 'MOVING', reaching: 'REACHING', resting: 'RESTING', dyno: 'DYNO'}[R.ins.climbing.state[i]] || 'CLIMBING';
  if (mv && mv.kind === 'flight' && mv.duration >= 0.15) return mv.mine ? mv.mine.toUpperCase().slice(0, 18) : mv.flipTurns ? 'FLIP' : 'IN THE AIR';
  if (mv && mv.kind === 'swing') return 'SWING';
  const prev = R.moves.find(m => m.kind === 'flight' && m.duration >= 0.15 && i > m.b && R.series[i].t - R.series[m.b].t < 0.35);
  if (prev) return prev.landingWith === 'feet' ? 'LANDING' : 'CATCH';
  return s.speed > 2.5 ? 'MOVING' : 'GROUNDED';
}
function arrow(ctx, x, y, dx, dy, col, sc) { const L = Math.hypot(dx, dy); if (L < 4) return; const ux = dx / L, uy = dy / L, h = 12 * sc; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3 * sc; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + dx, y + dy); ctx.lineTo(x + dx - ux * h - uy * h * .6, y + dy - uy * h + ux * h * .6); ctx.lineTo(x + dx - ux * h + uy * h * .6, y + dy - uy * h - ux * h * .6); ctx.fill(); }
function hudScale(c) { const css = c.clientWidth || c.width, dpr = c.width / css; return dpr * (css < 500 ? 1.0 : Math.min(1.6, css / 560)); }
function drawHud() {
  const R = S.results[S.sel]; if (!R || !vid2.videoWidth) return;
  hctx.clearRect(0, 0, hud.width, hud.height);
  const ser = R.series, t = vid2.currentTime;
  if (t < ser[0].time - 0.05 || t > ser[ser.length - 1].time + 0.05) return;
  const i = idxAt(R, t);
  drawHudOn(hctx, hud.width, hud.height, mapperFor(hud), R, i, hudScale(hud), (hud.clientWidth || 999) < 500);
  const ph = $('tlph'); if (ph) ph.style.left = ((ser[i].t / (ser[ser.length - 1].t || 1)) * 100).toFixed(2) + '%';
  const mi = R.moves.findIndex(m => i >= m.a && i <= m.b);
  if (mi >= 0 && mi !== S.selMove && !vid2.paused) selectMove(mi, false);
}

/* ---------- Charts ---------- */
const charts = [{c: $('cS'), get: s => s.speed, unit: 'm/s', d: 1}, {c: $('cF'), get: s => Math.min(12, s.forceS), unit: 'BW', d: 1}, {c: $('cR'), get: s => deg(s.omega), unit: '°/s', d: 0}];
let hoverT = null;
function drawChart(ch) {
  const R = S.results[S.sel]; if (!R || !ch.c.clientWidth) return;
  const c = ch.c, ctx = c.getContext('2d'), a = R.series, dpr = c.width / c.clientWidth;
  const W = c.width, H = c.height, padL = 40 * dpr, padB = 20 * dpr, padT = 8 * dpr, padR = 8 * dpr;
  const vals = a.map(ch.get);
  let lo = Math.min(0, ...vals), hi = Math.max(...vals) * 1.1 || 1;
  const t0 = a[0].t, t1 = a[a.length - 1].t || 1;
  const X = t => padL + (t - t0) / (t1 - t0) * (W - padL - padR), Y = v => padT + (hi - v) / (hi - lo) * (H - padT - padB);
  ch.padL = padL; ch.padR = padR;
  ctx.clearRect(0, 0, W, H);
  for (const m of R.moves) { ctx.fillStyle = KIND[m.kind] + '22'; ctx.fillRect(X(m.t0), padT, X(m.t1 + 1 / R.fs) - X(m.t0), H - padT - padB); }
  ctx.strokeStyle = '#232b4a'; ctx.fillStyle = '#9aa6c8'; ctx.font = `${11 * dpr}px Barlow, sans-serif`; ctx.lineWidth = 1;
  for (let k = 0; k <= 3; k++) { const v = lo + (hi - lo) * k / 3, y = Y(v); ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(v.toFixed(ch.d), padL - 4 * dpr, y + 4 * dpr); }
  ctx.textAlign = 'center'; for (let k = 0; k <= 4; k++) { const t = t0 + (t1 - t0) * k / 4; ctx.fillText((t + a[0].time).toFixed(1) + 's', X(t), H - 4 * dpr); }
  ctx.lineWidth = 2 * dpr; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#3ef2ff'; ctx.beginPath(); a.forEach((s, k) => { const x = X(s.t), y = Y(vals[k]); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
  ctx.strokeStyle = '#ffcf3e'; ctx.setLineDash([3 * dpr, 3 * dpr]); ctx.beginPath(); let on = false; a.forEach((s, k) => { if (s.est) { const x = X(s.t), y = Y(vals[k]); on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } else on = false; }); ctx.stroke(); ctx.setLineDash([]);
  const i = idxAt(R, vid2.currentTime), xp = X(a[i].t);
  ctx.strokeStyle = '#ff3ea5'; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.moveTo(xp, padT); ctx.lineTo(xp, H - padB); ctx.stroke();
  const h2 = hoverT != null ? hoverT : i, s = a[h2], xh = X(s.t), yh = Y(vals[h2]);
  ctx.fillStyle = '#ff3ea5'; ctx.beginPath(); ctx.arc(xh, yh, 4 * dpr, 0, 7); ctx.fill();
  const label = `${vals[h2].toFixed(ch.d)} ${ch.unit} @ ${(s.t + a[0].time).toFixed(2)}s${s.est ? ' (est.)' : ''}`;
  ctx.font = `600 ${12 * dpr}px "Chakra Petch", sans-serif`; const tw = ctx.measureText(label).width + 10 * dpr;
  const bx = Math.min(W - padR - tw, Math.max(padL, xh - tw / 2)); ctx.fillStyle = 'rgba(8,11,20,.9)'; ctx.fillRect(bx, padT, tw, 18 * dpr); ctx.fillStyle = '#e9f0ff'; ctx.textAlign = 'left'; ctx.fillText(label, bx + 5 * dpr, padT + 13 * dpr);
}
function chartIdx(ch, e) { const R = S.results[S.sel], r = ch.c.getBoundingClientRect(), dpr = ch.c.width / r.width, x = (e.clientX - r.left) * dpr, a = R.series; const t1 = a[a.length - 1].t; const t = (x - ch.padL) / (ch.c.width - ch.padL - ch.padR) * t1; return idxAt(R, a[0].time + Math.max(0, Math.min(t1, t))); }
for (const ch of charts) {
  ch.c.addEventListener('pointermove', e => { if (!S.results.length) return; hoverT = chartIdx(ch, e); if (e.buttons) seekRes(S.results[S.sel].series[hoverT].time); drawAll(); });
  ch.c.addEventListener('pointerleave', () => { hoverT = null; drawAll(); });
  ch.c.addEventListener('pointerdown', e => { if (!S.results.length) return; vid2.pause(); seekRes(S.results[S.sel].series[chartIdx(ch, e)].time); });
}
function drawAll() { drawHud(); if ($('expert').checked) for (const ch of charts) drawChart(ch); if (S.results.length) $('scrub').value = vid2.currentTime; }
function sizeRes() { sizeCanvas(hud); for (const ch of charts) if (ch.c.clientWidth) sizeCanvas(ch.c); drawAll(); }
$('expert').addEventListener('change', () => { $('expertBox').classList.toggle('hidden', !$('expert').checked); const d = store.get(); d.expert = $('expert').checked; store.set(d); if ($('expert').checked) sizeRes(); });

/* ---------- Playback ---------- */
// resolves true when the video reports the seek done, false if it does not answer within 1.5 s
function seekTo(v, t) { return new Promise(res => { let fin = false; const done = ok => { if (!fin) { fin = true; res(ok); } }; v.addEventListener('seeked', () => done(true), {once: true}); v.currentTime = Math.max(0, Math.min(t, (v.duration || t + 1) - 0.001)); setTimeout(() => done(false), 1500); }); }
function seekRes(t) { seekTo(vid2, t).then(async ok => { if (!ok && !reviving) { await reviveVideo(); await seekTo(vid2, t); } drawAll(); }); }
// Phones often release a hidden video's decoder when you switch tabs or apps. Back on the page the video still
// reports its time (so the pose layer kept moving), but no new picture arrives: play and seeking seem dead.
// Reloading the element from the same file (already on the phone, so instant) and returning to the same moment
// brings it back. Done when the page becomes visible again, and whenever play or a seek gets no answer.
let reviving = null;
function reviveVideo() {
  if (reviving) return reviving;
  reviving = (async () => {
    const src = vid2.currentSrc || vid2.src; if (!src) return;
    const t = vid2.currentTime; S.reviving = true;
    vid2.pause(); vid2.removeAttribute('src'); vid2.load(); vid2.src = src; vid2.playbackRate = S.rate;
    await new Promise(r => { if (vid2.readyState >= 1) return r(); vid2.addEventListener('loadedmetadata', r, {once: true}); setTimeout(r, 3000); });
    await seekTo(vid2, t);
    S.revived = (S.revived || 0) + 1; drawAll();
  })().finally(() => { reviving = null; S.reviving = false; });
  return reviving;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!vid2.paused) vid2.pause(); return; }
  if (S.results.length && (vid2.currentSrc || vid2.src)) reviveVideo();
});
addEventListener('pageshow', e => { if (e.persisted && S.results.length) reviveVideo(); });
const playVid = () => Promise.race([vid2.play().catch(() => {}), new Promise(r => setTimeout(r, 1500))]); // play() can hang on a dead decoder
function loop() { drawAll(); const R = S.results[S.sel], a = R.series; if (vid2.currentTime >= a[a.length - 1].time) vid2.pause(); if (!vid2.paused) { 'requestVideoFrameCallback' in vid2 ? vid2.requestVideoFrameCallback(loop) : requestAnimationFrame(loop); } }
$('playBtn').addEventListener('click', async () => {
  if (vid2.paused) {
    if (reviving) await reviving;
    const a = S.results[S.sel].series; if (vid2.currentTime >= a[a.length - 1].time - 0.01 || vid2.currentTime < a[0].time) await seekTo(vid2, a[0].time);
    vid2.playbackRate = S.rate; const t0 = vid2.currentTime; await playVid(); loop();
    // still not moving after a moment: the decoder was lost; bring it back and play again
    setTimeout(async () => { if (vid2.paused || Math.abs(vid2.currentTime - t0) > 0.02 || reviving) return; await reviveVideo(); vid2.playbackRate = S.rate; await playVid(); loop(); }, 1200);
  }
  else vid2.pause();
});
vid2.addEventListener('play', () => { $('playBtn').textContent = 'Pause'; });
vid2.addEventListener('pause', () => { $('playBtn').textContent = 'Play'; drawAll(); });
$('prevF').addEventListener('click', () => { vid2.pause(); const R = S.results[S.sel], i = idxAt(R, vid2.currentTime); seekRes(R.series[Math.max(0, i - 1)].time); });
$('nextF').addEventListener('click', () => { vid2.pause(); const R = S.results[S.sel], a = R.series, i = idxAt(R, vid2.currentTime); seekRes(a[Math.min(a.length - 1, i + 1)].time); });
$('scrub').addEventListener('input', e => { vid2.pause(); seekRes(+e.target.value); });
for (const b of document.querySelectorAll('[data-rate]')) b.addEventListener('click', () => { S.rate = +b.dataset.rate; vid2.playbackRate = S.rate; for (const o of document.querySelectorAll('[data-rate]')) o.setAttribute('aria-pressed', o === b); });
function theater(on) { $('resStage').classList.toggle('theater', on); $('closeTheater').classList.toggle('hidden', !on); setTimeout(sizeRes, 50); }
$('fsBtn').addEventListener('click', async () => { const el = $('resStage'); if (el.requestFullscreen) { try { await el.requestFullscreen(); return; } catch (e) {} } theater(true); });
$('closeTheater').addEventListener('click', () => theater(false));
document.addEventListener('fullscreenchange', () => setTimeout(sizeRes, 80));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('resStage').classList.contains('theater')) theater(false); });
$('againCmp').addEventListener('click', () => { vid2.pause(); S.prev = S.isSample ? null : S.results.map(R => R.summary); S.compareNext = !S.isSample; $('file').value = ''; show('load'); toast('Film the same line the same way, then choose the new video.'); });
$('againNew').addEventListener('click', () => { vid2.pause(); S.compareNext = false; $('file').value = ''; show('load'); renderProgress(); });

/* ---------- Downloads ---------- */
let downloads = null;
const inClaude = () => !!(window.claude && window.claude.use);
// Inside Claude, files go through Claude's own download feature; on the public site, through the browser.
async function claudeDownloads() { if (!downloads && inClaude()) { try { downloads = await window.claude.use('downloads'); } catch (e) { downloads = null; } } return downloads; }
function setupDownloads() {
  for (const id of ['cardBtn', 'clipBtn', 'csvBtn']) $(id).classList.remove('hidden');
  $('shareMsg').textContent = '';
  claudeDownloads();
}
const MIME = {png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4', webm: 'video/webm', csv: 'text/csv', json: 'application/json', wav: 'audio/wav', m4a: 'audio/mp4', mp3: 'audio/mpeg', ogg: 'audio/ogg', opus: 'audio/ogg'};
async function saveFile(name, data, msg) {
  if (inClaude()) {
    const d = await claudeDownloads();
    if (!d) { msg.textContent = 'Saving files is not available in this view.'; return false; }
    try { await d.save({filename: name, data}); msg.textContent = 'Saved.'; return true; }
    catch (err) { msg.textContent = err && err.code === 'declined' ? 'Cancelled.' : 'Could not save the file here.'; return false; }
  }
  try {
    const type = MIME[(name.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
    const blob = data instanceof Blob ? data : new Blob([data], {type});
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    msg.textContent = 'Saved to your downloads.'; return true;
  } catch (e) { msg.textContent = 'Could not save the file here.'; return false; }
}
async function save(name, data) { return saveFile(name, data, $('shareMsg')); }
const selMove = () => { const R = S.results[S.sel]; return R.moves[S.selMove >= 0 ? S.selMove : R.moves.reduce((b, m, i) => (m.kind === 'flight' && (b < 0 || m.duration > R.moves[b].duration) ? i : b), -1)] || R.moves[0]; };
// Small HOPTICS wordmark in the corner of every exported video, so shares carry the name
function markOn(x, W, H) {
  const f = Math.max(14, Math.round(W / 40)); x.save(); x.font = `700 ${f}px "Chakra Petch", sans-serif`; x.textBaseline = 'bottom';
  const w1 = x.measureText('HOP').width, w2 = x.measureText('TICS').width, px = W - w1 - w2 - f * 0.8, py = H - f * 0.6;
  x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = f * 0.4; x.globalAlpha = 0.85;
  x.fillStyle = '#e9f0ff'; x.fillText('HOP', px, py); x.fillStyle = '#3ef2ff'; x.fillText('TICS', px + w1, py); x.restore();
}
async function makeCard() {
  const R = S.results[S.sel], m = selMove(), i = Math.round((m.a + m.b) / 2), look = lookNow();
  vid2.pause(); await seekTo(vid2, R.series[i].time);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.fillStyle = '#080b14'; x.fillRect(0, 0, 1080, 1350);
  const vh = 840, k = Math.min(1080 / vid2.videoWidth, vh / vid2.videoHeight), ox = (1080 - vid2.videoWidth * k) / 2, oy = (vh - vid2.videoHeight * k) / 2, s = vid2.videoWidth / S.W;
  x.drawImage(vid2, ox, oy, vid2.videoWidth * k, vid2.videoHeight * k);
  drawHudOn(x, 1080, vh, {k: k * s, to: (px, py) => [ox + px * s * k, oy + py * s * k]}, R, i, 1.6, false, look);
  x.fillStyle = '#e9f0ff'; x.font = '700 60px "Chakra Petch", sans-serif'; x.fillText('HOP', 60, 930); x.fillStyle = '#3ef2ff'; x.fillText('TICS', 60 + x.measureText('HOP').width, 930);
  x.fillStyle = KIND[m.kind]; x.font = '700 34px "Chakra Petch", sans-serif'; x.textAlign = 'right'; x.fillText(m.name.toUpperCase(), 1020, 925); x.textAlign = 'left';
  moveRows(m, R).slice(0, 6).forEach(([l, v, u], n) => { const cx = 60 + (n % 2) * 510, cy = 1010 + Math.floor(n / 2) * 100; x.fillStyle = '#9aa6c8'; x.font = '600 24px "Chakra Petch", sans-serif'; x.fillText(l.toUpperCase(), cx, cy); x.fillStyle = '#e9f0ff'; x.font = '700 40px "Chakra Petch", sans-serif'; x.fillText(`${v} ${u}`.slice(0, 26), cx, cy + 44); });
  x.fillStyle = '#9aa6c8'; x.font = '24px Barlow, sans-serif'; x.fillText(`${new Date().toLocaleDateString('sv-SE')} · estimates from video`, 60, 1320);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')); drawAll();
  return blob ? {blob, name: `hoptics-${m.name.replace(/\W+/g, '-').toLowerCase()}.png`} : null;
}
$('cardBtn').addEventListener('click', async () => { const c = await makeCard(); if (c) save(c.name, c.blob); else $('shareMsg').textContent = 'Could not create the card.'; });
// The whole line in one photo (photo.js, loaded the first time it is asked for)
let photoBusy = false, photoStop = false;
async function personMask(crop, lm) { // crop: 384 x 384 around the athlete; turned upright first, the way the model knows people
  if (!PW.worker) { PW.sample = PW.sample || crop; await loadPose(); }
  const n = crop.width, up = Math.atan2((lm[11][0] + lm[12][0] - lm[23][0] - lm[24][0]) / 2, -(lm[11][1] + lm[12][1] - lm[23][1] - lm[24][1]) / 2), rot = Math.abs(up) > 0.9 ? -up : 0;
  const turn = (src, a) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', {willReadFrequently: true}); x.translate(n / 2, n / 2); x.rotate(a); x.drawImage(src, -n / 2, -n / 2); return c; };
  const r = await PW.call(PW.worker, await createImageBitmap(rot ? turn(crop, rot) : crop), true, true); if (!r || !r.mask) return null;
  const {w, h, d} = r.mask; if (!rot && w === n && h === n) return d;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); for (let i = 0; i < d.length; i++) im.data[i * 4 + 3] = d[i] * 255; x.putImageData(im, 0, 0);
  const s = document.createElement('canvas'); s.width = s.height = n; s.getContext('2d').drawImage(c, 0, 0, n, n);
  const q = turn(s, -rot).getContext('2d').getImageData(0, 0, n, n).data, out = new Float32Array(n * n); for (let i = 0; i < out.length; i++) out[i] = q[i * 4 + 3] / 255; return out;
}
async function makePhoto() {
  const b = $('photoBtn'), msg = $('shareMsg'); if (photoBusy) { photoStop = true; b.textContent = 'Stopping…'; return; }
  const R = S.results[S.sel], m = R.moves.filter(z => z.kind === 'flight').sort((p, q) => q.duration - p.duration)[0] || null; // always the whole line
  photoBusy = true; photoStop = false; const label = b.textContent; b.textContent = 'Stop';
  try {
    vid2.pause(); if (!self.AirPhoto) await loadScript('photo.js');
    AirVideo.awake(true);
    const p = await AirPhoto.make({R, m, W: S.W, H: S.H, frame: i => frameCanvas(R.tracked[i].index), mask: personMask, onStep: t => { msg.textContent = t; }, cancelled: () => photoStop, brand: markOn});
    const blob = await new Promise(r => p.canvas.toBlob(r, 'image/jpeg', 0.92)); p.canvas.width = 1; if (!blob) throw new Error('not enough memory');
    msg.textContent = '';
    previewVideo(blob, `hoptics-line-photo.jpg`, p.spread ? `${p.count} moments of your jump, side by side: there was not enough room to show them where they happened.` : `Your line in ${p.count} moments, each where it happened${p.panorama ? ', on a panorama put together from your moving video' : ''}.`);
  } catch (e) { msg.textContent = e.message === 'cancelled' ? '' : 'Could not make the photo: ' + (e.message || e); }
  finally { AirVideo.awake(false); photoBusy = false; b.textContent = label; }
}
$('photoBtn').addEventListener('click', makePhoto);
// Lucky imaging, as astronomers do it: look at every moment in the air and keep the sharpest, most stretched-out one.
// Pressing the button again gives the next best.
let coverBusy = false;
async function coverPhoto() {
  if (coverBusy) return; const R = S.results[S.sel], b = $('coverBtn'), msg = $('shareMsg'), was = b.textContent; coverBusy = true; b.disabled = true; vid2.pause();
  try {
    if (!R._cover) {
      const cand = [], fl = R.moves.filter(m => m.kind === 'flight' && good(m) && m.duration >= 0.15), rg = fl.length ? fl.map(m => [m.a, m.b]) : [[0, R.series.length - 1]];
      for (const [a, z] of rg) for (let i = a; i <= z; i++) { const F = R.tracked[i]; if (!F || !F.ok || !F.lm || R.series[i].est) continue; const L = F.lm, T = Math.max(4, Math.hypot((L[11][0] + L[12][0] - L[23][0] - L[24][0]) / 2, (L[11][1] + L[12][1] - L[23][1] - L[24][1]) / 2)), xs = L.map(p => p[0]), ys = L.map(p => p[1]), bx = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; if (bx[0] < 2 || bx[1] < 2 || bx[2] > S.W - 2 || bx[3] > S.H - 2) continue; let far = 0; const E = [15, 16, 27, 28]; for (const p of E) for (const q of E) far += Math.hypot(L[p][0] - L[q][0], L[p][1] - L[q][1]) / 2; const u = fl.length ? (i - a) / Math.max(1, z - a) : 0.5; cand.push({i, idx: F.index, bx, form: Math.min(9, far / 6 / T) * (0.75 + 0.5 * Math.sin(Math.PI * u))}); }
      if (!cand.length) throw new Error('you are never fully in the picture in the air'); cand.sort((p, q) => q.form - p.form); const pick = []; for (const c of cand) if (pick.length < 18 && !pick.some(q => Math.abs(q.i - c.i) < R.fs * 0.04)) pick.push(c);
      const c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently: true}); c.width = 160; c.height = 240;
      for (let k = 0; k < pick.length; k++) { msg.textContent = `Looking for the best frame… ${Math.round(k / pick.length * 100)}%`; const p = pick[k], f = await frameCanvas(p.idx), [x0, y0, x1, y1] = p.bx, w = Math.max(40, x1 - x0), h = Math.max(60, y1 - y0); x.drawImage(f, x0, y0, w, h, 0, 0, 160, 240); f.width = 1; const d = x.getImageData(0, 0, 160, 240).data, g = j => d[j * 4] * 0.3 + d[j * 4 + 1] * 0.59 + d[j * 4 + 2] * 0.11; let e = 0; for (let yy = 1; yy < 239; yy++) for (let xx = 1; xx < 159; xx++) { const j = yy * 160 + xx; e += Math.abs(4 * g(j) - g(j - 1) - g(j + 1) - g(j - 160) - g(j + 160)); } p.sharp = e; }
      const mx = Math.max(...pick.map(p => p.sharp)), fm = Math.max(...pick.map(p => p.form)); for (const p of pick) p.score = Math.pow(p.sharp / mx, 0.8) * (p.form / fm); R._cover = pick.sort((p, q) => q.score - p.score).slice(0, 8); R._coverK = 0;
    }
    const n = R._cover.length, k = R._coverK++ % n, p = R._cover[k]; let f = await frameCanvas(p.idx); // cropped around you, 4:5, with air above and below
    { const [x0, y0, x1, y1] = p.bx, ch = Math.min(S.H, Math.max((y1 - y0) * 2.1, (x1 - x0) * 1.25 * 1.7, Math.min(S.H, 900))), cw = Math.min(S.W, ch * 0.8), hh = Math.min(S.H, cw / 0.8), cx = Math.max(0, Math.min(S.W - cw, (x0 + x1) / 2 - cw / 2)), cy = Math.max(0, Math.min(S.H - hh, (y0 + y1) / 2 - hh * 0.48)), up = Math.min(2, Math.max(1, 1080 / cw)), g = document.createElement('canvas'); g.width = Math.round(cw * up); g.height = Math.round(hh * up); const gx = g.getContext('2d'); gx.imageSmoothingQuality = 'high'; gx.drawImage(f, cx, cy, cw, hh, 0, 0, g.width, g.height); f.width = 1; f = g; }
    markOn(f.getContext('2d'), f.width, f.height); const blob = await new Promise(r => f.toBlob(r, 'image/jpeg', 0.94)); f.width = 1; if (!blob) throw new Error('not enough memory'); msg.textContent = '';
    previewVideo(blob, `hoptics-cover${k ? '-' + (k + 1) : ''}.jpg`, k ? `Number ${k + 1} of the ${n} best frames.` : `The sharpest, most stretched-out moment in your clip.${n > 1 ? ' Press Cover photo again for the next best.' : ''}`);
  } catch (e) { msg.textContent = 'Could not make the cover photo: ' + (e.message || e); } finally { coverBusy = false; b.disabled = false; b.textContent = was; }
}
$('coverBtn').addEventListener('click', coverPhoto);
// Witness protection (witness.js): a side feature, downloaded only when it is used
let hideOn = false, hideStop = false;
$('hideBtn').addEventListener('click', () => $('hideBox').classList.toggle('hidden'));
$('hideGo').addEventListener('click', async () => {
  const b = $('hideGo'), msg = $('hideMsg'), R = S.results[S.sel]; if (hideOn) { hideStop = true; b.textContent = 'Stopping…'; return; } if (!$('hideOthers').checked && !$('hideMe').checked) { msg.textContent = 'Pick at least one.'; return; }
  if (!oneVideo()) return; hideOn = true; hideStop = false; b.textContent = 'Stop'; vid2.pause(); AirVideo.awake(true);
  try { if (!self.HopWitness) await loadScript('witness.js'); const v = await HopWitness.make({S, PW, loadPose, renderJumpVideo}, R, {others: $('hideOthers').checked, me: $('hideMe').checked, say: t => { msg.textContent = t; }, stop: () => hideStop}); msg.textContent = ''; previewVideo(v.blob, `hoptics-hidden-faces.${v.ext}`, `${$('hideOthers').checked ? (v.count ? 'The faces found around you are covered. ' : 'Nobody else was found. ') : ''}Watch it all the way through before you share it: someone far away, half hidden or turned away can be missed.`); }
  catch (e) { msg.textContent = e.message === 'cancelled' ? '' : 'Could not make the video: ' + (e.message || e); } finally { AirVideo.awake(false); S.making = false; hideOn = false; b.textContent = 'Make the video'; }
});
/* ---------- 3D lab (lab.js, stage3d.js, moves.js and three.js: loaded the first time it is opened) ---------- */
let labP = null;
function labReady() { return labP || (labP = (async () => { await jumpReady(); for (const f of ['lib/three.min.js', 'stage3d.js', 'moves.js', 'lab.js']) await loadScript(f); })().catch(e => { labP = null; throw e; })); }
async function openLab(o, btn) {
  const was = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = 'Opening…'; }
  try { vid2.pause(); await labReady(); await HopLab.open({...core, S, dispPose, surfacesOf, good, goHome}, o); } catch (e) { toast('The 3D lab could not open: ' + (e.message || e)); } finally { if (btn) { btn.disabled = false; btn.textContent = was; } }
}
$('labBtn').addEventListener('click', () => openLab({mode: 'make'})); $('view3d').addEventListener('click', e => openLab({R: S.results[S.sel], mode: 'view'}, e.currentTarget)); $('change3d').addEventListener('click', e => openLab({R: S.results[S.sel], mode: 'make'}, e.currentTarget));
async function shareCard() {
  const btn = $('heroShare'); if (btn) btn.disabled = true;
  try {
    const c = await makeCard(); if (!c) { toast('Could not create the share card.'); return; }
    const file = typeof File === 'function' ? new File([c.blob], c.name, {type: 'image/png'}) : null;
    if (file && navigator.canShare && navigator.canShare({files: [file]})) {
      try { await navigator.share({files: [file], title: 'Hoptics', text: 'My jump, measured with Hoptics'}); return; }
      catch (e) { if (e && e.name === 'AbortError') return; } // closed the share sheet; otherwise fall back to saving
    }
    toast((await save(c.name, c.blob)) ? 'Share card saved. Post it anywhere.' : $('shareMsg').textContent);
  } finally { if (btn) btn.disabled = false; }
}
$('clipBtn').addEventListener('click', async () => {
  const R = S.results[S.sel], m = selMove(), a = R.series, msg = $('shareMsg'), look = lookNow(); if (!oneVideo()) return; $('clipBtn').disabled = true; vid2.pause();
  try {
    const v = await renderJumpVideo(R, null, null, t => { msg.textContent = t.replace('Making the video', 'Making the slow-mo clip'); }, null, {look, slow: 4, t0: Math.max(a[0].time, a[m.a].time - 0.5), t1: Math.min(a[a.length - 1].time, a[m.b].time + 0.6)}); msg.textContent = '';
    previewVideo(v.blob, `hoptics-${(m.mine || m.name).replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}-slowmo.${v.ext}`, 'Slow motion, a quarter of real speed.');
  } catch (e) { msg.textContent = 'Could not make the clip: ' + (e.message || e); } finally { S.making = false; $('clipBtn').disabled = false; }
});
$('csvBtn').addEventListener('click', () => {
  const rows = [['clip', 'time_s', 'phase', 'move', 'estimated', 'com_x_m', 'com_y_m', 'com_z_m', 'vel_x', 'vel_y', 'vel_z', 'speed_mps', 'contact_force_bw', 'power_w_per_kg', 'flip_dps', 'twist_dps', 'side_dps', 'tuck', 'g_head', 'g_feet', 'l_foot_mps', 'r_foot_mps', 'l_hand_mps', 'r_hand_mps', 'contacts']];
  for (const R of S.results) R.series.forEach((s, i) => { const mv = R.moves.find(m => i >= m.a && i <= m.b); rows.push([R.clipNo, s.time.toFixed(4), s.phase, mv ? mv.name : '', s.est ? 1 : 0, ...s.com.map(v => v.toFixed(3)), ...s.vel.map(v => v.toFixed(3)), s.speed.toFixed(3), s.forceS.toFixed(3), s.power.toFixed(2), deg(s.flip).toFixed(1), deg(s.twist).toFixed(1), deg(s.side).toFixed(1), s.tuck.toFixed(3), s.gHead.toFixed(2), s.gFeet.toFixed(2), s.limbs.lFoot.toFixed(2), s.limbs.rFoot.toFixed(2), s.limbs.lHand.toFixed(2), s.limbs.rHand.toFixed(2), s.contacts.join(' ')]); });
  save(`hoptics-line-${new Date().toLocaleDateString('sv-SE')}.csv`, rows.map(r => r.join(',')).join('\n'));
});

const ro = new ResizeObserver(() => { if (!$('res').classList.contains('hidden')) sizeRes(); });
ro.observe(document.body);

$('rcForm').addEventListener('submit', e => e.preventDefault());

/* ---------- Jumps or Lifts: two packs in one app (Henrik Wallin, Marcus Holm, Nora Sjöberg) ----------
   The Lift pack (lift.js) is only downloaded when someone picks Lifts. It borrows the app's video reader, pose
   model, storage and saving through this small set of shared parts. */
const core = {store, show, stepIn, esc, fmt, toast, saveFile, inClaude, markOn, brandOn, brandTop, previewVideo, logo, hudTop: 0, probeVideo, loadPose, detect, PW, AirVideo, jumpReady, BADGES, WHY_OK,
  // lifting badges, proofs, battles and ratings go through the same store and checks as the jump ones
  award(ids) { const d = store.get(), had = new Set(Object.keys(d.badges || {})); for (const id of ids) if (BADGES.some(B => B.id === id)) award(d, id); store.set(d); return BADGES.filter(B => ids.includes(B.id) && !had.has(B.id) && (d.badges || {})[B.id]); }, // returns only the new ones
  saveProof(k, v, p) { if (!LIFT_BM[k] || !Number.isFinite(v)) return; const d = store.get(); d.proofs = d.proofs || {}; if (!d.proofs[k] || v >= d.proofs[k].v) d.proofs[k] = {v, p}; store.set(d); },
  battle(k) { BT.f = 'd'; BT.sel = LIFT_BM[k] && Number.isFinite(myBest(k)) ? [k] : []; $('battleBtn').click(); },
  rate(s, why) { const d = store.get(), list = Array.isArray(d.ratings) ? d.ratings : []; list.push({d: new Date().toISOString().slice(0, 10), s, why: WHY_OK.includes(why) ? why : null, sport: 'lifting', sample: false}); d.ratings = list.slice(-100); store.set(d); },
  setSample(c) { if (PW.sample) return; const side = Math.min(c.width, c.height), sm = new OffscreenCanvas(384, 384); sm.getContext('2d').drawImage(c, (c.width - side) / 2, (c.height - side) / 2, side, side, 0, 0, 384, 384); PW.sample = sm; }};
let liftReady = null;
function loadLift() {
  if (!liftReady) liftReady = AirVideo.loadScript('lift.js').then(() => { if (!self.HopLift) throw new Error('lift.js did not start'); HopLift.mount(core); })
    .catch(e => { liftReady = null; throw new Error(/load/i.test(e.message) ? 'A file of the app did not load or failed its safety check. Reload the page.' : e.message); });
  return liftReady;
}
const mode = () => store.get().mode === 'lift' ? 'lift' : 'jump';
const TAGS = {jump: 'See the physics of every jump: parkour, tricking, trampoline, climbing.', lift: 'See the physics of every rep: squat, bench press, deadlift, snatch, clean & jerk.'};
function syncMode() {
  const m = mode(), other = m === 'lift' ? 'jumps and climbing' : 'lifting';
  for (const b of document.querySelectorAll('button[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === m);
  $('tagLine').textContent = TAGS[m]; $('menuMode').textContent = `Switch to ${other}`; $('footMode').textContent = `Switch to ${other}`;
  document.body.dataset.mode = m;
}
async function goHome() {
  try { vid2.pause(); } catch (e) {}
  if (mode() === 'lift') { show('lift'); try { await loadLift(); HopLift.home(); } catch (e) { $('lift').innerHTML = `<p class="err" role="alert">Lifting could not start: ${esc(e.message)}</p>`; } }
  else { $('file').value = ''; show('load'); }
}
function setMode(m) { const d = store.get(); d.mode = m === 'lift' ? 'lift' : 'jump'; store.set(d); syncMode(); goHome(); }
for (const b of document.querySelectorAll('button[data-mode]')) b.addEventListener('click', () => { if (b.dataset.mode !== mode() || $(mode() === 'lift' ? 'lift' : 'load').classList.contains('hidden')) setMode(b.dataset.mode); });
$('footMode').addEventListener('click', () => setMode(mode() === 'lift' ? 'jump' : 'lift'));
$('modePick').addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (!b) return; $('modePick').classList.add('hidden'); setMode(b.dataset.pick); });
syncMode();
if (!store.get().mode && !START_LINK) { $('modePick').classList.remove('hidden'); setTimeout(() => { const b = $('modePick').querySelector('button'); if (b) b.focus(); }, 50); }
else if (mode() === 'lift' && !START_LINK) goHome();
// jump code: right away for jump users (and battle links), in the background for lifters
if (mode() === 'lift' && !START_LINK) setTimeout(() => jumpReady().catch(() => {}), 2500); else jumpReady().catch(() => {});
window.__hopticsReady = true; // hot.js checks this to catch a main script that never ran
// Offline support on the public site; service workers are blocked inside Claude, so it is not tried there
if ('serviceWorker' in navigator && !inClaude() && (location.protocol === 'https:' || location.hostname === 'localhost')) addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
