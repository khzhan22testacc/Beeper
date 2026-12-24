'use strict';
// Beeper guideline review page. Reads ../tracker/tracker.json (built by tools/tracker.py build).
// Two quick checks per item: does the link land on the right text, and is the question right?
// Marks are saved on this device. "Download marks" / "Copy marks" gives a file for
// guidelines/tracker/reviews/, which tools/tracker.py apply-reviews merges into the repo.

const KEY = 'beeper-guideline-review-v2';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stamp = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
let data = null, marks = { q: {}, r: {}, w: {} }, current = null, hist = [];

function loadMarks() {
  try { marks = Object.assign({ q: {}, r: {}, w: {} }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { marks = { q: {}, r: {}, w: {} }; }
}
function saveMarks() { localStorage.setItem(KEY, JSON.stringify(marks)); updatePending(); }
const mode = () => $('#mode').value;

// ---------- state: repo marks overlaid with this device's marks (only if the item hasn't changed) ----------
function qState(q) {
  const m = marks.q[q.id];
  const local = m && m.fp === q._fp ? m : null;
  const repo = q._review || {};
  return { link: local?.link_ok ?? repo.link_ok ?? '', ok: local?.question_ok ?? repo.question_ok ?? '', note: local?.note ?? repo.note ?? '', local: !!local };
}
function rState(r) {
  const m = marks.r[r.rec_id];
  const local = m && m.link === r.link && m.question_ids === r.question_ids ? m : null;
  return { link: local?.link_ok ?? r.review_link ?? '', ok: local?.question ?? r.review_question ?? '', note: local?.note ?? r.review_note ?? '', local: !!local };
}
function wState(r) { const m = marks.w[r.rec_id]; return m && m.want !== undefined ? m.want : (r.want_question || ''); }
function doneQ(q) { const s = qState(q); return s.ok !== '' && (s.link !== '' || !refLinks(q).length); }
function doneR(r) { const s = rState(r); return (s.link !== '' || !r.link) && s.ok !== ''; }
function flaggedQ(q) { const s = qState(q); return s.link === 'wrong' || s.ok === 'wrong'; }
function flaggedR(r) { const s = rState(r); return s.link === 'wrong' || s.ok === 'wrong'; }
const refLinks = q => (q.references || []).filter(r => /^https?:\/\//.test(r.url || ''));
const qids = r => (r.question_ids || '').split(',').map(s => s.trim()).filter(Boolean);
const rowsById = () => Object.fromEntries(data.rows.map(r => [r.rec_id, r]));

function pendingItems() {
  const out = [];
  for (const q of Object.values(data.questions)) {
    const m = marks.q[q.id]; if (!m || m.fp !== q._fp) continue;
    const repo = q._review || {};
    if ((m.link_ok ?? '') !== (repo.link_ok ?? '') || (m.question_ok ?? '') !== (repo.question_ok ?? '') || (m.note || '') !== (repo.note || ''))
      out.push({ question_id: q.id, fingerprint: q._fp, link_ok: m.link_ok ?? null, question_ok: m.question_ok ?? null, note: m.note || '', at: m.at });
  }
  for (const r of data.rows) {
    const m = marks.r[r.rec_id]; if (!m || m.link !== r.link || m.question_ids !== r.question_ids) continue;
    if ((m.link_ok ?? '') !== (r.review_link || '') || (m.question ?? '') !== (r.review_question || '') || (m.note || '') !== (r.review_note || ''))
      out.push({ rec_id: r.rec_id, link_ok: m.link_ok ?? null, question: m.question ?? null, note: m.note || '', at: m.at, link: r.link, question_ids: r.question_ids });
  }
  for (const r of data.rows) {
    const m = marks.w[r.rec_id]; if (!m || m.want === undefined) continue;
    if (m.want !== (r.want_question || '')) out.push({ rec_id: r.rec_id, want: m.want, at: m.at });
  }
  return out;
}
function updatePending() {
  const n = pendingItems().length;
  $('#pending').textContent = n ? `${n} mark${n > 1 ? 's' : ''} not saved to the repo yet` : 'All marks are in the repo';
}

// ---------- small helpers ----------
const badge = (t, k) => `<span class="badge ${k || ''}">${esc(t)}</span>`;
function checkBadges(s, hasLink) {
  const l = !hasLink ? '' : s.link === 'ok' ? badge('link ✓', 'b-good') : s.link === 'wrong' ? badge('link ✗', 'b-bad') : '';
  const q = s.ok === 'ok' ? badge('question ✓', 'b-good') : s.ok === 'wrong' ? badge('question ✗', 'b-bad') : s.ok === 'missing' ? badge('no question', 'b-warn') : '';
  return l + q;
}
function seg(name, value, opts) {
  return `<div class="seg" data-name="${name}">` + opts.map(([v, label, cls]) =>
    `<button type="button" class="${value === v ? 'on ' + cls : ''}" data-v="${v}">${label}</button>`).join('') + '</div>';
}

// ---------- filters ----------
const SHOW = {
  q: [['todo', 'To check'], ['flagged', 'Flagged'], ['done', 'Checked'], ['all', 'All']],
  r: [['todo', 'To check'], ['flagged', 'Flagged'], ['done', 'Checked'], ['gap', 'Gaps (no question)'], ['all', 'All']],
  w: [['all', 'All'], ['cyes', "Claude's picks to confirm"], ['cno', "Claude's skips to check"], ['yes', 'Selected'], ['todo', 'Not decided'], ['no', 'Skipped'], ['wantgap', 'Selected, no question yet']],
};
function fillShow() {
  const sel = $('#show'), prev = sel.value, opts = SHOW[mode()];
  sel.innerHTML = opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  if (opts.some(o => o[0] === prev)) sel.value = prev;
}
function groupOfQ(q) { return q.source?.book || 'Other'; }
function fillGroups() {
  const sel = $('#group'), prev = sel.value;
  let groups, count;
  if (mode() === 'q') {
    const qs = Object.values(data.questions).filter(q => q._bank === 'live');
    groups = [...new Set(qs.map(groupOfQ))].sort();
    count = g => qs.filter(q => groupOfQ(q) === g && !doneQ(q)).length;
  } else if (mode() === 'w') {
    groups = [...new Set(data.rows.map(r => r.guideline))];
    count = g => data.rows.filter(r => r.guideline === g && !wState(r)).length;
  } else {
    groups = [...new Set(data.rows.map(r => r.guideline))];
    count = g => data.rows.filter(r => r.guideline === g && (r.link || qids(r).length) && !doneR(r)).length;
  }
  sel.innerHTML = `<option value="">All ${mode() === 'q' ? 'sources' : 'guidelines'}</option>` +
    groups.map(g => { const n = count(g); return `<option value="${esc(g)}">${esc(g)}${n ? ` (${n} left)` : ' ✓'}</option>`; }).join('');
  if (groups.includes(prev)) sel.value = prev;
}
function filtered() {
  const g = $('#group').value, show = $('#show').value, term = $('#q').value.trim().toLowerCase();
  if (mode() === 'q') {
    return Object.values(data.questions).filter(q => q._bank === 'live' || show === 'all').filter(q => {
      if (g && groupOfQ(q) !== g) return false;
      if (show === 'todo' && doneQ(q)) return false;
      if (show === 'flagged' && !flaggedQ(q)) return false;
      if (show === 'done' && !doneQ(q)) return false;
      if (term && !(q.id + ' ' + q.topic + ' ' + q.stem + ' ' + q.lead + ' ' + q._recs.join(' ')).toLowerCase().includes(term)) return false;
      return true;
    });
  }
  if (mode() === 'w') {
    return data.rows.filter(r => {
      if (g && r.guideline !== g) return false;
      const w = wState(r);
      if (show === 'todo' && w) return false;
      if (show === 'yes' && w !== 'yes') return false;
      if (show === 'no' && w !== 'no') return false;
      if (show === 'wantgap' && !(w === 'yes' && !qids(r).length)) return false;
      if (show === 'cyes' && !(r.claude_pick === 'yes' && !w)) return false;
      if (show === 'cno' && !(r.claude_pick === 'no' && !w)) return false;
      if (term && !(r.rec_id + ' ' + r.summary + ' ' + r.quote + ' ' + r.section + ' ' + r.question_ids).toLowerCase().includes(term)) return false;
      return true;
    });
  }
  return data.rows.filter(r => {
    if (g && r.guideline !== g) return false;
    if (show === 'todo' && (!(r.link || qids(r).length) || doneR(r))) return false;
    if (show === 'flagged' && !flaggedR(r)) return false;
    if (show === 'done' && !doneR(r)) return false;
    if (show === 'gap' && !String(r.coverage).startsWith('Gap')) return false;
    if (term && !(r.rec_id + ' ' + r.summary + ' ' + r.quote + ' ' + r.section + ' ' + r.question_ids).toLowerCase().includes(term)) return false;
    return true;
  });
}

// ---------- list ----------
function renderList() {
  current = null; hist = [];
  $('#detail').classList.add('hidden'); $('#list').classList.remove('hidden');
  fillShow();
  fillGroups();
  const items = filtered();
  const total = mode() === 'q' ? Object.values(data.questions).filter(q => q._bank === 'live').length : data.rows.length;
  const done = mode() === 'q' ? Object.values(data.questions).filter(q => q._bank === 'live' && doneQ(q)).length
    : mode() === 'w' ? data.rows.filter(r => wState(r)).length : data.rows.filter(doneR).length;
  const head = `<div class="progress"><div style="width:${(100 * done / total).toFixed(1)}%"></div></div><p class="meta"><span id="donecount">${done}</span> of ${total} ${mode() === 'w' ? 'decided' : 'checked'} · ${items.length} shown</p>`;
  if (!items.length) { $('#list').innerHTML = head + '<p class="empty">Nothing here.</p>'; return; }
  if (mode() === 'q') {
    $('#list').innerHTML = head + items.map(q => `
      <div class="card row" data-id="${esc(q.id)}">
        <div class="meta">${esc(q.id)} · ${esc(groupOfQ(q))}${q._bank === 'draft' ? ' · draft' : ''}</div>
        <div><b>${esc(q.topic)}</b> · ${esc(q.lead)}</div>
        <div>${checkBadges(qState(q), refLinks(q).length)}${q._recs.length ? '' : badge('not matched to a recommendation', 'b-warn')}</div>
      </div>`).join('');
  } else if (mode() === 'w') {
    const sel = data.rows.filter(r => wState(r) === 'yes').length;
    $('#list').innerHTML = head.replace('</p>', ` · <b id="selcount">${sel} selected</b></p>`) +
      '<p class="meta">Tick ✓ for a question, ✗ to skip. "Claude: pick" or "Claude: skip" is my first pass and counts for nothing until you tick. Tap the text to open one.</p>' +
      acceptBar(items) + items.map(r => `
      <div class="card pickrow" data-id="${esc(r.rec_id)}">
        <div class="pickbtns"><button type="button" class="pick ${wState(r) === 'yes' ? 'on' : ''}" aria-label="Want a question" aria-pressed="${wState(r) === 'yes'}">✓</button><button type="button" class="pick nope ${wState(r) === 'no' ? 'on' : ''}" aria-label="Skip" aria-pressed="${wState(r) === 'no'}">✗</button></div>
        <div class="row" data-id="${esc(r.rec_id)}">
          <div class="meta">${esc(r.rec_id)} · ${esc(r.guideline)} · ${esc(r.section)}</div>
          <div>${esc(r.summary)}</div>
          <div class="wb">${strengthBadge(r)}${wantBadges(r)}</div>
        </div>
      </div>`).join('');
    document.querySelectorAll('.pickrow .row').forEach(wirePeek);
    const acc = document.getElementById('acceptclaude');
    if (acc) acc.onclick = () => {
      const todo = items.filter(r => r.claude_pick && !wState(r));
      if (!confirm(`Mark ${todo.length} shown recommendations the way Claude picked them (${todo.filter(r => r.claude_pick === 'yes').length} want, ${todo.filter(r => r.claude_pick === 'no').length} skip)? You can still change any of them.`)) return;
      for (const r of todo) marks.w[r.rec_id] = { want: r.claude_pick, at: stamp(), via: 'accepted-claude' };
      saveMarks(); renderList();
    };
    document.querySelectorAll('.pickrow .pick').forEach(b => b.onclick = e => {
      e.stopPropagation();
      const card = b.closest('.pickrow'), id = card.dataset.id, r = rowsById()[id];
      const v = b.classList.contains('nope') ? 'no' : 'yes';
      const now = wState(r) === v ? '' : v;
      marks.w[id] = { want: now, at: stamp() };
      saveMarks();
      card.querySelectorAll('.pick').forEach(x => { const on = (x.classList.contains('nope') ? 'no' : 'yes') === now; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      card.querySelector('.wb').innerHTML = strengthBadge(r) + wantBadges(r);
      const n = data.rows.filter(x => wState(x) === 'yes').length;
      const sc = document.getElementById('selcount'); if (sc) sc.textContent = `${n} selected`;
      const d = data.rows.filter(x => wState(x)).length;
      const dc = document.getElementById('donecount'); if (dc) dc.textContent = d;
      const bar = document.querySelector('#list .progress div'); if (bar) bar.style.width = (100 * d / data.rows.length).toFixed(1) + '%';
    });
  } else {
    $('#list').innerHTML = head + items.map(r => `
      <div class="card row" data-id="${esc(r.rec_id)}">
        <div class="meta">${esc(r.rec_id)} · ${esc(r.guideline)}</div>
        <div>${esc(r.summary)}</div>
        <div>${r.quote ? '' : badge('quote not filled yet')}${qids(r).length ? '' : badge('no question', 'b-warn')}${checkBadges(rState(r), !!r.link)}</div>
      </div>`).join('');
  }
  document.querySelectorAll('.row').forEach(el => el.onclick = () => open(el.dataset.id));
}

// ---------- detail ----------
function questionHTML(q, compact) {
  const opts = (q.options || []).map(o => `<div class="opt ${o.label === q.answer ? 'right' : ''}"><b>${esc(o.label)}.</b> ${esc(o.text)}${o.explanation ? `<small>${esc(o.explanation)}</small>` : ''}</div>`).join('');
  return `<p class="stem">${esc(q.stem)}</p><p><b>${esc(q.lead)}</b></p>${opts}<p>${esc(q.explanation)}</p>`;
}
function recHTML(r) {
  return `<div class="rec"><div class="meta">${esc(r.rec_id)} · ${esc(r.guideline)} · ${esc(r.section)} ${esc(r.guideline_no)}${r.strength ? ' · ' + esc(r.strength) : ''}</div>
    ${r.quote ? `<blockquote>${esc(r.quote)}</blockquote>` : `<p>${esc(r.summary)} <span class="meta">(paraphrase)</span></p>`}
    ${r.currency && r.currency !== 'current' ? `<p class="meta">${esc(r.currency)}</p>` : ''}</div>`;
}

const safeUrl = u => /^https:\/\//i.test(u || '') ? u : '';
function guideLinks(r) {
  const g = (data.guidelines || []).find(x => x.guideline === r.guideline) || {};
  const jump = safeUrl(r.link), home = safeUrl(g.url);
  const out = [];
  if (jump) out.push(`<a class="open" href="${esc(jump)}" target="_blank" rel="noopener">Open at this recommendation ↗</a>`);
  if (home && home !== jump) out.push(`<a class="open ${jump ? 'ghostlink' : ''}" href="${esc(home)}" target="_blank" rel="noopener">Open the full guideline ↗</a>`);
  if (!out.length) return '<p class="meta">No link for this guideline yet.</p>';
  if (!jump) out.push('<p class="meta">No jump link to this exact recommendation yet, so this opens the guideline itself.</p>');
  return `<div class="links">${out.join('')}</div>`;
}

function strengthBadge(r) {
  const t = (r.strength || '').trim();
  return t && t !== '—' ? badge(t, 'b-str') : badge('no grade listed', 'b-nostr');
}

// ---------- hold or hover 1 s to see the full statement ----------
const PEEK_MS = 1000;
let peekTimer = null, peekShown = false, peekTouch = false;
function hidePeek() {
  clearTimeout(peekTimer); peekTimer = null;
  const p = document.getElementById('peek'); if (p) p.remove();
  document.querySelectorAll('.row.peeking').forEach(e => e.classList.remove('peeking'));
}
function showPeek(el) {
  hidePeek();
  const r = rowsById()[el.dataset.id]; if (!r) return;
  const p = document.createElement('div');
  p.id = 'peek';
  const full = (r.quote || '').trim();
  p.innerHTML = `<div class="meta">${esc(r.rec_id)} · ${esc(r.guideline)}${r.guideline_no ? ' · ' + esc(r.guideline_no) : ''}${r.strength ? ' · ' + esc(r.strength) : ''}</div>` +
    (full ? `<div class="peektext">${esc(full)}</div>`
          : `<div class="peektext">${esc(r.summary)}</div><div class="meta">Exact guideline wording not added yet, so this is the summary.</div>`) +
    (r.claude_pick ? `<div class="meta">Claude ${r.claude_pick === 'yes' ? 'picked' : 'skipped'} this: ${esc(r.claude_reason)}</div>` : '');
  document.body.appendChild(p);
  const box = el.getBoundingClientRect(), h = p.offsetHeight;
  const below = box.bottom + 8 + h < window.innerHeight - 60;
  p.style.top = Math.max(8, below ? box.bottom + 8 : box.top - h - 8) + 'px';
  el.classList.add('peeking');
  peekShown = true;
}
function wirePeek(el) {
  const start = touch => { clearTimeout(peekTimer); peekShown = false; peekTouch = !!touch; el.classList.add('pressing'); peekTimer = setTimeout(() => { el.classList.remove('pressing'); showPeek(el); }, PEEK_MS); };
  const cancel = () => { clearTimeout(peekTimer); peekTimer = null; el.classList.remove('pressing'); };
  // mouse: hover 2 s shows it, leaving hides it
  el.addEventListener('mouseenter', e => { if (e.pointerType === 'touch' || el._touched) return; start(); });
  el.addEventListener('mouseleave', () => { if (el._touched) return; cancel(); hidePeek(); });
  // touch: press and hold 2 s; moving the finger (scrolling) cancels
  el.addEventListener('touchstart', () => { el._touched = true; start(true); }, { passive: true });
  el.addEventListener('touchmove', cancel, { passive: true });
  el.addEventListener('touchend', cancel);
  el.addEventListener('touchcancel', cancel);
  el.addEventListener('contextmenu', e => e.preventDefault());
  // a hold that opened the peek should not also open the recommendation
  el.addEventListener('click', e => {
    if (peekShown && peekTouch) { e.stopImmediatePropagation(); e.preventDefault(); peekShown = false; return; }
    hidePeek();
  }, true);
}
document.addEventListener('touchstart', e => { if (document.getElementById('peek') && !e.target.closest('.row.peeking')) hidePeek(); }, { passive: true });
window.addEventListener('scroll', () => { if (document.getElementById('peek')) hidePeek(); }, { passive: true });

function wantBadges(r) {
  const n = qids(r).length, w = wState(r);
  return (n ? badge(`${n} question${n > 1 ? 's' : ''} in Beeper`, 'b-good') : badge('no question yet')) +
    (r.yield === 'Low-yield' ? badge('marked low-yield') : '') +
    (r.currency && r.currency !== 'current' ? badge('superseded', 'b-warn') : '') +
    (r.type && !['Recommendation'].includes(r.type) ? badge(r.type) : '') +
    (w === 'yes' ? badge('want ✓', 'b-good') : w === 'no' ? badge('skip', 'b-bad') : '') +
    claudeBadge(r);
}
function claudeBadge(r) {
  if (!r.claude_pick) return '';
  return badge(r.claude_pick === 'yes' ? 'Claude: pick' : 'Claude: skip', r.claude_pick === 'yes' ? 'b-claude' : 'b-claude-no');
}
function acceptBar(items) {
  const n = items.filter(r => r.claude_pick && !wState(r)).length;
  return n ? `<p class="acceptbar"><button type="button" class="ghost" id="acceptclaude">Accept Claude's choices for these ${n}</button></p>` : '';
}

function open(id, back) {
  if (!back && current && current !== id) hist.push(current);
  mode() === 'q' ? openQ(id) : mode() === 'w' ? openW(id) : openR(id);
  const b = document.createElement('button');
  b.className = 'ghost'; b.textContent = '‹ Previous'; b.disabled = !hist.length;
  b.onclick = () => { const p = hist.pop(); if (p) open(p, true); };
  document.querySelector('#detail .bar').appendChild(b);
}

function openW(id) {
  const r = rowsById()[id]; if (!r) return;
  current = id;
  const ids = qids(r), w = wState(r);
  $('#list').classList.add('hidden');
  const d = $('#detail'); d.classList.remove('hidden');
  const left = data.rows.filter(x => (!$('#group').value || x.guideline === $('#group').value) && !wState(x)).length;
  d.innerHTML = `
    <div class="bar"><button class="ghost" id="back">‹ List</button><span class="meta">${left} left to decide</span></div>
    <div class="card">
      ${recHTML(r)}
      <div>${wantBadges(r)}</div>
      ${r.claude_pick ? `<p class="meta">Claude ${r.claude_pick === 'yes' ? 'picked' : 'skipped'} this: ${esc(r.claude_reason)}</p>` : ''}
      ${guideLinks(r)}
      <h3>In Beeper now</h3>
      ${ids.length ? ids.map(i => { const q = data.questions[i]; if (!q) return ''; const a = (q.options || []).find(o => o.label === q.answer);
        return `<details class="mini"><summary><b>${esc(q.topic)}</b> · ${esc(q.lead)} → ${esc(a ? a.text : '')}</summary>${questionHTML(q)}</details>`; }).join('')
        : '<p class="meta">No question tests this yet.</p>'}
    </div>
    <div class="card checks">
      <p class="lbl">Want a Beeper question on this?</p>
      ${seg('want', w, [['yes', '✓ Want one', 'good'], ['no', '✗ Skip', 'bad']])}
      <div class="actions"><button class="ghost" id="clear">Clear</button><button id="next">Next ›</button></div>
    </div>`;
  $('#back').onclick = renderList;
  document.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
    const prev = wState(r);
    marks.w[id] = { want: prev === b.dataset.v ? '' : b.dataset.v, at: stamp() };
    saveMarks();
    if (marks.w[id].want) setTimeout(next, 200); else openW(id);
  });
  $('#clear').onclick = () => { delete marks.w[id]; saveMarks(); openW(id); };
  $('#next').onclick = next;
  window.scrollTo(0, 0);
}

function openQ(id) {
  const q = data.questions[id]; if (!q) return;
  current = id;
  const s = qState(q), rows = rowsById(), links = refLinks(q);
  $('#list').classList.add('hidden');
  const d = $('#detail'); d.classList.remove('hidden');
  d.innerHTML = `
    <div class="bar"><button class="ghost" id="back">‹ List</button><span class="meta">${esc(q.id)} · ${esc(groupOfQ(q))}</span></div>
    <div class="card">
      <h2>${esc(q.topic)}</h2>
      ${questionHTML(q)}
      <h3>Link${links.length > 1 ? 's' : ''}</h3>
      ${links.map(r => `<a class="open" href="${esc(r.url)}" target="_blank" rel="noopener">Open: ${esc(r.title || 'source')} ↗</a>${r.supports ? `<p class="meta">Should land on: ${esc(r.supports)}</p>` : ''}`).join('') || '<p class="meta">No link on this question.</p>'}
      <h3>Recommendation${q._recs.length > 1 ? 's' : ''} it tests</h3>
      ${q._recs.map(i => rows[i] ? recHTML(rows[i]) : '').join('') || '<p class="meta">Not matched to a tracker row yet.</p>'}
    </div>
    <div class="card checks">
      ${links.length ? `<p class="lbl">Link lands on the supporting text?</p>${seg('link', s.link, [['ok', '✓ Yes', 'good'], ['wrong', '✗ No', 'bad']])}` : ''}
      <p class="lbl">Question correct and current?</p>${seg('ok', s.ok, [['ok', '✓ Yes', 'good'], ['wrong', '✗ Needs fix', 'bad']])}
      <textarea id="note" placeholder="Note (optional): what's wrong or what to change">${esc(s.note)}</textarea>
      <div class="actions"><button class="ghost" id="clear">Clear</button><button id="next">Next ›</button></div>
    </div>`;
  wire(q.id, 'q', () => doneQ(q));
}

function openR(id) {
  const r = rowsById()[id]; if (!r) return;
  current = id;
  const s = rState(r), ids = qids(r);
  $('#list').classList.add('hidden');
  const d = $('#detail'); d.classList.remove('hidden');
  d.innerHTML = `
    <div class="bar"><button class="ghost" id="back">‹ List</button><span class="meta">${esc(r.rec_id)}</span></div>
    <div class="card">
      ${recHTML(r)}
      ${guideLinks(r)}
      ${ids.length ? ids.map(i => data.questions[i] ? `<div class="q"><div class="meta">${esc(i)} ${data.questions[i]._bank === 'draft' ? badge('draft', 'b-warn') : ''}</div>${questionHTML(data.questions[i])}</div>` : `<p>${esc(i)}: not found</p>`).join('') : '<p class="meta">No question tests this recommendation.</p>'}
    </div>
    <div class="card checks">
      ${r.link ? `<p class="lbl">Link lands on this recommendation?</p>${seg('link', s.link, [['ok', '✓ Yes', 'good'], ['wrong', '✗ No', 'bad']])}` : ''}
      <p class="lbl">Question for it?</p>${seg('ok', s.ok, [['ok', '✓ Right', 'good'], ['wrong', '✗ Wrong', 'bad'], ['missing', 'None yet', 'warn']])}
      <textarea id="note" placeholder="Note (optional)">${esc(s.note)}</textarea>
      <div class="actions"><button class="ghost" id="clear">Clear</button><button id="next">Next ›</button></div>
    </div>`;
  wire(r.rec_id, 'r', () => doneR(r));
}

function wire(id, kind, isDone) {
  const item = kind === 'q' ? data.questions[id] : rowsById()[id];
  const m = () => {
    const store = marks[kind];
    if (kind === 'q') { if (!store[id] || store[id].fp !== item._fp) { const s = qState(item); store[id] = { fp: item._fp, link_ok: s.link || undefined, question_ok: s.ok || undefined, note: s.note }; } }
    else if (!store[id] || store[id].link !== item.link || store[id].question_ids !== item.question_ids) { const s = rState(item); store[id] = { link: item.link, question_ids: item.question_ids, link_ok: s.link || undefined, question: s.ok || undefined, note: s.note }; }
    store[id].at = stamp();
    return store[id];
  };
  $('#back').onclick = renderList;
  document.querySelectorAll('.seg').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
    const mk = m(), field = g.dataset.name === 'link' ? 'link_ok' : (kind === 'q' ? 'question_ok' : 'question');
    mk[field] = mk[field] === b.dataset.v ? undefined : b.dataset.v;
    mk.note = $('#note').value.trim();
    saveMarks();
    g.querySelectorAll('button').forEach(x => { x.className = ''; });
    if (mk[field]) b.className = 'on ' + ({ ok: 'good', wrong: 'bad', missing: 'warn' }[b.dataset.v]);
    // Both answered and nothing flagged: move on by itself. Flagged: stay so a note can be added.
    if (isDone() && mk[field] !== 'wrong' && !(mk.link_ok === 'wrong' || mk.question_ok === 'wrong' || mk.question === 'wrong')) setTimeout(next, 250);
  }));
  $('#note').onchange = () => { const mk = m(); mk.note = $('#note').value.trim(); saveMarks(); };
  $('#clear').onclick = () => { delete marks[kind][id]; saveMarks(); open(id); };
  $('#next').onclick = () => { const n = $('#note').value.trim(); if (n || marks[kind][id]) { const mk = m(); mk.note = n; saveMarks(); } next(); };
  window.scrollTo(0, 0);
}

function next() {
  const items = filtered().map(x => mode() === 'q' ? x.id : x.rec_id);
  const order = mode() === 'q' ? Object.keys(data.questions) : data.rows.map(r => r.rec_id);
  if (mode() === 'w' && $('#show').value === 'todo') { const first = order.slice(order.indexOf(current) + 1).find(x => items.includes(x)) || items[0]; return first ? open(first) : renderList(); }
  const i = order.indexOf(current);
  const n = order.slice(i + 1).find(x => items.includes(x)) || items.find(x => x !== current);
  n ? open(n) : renderList();
}

// ---------- export ----------
function exportPayload() {
  return JSON.stringify({ type: 'guideline-review', reviewer: 'Kevin', exported: stamp(), items: pendingItems() }, null, 1);
}
$('#export').onclick = () => {
  if (!pendingItems().length) { alert('No new marks to download.'); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([exportPayload()], { type: 'application/json' }));
  a.download = `review-${stamp().replace(/[: -]/g, '')}.json`;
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
  } catch { $('#list').innerHTML = '<p class="empty">Could not load the tracker. Check your connection and reload.</p>'; return; }
  fillShow();
  ['#mode', '#group', '#show'].forEach(s => $(s).onchange = () => { if (s === '#mode') $('#group').value = ''; renderList(); });
  $('#q').oninput = renderList;
  updatePending();
  renderList();
}
start();
