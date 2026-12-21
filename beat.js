// Hoptics beat: turns a line (or a lifting set) into a short track that is in time with the video.
// Real recorded instruments (public-domain CC0 recordings in beatkit.js: acoustic drum kits, DI electric guitar
// through a simulated amp, bass guitar, upright piano, strings, brass, timpani) played by a small composer:
// a style from the intensity of the line (how hard you land, how fast and how quickly you move), a flavour, key,
// chord progression, drum groove, riff and fills picked by the line's fingerprint, so different lines sound
// different and the same line always sounds the same. Landings hit on the real landing moments, the music closes up
// while you are in the air, and the hardest landing gets a stop and a drop. Rendered offline into one audio buffer.
(function (root) {
  'use strict';
  const SR = 44100;
  function rng(seed) { let s = (Math.imul((seed >>> 0) ^ 0x6d2b79f5, 2654435761) >>> 0) || 1; for (let i = 0; i < 4; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; } return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const NOTE = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const CAB = {"v30": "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", "green": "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vnm7uiUuvLqpcL26KBPAuqUPxLqLisi6KVnMuq+rzrqKiM+6lcHPut570LqwgNK6Wc7VugmY2bpZw9y6HIneupbr3rqLrt66G+feukVW4Loz/uK64x/mul+w6LrI8Om6rt/puqIz6bqr8ui6x9Xpuo7i67rrZu66h2bwuokq8boxrvC6tJvvusjq7rqwTO+6D8rwuuu88rrINvS6ioj0uoCq87pIO/K6CSXxuokR8bodDPK6I3rzuj969LrNZPS6gC/zuh1u8brq/e+6dYHvum8G8LrV/PC6vo/xurwe8bo2ne+6w5TtunPW67rZ/eq6tRrruvim67qH2eu66xjruoZW6bplEue6ABLluizq47pyrOO6Fdzjui6747r9tuK6I7/gurxK3rpAFNy6/KnaugMf2rpV/9m6q5fZur9b2LqxOda6OqDTul4/0bofn8+63NPOusNxzrqkz826e2fMuh0myrpncse6cfLEuiUow7r7KMK6ypDBuvW/wLqCNr+6MOC8un8curoWiLe6Ap+1up53tLrutLO6bsCyuvcfsbphvq66RPSrulZVqbryV6e6LBOmusEwpbrQIqS6z3Siut0QoLoaSZ26uaiaupqgmLpfSJe6EVCWugAylboQf5O6zCCRukZjjrqdyYu6Zb+JuqZciLpQV4e6ezGGukWBhLrPL4K69wZ/unzveboc5nW6cBtzumIGcbrmuW66WGxrulvvZrobxWG65tVcutDkWLq+Ila66hBUulTQUboSoU66b1RKuqhiRboxpkC6mtg8utkqOrrSJzi61/01umP2Mrqf4i66fTEqukqwJbprDyK6tH8fug6VHbpzihu6bbIYujXeFLoNdBC6yjQMuvXHCLoRXga6eZMEuimvArplDAC6TPn4uSO88LlEy+i5t2TiuYvo3bk8n9q5iy3XudJa0rnZysu5xSrEuQ7OvLlP4ra5VsayuVfRr7m1vay5/mKouRtmorkOZpu5+aCUuao0j7lofou5IuOIucMxhrlyUYK5+NB5uXARbbkauGC5HeJWuYpGULnZyEu50C1HucJhQLmTtDa5YjEruaMFILk1MRe5OmcRuQqjDblRzgm5TfIDuSLF9rjKJuK4xBvOuIBrvrirc7S4ZleuuAYwqLiYR564a02PuCP/ebjBVla4T8Q6uLfwKbjndCC4JAgXuGmpBrjakdm32SeZt4OKNLeTfam2zQ/qteCR1bNLksk1Tn+bNhbxJTdIG4s3fA7CN3Uk6ze6rQA4oSwFODNjCTgsiRM41gcmOBI/PjjdBlY4ImhnOEr3bzgQRXI4PjV0OPCgezhvboU43sOPOPjzmTgeMaE4elCkOMV7pDi5b6Q4gOumONUOrTgixrU4v2i+OA5VxDhza8Y4TrnFOBjJxDh+LsY4Uf7KOM4/0jiOe9k4FTreODdn3zgg9t041UHcOFy03DhnV+A47ErmOABG7Dh4+e84vFzwOM1K7jjq8es4O5TrOCYw7jhr/PI479v3OBam+jj0Xfo4SMj3OBfp9Dhr3PM4R5X1OFZf+TjJRv043Ef/OFxx/jiOc/s4ryr4OF6O9jgshvc4+HD6ONOB/Tgl2P44dI79ODtC+jhDqvY4aZv0OMvx9DjcHfc4P3f5OOo++jgOm/g48xf1OCpJ8Thn4u44YbTuOJs/8DgW/vE4wVDyOGhp8DiUxOw4xNToOBYu5jjpleU4aZvmONzY5zidzec4+bblOB4D4jh9Bd44KDTbOEZJ2jhW4do44bTbODRg2zjzK9k4PnnVOGt+0Tj9lM44BmzNOB+szTgqKs44853NOEZbyzhst8c4e83DONbbwDivhr84joG/ONy7vzh5B784KsO8OH05uTgObLU4jH+yOHkNsTg+07A4DdmwOH0JsDgMzq04nWeqOATApjiY46M4amGiOML/oTj13aE4/P2gOMzTnjiZl5s4CR2YOHBZlTix0ZM4ClSTOFoVkzizLZI4OxuQOF4OjTgcxok4EyKHOECdhTj6DIU4LLqEOMDRgzi+24E4RAN+OH3edzh033I48uhvOEmybjiG8m04uipsOB5+aDhRM2M4aX5dODPPWDjv9VU4GLVUOD3mUzhPL1I4AMZOOAvmSTiaokQ4WEdAOKeSPTjWUDw4XXs7OMTaOTiEtjY4wkAyOEJuLTjXaCk4ut0mONahJTgRzCQ4VEUjOCRmIDhFWBw4evQXOPZEFDiE5hE4irUQOAnkDzgheQ44ot0LOAs0CDhiOwQ4YOAAOEtg/TcZG/s37ob5N0/q9jfkNfI3JKLrN/B95Dfwa943mWjaN69E2Dd/w9Y3zF/UN64n0DfnSMo3QefDN6ByvjdGy7o3Vcu4N6tftzdaM7U3TnCxNzk7rDepkKY3pLGhN9Rjnjc6iZw3eTSbNzE9mTd455U3ZlCRN/dQjDcW/4c3eAeFN6RSgzdxFYI3Y1CANxrAejeAtnI3sPVpN4daYjfcD103ZfFZN3qmVzfXelQ3QlVPNxZZSDdPvkA31xk6N0hrNTftljI3Y3swN06oLTenLik3iSkjN1edHDfK3RY3nsISN982EDdySg43UsoLNzfuBze/ygI362z6Ns+U8Dayc+k2DurkNvBu4TZOCt02N3LWNuPFzTaTYcQ2lA68NkbxtTbs8bE2N9SuNuwBqzbMcKU2izieNr5uljb3f482PVWKNnLchjb3G4Q2qNOANhVkeDaxkmw2/ONfNtqOVDY6/Es2uQ9GNtZIQTbjvDs2riw0NuW0KjbWnSA2dJIXNhugEDairws256EHNigMAzZ3Cvo10EjrNRG02zUBtc01K8rCNRrMujXSHrQ1G8OsNWV3ozWhYpg1dtSMNZtxgjVgbnQ1/ARoNVp3XTX3I1I1B3NENbymNDWCdSQ1Q+8VNYpACjXqKwE1MKTyNIBE4jR/dM80wKK6NE3UpTRYTJM0zjGENDI4cDRIDFs0tLtFND7ALjR4xBY0boz/Mz1k1zOug7YzL66bM9w4hDMF2lszvz4wMz0+BzMJ2sYyh8CMMsaPPzIgQ/Ux4IOLMbqQ+TBvo/YvAAAAAA=="}; // speaker cabinet impulse responses (designed: 4x12 V30-style for metal, 2x12 for rock)
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const pickOf = (r, a) => a[Math.floor(r() * a.length) % a.length];

  // ---------- styles ----------
  const STYLE = {
    lofi: {engine: 'hiphop', name: 'Lo-fi hip hop', flav: ['dusty keys', 'dusty piano']},
    boombap: {engine: 'hiphop', name: 'Boom-bap hip hop', flav: ['jazzy keys', 'horn stabs', 'dusty piano']},
    underground: {engine: 'hiphop', name: 'Hardcore underground hip hop', flav: ['dark piano', 'string stabs', 'horn stabs', 'dirty UK']},
    rock: {engine: 'rock', name: 'Hard rock', flav: ['driving', 'stoner', 'punk']},
    metal: {engine: 'metal', name: 'Metal', flav: ['thrash', 'groove breakdowns']},
  };
  const BPM = {'dusty keys': [72, 84], 'dusty piano': [76, 88], 'jazzy keys': [84, 94], 'horn stabs': [88, 98], 'dark piano': [84, 96], 'string stabs': [86, 98], 'dirty UK': [86, 96],
    driving: [116, 140], stoner: [96, 116], punk: [150, 176], thrash: [160, 184], 'groove breakdowns': [104, 128], 'death metal': [168, 192]};

  // shared by jumps and lifts: from the moments and the intensity to a full plan
  function makePlan(o) {
    const r = rng(o.seed), st = STYLE[o.style];
    let flav = pickOf(r, st.flav);
    if (o.style === 'metal' && o.intensity >= 0.9) flav = r() < 0.6 ? 'death metal' : flav;
    if (o.style === 'rock' && o.intensity < 0.58 && flav === 'punk') flav = 'driving';
    if (o.flav && BPM[o.flav]) flav = o.flav; // tests
    const range = BPM[flav];
    let bpm = Number.isFinite(o.rhythmBpm) ? o.rhythmBpm : range[0] + r() * (range[1] - range[0]) * (0.3 + 0.7 * o.intensity);
    while (bpm > range[1]) bpm /= 2; while (bpm < range[0]) bpm *= 2; bpm = Math.round(Math.min(range[1], bpm));
    const beat = 60 / bpm, bar = beat * 4;
    const lands = o.lands, flights = o.flights;
    const anchor = lands.length ? lands[0].t : flights.length ? flights[0].a : 0;
    const gridStart = anchor - Math.ceil(anchor / bar) * bar;
    const firstMove = flights.length ? flights[0].a : 0, drumsFrom = Math.max(gridStart, firstMove - bar);
    const eng = st.engine;
    // key: dark minor keys for hip hop, guitar-friendly roots for rock, tuned-down guitars for metal
    const keyRoot = eng === 'hiphop' ? pickOf(r, [1, 2, 4, 5, 6, 7, 9]) : eng === 'rock' ? pickOf(r, [4, 2, 9, 7]) : pickOf(r, [4, 2, 1, 0]);
    const PROG = {
      hiphop: flav === 'jazzy keys' || flav === 'dusty keys' ? [[0, 5, 3, 8], [0, 10, 8, 7], [0, 3, 5, 3], [0, 8, 5, 7]] : [[0, 0, 8, 7], [0, 1, 0, 1], [0, 8, 5, 7], [0, 3, 8, 7], [0, 0, 5, 1], [0, 8, 0, 1]],
      rock: [[0, 10, 8, 10], [0, 5, 10, 8], [0, 3, 5, 0], [0, 8, 10, 0], [0, 0, 10, 5]],
      metal: [[0, 0, 1, 0], [0, 0, 6, 5], [0, 1, 3, 1], [0, 0, 8, 6], [0, 3, 1, 0]],
    }[eng];
    const prog = pickOf(r, PROG);
    const hardest = lands.reduce((a, l) => (l.bw > (a ? a.bw : 0) ? l : a), null);
    const drop = hardest && (lands.length === 1 || hardest.bw >= 3.2 || o.intensity >= 0.4) ? hardest : null;
    const summary = [`${st.name} (${flav})`, `${bpm} BPM`, `${NOTE[keyRoot]} minor`, `intensity ${Math.round(o.intensity * 100)}/100`,
      lands.length ? `${lands.length} ${o.lift ? 'lockout' : 'landing'}${lands.length > 1 ? 's' : ''} hit on the beat` : '', drop ? `the ${o.lift ? 'heaviest rep' : 'hardest landing'} gets a stop and a drop` : '',
      flights.length ? (o.lift ? 'the music closes up on the way down' : 'the music closes up while you are in the air') : ''].filter(Boolean);
    return {seed: o.seed, bpm, beat, bar, gridStart, drumsFrom, keyRoot, prog, lands, flights, swings: o.swings || [], hardest, drop, dur: o.dur, t0: o.t0,
      style: o.style, engine: eng, flav, intensity: o.intensity, lift: !!o.lift, muffle: o.lift ? 1600 : 900, summary};
  }

  // ---------- from a line to a plan ----------
  function plan(R, sport) {
    const S = R.series, t0 = S[0].time, t1 = S[S.length - 1].time, dur = t1 - t0, I = R.ins || {};
    const good = m => m.quality !== 'weak';
    const fl = R.moves.filter(m => good(m) && m.kind === 'flight' && m.duration >= 0.15);
    const lands = fl.filter(m => Number.isFinite(m.landingPeak)).map(m => ({t: S[Math.min(S.length - 1, m.b + 1)].time - t0, bw: m.landingPeak, flip: !!m.flipTurns}));
    const flights = fl.map(m => ({a: S[m.a].time - t0, b: S[Math.min(S.length - 1, m.b + 1)].time - t0, flip: !!m.flipTurns}));
    const swings = R.moves.filter(m => good(m) && m.kind === 'swing' && m.duration >= 0.25).map(m => ({a: S[m.a].time - t0, b: S[m.b].time - t0}));
    const seed = hash([sport, fl.length, Math.round(dur * 10), ...fl.map(m => Math.round(m.duration * 100)), ...lands.map(l => Math.round(l.bw * 10))].join(','));
    // intensity (0 calm … 1 chaos): how hard you land, how fast you move and how quickly the moves come
    const hardBW = lands.reduce((m, l) => Math.max(m, l.bw), 0), top = S.reduce((m, x) => Math.max(m, Number.isFinite(x.speed) ? x.speed : 0), 0);
    const rate = (lands.length + swings.length) / Math.max(1, dur);
    const intensity = clamp01(0.45 * clamp01((hardBW - 2) / 5) + 0.35 * clamp01((rate - 0.2) / 1.0) + 0.2 * clamp01((top - 2) / 5));
    const style = intensity < 0.18 ? 'boombap' : intensity < 0.5 ? 'underground' : intensity < 0.72 ? 'rock' : 'metal';
    const rhythmBpm = I.rhythm && Number.isFinite(I.rhythm.bpm) && I.rhythm.beats >= 2 ? I.rhythm.bpm : NaN;
    return makePlan({seed, dur, t0, lands, flights, swings, intensity, style, rhythmBpm});
  }

  // ---------- from a lifting set to a plan ----------
  // Intensity from how close the weight is to your estimated max and how few reps you did: a heavy single is the most
  // intense, many easy reps the calmest. Lo-fi (< 0.3), hardcore underground hip hop (< 0.55), hard rock (< 0.8),
  // then metal. Lockouts hit like landings, the music closes up on the way down and bursts open at the top.
  function liftIntensity(rel, reps) {
    const r = Number.isFinite(rel) ? clamp01((rel - 0.5) / 0.5) : 0.4; // 50% of max → 0, at max → 1
    const n = clamp01(1 - (Math.max(1, reps) - 1) / 9); // 1 rep → 1, 10+ reps → 0
    return clamp01(0.6 * r + 0.4 * n);
  }
  function planLift(L) { // L: {lift, t0, t1, reps: [{tDown, tBottom, tTop, speed}], rel}
    const dur = L.t1 - L.t0, I = liftIntensity(L.rel, L.reps.length);
    const seed = hash(['lift', L.lift, L.reps.length, Math.round(dur * 10), ...L.reps.map(r => Math.round(r.speed * 100)), Math.round(I * 100)].join(','));
    const style = I < 0.3 ? 'lofi' : I < 0.55 ? 'underground' : I < 0.8 ? 'rock' : 'metal';
    const lands = L.reps.map(x => ({t: x.tTop - L.t0, bw: 2 + 6 * I, flip: false}));
    const flights = L.reps.map(x => ({a: x.tDown - L.t0, b: x.tTop - L.t0, flip: I >= 0.55}));
    return makePlan({seed, dur, t0: L.t0, lands, flights, swings: [], intensity: I, style, lift: true});
  }

  // ---------- the sounds ----------
  let decoded = null;
  async function kit(ctx) {
    if (decoded) return decoded;
    const K = root.AirBeatKit; if (!K) throw new Error('The beat sounds are not loaded.');
    const out = {};
    await Promise.all(Object.entries(K).map(async ([k, b64]) => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      let b = await ctx.decodeAudioData(u.buffer);
      // MP3 decoders may add a little silence at the start: cut it so every hit lands exactly on time
      const d = b.getChannelData(0); let pk = 0; for (let i = 0; i < Math.min(d.length, 4410); i++) pk = Math.max(pk, Math.abs(d[i]));
      let s = 0; while (s < d.length && Math.abs(d[s]) < Math.max(1e-4, pk * 0.01)) s++;
      s = Math.max(0, s - 16);
      if (s > 0 && s < d.length - 64) { const c = ctx.createBuffer(b.numberOfChannels, b.length - s, b.sampleRate); for (let ch = 0; ch < b.numberOfChannels; ch++) c.copyToChannel(b.getChannelData(ch).subarray(s), ch); b = c; }
      out[k] = b;
    }));
    decoded = out; return out;
  }
  const midiOf = n => { const m = /^([A-Ga-g])(#|b)?(-?\d)$/.exec(n); if (!m) return NaN; const pc = {c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11}[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 12 * (+m[3] + 1) + pc; };
  // sampled instruments: the note each recording plays (checked by pitch analysis)
  function instruments(K) {
    const I = {piano: [], celloS: [], celloL: [], violinS: [], trumpet: [], tuba: [], gtr: {}, bassSus: [], bassStac: [], rhodes: []};
    for (const k of Object.keys(K)) {
      let m;
      if ((m = /^pn_(\d+)$/.exec(k))) I.piano.push({midi: +m[1], k});
      else if ((m = /^cs_(.+)$/.exec(k))) I.celloS.push({midi: midiOf(m[1]) + 12, k});
      else if ((m = /^cl_(.+)$/.exec(k))) I.celloL.push({midi: midiOf(m[1]) + 12, k});
      else if ((m = /^vs_(.+)$/.exec(k))) I.violinS.push({midi: midiOf(m[1]) + 12, k});
      else if ((m = /^tp_(.+)$/.exec(k))) I.trumpet.push({midi: midiOf(m[1]) + 12, k});
      else if ((m = /^tu_(.+)$/.exec(k))) I.tuba.push({midi: midiOf(m[1]) + 12, k});
      else if ((m = /^gt_([a-g]b?\d)_(\w+)$/.exec(k))) (I.gtr[m[2]] = I.gtr[m[2]] || []).push({midi: midiOf(m[1]), k});
      else if ((m = /^bs_([a-g]b?\d)_sus$/.exec(k))) I.bassSus.push({midi: midiOf(m[1]) - 12, k});
      else if ((m = /^bs_([a-g]b?\d)_stac$/.exec(k))) I.bassStac.push({midi: midiOf(m[1]) - 12, k});
      else if ((m = /^x_rh(\d+)$/.exec(k))) I.rhodes.push({midi: +m[1], k});
    }
    return I;
  }
  const nearest = (list, midi) => list.reduce((a, b) => (Math.abs(b.midi - midi) < Math.abs(a.midi - midi) ? b : a));

  // ---------- rendering ----------
  function reversed(ctx, buf) { const b = ctx.createBuffer(1, buf.length, buf.sampleRate), s = buf.getChannelData(0), d = b.getChannelData(0); for (let i = 0; i < s.length; i++) d[i] = s[s.length - 1 - i]; return b; }
  function shaper(ctx, k, asym = 0) { const n = 4096, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n / 2 - 0.5) - 1; c[i] = Math.tanh(k * x + asym * x * x) / Math.tanh(k + asym); } const w = ctx.createWaveShaper(); w.curve = c; w.oversample = '4x'; return w; }
  function biq(ctx, type, f, q = 0.707, g = 0) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; }
  function chain(...nodes) { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes; }
  function roomIR(ctx, secs, seed) { const r = rng(seed), n = Math.round(secs * SR), b = ctx.createBuffer(2, n, SR); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / SR; lp += 0.45 * ((r() * 2 - 1) - lp); d[i] = lp * Math.exp(-t * 6.5 / secs) * (i < SR * 0.004 ? i / (SR * 0.004) : 1); } } return b; }

  async function render(P) {
    const len = P.dur + 2.2, ctx = new OfflineAudioContext(2, Math.ceil(len * SR), SR), K = await kit(ctx), INS = instruments(K);
    const r = rng(P.seed ^ 0x9e3779b9), {beat, bar} = P, eng = P.engine, flav = P.flav, X = P.intensity;
    const hj = ms => (r() - 0.5) * 2 * ms / 1000; // human timing
    const hv = (g, spread = 0.12) => g * (1 - spread * r()); // human dynamics
    // ---- mix: buses → glue compressor → soft limiter
    const glue = ctx.createDynamicsCompressor(); glue.threshold.value = -14; glue.ratio.value = 2.5; glue.attack.value = 0.012; glue.release.value = 0.2;
    const mv = P.engine === 'hiphop' ? 0.8 : 0.5, master = ctx.createGain(); master.gain.value = mv; const lim = shaper(ctx, 1.3);
    const trim = ctx.createGain(); trim.gain.value = 0.96; chain(glue, master, lim, trim, ctx.destination); // headroom: oversampling can overshoot a hair
    master.gain.setValueAtTime(mv, Math.max(0, P.dur + 0.4)); master.gain.linearRampToValueAtTime(0.0001, len - 0.05);
    const lp = biq(ctx, 'lowpass', 18000); const gate = ctx.createGain(); chain(gate, lp, glue); // everything but the landing hits
    const hits = ctx.createGain(); hits.gain.value = 0.9; hits.connect(glue);
    const verb = ctx.createConvolver(); verb.buffer = roomIR(ctx, eng === 'hiphop' ? 0.9 : 1.3, P.seed); const verbG = ctx.createGain(); verbG.gain.value = eng === 'hiphop' ? 0.22 : 0.16; chain(verb, verbG, gate);
    // drums: punchy bus compression and tape-like saturation (harder for underground and metal)
    const drums = ctx.createGain(); const dComp = ctx.createDynamicsCompressor(); dComp.threshold.value = -16; dComp.ratio.value = 4; dComp.attack.value = 0.004; dComp.release.value = 0.12;
    const dSat = shaper(ctx, eng === 'hiphop' ? (P.style === 'underground' ? 2.2 : 1.4) : 1.6); const dOut = ctx.createGain(); dOut.gain.value = 0.85;
    if (eng === 'hiphop') chain(drums, dComp, dSat, dOut, gate);
    else { const hp = biq(ctx, 'highpass', eng === 'metal' ? 48 : 38), boom = biq(ctx, 'peaking', 62, 1.0, eng === 'metal' ? -7 : -4), click = biq(ctx, 'peaking', eng === 'metal' ? 4500 : 3800, 1.2, eng === 'metal' ? 6 : 3); chain(drums, hp, boom, click, dComp, dSat, dOut, gate); } // rock/metal: a tighter, clickier kick
    // the "sample" bus for hip hop instruments: a dusty, filtered record; for rock/metal a clean pass
    const music = ctx.createGain(); const dusty = flav === 'dirty UK' || flav === 'dusty piano' || flav === 'dusty keys' || P.style === 'lofi';
    const mLP = biq(ctx, 'lowpass', eng === 'hiphop' ? (dusty ? 3800 : 7000) : 16000), mHP = biq(ctx, 'highpass', eng === 'hiphop' ? 140 : 60), mSat = shaper(ctx, dusty ? 1.8 : 1.1);
    const mOut = ctx.createGain(); mOut.gain.value = eng === 'hiphop' ? 0.95 : 0.6; chain(music, mHP, mLP, mSat, mOut, gate);
    const bass = ctx.createGain(); const bSat = shaper(ctx, P.style === 'underground' || eng !== 'hiphop' ? 2.6 : 1.2), bLP = biq(ctx, 'lowpass', eng === 'hiphop' ? 1800 : 2600), bOut = ctx.createGain(); bOut.gain.value = 0.7;
    const bHP = biq(ctx, 'highpass', eng === 'hiphop' ? 24 : eng === 'metal' ? 58 : 45); chain(bass, bHP, bSat, bLP, bOut, gate);
    const sends = new Map(); const send = (amt) => { if (!sends.has(amt)) { const g = ctx.createGain(); g.gain.value = amt; g.connect(verb); sends.set(amt, g); } return sends.get(amt); };
    const rrc = {};
    const play = (name, t, {gain = 1, rate = 1, bus = drums, pan = 0, dur = null, rev = 0, buf = null} = {}) => {
      if (!(t >= 0) || t > len) return null;
      let key = name; if (Array.isArray(name)) { rrc[name[0]] = ((rrc[name[0]] || 0) + 1) % name.length; key = name[rrc[name[0]]]; }
      const b = buf || K[key]; if (!b) return null;
      const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
      const g = ctx.createGain(); g.gain.value = gain; s.connect(g);
      let o = g; if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); o = p; }
      o.connect(bus); if (rev) o.connect(send(rev));
      s.start(t); if (dur) { g.gain.setValueAtTime(gain, t + Math.max(0.005, dur - 0.04)); g.gain.linearRampToValueAtTime(0.0001, t + dur); s.stop(t + dur + 0.02); }
      return s;
    };
    const note = (list, midi, t, opt = {}) => { if (!list || !list.length) return null; const n = nearest(list, midi); return play(n.k, t, {...opt, rate: Math.pow(2, (midi - n.midi) / 12) * (opt.detune ? Math.pow(2, opt.detune / 1200) : 1)}); };
    // drum names
    const has = k => !!K[k];
    const vels = (base) => ['f1', 'f2', 'p1', 'p2', 'm1', 'm2', 'f3', 'p3'].map(v => base + v).filter(has);
    const HH = mic => { const g = pc => [`hh_${mic}_${pc}_f1`, `hh_${mic}_${pc}_f2`].filter(has), s = pc => [`hh_${mic}_${pc}_p1`, `hh_${mic}_${pc}_p2`].filter(has); return {kick: g('ks'), kickS: s('ks'), snare: g('sc'), snareS: s('sc'), side: g('ss'), hat: g('hc'), hatS: s('hc'), hatL: g('hl'), open: g('ho'), edge: g('se')}; };
    const RK = {kick: vels('rk_kick_').filter(k => /_f/.test(k)), kickS: vels('rk_kick_').filter(k => /_p/.test(k)), snare: vels('rk_snare_').filter(k => /_f/.test(k)), snareS: vels('rk_snare_').filter(k => /_[pm]/.test(k)),
      room: vels('rk_snroom_'), rim: vels('rk_rim_'), hat: vels('rk_hat_').filter(k => /_[fp]/.test(k)), hatS: vels('rk_hat_').filter(k => /_[pm]/.test(k)), open: vels('rk_hatopen_'), ride: vels('rk_ride_'), bell: vels('rk_bell_'),
      crash: vels('rk_crash_'), china: vels('rk_china_'), toms: ['rk_tom14_f1', 'rk_tom15_f1', 'rk_tom18_f1'].filter(has)};
    const nb = Math.ceil((len - P.gridStart) / bar) + 1;
    const inFlight = t => P.flights.find(f => t >= f.a && t < f.b - 0.01);
    const drop = P.drop, stopA = drop ? drop.t - beat * (eng === 'hiphop' ? 1 : 0.5) : -1, stopB = drop ? drop.t - 0.012 : -1;
    const inStop = t => drop && t >= stopA && t < stopB;
    const dropBar = drop ? Math.floor((drop.t - P.gridStart) / bar) : -1;
    if (drop && stopA > 0) { gate.gain.setValueAtTime(1, stopA - 0.01); gate.gain.linearRampToValueAtTime(0.0001, stopA + 0.01); gate.gain.setValueAtTime(0.0001, stopB); gate.gain.linearRampToValueAtTime(1, drop.t); }
    const scale = eng === 'metal' ? [0, 1, 3, 5, 7, 8, 10] : P.style === 'underground' && (flav === 'dark piano' || flav === 'string stabs') ? [0, 2, 3, 5, 7, 8, 11] : [0, 2, 3, 5, 7, 8, 10];
    const deg = (d) => scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);

    if (eng === 'hiphop') {
      const mic = dusty || flav === 'horn stabs' && r() < 0.5 ? 're' : 'fr', D = HH(mic);
      const KICKS = ['x......x..x.....', 'x..x......x.....', 'x.......x.x.....', 'x.....x...x..x..', 'x.x.......x.....', 'x......x.x....x.', 'x..x..x...x.....', 'x........xx.....', 'x.....x.x.....x.'];
      const kA = pickOf(r, KICKS), kB = pickOf(r, KICKS);
      const swing = (flav === 'dirty UK' || dusty ? 0.11 : flav === 'jazzy keys' ? 0.1 : 0.05) * beat / 2; // the late 16ths that make it bounce
      const lazy = flav === 'dirty UK' || dusty ? 0.014 : 0.006; // snare sits a little behind the beat
      const hat16 = flav === 'horn stabs' || X > 0.42, ghosts = P.style === 'underground' ? 0.35 : 0.2;
      // melodic idea: a riff of 8 slots per bar, degrees of the minor scale, repeated with the chords
      const motif = []; for (let i = 0; i < 8; i++) motif.push(i === 0 ? 0 : r() < (flav === 'dark piano' ? 0.38 : 0.5) ? null : pickOf(r, [0, 0, 2, 2, 4, 4, 3, 6, 5, 7]));
      const stabs = pickOf(r, [[0, 3, 6, 10], [0, 6, 10], [3, 6, 11, 14], [0, 2, 8, 10], [0, 7, 10]]); // string / horn stab steps (16ths)
      const root = 48 + P.keyRoot;
      for (let b = 0; P.gridStart + b * bar < len; b++) {
        const T = P.gridStart + b * bar, chord = P.prog[b % 4], ph = Math.floor(b / 4), Bsec = ph % 2 === 1, last = b % 4 === 3, drumsOn = T + bar > P.drumsFrom;
        const minor = chord === 0 || chord === 5 || chord === 7 || chord === 1, third = minor ? 3 : 4, cr = root + chord;
        // ---- the music
        if (flav === 'dark piano' || flav === 'dusty piano') {
          for (let i = 0; i < 8; i++) { const d = motif[i]; if (d == null) continue; const t = T + i * beat / 2 + (i % 2 ? swing : 0) + hj(4), m = root + 12 + deg(d) + (flav === 'dark piano' ? 0 : chord);
            note(INS.piano, m, t, {bus: music, gain: hv(0.5, 0.15) * (i === 0 ? 1.1 : 0.9), pan: 0.12, dur: beat * 0.9, rev: 0.25}); if (flav === 'dark piano') note(INS.piano, m - 12, t + 0.004, {bus: music, gain: hv(0.35), pan: -0.12, dur: beat * 0.9}); }
          note(INS.piano, cr - 12, T + hj(3), {bus: music, gain: 0.42, dur: beat * 2.2}); note(INS.piano, cr - 12 + (flav === 'dark piano' ? 7 : third), T + 0.01, {bus: music, gain: 0.3, dur: beat * 2.2});
          if (Bsec && flav === 'dark piano') for (const s of stabs) note(INS.celloS, cr - 12, T + s * beat / 4, {bus: music, gain: hv(0.35), pan: -0.3, dur: beat * 0.4, rev: 0.2});
        } else if (flav === 'string stabs') {
          for (const s of stabs) { const t = T + s * beat / 4 + hj(3); note(INS.celloS, cr - 12, t, {bus: music, gain: hv(0.6), pan: -0.25, dur: beat * 0.45, rev: 0.25}); note(INS.violinS, cr + 12, t + 0.006, {bus: music, gain: hv(0.38), pan: 0.3, dur: beat * 0.4, rev: 0.3}); note(INS.violinS, cr + 12 + third, t + 0.01, {bus: music, gain: hv(0.28), pan: 0.35, dur: beat * 0.4, rev: 0.3}); }
          note(INS.celloL, cr - 12, T, {bus: music, gain: 0.32, dur: bar * 0.98, rev: 0.3});
          if (Bsec) for (let i = 0; i < 8; i++) { const d = motif[i]; if (d == null) continue; note(INS.piano, root + 24 + deg(d), T + i * beat / 2 + hj(3), {bus: music, gain: hv(0.3), pan: 0.2, dur: beat * 0.7, rev: 0.35}); }
        } else if (flav === 'horn stabs') {
          for (const s of stabs.slice(0, 3)) { const t = T + s * beat / 4 + (s % 2 ? swing : 0) + hj(3); for (const [iv, g, p] of [[0, 0.45, -0.2], [third, 0.35, 0.15], [7, 0.32, 0.3]]) note(INS.trumpet, cr + 12 + iv, t + r() * 0.008, {bus: music, gain: hv(g), pan: p, dur: beat * 0.35, rev: 0.25}); }
          note(INS.tuba, cr - 12, T, {bus: music, gain: 0.4, dur: beat * 0.6}); note(INS.piano, cr, T + beat * 2 + swing, {bus: music, gain: 0.28, dur: beat}); note(INS.piano, cr + third, T + beat * 2 + swing + 0.008, {bus: music, gain: 0.22, dur: beat});
        } else if (flav === 'dirty UK') {
          // chopped, filtered piano chords (minor 7th/9th), stabbed off the beat, like a dusty record sample
          const v = [0, third, 7, 10, 14];
          for (const s of [0, 3, 8, 11].filter(() => r() < 0.85)) { const t = T + s * beat / 4 + (s % 2 ? swing : 0) + hj(4); for (const [k, iv] of v.entries()) note(INS.piano, cr + iv, t + k * 0.006, {bus: music, gain: hv(0.3), pan: (k - 2) * 0.12, dur: beat * (s === 0 ? 1.4 : 0.6), rev: 0.3}); }
          if (Bsec) for (let i = 0; i < 8; i += 2) { const d = motif[i]; if (d != null) note(INS.gtr.soft || INS.gtr['1'], root + 12 + deg(d), T + i * beat / 2 + swing, {bus: music, gain: hv(0.25), pan: 0.4, dur: beat * 0.9, rev: 0.4}); }
        } else { // jazzy / dusty keys: Rhodes chords with 7ths and 9ths
          const v = [0, third, 7, 10, 14];
          for (const [k, iv] of v.entries()) note(INS.rhodes, cr + iv, T + k * 0.012 + hj(3), {bus: music, gain: hv(0.22), pan: (k - 2) * 0.2, dur: beat * 2.6, rev: 0.3});
          if (r() < 0.6) for (const [k, iv] of v.slice(0, 4).entries()) note(INS.rhodes, cr + iv, T + beat * 2.5 + swing + k * 0.01, {bus: music, gain: hv(0.16), pan: (k - 2) * 0.2, dur: beat * 1.2, rev: 0.3});
        }
        if (!drumsOn) continue;
        // ---- drums: kick pattern, snare on 2 and 4, hats with accents, ghost notes, a fill every 4th bar
        const kp = Bsec ? kB : kA;
        for (let q = 0; q < 16; q++) {
          const t = T + q * beat / 4 + (q % 2 ? swing : 0) + hj(5);
          if (inStop(t)) continue;
          const air = inFlight(t);
          if (kp[q] === 'x' && !(air && q % 4)) { play(D.kick, t, {gain: hv(q === 0 ? 1 : 0.85, 0.08)}); }
          if (q === 4 || q === 12) { play(D.snare, t + lazy, {gain: hv(0.95, 0.06), rev: 0.18}); if (P.style === 'underground') play(D.side, t + lazy + 0.003, {gain: 0.18}); }
          else if (!air && r() < ghosts && (q === 7 || q === 9 || q === 15 || q === 10)) play(D.snareS, t + lazy, {gain: hv(0.22, 0.3)});
          if (last && q >= 13 && r() < 0.5) play(D.snareS, t + lazy, {gain: hv(0.35, 0.3)}); // small drag into the next bar
          const hatOn = hat16 ? true : q % 2 === 0;
          if (hatOn && !air) play(q % 4 === 0 ? D.hat : D.hatS.length ? D.hatS : D.hat, t, {gain: hv(q % 4 === 0 ? 0.5 : q % 2 === 0 ? 0.36 : 0.22, 0.2), pan: -0.18});
          if (q === 14 && b % 2 === 1 && (flav === 'horn stabs' || flav === 'jazzy keys') && r() < 0.5) play(D.open, t, {gain: 0.22, pan: -0.18, dur: beat * 0.45});
        }
        // ---- bass: 808 sub under the kicks (underground) or a played bass guitar (boom-bap, dirty)
        for (let q = 0; q < 16; q++) {
          if (kp[q] !== 'x') continue; const t = T + q * beat / 4 + (q % 2 ? swing : 0); if (inStop(t)) continue;
          let nx = 16; for (let z = q + 1; z < 16; z++) if (kp[z] === 'x') { nx = z; break; }
          const d = Math.max(beat * 0.5, (nx - q) * beat / 4 * 0.95), m = 26 + ((cr - 26) % 12 + 12) % 12; // 808 recording is a D1
          if (P.style === 'underground' && flav !== 'dirty UK') play('x_bd_808', t, {bus: bass, gain: 0.85, rate: Math.pow(2, (m - 26) / 12), dur: Math.min(d, 1.4)});
          else note(q % 8 === 0 ? INS.bassSus : INS.bassStac, 28 + ((cr - 28) % 12 + 12) % 12, t, {bus: bass, gain: 0.75, dur: Math.min(d, beat * 1.8)});
        }
      }
      if (dusty) for (let t = 0; t < len; t += 3.4) play('x_vinyl_hiss', t, {bus: hits, gain: 0.08, dur: 3.5});
      // landings: a deep thump on the exact moment, the hardest gets timpani and a boom
      for (const l of P.lands) { const g = Math.min(1, 0.4 + 0.08 * l.bw); play(D.kick, l.t, {bus: hits, gain: 0.8 * g}); play('x_bd_808', l.t, {bus: hits, gain: 0.7 * g, dur: 0.9});
        if (l === drop) { play('ti_2', l.t, {bus: hits, gain: 0.55, rev: 0.3}); if (l.bw >= 4.5 || P.lift) play('x_misc_cineboom', l.t, {bus: hits, gain: 0.32, dur: 2.5}); } }
    } else {
      // ===================== rock and metal =====================
      const metal = eng === 'metal', tune = metal ? [0, -2, -3, -4][[4, 2, 1, 0].indexOf(P.keyRoot)] : 0;
      const low = metal ? 40 + tune : 40 + ((P.keyRoot - 4 + 12) % 12 > 5 ? (P.keyRoot - 4 + 12) % 12 - 12 : (P.keyRoot - 4 + 12) % 12); // the guitar's root note, low in the neck
      // guitar amp: tight low cut, lots of gain, mid scoop for metal, then a speaker cabinet roll-off; two takes, left and right
      // guitar amp, built like a real high-gain rig: a tight low cut, an overdrive pedal pushing the mids into two
      // gain stages, a tone stack (scooped for metal), and a speaker cabinet (a measured-style 4x12 response, as an
      // impulse response) that removes the fizz above 5 kHz. Two separate takes, hard left and hard right.
      const cabIR = (() => { const b64 = metal ? CAB.v30 : CAB.green, bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const f = new Float32Array(u.buffer), b = ctx.createBuffer(1, f.length, SR); b.copyToChannel(f, 0); return b; })();
      const amp = (pan, delay) => {
        const inG = ctx.createGain(), tight = biq(ctx, 'highpass', metal ? 165 : 110, 0.8), ts = biq(ctx, 'peaking', 720, 0.8, metal ? 9 : 5), tsLP = biq(ctx, 'lowpass', 6500);
        const d1 = ctx.createGain(); d1.gain.value = metal ? 10 : 5; const s1 = shaper(ctx, 1.2, 0.3);
        const cpl = biq(ctx, 'highpass', 60), d2 = ctx.createGain(); d2.gain.value = metal ? 7 : 3; const s2 = shaper(ctx, 1.6, 0.1);
        const bassK = biq(ctx, 'lowshelf', 140, 0.7, metal ? 0 : 0.5), midK = biq(ctx, 'peaking', metal ? 500 : 650, 0.9, metal ? -3 : -1.5), trebK = biq(ctx, 'highshelf', 2600, 0.7, metal ? 2 : 1.5);
        const cab = ctx.createConvolver(); cab.normalize = false; cab.buffer = cabIR; const post = biq(ctx, 'highpass', metal ? 95 : 80), body = biq(ctx, 'peaking', 1400, 0.9, metal ? 3 : 2);
        const out = ctx.createGain(); out.gain.value = metal ? 0.38 : 0.45; const p = ctx.createStereoPanner(); p.pan.value = pan; const dl = ctx.createDelay(0.05); dl.delayTime.value = delay;
        chain(inG, tight, ts, tsLP, d1, s1, cpl, d2, s2, bassK, midK, trebK, cab, post, body, out, dl, p, gate); out.connect(send(0.04)); return inG;
      };
      const gL = amp(-0.9, 0), gR = amp(0.9, 0.009);
      // a palm-muted note is darker and dies fast; an open note rings
      const gtrNote = (midi, t, d, take, muted, gain = 1) => {
        if (!(t >= 0) || t > len) return null;
        const list = INS.gtr[take === 0 ? '1' : '2'] || INS.gtr['1'], n = nearest(list, midi), b = K[n.k]; if (!b) return null;
        const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = Math.pow(2, (midi - n.midi) / 12) * (take ? Math.pow(2, 4 / 1200) : 1);
        const g = ctx.createGain(); s.connect(g); let o = g;
        if (muted) { const f = biq(ctx, 'lowpass', metal ? 1900 : 2200, 0.8); g.connect(f); o = f; g.gain.setValueAtTime(gain * 1.1, t); g.gain.exponentialRampToValueAtTime(gain * 0.25, t + Math.min(d, 0.14)); g.gain.linearRampToValueAtTime(0.0001, t + d); }
        else { g.gain.setValueAtTime(gain, t); g.gain.setValueAtTime(gain, t + Math.max(0.01, d - 0.06)); g.gain.linearRampToValueAtTime(0.0001, t + d); }
        o.connect(take === 0 ? gL : gR); s.start(t); s.stop(t + d + 0.03); return s;
      };
      const chordAt = (root, t, d, muted, gain = 1, high = 0) => { for (const take of [0, 1]) { const tt = t + (take ? 0.007 : 0) + hj(2.5); gtrNote(root, tt, d, take, muted, gain); if (!(metal && muted)) gtrNote(root + 7, tt + 0.003, d, take, muted, gain * 0.85); if (!muted && !metal) gtrNote(root + 12, tt + 0.006, d, take, muted, gain * 0.6); if (high) gtrNote(root + high, tt + 0.004, d, take, muted, gain * 0.7); } };
      // riffs: 16 steps; O = open chord that rings, c = palm-muted chug, C = accented chug, h = higher note, t = tremolo, . = rest
      const RIFF = metal ? (flav === 'thrash' ? ['C.ccC.ccC.ccO...', 'cccCcccCccccO.O.', 'C.cccC.cccC.ccO.', 'ccccCcccccccC.h.'] : flav === 'death metal' ? ['tttttttttttttttt', 'tttttttttttttttt'] : ['C..C..C...C.O...', 'C.....C..C..C...', 'C..C.C...C..O...', 'C...C..C..C.C.C.'])
        : flav === 'punk' ? ['OccOccOccOccO.c.', 'O.cccO.cccO.cO..'] : flav === 'stoner' ? ['O.......O...O...', 'O.....h.O.......'] : ['O.......c.c.O...', 'c.c.c.c.O...c.c.', 'O...c.ccO...cc..', 'O.c.c.O.c.c.O.h.'];
      const rA = pickOf(r, RIFF), rB = pickOf(r, RIFF), trem = [0, 1, 0, 3, 0, 1, 6, 5];
      const KP = metal ? (flav === 'thrash' ? 'thrash' : flav === 'death metal' ? 'blast' : 'unison') : flav === 'punk' ? 'punk' : 'rock';
      for (let b = 0; P.gridStart + b * bar < len; b++) {
        const T = P.gridStart + b * bar, chord = P.prog[b % 4], ph = Math.floor(b / 4), Bsec = ph % 2 === 1, last = b % 4 === 3, intro = T + bar <= P.drumsFrom;
        const root = low + chord, breakdown = metal && dropBar >= 0 && b >= dropBar && b < dropBar + 2, rf = breakdown ? 'C..C..C...C.C...' : (Bsec ? rB : rA);
        if (intro) { chordAt(low, Math.max(0, T), bar * 0.98, false, 0.8); continue; }
        // ---- guitars and bass
        for (let q = 0; q < 16; q++) {
          const ch = rf[q], t = T + q * beat / 4; if (ch === '.' || inStop(t)) continue;
          const air = inFlight(t);
          if (air) { if (t - air.a < beat / 4) { chordAt(root, t, Math.max(0.2, air.b - t), false, 0.9); note(INS.bassSus, root - 12, t, {bus: bass, gain: 0.7, dur: Math.max(0.2, air.b - t)}); } continue; } // in the air: one chord rings until you land
          let nx = 16; for (let z = q + 1; z < 16; z++) if (rf[z] !== '.') { nx = z; break; }
          const room = (nx - q) * beat / 4;
          if (ch === 'O') { chordAt(root, t, room * 0.97, false); note(INS.bassSus, root - 12, t, {bus: bass, gain: 0.75, dur: room * 0.95}); }
          else if (ch === 'h') chordAt(root + pickOf(r, metal ? [1, 6, 3] : [3, 5, 7]), t, room * 0.9, false, 0.8);
          else if (ch === 't') { const m = root + trem[(Math.floor(q / 2) + b * 8) % trem.length]; for (const take of [0, 1]) gtrNote(m, t + (take ? 0.005 : 0), beat / 4 * 0.95, take, true, 0.95); if (q % 2 === 0) note(INS.bassStac, m - 12, t, {bus: bass, gain: 0.6, dur: beat / 2}); }
          else { chordAt(root, t, Math.min(room, beat / 4) * (ch === 'C' ? 0.9 : 0.75), true, ch === 'C' ? 1 : 0.82); note(INS.bassStac, root - 12, t, {bus: bass, gain: ch === 'C' ? 0.75 : 0.6, dur: Math.min(room, beat / 2) * 0.9}); }
        }
        // ---- drums
        for (let q = 0; q < 16; q++) {
          const t = T + q * beat / 4 + hj(3); if (inStop(t)) continue;
          const air = inFlight(t), fill = last && q >= 8 && !breakdown && (b + ph) % 2 === 0;
          if (fill) { // tom fill into the next bar: snare, then toms going down
            if (q % 2 === 0 || X > 0.6) play(q < 10 ? RK.snare : RK.toms[Math.min(RK.toms.length - 1, Math.floor((q - 10) / 2))], t, {gain: hv(0.8, 0.1), pan: (q - 12) * 0.08, rev: 0.15});
            if (q === 15 || q === 8) play(RK.kick, t, {gain: 0.9}); continue; }
          let kick = false, snare = false;
          const rfq = rf[q];
          if (KP === 'rock') { kick = q === 0 || q === 8 || q === 10 || (q === 6 && r() < 0.4) || (q === 14 && r() < 0.25); snare = q === 4 || q === 12; }
          else if (KP === 'punk') { kick = q % 4 === 0; snare = q % 8 === 4 || (q % 4 === 2 && X > 0.6); }
          else if (KP === 'thrash') { const dbl = Bsec && X > 0.75; kick = dbl ? true : q % 4 === 0; snare = dbl ? (q === 4 || q === 12) : q % 4 === 2; }
          else if (KP === 'blast') { kick = true; snare = q % 2 === 1 || Bsec && q % 4 === 2; }
          else { kick = rfq === 'C' || rfq === 'c' || q === 0 || (Bsec && X > 0.8 && q % 2 === 0); snare = breakdown ? q === 8 : q === 4 || q === 12; } // groove: kicks in unison with the chugs
          if (air && q % 4) kick = false;
          if (kick) play(q % 4 === 0 || metal ? RK.kick : RK.kickS.length ? RK.kickS : RK.kick, t, {gain: hv(q % 4 === 0 ? 1 : 0.88, 0.06), dur: metal ? 0.22 : 0.5}); // metal: short, tight kicks
          if (snare) { play(RK.snare, t, {gain: hv(0.95, 0.06), rev: 0.2}); play(RK.room, t, {gain: 0.3}); }
          // cymbals kept to a minimum: closed hats (or ride in the second part) on 8ths, crash only at section starts
          const cymOn = KP === 'blast' ? q % 2 === 0 : KP === 'thrash' ? q % 4 === 0 : q % 2 === 0;
          if (cymOn && !air) { const useRide = Bsec && !metal || breakdown; play(useRide ? (q === 0 ? RK.bell : RK.ride) : (q % 4 === 0 ? RK.hat : RK.hatS), t, {gain: hv(useRide ? 0.3 : q % 4 === 0 ? 0.34 : 0.24, 0.15), pan: 0.25}); }
          if (q === 0 && b % 4 === 0 && b > 0) play(RK.crash, t, {gain: 0.36, pan: -0.35, rev: 0.1});
          if (breakdown && q === 0) play(RK.china, t, {gain: 0.38, pan: 0.4});
        }
      }
      // landings: kick and snare together on the moment, the hardest gets a crash (and a china for metal)
      for (const l of P.lands) { const g = Math.min(1, 0.45 + 0.07 * l.bw); play(RK.kick, l.t, {bus: hits, gain: 0.85 * g}); play(RK.snare, l.t + 0.004, {bus: hits, gain: 0.6 * g});
        if (l === drop) { play(RK.crash, l.t, {bus: hits, gain: 0.5}); if (metal) play(RK.china, l.t + 0.01, {bus: hits, gain: 0.4}); play('ti_2', l.t, {bus: hits, gain: 0.35}); } }
    }
    // swings: the bass slides up while you swing
    for (const s of P.swings) { const b = note(INS.bassSus, 28 + P.keyRoot, s.a, {bus: bass, gain: 0.45, dur: Math.max(0.3, s.b - s.a)}); if (b) b.playbackRate.linearRampToValueAtTime(b.playbackRate.value * 1.33, s.b); }
    // in the air (or on the way down): the music closes up, then opens on the landing; flips get a rising swoosh
    for (const f of P.flights) {
      if (f.b - f.a < 0.2) continue;
      const mf = eng === 'hiphop' ? P.muffle : Math.max(P.muffle, 2400);
      lp.frequency.setValueAtTime(18000, f.a); lp.frequency.exponentialRampToValueAtTime(mf, f.a + Math.min(0.25, (f.b - f.a) * 0.5)); lp.frequency.setValueAtTime(mf, f.b - 0.01); lp.frequency.exponentialRampToValueAtTime(18000, f.b + 0.03);
      if (f.flip && K.x_ambi_swoosh) { const rev = reversed(ctx, K.x_ambi_swoosh), d = Math.min(rev.duration, f.b - f.a + 0.4); play(null, f.b - d, {buf: rev, gain: 0.45, bus: hits}); }
    }
    return ctx.startRendering();
  }

  // 16-bit stereo WAV file from a rendered buffer
  function wav(buf) {
    const ch = buf.numberOfChannels, n = buf.length, out = new DataView(new ArrayBuffer(44 + n * ch * 2));
    const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
    out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * ch * 2, true);
    const d = [...Array(ch)].map((_, c) => buf.getChannelData(c));
    for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < ch; c++, o += 2) out.setInt16(o, Math.max(-1, Math.min(1, d[c][i])) * 32767, true);
    return new Blob([out], {type: 'audio/wav'});
  }

  root.AirBeat = {plan, planLift, liftIntensity, render, wav, _make: makePlan};
})(self);
