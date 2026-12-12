/* Reads a CSV file (as saved by Google Sheets, Excel, or Numbers) into a list of rows.
   The first line is the header; each row becomes an object keyed by the header names,
   lower-cased with spaces turned into underscores. Quoted cells may contain commas,
   line breaks, and doubled quotes (""). */
window.MooncalfCSV = (() => {
  function parseCSV(text) {
    const rows = []; let row = [], field = '', q = false;
    text = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(field); field = ''; if (row.some(f => f.trim())) rows.push(row); row = []; }
      else field += c;
    }
    row.push(field); if (row.some(f => f.trim())) rows.push(row);
    const head = rows.shift().map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
    return rows.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  }

  async function load(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(url + ': ' + r.status);
    return parseCSV(await r.text());
  }

  return { parseCSV, load };
})();
