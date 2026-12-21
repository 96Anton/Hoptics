// Runs MoViNet-A0 (Kinetics-600, 600 everyday actions) off the main thread, so the page stays smooth.
// Security: no network access except the app's own files, and those only if they match the fingerprints the page sent.
{
  const own = u => { try { return new URL(u, self.location.href).origin === self.location.origin; } catch (e) { return false; } };
  const rel = u => { try { const x = new URL(u, self.location.href), b = new URL('.', self.location.href); return x.href.startsWith(b.href) ? x.href.slice(b.href.length) : ''; } catch (e) { return ''; } };
  const f0 = self.fetch.bind(self);
  self.fetch = (u, o) => {
    const url = typeof u === 'string' ? u : u.url; if (!own(url)) return Promise.reject(new Error('blocked: off-device request'));
    const h = self.__sri && self.__sri[rel(url)];
    return h ? f0(url, {...(o || {}), integrity: h}).catch(() => { throw new Error('safety check failed: ' + rel(url)); }) : f0(u, o);
  };
  const open0 = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u, ...r) { if (!own(u)) throw new Error('blocked: off-device request'); return open0.call(this, m, u, ...r); };
}
importScripts('ort/ort.wasm.min.js'); // fingerprint checked by the page before this worker starts
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = {mjs: new URL('ort/ort-wasm-simd-threaded.js', self.location.href).href, wasm: new URL('ort/ort-wasm-simd-threaded.wasm', self.location.href).href};
let session = null;
onmessage = async e => {
  const {id, type, data} = e.data;
  if (type === 'sri') { self.__sri = data; return; }
  try {
    if (!session) {
      importScripts('movinet_a0.js'); // the model, packed as base64 text
      const s = atob(self.MOVINET_A0_B64), bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
      self.MOVINET_A0_B64 = null;
      session = await ort.InferenceSession.create(bytes, {executionProviders: ['wasm']});
    }
    if (type === 'load') { postMessage({id, ok: true}); return; }
    const r = await session.run({video: new ort.Tensor('float32', data, [1, 3, 16, 172, 172])});
    postMessage({id, ok: true, logits: r.logits.data});
  } catch (err) {
    postMessage({id, ok: false, error: String((err && err.message) || err)});
  }
};
