'use strict';
// Beeper Lab v2: plate pulls with a hand-made roster (lab/dex.js) and levels.
// Questions earn agar (1 per answer, +1 if correct, +3 for every 5 correct in a row). 10 agar opens a plate.
// Finding a microbe again raises its level (copies needed: 1, 2, 3, 5, 8). Each level unlocks one fact;
// level 3 adds an accessory and level 5 a shiny look. Copies past level 5 turn back into agar.
// Extra tabs (the payoffs) come from lab/extra.js, which differs by branch.

window.BeeperLab = (() => {
  const KEY = 'lab_v2';
  const COST1 = 10, COST10 = 90, OVERFLOW_AGAR = 5;
  const ODDS = { 1: 55, 2: 30, 3: 12, 4: 3 };
  const RARE_EVERY = 10, LEGEND_BY = 40;
  const fresh0 = () => ({ agar: 0, copies: {}, fresh: [], pulls: 0, sinceRare: 0, sinceLegend: 0, buddy: '', x: {} });
  let st = fresh0(), tab = 'plates', pending = null, streak = 0;
  const extras = () => window.LabExtras || [];
  const save = () => setMeta(KEY, st);
  const lv = id => dexLevel(st.copies[id] || 0);
  const owned = () => DEX.filter(m => st.copies[m.id]);
  const plates = () => Math.floor(st.agar / COST1);

  function roll() {
    if (st.sinceLegend >= LEGEND_BY - 1) return 4;
    if (st.sinceRare >= RARE_EVERY - 1) return labPick([3, 4], r => ODDS[r]);
    return Number(labPick(Object.keys(ODDS), r => ODDS[r]));
  }
  function grant(m) { // add one copy and describe what changed
    const before = lv(m.id), had = st.copies[m.id] || 0;
    let overflow = 0;
    if (had >= DEX_LEVELS[DEX_LEVELS.length - 1]) { overflow = OVERFLOW_AGAR; st.agar += overflow; }
    st.copies[m.id] = had + 1;
    const after = lv(m.id);
    if (!had && !st.fresh.includes(m.id)) st.fresh.push(m.id);
    if (!st.buddy) st.buddy = m.id;
    return { m, isNew: !had, before, after, overflow };
  }
  function pullOne(forceRare) {
    const r = forceRare ? 3 : roll();
    const pool = DEX.filter(m => m.r === r);
    const m = pool[Math.floor(Math.random() * pool.length)];
    st.pulls += 1;
    st.sinceRare = r >= 3 ? 0 : st.sinceRare + 1;
    st.sinceLegend = r === 4 ? 0 : st.sinceLegend + 1;
    return grant(m);
  }
  function resultNote(res) {
    if (res.isNew) return `<p class="v2-tag new">New microbe! Fact 1 unlocked.</p>`;
    if (res.overflow) return `<p class="v2-tag">Already maxed, so it turned into ${res.overflow} agar.</p>`;
    if (res.after > res.before) {
      const extra = res.after === 3 ? ' and an accessory' : res.after === 5 ? ' and its shiny look' : '';
      return `<p class="v2-tag up">Level up! Lv ${res.after}: \u201c${DEX_LEVEL_NAMES[res.after - 1]}\u201d${extra} unlocked.</p><p class="v2-newfact">${res.m.facts[res.after - 1]}</p>`;
    }
    const next = dexNextNeed(st.copies[res.m.id]);
    return `<p class="v2-tag">Copy ${st.copies[res.m.id]}. ${next ? `${next - st.copies[res.m.id]} more for Lv ${res.after + 1}.` : ''}</p>`;
  }

  // ---------- Pieces ----------
  function levelPips(id) { const l = lv(id); return `<span class="v2-pips" aria-label="Level ${l} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`; }
  function card(m, extra = '') {
    const l = Math.max(1, lv(m.id));
    return `<div class="mic-detail ${RARITY[m.r].cls}"><div class="mic-big v2-big">${dexSVG(m, { level: l, mood: 'joy' })}</div>
      <div class="mic-nick">${m.nick}</div><div class="mic-name"><i>${m.name}</i></div>${rarityBadge(m.r)} ${levelPips(m.id)}${extra}</div>`;
  }
  function microbePage(m) {
    const c = st.copies[m.id] || 0, l = lv(m.id), next = dexNextNeed(c);
    if (!c) {
      return `<div class="mic-detail"><div class="mic-big v2-big">${dexSVG(m, { silhouette: true })}</div><div class="mic-nick">???</div><p class="small muted">${RARITY[m.r].stars} ${RARITY[m.r].name}. Not found yet.</p></div>`;
    }
    const facts = m.facts.map((f, i) => i < l
      ? `<li class="v2-fact"><b>Lv ${i + 1} \u00b7 ${DEX_LEVEL_NAMES[i]}</b><br>${f}</li>`
      : `<li class="v2-fact locked"><b>Lv ${i + 1} \u00b7 ${DEX_LEVEL_NAMES[i]}</b><br><span class="small">Find ${DEX_LEVELS[i] - c} more cop${DEX_LEVELS[i] - c === 1 ? 'y' : 'ies'} to unlock${i === 2 ? ', plus an accessory' : i === 4 ? ', plus a shiny look' : ''}.</span></li>`).join('');
    return `<div class="mic-detail ${RARITY[m.r].cls} v2-page"><div class="mic-big v2-big bob">${dexSVG(m, { level: l, mood: 'joy' })}</div>
      <div class="mic-nick">${m.nick}</div><div class="mic-name"><i>${m.name}</i></div>${rarityBadge(m.r)} ${levelPips(m.id)}
      <p class="small muted" style="margin:6px 0 0">${c} cop${c === 1 ? 'y' : 'ies'} found \u00b7 ${next ? `${next - c} more for Lv ${l + 1}` : 'Max level'}</p>
      <p class="v2-say">\u201c${m.lines[Math.floor(Math.random() * m.lines.length)]}\u201d</p>
      <ol class="v2-facts">${facts}</ol></div>`;
  }

  // ---------- Views ----------
  function homeCard() {
    const n = plates(), b = DEX_BY_ID[st.buddy];
    return `<section class="card lab-home" data-action="go" data-view="lab" role="button" tabindex="0" aria-label="Open the Culture Lab">
      ${b ? `<div class="v2-homebuddy">${dexSVG(b, { level: lv(b.id), mood: n ? 'wow' : 'happy' })}</div>` : plateSVG({ medium: 'gold' })}
      <div class="lh-text"><b>Culture Lab</b><br><span class="small muted">${st.agar} agar${n ? ` \u00b7 <b>${n} plate${n === 1 ? '' : 's'} to open</b>` : ` \u00b7 ${COST1 - (st.agar % COST1)} more for a plate`}</span><br><span class="small muted">${owned().length}/${DEX.length} microbes</span></div>
      <span class="lh-go">Open \u203a</span></section>`;
  }
  function platesView() {
    const toNext = COST1 - (st.agar % COST1);
    return `<section class="card pl-bank">
      <div class="pl-agar">${plateSVG({ medium: 'gold', colonies: colonyField(11, 12, ['#fff', '#FBEBC0']) })}
        <div><div class="lab-top-num">${st.agar} agar</div><div class="small muted">${plates() ? `${plates()} plate${plates() === 1 ? '' : 's'} ready` : `${toNext} more for your next plate`}</div></div></div>
      <div class="pl-meter"><span style="width:${((st.agar % COST1) / COST1) * 100}%"></span></div>
      <div class="btn-row" style="margin-top:14px">
        <button class="btn primary" data-action="labPull1" ${st.agar >= COST1 ? '' : 'disabled'}>Open 1 plate<br><span class="small">${COST1} agar</span></button>
        <button class="btn" data-action="labPull10" ${st.agar >= COST10 ? '' : 'disabled'}>Open 10<br><span class="small">${COST10} agar, \u2605\u2605\u2605+ inside</span></button>
      </div>
      <p class="small muted" style="margin:12px 0 0">Odds: \u2605 55%, \u2605\u2605 30%, \u2605\u2605\u2605 12%, \u2605\u2605\u2605\u2605 3%. A \u2605\u2605\u2605 or better at least every ${RARE_EVERY} plates, and a \u2605\u2605\u2605\u2605 within ${LEGEND_BY - st.sinceLegend} more.</p>
    </section>
    <section class="card">
      <h2>How it works</h2>
      <div class="kv"><span>Each answer</span><span>+1 agar</span></div>
      <div class="kv"><span>Correct answer</span><span>+1 more</span></div>
      <div class="kv"><span>Every 5 correct in a row</span><span>+3 bonus</span></div>
      <div class="kv"><span>Find a microbe again</span><span>Level up</span></div>
      <p class="small muted" style="margin:8px 0 0">Levels need 1, 2, 3, 5 and 8 copies. Each level unlocks a fact: meet me, under the microscope, on the wards, how I\u2019m treated, and claim to fame. Lv 3 adds an accessory, Lv 5 a shiny look.</p>
    </section>`;
  }
  function collectionView() {
    return `<section class="card"><h2>Collection <span class="small muted" style="font-weight:400">\u00b7 ${owned().length}/${DEX.length} \u00b7 ${DEX.reduce((t, m) => t + lv(m.id), 0)}/${DEX.length * 5} facts</span></h2>
      <div class="dex">${DEX.map(m => {
        const c = st.copies[m.id] || 0;
        return `<button class="dex-cell ${RARITY[m.r].cls} ${c ? '' : 'locked'}" data-action="labShow" data-v="${m.id}">
          ${st.fresh.includes(m.id) ? '<span class="dex-new">NEW</span>' : ''}${c ? dexSVG(m, { level: lv(m.id) }) : dexSVG(m, { silhouette: true })}
          <div class="dex-nick">${c ? m.nick : '???'}</div>${c ? levelPips(m.id) : `<div class="small muted">${RARITY[m.r].stars}</div>`}</button>`;
      }).join('')}</div></section>`;
  }
  function view() {
    const tabs = [['plates', 'Plates'], ['collection', 'Collection'], ...extras().map(e => [e.id, e.label])];
    const ex = extras().find(e => e.id === tab);
    return `<header class="top"><button class="link-btn" data-action="home">\u2039 Home</button><span class="center">Culture Lab</span><span style="width:64px"></span></header>
      <div class="chips v2-tabs">${tabs.map(([k, l]) => chip('labTab', k, l, k === 'plates' && plates() ? plates() : null, tab === k)).join('')}</div>
      ${tab === 'plates' ? platesView() : tab === 'collection' ? collectionView() : ex ? ex.view(api) : platesView()}
      <section class="card lab-tools"><h2>Prototype tools</h2><p class="small muted">For trying it out. These won\u2019t be in a real version.</p>
        <div class="btn-row"><button class="btn" data-action="labTest">+100 agar</button><button class="btn" data-action="labTestAll">Find everything</button><button class="btn danger" data-action="labReset">Reset</button></div></section>`;
  }

  // ---------- Reveals ----------
  function openSingle(res) {
    pending = [res];
    const glow = RARITY_GLOW[res.m.r];
    labModal(`<p class="small">Tap the plate to lift the lid</p>
      <button class="pl-dish wiggle" data-action="labLift" style="--glow:${glow}" aria-label="Lift the lid">${plateSVG({ medium: res.m.r >= 3 ? 'gold' : 'blood', colonies: colonyField(st.pulls * 7 + 3, 10, [res.m.pal, '#fff']) })}</button>
      <p class="pl-tease" style="color:${glow}">${res.m.r >= 3 ? 'Something is glowing\u2026' : '\u00a0'}</p>`, 'pl-modal');
  }
  function showResult(res) {
    labModal(`<div class="pop-in">${card(res.m, resultNote(res))}</div>
      <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labPull1" ${st.agar >= COST1 ? '' : 'disabled'}>Open another</button><button class="btn ghost" data-action="labClose">Done</button></div>`, 'pl-modal');
    labBurst(document.querySelector('#labModal .mic-big'), RARITY_GLOW[res.m.r]);
    buzz(res.m.r >= 3 || res.after > res.before ? [40, 40, 80] : 25);
  }
  function openTen(results) {
    pending = results;
    labModal(`<p class="small">Tap each plate, or open them all</p>
      <div class="pl-ten">${results.map((x, i) => `<button class="pl-mini" data-action="labLiftOne" data-v="${i}" style="--glow:${RARITY_GLOW[x.m.r]}" aria-label="Plate ${i + 1}">${plateSVG({ medium: x.m.r >= 3 ? 'gold' : 'blood', colonies: colonyField(i * 13 + 5, 6, [x.m.pal, '#fff']) })}</button>`).join('')}</div>
      <div class="v2-sum"></div><div class="btn-row" style="margin-top:16px"><button class="btn" data-action="labLiftAll">Open all</button></div>`, 'pl-modal');
  }
  function liftOne(i) {
    const x = pending[i], el = document.querySelector(`#labModal .pl-mini[data-v="${i}"]`);
    if (!el || el.classList.contains('open')) return;
    el.classList.add('open');
    el.innerHTML = `<span class="pop-in">${dexSVG(x.m, { level: x.after, mood: 'joy' })}</span>${x.isNew ? '<span class="dex-new">NEW</span>' : x.after > x.before ? '<span class="dex-new up">LV ' + x.after + '</span>' : ''}`;
    el.dataset.action = 'labShowPending';
    if (x.m.r >= 3) labBurst(el, RARITY_GLOW[x.m.r]);
    if (!document.querySelector('#labModal .pl-mini:not(.open)')) {
      const ups = pending.filter(r => !r.isNew && r.after > r.before), news = pending.filter(r => r.isNew);
      const sum = document.querySelector('#labModal .v2-sum');
      if (sum) sum.innerHTML = `<p class="small">${news.length} new \u00b7 ${ups.length} level-up${ups.length === 1 ? '' : 's'}${ups.length ? `: ${ups.map(r => `${r.m.nick} Lv ${r.after}`).join(', ')}` : ''}. Tap one to read its new fact.</p>`;
      const row = document.querySelector('#labModal .btn-row');
      if (row) row.innerHTML = '<button class="btn" data-action="labClose">Done</button>';
    }
  }

  // ---------- Actions ----------
  const baseActions = {
    labTab: el => { tab = el.dataset.v; render(); },
    labPull1: async () => {
      if (st.agar < COST1) return toast('Not enough agar yet. Do a few more questions!');
      st.agar -= COST1; const res = pullOne(); await save(); render(); openSingle(res);
    },
    labPull10: async () => {
      if (st.agar < COST10) return;
      st.agar -= COST10;
      const results = [];
      for (let i = 0; i < 9; i++) results.push(pullOne());
      results.push(pullOne(!results.some(r => r.m.r >= 3)));
      await save(); render(); openTen(results);
    },
    labLift: el => { el.classList.remove('wiggle'); el.classList.add('lift'); setTimeout(() => showResult(pending[0]), 450); },
    labLiftOne: el => liftOne(Number(el.dataset.v)),
    labLiftAll: () => pending.forEach((_, i) => setTimeout(() => liftOne(i), i * 110)),
    labShowPending: el => {
      const x = pending[Number(el.dataset.v)], back = pending;
      labModal(`<div class="pop-in">${card(x.m, resultNote(x))}</div><div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labBackTen">Back to plates</button></div>`, 'pl-modal');
      pending = back;
    },
    labBackTen: () => { const back = pending; openTen(back); back.forEach((_, i) => liftOne(i)); },
    labClose: () => { labCloseModal(); render(); },
    labShow: async el => {
      const m = DEX_BY_ID[el.dataset.v];
      if (st.fresh.includes(m.id)) { st.fresh = st.fresh.filter(x => x !== m.id); await save(); }
      labModal(`<div class="pop-in">${microbePage(m)}</div><div class="btn-row" style="margin-top:14px">${st.copies[m.id] && extras().some(e => e.pageButton) ? extras().map(e => e.pageButton ? e.pageButton(api, m) : '').join('') : ''}<button class="btn" data-action="labClose">Close</button></div>`, 'pl-modal');
    },
    labTest: async () => { st.agar += 100; await save(); render(); },
    labTestAll: async () => { DEX.forEach(m => { st.copies[m.id] = Math.max(st.copies[m.id] || 0, 1 + Math.floor(Math.random() * 8)); }); if (!st.buddy) st.buddy = DEX[0].id; await save(); render(); },
    labReset: async () => {
      if (!confirm('Reset the Culture Lab? Agar, microbes and levels go back to zero. Question progress is not touched.')) return;
      st = fresh0(); await save(); render();
    },
  };
  const api = { get st() { return st; }, save, lv, owned, render: () => render(), card, microbePage, grant };

  return {
    label: 'Lab',
    api,
    get actions() { return Object.assign({}, baseActions, ...extras().map(e => e.actions || {})); },
    async load() { const saved = await getMeta(KEY, null); if (saved) st = { ...fresh0(), ...saved }; },
    onAnswer(info) {
      let gain = 1 + (info.ok ? 1 : 0);
      streak = info.ok ? streak + 1 : 0;
      let bonus = '';
      if (info.ok && streak % 5 === 0) { gain += 3; bonus = ` (${streak} in a row, +3)`; }
      const before = plates();
      st.agar += gain;
      extras().forEach(e => e.onAnswer && e.onAnswer(api, info));
      save();
      const after = plates();
      toast(`+${gain} agar${bonus}${after > before ? ` \u00b7 ${after} plate${after === 1 ? '' : 's'} to open` : ''}`, 1800);
    },
    homeCard, view,
    afterRender(v) { if (v !== 'lab') labCloseModal(); extras().forEach(e => e.afterRender && e.afterRender(api, v)); },
  };
})();
