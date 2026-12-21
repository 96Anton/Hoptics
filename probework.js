// Sealed first look at a video file (classic worker). The container is parsed here, away from the app: a broken or
// hostile file can only crash or hang this thread, and the app then refuses the file. Nothing is decoded here and
// nothing leaves the device (no network access from this thread).
// In:  {file, limits}   Out: {ok:true, info} | {ok:false, message}
{
  const own = u => { try { return new URL(u, self.location.href).origin === self.location.origin; } catch (e) { return false; } };
  const f0 = self.fetch.bind(self);
  self.fetch = (u, o) => own(typeof u === 'string' ? u : u.url) ? f0(u, o) : Promise.reject(new Error('blocked'));
}
importScripts('lib/mediabunny.min.js'); // fingerprint checked by the page before this worker starts

self.onmessage = async e => {
  const {file, limits} = e.data, L = limits;
  const no = message => self.postMessage({ok: false, message});
  try {
    if (!(file instanceof Blob)) return no('That is not a file.');
    if (file.size > L.maxBytes) return no(`This file is ${(file.size / 1e9).toFixed(1)} GB. Hoptics takes videos up to ${L.maxBytes / 1e9} GB: trim it on your phone first.`);
    const {Input, BlobSource, ALL_FORMATS, EncodedPacketSink} = Mediabunny;
    const input = new Input({source: new BlobSource(file), formats: ALL_FORMATS});
    const track = await input.getPrimaryVideoTrack();
    if (!track) return no('No video track found in this file.');
    const w = await track.getDisplayWidth(), h = await track.getDisplayHeight();
    if (!(w > 0 && h > 0) || w * h > L.maxPixels) return no(`The picture size (${w}×${h}) is not supported. Hoptics takes up to 8K.`);
    let n = 0, first = Infinity, last = -Infinity;
    for await (const p of new EncodedPacketSink(track).packets(undefined, undefined, {metadataOnly: true})) {
      if (!Number.isFinite(p.timestamp)) return no('The video has broken timing information.');
      first = Math.min(first, p.timestamp); last = Math.max(last, p.timestamp + (p.duration || 0));
      if (++n > L.maxFrames) return no(`This video has too many frames. Hoptics takes up to ${Math.round(L.maxSeconds / 60)} minutes: trim it first.`);
    }
    if (!n) return no('This video has no frames.');
    const dur = last - first;
    if (dur > L.maxSeconds) return no(`This video is ${Math.round(dur / 60)} minutes long. Hoptics takes up to ${Math.round(L.maxSeconds / 60)} minutes: trim it on your phone first.`);
    self.postMessage({ok: true, info: {w, h, frames: n, seconds: dur}});
  } catch (err) {
    no('This file could not be read as a video (' + String(err && err.message || err).slice(0, 120) + ').');
  }
};
