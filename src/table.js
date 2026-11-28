export function splitCsv(text, d) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && cell === '') q = true;
    else if (c === d) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ''));
}
export function splitMd(line) {
  let s = line.trim(); if (s.startsWith('|')) s = s.slice(1); if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const out = []; let cur = '';
  for (let i = 0; i < s.length; i++) { if (s[i] === '\\' && s[i + 1] === '|') { cur += '|'; i++; } else if (s[i] === '|') { out.push(cur.trim()); cur = ''; } else cur += s[i]; }
  out.push(cur.trim()); return out;
}
const isSep = cells => cells.length > 0 && cells.every(c => /^:?-{1,}:?$/.test(c));
export function detect(text) {
  const t = text.trim(); const first = t.split(/\r?\n/)[0] || '';
  if (/^\s*[\[{]/.test(t)) return 'json';
  if (first.includes('|')) return 'md';
  if (first.includes('\t')) return 'tsv';
  return 'csv';
}
export function parse(text, kind = detect(text)) {
  let rows, align = [];
  if (kind === 'json') {
    const data = JSON.parse(text); const arr = Array.isArray(data) ? data : [data];
    const keys = [...new Set(arr.flatMap(o => Object.keys(o)))];
    rows = [keys, ...arr.map(o => keys.map(k => o[k] == null ? '' : String(o[k])))];
  } else if (kind === 'md') {
    const lines = text.split(/\r?\n/).filter(l => l.trim()); rows = [];
    for (const l of lines) { const c = splitMd(l); if (rows.length === 1 && isSep(c)) { align = c.map(x => x.startsWith(':') && x.endsWith(':') ? 'c' : x.endsWith(':') ? 'r' : x.startsWith(':') ? 'l' : ''); } else rows.push(c); }
  } else rows = splitCsv(text, kind === 'tsv' ? '\t' : ',');
  if (!rows.length) return { head: [], rows: [], align: [] };
  const n = Math.max(...rows.map(r => r.length));
  const pad = r => Array.from({ length: n }, (_, i) => r[i] ?? '');
  const [head, ...body] = rows.map(pad);
  return { head, rows: body, align: Array.from({ length: n }, (_, i) => align[i] || '') };
}
export function guessAlign(t) {
  return t.head.map((_, i) => t.rows.length && t.rows.every(r => r[i] === '' || /^[-+]?\d[\d,]*(\.\d+)?%?$/.test(r[i].trim())) ? 'r' : (t.align[i] || 'l'));
}
const w = s => [...s].length;
export function toMd(t, { pretty = true } = {}) {
  const esc = s => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const head = t.head.map(esc), rows = t.rows.map(r => r.map(esc));
  const al = t.align.map(a => a || 'l');
  const wid = head.map((h, i) => pretty ? Math.max(3, w(h), ...rows.map(r => w(r[i]))) : 3);
  const cell = (s, i) => { const gap = wid[i] - w(s); return al[i] === 'r' ? ' '.repeat(gap) + s : al[i] === 'c' ? ' '.repeat(gap >> 1) + s + ' '.repeat(gap - (gap >> 1)) : s + ' '.repeat(gap); };
  const line = r => '| ' + r.map(cell).join(' | ') + ' |';
  const sep = '| ' + al.map((a, i) => a === 'r' ? '-'.repeat(wid[i] - 1) + ':' : a === 'c' ? ':' + '-'.repeat(wid[i] - 2) + ':' : '-'.repeat(wid[i])).join(' | ') + ' |';
  return [line(head), sep, ...rows.map(line)].join('\n');
}
export function toCsv(t, d = ',') {
  const q = s => new RegExp(`["${d}\\n]`).test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  return [t.head, ...t.rows].map(r => r.map(q).join(d)).join('\n');
}
export function toJson(t) { return JSON.stringify(t.rows.map(r => Object.fromEntries(t.head.map((h, i) => [h, r[i]]))), null, 2); }
export function toHtml(t) {
  const e = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const a = i => t.align[i] === 'r' ? ' align="right"' : t.align[i] === 'c' ? ' align="center"' : '';
  return `<table>\n<thead><tr>${t.head.map((h, i) => `<th${a(i)}>${e(h)}</th>`).join('')}</tr></thead>\n<tbody>\n${t.rows.map(r => `<tr>${r.map((c, i) => `<td${a(i)}>${e(c)}</td>`).join('')}</tr>`).join('\n')}\n</tbody>\n</table>`;
}
export function sortBy(t, col, dir = 1) {
  const num = t.rows.every(r => r[col] === '' || !isNaN(parseFloat(r[col].replace(/,/g, ''))));
  const key = r => num ? parseFloat(r[col].replace(/,/g, '')) || 0 : r[col].toLowerCase();
  return { ...t, rows: [...t.rows].sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0) * dir) };
}
export function transpose(t) { const all = [t.head, ...t.rows]; const out = t.head.map((_, i) => all.map(r => r[i])); const [head, ...rows] = out; return { head, rows, align: head.map(() => '') }; }
export function dropCol(t, i) { const f = r => r.filter((_, j) => j !== i); return { head: f(t.head), rows: t.rows.map(f), align: f(t.align) }; }
