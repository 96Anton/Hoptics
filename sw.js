// Hoptics offline support (service worker). Not used inside Claude, where service workers are blocked.
// Only the app's own files are handled; nothing is sent anywhere.
// - Files fetched with a fingerprint (all program files and models): kept under their fingerprint and served from the
//   phone after the first download. A changed file has a new fingerprint, so an old copy can never be served for it.
// - Files without one (the page, icons, fonts, videos): fresh from the network when online, the saved copy offline.
const FILES = 'hoptics-files-v1', PAGES = 'hoptics-pages-v1';
const SHELL = ['./', 'index.html', 'hot.js', 'manifest.webmanifest', 'icon.svg', 'logo.svg', 'icon-192.png', 'icon-512.png', 'demo-poster.jpg', 'demo.mp4', 'build.jpg',
  'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2', 'fonts/barlow-latin-600-normal.woff2',
  'fonts/chakra-petch-latin-500-normal.woff2', 'fonts/chakra-petch-latin-600-normal.woff2', 'fonts/chakra-petch-latin-700-normal.woff2', 'LICENSES.txt'];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(PAGES).then(c => c.addAll(SHELL)).catch(() => {})); });
// Files the app no longer uses (the video AI, 28 MB, removed Dec 2026) are taken off the phone
const GONE = /\/(movinet[^/]*|ort\/[^?]*)(\?|$)/;
const sweep = async () => { const c = await caches.open(FILES); for (const k of await c.keys()) if (GONE.test(k.url)) await c.delete(k); };
self.addEventListener('activate', e => { e.waitUntil(sweep().catch(() => {}).then(() => caches.keys()).then(ks => Promise.all(ks.filter(k => k.startsWith('hoptics-') && k !== FILES && k !== PAGES).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

const base = u => u.split('#')[0].replace(/[?&]__sri=[^&]*$/, '');
const keyFor = r => { const u = base(r.url); return u + (u.includes('?') ? '&' : '?') + '__sri=' + encodeURIComponent(r.integrity); }; // one entry per file version

async function fingerprinted(req) {
  const c = await caches.open(FILES), key = keyFor(req);
  const hit = await c.match(key);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === 'basic') {
    const plain = u => base(u).split('?')[0], path = plain(req.url);
    for (const k of await c.keys()) if (plain(k.url) === path && k.url !== key) c.delete(k); // drop older versions
    await c.put(key, res.clone());
  }
  return res;
}

async function fresh(req) {
  const c = await caches.open(PAGES);
  try {
    // the page itself is always checked with the server, so it is never an old page beside new files
    const res = await fetch(req.mode === 'navigate' ? new Request(req.url, {cache: 'no-cache', redirect: 'manual', credentials: 'same-origin'}) : req);
    if (res.ok && res.type === 'basic' && res.status === 200) c.put(req.mode === 'navigate' ? 'index.html' : req, res.clone());
    return res;
  } catch (err) {
    const hit = await c.match(req.mode === 'navigate' ? 'index.html' : req, {ignoreSearch: true});
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin || r.headers.has('range')) return;
  e.respondWith(r.integrity ? fingerprinted(r) : fresh(r));
});
