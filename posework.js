// Pose detection in a background thread (classic worker): MediaPipe Pose Landmarker (Tasks API) on GPU or CPU.
// Messages in:  {type:'init', base, level, delegate, sri}  {type:'detect', id, bitmap}
// Messages out: {type:'ready', delegate, ms} {type:'result', id, lm, w} {type:'error', id?, message}
// Privacy: nothing leaves the device. The MediaPipe library can send usage logs to Google; all network access from
// this thread is limited to the app's own files (model and runtime).
{
  const own = u => { try { return new URL(u, self.location.href).origin === self.location.origin; } catch (e) { return false; } };
  const f0 = self.fetch.bind(self);
  // Integrity: every own file fetched here (runtime, model) must match the fingerprint the page sent, or it is refused.
  const pathOf = self.__pathOf = u => { try { const x = new URL(u, self.location.href); return x.pathname.split('/').slice(-2).join('/'); } catch (e) { return ''; } };
  self.fetch = (u, o) => {
    const url = typeof u === 'string' ? u : u.url;
    if (!own(url)) return Promise.reject(new Error('blocked: off-device request'));
    const h = self.__sri && self.__sri[pathOf(url)];
    return h ? f0(url, {...(o || {}), integrity: h}).catch(() => { throw new Error('safety check failed: ' + pathOf(url)); }) : f0(u, o);
  };
  const open0 = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u, ...rest) { if (!own(u)) throw new Error('blocked: off-device request'); return open0.call(this, m, u, ...rest); };
}
importScripts('mpt/vision_bundle.js'); // MediaPipe Tasks Vision (IIFE build, Apache-2.0)
const {FilesetResolver, PoseLandmarker} = self.Vision;

// IMAGE mode on every call: the app's own crop already follows the athlete, and the library's video-mode smoothing
// works in crop coordinates, which would drag planted feet along whenever the crop moves.
let landmarker = null, masks = false, many = 1;

// On the public site the model is a plain binary file (pose_full.bin / pose_heavy.bin, a third smaller, made by the
// release build and fingerprinted like every file). Inside Claude the host does not serve such files, so the model
// comes as JS files holding base64, as before.
async function modelBytes(base, level) {
  const bin1 = base + '/pose_' + (level === 2 ? 'heavy' : 'full') + '.bin';
  if (self.__sri && self.__sri[self.__pathOf(bin1)]) { const r = await fetch(bin1); if (r.ok) return new Uint8Array(await r.arrayBuffer()); }
  const parts = level === 2 ? ['model_heavy_1.js', 'model_heavy_2.js'] : ['model_full_1.js'];
  let b64 = '';
  for (const p of parts) { const r = await fetch(base + '/' + p); if (!r.ok) throw new Error('model file missing: ' + p); const t = await r.text(); const m = t.match(/'([A-Za-z0-9+/=]+)'/); if (!m) throw new Error('model file damaged: ' + p); b64 += m[1]; }
  const bin = atob(b64), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

self.onmessage = async e => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      self.__sri = m.sri || null;
      // The model reads pictures through the graphics chip, also when it calculates on the processor. iPhones before iOS 17 do not
      // allow that in a background thread: the model then finds nobody, without saying why.
      { let g = null; try { g = new OffscreenCanvas(1, 1).getContext('webgl2'); } catch (e) {} if (!g) throw new Error('no graphics in background'); const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
      const t0 = performance.now();
      const fs = await FilesetResolver.forVisionTasks(m.base);
      const buf = await modelBytes(m.base, m.level);
      const opt = mode => ({baseOptions: {modelAssetBuffer: buf, delegate: m.delegate}, runningMode: mode, numPoses: 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5});
      landmarker = await PoseLandmarker.createFromOptions(fs, opt('IMAGE'));
      self.postMessage({type: 'ready', delegate: m.delegate, ms: performance.now() - t0});
    } else if (m.type === 'detect') {
      // the model can also tell which pixels are the person: only switched on for the photo of the whole jump
      if (!!m.mask !== masks) { await landmarker.setOptions({outputSegmentationMasks: !!m.mask}); masks = !!m.mask; }
      const want = m.many || 1; if (want !== many) { await landmarker.setOptions({numPoses: want}); many = want; } // several people: only for hiding faces
      const r = landmarker.detect(m.bitmap);
      m.bitmap.close();
      const lm = r.landmarks && r.landmarks[0], w = r.worldLandmarks && r.worldLandmarks[0];
      let mask = null; if (r.segmentationMasks) { if (r.segmentationMasks[0]) { const q = r.segmentationMasks[0]; mask = {w: q.width, h: q.height, d: Float32Array.from(q.getAsFloat32Array())}; } r.segmentationMasks.forEach(q => q.close()); }
      self.postMessage({type: 'result', id: m.id, mask, all: want > 1 ? (r.landmarks || []).map(L => L.map(q => [q.x, q.y, q.visibility ?? 0])) : undefined, lm: lm ? lm.map(q => [q.x, q.y, q.visibility ?? 0]) : null, w: w ? w.map(q => [q.x, q.y, q.z]) : null});
    }
  } catch (err) {
    self.postMessage({type: 'error', id: m.id, message: String(err && err.message || err)});
  }
};
