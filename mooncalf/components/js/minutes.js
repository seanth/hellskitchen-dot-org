/* The Minutes: builds the issue archive straight from the server's folder listings,
   the same way GDT's print-on-demand page does. Nothing to build or keep up to date:
   drop a PDF into its volume folder and it appears.

     pdfs/
       Volume01 Fall 2026/                 <- folder: "Volume", its number, then the semester
         00-Volume One Complete.pdf        <- 00 = compilation, listed last
         01-Pledged to Shun Convention.pdf
         2026-10-28 03-After the Midterms.pdf   <- optional date at the front sets the real moon
         10a-Crunch.pdf                    <- letters are fine
         Halloween Special.pdf             <- no number = special, listed after the numbered issues

   Order comes only from names: highest volume number first; inside a volume, by issue number
   and letter. The highest-numbered issue in the highest-numbered volume is marked as the latest.
   File dates are never used.

   Moons: an issue with a YYYY-MM-DD date at the start of its name gets the real moon for that
   day (the date shows on hover). Any other issue gets a random moon. About one issue in ten is a blue moon.
   Random choices come from the issue's volume and name, so they stay the same on every visit.

   The server must list folders (Apache "Options +Indexes", nginx "autoindex on"), and there must
   be no index.html inside pdfs/ or its volume folders, or the server shows that instead.
   Needs moon.js to be loaded first. */
{
const { KEYS, phaseAt, phaseName, keyFor } = window.MooncalfMoon;
const BASE = new URL('pdfs/', location.href);
const root = document.getElementById('volumes');
const preview = document.getElementById('previewBlue');

function hash(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;  // mix the bits
  return h >>> 0;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/* The links on a folder-listing page, as absolute URLs with their decoded names. */
async function listing(url) {
  let r = await fetch(url);
  if (!r.ok) r = await fetch(new URL('index.html', url));  // only for hosts that don't list folders (the prototype)
  if (!r.ok) throw new Error(url + ': ' + r.status);
  const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
  const seen = new Set(), out = [];
  for (const a of doc.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (!href || href.startsWith('?') || href.startsWith('#') || href === '../' || href === './') continue;
    const abs = new URL(href, url);
    if (!abs.href.startsWith(url.href) || abs.href === url.href || seen.has(abs.href)) continue;  // stay inside this folder
    seen.add(abs.href);
    const name = decodeURIComponent(abs.pathname.slice(url.pathname.length)).replace(/\/$/, '');
    if (name.includes('/')) continue;
    out.push({ url: abs.href, name, dir: abs.pathname.endsWith('/') });
  }
  return out;
}

const VOLUME_RE = /^vol(?:ume)?[\s._-]*0*(\d+)(?![a-z0-9])(.*)$/i;

/* Whatever follows the volume number, tidied: "_Fall_2026" -> "Fall 2026", "(the lost issues)" -> "the lost issues". */
function volumeLabel(rest) {
  let t = rest.replace(/_+/g, ' ').replace(/^[\s.,:;–—-]+/, '').trim();
  if (/^\(.*\)$/.test(t) && !/\).*\(/.test(t.slice(1, -1))) t = t.slice(1, -1).trim();
  return t.replace(/\s+/g, ' ');
}
const ISSUE_RE = /^(?:(\d{4})-(\d{2})-(\d{2})[\s._-]+)?(?:(\d{1,3})([a-z]?)(?=[\s._-]|$)[\s._-]*)?(.*)$/i;

function tidy(raw) {
  let t = raw.replace(/_+/g, ' ').replace(/^[\s.-]+|[\s.-]+$/g, '');
  if (!t.includes(' ') && /[a-z][A-Z]/.test(t)) t = t.replace(/(?<=[a-z])(?=[A-Z])/g, ' ');  // GDT's old HereInMyCar style
  return t.replace(/\s+/g, ' ');
}

function parseIssue(file, volume) {
  const stem = file.name.replace(/\.pdf$/i, '');
  const m = ISSUE_RE.exec(stem);
  let date = null;
  if (m[1]) {
    const d = new Date(+m[1], +m[2] - 1, +m[3], 12);
    if (d.getMonth() === +m[2] - 1) date = d;
  }
  const n = m[4] != null ? parseInt(m[4], 10) : null;
  return {
    volume, url: file.url, file: file.name, date,
    num: n, letter: (m[5] || '').toLowerCase(),
    compilation: n === 0,
    title: tidy(m[6]) || (n != null ? 'Issue ' + n : stem),
  };
}

/* Numbered issues by number and letter, then specials by name, then compilations. */
function rank(i) { return i.compilation ? 2 : i.num == null ? 1 : 0; }
function byOrder(a, b) {
  return rank(a) - rank(b) || (a.num ?? 0) - (b.num ?? 0) || a.letter.localeCompare(b.letter) ||
         a.title.localeCompare(b.title, undefined, { numeric: true });
}

function moonFor(i) {
  const seed = hash(i.volume + '|' + i.file.replace(/^\d{4}-\d{2}-\d{2}[\s._-]+/, ''));
  const blue = (document.body.dataset.prototype === 'on' && preview?.checked) || seed % 10 === 0;
  if (i.date) return { key: keyFor(i.date), blue, label: phaseName(phaseAt(i.date)) };
  return { key: KEYS[(seed >>> 8) % 30], blue, label: null };
}

let volumes = [];

function render() {
  root.replaceChildren();
  if (!volumes.length) { root.append(el('p', '', 'No issues yet.')); return; }
  const latest = volumes[0].issues.filter(i => i.num > 0).sort(byOrder).at(-1);

  volumes.forEach((v, n) => {
    const det = el('details', 'vol');
    if (n === 0) det.open = true;
    const count = v.issues.filter(i => !i.compilation).length;
    const sum = el('summary');
    sum.append(el('h2', '', 'Volume ' + v.number), el('span', 'sem', v.label),
               el('span', 'count', count + (count === 1 ? ' issue' : ' issues')));
    det.append(sum);

    const ol = el('ol');
    for (const i of v.issues) {
      const li = el('li', 'iss');
      li.append(el('span', 'no', i.compilation ? 'All' : i.num != null ? 'No. ' + i.num + i.letter : '—'));

      const t = el('span', 't');
      const a = el('a', '', i.title); a.href = i.url; t.append(a);
      if (i === latest) t.append(' ', el('span', 'latest', 'latest'));
      li.append(t);

      const m = moonFor(i);
      const badge = el('span', 'badge' + (m.blue ? ' blue' : ''));
      const moon = el('span', 'm', m.key); moon.setAttribute('aria-hidden', 'true');
      badge.append(moon);
      const dateText = i.date ? i.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
      badge.title = [dateText, m.label, m.blue && 'a blue moon'].filter(Boolean).join(', ');
      badge.setAttribute('role', 'img');
      badge.setAttribute('aria-label', [dateText, m.label, m.blue && 'a blue moon'].filter(Boolean).join(', ') || 'moon');
      li.append(badge);
      ol.append(li);
    }
    det.append(ol);
    root.append(det);
  });
}

async function load() {
  const dirs = (await listing(BASE)).filter(e => e.dir)
    .map(e => ({ e, m: VOLUME_RE.exec(e.name) })).filter(x => x.m);
  volumes = await Promise.all(dirs.map(async ({ e, m }) => {
    const number = parseInt(m[1], 10);
    const files = (await listing(new URL(e.url))).filter(f => !f.dir && /\.pdf$/i.test(f.name));
    return { number, label: volumeLabel(m[2]), issues: files.map(f => parseIssue(f, number)).sort(byOrder) };
  }));
  volumes = volumes.filter(v => v.issues.length).sort((a, b) => b.number - a.number);
  render();
}

preview?.addEventListener('change', render);
root.replaceChildren(el('p', '', 'Loading issues…'));
load().catch(() => root.replaceChildren(el('p', '', 'The issue list could not be loaded. The folders below still have every issue.')));
}
