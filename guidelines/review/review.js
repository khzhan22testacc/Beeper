'use strict';
// Beeper guideline review page. Reads ../tracker/tracker.json (built by tools/tracker.py build).
// Your marks are saved on this device; "Download marks" or "Copy marks" gives a file for the repo
// (guidelines/tracker/reviews/), which tools/tracker.py apply-reviews merges into the CSV.

const KEY = 'beeper-guideline-review-marks';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let data = null, marks = {}, current = null;

function loadMarks() { try { marks = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { marks = {}; } }
function saveMarks() { localStorage.setItem(KEY, JSON.stringify(marks)); updatePending(); }

// A mark only counts for the link and questions you actually looked at.
function markFor(r) {
  const m = marks[r.rec_id];
  if (m && m.link === r.link && m.question_ids === r.question_ids) return m;
  return null;
}
function statusOf(r) { const m = markFor(r); return m ? m.status : (r.review_status || 'unreviewed'); }
function ready(r) { return !!(r.quote && r.link); }

function pendingItems() {
  return data.rows.filter(r => { const m = markFor(r); return m && (m.status !== r.review_status || (m.note || '') !== (r.review_note || '')); })
    .map(r => ({ rec_id: r.rec_id, status: marks[r.rec_id].status, note: marks[r.rec_id].note || '', at: marks[r.rec_id].at,
                 link: r.link, question_ids: r.question_ids }));
}
function updatePending() {
  const n = pendingItems().length;
  $('#pending').textContent = n ? `${n} mark${n > 1 ? 's' : ''} not in the repo yet` : 'All marks are in the repo';
}

function badge(text, kind) { return `<span class="badge ${kind || ''}">${esc(text)}</span>`; }
function linkBadge(s) {
  return { pass: badge('link checked', 'b-good'), 'page-only': badge('PDF page only', 'b-warn'), fail: badge('link broken', 'b-bad'),
           inaccessible: badge('guideline not readable', 'b-bad') }[s] || badge('link not checked');
}
function reviewBadge(s) { return s === 'verified' ? badge('verified', 'b-good') : s === 'flagged' ? badge('flagged', 'b-bad') : ''; }
function covBadge(c) { return { Covered: badge('question live', 'b-good'), Draft: badge('draft question', 'b-warn'), Gap: badge('no question') }[c] || badge(c); }

function filtered() {
  const g = $('#guide').value, show = $('#show').value, q = $('#q').value.trim().toLowerCase();
  return data.rows.filter(r => {
    if (g && r.guideline !== g) return false;
    const s = statusOf(r);
    if (show === 'todo' && !(ready(r) && s === 'unreviewed')) return false;
    if (show === 'flagged' && s !== 'flagged') return false;
    if (show === 'verified' && s !== 'verified') return false;
    if (show === 'gap' && !r.coverage.startsWith('Gap')) return false;
    if (q && !(r.rec_id + ' ' + r.summary + ' ' + r.quote + ' ' + r.section + ' ' + r.question_ids).toLowerCase().includes(q)) return false;
    return true;
  });
}

function renderList() {
  current = null;
  $('#detail').classList.add('hidden'); $('#list').classList.remove('hidden');
  const rows = filtered();
  if (!rows.length) {
    const msg = $('#show').value === 'todo' ? 'Nothing waiting for review here. Rows show up once the pipeline has filled in the quote and link.' : 'No rows match.';
    $('#list').innerHTML = `<p class="empty">${msg}</p>`; return;
  }
  $('#list').innerHTML = `<p class="meta">${rows.length} row${rows.length > 1 ? 's' : ''}</p>` + rows.map(r => `
    <div class="card row" data-id="${esc(r.rec_id)}">
      <div class="meta">${esc(r.guideline)} · ${esc(r.section)} ${esc(r.guideline_no)}</div>
      <div>${esc(r.summary)}</div>
      <div>${covBadge(r.coverage)}${ready(r) ? linkBadge(r.link_status) : badge('not filled yet')}${reviewBadge(statusOf(r))}</div>
    </div>`).join('');
  document.querySelectorAll('.row').forEach(el => el.onclick = () => openRow(el.dataset.id));
}

function renderQuestion(id) {
  const q = data.questions[id];
  if (!q) return `<div class="q"><b>${esc(id)}</b>: not found in either bank.</div>`;
  const opts = (q.options || []).map(o => `<div class="opt ${o.label === q.answer ? 'right' : ''}"><b>${esc(o.label)}.</b> ${esc(o.text)}${o.explanation ? `<small>${esc(o.explanation)}</small>` : ''}</div>`).join('');
  const refs = (q.references || []).map(r => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title || r.url)}</a>${r.supports ? `<br><span class="meta">${esc(r.supports)}</span>` : ''}</li>`).join('');
  return `<div class="q">
    <div class="meta">${esc(id)} ${q._bank === 'draft' ? badge('draft, not published', 'b-warn') : badge('live in Beeper', 'b-good')} ${esc(q.topic || '')}</div>
    <p class="stem">${esc(q.stem)}</p><p><b>${esc(q.lead)}</b></p>${opts}
    <p>${esc(q.explanation)}</p>${refs ? `<ul>${refs}</ul>` : ''}
  </div>`;
}

function openRow(id) {
  const r = data.rows.find(x => x.rec_id === id); if (!r) return;
  current = r;
  const m = markFor(r);
  const ids = (r.question_ids || '').split(',').map(s => s.trim()).filter(Boolean);
  $('#list').classList.add('hidden');
  const d = $('#detail'); d.classList.remove('hidden');
  d.innerHTML = `
    <button class="ghost" id="back">‹ Back</button>
    <div class="card">
      <div class="meta">${esc(r.rec_id)} · ${esc(r.guideline)} · ${esc(r.section)} ${esc(r.guideline_no)}</div>
      ${r.quote ? `<blockquote>${esc(r.quote)}</blockquote>` : `<p>${esc(r.summary)} <span class="meta">(paraphrase; quote not filled yet)</span></p>`}
      <div class="meta">${esc(r.strength)}${r.type ? ' · ' + esc(r.type) : ''}${r.currency && r.currency !== 'current' ? ' · ' + esc(r.currency) : ''}</div>
      <div>${linkBadge(r.link_status)}${covBadge(r.coverage)}${reviewBadge(statusOf(r))}</div>
      ${r.link ? `<a class="open" href="${esc(r.link)}" target="_blank" rel="noopener">Open in the guideline ↗</a>` : ''}
      ${r.link_note ? `<p class="meta">Link note: ${esc(r.link_note)}</p>` : ''}
      ${r.question_note ? `<p class="meta">Second check: ${esc(r.question_note)}</p>` : ''}
      ${ids.length ? ids.map(renderQuestion).join('') : '<p class="meta">No question tests this recommendation yet.</p>'}
      <textarea id="note" placeholder="Note (what's wrong, or anything to change)">${esc(m ? m.note : r.review_note || '')}</textarea>
      <div class="actions">
        <button class="ok" id="ok">✓ Verified</button>
        <button class="flag" id="flag">⚑ Flag</button>
        <button class="ghost" id="clear">Clear my mark</button>
        <button class="ghost" id="next">Next ›</button>
      </div>
      <p class="meta">Verified means the quote is the guideline's own wording, the link lands on it, and the question tests it correctly.</p>
    </div>`;
  $('#back').onclick = renderList;
  const set = status => { marks[r.rec_id] = { status, note: $('#note').value.trim(), at: new Date().toISOString().slice(0, 16).replace('T', ' '), link: r.link, question_ids: r.question_ids }; saveMarks(); };
  $('#ok').onclick = () => { set('verified'); next(); };
  $('#flag').onclick = () => { if (!$('#note').value.trim()) { $('#note').focus(); $('#note').placeholder = 'Add a short note so the fix is clear'; return; } set('flagged'); next(); };
  $('#clear').onclick = () => { delete marks[r.rec_id]; saveMarks(); openRow(r.rec_id); };
  $('#next').onclick = next;
  window.scrollTo(0, 0);
}

function next() {
  // Rows are in guideline order, so the next row is the first one after the current row that still matches.
  const all = data.rows, rows = new Set(filtered().map(r => r.rec_id));
  const i = all.findIndex(x => x.rec_id === current?.rec_id);
  const n = all.slice(i + 1).find(x => rows.has(x.rec_id)) || all.find(x => rows.has(x.rec_id) && x.rec_id !== current?.rec_id);
  n ? openRow(n.rec_id) : renderList();
}

function exportPayload() {
  return JSON.stringify({ type: 'guideline-review', reviewer: localStorage.getItem('beeper-reviewer') || 'Kevin',
                          exported: new Date().toISOString().slice(0, 16).replace('T', ' '), items: pendingItems() }, null, 1);
}
$('#export').onclick = () => {
  if (!pendingItems().length) { alert('No new marks to download.'); return; }
  const blob = new Blob([exportPayload()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `review-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '')}.json`;
  a.click();
};
$('#copy').onclick = async () => {
  if (!pendingItems().length) { alert('No new marks to copy.'); return; }
  try { await navigator.clipboard.writeText(exportPayload()); alert('Copied. Paste it to Claude, or into a new file in guidelines/tracker/reviews/.'); }
  catch { alert('Copy did not work here; use Download marks.'); }
};

async function start() {
  loadMarks();
  try {
    const res = await fetch('../tracker/tracker.json', { cache: 'no-cache' });
    data = await res.json();
  } catch (e) { $('#list').innerHTML = '<p class="empty">Could not load the tracker. Check your connection and reload.</p>'; return; }
  const guides = [...new Set(data.rows.map(r => r.guideline))];
  $('#guide').innerHTML = '<option value="">All guidelines</option>' + guides.map(g => {
    const rs = data.rows.filter(r => r.guideline === g), todo = rs.filter(r => ready(r) && statusOf(r) === 'unreviewed').length;
    return `<option value="${esc(g)}">${esc(g)}${todo ? ` (${todo} to review)` : ''}</option>`;
  }).join('');
  ['#guide', '#show'].forEach(s => $(s).onchange = renderList);
  $('#q').oninput = renderList;
  updatePending();
  renderList();
}
start();
