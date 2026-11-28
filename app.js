import { parse, detect, toMd, toCsv, toJson, toHtml, sortBy, transpose, guessAlign } from './src/table.js';
const $ = s => document.querySelector(s);
const sample = `Region,Quarter,Revenue,Growth
North,Q1,48200,4.2%
South,Q1,39150,1.8%
East,Q1,52900,6.9%
West,Q1,31475,-2.1%
Central,Q1,27640,3.3%`;
let fmt = 'md', pretty = true, tab = null, sortCol = -1, dir = 1;
$('#src').value = sample;
function load() { try { tab = parse($('#src').value); tab.align = tab.align.map((a, i) => a || guessAlign(tab)[i]); $('#kind').textContent = detect($('#src').value).toUpperCase(); } catch (e) { $('#kind').textContent = 'invalid'; } render(); }
function render() {
  if (!tab) return;
  const t = sortCol >= 0 ? sortBy(tab, sortCol, dir) : tab;
  $('#out').textContent = { md: () => toMd(t, { pretty }), csv: () => toCsv(t), json: () => toJson(t), html: () => toHtml(t) }[fmt]();
  $('#pv').innerHTML = '<thead><tr>' + t.head.map((h, i) => `<th data-i="${i}" class="${t.align[i] === 'r' ? 'r' : ''}">${esc(h)}<b>${sortCol === i ? (dir > 0 ? '↑' : '↓') : ''}</b></th>`).join('') + '</tr></thead><tbody>' + t.rows.map(r => '<tr>' + r.map((c, i) => `<td class="${t.align[i] === 'r' ? 'r' : ''}">${esc(c)}</td>`).join('') + '</tr>').join('') + '</tbody>';
}
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
$('#src').addEventListener('input', () => { sortCol = -1; load(); });
$('#fmt').onclick = e => { const b = e.target.closest('button'); if (!b) return; fmt = b.dataset.f; document.querySelectorAll('#fmt button').forEach(x => x.classList.toggle('on', x === b)); render(); };
$('#pv').onclick = e => { const th = e.target.closest('th'); if (!th) return; const i = +th.dataset.i; dir = sortCol === i ? -dir : 1; sortCol = i; render(); };
$('#tr').onclick = () => { $('#src').value = toCsv(transpose(sortCol >= 0 ? sortBy(tab, sortCol, dir) : tab)); sortCol = -1; load(); };
$('#pretty').onclick = () => { pretty = !pretty; $('#pretty').classList.toggle('on', pretty); render(); };
$('#copy').onclick = async () => { try { await navigator.clipboard.writeText($('#out').textContent); $('#copy').textContent = 'Copied'; setTimeout(() => $('#copy').textContent = 'Copy', 1200); } catch { } };
$('#theme').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; };
$('#pretty').classList.add('on');
window.__setFmt = f => document.querySelector(`#fmt [data-f=${f}]`).click(); window.__sort = (i, d = 1) => { sortCol = i; dir = d; render(); };
load(); window.__ready = true;
