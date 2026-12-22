// Video pipeline: MP4/MOV/WebM demux and decoding (Mediabunny + WebCodecs),
// and a quick scan pass (thumbnails for cut detection, motion and backgrounds).
(function (root) {
  'use strict';
  // On the public site the page's own scripts carry ?v=<fingerprint>, so after a release a browser never pairs the new page
  // with its saved copy of an old file (the safety check would refuse the mix). Files loaded later get the same mark.
  const marked = !!document.querySelector('script[src*="?v="]');
  const versioned = (src, h) => marked && h ? src + '?v=' + h.slice(7, 19).replace(/[^A-Za-z0-9]/g, '') : src;
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); const h = self.__SRI && self.__SRI[src]; s.src = versioned(src, h); if (h) s.integrity = h; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });

  // Video source on Mediabunny (MP4/MOV/WebM/MKV demuxing + WebCodecs decoding, rotation handled).
  const call = async (obj, fn, prop) => (typeof obj[fn] === 'function' ? obj[fn]() : obj[prop]);
  const FRAME_STALL_MS = 15000; // no frame for this long = the decoder has stalled
  const END_STALL_MS = 3000; // at the very end of a range, wait only this long for frames a decoder may be holding back
  class VideoSource {
    static async open(file) {
      if (!self.Mediabunny) await loadScript('lib/mediabunny.min.js');
      const {Input, BlobSource, ALL_FORMATS, EncodedPacketSink} = Mediabunny;
      const input = new Input({source: new BlobSource(file), formats: ALL_FORMATS});
      let track;
      try { track = await input.getPrimaryVideoTrack(); } catch (e) { throw new Error('This file could not be read as a video (' + (e.message || e) + ').'); }
      if (!track) throw new Error('No video track found in this file.');
      // Presentation timestamps of every frame (metadata only, no decoding)
      const ts = [];
      for await (const p of new EncodedPacketSink(track).packets(undefined, undefined, {metadataOnly: true})) ts.push([p.timestamp, p.duration]);
      if (!ts.length) throw new Error('This video has no frames.');
      ts.sort((x, y) => x[0] - y[0]);
      const pres = ts.map(([t, d], pi) => ({ts: Math.round(t * 1e6), dur: Math.round(d * 1e6), pi}));
      const last = pres[pres.length - 1];
      const src = new VideoSource();
      Object.assign(src, {file, input, track, pres,
        codec: (await track.getCodecParameterString()) || String(await call(track, 'getCodec', 'codec')),
        width: await call(track, 'getDisplayWidth', 'displayWidth'), height: await call(track, 'getDisplayHeight', 'displayHeight'),
        rotation: await call(track, 'getRotation', 'rotation'),
        fps: pres.length / ((last.ts + last.dur - pres[0].ts) / 1e6),
        duration: (last.ts + last.dur - pres[0].ts) / 1e6, t0: pres[0].ts});
      return src;
    }
    async supported() { try { return !!self.VideoDecoder && await this.track.canDecode(); } catch (e) { return false; } }
    indexAt(us) { const a = this.pres; let lo = 0, hi = a.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].ts < us) lo = m + 1; else hi = m; } return lo > 0 && Math.abs(a[lo - 1].ts - us) < Math.abs(a[lo].ts - us) ? lo - 1 : lo; }
    // Decode frames p0..p1 (presentation order). Yields {frame, index, time}; the caller must close each frame.
    // Stops as soon as the last wanted frame is out: some decoders (often hardware ones, at the end of a stream)
    // never report that they are finished, and waiting for that froze the analysis on its last frame. A watchdog
    // also ends the read if the decoder goes quiet: near the end the frames already read are used, earlier on the
    // read fails with a clear message instead of hanging. opts.onSlow(seconds) is called while the decoder is slow,
    // so the screen can say what is happening instead of looking frozen.
    async *frames(p0 = 0, p1 = this.pres.length - 1, opts = {}) {
      const sink = new Mediabunny.VideoSampleSink(this.track);
      const start = this.pres[p0].ts / 1e6, end = p1 + 1 < this.pres.length ? this.pres[p1 + 1].ts / 1e6 : Infinity;
      const it = sink.samples(start, end)[Symbol.asyncIterator]();
      const quit = () => { try { const r = it.return && it.return(); if (r && r.catch) r.catch(() => {}); } catch (e) {} };
      let last = p0 - 1;
      // Some decoders hold back the last few frames of a range until they are told the stream has ended. Up to half a
      // second missing at the end of a clip is accepted (the tracker fills the end from what it has).
      const endSlack = Math.max(3, Math.round((this.fps || 30) * 0.5));
      try {
        while (true) {
          let timer = 0, slow = 0;
          const t0 = Date.now();
          if (opts.onSlow) slow = setInterval(() => opts.onSlow(Math.round((Date.now() - t0) / 1000)), 3000);
          const next = await Promise.race([it.next(), new Promise(r => { timer = setTimeout(() => r({stall: true}), last >= p0 && last >= p1 - endSlack ? END_STALL_MS : FRAME_STALL_MS); })]);
          clearTimeout(timer); clearInterval(slow);
          if (next.stall) {
            if (last >= p0 && last >= p1 - endSlack) return; // only the very end is missing: carry on with what was read (never with nothing at all: a slow phone gets more time)
            throw new Error(`The video decoder stopped responding at ${((this.pres[Math.max(p0, last)].ts - this.t0) / 1e6).toFixed(2)} s. Try again, or export the video as H.264 MP4.`);
          }
          if (next.done) return;
          const s = next.value, index = this.indexAt(Math.round(s.timestamp * 1e6));
          if (index < p0 || index > p1) { s.close(); if (index > p1) return; continue; }
          last = Math.max(last, index);
          yield {frame: s, index, time: (this.pres[index].ts - this.t0) / 1e6};
          if (index >= p1) return; // got the last wanted frame: don't wait for the decoder to say it is done
        }
      } finally { quit(); }
    }
    // Loudness of the sound track between t0 and t1 (clip seconds), as dB per 10 ms. Null if there is no sound.
    async audioEnvelope(t0, t1) {
      let at; try { at = await this.input.getPrimaryAudioTrack(); } catch (e) { return null; }
      if (!at) return null;
      try { if (!(await at.canDecode())) return null; } catch (e) { return null; }
      const off = this.t0 / 1e6, rate = 100, n = Math.max(1, Math.ceil((t1 - t0) * rate)), sum = new Float64Array(n), cnt = new Uint32Array(n);
      const sink = new Mediabunny.AudioBufferSink(at);
      for await (const {buffer, timestamp} of sink.buffers(Math.max(0, t0 + off), t1 + off)) {
        const sr = buffer.sampleRate, ch = Math.min(2, buffer.numberOfChannels), data = [];
        for (let c = 0; c < ch; c++) data.push(buffer.getChannelData(c));
        for (let i = 0; i < buffer.length; i++) {
          const t = timestamp - off + i / sr, k = Math.floor((t - t0) * rate); if (k < 0 || k >= n) continue;
          let v = 0; for (let c = 0; c < ch; c++) v += data[c][i]; v /= ch; sum[k] += v * v; cnt[k]++;
        }
      }
      const db = Array.from(sum, (s, k) => cnt[k] ? 10 * Math.log10(s / cnt[k] + 1e-12) : NaN);
      return {t0, rate, db};
    }
    // Draw a decoded frame upright onto ctx at (0,0,W,H) (rotation metadata applied by Mediabunny).
    draw(ctx, frame, W, H, x = 0, y = 0) { frame.draw(ctx, x, y, W, H); }
  }

  // Pipelining: keep decoding up to `depth` frames ahead while the caller works on the current one.
  async function* prefetch(gen, depth = 3) {
    const q = []; let done = false, err = null, stop = false, wake = null, space = null;
    const poke = () => { if (wake) { const w = wake; wake = null; w(); } };
    (async () => {
      try {
        for await (const x of gen) {
          if (stop) { x.frame.close(); break; }
          q.push(x); poke();
          while (q.length >= depth && !stop) await new Promise(r => { space = r; });
          if (stop) break;
        }
      } catch (e) { err = e; }
      done = true; poke();
    })();
    try {
      while (true) {
        if (q.length) { const x = q.shift(); if (space) { const f = space; space = null; f(); } yield x; continue; }
        if (err) throw err;
        if (done) return;
        await new Promise(r => { wake = r; });
      }
    } finally {
      stop = true; if (space) { const f = space; space = null; f(); }
      while (q.length) q.shift().frame.close();
    }
  }

  // Scan pass: tiny grey thumbnails of every frame (cuts, motion) and small colour frames for backgrounds.
  async function scan(src, onProgress) {
    const TW = 72, TH = Math.round(72 * src.height / src.width);
    const c = document.createElement('canvas'); c.width = TW; c.height = TH; const x = c.getContext('2d', {willReadFrequently: true});
    const BW = 270, BH = Math.round(270 * src.height / src.width);
    const cb = document.createElement('canvas'); cb.width = BW; cb.height = BH; const xb = cb.getContext('2d', {willReadFrequently: true});
    const thumbs = [], times = [], keep = [];
    const n = src.pres.length;
    // Small colour frames (172×172) about 5 per second for the filmstrip; at most ~600 kept for long videos
    const AS = 172, stripStride = Math.max(1, Math.round((src.fps || 30) / 5), Math.ceil(n / 600)), strip = [];
    const ca = document.createElement('canvas'); ca.width = AS; ca.height = AS; const xa = ca.getContext('2d', {willReadFrequently: true});
    // Speed: reading pixels back from the graphics chip stalls it, so frames are drawn into a sheet of 8×8 small
    // pictures and read back once per 64 frames instead of once per frame. Above 30 fps, motion is sampled at
    // half the frame rate (enough for cuts and idle detection; the tracker later reads every frame itself).
    const G = 8, AG = 4, sheet = document.createElement('canvas'); sheet.width = TW * G; sheet.height = TH * G;
    const xs = sheet.getContext('2d', {willReadFrequently: true}), aSheet = document.createElement('canvas'); aSheet.width = AS * AG; aSheet.height = AS * AG;
    const xas = aSheet.getContext('2d', {willReadFrequently: true});
    const step = (src.fps || 30) > 40 ? 2 : 1;
    let slots = [], aSlots = [], last = -1;
    const flush = () => {
      if (slots.length) { const d = xs.getImageData(0, 0, sheet.width, sheet.height).data;
        slots.forEach((idx, k) => { const ox = (k % G) * TW, oy = Math.floor(k / G) * TH, g = new Uint8Array(TW * TH);
          for (let y = 0; y < TH; y++) for (let x0 = 0; x0 < TW; x0++) { const o = ((oy + y) * sheet.width + ox + x0) * 4; g[y * TW + x0] = (d[o] * 77 + d[o + 1] * 150 + d[o + 2] * 29) >> 8; }
          thumbs[idx] = g; }); slots = []; }
      if (aSlots.length) { const d = xas.getImageData(0, 0, aSheet.width, aSheet.height).data;
        aSlots.forEach((idx, k) => { const ox = (k % AG) * AS, oy = Math.floor(k / AG) * AS, rgb = new Uint8Array(AS * AS * 3);
          for (let y = 0, j = 0; y < AS; y++) for (let x0 = 0; x0 < AS; x0++) { const o = ((oy + y) * aSheet.width + ox + x0) * 4; rgb[j++] = d[o]; rgb[j++] = d[o + 1]; rgb[j++] = d[o + 2]; }
          strip[idx] = rgb; }); aSlots = []; }
    };
    for await (const {frame, index, time} of src.frames()) {
      times[index] = time; last = index;
      if (index % step === 0) { const k = slots.length; src.draw(xs, frame, TW, TH, (k % G) * TW, Math.floor(k / G) * TH); slots.push(index); }
      if (index % 20 === 0) { src.draw(xb, frame, BW, BH); keep.push({index, data: xb.getImageData(0, 0, BW, BH)}); }
      if (index % stripStride === 0) { const k = aSlots.length; src.draw(xas, frame, AS, AS, (k % AG) * AS, Math.floor(k / AG) * AS); aSlots.push(index); }
      frame.close();
      if (slots.length === G * G || aSlots.length === AG * AG) flush();
      if (index % 10 === 0 && onProgress) onProgress(index / n);
    }
    flush();
    // frames that were not sampled borrow the previous sampled picture (no motion between them)
    for (let i = 0; i <= last; i++) if (!thumbs[i]) thumbs[i] = thumbs[i - 1] || thumbs[i + 1];
    // Cuts: big jump in frame difference compared with its neighbourhood
    // difference between sampled frames, shared by the frames in between (so every frame has a real value)
    const dif = (a, b) => { const g = thumbs[a], p = thumbs[b]; let s = 0; for (let k = 0; k < g.length; k++) s += Math.abs(g[k] - p[k]); return s / g.length / 255; };
    const diff = new Array(thumbs.length).fill(0);
    for (let i = step; i < thumbs.length; i += step) { const v = dif(i, i - step); for (let q = i - step + 1; q <= i; q++) diff[q] = v; }
    for (let i = thumbs.length - (thumbs.length - 1) % step; i < thumbs.length; i++) diff[i] = diff[i - 1] || 0;
    const cuts = [];
    for (let i = 1; i < n; i++) {
      const nb = diff.slice(Math.max(1, i - 15), i).concat(diff.slice(i + 1, i + 16)).sort((a, b) => a - b);
      const med = nb[nb.length >> 1] || 0;
      if (i % step === 0 && diff[i] > 0.08 && diff[i] > 5 * med + 0.03 && (!cuts.length || i - cuts[cuts.length - 1] > src.fps)) cuts.push(i);
    }
    // A cut can have a blended transition frame; skip frames until the picture is stable again.
    const starts = cuts.map(i => { let j = i; while (j + 1 < n && j - i < 6 && diff[j + 1] > 0.35 * diff[i]) j++; return {cut: i, start: j}; });
    const segs = [[0, starts.length ? starts[0].cut - 1 : n - 1]];
    starts.forEach((s, k) => segs.push([s.start, k + 1 < starts.length ? starts[k + 1].cut - 1 : n - 1]));
    const clips = segs.filter(([a, b]) => b - a >= 10).map(([a, b], k) => ({index: k, a, b, t0: times[a], t1: times[b]}));
    for (const cl of clips) {
      // median background of the clip at 270 px wide (removes the moving athlete)
      const fr = keep.filter(f => f.index >= cl.a && f.index <= cl.b).map(f => f.data.data);
      const out = new ImageData(BW, BH);
      if (fr.length) {
        const tmp = new Uint8Array(fr.length);
        for (let i = 0; i < out.data.length; i++) { for (let k = 0; k < fr.length; k++) tmp[k] = fr[k][i]; tmp.sort(); out.data[i] = tmp[tmp.length >> 1]; }
      }
      cl.background = out;
      // grey background thumbnail for motion
      const bg = new Uint8Array(TW * TH), tmp2 = [];
      const pick = []; for (let i = cl.a; i <= cl.b; i += Math.max(1, Math.floor((cl.b - cl.a) / 30))) pick.push(thumbs[i]);
      for (let k = 0; k < bg.length; k++) { tmp2.length = 0; for (const g of pick) tmp2.push(g[k]); tmp2.sort((p, q) => p - q); bg[k] = tmp2[tmp2.length >> 1]; }
      cl.bgThumb = bg;
    }
    return {thumbs, times, clips, TW, TH, diff, cuts, strip, stripStride};
  }

  // Moving regions in a frame (from the thumbnails), in full-frame pixels, largest first.
  function motionBlobs(thumb, bg, TW, TH, W, H) {
    const m = new Uint8Array(TW * TH);
    for (let i = 0; i < m.length; i++) m[i] = Math.abs(thumb[i] - bg[i]) > 28 ? 1 : 0;
    const seen = new Uint8Array(m.length), blobs = [];
    for (let i = 0; i < m.length; i++) {
      if (!m[i] || seen[i]) continue;
      const st = [i]; seen[i] = 1; let n = 0, sx = 0, sy = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      while (st.length) {
        const k = st.pop(), x = k % TW, y = (k / TW) | 0; n++; sx += x; sy += y; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= TW || yy >= TH) continue; const q = yy * TW + xx; if (m[q] && !seen[q]) { seen[q] = 1; st.push(q); } }
      }
      if (n >= 3) blobs.push({n, x: (sx / n + 0.5) * W / TW, y: (sy / n + 0.5) * H / TH, w: (x1 - x0 + 1) * W / TW, h: (y1 - y0 + 1) * H / TH});
    }
    return blobs.sort((a, b) => b.n - a.n);
  }

  // Keep the phone's screen on during an analysis: when it switches off, the browser pauses the work. The phone lets go
  // of this by itself when the page is hidden, so it is asked for again on return. Not supported = nothing happens.
  let wantAwake = false, lock = null;
  async function hold() { try { if (wantAwake && !lock && navigator.wakeLock && document.visibilityState === 'visible') { const l = await navigator.wakeLock.request('screen'); if (!wantAwake) { l.release().catch(() => {}); return; } lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } } catch (e) { /* the phone said no (battery saver): carry on */ } }
  function awake(on) { wantAwake = on; if (on) hold(); else if (lock) { const l = lock; lock = null; l.release().catch(() => {}); } }
  document.addEventListener('visibilitychange', hold);

  root.AirVideo = {awake, versioned, VideoSource, scan, motionBlobs, loadScript, prefetch};
})(self);
