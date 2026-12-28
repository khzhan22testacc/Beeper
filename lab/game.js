'use strict';
// Beeper Lab v3: plates with their own microbes and odds, steeper levels and a quiz buddy.
// Questions earn agar (1 per answer, +1 if correct, +3 for every 5 correct in a row). Each plate costs
// agar and grows only the microbes that grow on it (see PLATES in lab/dex.js). Finding a microbe again
// raises its level; levels need 1, 3, 6, 10 and 15 copies, and each unlocks a fact (Lv 3 adds an
// accessory, Lv 5 a shiny look). Copies past Lv 5 turn back into agar.
// The payoff tabs come from lab/extra.js, which differs by branch.

window.BeeperLab = (() => {
  const KEY = 'lab_v3';
  const OVERFLOW_AGAR = 5, RARE_EVERY = 10, GOLD_LEGEND_BY = 25;
  const fresh0 = () => ({ agar: 0, copies: {}, fresh: [], pulls: 0, since: {}, goldSinceLegend: 0, buddy: '', x: {} });
  let st = fresh0(), tab = 'plates', plateId = 'blood', pending = null, streak = 0, buddyMood = 'happy', moodTimer = null;
  const extras = () => window.LabExtras || [];
  const save = () => setMeta(KEY, st);
  const lv = id => dexLevel(st.copies[id] || 0);
  const owned = () => DEX.filter(m => st.copies[m.id]);
  const hook = (name, val, ...args) => extras().reduce((v, e) => (e[name] ? e[name](api, v, ...args) : v), val);
  const costOf = pl => hook('plateCost', pl.cost, pl);
  const ratesOf = pl => plateRates(pl, hook('plateWeights', { ...(pl.weights || RARITY_WEIGHT) }, pl));

  function roll(pl) {
    const rates = ratesOf(pl);
    const since = st.since[pl.id] || 0;
    let pool = rates;
    if (pl.id === 'gold' && st.goldSinceLegend >= GOLD_LEGEND_BY - 1) pool = rates.filter(x => x.m.r === 4);
    else if (since >= RARE_EVERY - 1 && rates.some(x => x.m.r === 3)) pool = rates.filter(x => x.m.r >= 3);
    return labPick(pool, x => x.p).m;
  }
  function grant(m, src = 'plate') {
    const before = lv(m.id), had = st.copies[m.id] || 0;
    let overflow = 0;
    if (had >= DEX_LEVELS[DEX_LEVELS.length - 1]) { overflow = OVERFLOW_AGAR; st.agar += overflow; }
    st.copies[m.id] = had + 1;
    if (!had && !st.fresh.includes(m.id)) st.fresh.push(m.id);
    if (!st.buddy) st.buddy = m.id;
    return { m, isNew: !had, before, after: lv(m.id), overflow, src };
  }
  function pullOne(pl) {
    const m = roll(pl);
    st.pulls += 1;
    st.since[pl.id] = m.r >= 3 ? 0 : (st.since[pl.id] || 0) + 1;
    if (pl.id === 'gold') st.goldSinceLegend = m.r === 4 ? 0 : st.goldSinceLegend + 1;
    return grant(m);
  }
  function resultNote(res) {
    if (res.isNew) return '<p class="v2-tag new">New microbe! Fact 1 unlocked.</p>';
    if (res.overflow) return `<p class="v2-tag">Already maxed, so it turned into ${res.overflow} agar.</p>`;
    if (res.after > res.before) {
      const extra = res.after === 3 ? ' and an accessory' : res.after === 5 ? ' and its shiny look' : '';
      return `<p class="v2-tag up">Level up! Lv ${res.after}: \u201c${DEX_LEVEL_NAMES[res.after - 1]}\u201d${extra} unlocked.</p><p class="v2-newfact">${res.m.facts[res.after - 1]}</p>`;
    }
    const c = st.copies[res.m.id], next = dexNextNeed(c);
    return `<p class="v2-tag">Copy ${c}. ${next ? `${next - c} more for Lv ${res.after + 1}.` : ''}</p>`;
  }

  // ---------- Pieces ----------
  function levelPips(id) { const l = lv(id); return `<span class="v2-pips" aria-label="Level ${l} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`; }
  function levelBar(id) {
    const c = st.copies[id] || 0, l = lv(id), next = dexNextNeed(c);
    if (!next) return '<div class="v3-lvbar"><span style="width:100%"></span></div><p class="small muted" style="margin:4px 0 0">Max level</p>';
    const from = DEX_LEVELS[l - 1] || 0, f = (c - from) / (next - from);
    return `<div class="v3-lvbar" role="img" aria-label="${c - from} of ${next - from} copies toward level ${l + 1}"><span style="width:${(f * 100).toFixed(0)}%"></span></div><p class="small muted" style="margin:4px 0 0">${c} cop${c === 1 ? 'y' : 'ies'} \u00b7 ${next - c} more for Lv ${l + 1}</p>`;
  }
  function card(m, extra = '') {
    return `<div class="mic-detail ${RARITY[m.r].cls}"><div class="mic-big v2-big">${dexSVG(m, { level: Math.max(1, lv(m.id)), mood: 'joy' })}</div>
      <div class="mic-nick">${m.nick}</div><div class="mic-name"><i>${m.name}</i></div>${rarityBadge(m.r)} ${levelPips(m.id)}${extra}</div>`;
  }
  function microbePage(m) {
    const c = st.copies[m.id] || 0, l = lv(m.id);
    const where = PLATES.filter(p => p.id !== 'gold' && p.members.includes(m.id)).map(p => p.name).join(', ');
    if (!c) return `<div class="mic-detail"><div class="mic-big v2-big">${dexSVG(m, { silhouette: true })}</div><div class="mic-nick">???</div><p class="small muted">${RARITY[m.r].stars} ${RARITY[m.r].name}. Grows on: ${where}.</p></div>`;
    const facts = m.facts.map((f, i) => i < l
      ? `<li class="v2-fact"><b>Lv ${i + 1} \u00b7 ${DEX_LEVEL_NAMES[i]}</b><br>${f}</li>`
      : `<li class="v2-fact locked"><b>Lv ${i + 1} \u00b7 ${DEX_LEVEL_NAMES[i]}</b><br><span class="small">Find ${DEX_LEVELS[i] - c} more cop${DEX_LEVELS[i] - c === 1 ? 'y' : 'ies'} to unlock${i === 2 ? ', plus an accessory' : i === 4 ? ', plus a shiny look' : ''}.</span></li>`).join('');
    return `<div class="mic-detail ${RARITY[m.r].cls} v2-page"><div class="mic-big v2-big bob">${dexSVG(m, { level: l, mood: 'joy' })}</div>
      <div class="mic-nick">${m.nick}</div><div class="mic-name"><i>${m.name}</i></div>${rarityBadge(m.r)} ${levelPips(m.id)}
      ${levelBar(m.id)}
      <p class="v2-say">\u201c${m.lines[Math.floor(Math.random() * m.lines.length)]}\u201d</p>
      ${extras().map(e => (e.pageExtra ? e.pageExtra(api, m) : '')).join('')}
      <p class="small muted" style="margin:6px 0 0;text-align:left">Grows on: ${where}</p>
      <ol class="v2-facts">${facts}</ol></div>`;
  }

  // ---------- Views ----------
  function homeCard() {
    const b = DEX_BY_ID[st.buddy], cheapest = Math.min(...PLATES.map(costOf)), can = st.agar >= cheapest;
    return `<section class="card lab-home" data-action="go" data-view="lab" role="button" tabindex="0" aria-label="Open the Culture Lab">
      ${b ? `<div class="v2-homebuddy">${dexSVG(b, { level: lv(b.id), mood: can ? 'wow' : 'happy' })}</div>` : plateSVG({ medium: 'gold' })}
      <div class="lh-text"><b>Culture Lab</b><br><span class="small muted">${st.agar} agar${can ? ' \u00b7 <b>enough for a plate</b>' : ` \u00b7 ${cheapest - st.agar} more for a plate`}</span><br><span class="small muted">${owned().length}/${DEX.length} microbes</span></div>
      <span class="lh-go">Open \u203a</span></section>`;
  }
  function platesView() {
    const pl = PLATE_BY_ID[plateId], cost = costOf(pl), rates = ratesOf(pl);
    const since = st.since[pl.id] || 0, hasRare = rates.some(x => x.m.r === 3);
    return `<section class="card">
      <div class="v3-agar"><div class="lab-top-num">${st.agar} agar</div><span class="small muted">1 per answer, +1 if correct, +3 per 5 in a row</span></div>
      <div class="v3-plates" role="tablist">${PLATES.map(p => `<button class="v3-plate ${p.id === plateId ? 'on' : ''}" data-action="labPlate" data-v="${p.id}" role="tab" aria-selected="${p.id === plateId}">${plateSVG({ medium: p.medium, colonies: colonyField(p.id.length * 17, 7, p.members.slice(0, 4).map(id => DEX_BY_ID[id].pal)) })}<span>${p.name.replace(' agar', '').replace('Special stains & media', 'Special')}</span><span class="small muted">${costOf(p)} agar</span></button>`).join('')}</div>
    </section>
    <section class="card v3-plate-card">
      <h2>${pl.name} <span class="small muted" style="font-weight:400">\u00b7 ${cost} agar</span></h2>
      <p class="small muted" style="margin:0 0 10px">${pl.note}</p>
      <div class="v3-members">${rates.map(({ m, p }) => { const c = st.copies[m.id]; return `<button class="v3-mem ${c ? '' : 'locked'} ${RARITY[m.r].cls}" data-action="labShow" data-v="${m.id}">${c ? dexSVG(m, { level: lv(m.id) }) : dexSVG(m, { silhouette: true })}<span class="small">${(p * 100).toFixed(p < 0.1 ? 1 : 0)}%</span></button>`; }).join('')}</div>
      <div class="btn-row pl-bank" style="margin-top:14px">
        <button class="btn primary" data-action="labPull1" ${st.agar >= cost ? '' : 'disabled'}>Open 1<br><span class="small">${cost} agar</span></button>
        <button class="btn" data-action="labPull10" ${st.agar >= cost * 9 ? '' : 'disabled'}>Open 10<br><span class="small">${cost * 9} agar${hasRare ? ', \u2605\u2605\u2605+ inside' : ''}</span></button>
      </div>
      ${extras().map(e => (e.plateExtra ? e.plateExtra(api, pl) : '')).join('')}
      <p class="small muted" style="margin:10px 0 0">${hasRare ? `A \u2605\u2605\u2605 or better at least every ${RARE_EVERY} plates here (${RARE_EVERY - since} to go).` : 'No \u2605\u2605\u2605 guarantee on this plate.'}${pl.id === 'gold' ? ` A \u2605\u2605\u2605\u2605 within ${GOLD_LEGEND_BY - st.goldSinceLegend} golden plates.` : ''} Percentages are each microbe\u2019s chance per plate.</p>
    </section>`;
  }
  // Collection sorting (Kevin, Dec 28): by number, name, rarity, level or kind, with a scientific-name toggle.
  // Microbes you haven't found stay at the end in number order, so sorting gives nothing away.
  const SORTS = [['dex', 'Number'], ['name', 'Name'], ['rarity', 'Rarity'], ['level', 'Level'], ['kind', 'Kind']];
  const colPrefs = () => { st.x.col = st.x.col || { sort: 'dex', sci: false }; return st.x.col; };
  function sortedDex() {
    const pf = colPrefs(), T = window.LabTraits, nm = m => (pf.sci ? m.name : m.nick);
    const kinds = T ? T.KINDS.map(k => k[0]) : [], kindRank = m => (T ? kinds.indexOf(T.kindOf(m.id)) : 0);
    const cmp = {
      dex: () => 0,
      name: (a, b) => nm(a).localeCompare(nm(b)),
      rarity: (a, b) => b.r - a.r || nm(a).localeCompare(nm(b)),
      level: (a, b) => lv(b.id) - lv(a.id) || (st.copies[b.id] || 0) - (st.copies[a.id] || 0) || nm(a).localeCompare(nm(b)),
      kind: (a, b) => kindRank(a) - kindRank(b) || nm(a).localeCompare(nm(b)),
    }[pf.sort] || (() => 0);
    const found = DEX.filter(m => st.copies[m.id]), notYet = DEX.filter(m => !st.copies[m.id]);
    return pf.sort === 'dex' ? DEX : [...found.sort(cmp), ...notYet];
  }
  function collectionView() {
    const pf = colPrefs(), T = window.LabTraits, kindName = m => { const k = T && T.KINDS.find(z => z[0] === T.kindOf(m.id)); return k ? k[1] : ''; };
    let lastKind = '';
    return `<section class="card"><h2>Collection <span class="small muted" style="font-weight:400">\u00b7 ${owned().length}/${DEX.length} \u00b7 ${DEX.reduce((t, m) => t + lv(m.id), 0)}/${DEX.length * 5} facts</span></h2>
      <div class="col-tools"><div class="ms-kinds">${SORTS.filter(([k]) => k !== 'kind' || T).map(([k, l]) => `<button class="ms-kind ${pf.sort === k ? 'on' : ''}" data-action="labColSort" data-v="${k}" aria-pressed="${pf.sort === k}">${l}</button>`).join('')}</div>
        <button class="ms-sci-tog ${pf.sci ? 'on' : ''}" data-action="labColSci" aria-pressed="${pf.sci}">${pf.sci ? 'Scientific names' : 'Nicknames'}</button></div>
      <div class="dex ${pf.sci ? 'sci' : ''}">${sortedDex().map(m => {
        const c = st.copies[m.id] || 0;
        let head = '';
        if (pf.sort === 'kind' && c) { const kn = kindName(m); if (kn !== lastKind) { head = `<div class="dex-group">${kn}</div>`; lastKind = kn; } }
        else if (pf.sort !== 'dex' && !c && lastKind !== '?') { head = `<div class="dex-group">Not found yet</div>`; lastKind = '?'; }
        return head + `<button class="dex-cell ${RARITY[m.r].cls} ${c ? '' : 'locked'}" data-action="labShow" data-v="${m.id}">
          ${st.fresh.includes(m.id) ? '<span class="dex-new">NEW</span>' : ''}${st.buddy === m.id ? '<span class="dex-count">Buddy</span>' : ''}${c ? dexSVG(m, { level: lv(m.id) }) : dexSVG(m, { silhouette: true })}
          <div class="dex-nick">${c ? (pf.sci ? `<i>${m.name}</i>` : m.nick) : '???'}</div>${c ? levelPips(m.id) : `<div class="small muted">${RARITY[m.r].stars}</div>`}</button>`;
      }).join('')}</div></section>`;
  }
  function view() {
    const tabs = [['plates', 'Plates'], ['collection', 'Collection'], ...extras().filter(e => e.view).map(e => [e.id, e.label])];
    const ex = extras().find(e => e.id === tab && e.view);
    return `<header class="top"><button class="link-btn" data-action="home">\u2039 Home</button><span class="center">Culture Lab</span><span style="width:64px"></span></header>
      <div class="chips v2-tabs">${tabs.map(([k, l]) => chip('labTab', k, l, null, tab === k)).join('')}</div>
      ${tab === 'plates' ? platesView() : tab === 'collection' ? collectionView() : ex ? ex.view(api) : platesView()}
      <section class="card lab-tools"><h2>Prototype tools</h2><p class="small muted">For trying it out. These won\u2019t be in a real version.</p>
        <div class="btn-row"><button class="btn" data-action="labTest">+100 agar</button><button class="btn" data-action="labTestAll">Find everything</button><button class="btn danger" data-action="labReset">Reset</button></div></section>`;
  }

  // ---------- Reveals ----------
  function openSingle(res, pl) {
    pending = [res];
    const glow = RARITY_GLOW[res.m.r];
    labModal(`<p class="small">${pl.name}. Tap to lift the lid.</p>
      <button class="pl-dish wiggle" data-action="labLift" style="--glow:${glow}" aria-label="Lift the lid">${plateSVG({ medium: pl.medium, colonies: colonyField(st.pulls * 7 + 3, 10, [res.m.pal, '#fff']) })}</button>
      <p class="pl-tease" style="color:${glow}">${res.m.r >= 3 ? 'Something is glowing\u2026' : '\u00a0'}</p>`, 'pl-modal');
  }
  function showResult(res) {
    const pl = PLATE_BY_ID[plateId];
    labModal(`<div class="pop-in">${card(res.m, resultNote(res))}</div>
      <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labPull1" ${st.agar >= costOf(pl) ? '' : 'disabled'}>Open another</button><button class="btn ghost" data-action="labClose">Done</button></div>`, 'pl-modal');
    labBurst(document.querySelector('#labModal .mic-big'), RARITY_GLOW[res.m.r]);
    buzz(res.m.r >= 3 || res.after > res.before ? [40, 40, 80] : 25);
  }
  function openTen(results, pl) {
    pending = results;
    labModal(`<p class="small">${pl.name}. Tap each plate, or open them all.</p>
      <div class="pl-ten">${results.map((x, i) => `<button class="pl-mini" data-action="labLiftOne" data-v="${i}" style="--glow:${RARITY_GLOW[x.m.r]}" aria-label="Plate ${i + 1}">${plateSVG({ medium: pl.medium, colonies: colonyField(i * 13 + 5, 6, [x.m.pal, '#fff']) })}</button>`).join('')}</div>
      <div class="v2-sum"></div><div class="btn-row" style="margin-top:16px"><button class="btn" data-action="labLiftAll">Open all</button></div>`, 'pl-modal');
  }
  // Swipe through the microbes from a 10-pack, one card at a time.
  function openSwipe(start) {
    const back = pending, n = back.length;
    labModal(`<p class="small sw-count" aria-live="polite">${start + 1} of ${n} · swipe for more</p>
      <div class="sw-track">${back.map(x => `<div class="sw-slide">${card(x.m, resultNote(x))}</div>`).join('')}</div>
      <div class="sw-dots">${back.map((x, i) => `<button class="sw-dot ${i === start ? 'on' : ''}" data-action="labSwipeTo" data-v="${i}" aria-label="Microbe ${i + 1}"></button>`).join('')}</div>
      <div class="btn-row" style="margin-top:12px"><button class="btn ghost" data-action="labBackTen">Back to plates</button><button class="btn" data-action="labClose">Done</button></div>`, 'pl-modal sw-modal');
    pending = back;
    const tr = document.querySelector('#labModal .sw-track');
    if (!tr) return;
    tr.scrollLeft = start * tr.clientWidth;
    let at = start;
    tr.addEventListener('scroll', () => {
      const i = Math.max(0, Math.min(n - 1, Math.round(tr.scrollLeft / tr.clientWidth)));
      if (i === at) return;
      at = i;
      const c = document.querySelector('#labModal .sw-count'); if (c) c.textContent = `${i + 1} of ${n}${i < n - 1 ? ' \u00b7 swipe for more' : ''}`;
      document.querySelectorAll('#labModal .sw-dot').forEach((d, k) => d.classList.toggle('on', k === i));
    }, { passive: true });
  }
  function liftOne(i) {
    const x = pending[i], el = document.querySelector(`#labModal .pl-mini[data-v="${i}"]`);
    if (!el || el.classList.contains('open')) return;
    el.classList.add('open');
    el.innerHTML = `<span class="pop-in">${dexSVG(x.m, { level: x.after, mood: 'joy' })}</span>${x.isNew ? '<span class="dex-new">NEW</span>' : x.after > x.before ? `<span class="dex-new up">LV ${x.after}</span>` : ''}`;
    el.dataset.action = 'labShowPending';
    if (x.m.r >= 3) labBurst(el, RARITY_GLOW[x.m.r]);
    if (!document.querySelector('#labModal .pl-mini:not(.open)')) {
      const ups = pending.filter(r => !r.isNew && r.after > r.before), news = pending.filter(r => r.isNew);
      const sum = document.querySelector('#labModal .v2-sum');
      if (sum) sum.innerHTML = `<p class="small">${news.length} new \u00b7 ${ups.length} level-up${ups.length === 1 ? '' : 's'}${ups.length ? `: ${ups.map(r => `${r.m.nick} Lv ${r.after}`).join(', ')}` : ''}. Tap one, or swipe through them all.</p>`;
      const row = document.querySelector('#labModal .btn-row');
      if (row) row.innerHTML = '<button class="btn" data-action="labShowPending" data-v="0">Swipe through</button><button class="btn ghost" data-action="labClose">Done</button>';
    }
  }

  // ---------- Quiz buddy ----------
  function placeBuddy() {
    const b = DEX_BY_ID[st.buddy];
    const slot = document.querySelector('#app header.top > span:last-child');
    if (!b || !slot || state.view !== 'quiz') return;
    slot.outerHTML = `<span class="qb" id="quizBuddy" title="${b.nick}">${dexSVG(b, { level: lv(b.id), mood: buddyMood })}</span>`;
  }

  // ---------- Actions ----------
  const baseActions = {
    labTab: el => { tab = el.dataset.v; render(); },
    labColSort: async el => { colPrefs().sort = el.dataset.v; await save(); render(); },
    labColSci: async () => { const pf = colPrefs(); pf.sci = !pf.sci; await save(); render(); },
    labPlate: el => {
      // Keep the plate strip where it was scrolled; a re-render would snap it back to the left.
      const strip = document.querySelector('.v3-plates'), x = strip ? strip.scrollLeft : 0, y = window.scrollY;
      plateId = el.dataset.v; render();
      const again = document.querySelector('.v3-plates'); if (again) again.scrollLeft = x;
      window.scrollTo(0, y);
    },
    labPull1: async () => {
      const pl = PLATE_BY_ID[plateId], cost = costOf(pl);
      if (st.agar < cost) return toast('Not enough agar yet. Do a few more questions!');
      st.agar -= cost; const res = pullOne(pl); await save(); render(); openSingle(res, pl);
    },
    labPull10: async () => {
      const pl = PLATE_BY_ID[plateId], cost = costOf(pl) * 9;
      if (st.agar < cost) return;
      st.agar -= cost;
      const n = hook('tenCount', 10, pl);
      const results = [];
      for (let i = 0; i < n; i++) results.push(pullOne(pl));
      const rates = ratesOf(pl);
      if (rates.some(x => x.m.r === 3) && !results.some(r => r.m.r >= 3)) { // the 10-pull holds a ★★★+ when the plate has any
        const last = results.pop(); st.copies[last.m.id] -= 1;
        if (!st.copies[last.m.id]) { delete st.copies[last.m.id]; st.fresh = st.fresh.filter(id => id !== last.m.id); }
        results.push(grant(labPick(rates.filter(x => x.m.r >= 3), x => x.p).m));
        st.since[pl.id] = 0;
      }
      await save(); render(); openTen(results, pl);
    },
    labLift: el => { el.classList.remove('wiggle'); el.classList.add('lift'); setTimeout(() => showResult(pending[0]), 450); },
    labLiftOne: el => liftOne(Number(el.dataset.v)),
    labLiftAll: () => pending.forEach((_, i) => setTimeout(() => liftOne(i), i * 110)),
    labShowPending: el => openSwipe(Number(el.dataset.v) || 0),
    labSwipeTo: el => { const tr = document.querySelector('#labModal .sw-track'); if (tr) tr.scrollTo({ left: Number(el.dataset.v) * tr.clientWidth, behavior: 'smooth' }); },
    labBackTen: () => { const back = pending; openTen(back, PLATE_BY_ID[plateId]); back.forEach((_, i) => liftOne(i)); },
    labClose: () => { labCloseModal(); render(); },
    labShow: async el => {
      const m = DEX_BY_ID[el.dataset.v];
      if (st.fresh.includes(m.id)) { st.fresh = st.fresh.filter(x => x !== m.id); await save(); }
      const c = st.copies[m.id];
      const buddyBtn = c ? (st.buddy === m.id ? '<button class="btn" disabled>Quiz buddy</button>' : `<button class="btn" data-action="labBuddy" data-v="${m.id}">Make quiz buddy</button>`) : '';
      labModal(`<div class="pop-in">${microbePage(m)}</div><div class="btn-row" style="margin-top:14px">${buddyBtn}<button class="btn" data-action="labClose">Close</button></div>`, 'pl-modal');
    },
    labBuddy: async el => { st.buddy = el.dataset.v; await save(); labCloseModal(); render(); toast(`${DEX_BY_ID[el.dataset.v].nick} is your quiz buddy now`); },
    labTest: async () => { st.agar += 100; await save(); render(); },
    labTestAll: async () => { DEX.forEach(m => { st.copies[m.id] = Math.max(st.copies[m.id] || 0, 1 + Math.floor(Math.random() * 15)); }); if (!st.buddy) st.buddy = DEX[0].id; await save(); render(); },
    labReset: async () => {
      if (!confirm('Reset the Culture Lab? Agar, microbes and levels go back to zero. Question progress is not touched.')) return;
      st = fresh0(); await save(); render();
    },
  };
  // Open a plate without paying (used by rewards).
  async function openFree(pid) {
    const pl = PLATE_BY_ID[pid]; plateId = pid;
    const res = pullOne(pl); await save(); render(); openSingle(res, pl);
  }
  const api = { get st() { return st; }, save, lv, owned, render: () => render(), card, microbePage, grant, costOf, openFree, get streak() { return streak; } };

  return {
    label: 'Lab',
    api,
    get actions() { return Object.assign({}, baseActions, ...extras().map(e => e.actions || {})); },
    async load() { const saved = await getMeta(KEY, null); if (saved) st = { ...fresh0(), ...saved }; },
    onAnswer(info) {
      let gain = 1 + (info.ok ? 1 : 0);
      const kept = !info.ok && streak > 0 && hook('keepStreak', false, info, streak);
      streak = info.ok ? streak + 1 : kept ? streak : 0;
      let bonus = kept ? ' (streak saved)' : '';
      if (info.ok && streak % 5 === 0) { gain += 3; bonus = ` (${streak} in a row, +3)`; }
      const extra = hook('agarBonus', { n: 0, why: [] }, info, streak);
      gain += extra.n;
      st.agar += gain;
      extras().forEach(e => e.onAnswer && e.onAnswer(api, info));
      save();
      buddyMood = info.ok ? 'joy' : 'sad';
      placeBuddy();
      const el = document.getElementById('quizBuddy');
      if (el) { el.classList.remove('hop', 'droop'); void el.offsetWidth; el.classList.add(info.ok ? 'hop' : 'droop'); }
      clearTimeout(moodTimer);
      moodTimer = setTimeout(() => { buddyMood = 'happy'; }, 4000);
      toast(`+${gain} agar${bonus}${extra.why.length ? ` (${extra.why.join(', ')})` : ''}`, 1800);
    },
    homeCard, view,
    afterRender(v) { if (v !== 'lab') labCloseModal(); if (v === 'quiz') placeBuddy(); extras().forEach(e => e.afterRender && e.afterRender(api, v)); },
  };
})();
