'use strict';
// Beeper Lab prototype 2: INCUBATOR.
// Every 3 questions you answer earns a culture plate. The medium depends on the system of the question
// (Respirology tends toward chocolate agar, GI toward MacConkey, and so on), and each medium only grows
// the microbes that really grow on it. Plates sit in a 4-slot incubator and grow as you keep answering:
// +1 hour per answer, +2 when correct, ready at 12 hours. Then you pick a colony to identify it.

window.BeeperLab = (() => {
  const KEY = 'lab_incubator';
  const SLOTS = 4, FRIDGE_MAX = 8, PER_PLATE = 3, READY_H = 12;
  const ODDS = { 1: 55, 2: 30, 3: 12, 4: 3 };
  const GOLD_ODDS = { 2: 40, 3: 45, 4: 15 };
  const SYSTEM_MEDIA = {
    'Infectious Disease': ['blood', 'mac', 'choc', 'sab', 'cell', 'smear'],
    Respirology: ['choc', 'blood', 'smear', 'cell'],
    Gastroenterology: ['mac', 'smear', 'blood'], Hepatology: ['mac', 'cell'],
    Nephrology: ['mac', 'blood'], Neurology: ['cell', 'smear', 'choc'],
    Dermatology: ['sab', 'blood', 'cell'], Hematology: ['sab', 'smear', 'blood'], Oncology: ['sab', 'blood'],
    'Critical Care': ['mac', 'blood', 'sab'], Rheumatology: ['smear', 'blood'],
    Cardiology: ['blood', 'blood', 'mac'], 'Allergy & Immunology': ['sab', 'cell'],
  };
  const fresh0 = () => ({ slots: Array(SLOTS).fill(null), fridge: [], owned: {}, fresh: [], toward: 0, made: 0, read: 0 });
  let st = fresh0(), tab = 'blood';
  const save = () => setMeta(KEY, st);
  const collected = () => MICROBES.filter(m => st.owned[m.id]).length;
  const ready = () => st.slots.filter(p => p && p.hours >= READY_H);
  const growing = () => st.slots.filter(p => p && p.hours < READY_H);

  function makePlate(system) {
    const opts = SYSTEM_MEDIA[system] || ['blood', 'mac', 'cell'];
    const gold = Math.random() < 1 / 15;
    const medium = gold ? 'gold' : opts[Math.floor(Math.random() * opts.length)];
    const pool = gold ? MICROBES : MICROBES.filter(m => m.media.includes(medium));
    const odds = gold ? GOLD_ODDS : ODDS;
    const one = () => {
      const avail = Object.keys(odds).map(Number).filter(r => pool.some(m => m.r === r));
      return microbeOfRarity(labPick(avail, r => odds[r]), pool);
    };
    const picks = [one()];
    if (Math.random() < 0.2) { const b = one(); if (b.id !== picks[0].id) picks.push(b); }
    st.made += 1;
    return { n: st.made, medium, system: system || '', hours: 0, seed: Math.floor(Math.random() * 1e9), picks: picks.map(m => m.id), got: [] };
  }
  function place(p) {
    const i = st.slots.indexOf(null);
    if (i >= 0) { st.slots[i] = p; return 'incubator'; }
    if (st.fridge.length < FRIDGE_MAX) { st.fridge.push(p); return 'fridge'; }
    return null;
  }
  function refill() { for (let i = 0; i < SLOTS; i++) if (!st.slots[i] && st.fridge.length) st.slots[i] = st.fridge.shift(); }
  function colonies(p, big = false) {
    const f = Math.min(1, p.hours / READY_H);
    const n = Math.round(4 + f * 14);
    const colors = p.picks.map(id => MICROBE_BY_ID[id].color);
    return f === 0 ? [] : colonyField(p.seed, n, colors, big ? 5 : 1 + f * 4);
  }

  // ---------- Views ----------
  function homeCard() {
    const r = ready().length, g = growing();
    const lead = st.slots.find(p => p && p.hours >= READY_H) || g.sort((a, b) => b.hours - a.hours)[0];
    return `<section class="card lab-home" data-action="go" data-view="lab" role="button" tabindex="0" aria-label="Open the incubator">
      ${lead ? plateSVG({ medium: lead.medium, colonies: colonies(lead) }) : plateSVG({ medium: 'blood' })}
      <div class="lh-text"><b>Incubator</b><br><span class="small muted">${r ? `<b>${r} plate${r === 1 ? '' : 's'} ready to read</b>` : g.length ? `${g.length} plate${g.length === 1 ? '' : 's'} growing` : 'Empty. Answer questions to get plates.'}</span>
      <br><span class="small muted">Next plate in ${PER_PLATE - st.toward} question${PER_PLATE - st.toward === 1 ? '' : 's'} \u00b7 ${collected()}/${MICROBES.length} collected</span></div>
      <span class="lh-go">Open \u203a</span>
    </section>`;
  }
  function slotHtml(p, i) {
    if (!p) return `<div class="inc-slot empty"><div class="inc-plate">${plateSVG({ medium: 'smear', lid: false }).replace('class="plate"', 'class="plate ghost"')}</div><div class="small muted">Empty slot</div></div>`;
    const done = p.hours >= READY_H, md = MEDIA[p.medium];
    return `<div class="inc-slot ${done ? 'done' : ''}">
      <button class="inc-plate ${done ? 'wiggle' : ''}" data-action="labRead" data-v="${i}" ${done ? '' : 'disabled'} aria-label="${md.name}${done ? ', ready to read' : `, ${p.hours} of ${READY_H} hours`}">${plateSVG({ medium: p.medium, colonies: colonies(p) })}</button>
      <div class="inc-name">${md.name}</div>
      ${done ? '<div class="inc-ready">Ready, tap to read</div>' : `<div class="inc-bar"><span style="width:${(p.hours / READY_H) * 100}%"></span></div><div class="small muted">${p.hours}/${READY_H} h</div>`}
    </div>`;
  }
  function view() {
    const tabs = Object.keys(MEDIA).filter(k => k !== 'gold');
    const list = MICROBES.filter(m => m.media.includes(tab));
    return `
    <header class="top">
      <button class="link-btn" data-action="home">\u2039 Home</button>
      <span class="center">Incubator</span><span style="width:64px"></span>
    </header>
    <section class="card">
      <div class="inc-grid">${st.slots.map(slotHtml).join('')}</div>
      <p class="small muted" style="margin:12px 0 0">${st.fridge.length ? `${st.fridge.length} more plate${st.fridge.length === 1 ? '' : 's'} waiting in the fridge for a free slot. ` : ''}Next plate in ${PER_PLATE - st.toward} question${PER_PLATE - st.toward === 1 ? '' : 's'}.</p>
    </section>
    <section class="card">
      <h2>How it works</h2>
      <div class="kv"><span>Every ${PER_PLATE} questions you answer</span><span>1 plate</span></div>
      <div class="kv"><span>Each answer warms every plate</span><span>+1 h</span></div>
      <div class="kv"><span>Correct answers</span><span>+2 h</span></div>
      <p class="small muted" style="margin:8px 0 0">The plate\u2019s medium comes from the system of the question that earned it, so each system leads to different microbes. About 1 plate in 15 is golden, with better odds.</p>
    </section>
    <section class="card">
      <h2>Freezer stocks <span class="small muted" style="font-weight:400">\u00b7 ${collected()}/${MICROBES.length}</span></h2>
      <div class="chips" style="margin-bottom:8px">${tabs.map(k => chip('labTab', k, MEDIA[k].name.replace(' agar', '').replace(' & special stains', ''), MICROBES.filter(m => m.media.includes(k) && st.owned[m.id]).length + '/' + MICROBES.filter(m => m.media.includes(k)).length, tab === k)).join('')}</div>
      <p class="small muted" style="margin:0 0 12px">${MEDIA[tab].name}: ${MEDIA[tab].note} ${tabHint(tab)}</p>
      <div class="dex">${list.map(m => {
        const n = st.owned[m.id] || 0;
        return `<button class="dex-cell ${RARITY[m.r].cls} ${n ? '' : 'locked'}" data-action="labShow" data-v="${m.id}">${st.fresh.includes(m.id) ? '<span class="dex-new">NEW</span>' : ''}${n > 1 ? `<span class="dex-count">\u00d7${n}</span>` : ''}${microbeSVG(m, { extras: !!n })}<div class="dex-nick">${n ? m.nick : '???'}</div><div class="small muted">${RARITY[m.r].stars}</div></button>`;
      }).join('')}</div>
    </section>
    <section class="card lab-tools">
      <h2>Prototype tools</h2>
      <p class="small muted">For trying it out. These won\u2019t be in a real version.</p>
      <div class="btn-row"><button class="btn" data-action="labTestPlate">Add a plate</button><button class="btn" data-action="labTestGrow">+12 h</button><button class="btn danger" data-action="labReset">Reset</button></div>
    </section>`;
  }
  function tabHint(k) {
    const from = Object.entries(SYSTEM_MEDIA).filter(([, v]) => v.includes(k)).map(([s]) => s);
    return from.length ? `Comes from ${from.slice(0, 4).join(', ')}${from.length > 4 ? ' and more' : ''} questions.` : '';
  }

  // ---------- Reading a plate ----------
  let reading = null;
  function readModal() {
    const p = st.slots[reading];
    const left = p.picks.filter(id => !p.got.includes(id));
    const cols = colonies(p, true).map((c, i) => ({ ...c, k: p.picks.indexOf(Object.keys(MICROBE_BY_ID).find(id => MICROBE_BY_ID[id].color === c.c && p.picks.includes(id))) }));
    const svg = plateSVG({ medium: p.medium, lid: false, colonies: [] })
      .replace('</svg>', cols.map(c => {
        const id = p.picks[c.k] || p.picks[0], done = p.got.includes(id);
        return `<circle cx="${c.x}" cy="${c.y}" r="${c.r + 1.2}" fill="${c.c}" stroke="${shadeHex(c.c, -0.3)}" stroke-width=".8" class="inc-col ${done ? 'taken' : ''}" ${done ? '' : `data-action="labPick" data-v="${id}"`}/>`;
      }).join('') + '</svg>');
    labModal(`
      <p class="small">${MEDIA[p.medium].name}${p.system ? ` from a ${p.system} question` : ''}</p>
      <div class="inc-big">${svg}</div>
      <p><b>${p.picks.length > 1 && left.length === 2 ? 'Mixed growth! Two colony types.' : ''} Tap a colony to identify it.</b></p>
      <div class="btn-row"><button class="btn ghost" data-action="labClose">Later</button></div>`, 'inc-modal');
  }
  async function pick(id) {
    const p = st.slots[reading];
    if (!p || p.got.includes(id)) return;
    p.got.push(id);
    const m = MICROBE_BY_ID[id], isNew = !st.owned[id];
    st.owned[id] = (st.owned[id] || 0) + 1;
    if (isNew && !st.fresh.includes(id)) st.fresh.push(id);
    const more = p.picks.some(x => !p.got.includes(x));
    if (!more) { st.slots[reading] = null; st.read += 1; refill(); }
    await save();
    render();
    labModal(`<p class="small">Gram stain, culture and a little detective work say\u2026</p>
      <div class="pop-in">${microbeDetail(m, `<p class="inc-tag">${isNew ? 'New to your freezer!' : `Already in your freezer (\u00d7${st.owned[id]})`}</p><p class="small muted" style="text-align:left;margin:6px 0 0">Grows on: ${m.media.map(k => MEDIA[k].name).join(', ')}</p>`)}</div>
      <div class="btn-row" style="margin-top:14px">${more ? '<button class="btn" data-action="labReadAgain">Pick the other colony</button>' : `${ready().length ? '<button class="btn" data-action="labReadNext">Read next plate</button>' : ''}<button class="btn ${ready().length ? 'ghost' : ''}" data-action="labClose">Done</button>`}</div>`, 'inc-modal');
    labBurst(document.querySelector('#labModal .mic-big'), RARITY_GLOW[m.r]);
    buzz(m.r >= 3 ? [40, 40, 80] : 25);
  }

  const actions = {
    labRead: el => { reading = Number(el.dataset.v); readModal(); },
    labReadAgain: () => readModal(),
    labReadNext: () => { reading = st.slots.findIndex(p => p && p.hours >= READY_H); if (reading >= 0) readModal(); else labCloseModal(); },
    labPick: el => pick(el.dataset.v),
    labClose: () => { labCloseModal(); render(); },
    labTab: el => { tab = el.dataset.v; render(); },
    labShow: async el => {
      const m = MICROBE_BY_ID[el.dataset.v], n = st.owned[m.id] || 0;
      if (!n) {
        labModal(`<div class="mic-detail"><div class="mic-big dex-cell locked" style="border:0;background:none">${microbeSVG(m, { extras: false })}</div><div class="mic-nick">???</div><p class="small muted">${RARITY[m.r].stars} ${RARITY[m.r].name}. Grows on ${m.media.map(k => MEDIA[k].name).join(' or ')}.</p></div>
          <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labClose">Close</button></div>`, 'inc-modal');
        return;
      }
      if (st.fresh.includes(m.id)) { st.fresh = st.fresh.filter(x => x !== m.id); await save(); }
      labModal(`<div class="pop-in bob">${microbeDetail(m, `<p class="small muted" style="text-align:left;margin:6px 0 0">Grows on: ${m.media.map(k => MEDIA[k].name).join(', ')} \u00b7 isolated ${n} time${n === 1 ? '' : 's'}</p>`)}</div>
        <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labClose">Close</button></div>`, 'inc-modal');
    },
    labTestPlate: async () => { const sys = Object.keys(SYSTEM_MEDIA); const p = makePlate(sys[Math.floor(Math.random() * sys.length)]); if (!place(p)) toast('Incubator and fridge are full'); await save(); render(); },
    labTestGrow: async () => { st.slots.forEach(p => { if (p) p.hours = Math.min(READY_H, p.hours + 12); }); await save(); render(); },
    labReset: async () => {
      if (!confirm('Reset the incubator? Plates and freezer stocks go back to zero. Question progress is not touched.')) return;
      st = fresh0(); await save(); render();
    },
  };

  return {
    label: 'Lab',
    async load() { const saved = await getMeta(KEY, null); if (saved) st = { ...fresh0(), ...saved }; },
    onAnswer({ item, ok }) {
      const was = ready().length;
      st.slots.forEach(p => { if (p && p.hours < READY_H) p.hours = Math.min(READY_H, p.hours + (ok ? 2 : 1)); });
      st.toward += 1;
      let msg = `Incubator +${ok ? 2 : 1} h`;
      if (st.toward >= PER_PLATE) {
        st.toward = 0;
        const p = makePlate(item && item.q ? item.q.system : '');
        const where = place(p);
        msg = where ? `New ${MEDIA[p.medium].name} plate${item && item.q && item.q.system ? ` from ${item.q.system}` : ''}${where === 'fridge' ? ', waiting in the fridge' : ''}` : 'Incubator and fridge are full. Read a plate to make room.';
      }
      const now = ready().length;
      if (now > was) msg += ` \u00b7 ${now} plate${now === 1 ? '' : 's'} ready to read`;
      save();
      toast(msg, 2000);
    },
    homeCard, view, actions,
    afterRender(v) { if (v !== 'lab') labCloseModal(); },
  };
})();
