/* The text on this page never changes. unread.woff2 has 36 axes, one per letter
   and one per figure, and each runs from Latin (0) to the script (1). A line of
   text is always plain English; this file only turns its axes. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const W = window.UNREAD_WIDTHS, LETTERS = [...'abcdefghijklmnopqrstuvwxyz'], FIGURES = [...'0123456789'], ALL = [...LETTERS, ...FIGURES];
const TAG = c => FIGURES.includes(c) ? 'D' + c.repeat(3) : c.toUpperCase().repeat(4);
const calm = matchMedia('(prefers-reduced-motion: reduce)'), html = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- setting letters ---------- */
let axes = true;                                              // false only where the browser can't drive the font
const setting = at => ALL.map(c => `"${TAG(c)}" ${+at(c).toFixed(3)}`).join(',');
const stack = has => [...ALL.filter(has).map(c => `"U-${c}"`), 'Unread', 'sans-serif'].join(',');
function dress(el, has) {
  if (axes) el.style.fontVariationSettings = setting(c => has(c) ? 1 : 0);
  else el.style.fontFamily = stack(has);
}

/* ---------- the lines ---------- */
const lines = [], lineOf = new Map();
function gather() {
  const beats = []; let known = new Set();
  for (const el of $$('.line')) {
    const fixed = el.classList.contains('fixed');
    if (!fixed) {
      known = new Set(known);
      for (const c of el.dataset.learn || '') known.add(c);
      if (el.id === 'now') FIGURES.forEach(c => known.add(c));
      beats.push(known);
    }
    const n = beats.length - 1, l = {
      el, fixed, on: fixed, held: null,
      after: fixed ? new Set(ALL) : known,
      before: fixed ? new Set(ALL) : beats[n - 3] || new Set(),  // a new letter arrives in Latin three lines running
    };
    lines.push(l); lineOf.set(el, l);
  }
}
const shown = l => l.on || calm.matches ? l.after : l.before;
const paint = l => dress(l.el, c => shown(l).has(c) && (l.fixed || c !== l.held));

/* rows: break each line evenly, then set every row to the full measure */
const adv = (t, st) => { let a = 0, b = 0; for (const ch of t) { const w = W[ch] || W[ch.toLowerCase()] || [500, 500]; a += w[0]; b += st.has(ch.toLowerCase()) ? w[1] : w[0]; } return Math.max(a, b) / 1000; };
function tokens(root) {
  const out = []; let open = false;
  const push = n => { if (open) out.at(-1).push(n); else out.push([n]); open = true; };
  for (const n of [...root.childNodes]) {
    if (n.nodeType !== 3) { push(n); continue; }
    n.data.split(/([ \n\t]+)/).forEach(s => { if (!s) return; /^[ \n\t]+$/.test(s) ? open = false : push(document.createTextNode(s)); });
  }
  return out;
}
function breakRows(w, k) {                                     // least uneven split of widths w into k rows
  const n = w.length, sp = .235, sum = [0]; w.forEach((v, i) => sum.push(sum[i] + v + sp));
  const mean = sum[n] / k, C = [Array(n + 1).fill(Infinity)], from = []; C[0][0] = 0;
  for (let r = 1; r <= k; r++) {
    C[r] = Array(n + 1).fill(Infinity); from[r] = [];
    for (let j = r; j <= n; j++) for (let i = r - 1; i < j; i++) {
      const c = C[r - 1][i] + (sum[j] - sum[i] - mean) ** 2; if (c < C[r][j]) { C[r][j] = c; from[r][j] = i; }
    }
  }
  const cut = []; for (let r = k, j = n; r; r--) { cut.unshift([from[r][j], j]); j = from[r][j]; } return cut;
}
function setLine(l) {
  const root = l.el.children.length === 1 && l.el.firstElementChild.matches('a:only-child') && l.el.firstElementChild.textContent.trim() === l.el.textContent.trim() ? l.el.firstElementChild : l.el;
  if (!l.tokens) l.tokens = tokens(root);
  const T = l.tokens, text = t => t.map(n => n.textContent).join(''), w = T.map(t => adv(text(t), l.after));
  const box = l.el.clientWidth, total = w.reduce((a, b) => a + b + .235, -.235);
  const ideal = clamp(box / (l.el.closest('.mac') && l.el.tagName === 'P' ? 78 : 112), 5.6, 13);
  const rows = box > 700 && l.el.dataset.rows?.split(' ').map(Number); let at = 0;      // words per row, where the copy wants its number big
  const k = box <= 700 && l.el.dataset.phone ? +l.el.dataset.phone : l.el.dataset.lines && (box > 700 || +l.el.dataset.lines < 2 && total < 9.5) ? +l.el.dataset.lines : clamp(Math.round(total / ideal), 1, T.length);
  const cap = Math.min(innerHeight * .46, innerWidth * (box > 700 ? .36 : .46)), cuts = rows ? rows.map(n => [at, at += n]) : breakRows(w, Math.min(k, T.length));
  const sizes = cuts.map(([a, b]) => Math.min(cap, box * .992 / adv(T.slice(a, b).map(text).join(' '), l.after)));
  l.el.classList.add('set'); l.el.classList.toggle('short', sizes.some((s, i) => s === cap || cuts[i][1] - cuts[i][0] < 2) && cuts.length === 1);
  const frag = document.createDocumentFragment();
  cuts.forEach(([a, b], i) => {
    const row = document.createElement('span'); row.className = 'row'; row.style.fontSize = sizes[i].toFixed(2) + 'px';
    T.slice(a, b).forEach((t, j) => { if (j) row.append(' '); row.append(...t); }); row.normalize();
    if (i) frag.append(' '); frag.append(row);
  });
  root.replaceChildren(frag); if (T.length) l.tokens = null, l.retoken = () => { const all = []; $$('.row', root).forEach(r => all.push(...tokens(r))); return all; };
}
function relay() { for (const l of lines) { unpeek(l.el); if (l.retoken) l.tokens = l.retoken(); setLine(l); } }

/* ---------- a line turns when you reach it ---------- */
const hot = window.Highlight && CSS.highlights ? new Highlight() : null; if (hot) CSS.highlights.set('turning', hot);
function light(l, set) {
  if (!hot) return []; const R = [], walk = document.createTreeWalker(l.el, NodeFilter.SHOW_TEXT);
  for (let n; n = walk.nextNode();) {
    if (n.parentElement.closest('time,[data-tick]')) continue;
    for (let i = 0; i < n.data.length; i++) if (set.has(n.data[i].toLowerCase())) { const r = new Range(); r.setStart(n, i); r.setEnd(n, i + 1); hot.add(r); R.push(r); }
  }
  return R;
}
function turn(l, on) {
  if (l.on === on || l.fixed) return; l.on = on;
  const news = new Set([...l.after].filter(c => !l.before.has(c)));
  clearTimeout(l.t); l.lit?.forEach(r => hot.delete(r)); l.lit = null; l.el.classList.remove('turning');
  if (news.size && on) {
    l.lit = light(l, news); l.el.classList.add('turning'); voice.turn(news, l.el.textContent);
    l.t = setTimeout(() => { l.el.classList.remove('turning'); l.t = setTimeout(() => { l.lit?.forEach(r => hot.delete(r)); l.lit = null; }, 800); }, 1500);
  }
  paint(l);
}
const reach = new IntersectionObserver(es => es.forEach(e => turn(lineOf.get(e.target), e.boundingClientRect.top < e.rootBounds.bottom)), { rootMargin: '9999px 0px -30% 0px' });
const near = new Set(), view = new IntersectionObserver(es => es.forEach(e => { const l = lineOf.get(e.target); e.isIntersecting ? near.add(l) : near.delete(l); }), { rootMargin: '10%' });

/* ---------- touch a letter and it relaxes ---------- */
const peeks = new Map();
function letterAt(x, y) {
  let n, o; if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); n = p?.offsetNode; o = p?.offset; } else { const r = document.caretRangeFromPoint?.(x, y); n = r?.startContainer; o = r?.startOffset; }
  if (n?.nodeType !== 3 || !n.parentElement.closest('.line')) return null;
  for (const i of [o, o - 1]) if (i >= 0 && i < n.data.length && /[a-z0-9]/i.test(n.data[i])) {
    const r = new Range(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect();
    if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return { node: n, i, r };
  }
  return null;
}
function peek(x, y) {
  const under = document.elementFromPoint(x, y), was = under?.closest('.peek'); if (was) { const p = peeks.get(was); if (p) p.seen = performance.now(); return was; }
  const at = letterAt(x, y); if (!at) return null;
  const l = lineOf.get(at.node.parentElement.closest('.line')); if (!l || l.el.classList.contains('live')) return null;
  const c = at.node.data[at.i].toLowerCase(), tick = at.node.parentElement.closest('time,[data-tick]');
  if (!shown(l).has(c)) return null;
  let el = tick; if (!el) { el = document.createElement('span'); at.r.surroundContents(el); }
  el.classList.add('peek');
  const rest = c2 => shown(l).has(c2) ? 1 : 0, mine = tick ? (c2 => FIGURES.includes(c2) ? 0 : rest(c2)) : (c2 => c2 === c ? (l.fixed ? .8 : 0) : rest(c2));
  if (axes) el.animate([{ fontVariationSettings: setting(rest) }, { fontVariationSettings: setting(mine) }], { duration: calm.matches ? 0 : l.fixed ? 220 : 420, fill: 'forwards', easing: 'linear' });
  else if (!l.fixed) el.style.fontFamily = 'Unread';
  peeks.set(el, { l, tick, rest, mine, seen: performance.now() }); voice.letter(c, l.fixed ? .25 : .5);
  return el;
}
function drop(el, p) {
  peeks.delete(el);
  const done = () => { el.getAnimations().forEach(a => a.cancel()); el.style.fontFamily = ''; el.classList.remove('peek'); if (!p.tick && el.parentNode) { const f = el.parentNode; el.replaceWith(...el.childNodes); f.normalize(); } };
  if (!axes) return done();
  const a = el.animate([{ fontVariationSettings: setting(p.mine) }, { fontVariationSettings: setting(p.rest) }], { duration: calm.matches ? 0 : p.l.fixed ? 260 : 700, fill: 'forwards' }); a.onfinish = done;
}
function unpeek(root) { for (const [el, p] of peeks) if (root.contains(el)) { peeks.delete(el); el.getAnimations().forEach(a => a.cancel()); el.classList.remove('peek'); if (!p.tick) { const f = el.parentNode; el.replaceWith(...el.childNodes); f?.normalize(); } } $$('.peek', root).forEach(el => { if (el.matches('time,[data-tick]')) return el.classList.remove('peek'); el.replaceWith(...el.childNodes); }); }
let under = null;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) under = peek(e.clientX, e.clientY); }, { passive: true });
addEventListener('click', e => { if (e.target.closest('a,button,textarea') || !getSelection().isCollapsed) return; for (const d of [0, -14, 14, -26, 26]) if (peek(e.clientX + d, e.clientY)) break; });   // a finger may miss
document.addEventListener('pointerleave', () => under = null);

/* ---------- hold a letter on the keyboard and it turns back everywhere ---------- */
let down = null;
const hold = c => { down = c; for (const l of near) if (!l.fixed && !l.el.classList.contains('live')) { l.held = c; l.el.classList.add('held'); paint(l); } };
const letGo = () => { if (!down) return; down = null; for (const l of lines) if (l.held) { l.held = null; paint(l); setTimeout(() => l.held || l.el.classList.remove('held'), 300); } };
addEventListener('keydown', e => { const c = e.key.toLowerCase(); if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('textarea,input') || !ALL.includes(c)) return; letGo(); hold(c); voice.letter(c, .5); });
addEventListener('keyup', letGo); addEventListener('blur', letGo);

/* ---------- the clock and the countdown ---------- */
const ist = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }), hourIn = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false });
const REVEAL = Date.parse('2027-06-01T00:00:00+05:30');
const mood = h => h >= 23 || h < 6 ? 'so I’m either asleep or shouldn’t be awake.' : h < 10 ? 'probably starting the day with coffee.' : h < 19 ? 'probably at my desk shipping something.' : 'winding down or still at the keyboard.';
const put = (el, t) => { if (el && el.textContent !== t) { const n = el.textContent.length; el.textContent = t; return n !== t.length; } };
function tick(first) {
  const now = new Date(), t = ist.format(now).toLowerCase().replace(/\s/g, '\u00a0');
  let refit = put($('#clock'), t); put($('#clock2'), t.replace(/:\d\d(?=\u00a0)/, ''));
  const m = mood(+hourIn.format(now)); put($('#mood2'), m);
  if (tick.m !== m) {
    tick.m = m; const l = lineOf.get($('#now'));
    if (first) $('#mood').replaceWith(m); else { unpeek(l.el); const time = $('#clock'); l.el.replaceChildren('It’s ', time, ' here right now, ' + m); l.tokens = null; l.retoken = null; refit = true; }
  }
  let s = Math.max(0, Math.floor((REVEAL - now) / 1000)); const v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((n, i) => i === 3 ? String(n).padStart(2, '0') : String(n));
  ['cd', 'ch', 'cm', 'cs'].forEach((id, i) => { refit = put($('#' + id), v[i]) || refit; });
  put($('#left2'), `${v[0]} days, ${v[1]} hours, ${v[2]} minutes`);
  if (refit && !first) for (const l of lines) if (l.el.querySelector('time,[data-tick]')) { unpeek(l.el); if (l.retoken) l.tokens = l.retoken(); setLine(l); }
}

/* ---------- things that follow the scroll or the clock ---------- */
const plates = [];
function addPlates() {
  for (const p of $$('.plate')) {                               // each plate is the next letter you will meet
    const next = $$('.line[data-learn]').find(l => p.compareDocumentPosition(l) & 4); if (!next) { p.remove(); continue; }
    const g = document.createElement('div'); g.dataset.letter = p.dataset.letter = next.dataset.learn[0]; p.append(g); plates.push({ p, g, v: -1 });
  }
}
let sweep = -1;
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden || html.classList.contains('plain')) return;
  for (const [el, p] of peeks) if (el !== under && now - p.seen > 650) drop(el, p);
  for (const q of plates) {
    const b = q.p.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) continue;
    const v = calm.matches ? 1 : Math.round(clamp((innerHeight * .3 - b.top) / (b.height - innerHeight * .75)) * 160) / 160;
    if (v !== q.v) { q.v = v; const c = q.p.dataset.letter; if (axes) q.g.style.fontVariationSettings = setting(k => k === c ? v : 0); else q.g.style.fontFamily = v > .5 ? '"Unread Script"' : 'Unread'; }
  }
  const auto = lineOf.get($('#auto'));                         // the automated one does it by itself
  if (axes && !calm.matches && auto && near.has(auto) && auto.on) {
    if (!auto.since) auto.since = now;
    if (now - auto.since > 2600 && now - sweep > 30) {
      sweep = now; auto.el.classList.add('live'); auto.order ||= [...new Set(auto.el.textContent.toLowerCase())].filter(c => auto.after.has(c));
      const at = ((now - auto.since - 2600) / 260) % (auto.order.length + 9);
      auto.el.style.fontVariationSettings = setting(c => { const i = auto.order.indexOf(c); if (i < 0) return auto.after.has(c) ? 1 : 0; const d = (at - i) / 7; return d <= 0 || d >= 1 ? 1 : Math.round(24 * clamp(Math.abs(d * 2 - 1) * 1.5 - .25)) / 24; });
    }
  } else if (auto?.since) { auto.since = 0; auto.el.classList.remove('live'); paint(auto); }
}

/* ---------- sound: every letter has one note ---------- */
const voice = (() => {
  let ctx, out; const scale = [0, 2, 5, 7, 9], order = 'etaoinsrhldcumfpgwybvkxjqz0123456789';
  const hz = c => { const i = order.indexOf(c); return 146.83 * 2 ** ((scale[(i * 3) % 5] + 12 * ((i * 7) % 3)) / 12); };
  function start() {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = .5; const d = ctx.createDelay(1), f = ctx.createGain(), lp = ctx.createBiquadFilter();
    d.delayTime.value = .29; f.gain.value = .32; lp.type = 'lowpass'; lp.frequency.value = 1500; out.connect(ctx.destination); out.connect(d); d.connect(lp); lp.connect(f); f.connect(d); f.connect(ctx.destination);
  }
  function note(c, vol = .6, after = 0) {
    if (!ctx || !on || order.indexOf(c) < 0) return; const t = ctx.currentTime + after, f = hz(c), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 7, t); lp.frequency.exponentialRampToValueAtTime(f * 1.4, t + .7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * .3, t + .012); g.gain.exponentialRampToValueAtTime(.0006, t + 1.5);
    for (const [type, k, v] of [['triangle', 1, 1], ['sine', 2.004, .35], ['sawtooth', .5, .12]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f * k; a.gain.value = v; o.connect(a).connect(lp); o.start(t); o.stop(t + 1.6); }
    lp.connect(g).connect(out);
  }
  let on = false;
  return {
    toggle() { on = !on; if (on && !ctx) start(); ctx?.[on ? 'resume' : 'suspend'](); if (on) ['h', 'i'].forEach((c, i) => note(c, .6, .05 + i * .16)); return on; },
    letter: (c, v) => note(c, v), turn(set, text) { [...set].filter(c => text.toLowerCase().includes(c)).slice(0, 4).forEach((c, i) => note(c, .55, i * .15)); },
  };
})();

/* ---------- write one ---------- */
const box = $('#words'), said = $('#said'), hint = said.textContent, SCRIPT = '"Unread Script"';
const clean = t => [...t.replace(/['‘]/g, '’')].filter(c => c === '\n' || W[c]).join('').trim();
function wrap(t, size, max, ctx) {
  ctx.font = size + 'px ' + SCRIPT; const rows = [];
  for (const para of t.split('\n')) { let r = ''; for (let w of para.split(' ')) { const n = r ? r + ' ' + w : w; if (ctx.measureText(n).width <= max) { r = n; continue; } if (r) rows.push(r); while (ctx.measureText(w).width > max) { let k = w.length - 1; while (k > 1 && ctx.measureText(w.slice(0, k)).width > max) k--; rows.push(w.slice(0, k)); w = w.slice(k); } r = w; } rows.push(r); }
  return rows;
}
/* The note as text: each braille cell is eight dots, so the drawn letters survive as characters. */
function dots(t, cells = 32) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), S = 4, wpx = cells * 2;
  x.font = '100px ' + SCRIPT; const em = clamp((wpx - 1) / Math.max(...t.split(/\s/).map(w => x.measureText(w).width / 100)), 14, 20);   // big enough to read, small enough to keep words whole
  const rows = wrap(t, em * S, (wpx - 1) * S, x), lead = Math.round(em * 1.12 / 4) * 4;
  c.width = wpx * S; c.height = (Math.ceil((lead * rows.length + 4) / 4) * 4) * S; x.font = em * S + 'px ' + SCRIPT; x.fillStyle = '#000'; rows.forEach((r, i) => x.fillText(r, S, (lead * i + Math.round(em * .86)) * S));
  const { data } = x.getImageData(0, 0, c.width, c.height), H = c.height / S, on = (px, py) => { let a = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) a += data[((py * S + j) * c.width + px * S + i) * 4 + 3]; return a / (S * S) > 104; };
  const bit = [[0, 0, 1], [0, 1, 2], [0, 2, 4], [1, 0, 8], [1, 1, 16], [1, 2, 32], [0, 3, 64], [1, 3, 128]], out = [];
  for (let y = 0; y < H; y += 4) { let s = ''; for (let i = 0; i < wpx; i += 2) { let v = 0; for (const [a, b, m] of bit) if (y + b < H && on(i + a, y + b)) v |= m; s += String.fromCharCode(0x2800 + v); } out.push(s.replace(/\u2800+$/, '')); }
  while (out.length && !out[0]) out.shift(); while (out.length && !out.at(-1)) out.pop(); return out.join('\n');
}
function picture(t) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), rows = wrap(t, 150, 1240, x); c.width = 1400; c.height = 150 + rows.length * 176; x.fillStyle = '#471a20'; x.fillRect(0, 0, c.width, c.height);
  x.font = '150px ' + SCRIPT; x.fillStyle = '#bcdcec'; rows.forEach((r, i) => x.fillText(r, 80, 205 + i * 176)); return c;
}
function say(t) { said.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => said.textContent = hint, 7000); }
function grow() { box.style.height = 'auto'; box.style.height = box.scrollHeight + 'px'; }
let was = '';
function wrote() {
  grow(); const t = clean(box.value), show = dots(t || 'trust me'); $('#block').textContent = show;
  $('#mail').href = 'mailto:hey@pranava.dev' + (t ? '?subject=' + encodeURIComponent('A note you can read') + '&body=' + encodeURIComponent('\n' + show + '\n') : '');
  for (const id of ['copyText', 'copyPic']) $('#' + id).setAttribute('aria-disabled', !t);
  if (box.value.length > was.length) voice.letter(box.value.at(-1).toLowerCase(), .6); was = box.value;
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* a frame may forbid it, so try the old way */ }
  const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); return ok;
}
function wireNote() {
  box.addEventListener('input', wrote);
  $('#copyText').addEventListener('click', async e => { const t = clean(box.value); if (!t) return box.focus(); say(await copyText(dots(t)) ? 'Copied. Paste it to someone who hasn’t read this page and watch them stare at it.' : 'This browser won’t let the page copy. Select the dots and copy them by hand.'); e.target.focus({ preventScroll: true }); });
  $('#copyPic').addEventListener('click', async () => {
    const t = clean(box.value); if (!t) return box.focus();
    try { const blob = new Promise(r => picture(t).toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); say('Copied as a picture.'); }
    catch { let im = $('#pic'); if (!im) { im = new Image(); im.id = 'pic'; im.style.cssText = 'display:block;width:100%;max-width:700px;margin-top:28px;border-radius:26px 26px 6px 26px'; $('.send').after(im); } im.alt = 'Your note, drawn in the script'; im.src = picture(t).toDataURL('image/png'); say('This browser won’t let the page copy pictures. Here it is instead. Right-click it, or press and hold, to save it.'); }
  });
}

/* ---------- odds and ends ---------- */
function route() { const t = location.hash === '#text'; html.classList.toggle('plain', t); for (const a of $$('#toText')) { a.textContent = t ? 'Back to the page' : 'Just the text'; a.href = t ? '#start' : '#text'; } if (t) scrollTo(0, 0); }
function goto(name) { const el = document.getElementById(name); if (!el) return false; if (html.classList.contains('plain')) { history.replaceState(null, '', '#' + name); route(); } const to = el.matches('.again,.line') ? el : $('.line', el) || el; scrollTo({ top: name === 'start' ? 0 : to.getBoundingClientRect().top + scrollY - (name === 'again' ? 0 : innerHeight * .17), behavior: 'instant' }); return true; }
window.__world = { goto, names: ['start', 'hello', 'now', 'stuff', 'june', 'slides', 'gov', 'namma', 'mirzapur', 'copverse', 'pipeline', 'machines', 'write', 'ps', 'again', 'note'] };

async function begin() {
  route(); addEventListener('hashchange', route);
  await Promise.all([document.fonts.load('40px Unread'), document.fonts.load('40px "Unread Script"')]);
  const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden;font:1000px Unread;white-space:nowrap'; probe.textContent = 'z9'; document.body.append(probe);
  probe.style.fontVariationSettings = setting(() => 0); const a = probe.offsetWidth; probe.style.fontVariationSettings = setting(() => 1); axes = Math.abs(probe.offsetWidth - a) > 4 && !location.search.includes('still'); probe.remove();
  if (!axes) for (const c of ALL) { const f = new FontFace('U-' + c, 'url(unread-script.woff2)', { unicodeRange: [c, c.toUpperCase()].map(k => 'U+' + k.charCodeAt(0).toString(16)).join(',') }); document.fonts.add(f); f.load(); }
  $$('#cd,#ch,#cm,#cs').forEach(e => e.dataset.tick = '');
  gather(); tick(true); addPlates(); for (const l of lines) { l.el.style.transition = 'none'; paint(l); setLine(l); }
  box.style.cssText += axes ? `;font-variation-settings:${setting(() => 1)}` : ';font-family:"Unread Script"';
  void document.body.offsetHeight; for (const l of lines) l.el.style.transition = '';
  wireNote(); wrote(); lines.forEach(l => { reach.observe(l.el); view.observe(l.el); }); setInterval(tick, 1000); requestAnimationFrame(frame);
  let w = innerWidth; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(relay.t); relay.t = setTimeout(() => { relay(); grow(); }, 80); });
  $('#sound').addEventListener('click', e => { const on = voice.toggle(); e.target.textContent = on ? 'Sound on' : 'Sound off'; e.target.setAttribute('aria-pressed', on); });
  const au = $('#voice'), b = $('#say'); b.addEventListener('click', () => { if (au.paused) { au.currentTime = 0; au.play().then(() => b.textContent = 'Playing').catch(() => { }); } else au.pause(); }); au.onpause = au.onended = () => b.textContent = 'Hear it';
  $('#backGov').addEventListener('click', e => { e.preventDefault(); goto('gov'); });
  const h = location.hash.slice(1); if (h && h !== 'text') goto(h);
}
begin();
