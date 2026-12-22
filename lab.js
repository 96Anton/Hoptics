// The 3D lab: walk round your own line, see it on other planets or as one sculpture in time, and build moves nobody has done.
// Loaded the first time it is opened (with stage3d.js, moves.js and three.js). Everything is worked out on the phone.
(function (root) {
  'use strict';
  let C = null, St = null, M0 = null, M = null, raf = 0, on = false, t = 0, last = 0, rate = 0.5, playing = false, mode = 'view', world = 'earth', spinT = 0, pip = null, clip = null, busy = false, halt = false;
  // The builder's own state. pick: null, 'swap' (another move here) or 'add' (what comes next). loop: play the chosen move or the whole line
  let plan = null, sel = 0, pick = null, loopOne = false, past = [], dirty = 0, openName = '', showSaved = false, draftT = 0;
  const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), esc = s => C.esc(s), fmt = (v, d = 2) => C.fmt(v, d), copy = o => JSON.parse(JSON.stringify(o)), H0 = () => clamp((C.store.get().height || 178) / 100, 1.2, 2.2);
  const radio = (attr, list, label, cls = 'chips') => `<div class="labrow ${cls}" role="radiogroup" aria-label="${label}">${list.map(([k, l, onNow]) => `<button role="radio" data-${attr}="${k}" aria-checked="${!!onNow}">${l}</button>`).join('')}</div>`;
  const HTML = `
<div class="labtop"><button id="labBack">‹ Back</button><h2 id="labH"></h2><button id="labSwap"></button></div>
<div class="labstage" id="labStage"><canvas id="labCv" aria-label="3D stage: drag to walk round, pinch to come closer"></canvas>
  <div class="labhud"><b id="labPh"></b><span id="labNum"></span><i id="labInfo"></i></div><video id="labPip" class="hidden" muted playsinline preload="auto" aria-label="Your video, at the same moment"></video>
  <div class="labcams" id="labCams" role="group" aria-label="Camera"><button data-c="side">Side</button><button data-c="front">Front</button><button data-c="back">Behind</button><button data-c="top">Above</button><button data-c="all">All</button><button id="labSpin" aria-label="Freeze and circle once">⟳</button></div>
  <div class="labbusy hidden" id="labBusy"><b id="labPc" role="status"></b><button id="labStop">Stop</button></div></div>
<canvas id="labTl" height="84" role="slider" tabindex="0" aria-label="Timeline: drag to move through the line"></canvas>
<div class="labrow labplay"><button id="labPlay" class="go">Play</button><div class="seg" role="radiogroup" aria-label="Speed"><button role="radio" data-r="1">1×</button><button role="radio" data-r="0.5">½×</button><button role="radio" data-r="0.2">⅕×</button></div><div class="seg hidden" id="labLoop" role="radiogroup" aria-label="Play"><button role="radio" data-l="1">This move</button><button role="radio" data-l="0">Whole line</button></div></div>
<p class="small" id="labMsg" role="status"></p>
<div id="labMake"></div>
<div class="panel labp" id="labLook"><h3>Look</h3><div class="labrow chips" id="labShow" role="group" aria-label="Show"><button data-o="sculpt" aria-pressed="false">Time sculpture</button><button data-o="target" aria-pressed="true">Landing sight</button><button data-o="tails" aria-pressed="true">Comet tails</button><button data-o="path" aria-pressed="true">Path</button></div>
  <h3>Same push, other planet</h3><div class="labrow chips" id="labWorld" role="radiogroup" aria-label="Planet"><button role="radio" data-w="earth">Earth</button><button role="radio" data-w="moon">Moon</button><button role="radio" data-w="mars">Mars</button><button role="radio" data-w="jupiter">Jupiter</button></div><p class="small" id="labWTxt"></p></div>
<div class="panel labp" id="labKeep"><h3>Keep it</h3><div id="labName"></div><div class="labrow"><button id="labVid">Make a video</button><button id="labPic">Make a picture</button></div><p class="small" id="labKeepTxt"></p></div>`;
  const CSS = `#lab{padding-bottom:40px}#lab .labtop{display:flex;align-items:center;gap:10px;margin:6px 0 10px}#lab .labtop h2{flex:1;margin:0;font-size:20px}
.labstage{position:sticky;top:0;z-index:6;border-radius:16px;overflow:hidden;border:1px solid var(--line);background:#060912}.labstage canvas{display:block;width:100%;height:min(52vh,620px);cursor:grab;object-fit:contain}.labstage canvas:active{cursor:grabbing}#lab.making .labstage canvas{height:min(40vh,520px)}
.labhud{position:absolute;left:12px;top:10px;pointer-events:none;font-family:"Chakra Petch",sans-serif;text-shadow:0 1px 6px #000}.labhud b{display:block;font-size:19px;color:var(--cy)}.labhud span{font-size:14px;color:#dfe8ff;white-space:pre}.labhud i{display:block;font:700 17px "Chakra Petch",sans-serif;color:var(--li)}
#labPip{position:absolute;right:10px;top:10px;width:24%;max-width:150px;border-radius:10px;border:1px solid rgba(255,255,255,.35)}
.labcams{position:absolute;left:8px;right:8px;bottom:6px;display:flex;gap:4px}.labcams button{flex:1 1 auto;min-width:0;min-height:44px;padding:0 6px;font-size:14px;border:0;border-radius:10px;background:rgba(10,15,34,.62);color:#dfe8ff}.labcams button:focus-visible{outline:2px solid var(--cy);outline-offset:-2px}
.labbusy{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;background:rgba(6,9,18,.72);z-index:2}.labbusy.hidden{display:none}.labbusy b{font:700 20px "Chakra Petch",sans-serif}
#labTl{display:block;width:100%;height:84px;margin:8px 0;border-radius:12px;background:#0c1124;border:1px solid var(--line);touch-action:none;cursor:ew-resize}
.labrow{display:flex;flex-wrap:wrap;gap:8px;margin:0;align-items:center}.labplay{margin:8px 0}.labplay .seg{display:flex;flex:1 1 150px}.labplay .seg button{white-space:nowrap}
.labp{margin-top:12px;gap:10px}.labp h3{margin:0;font-size:17px}.labp .small{margin:0}
#lab .chips{display:flex;gap:6px}#lab .chips button{flex:1 1 auto;width:auto;min-width:0;min-height:44px;padding:8px 12px;font-size:15px}
#lab [aria-pressed=true],#lab .chips [aria-checked=true]{border-color:var(--cy);color:var(--cy);background:rgba(62,242,255,.08)}
.mkhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.mkhead h3{flex:1 1 auto}.mkhead button{min-height:44px;padding:6px 12px;font-size:14px}
.mksteps{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.mksteps button{min-height:44px;padding:8px 14px}.mksteps .go{padding:8px 14px}
.mkrow{display:grid;grid-template-columns:1fr auto;gap:0 10px}.mkrow input[type=range]{grid-column:1/-1;width:100%;accent-color:var(--cy);height:36px;margin:0;min-height:0;padding:0}.mkrow b{font-family:"Chakra Petch",sans-serif}
.mkbar{height:8px;border-radius:8px;background:#1b2445;position:relative;overflow:hidden}.mkbar i{position:absolute;inset:0 auto 0 0;background:var(--cy);border-radius:8px}.mkbar u{position:absolute;top:0;bottom:0;width:3px;background:var(--li)}
#mkName{width:100%;background:#0c1124;color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:12px;font-size:17px;margin-bottom:8px}#mkNeed .small b{color:var(--li)}`;
  // Moves to pick from. The names say only what the pick itself decides: how many flips, which way and how many twists
  // are chosen below, so a name never promises "back" when you can still make it a front.
  const PRE = [
    ['Jump', {start: {y: .6}, steps: [{gap: 2.2, pop: .28}]}], ['Flip', {steps: [{gap: -.2, pop: .55, flips: 1, dir: 'back'}]}], ['Double flip', {steps: [{gap: .6, pop: 1.05, flips: 2, dir: 'back'}]}],
    ['Twisting flip', {steps: [{gap: -.3, pop: .75, flips: 1, dir: 'back', twist: 1, shape: 'layout'}]}], ['Cork', {steps: [{gap: .6, pop: .8, flips: 1, dir: 'back', twist: 1, shape: 'cork'}]}], ['Spin jump', {steps: [{gap: 1.6, pop: .45, twist: 1}]}],
    ['Bar swing', {steps: [{from: 'bar', gap: 2.6, bar: 2.5}]}], ['Flip with run-up', {steps: [{from: 'run', speed: 4, gap: 2, pop: .7, flips: 1, dir: 'back'}]}], ['Wall flip', {steps: [{from: 'run', speed: 3.4, via: 'wall', flips: 1, dir: 'back', gap: -1.9}]}], ['Kong', {steps: [{from: 'run', speed: 4.8, via: 'kong', h: 1, gap: 4.6}]}]];
  const firstOnly = p => !!p.via || p.from === 'run'; // these need a run-up, so they only work as the first move of a line
  // The full name of a move, from what is chosen: "Double back flip + 2 twists", "Bar swing + side flip"
  const nameOf = s => {
    const t = s.twist || 0, tw = t ? `${t === .5 ? '½ twist' : t === 1 ? '1 twist' : `${t % 1 ? Math.floor(t) + '½' : t} twists`}` : '', n = s.flips || 0, many = ['', '', 'double ', 'triple ', 'quad '][n] || '', cork = s.shape === 'cork' && n;
    const flip = !n ? '' : cork ? many + 'cork' : many + ({front: 'front', back: 'back', side: 'side'}[s.dir || 'front']) + ' flip', L = [];
    if (s.via === 'kong') L.push('kong'); else if (s.from === 'bar') L.push('bar swing'); else if (s.via === 'wall') L.push(n === 1 && !cork ? `wall ${s.dir === 'back' || !s.dir ? '' : s.dir + ' '}flip` : 'wall'); else if (!n) L.push('jump');
    if (flip && !(s.via === 'wall' && n === 1 && !cork)) L.push(flip); if (tw && !(cork && n === 1 && t === 1)) L.push(tw); const q = L.join(' + '); return q[0].toUpperCase() + q.slice(1);
  };
  const labelOf = q => { if (q.from !== 'clip') return nameOf(q); const o = (baseOf(clip) || {}).own || {}; return (q.flips || 0) === (o.flips || 0) && (q.twist || 0) === (o.twist || 0) && (!q.flips || q.dir === o.dir) ? (q.gapAdd || q.pop != null || q.dyAdd ? 'Yours, changed' : 'Yours') : 'Yours as ' + nameOf(q).toLowerCase(); };
  const lineName = () => plan.steps.map(nameOf).join(' → ');

  // ---------- your clip as a motion ----------
  function fromClip(R) {
    if (R._mot) return R._mot; const P = C.dispPose(R), com = P.map(f => Engine3D.centreOfMass3(f)), S = R.series, n = P.length, fl = R.moves.filter(m => C.good(m) && m.kind === 'flight' && m.duration >= 0.15), sf = C.surfacesOf(R), list = Array.isArray(sf) ? sf : sf.list || sf.out || [];
    const floors = list.filter(s => s.kind === 'floor').map(s => s.pt[1]), low = P.map((f, i) => (S[i].est ? 1e9 : Math.min(f[29][1], f[30][1], f[31][1], f[32][1]))).sort((a, b) => a - b), ground = floors.length ? Math.min(...floors) - 0.03 : low[Math.floor(low.length * 0.02)], surf = [];
    for (const s of list) { const xs = s.pts.map(p => p[0]), zs = s.pts.map(p => p[2]), w = Math.max(...xs) - Math.min(...xs), d = Math.max(...zs) - Math.min(...zs), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cz = (Math.max(...zs) + Math.min(...zs)) / 2; if (s.kind === 'top') surf.push({type: 'box', seen: 1, x: cx, z: cz, y: s.pt[1] - 0.03, w: w + 0.7, d: d + 0.8}); else if (s.kind === 'wall') surf.push({type: 'wall', seen: 1, x: s.pt[0] - s.n[0] * 0.12, z: s.pt[2] - s.n[2] * 0.12, y: s.pt[1] + 0.8, w: 0.08, h: Math.min(1.8, Math.max(0.6, s.pt[1] + 0.8 - ground)), d: 1.6, yaw: Math.atan2(-s.n[2], s.n[0])}); else if (s.kind === 'rail') surf.push({type: 'rail', a: [s.pt[0] - s.n[2] * 0.9, s.pt[1] + 0.05, s.pt[2] + s.n[0] * 0.9], b: [s.pt[0] + s.n[2] * 0.9, s.pt[1] + 0.05, s.pt[2] - s.n[0] * 0.9]}); }
    const NM = {feet: 'Ground', swing: 'Swing', hands: 'Hands', mixed: 'Hands and feet', contact: 'Moving'}; return R._mot = at60({fs: R.fs || 60, P, com, ground, surf, flights: fl.map(m => [m.a, m.b]), own: fl.map(m => { let tw = 0, tk = 1; for (let i = m.a; i < m.b; i++) { tw += S[i].twist * (S[i + 1].t - S[i].t); tk = Math.min(tk, S[i].tuck || 1); } const h = Math.round(Math.abs(tw) / Math.PI) / 2; return {flips: m.flipTurns || 0, twist: Math.abs(tw) / Math.PI > 0.8 ? Math.min(4, h) : 0, ...(m.flipTurns ? {dir: m.totalFlip > 0 ? 'back' : 'front', shape: tk < 0.6 ? 'tuck' : tk < 0.78 ? 'pike' : 'layout'} : {})}; }), phases: R.moves.map(m => ({a: m.a, b: m.b, name: m.kind === 'flight' ? (m.flipTurns ? (m.flipTurns > 1 ? `${m.flipTurns} flips` : 'Flip') : 'Flight') : NM[m.kind] || ''})), speed: S.map(s => s.speed), force: S.map(s => s.forceS), height: com.map(c => c[1]), times: S.map(s => s.time)});
  }
  // One frame rate for everything here: 60 a second
  function at60(m) {
    if (Math.abs(m.fs - 60) < 0.5) return m; const n = m.P.length, k = m.fs / 60, N = Math.floor((n - 1) / k) + 1, mv = q => Math.min(N - 1, Math.round(q / k)), num = v => Array.from({length: N}, (_, i) => { const f = i * k, a = Math.floor(f), b = Math.min(n - 1, a + 1); return v[a] + (v[b] - v[a]) * (f - a); }), pt = v => Array.from({length: N}, (_, i) => { const f = i * k, a = Math.floor(f), b = Math.min(n - 1, a + 1), w = f - a; return v[a].map((q, c) => q + (v[b][c] - q) * w); });
    const J = m.P[0].length, cols = Array.from({length: J}, (_, j) => pt(m.P.map(f => f[j]))); return {...m, fs: 60, P: Array.from({length: N}, (_, i) => cols.map(c => c[i])), com: pt(m.com), flights: m.flights.map(f => f.map(mv)), phases: m.phases.map(p => ({...p, a: mv(p.a), b: mv(p.b)})), speed: num(m.speed), force: num(m.force), height: num(m.height), times: num(m.times)};
  }
  const usable = R => { const m = fromClip(R); return m.flights.filter(f => f[0] >= 6 && f[1] < m.P.length - 3 && f[1] - f[0] >= m.fs * 0.2); };
  let which = -1; // which jump of the clip is being changed
  const baseOf = R => { const m = fromClip(R), U = usable(R), f = U[which] || U.slice().sort((p, q) => q[1] - q[0] - p[1] + p[0])[0]; if (!f) return null; const B = {}, L = (a, b) => { const v = m.P.map(q => Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1], q[a][2] - q[b][2])).sort((x, y) => x - y); return v[v.length >> 1]; }, mid = (a, b, q) => [0, 1, 2].map(k => (q[a][k] + q[b][k]) / 2), sp = m.P.map(q => { const a = mid(11, 12, q), b = mid(23, 24, q); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }).sort((x, y) => x - y); Object.assign(B, {sp: sp[sp.length >> 1], sw: L(11, 12) / 2, hw: L(23, 24) / 2, ua: (L(11, 13) + L(12, 14)) / 2, fa: (L(13, 15) + L(14, 16)) / 2, th: (L(23, 25) + L(24, 26)) / 2, sh: (L(25, 27) + L(26, 28)) / 2}); const before = m.flights.filter(q => q[1] < f[0]).pop(); return {P: m.P, com: m.com, a: f[0], b: f[1], from: before ? before[1] + 1 : 0, fs: m.fs, bones: B, k: U.indexOf(f), own: m.own[m.flights.indexOf(f)] || {flips: 0, twist: 0}}; };
  const mineAs = () => { const b = baseOf(clip); return {name: '', base: true, steps: [{from: 'clip', ...(b ? b.own : {flips: 0, twist: 0})}]}; };

  // ---------- open and close ----------
  async function open(core, o) {
    C = core; if (!o.keep) which = -1; const sec = $('lab'); if (!sec.firstElementChild) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); sec.innerHTML = HTML; wire(); }
    C.show('lab'); setTimeout(() => $('lab').scrollIntoView({block: 'start'}), 30); saveDraft(); clip = o.R || null; mode = o.mode || (clip ? 'view' : 'make'); say(''); world = 'earth'; dirty = 0;
    if (!St) { try { St = new HopStage.Stage($('labCv')); } catch (e) { for (const id of ['labTl', 'labMake', 'labLook', 'labKeep']) $(id).classList.add('hidden'); $('labH').textContent = '3D lab'; say('This browser cannot show 3D here. Try the latest Chrome, Edge, Safari or Firefox.'); return; } St.ongrab = () => { spinT = 0; St.auto = false; }; }
    St.world('earth'); setO('sculpt', false); on = true; rate = 0.5; setRate(); past = []; pick = null; sel = 0; loopOne = false; showSaved = false; openName = '';
    if (mode === 'make') { const d = clip ? null : HopSig.cleanMoves([C.store.get().moveDraft])[0]; if (clip) plan = mineAs(); else if (d) { plan = {name: d.name === '-' ? '' : d.name, start: d.start, steps: d.steps}; openName = plan.name; } else { plan = {name: '', ...copy(PRE[1][1])}; pick = 'first'; } rebuild(true); if (d) say('Here is the line you were working on.'); }
    else { M0 = fromClip(clip); use(M0, true); const f = M0.flights[0]; t = f ? Math.max(0, f[0] - M0.fs * 0.5) : 0; }
    heads(); playing = true; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function stop() { saveDraft(); on = false; playing = false; halt = true; cancelAnimationFrame(raf); const v = $('labPip'); if (v) { v.pause(); if (pip) { URL.revokeObjectURL(pip); pip = null; } v.removeAttribute('src'); v.load(); } }
  function close() { stop(); if (clip) C.show('res'); else C.goHome(); }
  // The line you are working on is kept on the phone, so a phone call or a wrong tap does not throw it away
  function saveDraft() { clearTimeout(draftT); if (!on || mode !== 'make' || !plan || plan.base || pick === 'first') return; const d = C.store.get(), q = {name: (plan.name || '').trim() || '-', start: plan.start || {y: 0}, steps: plan.steps}; if (JSON.stringify(d.moveDraft) === JSON.stringify(q)) return; d.moveDraft = copy(q); C.store.set(d); }
  const say = x => { $('labMsg').textContent = x; };
  function heads() {
    const mk = mode === 'make'; $('lab').classList.toggle('making', mk); $('labH').textContent = mk ? (clip ? 'Change this move' : 'Move builder') : 'Your line in 3D'; const b = $('labSwap'); b.classList.toggle('hidden', !clip); b.textContent = mk ? 'Your line' : 'Change this move'; $('labMake').innerHTML = ''; $('labName').innerHTML = ''; if (mk) maker();
    const v = $('labPip'); if (!mk && C.S.play) { if (!pip) { pip = URL.createObjectURL(C.S.play); v.src = pip; } v.classList.remove('hidden'); } else { v.pause(); v.classList.add('hidden'); }
    for (const x of $('labWorld').children) x.setAttribute('aria-checked', x.dataset.w === world); worldText(); loopUi(); $('labKeepTxt').textContent = mk ? 'The video shows the whole line, from the camera and at the speed you have picked.' : 'The video is made from the camera and at the speed you have picked.';
  }
  function use(m, first) { M = m; St.load(m); if (first) { St.o.follow = true; St.look(0.35, 0.14, 4.4); St.snap = true; } if (St.o.sculpt) { St.sculpture(true); swing0 = St.rolled ? Math.atan2(-St.rolled[2], St.rolled[0]) : way(); if (St.auto) St.fit(); } drawTl(); }
  function setO(k, v) {
    if (k === 'sculpt') { St.sculptOn = v; St.o.sculpt = v; if (M) { St.sculpture(v); St.o.body = true; spinT = 0; if (v) { playing = false; St.auto = true; swing0 = St.rolled ? Math.atan2(-St.rolled[2], St.rolled[0]) : way(); swingT = 0; St.look(swing0 + 0.25, 0.12); St.fit(); St.snap = false; } else { St.o.follow = true; St.v.dist = 4.4; } } } else St.o[k] = v;
    const b = $('labShow').querySelector(`[data-o=${k}]`); if (b) b.setAttribute('aria-pressed', !!v);
  }
  function setRate() { for (const b of $('lab').querySelectorAll('[data-r]')) b.setAttribute('aria-checked', +b.dataset.r === rate); }
  function loopUi() { const n = mode === 'make' && plan ? plan.steps.length : 1; if (n < 2) loopOne = false; $('labLoop').classList.toggle('hidden', n < 2); for (const b of $('labLoop').children) b.setAttribute('aria-checked', (b.dataset.l === '1') === loopOne); }
  // keep: the plan changed while another planet was showing, so the camera and the moment stay where they are
  function setWorld(k, keep) {
    world = k; if (!keep) St.world(k); if (k === 'earth') use(M0); else { const w = HopMoves.worldify(M0, HopStage.WORLDS[k].g); if (w) { if (M0.speed) HopMoves.numbers(w); use(w); } }
    for (const x of $('labWorld').children) x.setAttribute('aria-checked', x.dataset.w === k);
    if (!keep) { const f = M.flights.slice().sort((a, b) => b[1] - b[0] - a[1] + a[0])[0]; t = f ? Math.max(0, f[0] - M.fs * 0.4) : 0; playing = !St.o.sculpt; if (k !== 'earth') { rate = 1; setRate(); if (!St.o.sculpt) { St.v.dist = clamp(3.6 + (M.info ? M.info.high * 0.9 : 0), 4, 11); St.v.yaw = way() + 0.25; St.v.pitch = 0.1; } } St.snap = true; loopOne = false; loopUi(); }
    worldText();
  }
  function worldText() { const i = M && M.info, el = $('labWTxt'), nf = $('labInfo'), your = mode === 'view' ? 'Your longest flight' : 'The longest flight'; nf.textContent = ''; if (!M || !M.flights.length) { el.textContent = 'Needs a jump to send into space.'; return; } if (!i || world === 'earth') { el.textContent = `${your}, flown again with another planet’s gravity.`; return; } const n = HopStage.WORLDS[world].name; el.textContent = `${n}: ${fmt(i.T, 1)} s in the air instead of ${fmt(i.T0, 1)}. The body travels ${fmt(i.dist, 1)} m (${fmt(i.dist0, 1)} m on Earth) and rises ${fmt(i.high, 1)} m.`; nf.textContent = `${n}  ${fmt(i.dist, 1)} m · ${fmt(i.T, 1)} s`; }

  // ---------- time ----------
  // The part that plays: the whole line, or the chosen move from just before it leaves until just after it lands
  function part() { const n = M.P.length - 1; if (!loopOne || mode !== 'make' || !M0.steps || !M0.steps[sel] || world !== 'earth') return [0, n]; const st1 = M0.steps[sel], f = st1.f, p = sel ? M0.steps[sel - 1].f[1] : 0; return [sel ? Math.max(p, Math.min(f[0] - 60, st1.a)) : 0, Math.min(n, f[1] + 45)]; }
  function loop(now) {
    // left through the menu: stop drawing
    if (!on) return; if ($('lab').classList.contains('hidden')) { stop(); return; } raf = requestAnimationFrame(loop);
    if (busy) return; const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; if (!M) return;
    if (dirty && now > dirty) { dirty = 0; rebuild(); }
    const [a, b] = part(); if (playing) { t += dt * rate * M.fs; if (t >= b || t < a) t = a; } if (spinT > 0) { St.v.yaw += dt * 1.45; spinT -= dt; if (spinT <= 0) playing = spinWas; }
    if (St.o.sculpt && St.auto) { swingT += dt; St.v.yaw = swing0 + swing(swingT); St.fit(); } St.playing = playing; St.frame(t); hud(); if (mode === 'view') sync(); drawTl();
  }
  let spinWas = false, swing0 = 0, swingT = 0; const swing = s => 0.25 + 0.75 * Math.sin(s * 0.55); // the sculpture turns gently back and forth, never end-on
  function sync() { const v = $('labPip'); if (!M0.times || v.readyState < 1) return; const away = world !== 'earth'; v.classList.toggle('hidden', away); if (away) { if (!v.paused) v.pause(); return; } const want = M0.times[clamp(Math.round(t), 0, M0.times.length - 1)]; if (playing && v.paused) v.play().catch(() => {}); if (!playing && !v.paused) v.pause(); if (playing && v.playbackRate !== rate) v.playbackRate = rate; if (Math.abs(v.currentTime - want) > (playing ? 0.12 : 0.02) && !v.seeking) v.currentTime = want; }
  function hud() { const i = clamp(Math.floor(t), 0, M.P.length - 1), p = (M.phases || []).find(q => i >= q.a && i <= q.b); $('labPh').textContent = p ? p.name : ''; $('labNum').textContent = [M.speed && `${fmt(M.speed[i], 1)} m/s`, M.height && `${fmt(M.com[i][1] - M.ground, 2)} m up`].filter(Boolean).join('   '); }
  function drawTl() {
    const c = $('labTl'), d = Math.min(2, root.devicePixelRatio || 1), W = c.clientWidth, H = 84; if (!W || !M) return; if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); } const x = c.getContext('2d'), n = M.P.length, X = i => i / (n - 1) * W; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
    (M.phases || []).forEach((p, k) => { const a = X(p.a), b = X(Math.min(n - 1, p.b + 1)), air = (M.flights || []).some(f => p.a >= f[0] - 2 && p.b <= f[1] + 2), now = t >= p.a && t <= p.b + 1; x.fillStyle = air ? (now ? 'rgba(255,62,165,.5)' : 'rgba(255,62,165,.2)') : now ? 'rgba(62,242,255,.34)' : k % 2 ? 'rgba(62,242,255,.10)' : 'rgba(62,242,255,.05)'; x.fillRect(a, 0, b - a - 1, 20); if (b - a > 30) { x.save(); x.beginPath(); x.rect(a, 0, b - a - 3, 20); x.clip(); x.fillStyle = '#dfe8ff'; x.font = '600 11px Barlow, sans-serif'; x.fillText(p.name, a + 4, 14); x.restore(); } });
    const line = (v, col, max) => { if (!v) return; x.strokeStyle = col; x.lineWidth = 1.6; x.beginPath(); for (let k = 0; k <= W; k += 2) { const q = v[Math.round(k / W * (n - 1))], y = H - 5 - clamp((q || 0) / max, 0, 1) * (H - 34); k ? x.lineTo(k, y) : x.moveTo(k, y); } x.stroke(); };
    const hs = M.com.map(q => q[1] - M.ground); line(M.force, '#ff8a3e', 8); line(hs, '#c4ff3e', Math.max(2, ...hs)); line(M.speed, '#3ef2ff', 8); x.font = '600 10px Barlow, sans-serif'; [['force', '#ff8a3e'], ['height', '#c4ff3e'], ['speed', '#3ef2ff']].forEach(([l, q], k) => { x.fillStyle = q; x.fillText(l, 6 + k * 42, 33); });
    const px = X(clamp(t, 0, n - 1)); x.fillStyle = '#fff'; x.fillRect(px - 1, 0, 2, H); x.beginPath(); x.arc(px, 24, 4, 0, 7); x.fill();
  }

  // ---------- making moves ----------
  const TIP = 'This shows what physics allows, not what is safe to try.';
  function best() { const h = (C.store.get().history || []), mx = k => { const v = h.map(q => q[k]).filter(q => Number.isFinite(q) && q > 0); return v.length ? Math.max(...v) : null; }; return {air: mx('longest'), height: mx('jump'), spin: mx('rot')}; }
  // Undo: a picture of the plan before every change (one per slider drag)
  function mark() { const s = JSON.stringify({plan, sel, which, openName, pick: pick === 'first' ? pick : null}); if (past[past.length - 1] !== s) past.push(s); if (past.length > 60) past.shift(); }
  function undo() { if (!past.length) return; const o = JSON.parse(past.pop()); plan = o.plan; sel = o.sel; which = o.which; openName = o.openName; pick = o.pick; rebuild(); maker(); }
  function rebuild(first) {
    const b = plan.base && clip ? baseOf(clip) : null; if (plan.base && !b) { say('No clear jump was found in this clip, so there is nothing to change. Pick a move instead.'); plan = {name: '', ...copy(PRE[0][1])}; pick = 'first'; }
    let m; try { m = HopMoves.build({H: H0(), ...plan}, plan.base ? {base: b, bones: b.bones} : {}); if (m.P.some(f => !Number.isFinite(f[0][0]))) throw new Error('numbers'); } catch (e) { console.warn('move', e); say('That combination does not work. Undo it, or try a smaller change.'); return; }
    M0 = m; if (world !== 'earth') setWorld(world, true); else use(m, first); t = first ? 0 : Math.min(t, M.P.length - 2); need(); loopUi(); clearTimeout(draftT); draftT = setTimeout(saveDraft, 1200);
  }
  const M_t = i => fromClip(clip).times[i];
  // the way the move travels, seen from above
  const way = () => { let f = null; for (const q of M.flights || []) if (t <= q[1] + 5) { f = q; break; } f = f || (M.flights || [])[M.flights.length - 1]; const a = M.com[f ? f[0] : 0], b = M.com[f ? f[1] : M.com.length - 1], dx = b[0] - a[0], dz = b[2] - a[2], y = Math.hypot(dx, dz) > 0.35 ? Math.atan2(-dz, dx) : 0; return mode === 'view' || Math.cos(y) >= 0 ? y : y + Math.PI; };
  function choose(k, watch) { sel = clamp(k, 0, plan.steps.length - 1); pick = null; if (plan.steps.length > 1) loopOne = true; maker(); if (watch !== false) { t = part()[0]; if (St.o.sculpt) setO('sculpt', false); playing = true; } }
  // Another move in this place. The line around it stays; only a move that is a whole start of its own (run, wall, bar) sets the start again.
  function put(k, p) { const s = copy(p[1].steps[0]), old = plan.steps[k]; if (k > 0) { if (s.from === 'run') delete s.from; delete s.speed; } else if (firstOnly(s) || s.from === 'bar') plan.start = {y: 0}; else if (p[1].start && plan.steps.length === 1) plan.start = copy(p[1].start); if (old && old.land) s.land = old.land; if (old && old.flips && s.flips && old.dir && s.shape !== 'cork') s.dir = old.dir; plan.steps[k] = s; }
  // More flips or twists need more time in the air: the jump, or the bar, goes up to what they need (never down)
  const airFor = s => Math.max((s.flips || 0) / 2.3, (s.twist || 0) / 3.6);
  function lift(s, k, now) {
    const T = airFor(s), P2 = v => Math.ceil(v * 20) / 20; if (!T || s.via) return; if (s.from !== 'bar') { const p = Math.max(s.flips ? (s.from === 'clip' ? .45 : .55) : .3, Math.min(2, 9.81 * T * T / 8)); if (p > now) s.pop = P2(p); return; }
    const top = k ? 3.4 : 6, q = {H: H0(), start: plan.start, steps: copy(plan.steps.slice(0, k + 1))}, z = q.steps[k]; for (let b = s.bar || 2.5; ; b += .2) { z.bar = Math.min(top, b); const m = HopMoves.build(q).steps[k]; if (m.air >= T || b >= top) { s.bar = Math.round(z.bar * 10) / 10; break; } }
  }
  const sg = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v), 1)} m`, m1 = v => `${fmt(v, 1)} m`, m2 = v => `${fmt(v, 2)} m`, up = v => (Math.abs(v) < .05 ? 'same level' : `${fmt(Math.abs(v), 1)} m ${v > 0 ? 'higher' : 'lower'}`);
  // The sliders for one move: [id, label, value, lowest, highest, step, text, set]
  function sliders(s, one, own, D) {
    const L = []; if (own) { L.push(['mkGap', 'Longer or shorter', s.gapAdd || 0, -1.5, 3, .1, sg, v => { s.gapAdd = v; }], ['mkPop', 'Jump height', s.pop == null ? (D ? Math.max(.05, D.vy * D.vy / 19.62) : .3) : s.pop, .05, 1.8, .05, m2, v => { s.pop = v; }], ['mkDy', 'Landing height', s.dyAdd || 0, -2, 1, .1, up, v => { s.dyAdd = v; }]); return L; }
    if (one && s.from === 'run') L.push(['mkSpeed', 'Run-up speed', s.speed || 4.2, 2.5, 7, .1, v => `${fmt(v, 1)} m/s`, v => { s.speed = v; }]);
    if (s.from === 'bar') L.push(['mkBar', 'Bar height', s.bar || 2.5, 2.2, one ? 6 : 3.4, .1, m1, v => { s.bar = v; }], ['mkRel', 'Let go', s.release || 42, 15, 75, 1, v => `${Math.round(v)}° past straight down`, v => { s.release = v; }]);
    if (s.via === 'kong') L.push(['mkH', 'Box height', s.h == null ? 1 : s.h, .6, 1.6, .05, m2, v => { s.h = v; }]);
    if (one && !s.via && s.from !== 'bar') L.push(['mkY', 'Start from', plan.start && plan.start.y || 0, 0, 3, .1, v => (v ? `a ${fmt(v, 1)} m box` : 'the floor'), v => { plan.start = {y: v}; }]);
    const w = s.via === 'wall', kg = s.via === 'kong', g = s.gap == null ? (w ? -1.9 : 1.5) : s.gap; L.push(['mkGap', w ? 'Distance back from the wall' : s.from === 'bar' ? 'Distance from the bar' : 'Distance', w ? -g : g, w ? 1.2 : kg ? 3.6 : -1.5, w ? 4 : kg ? 8 : 6, .1, v => (v < 0 ? `${fmt(-v, 1)} m backwards` : m1(v)), v => { s.gap = w ? -v : v; }]);
    if (!s.via) L.push(['mkDy', 'Landing height', s.dy || 0, -3, 1.2, .1, up, v => { s.dy = v; }]); if (!s.via && s.from !== 'bar') L.push(['mkPop', 'Jump height', s.pop == null ? .35 : s.pop, .1, 2, .05, m2, v => { s.pop = v; }]); return L;
  }
  function maker() {
    const keepF = document.activeElement && $('labMake').contains(document.activeElement) ? document.activeElement : null, fk = keepF && (keepF.id ? '#' + keepF.id : Object.entries(keepF.dataset).map(([k, v]) => `[data-${k}="${v}"]`)[0]);
    const s = plan.steps[sel], one = sel === 0, n = plan.steps.length, B = plan.base && clip ? baseOf(clip) : null, own = one && s.from === 'clip', D = own && M0 && M0.steps ? M0.steps[0] : null, saved = C.store.get().moves || [], F = {}; let h = '';
    const rows = L => L.map(([id, label, v, a, b, st, txt, set]) => { F[id] = {set, txt}; return `<label class="mkrow"><span>${label}</span><b id="${id}V">${txt(v)}</b><input type="range" id="${id}" min="${a}" max="${b}" step="${st}" value="${v}"></label>`; }).join('');
    // --- the line ---
    h += `<div class="panel labp"><div class="mkhead"><h3>${n > 1 ? 'Your line' : 'Your move'}</h3>${past.length ? '<button id="mkUndo">↶ Undo</button>' : ''}${!plan.base && saved.length ? `<button id="mkMine" aria-expanded="${showSaved}">My moves (${saved.length})</button>` : ''}${!plan.base && pick !== 'first' ? '<button id="mkNew">Start over</button>' : ''}</div>${showSaved && !plan.base ? '<div id="mkList"></div>' : ''}`;
    if (plan.base && usable(clip).length > 1) h += `<p class="small">Which jump do you want to change?</p>` + radio('w2', usable(clip).map((f, k) => [k, `At ${fmt(M_t(f[0]), 1)} s`, B && B.k === k]), 'Which jump');
    if (pick) {
      const at = pick === 'add' ? n : sel, list = PRE.map((p, k) => [p, k]).filter(([p]) => at === 0 || !firstOnly(p[1].steps[0]));
      h += `<p>${pick === 'first' ? 'Pick a move to start with. Then choose how many flips and twists, which way, how far and how high.' : pick === 'add' ? `What comes after ${esc(labelOf(plan.steps[n - 1]).toLowerCase())}?` : `What do you want instead of ${esc(labelOf(s).toLowerCase())}?`}</p><div class="labrow chips" role="group" aria-label="Moves">${list.map(([p, k]) => `<button data-p="${k}">${p[0]}</button>`).join('')}</div>${pick === 'first' ? '' : '<div class="labrow"><button id="mkNo">Never mind</button></div>'}`;
    } else h += `<div class="mksteps" role="group" aria-label="Moves in the line">${plan.steps.map((q, k) => `<button data-s="${k}" aria-pressed="${k === sel}">${n > 1 ? `${k + 1}. ` : ''}${esc(labelOf(q))}</button>`).join('')}${n < 8 ? '<button id="mkAdd" class="go">+ Add a move</button>' : '<span class="small">Eight moves is the longest line for now.</span>'}</div>`;
    h += '</div>';
    // --- the chosen move ---
    if (!pick) {
      h += `<div class="panel labp"><div class="mkhead"><h3>${n > 1 ? `Move ${sel + 1}: ` : ''}<span id="mkT">${esc(labelOf(s))}</span></h3>${own ? '' : '<button id="mkSwap">Swap</button>'}${n > 1 && !(one && own) ? '<button id="mkDel">Remove</button>' : ''}</div>`;
      h += rows(sliders(s, one, own, D));
      if (s.via !== 'kong') {
        const was = {pop: s.pop, bar: s.bar}, more = () => { for (const q of ['pop', 'bar']) if (was[q] === undefined) delete s[q]; else s[q] = was[q]; lift(s, sel, was.pop != null ? was.pop : D ? D.vy * D.vy / 19.62 : .35); }; // from the height before this drag
        h += rows([['mkFl', 'Flips', s.flips || 0, 0, 4, 1, v => (v ? String(v) : 'none'), v => { s.flips = v; if (v) s.dir = s.dir || 'back'; else delete s.shape; more(); }]]);
        if (s.flips) h += radio('d', [['front', 'Front'], ['back', 'Back'], ['side', 'Side']].map(([k, l]) => [k, l, (s.dir || 'front') === k]), 'Which way it flips');
        h += rows([['mkTw', 'Twists', s.twist || 0, 0, 4, .5, v => (v % 1 ? `${v > 1 ? Math.floor(v) : ''}½` : v ? String(v) : 'none'), v => { s.twist = v; more(); }]]);
        if (s.flips) { h += radio('sh', [['tuck', 'Tuck'], ['pike', 'Pike'], ['layout', 'Straight'], ['cork', 'Cork']].map(([k, l]) => [k, l, (s.shape || 'tuck') === k]), 'Body shape'); if ((s.shape || 'tuck') === 'tuck' || s.shape === 'pike') h += rows([['mkTi', 'How tight', s.tight == null ? .7 : s.tight, 0, 1, .05, () => spinTxt(), v => { s.tight = v; }]]); }
      }
      if (sel < n - 1) h += `<label class="switch"><input type="checkbox" id="mkFlow" ${s.land === 'flow' ? 'checked' : ''}> Straight into the next move, without stopping</label>`;
      if (n > 1 && !plan.base && !plan.steps.some(q => q.via)) h += `<div class="labrow">${sel > 0 ? '<button id="mkUp">‹ Earlier</button>' : ''}${sel < n - 1 ? '<button id="mkDown">Later ›</button>' : ''}</div>`;
      h += '</div><div class="panel labp" id="mkNeed"></div>';
    }
    $('labMake').innerHTML = h;
    // --- what the buttons do ---
    const box = $('labMake'), hit = (id, f) => { const e = $(id); if (e) e.addEventListener('click', f); }, all = (sl, f) => { for (const b of box.querySelectorAll(sl)) b.addEventListener('click', () => f(b.dataset)); }, go = () => { rebuild(); maker(); };
    for (const id in F) { const e = $(id); let held = false; e.addEventListener('input', () => { if (!held) { mark(); held = true; } F[id].set(+e.value); dirty = performance.now() + 90; $(id + 'V').textContent = F[id].txt(+e.value); relabel(); }); e.addEventListener('change', () => { const first = past.length === 1; held = false; if (first || id === 'mkFl' || id === 'mkTw') { if (dirty) { dirty = 0; rebuild(); } maker(); } }); } // flips and twists can raise the jump and bring up more choices
    hit('mkUndo', undo); hit('mkMine', () => { showSaved = !showSaved; maker(); }); hit('mkNo', () => { pick = null; maker(); }); hit('mkSwap', () => { pick = 'swap'; maker(); }); hit('mkAdd', () => { pick = 'add'; maker(); });
    hit('mkNew', () => { mark(); plan = {name: '', ...copy(PRE[1][1])}; sel = 0; openName = ''; pick = 'first'; const d = C.store.get(); if (d.moveDraft) { delete d.moveDraft; C.store.set(d); } rebuild(true); maker(); playing = true; });
    all('[data-p]', q => { const p = PRE[+q.p]; mark(); if (pick === 'first') { plan = {name: '', ...copy(p[1])}; sel = 0; pick = null; rebuild(true); maker(); playing = true; return; } let k = sel; if (pick === 'add') { k = plan.steps.length; plan.steps[k - 1].land = 'flow'; } put(k, p); pick = null; sel = k; rebuild(); choose(k); });
    all('[data-w2]', q => { mark(); which = +q.w2; plan = mineAs(); sel = 0; rebuild(true); maker(); playing = true; });
    all('[data-s]', q => choose(+q.s)); all('[data-sh]', q => { mark(); s.shape = q.sh; go(); });
    all('[data-d]', q => { mark(); s.dir = q.d; go(); });
    hit('mkDel', () => { mark(); plan.steps.splice(sel, 1); if (plan.steps.length) delete plan.steps[plan.steps.length - 1].land; sel = Math.max(0, sel - 1); rebuild(); choose(sel); });
    const swap = k => { mark(); const L = plan.steps, a = L[sel], b = L[k], la = a.land, lb = b.land, run = L[0].from === 'run' ? L[0].speed || 4.2 : 0; if (run) { delete L[0].from; delete L[0].speed; } L[sel] = b; L[k] = a; const land = (o, v) => { if (v === undefined) delete o.land; else o.land = v; }; land(b, la); land(a, lb); if (run && L[0].from !== 'bar') { L[0].from = 'run'; L[0].speed = run; } rebuild(); choose(k); }; hit('mkUp', () => swap(sel - 1)); hit('mkDown', () => swap(sel + 1));
    if ($('mkFlow')) $('mkFlow').addEventListener('change', e => { mark(); s.land = e.target.checked ? 'flow' : 'stick'; go(); });
    if (showSaved) mine(); keep(); need(); loopUi(); if (fk) { const e = box.querySelector(fk); if (e) e.focus({preventScroll: true}); }
  }
  function relabel() { const q = $('labMake').querySelector(`[data-s="${sel}"]`), l = labelOf(plan.steps[sel]); if (q) q.textContent = (plan.steps.length > 1 ? `${sel + 1}. ` : '') + l; if ($('mkT')) $('mkT').textContent = l; }
  // --- saving to My moves ---
  function keep() {
    const box = $('labName'); $('labKeep').classList.toggle('hidden', !!pick); if (pick) return;
    if (!$('mkName')) { box.innerHTML = '<input id="mkName" maxlength="40" aria-label="Name of the move"><div class="labrow"><button id="mkSave" class="go"></button><button id="mkCopy" class="hidden">Save as a new one</button></div>'; $('mkName').addEventListener('input', e => { plan.name = e.target.value; keepUi(); }); $('mkSave').addEventListener('click', () => saveMove(false)); $('mkCopy').addEventListener('click', () => saveMove(true)); }
    const i = $('mkName'); if (document.activeElement !== i) i.value = plan.name || ''; i.placeholder = `Name it (${lineName()})`.slice(0, 60); keepUi();
  }
  function keepUi() { const L = C.store.get().moves || [], old = openName && L.some(q => q.name === openName); $('mkSave').textContent = old ? 'Save changes' : 'Save to My moves'; $('mkCopy').classList.toggle('hidden', !old); }
  // A move changed from your clip is saved as a move of its own: same distance, height, flips and twists, with Hoptic's own run-up
  function asOwn() {
    const q = M0.steps[0], s = plan.steps[0], v = Math.abs(q.vx), A = M0.P[q.f[0]], Z = M0.P[q.f[1]], lo = P => Math.min(...[29, 30, 31, 32].map(j => P[j][1])), md = P => [0, 2].map(k => (P[31][k] + P[32][k] + P[29][k] + P[30][k]) / 4), a = md(A), z = md(Z), fw = HopMoves.facing(A), dir = Math.cos(fw) * (z[0] - a[0]) + Math.sin(fw) * (z[1] - a[1]) < 0 ? -1 : 1, far = dir * Math.hypot(z[0] - a[0], z[1] - a[1]), dy = clamp(lo(Z) - lo(A), -3, 1.2);
    return {start: {y: Math.round(clamp(-dy, 0, 3) * 10) / 10}, steps: [{gap: Math.round(clamp(far, -1.5, 6) * 100) / 100, dy: Math.round(dy * 100) / 100, pop: Math.round(clamp(q.vy * q.vy / 19.62, .1, 2) * 100) / 100, flips: s.flips || 0, twist: s.twist || 0, ...(s.flips ? {dir: s.dir || 'front', shape: s.shape || 'tuck'} : {}), ...(v > 2.6 ? {from: 'run', speed: Math.round(clamp(v, 2.5, 7) * 10) / 10} : {}), ...(s.land ? {land: s.land} : {})}, ...plan.steps.slice(1)]};
  }
  function saveMove(asNew) {
    const d = C.store.get(), L = d.moves || [], typed = (plan.name || '').trim(), same = !asNew && openName && L.some(q => q.name === openName); let n = (typed || lineName()).slice(0, 40); const taken = x => L.some(q => q.name === x) && !(same && x === openName); if (taken(n)) { let k = 2; while (taken(`${n.slice(0, 36)} ${k}`)) k++; n = `${n.slice(0, 36)} ${k}`; }
    if (L.length >= 40 && !same) { C.toast('My moves is full (40). Delete one first.'); return; }
    const own = plan.base ? asOwn() : {start: plan.start || {y: 0}, steps: plan.steps}, m = {name: n, date: new Date().toISOString().slice(0, 10), ...copy(own)}; d.moves = same ? L.map(q => (q.name === openName ? m : q)) : [...L, m];
    if (!C.store.set(d)) { C.toast('The browser storage is full, so it was not saved.'); return; }
    if (!plan.base) { plan.name = n; openName = n; } C.toast(same ? `“${n}” is updated.` : plan.base ? `“${n}” is saved in My moves, with a standard run-up. Open it from Build a new move.` : `“${n}” is saved in My moves.`); maker();
  }
  function mine() {
    const L = C.store.get().moves || [], el = $('mkList'); if (!el) return; el.innerHTML = L.map((q, k) => `<div class="srow"><span>${esc(q.name)}</span><span class="v"><button data-o="${k}">Open</button> <button data-x="${k}" aria-label="Delete ${esc(q.name)}">Delete</button></span></div>`).reverse().join('');
    for (const b of el.querySelectorAll('[data-o]')) b.addEventListener('click', () => { const q = L[+b.dataset.o]; mark(); plan = copy({name: q.name, start: q.start, steps: q.steps}); openName = q.name; sel = 0; pick = null; showSaved = false; loopOne = false; rebuild(true); maker(); playing = true; $('labStage').scrollIntoView({behavior: 'smooth', block: 'start'}); });
    for (const b of el.querySelectorAll('[data-x]')) b.addEventListener('click', () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Delete'; } }, 4000); return; } const d = C.store.get(); d.moves = (d.moves || []).filter(q => q.name !== L[+b.dataset.x].name); C.store.set(d); if (!d.moves.length) showSaved = false; maker(); });
  }
  const spinTxt = () => { const q = M0 && M0.steps && M0.steps[sel]; return q && q.spin ? `${fmt(q.spin0, 1)} → ${fmt(q.spin, 1)} turns a second` : ''; };
  function need() { // what the move asks of you, beside the best you have shown on video
    const el = $('mkNeed'), q = M0 && M0.steps && M0.steps[sel], s = plan && plan.steps[sel]; if (!el || !q || !s) return; const b = best(), ti = $('mkTiV'), W = (M0.warn || []).filter(x => x.k === sel || x.k == null).map(x => x.w); if (ti) ti.textContent = spinTxt();
    const row = (l, v, u, d, mine2, max) => { const w = clamp(v / max, 0, 1) * 100, ok = mine2 != null; return `<div><div class="srow"><span>${l}</span><span class="v">${fmt(v, d)} ${u}</span></div><div class="mkbar"><i style="width:${w}%"></i>${ok ? `<u style="left:${clamp(mine2 / max, 0, .985) * 100}%"></u>` : ''}</div>${ok ? `<p class="small">${v <= mine2 * 1.02 ? 'You have shown this much on video' : `Your best on video: <b>${fmt(mine2, d)} ${u}</b>`}</p>` : ''}</div>`; };
    const rise = q.vy > 0 ? q.vy * q.vy / 19.62 : 0, where = {tuck: 'the tuck', pike: 'the pike'}[s.shape || 'tuck'] || 'the air', note = W.includes('inside') ? 'This landing is inside another platform. Change the distance or the height.' : W.includes('through') ? 'The body passes through a platform somewhere in this line. Change a distance or a height.' : W.includes('reach') ? 'The bar is higher than people can jump to. Lower it.' : W.includes('far') ? 'The landing is too far for this swing. Bring it closer or raise the bar.' : W.includes('swing') ? 'This swing has to start above the bar.' : rise > 1.2 && !s.from ? 'Higher than people jump from the floor. Think trampoline.' : q.spin > 5 ? `This spins faster than bodies do. ${s.from === 'bar' ? 'Raise the bar' : 'Jump higher'}, land lower or take away a flip.` : '';
    el.innerHTML = `<h3>What it takes</h3>${note ? `<p class="small"><b>${note}</b></p>` : ''}${row('Time in the air', q.air, 's', 2, b.air, Math.max(1.4, q.air * 1.1))}${row('Jump height', rise, 'm', 2, b.height, Math.max(1.2, rise * 1.1))}${q.spin ? row('Spin from the push-off', q.spin0, 'turns/s', 1, null, Math.max(3.5, q.spin * 1.1)) + row(`Fastest spin, in ${where}`, q.spin, 'turns/s', 1, b.spin, Math.max(3.5, q.spin * 1.1)) : ''}<div class="srow"><span>Landing</span><span class="v">${fmt(q.impact, 1)} m/s</span><span class="c">like coming down from ${fmt(Math.max(0, q.impact * q.impact - q.vx * q.vx) / 19.62, 1)} m</span></div><p class="small">${TIP} Drawn for a body of ${Math.round(H0() * 100)} cm${C.store.get().height ? '' : ' (you have not given your height yet)'}.</p>`;
  }

  // ---------- pictures and video ----------
  // While one is made, everything but Stop is locked, so nothing pressed meanwhile can end up in it
  function lock(v) { busy = v; for (const e of $('lab').children) if (e !== $('labStage')) e.inert = v; $('labCams').inert = v; $('labBusy').classList.toggle('hidden', !v); if (v) { $('labStop').disabled = false; $('labStop').focus(); } else last = 0; }
  async function record() {
    if (busy || C.S.making) return; if (dirty) { dirty = 0; rebuild(); } const cv = $('labCv'), yaw = St.v.yaw, t0 = t; halt = false; C.S.making = true; lock(true); $('labPc').textContent = 'Making the video…'; say(''); let out = null, done = false;
    try {
      if (!root.Mediabunny) await C.AirVideo.loadScript('lib/mediabunny.min.js'); const MB = Mediabunny, sculpt = St.o.sculpt, fps = 30, W = sculpt ? 1280 : 1080, H = sculpt ? 800 : 1350, codec = await MB.getFirstEncodableVideoCodec(['avc', 'vp9', 'av1', 'vp8'], {width: W, height: H}); if (!codec) throw new Error('this browser cannot make videos');
      const mp4 = codec === 'avc' || codec === 'av1', c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), src = new MB.CanvasSource(c, {codec, bitrate: MB.QUALITY_HIGH}); out = new MB.Output({format: mp4 ? new MB.Mp4OutputFormat({fastStart: 'in-memory'}) : new MB.WebMOutputFormat(), target: new MB.BufferTarget()}); out.addVideoTrack(src, {frameRate: fps}); await out.start(); C.AirVideo.awake(true);
      const n = sculpt ? fps * 8 : Math.min(fps * 60, Math.ceil((M.P.length - 1) / M.fs / rate * fps)), im = await C.logo(); St.override = [W, H]; if (!sculpt) St.snap = true;
      for (let i = 0; i < n; i++) {
        if (halt || $('lab').classList.contains('hidden')) throw new Error('stopped');
        if (sculpt) { St.v.yaw = St.auto ? swing0 + 0.25 + 0.75 * Math.sin(i / n * Math.PI * 2) : yaw + i / n * Math.PI * 2; if (St.auto) St.fit(); } else t = i / fps * rate * M.fs;
        St.playing = !sculpt; St.frame(t); x.drawImage(cv, 0, 0, W, H); C.brandOn(x, W, H, im, null); caption(x, W, H); await src.add(i / fps, 1 / fps); if (i % 6 === 0) { $('labPc').textContent = `Making the video… ${Math.round(i / n * 100)}%`; await new Promise(r => setTimeout(r)); }
      }
      src.close(); await out.finalize(); done = true; C.previewVideo(new Blob([out.target.buffer], {type: mp4 ? 'video/mp4' : 'video/webm'}), `hoptics-3d.${mp4 ? 'mp4' : 'webm'}`, '');
    } catch (e) { if (e.message !== 'stopped') say('Could not make the video: ' + (e.message || e)); if (out && !done) try { await out.cancel(); } catch (x) { /* nothing left to undo */ } }
    finally { St.override = null; St.v.yaw = yaw; t = t0; C.AirVideo.awake(false); C.S.making = false; lock(false); }
  }
  function caption(x, W, H) { // the whole name fits: long lines are split between the moves and get smaller
    const nm = mode === 'make' ? (plan.name || lineName()) : '', i = M.info && world !== 'earth' ? `${HopStage.WORLDS[world].name}: ${fmt(M.info.dist, 1)} m, ${fmt(M.info.T, 1)} s` : ''; x.save(); x.textAlign = 'center'; x.shadowColor = '#000'; x.shadowBlur = 12;
    if (nm) { let rows = [], px = 46; for (; px >= 22; px -= 4) { x.font = `700 ${px}px "Chakra Petch", sans-serif`; rows = ['']; for (const w of nm.split(nm.includes(' → ') ? /(?<= →) / : ' ')) { const l = rows[rows.length - 1], q = l ? l + ' ' + w : w; if (l && x.measureText(q).width > W * .92) rows.push(w); else rows[rows.length - 1] = q; } if (rows.length <= (px > 34 ? 1 : 3) && rows.every(r => x.measureText(r).width <= W * .94)) break; }
      x.fillStyle = '#e9f0ff'; rows.forEach((r, k) => x.fillText(r, W / 2, H - (i ? 110 : 60) - (rows.length - 1 - k) * px * 1.22)); }
    if (i) { x.fillStyle = '#c4ff3e'; x.font = '700 40px "Chakra Petch", sans-serif'; x.fillText(i, W / 2, H - 54); } x.restore();
  }
  async function picture() {
    if (busy) return; const cv = $('labCv'), wide = St.o.sculpt, W = wide ? 1920 : 1440, H = wide ? 1280 : 1800; busy = true;
    try { St.override = [W, H]; if (wide && St.auto) St.fit(); St.frame(t); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(cv, 0, 0, W, H); St.override = null; C.brandOn(x, W, H, await C.logo(), null); caption(x, W, H); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .93)); if (!b) throw new Error('not enough memory'); C.previewVideo(b, 'hoptics-3d.jpg', ''); }
    catch (e) { say('Could not make the picture: ' + (e.message || e)); } finally { St.override = null; busy = false; last = 0; }
  }
  function wire() {
    const lab = $('lab'); $('labBack').addEventListener('click', close); $('labStop').addEventListener('click', e => { halt = true; e.target.disabled = true; });
    $('labSwap').addEventListener('click', () => { if (mode === 'view') { const U = usable(clip); which = U.length ? U.map((f, k) => [Math.max(f[0] - t, t - f[1], 0), k]).sort((p, q) => p[0] - q[0])[0][1] : -1; } open(C, {R: clip, mode: mode === 'make' ? 'view' : 'make', keep: true}); });
    $('labPlay').addEventListener('click', () => { if (St && St.o.sculpt) { setO('sculpt', false); playing = false; } playing = !playing; spinT = 0; btn(); }); for (const b of lab.querySelectorAll('[data-r]')) b.addEventListener('click', () => { rate = +b.dataset.r; setRate(); });
    for (const b of $('labLoop').children) b.addEventListener('click', () => { loopOne = b.dataset.l === '1'; loopUi(); t = part()[0]; if (St.o.sculpt) setO('sculpt', false); playing = true; });
    const cams = {side: [0, .12], front: [Math.PI / 2, .12], back: [-Math.PI / 2, .16], top: [0, 1.45]};
    for (const b of $('labCams').querySelectorAll('[data-c]')) b.addEventListener('click', () => { const k = b.dataset.c; spinT = 0; if (k === 'all') { St.v.yaw = way() + 0.12; St.v.pitch = .2; St.fit(); return; } St.auto = false; St.o.follow = !St.o.sculpt; St.v.pan.set(0, 0, 0); if (!St.o.sculpt) St.v.dist = 4.4; St.v.yaw = way() + cams[k][0]; St.v.pitch = cams[k][1]; });
    $('labSpin').addEventListener('click', () => { if (spinT <= 0) spinWas = playing; playing = false; St.auto = false; spinT = Math.PI * 2 / 1.45; btn(); });
    for (const b of $('labShow').children) b.addEventListener('click', () => setO(b.dataset.o, b.getAttribute('aria-pressed') !== 'true')); for (const b of $('labWorld').children) b.addEventListener('click', () => setWorld(b.dataset.w)); $('labVid').addEventListener('click', record); $('labPic').addEventListener('click', picture);
    const tl = $('labTl'), at = e => { const r = tl.getBoundingClientRect(); t = clamp((e.clientX - r.left) / r.width, 0, 1) * (M.P.length - 1); playing = false; btn(); }; tl.addEventListener('pointerdown', e => { tl.setPointerCapture(e.pointerId); at(e); }); tl.addEventListener('pointermove', e => { if (e.buttons || e.pressure > 0) at(e); });
    tl.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); playing = false; t = clamp(Math.round(t) + (e.key === 'ArrowRight' ? 1 : -1), 0, M.P.length - 1); btn(); } });
    setInterval(btn, 400); document.addEventListener('visibilitychange', () => { if (document.hidden) saveDraft(); }); addEventListener('pagehide', saveDraft);
  }
  function btn() { const b = $('labPlay'), tl = $('labTl'); if (!on || !b || !M) return; const w = playing ? 'Pause' : 'Play'; if (b.textContent !== w) b.textContent = w; tl.setAttribute('aria-valuemin', 0); tl.setAttribute('aria-valuemax', M.P.length - 1); tl.setAttribute('aria-valuenow', Math.round(t)); tl.setAttribute('aria-valuetext', `${fmt(t / M.fs, 1)} s, ${$('labPh').textContent}`); }
  root.HopLab = {open, close, _: () => ({St, M, M0, plan, sel, pick, t, past, part, set: v => { t = v; playing = false; }, setWorld, setO, rebuild, fromClip, baseOf})};
})(self);
