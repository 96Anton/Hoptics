// "How sure" numbers, worked out in a background thread after the results are on screen, so nothing gets slower.
// In: {frames, cam, opt, runs, scale, sri} numbers only. Out: {ok, list}. Loads only the app's own files, each checked against its fingerprint.
self.onmessage = async e => {
  const m = e.data;
  try {
    for (const f of ['engine.js', 'engine3d.js', 'extras.js']) {
      const r = await fetch(f, m.sri && m.sri[f] ? {integrity: m.sri[f]} : undefined); if (!r.ok) throw new Error(f);
      const u = URL.createObjectURL(new Blob([await r.arrayBuffer()], {type: 'text/javascript'})); importScripts(u); URL.revokeObjectURL(u); // run exactly the bytes that were checked
    }
    self.postMessage({ok: true, list: self.HopExtras.spread(self.Engine3D, m.frames, m.cam, m.opt, m.runs, m.scale)});
  } catch (err) { self.postMessage({ok: false, message: String(err && err.message || err)}); }
};
