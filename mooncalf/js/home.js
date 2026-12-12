/* Mooncalf home page: the moon arc, the star trail, the notice board, and the prototype controls.
   Needs moon.js and csv.js to be loaded first. */
{
const { KEYS, phaseAt, keyIndex, phaseName } = window.MooncalfMoon;
const { parseCSV } = window.MooncalfCSV;
const rad = d => d * Math.PI / 180;
const arcEl = document.getElementById('arc');
const tonightEl = document.getElementById('tonight');
const pdate = document.getElementById('pdate');
const freqEl = document.getElementById('freq');
const forceEl = document.getElementById('force');


let now = new Date();
let cur = { p: 0, idx: 0 };

function update() {
  if (typeof renderNotices === 'function') renderNotices();
  const p = phaseAt(now);
  cur = { p, idx: keyIndex(p) };
  const lit = Math.round((1 - Math.cos(2 * Math.PI * p)) / 2 * 100);
  const when = pdate && pdate.value ? 'On ' + now.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'Tonight';
  tonightEl.textContent = when + ': ' + phaseName(p) + ', ' + lit + '% lit.';
  drawArc();
}

/* Thirteen moons from new (left) through full (top) to new (right); today's moon is enlarged. */
function drawArc() {
  const w = arcEl.clientWidth, h = arcEl.clientHeight;
  const rx = Math.min(w * 0.47, h * 1.6), ry = h * 0.94;
  const cx = w / 2, cy = h * 1.08;
  const nowK = Math.round(cur.p * 12);
  arcEl.innerHTML = Array.from({ length: 13 }, (_, k) => {
    const a = rad(166 - k * (152 / 12));
    const x = cx + rx * Math.cos(a), y = cy - ry * Math.sin(a);
    const isNow = k === nowK;
    const key = isNow ? KEYS[cur.idx] : KEYS[keyIndex(k / 12)];
    return '<span class="' + (isNow ? 'now' : '') + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px">' + (key === '\\' ? '&#92;' : key === "'" ? '&#39;' : key) + '</span>';
  }).join('');
}
new ResizeObserver(drawArc).observe(arcEl);

/* The constellation trail. */
const sky = document.getElementById('sky');
const ctx = sky.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let marks = [], last = null, nextId = 0, running = false, dpr = 1, ink = '#151515';

function size() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  sky.width = innerWidth * dpr; sky.height = innerHeight * dpr;
}
size(); addEventListener('resize', size);

function addMark(x, y) {
  const newMoon = cur.idx === 0;
  let moon = false;
  const forced = forceEl && forceEl.checked, every = freqEl ? parseFloat(freqEl.value) : 14.5;
  if (!newMoon && (forced || Math.random() < 1 / every)) { moon = true; if (forceEl) forceEl.checked = false; }
  marks.push({ id: nextId++, x: x + (Math.random() - .5) * 40, y: y + (Math.random() - .5) * 40, op: 1, sc: .5 + .5 * Math.random(), rot: Math.random() * Math.PI * 2, moon });
  if (marks.length > 16) marks = marks.slice(-16);
  if (!running) { running = true; prev = performance.now(); requestAnimationFrame(frame); }
}

addEventListener('pointermove', e => {
  if (reduced.matches || e.pointerType !== 'mouse') return;
  if (!last || Math.hypot(e.clientX - last.x, e.clientY - last.y) > 60) { last = { x: e.clientX, y: e.clientY }; addMark(e.clientX, e.clientY); }
});
addEventListener('pointerdown', e => {
  if (reduced.matches || e.pointerType === 'mouse') return;
  for (let i = 0; i < 4; i++) addMark(e.clientX + (Math.random() - .5) * 90, e.clientY + (Math.random() - .5) * 90);
});

let prev = 0;
function frame(t) {
  const dt = t - prev; prev = t;
  marks.forEach(m => m.op -= dt / 2500);
  marks = marks.filter(m => m.op > 0);
  ink = getComputedStyle(document.body).color;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.strokeStyle = ink; ctx.lineWidth = 1;
  for (let i = 0; i < marks.length; i++) for (let j = i + 1; j < marks.length; j++) {
    const a = marks[i], b = marks[j], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < 120) { ctx.globalAlpha = Math.min(a.op, b.op) * (1 - d / 120) * 0.4; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  ctx.fillStyle = ink;
  for (const m of marks) {
    ctx.globalAlpha = Math.max(m.op, 0);
    ctx.save(); ctx.translate(m.x, m.y);
    if (m.moon) {
      const fs = 18 * m.sc * 1.5 / 0.64 * 0.55;      /* moon about 1.5 times the asterisk's size */
      ctx.font = fs + 'px "Mooncalf Moons"'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      ctx.fillText(KEYS[cur.idx], -0.38 * fs, 0.33 * fs);
    } else {
      ctx.rotate(m.rot);
      ctx.font = (18 * m.sc * 1.6) + 'px "Syne Mono"'; ctx.textAlign = 'center';
      const mt = ctx.measureText('*');
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('*', 0, (mt.actualBoundingBoxAscent - mt.actualBoundingBoxDescent) / 2);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (marks.length) requestAnimationFrame(frame); else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
}


/* Notices: one card per row of notices.csv. Columns: style, title, body, contact, show_until. */
function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const cork = document.getElementById('cork');
let notices = null;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
function renderNotices() {
  if (!notices) return;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  cork.replaceChildren();
  for (const n of notices) {
    if (n.show_until) { const [y, m, d] = n.show_until.split('-').map(Number); if (y && today > new Date(y, m - 1, d)) continue; }
    const card = el('article', 'card');
    const h = hash(n.title + n.body);
    card.style.setProperty('--tilt', ((h % 33) / 10 - 1.6).toFixed(1) + 'deg');
    card.style.setProperty('--drop', ((h >> 8) % 20) + 'px');
    if (n.style === 'handwritten') { card.append(el('p', 'hand', n.body)); }
    else {
      if (n.title) card.append(el('h3', '', n.title));
      for (const para of n.body.split(/\n\s*\n/)) if (para.trim()) card.append(el('p', '', para));
      if (n.contact) {
        const p = el('p'), a = el('a', 'addr');
        n.contact.split(/(?<=[@/])/).forEach((part, i) => { if (i) a.append(document.createElement('wbr')); a.append(part); });
        const isMail = n.contact.includes('@') && !/^https?:/.test(n.contact);
        a.href = isMail ? 'mailto:' + n.contact : n.contact;
        p.append(isMail ? 'Write to ' : 'More: ', a); card.append(p);
      }
    }
    cork.append(card);
  }
  if (!cork.children.length) cork.append(el('p', '', 'No notices pinned right now.'));
}
fetch('notices.csv').then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
  .then(t => { notices = parseCSV(t); renderNotices(); })
  .catch(() => { cork.replaceChildren(el('p', '', 'The notices could not be loaded.')); });

/* Prototype controls. Only active when <body data-prototype="on">; otherwise the page always shows today's moon. */
if (document.body.dataset.prototype !== 'on') { if (pdate) pdate.value = ''; if (forceEl) forceEl.checked = false; if (freqEl) freqEl.value = '14.5'; }
if (pdate) pdate.addEventListener('change', () => {
  if (pdate.value) { const [y, m, d] = pdate.value.split('-').map(Number); now = new Date(y, m - 1, d, 21, 0); } else now = new Date();
  update();
});
document.getElementById('reset')?.addEventListener('click', () => { pdate.value = ''; now = new Date(); update(); });

update();
document.fonts.ready.then(drawArc);
}
