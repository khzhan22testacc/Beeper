'use strict';
// Beeper Lab prototype 1: PLATE PULLS.
// Every question earns agar (1, plus 1 when correct, plus 3 for each 5-in-a-row). 10 agar opens a plate,
// 90 opens ten. Rarity odds with two guarantees: Rare or better at least once in every 10 plates, and a
// Legendary by plate 50 at the latest. Duplicates level a microbe up to Lv 5. No real money anywhere.

window.BeeperLab = (() => {
  const KEY = 'lab_pulls';
  const COST1 = 10, COST10 = 90;
  const ODDS = { 1: 60, 2: 28, 3: 10, 4: 2 };
  const RARE_EVERY = 10, LEGEND_BY = 50;
  let st = { agar: 0, owned: {}, fresh: [], pulls: 0, sinceRare: 0, sinceLegend: 0, earned: 0 };
  let streak = 0, filter = 0, pending = null;
  const save = () => setMeta(KEY, st);
  const plates = () => Math.floor(st.agar / COST1);
  const collected = () => MICROBES.filter(m => st.owned[m.id]).length;

  function rollRarity() {
    if (st.sinceLegend >= LEGEND_BY - 1) return 4;
    if (st.sinceRare >= RARE_EVERY - 1) return labPick([3, 4], r => ODDS[r]);
    return Number(labPick(Object.keys(ODDS), r => ODDS[r]));
  }
  function pullOne() {
    const r = rollRarity();
    const m = microbeOfRarity(r);
    st.pulls += 1;
    st.sinceRare = r >= 3 ? 0 : st.sinceRare + 1;
    st.sinceLegend = r === 4 ? 0 : st.sinceLegend + 1;
    const isNew = !st.owned[m.id];
    st.owned[m.id] = (st.owned[m.id] || 0) + 1;
    if (isNew && !st.fresh.includes(m.id)) st.fresh.push(m.id);
    return { m, isNew, lv: Math.min(5, st.owned[m.id]) };
  }

  // ---------- Views ----------
  function homeCard() {
    const n = plates();
    return `<section class="card lab-home" data-action="go" data-view="lab" role="button" tabindex="0" aria-label="Open the Culture Lab">
      ${plateSVG({ medium: n ? 'gold' : 'blood', colonies: n ? colonyField(3, 9, ['#fff', '#FBEBC0']) : [] })}
      <div class="lh-text"><b>Culture Lab</b><br><span class="small muted">${st.agar} agar${n ? ` \u00b7 <b>${n} plate${n === 1 ? '' : 's'} ready to open</b>` : ` \u00b7 ${COST1 - (st.agar % COST1)} more for a plate`}</span><br><span class="small muted">${collected()}/${MICROBES.length} microbes collected</span></div>
      <span class="lh-go">Open \u203a</span>
    </section>`;
  }
  function dexCell(m) {
    const n = st.owned[m.id] || 0;
    return `<button class="dex-cell ${RARITY[m.r].cls} ${n ? '' : 'locked'}" data-action="labShow" data-v="${m.id}">
      ${st.fresh.includes(m.id) ? '<span class="dex-new">NEW</span>' : ''}${n ? `<span class="dex-count">Lv ${Math.min(5, n)}</span>` : ''}
      ${microbeSVG(m, { extras: !!n })}<div class="dex-nick">${n ? m.nick : '???'}</div><div class="small muted">${RARITY[m.r].stars}</div></button>`;
  }
  function view() {
    const toNext = COST1 - (st.agar % COST1);
    const list = MICROBES.filter(m => !filter || m.r === filter);
    return `
    <header class="top">
      <button class="link-btn" data-action="home">\u2039 Home</button>
      <span class="center">Culture Lab</span><span style="width:64px"></span>
    </header>
    <section class="card pl-bank">
      <div class="pl-agar">${plateSVG({ medium: 'gold', colonies: colonyField(11, 12, ['#fff', '#FBEBC0']) })}
        <div><div class="lab-top-num">${st.agar} agar</div><div class="small muted">${plates() ? `${plates()} plate${plates() === 1 ? '' : 's'} ready` : `${toNext} more for your next plate`}</div></div></div>
      <div class="pl-meter" role="img" aria-label="${10 - toNext} of 10 agar toward the next plate"><span style="width:${((st.agar % COST1) / COST1) * 100}%"></span></div>
      <div class="btn-row" style="margin-top:14px">
        <button class="btn primary" data-action="labPull1" ${st.agar >= COST1 ? '' : 'disabled'}>Open 1 plate<br><span class="small">${COST1} agar</span></button>
        <button class="btn" data-action="labPull10" ${st.agar >= COST10 ? '' : 'disabled'}>Open 10<br><span class="small">${COST10} agar, Rare+ inside</span></button>
      </div>
      <p class="small muted" style="margin:12px 0 0">Odds: \u2605 60%, \u2605\u2605 28%, \u2605\u2605\u2605 10%, \u2605\u2605\u2605\u2605 2%. At least one \u2605\u2605\u2605 in every ${RARE_EVERY} plates, and a \u2605\u2605\u2605\u2605 within ${LEGEND_BY - st.sinceLegend} more plates.</p>
    </section>
    <section class="card">
      <h2>Earn agar by doing questions</h2>
      <div class="kv"><span>Any answer</span><span>+1</span></div>
      <div class="kv"><span>Correct answer</span><span>+1 more</span></div>
      <div class="kv"><span>Every 5 correct in a row</span><span>+3 bonus</span></div>
      <p class="small muted" style="margin:8px 0 0">Duplicates level a microbe up, to Lv 5.</p>
    </section>
    <section class="card">
      <h2>Collection <span class="small muted" style="font-weight:400">\u00b7 ${collected()}/${MICROBES.length}</span></h2>
      <div class="chips" style="margin-bottom:12px">${[0, 1, 2, 3, 4].map(r => chip('labFilter', r, r ? RARITY[r].stars : 'All', MICROBES.filter(m => (!r || m.r === r) && st.owned[m.id]).length + '/' + MICROBES.filter(m => !r || m.r === r).length, filter === r)).join('')}</div>
      <div class="dex">${list.map(dexCell).join('')}</div>
    </section>
    <section class="card lab-tools">
      <h2>Prototype tools</h2>
      <p class="small muted">For trying it out. These won\u2019t be in a real version.</p>
      <div class="btn-row"><button class="btn" data-action="labTest">+50 agar</button><button class="btn danger" data-action="labReset">Reset Lab</button></div>
    </section>`;
  }

  // ---------- Reveals ----------
  function openSingle(res) {
    pending = [res];
    const glow = RARITY_GLOW[res.m.r];
    labModal(`
      <p class="small">Tap the plate to lift the lid</p>
      <button class="pl-dish wiggle" data-action="labLift" style="--glow:${glow}" aria-label="Lift the lid">${plateSVG({ medium: res.m.r >= 3 ? 'gold' : 'blood', colonies: colonyField(res.m.id.length * 7 + st.pulls, 10, [res.m.color, '#fff']) })}</button>
      <p class="pl-tease" style="color:${glow}">${res.m.r >= 3 ? 'Something is glowing\u2026' : '\u00a0'}</p>`, 'pl-modal');
  }
  function showResult(res, again) {
    const lvl = res.isNew ? '<p class="pl-newtag">New microbe!</p>' : `<p class="pl-newtag dup">Already had it \u00b7 now Lv ${res.lv}</p>`;
    labModal(`<div class="pop-in">${microbeDetail(res.m, lvl)}</div>
      <div class="btn-row" style="margin-top:14px">
        ${again ? `<button class="btn" data-action="labPull1" ${st.agar >= COST1 ? '' : 'disabled'}>Open another</button>` : ''}
        <button class="btn ${again ? 'ghost' : ''}" data-action="labClose">Done</button>
      </div>`, 'pl-modal');
    labBurst(document.querySelector('#labModal .mic-big'), RARITY_GLOW[res.m.r]);
    buzz(res.m.r >= 3 ? [40, 40, 80] : 25);
  }
  function openTen(results) {
    pending = results;
    labModal(`
      <p class="small">Tap each plate, or open them all</p>
      <div class="pl-ten">${results.map((x, i) => `<button class="pl-mini" data-action="labLiftOne" data-v="${i}" style="--glow:${RARITY_GLOW[x.m.r]}" aria-label="Plate ${i + 1}">${plateSVG({ medium: x.m.r >= 3 ? 'gold' : 'blood', colonies: colonyField(i * 13 + 5, 6, [x.m.color, '#fff']) })}</button>`).join('')}</div>
      <div class="btn-row" style="margin-top:16px"><button class="btn" data-action="labLiftAll">Open all</button></div>`, 'pl-modal');
  }
  function liftOne(i) {
    const x = pending[i];
    const el = document.querySelector(`#labModal [data-v="${i}"]`);
    if (!el || el.classList.contains('open')) return;
    el.classList.add('open');
    el.innerHTML = `<span class="pop-in">${microbeSVG(x.m)}</span>${x.isNew ? '<span class="dex-new">NEW</span>' : ''}`;
    el.dataset.action = 'labShowPending';
    if (x.m.r >= 3) labBurst(el, RARITY_GLOW[x.m.r]);
    if (document.querySelectorAll('#labModal .pl-mini:not(.open)').length === 0) {
      const row = document.querySelector('#labModal .btn-row');
      if (row) row.innerHTML = '<button class="btn" data-action="labClose">Done</button>';
      const tip = document.querySelector('#labModal > .lab-modal-in > p.small');
      if (tip) tip.textContent = `${pending.filter(r => r.isNew).length} new \u00b7 tap one to read about it`;
    }
  }

  // ---------- Actions ----------
  const actions = {
    labPull1: async () => {
      if (st.agar < COST1) return toast('Not enough agar yet. Do a few more questions!');
      st.agar -= COST1;
      const res = pullOne();
      await save();
      render();
      openSingle(res);
    },
    labPull10: async () => {
      if (st.agar < COST10) return;
      st.agar -= COST10;
      const results = [];
      for (let i = 0; i < 10; i++) results.push(pullOne());
      if (!results.some(r => r.m.r >= 3)) { // the 10-pull always holds a Rare or better
        const r = results[9];
        st.owned[r.m.id] -= 1; if (!st.owned[r.m.id]) { delete st.owned[r.m.id]; st.fresh = st.fresh.filter(x => x !== r.m.id); }
        const m = microbeOfRarity(3), isNew = !st.owned[m.id];
        st.owned[m.id] = (st.owned[m.id] || 0) + 1;
        if (isNew && !st.fresh.includes(m.id)) st.fresh.push(m.id);
        results[9] = { m, isNew, lv: Math.min(5, st.owned[m.id]) };
        st.sinceRare = 0;
      }
      await save();
      render();
      openTen(results);
    },
    labLift: el => {
      el.classList.remove('wiggle');
      el.classList.add('lift');
      setTimeout(() => showResult(pending[0], true), 450);
    },
    labLiftOne: el => liftOne(Number(el.dataset.v)),
    labLiftAll: () => pending.forEach((_, i) => setTimeout(() => liftOne(i), i * 120)),
    labShowPending: el => {
      const x = pending[Number(el.dataset.v)];
      const back = pending;
      labModal(`<div class="pop-in">${microbeDetail(x.m, x.isNew ? '<p class="pl-newtag">New microbe!</p>' : `<p class="pl-newtag dup">Lv ${x.lv}</p>`)}</div>
        <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labBackTen">Back to plates</button></div>`, 'pl-modal');
      pending = back;
    },
    labBackTen: () => { const back = pending; openTen(back); back.forEach((_, i) => liftOne(i)); },
    labClose: () => { labCloseModal(); render(); },
    labShow: async el => {
      const m = MICROBE_BY_ID[el.dataset.v];
      const n = st.owned[m.id] || 0;
      if (!n) {
        labModal(`<div class="mic-detail"><div class="mic-big dex-cell locked" style="border:0;background:none">${microbeSVG(m, { extras: false })}</div><div class="mic-nick">???</div><p class="small muted">${RARITY[m.r].stars} ${RARITY[m.r].name}. Not found yet.</p></div>
          <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labClose">Close</button></div>`, 'pl-modal');
        return;
      }
      if (st.fresh.includes(m.id)) { st.fresh = st.fresh.filter(x => x !== m.id); await save(); }
      labModal(`<div class="pop-in bob">${microbeDetail(m, `<p class="pl-newtag dup">Lv ${Math.min(5, n)} \u00b7 found ${n} time${n === 1 ? '' : 's'}</p>`)}</div>
        <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labClose">Close</button></div>`, 'pl-modal');
    },
    labFilter: el => { filter = Number(el.dataset.v); render(); },
    labTest: async () => { st.agar += 50; await save(); render(); },
    labReset: async () => {
      if (!confirm('Reset the Culture Lab? Your agar and collection go back to zero. Question progress is not touched.')) return;
      st = { agar: 0, owned: {}, fresh: [], pulls: 0, sinceRare: 0, sinceLegend: 0, earned: 0 };
      await save(); render();
    },
  };

  return {
    label: 'Lab',
    async load() { const saved = await getMeta(KEY, null); if (saved) st = { ...st, ...saved }; },
    onAnswer({ ok }) {
      let gain = 1 + (ok ? 1 : 0);
      streak = ok ? streak + 1 : 0;
      let bonus = '';
      if (ok && streak % 5 === 0) { gain += 3; bonus = ` (${streak} in a row, +3)`; }
      const before = plates();
      st.agar += gain; st.earned += gain;
      save();
      const after = plates();
      toast(`+${gain} agar${bonus}${after > before ? ` \u00b7 ${after} plate${after === 1 ? '' : 's'} ready in the Lab` : ''}`, 1800);
    },
    homeCard, view, actions,
    afterRender(v) { if (v !== 'lab') labCloseModal(); },
  };
})();
