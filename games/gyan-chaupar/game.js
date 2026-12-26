// ज्ञान चौपड़: the old Jain "game of knowledge" (snakes and ladders) with questions.
// Virtues are ladders, passions are snakes; a right answer saves you from a snake and
// a lotus square turns a right answer into two steps. Nothing leaves the device.
// All words and questions are in text.<lang>.js (TXT, QUESTIONS), loaded before this file;
// question ids are the same in every language, so a saved game survives a change of language.
{
const LOTUS = '@lotus', LOGO = new URL('../../assets/logo.jpg', document.currentScript.src).href;
const $ = i => document.getElementById(i), NS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const speed = window.GC_SPEED || 1;                          // tests run faster
const wait = ms => new Promise(r => setTimeout(r, ms / speed));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
const KEY = 'gyan-chaupar-1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { return {} } };
const store = o => { try { localStorage.setItem(KEY, JSON.stringify({ ...load(), ...o })) } catch (e) { } };

/* ---------- boards ---------- */
const BOARDS = {
  small: { C: 6, R: 6, top: [], up: { 3: [15, 'vinay'], 9: [21, 'daan'], 17: [29, 'satya'], 23: [34, 'kshama'] },
    down: { 13: [2, 'krodh'], 26: [11, 'maan'], 32: [19, 'maya'], 35: [24, 'lobh'] }, lotus: [2, 5, 7, 8, 11, 14, 18, 20, 22, 25, 28, 30, 31, 33, 36] },
  full: { C: 9, R: 9, top: [7.4, 6.2], up: { 4: [24, 'vinay'], 9: [28, 'daan'], 21: [41, 'satya'], 32: [49, 'ahimsa'], 40: [60, 'maitri'], 51: [69, 'swadhyay'], 55: [74, 'tap'], 64: [81, 'kshama'] },
    down: { 25: [7, 'pramad'], 35: [17, 'jhooth'], 44: [26, 'irshya'], 54: [36, 'krodh'], 63: [43, 'maya'], 70: [52, 'maan'], 79: [59, 'lobh'], 82: [61, 'moh'] },
    lotus: [2, 6, 8, 11, 13, 16, 19, 23, 30, 31, 34, 38, 42, 45, 48, 53, 56, 58, 62, 66, 73, 75, 77, 80, 83] }
};
const U = 100, PAD = 34, TOP = 150;
let B = BOARDS.small, END = 37;
function xy(n) {
  const { C, R, top } = B, g = C * R;
  if (n < 1) return [-.05 * U + PAD + U * .5, PAD + TOP + R * U - U * .5];
  if (n > g) { const c = n === END ? (C - 1) / 2 : top[n - g - 1]; return [PAD + (c + .5) * U, PAD + (n === END ? 78 : 92)] }
  const r = Math.floor((n - 1) / C), i = (n - 1) % C;
  return [PAD + ((r % 2 ? C - 1 - i : i) + .5) * U, PAD + TOP + (R - 1 - r + .5) * U];
}

/* ---------- drawing ---------- */
const S = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.append(e); return e };
function lotus(parent, x, y, r) {
  const g = S('g', { transform: `translate(${x} ${y}) scale(${r / 50})` }, parent);
  [[-62, '#c93a74'], [62, '#c93a74'], [-34, '#e2568c'], [34, '#e2568c'], [0, '#f27fa9']].forEach(([a, f]) =>
    S('path', { d: 'M0 22C-26 2-18-28 0-46 18-28 26 2 0 22Z', fill: f, stroke: '#8c1c4a', 'stroke-width': 2.5, transform: `rotate(${a} 0 22)` }, g));
  S('path', { d: 'M-34 26Q0 44 34 26Q0 32-34 26Z', fill: '#1d7a52' }, g);
}
function shila(parent, x, y, s) {                              // siddhashila: crescent and dot
  const g = S('g', { transform: `translate(${x} ${y}) scale(${s})` }, parent);
  for (let i = 0; i < 13; i++) { const a = Math.PI * (1 + i / 12); S('line', { x1: Math.cos(a) * 62, y1: 6 + Math.sin(a) * 50, x2: Math.cos(a) * 86, y2: 6 + Math.sin(a) * 68, stroke: '#f2b632', 'stroke-width': 5, 'stroke-linecap': 'round' }, g) }
  S('path', { d: 'M-54-8Q0 54 54-8Q0 26-54-8Z', fill: '#fff', stroke: '#c98208', 'stroke-width': 4, 'stroke-linejoin': 'round' }, g);
  S('circle', { cx: 0, cy: -20, r: 9, fill: '#fff', stroke: '#c98208', 'stroke-width': 4 }, g);
}
const TINT = ['#e9a26d', '#f0b777', '#f3c981', '#ecd58d', '#d9da97', '#c0d9a6', '#a9d5bb', '#9dcfd0', '#a3c9e3'];
const SNAKE = ['#2f7d4a', '#b5392a', '#5a3f99', '#1f6d8c', '#a3541b', '#7a2a5c', '#4d6b1f', '#2b3f8a'];
function drawBoard() {
  const s = $('board'), { C, R } = B, w = C * U + PAD * 2, h = R * U + TOP + PAD * 2;
  s.replaceChildren(); s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  S('rect', { x: 2, y: 2, width: w - 4, height: h - 4, rx: 22, fill: '#1f3d7a', stroke: '#f2b632', 'stroke-width': 5 }, s);
  for (let i = 0, n = Math.floor((w - 40) / 24); i <= n; i++) for (const y of [17, h - 17]) S('circle', { cx: 20 + i * (w - 40) / n, cy: y, r: 5, fill: i % 2 ? '#f2b632' : '#f27fa9' }, s);
  for (let i = 1, n = Math.floor((h - 40) / 24); i < n; i++) for (const x of [17, w - 17]) S('circle', { cx: x, cy: 20 + i * (h - 40) / n, r: 5, fill: i % 2 ? '#f2b632' : '#f27fa9' }, s);
  S('rect', { x: PAD, y: PAD, width: C * U, height: TOP, fill: '#d6ecfa' }, s);
  [[.6, 44, 1], [C - .9, 36, .8], [1.7, 100, .7]].forEach(([c, y, k]) => S('path', { d: 'M-40 12Q-44-8-22-8Q-14-28 6-18Q26-26 30-6Q48-4 42 12Z', fill: '#fff', transform: `translate(${PAD + c * U} ${PAD + y}) scale(${k})` }, s));
  for (let n = 1; n < END; n++) {
    const [x, y] = xy(n), r = Math.floor((n - 1) / C), lo = B.lotus.includes(n);
    S('rect', { x: x - 49, y: y - 49, width: 98, height: 98, rx: 10, fill: n > C * R ? '#fff' : TINT[Math.round(r / Math.max(1, R - 1) * 8)], stroke: '#fff6dd', 'stroke-width': 2, opacity: n % 2 ? 1 : .82 }, s);
    if (lo) lotus(s, x + 4, y + 8, 33);
  }
  const [ex, ey] = xy(END); shila(s, ex, ey + 2, .95);
  S('text', { x: ex, y: ey + 62, 'font-size': 25, 'font-weight': 800, fill: '#1f3d7a', 'text-anchor': 'middle' }, s).textContent = TXT.shila;
  const labels = [];
  const label = (n, t, c, dy) => { const [x, y] = xy(n); labels.push([x, y + dy, t, c]) };
  for (const n in B.up) {
    const [to, name] = B.up[n], [x1, y1] = xy(+n), [x2, y2] = xy(to), L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, px = -uy * 15, py = ux * 15;
    const g = S('g', { 'stroke-linecap': 'round' }, s);
    for (const [c, wd] of [['#6b3a07', 13], ['#f7c84d', 7]]) {
      for (const m of [-1, 1]) S('line', { x1: x1 + px * m, y1: y1 + py * m, x2: x2 + px * m, y2: y2 + py * m, stroke: c, 'stroke-width': wd }, g);
      for (let d = 18; d < L - 8; d += 27) S('line', { x1: x1 + ux * d - px, y1: y1 + uy * d - py, x2: x1 + ux * d + px, y2: y1 + uy * d + py, stroke: c, 'stroke-width': wd - 2 }, g);
    }
    label(+n, TXT.gun[name][0], '#14603d', 40);
  }
  Object.keys(B.down).forEach((n, k) => {
    const [to, name] = B.down[n], [x1, y1] = xy(+n), [x2, y2] = xy(to), L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L, ny = (x2 - x1) / L, waves = Math.max(1, Math.round(L / 170)), P = [];
    for (let i = 0; i <= 60; i++) { const t = i / 60, a = Math.sin(t * Math.PI * 2 * waves) * 20 * Math.min(1, t * 5, (1 - t) * 5 + .15); P.push([x1 + (x2 - x1) * t + nx * a, y1 + (y2 - y1) * t + ny * a]) }
    const d = 'M' + P.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'), c = SNAKE[k % SNAKE.length], at = { d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    S('path', { ...at, stroke: '#2a0d0a', 'stroke-width': 22 }, s); S('path', { ...at, stroke: c, 'stroke-width': 16 }, s);
    S('path', { ...at, stroke: '#ffe08a', 'stroke-width': 6, 'stroke-dasharray': '1 17' }, s);
    const ang = Math.atan2(P[0][1] - P[4][1], P[0][0] - P[4][0]) * 180 / Math.PI, g = S('g', { transform: `translate(${x1} ${y1}) rotate(${ang})` }, s);
    S('path', { d: 'M22 0h14l7-6M36 0l7 6', fill: 'none', stroke: '#c2341d', 'stroke-width': 4 }, g);
    S('ellipse', { cx: 6, cy: 0, rx: 23, ry: 18, fill: c, stroke: '#2a0d0a', 'stroke-width': 3.5 }, g);
    for (const m of [-8, 8]) { S('circle', { cx: 11, cy: m, r: 6, fill: '#fff' }, g); S('circle', { cx: 13, cy: m, r: 3, fill: '#111' }, g) }
    label(+n, TXT.kashay[name][0], '#8c1c22', 40);
  });
  for (const [x, y, t, c] of labels) {
    const wd = /[a-z]/i.test(t) ? t.length * 11.5 + 22 : [...new Intl.Segmenter('hi').segment(t)].length * 15 + 22;
    S('rect', { x: x - wd / 2, y: y - 19, width: wd, height: 27, rx: 13, fill: c, stroke: '#fff', 'stroke-width': 2 }, s);
    S('text', { x, y: y + 1, 'font-size': 20, 'font-weight': 800, fill: '#fff', 'text-anchor': 'middle' }, s).textContent = t;
  }
  for (let n = 1; n < END; n++) { const [x, y] = xy(n); S('text', { x: x - 43, y: y - 24, 'font-size': 25, 'font-weight': 800, fill: '#4a2410', stroke: '#fff3d6', 'stroke-width': 5, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, s).textContent = n }
  S('g', { id: 'tokens' }, s);
}
const FACES = [['🦚', '#1f6d8c'], ['🐘', '#b5392a'], ['🦌', '#2f7d4a'], ['🐢', '#5a3f99']];
const nameOf = p => p.dadi ? TXT.dadi : TXT.names[p.who];
function face(p) { const f = el('span', 'face', p.dadi ? null : p.face); f.style.background = p.color; if (p.dadi) { const i = el('img'); i.src = LOGO; i.alt = ''; f.append(i) } return f }
function tokens() {
  const g = $('tokens'); g.replaceChildren();
  G.players.forEach((p, i) => {
    const t = p.g = S('g', {}, g); S('ellipse', { cx: 0, cy: 34, rx: 26, ry: 7, fill: '#0004' }, t);
    S('circle', { r: 33, fill: p.color, stroke: '#fff', 'stroke-width': 6 }, t); S('circle', { r: 36, fill: 'none', stroke: '#2a0d0a', 'stroke-width': 2 }, t);
    if (p.dadi) {
      const c = S('clipPath', { id: 'dadiclip' }, t); S('circle', { r: 30 }, c);
      S('image', { href: LOGO, x: -30, y: -30, width: 60, height: 60, 'clip-path': 'url(#dadiclip)' }, t);
    } else S('text', { y: 15, 'font-size': 42, 'text-anchor': 'middle' }, t).textContent = p.face;
  });
  settle();
}
function settle() {                                           // tokens sharing a square stand side by side
  const at = {}; G.players.forEach(p => (at[p.pos] ||= []).push(p));
  for (const k in at) at[k].forEach((p, i, a) => { const [x, y] = xy(+k), o = a.length > 1 ? (i - (a.length - 1) / 2) * 34 : 0; put(p, x + o, y - 4, a.length > 1 ? .78 : 1) });
}
const put = (p, x, y, k = 1) => { p.x = x; p.y = y; p.k = k; p.g.setAttribute('transform', `translate(${x} ${y}) scale(${k})`) };
function glide(p, x, y, ms, hop = 0) {
  if (calm) ms = Math.min(ms, 120);
  return new Promise(done => {
    const x0 = p.x, y0 = p.y, k0 = p.k, t0 = performance.now(); p.g.parentNode.append(p.g);
    const f = t => { const u = Math.min(1, Math.max(0, (t - t0) * speed / ms)), e = u * u * (3 - 2 * u); put(p, x0 + (x - x0) * e, y0 + (y - y0) * e - Math.sin(u * Math.PI) * hop, k0 + (1 - k0) * e); u < 1 ? requestAnimationFrame(f) : done() };
    requestAnimationFrame(f);
  });
}

/* ---------- sound and voice ---------- */
let ac = null, sound = load().sound !== false;
function note(f, at, d, v = .12, type = 'triangle') {
  if (!sound || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
const SA = 293.66, sw = (n, ...a) => note(SA * 2 ** (n / 12), ...a);           // Bhoopali: sa re ga pa dha
const fx = {
  hop: i => sw([0, 2, 4, 7, 9, 12][i % 6], 0, .14, .08), rattle: () => { for (let i = 0; i < 6; i++) note(180 + Math.random() * 220, i * .08, .05, .06, 'square') },
  up: () => [0, 2, 4, 7, 9, 12, 14, 16].forEach((n, i) => sw(n, i * .09, .35)), down: () => [12, 9, 7, 4, 2, 0, -3, -5].forEach((n, i) => sw(n, i * .09, .25, .09, 'sawtooth')),
  yes: () => [7, 12, 16].forEach((n, i) => sw(n, i * .09, .5)), no: () => [2, 0].forEach((n, i) => sw(n - 12, i * .16, .35)),
  win: () => [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((n, i) => sw(n, i * .14, .8))
};
function wake() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume().catch(() => { }) } catch (e) { } }
function soundUI() { $('wave').style.display = sound ? '' : 'none'; $('snd').setAttribute('aria-pressed', sound); $('snd').setAttribute('aria-label', sound ? TXT.soundOn : TXT.soundOff) }
$('snd').onclick = () => { sound = !sound; store({ sound }); wake(); soundUI(); if (!sound) hush() };
// Reading aloud uses only a voice that lives on the device, so no text is sent anywhere.
const voice = () => window.speechSynthesis?.getVoices().find(v => v.lang.startsWith(TXT.voice) && v.localService);
const hush = () => window.speechSynthesis?.cancel();
function speak(t) { const v = voice(); if (!v) return; hush(); const u = new SpeechSynthesisUtterance(t.replace(/[^\p{L}\p{M}\p{N}\s,.?!:'-]/gu, ' ')); u.voice = v; u.lang = v.lang; u.rate = .85; speechSynthesis.speak(u) }
window.speechSynthesis?.getVoices();

/* ---------- questions ---------- */
const byId = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
function nextQ(p) {                                          // own level mostly, the level below for variety; no repeats until all are used
  const l = p.level > 1 && Math.random() < .22 ? p.level - 1 : p.level;
  let pool = QUESTIONS.filter(q => q.l === l && !G.used.includes(q.id));
  if (!pool.length) { G.used = G.used.filter(id => byId[id].l !== l); pool = QUESTIONS.filter(q => q.l === l) }
  const q = pick(pool); G.used.push(q.id); return q;
}
const cap = v => { const [a, b] = v.split('|'); return b ? { pic: a, text: b } : { text: a } };
const answerText = q => q.t === 'tf' ? (q.a ? TXT.yes : TXT.no) : q.t === 'order' ? q.o.join(', ') : q.t === 'pairs' ? q.p.map(x => x.join(' ')).join(', ') : cap(q.o[0]).text;
function ask(p, why) {
  const q = nextQ(p), box = $('opts'); $('why').textContent = `${nameOf(p)}: ${why}`; $('qt').textContent = q.q; box.replaceChildren(); box.className = '';
  $('after').hidden = true; $('listen').hidden = !voice(); $('ask').hidden = false; $('ask').scrollTop = 0; $('qt').focus({ preventScroll: true });
  const readout = q.q + (q.t === 'mc' ? '. ' + q.o.map(o => cap(o).text).join(', ') : ''); $('listen').onclick = () => speak(readout);
  if (p.level === 1 && sound) speak(readout);
  return new Promise(done => {
    let over = false;
    const finish = ok => {
      if (over) return; over = true; box.querySelectorAll('button').forEach(b => b.disabled = true); p.asked++; if (ok) p.right++; else if (!G.missed.includes(q.id)) G.missed.push(q.id);
      ok ? fx.yes() : fx.no(); const v = $('verdict'); v.className = ok ? 'y' : 'n'; v.textContent = ok ? pick(TXT.bravo) : TXT.oops;
      $('exp').textContent = (ok || q.t === 'mc' ? '' : TXT.answer(answerText(q))) + q.e; $('src').textContent = TXT.source + q.s; $('after').hidden = false; $('next').focus({ preventScroll: true }); $('ask').scrollTop = 1e4;
      $('next').onclick = () => { hush(); $('ask').hidden = true; done(ok) };
    };
    const btn = (v, parent = box) => { const o = cap(v), b = el('button', 'o'); b.type = 'button'; if (o.pic) { const s = el('span', 'p', o.pic === LOTUS ? null : o.pic); if (o.pic === LOTUS) lotus(S('svg', { viewBox: '-60 -55 120 110' }, s), 0, 0, 50); b.append(s) } b.append(o.text); parent.append(b); return b };
    if (q.t === 'mc') {
      if (q.o[0].includes('|')) box.className = 'pic';
      const right = q.o[0]; let good; shuffle(q.o).forEach(o => { const b = btn(o); if (o === right) good = b; b.onclick = () => { good.classList.add('yes'); if (b !== good) b.classList.add('no'); finish(b === good) } });
    } else if (q.t === 'tf') {
      const y = btn('👍|' + TXT.yes), n = btn('👎|' + TXT.no), good = q.a ? y : n; box.className = 'cols'; [y, n].forEach(b => { b.style.textAlign = 'center'; b.onclick = () => { good.classList.add('yes'); if (b !== good) b.classList.add('no'); finish(b === good) } });
    } else if (q.t === 'order') {                              // tap in order; tap the last one again to take it back
      const got = []; let mix; do mix = shuffle(q.o); while (mix.join() === q.o.join());
      mix.forEach(o => { const b = btn(o); b.dataset.v = o; b.onclick = () => {
        if (got.at(-1) === b) { got.pop(); b.classList.remove('sel'); b.querySelector('.n').remove(); return }
        if (got.includes(b)) return; got.push(b); b.classList.add('sel'); b.append(el('span', 'n', got.length)); fx.hop(got.length);
        if (got.length === q.o.length) { const ok = got.every((x, i) => x.dataset.v === q.o[i]); got.forEach((x, i) => x.classList.add(x.dataset.v === q.o[i] ? 'yes' : 'no')); finish(ok) } } });
    } else {                                                   // pairs: one slip is forgiven
      box.className = 'cols'; const a = el('div'), b = el('div'); box.append(a, b); let sel = null, left = q.p.length, slips = 0;
      const make = (v, side, k) => { const x = btn(v, side); if (/\p{Extended_Pictographic}/u.test(v)) x.classList.add('em'); x.dataset.k = k; x.dataset.s = side === a ? 'a' : 'b'; x.onclick = () => {
        if (!sel || sel.dataset.s === x.dataset.s) { sel?.classList.remove('sel'); sel = sel === x ? null : x; sel?.classList.add('sel'); return }
        const y = sel; sel = null; y.classList.remove('sel');
        if (y.dataset.k === x.dataset.k) { [x, y].forEach(z => { z.classList.add('yes'); z.disabled = true }); fx.hop(left); if (!--left) finish(true) }
        else { slips++; [x, y].forEach(z => { z.classList.add('no'); setTimeout(() => over || z.classList.remove('no'), 500) }); if (slips > 1) finish(false) } } };
      shuffle(q.p).forEach(p => make(p[0], a, p[0])); shuffle(q.p).forEach(p => make(p[1], b, p[0]));
    }
  });
}

/* ---------- the game ---------- */
let G = null, run = 0;
const say = t => { $('say').textContent = t };
function chips() { $('who').replaceChildren(...G.players.map((p, i) => { const c = el('span', 'chip' + (i === G.turn ? ' on' : '')); c.append(face(p), el('b', '', p.done ? '✓' : p.pos || '–')); return c })) }
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function die(n) { const s = $('die'); s.replaceChildren(); S('rect', { x: 3, y: 3, width: 54, height: 54, rx: 12, fill: '#fffaf0', stroke: '#8c1c22', 'stroke-width': 4 }, s); PIPS[n].forEach(i => S('circle', { cx: 16 + i % 3 * 14, cy: 16 + Math.floor(i / 3) * 14, r: 5, fill: '#8c1c22' }, s)) }
const snap = () => store({ game: { board: G.board, turn: G.turn, used: G.used, missed: G.missed, place: G.place, players: G.players.map(({ g, x, y, k, ...p }) => p) } });
async function hops(p, n) { for (let i = 0; i < n && p.pos < END; i++) { p.pos++; const [x, y] = xy(p.pos); fx.hop(i); await glide(p, x, y - 4, 210, 34); await wait(30) } }
async function slide(p, to, ms) { const [x, y] = xy(to); await glide(p, x, y - 4, ms); p.pos = to }
async function quiz(p, why) {
  if (!p.dadi) return ask(p, why);
  await wait(900); const ok = Math.random() < .7; p.asked++; if (ok) p.right++; return ok;
}
async function land(p) {
  if (p.pos >= END) return;
  const up = B.up[p.pos], dn = B.down[p.pos];
  if (up) { say(TXT.ladder(...TXT.gun[up[1]])); fx.up(); await wait(350); await slide(p, up[0], 1100); await wait(900) }
  else if (dn) {
    const [, head, moral] = TXT.kashay[dn[1]]; say(TXT.snake(head)); await wait(p.dadi ? 300 : 900);
    if (await quiz(p, TXT.snakeAsk(head))) { say(TXT.saved); await wait(1000) }
    else { say(moral); fx.down(); await slide(p, dn[0], 1200); await wait(1000) }
  } else if (B.lotus.includes(p.pos)) {
    say(TXT.lotus); await wait(p.dadi ? 300 : 700);
    if (await quiz(p, TXT.lotusAsk)) {
      say(p.dadi ? TXT.dadiKnew : TXT.bloom); let n = 2; while (B.down[p.pos + n]) n++;      // never reward an answer with a snake
      await hops(p, n); if (B.up[p.pos]) await land(p); else await wait(500);
    } else { say(p.dadi ? TXT.dadiForgot : TXT.stay); await wait(900) }
  }
}
async function loop() {
  const me = ++run;
  while (me === run) {
    const p = G.players[G.turn]; let sixes = 0, again = true;
    while (again && me === run) {
      again = false; settle(); chips(); snap();
      let n; const btn = $('roll');
      if (p.dadi) { say(TXT.dadiTurn); btn.disabled = true; await wait(900) }
      else {
        say((sixes ? TXT.six : p.pos ? TXT.turn : TXT.first)(nameOf(p)));
        btn.disabled = false; btn.classList.add('ready'); await new Promise(r => btn.onclick = r); btn.disabled = true; btn.classList.remove('ready');
      }
      if (me !== run) return;
      fx.rattle(); for (let i = 0; i < 9; i++) { die(n = 1 + Math.floor(Math.random() * 6)); await wait(65) }
      say(p.dadi ? TXT.dadiRolled(n) : TXT.rolled(n)); await wait(250); await hops(p, n); await land(p); if (me !== run) return;
      if (p.pos >= END) { p.done = true; G.place.push(G.players.indexOf(p)); settle(); chips(); fx.win(); finish(p); return }
      if (n === 6 && sixes++ < 1) again = true;
    }
    if (me !== run) return;
    advance();
  }
}
function advance() { do G.turn = (G.turn + 1) % G.players.length; while (G.players[G.turn].done) }
function finish(p) {
  const left = G.players.filter(x => !x.done), s = $('shila'); s.replaceChildren(); shila(s, 100, 66, 1); store({ game: null });
  $('won').textContent = p.dadi ? TXT.dadiWon : TXT.won(nameOf(p));
  const rank = x => x.done ? 1000 - G.place.indexOf(G.players.indexOf(x)) : x.pos;
  $('score').replaceChildren(...[...G.players].sort((a, b) => rank(b) - rank(a)).map(x => { const d = el('div'); d.append(face(x), el('span', 'name', nameOf(x)), el('span', '', x.asked ? TXT.score(x.right, x.asked) : TXT.noQuestions)); return d }));
  const r = $('review'); r.replaceChildren();
  if (G.missed.length) { r.append(el('h3', '', TXT.review)); G.missed.slice(-6).forEach(id => { const q = byId[id], x = el('p', '', q.q + ' '); x.append(el('b', '', answerText(q))); r.append(x) }) }
  $('go-on').hidden = !left.some(x => !x.dadi); $('end').hidden = false; $('end').scrollTop = 0;
}
$('go-on').onclick = () => { $('end').hidden = true; advance(); loop() };
$('again').onclick = () => { run++; $('end').hidden = true; setup() };
function begin(state) {
  G = state; B = BOARDS[G.board]; END = B.C * B.R + B.top.length + 1; $('setup').hidden = true; menu(false); drawBoard(); tokens(); die(1); loop();
}

/* ---------- setup ---------- */
const menu = on => { const m = $('lang'); if (m) m.hidden = !on };                // the site's language menu
let cfg = load().cfg || { levels: [1, 3], dadi: false, board: 'small' };
function setup() {
  menu(true);
  $('setup').hidden = false; $('resume').hidden = !load().game;
  $('players').replaceChildren(...cfg.levels.map((lv, i) => {
    const [f, color] = FACES[i], name = TXT.names[i], row = el('div', 'pl'), seg = el('div', 'seg'); row.append(face({ face: f, color }), el('span', 'name', name), seg);
    TXT.levels.forEach((t, k) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', lv === k + 1); b.setAttribute('aria-label', `${name}: ${t}`); b.onclick = () => { cfg.levels[i] = k + 1; setup() }; seg.append(b) });
    if (cfg.levels.length > 1) { const x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', TXT.remove(name)); x.onclick = () => { cfg.levels.splice(i, 1); setup() }; row.append(x) }
    return row;
  }));
  $('add').disabled = cfg.levels.length > 3; $('dadiplays').setAttribute('aria-pressed', cfg.dadi);
  document.querySelectorAll('#size button').forEach(b => b.setAttribute('aria-pressed', b.dataset.b === cfg.board)); store({ cfg });
}
$('add').onclick = () => { cfg.levels.push(2); setup() };
$('dadiplays').onclick = () => { cfg.dadi = !cfg.dadi; setup() };
document.querySelectorAll('#size button').forEach(b => b.onclick = () => { cfg.board = b.dataset.b; setup() });
$('start').onclick = () => {
  wake(); const mk = (who, level, dadi) => ({ who, face: dadi ? '' : FACES[who][0], color: dadi ? '#c98208' : FACES[who][1], level, dadi, pos: 0, asked: 0, right: 0, done: false });
  const players = cfg.levels.map((l, i) => mk(i, l, false)); if (cfg.dadi) players.push(mk(-1, 3, true));
  begin({ board: cfg.board, turn: 0, used: [], missed: [], place: [], players });
};
$('resume').onclick = () => { wake(); begin(load().game) };
document.querySelectorAll('[data-t]').forEach(e => { e.textContent = TXT.page[e.dataset.t] }); document.querySelectorAll('img[data-logo]').forEach(i => { i.src = LOGO });
soundUI(); setup(); drawBoard(); die(1);
}
