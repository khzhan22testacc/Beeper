'use strict';
// Direction A payoff: buddy perks and set bonuses.
// Your quiz buddy gives a perk based on its biology, stronger at higher levels (tier 1 at Lv 1-2,
// tier 2 at Lv 3-4, tier 3 at Lv 5). Finishing a themed set unlocks a permanent lab perk.
// The Twisty bunch set unlocks a second buddy slot.

window.LabExtras = (() => {
  const tier = l => (l >= 5 ? 3 : l >= 3 ? 2 : 1);
  // kind: system (+agar on correct answers in a system), streak, wrong, every, discount, odds, shield, lucky, tenplus
  const PERKS = {
    goldie: { name: 'Golden touch', kind: 'streak' },
    epi: { name: 'Always around', kind: 'wrong' },
    cole: { name: 'UTI expert', kind: 'system', sys: 'Nephrology' },
    lancey: { name: 'Chest specialist', kind: 'system', sys: 'Respirology' },
    chainy: { name: 'Rheumatic memory', kind: 'system', sys: 'Rheumatology' },
    fae: { name: 'Valve visitor', kind: 'system', sys: 'Cardiology' },
    bud: { name: 'Yeast feast', kind: 'discount', plate: 'sab' },
    spike: { name: 'Antigenic shift', kind: 'odds', plate: 'cell' },
    hemi: { name: 'Chocolate lover', kind: 'discount', plate: 'choc' },
    mucy: { name: 'Lactose fan', kind: 'discount', plate: 'mac' },
    pyo: { name: 'ICU regular', kind: 'system', sys: 'Critical Care' },
    spore: { name: 'Gut instinct', kind: 'system', sys: 'Gastroenterology' },
    corky: { name: 'Acid shield', kind: 'shield' },
    chilly: { name: 'Cool head', kind: 'system', sys: 'Neurology' },
    leafy: { name: 'Stool sample discount', kind: 'discount', plate: 'special' },
    bean: { name: 'Meningeal radar', kind: 'system', sys: 'Neurology' },
    fuzz: { name: 'Spore cloud', kind: 'odds', plate: 'sab' },
    halo: { name: 'Ink glow', kind: 'odds', plate: 'special' },
    wobbly: { name: 'Bendy', kind: 'shield' },
    pox: { name: 'Skin deep', kind: 'system', sys: 'Dermatology' },
    tower: { name: 'Sodium sleuth', kind: 'system', sys: 'Endocrinology' },
    cordy: { name: 'Slow and steady', kind: 'every' },
    twirl: { name: 'Great imitator', kind: 'odds', plate: 'gold' },
    ticky: { name: 'Hitchhiker', kind: 'discount', plate: 'gold' },
    ringo: { name: 'Blood smear pro', kind: 'system', sys: 'Hematology' },
    comma: { name: 'Salty luck', kind: 'odds', plate: 'mac' },
    kitty: { name: 'Nine lives', kind: 'every' },
    retro: { name: 'ID consult', kind: 'system', sys: 'Infectious Disease' },
    bubo: { name: 'Pandemic luck', kind: 'lucky' },
    bullet: { name: 'Fast travel', kind: 'tenplus' },
    boxcar: { name: 'Bulk freight', kind: 'discount', plate: 'all' },
  };
  function perkText(id, l) { const s = perkRaw(id, l); return s.charAt(0).toUpperCase() + s.slice(1); }
  function perkRaw(id, l) {
    const pk = PERKS[id], t = tier(l), pn = pid => (pid === 'all' ? 'every plate' : PLATE_BY_ID[pid].name);
    switch (pk.kind) {
      case 'system': return `+${t} agar for each correct ${pk.sys} answer.`;
      case 'streak': return `+${t * 2} extra agar on every 5-in-a-row bonus.`;
      case 'wrong': return `+${t} agar for each wrong answer, so misses still pay.`;
      case 'every': return `+1 agar on every ${[3, 2, 1][t - 1] === 1 ? '' : [3, 2, 1][t - 1] + 'rd '}answer.`.replace('2rd', '2nd');
      case 'discount': return `${pn(pk.plate)} costs ${pk.plate === 'all' ? t : t * 2} agar less.`;
      case 'odds': return `${pn(pk.plate)}: \u2605\u2605\u2605 and \u2605\u2605\u2605\u2605 odds \u00d7${1 + t * 0.5}.`;
      case 'shield': return `A wrong answer doesn\u2019t break your streak, once every ${[10, 6, 4][t - 1]} answers.`;
      case 'lucky': return `Each correct answer has a ${t * 10}% chance of +5 agar.`;
      case 'tenplus': return `Opening 10 plates gives ${10 + t} instead.`;
      default: return '';
    }
  }
  const SETS = [
    { id: 'skin', name: 'Skin crew', members: ['goldie', 'epi', 'chainy', 'pox'], perk: '+1 agar on every 5-in-a-row bonus.' },
    { id: 'gut', name: 'Gut gang', members: ['cole', 'fae', 'spore', 'corky', 'leafy', 'comma'], perk: 'MacConkey agar costs 2 less.' },
    { id: 'air', name: 'Airway gang', members: ['lancey', 'hemi', 'mucy', 'spike', 'wobbly', 'tower', 'cordy', 'fuzz'], perk: '+1 agar for each correct Respirology answer.' },
    { id: 'fungi', name: 'Fungus among us', members: ['bud', 'fuzz', 'halo'], perk: 'Opening 10 Sabouraud plates gives 11.' },
    { id: 'twisty', name: 'Twisty bunch', members: ['corky', 'twirl', 'ticky', 'comma'], perk: 'A second buddy slot: both buddies\u2019 perks count.' },
    { id: 'virus', name: 'Tiny invaders', members: ['spike', 'pox', 'retro', 'bullet'], perk: 'Cell culture costs 3 less.' },
    { id: 'zoo', name: 'Zoonosis club', members: ['ticky', 'ringo', 'kitty', 'bubo', 'bullet', 'boxcar'], perk: 'The golden plate costs 5 less.' },
    { id: 'brain', name: 'Brain trespassers', members: ['lancey', 'chilly', 'bean', 'halo', 'pox', 'twirl', 'kitty', 'bullet'], perk: '+1 agar for each correct Neurology answer.' },
  ];
  const x = api => { api.st.x.pk = api.st.x.pk || { buddy2: '', answers: 0, lastShield: -99 }; return api.st.x.pk; };
  const done = (api, id) => SETS.find(s => s.id === id).members.every(m => api.st.copies[m]);
  const buddies = api => [api.st.buddy, done(api, 'twisty') ? x(api).buddy2 : ''].filter(Boolean).filter(id => api.st.copies[id]);
  const active = (api, kind) => buddies(api).map(id => ({ id, pk: PERKS[id], t: tier(api.lv(id)) })).filter(b => b.pk.kind === kind);
  let picking = '';

  function view(api) {
    const two = done(api, 'twisty');
    const slot = (id, which) => {
      const m = DEX_BY_ID[id];
      if (!m || !api.st.copies[id]) return `<div class="pk-slot empty"><p class="small muted">${which === 'buddy' ? 'Pick a buddy.' : 'Second buddy slot. Pick one.'}</p><button class="btn" data-action="labPickBuddy" data-v="${which}">Choose</button></div>`;
      const l = api.lv(id), t = tier(l), nextL = t === 1 ? 3 : t === 2 ? 5 : 0;
      return `<div class="pk-slot"><div class="pk-mic">${dexSVG(m, { level: l, mood: 'joy' })}</div><div class="pk-text"><b>${m.nick}</b> <span class="small muted">Lv ${l}</span><br><span class="pk-name">${PERKS[id].name}</span><br><span class="small">${perkText(id, l)}</span>${nextL ? `<br><span class="small muted">At Lv ${nextL}: ${perkText(id, nextL)}</span>` : ''}</div><button class="link-btn" data-action="labPickBuddy" data-v="${which}">Change</button></div>`;
    };
    const perks = SETS.filter(s => done(api, s.id));
    return `<section class="card"><h2>Buddy perks</h2>
      <p class="small muted" style="margin:0 0 10px">Your quiz buddy helps out with a perk based on its biology. Perks get stronger at Lv 3 and Lv 5.</p>
      ${slot(api.st.buddy, 'buddy')}${two ? slot(x(api).buddy2, 'buddy2') : '<p class="small muted" style="margin:10px 0 0">Finish the Twisty bunch set to unlock a second buddy slot.</p>'}</section>
    <section class="card"><h2>Lab perks <span class="small muted" style="font-weight:400">\u00b7 ${perks.length}/${SETS.length} sets</span></h2>
      ${perks.length ? perks.map(s => `<div class="kv"><span>${s.perk}</span><span class="small muted">${s.name}</span></div>`).join('') : '<p class="small muted" style="margin:0">Finish a set below to unlock its perk for good.</p>'}</section>
    <section class="card"><h2>Sets</h2>${SETS.map(s => {
      const have = s.members.filter(id => api.st.copies[id]).length, ok = have === s.members.length;
      return `<div class="pk-set ${ok ? 'done' : ''}"><div class="pk-set-head"><b>${s.name}</b><span class="small ${ok ? '' : 'muted'}">${ok ? 'Unlocked' : `${have}/${s.members.length}`}</span></div>
        <div class="pk-row">${s.members.map(id => { const m = DEX_BY_ID[id], c = api.st.copies[id]; return `<button class="pk-mini" data-action="labShow" data-v="${id}">${c ? dexSVG(m, { level: api.lv(id) }) : dexSVG(m, { silhouette: true })}</button>`; }).join('')}</div>
        <p class="small ${ok ? '' : 'muted'}" style="margin:6px 0 0">${s.perk}</p></div>`;
    }).join('')}</section>`;
  }
  function picker(api, which) {
    picking = which;
    const other = which === 'buddy' ? x(api).buddy2 : api.st.buddy;
    labModal(`<div class="mic-detail" style="text-align:left"><div class="mic-nick" style="text-align:center">Choose a ${which === 'buddy' ? 'quiz buddy' : 'second buddy'}</div>
      <div class="pk-list">${api.owned().filter(m => m.id !== other).map(m => { const l = api.lv(m.id); return `<button class="pk-opt" data-action="labSetBuddy" data-v="${m.id}"><span class="pk-mic">${dexSVG(m, { level: l })}</span><span><b>${m.nick}</b> <span class="small muted">Lv ${l} \u00b7 ${PERKS[m.id].name}</span><br><span class="small">${perkText(m.id, l)}</span></span></button>`; }).join('')}</div></div>
      <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labClose">Close</button></div>`, 'pl-modal');
  }

  return [{
    id: 'perks', label: 'Perks',
    view,
    pageExtra: (api, m) => `<div class="pk-page"><b>${PERKS[m.id].name}</b> <span class="small muted">as your buddy</span><br><span class="small">${perkText(m.id, Math.max(1, api.lv(m.id)))}</span></div>`,
    actions: {
      labPickBuddy: el => picker(BeeperLab.api, el.dataset.v),
      labSetBuddy: async el => {
        const api = BeeperLab.api;
        if (picking === 'buddy2') x(api).buddy2 = el.dataset.v; else api.st.buddy = el.dataset.v;
        await api.save(); labCloseModal(); api.render();
        toast(`${DEX_BY_ID[el.dataset.v].nick}: ${PERKS[el.dataset.v].name}`);
      },
    },
    agarBonus: (api, acc, info, streak) => {
      const s = x(api); s.answers += 1;
      const sys = info.item && info.item.q ? info.item.q.system : '';
      const add = (n, why) => { if (n) { acc.n += n; acc.why.push(why); } };
      if (info.ok) active(api, 'system').forEach(b => { if (b.pk.sys === sys) add(b.t, `${DEX_BY_ID[b.id].nick} +${b.t}`); });
      if (info.ok && streak > 0 && streak % 5 === 0) active(api, 'streak').forEach(b => add(b.t * 2, `${DEX_BY_ID[b.id].nick} +${b.t * 2}`));
      if (!info.ok) active(api, 'wrong').forEach(b => add(b.t, `${DEX_BY_ID[b.id].nick} +${b.t}`));
      active(api, 'every').forEach(b => { const every = [3, 2, 1][b.t - 1]; if (s.answers % every === 0) add(1, `${DEX_BY_ID[b.id].nick} +1`); });
      if (info.ok) active(api, 'lucky').forEach(b => { if (Math.random() < b.t * 0.1) add(5, `${DEX_BY_ID[b.id].nick} lucky +5`); });
      if (info.ok && sys === 'Respirology' && done(api, 'air')) add(1, 'Airway gang +1');
      if (info.ok && sys === 'Neurology' && done(api, 'brain')) add(1, 'Brain trespassers +1');
      if (info.ok && streak > 0 && streak % 5 === 0 && done(api, 'skin')) add(1, 'Skin crew +1');
      return acc;
    },
    keepStreak: (api, keep) => {
      if (keep) return keep;
      const s = x(api), b = active(api, 'shield')[0];
      if (!b) return false;
      const gap = [10, 6, 4][b.t - 1];
      if (s.answers - s.lastShield >= gap) { s.lastShield = s.answers; return true; }
      return false;
    },
    plateCost: (api, cost, pl) => {
      let c = cost;
      active(api, 'discount').forEach(b => { if (b.pk.plate === pl.id) c -= b.t * 2; if (b.pk.plate === 'all') c -= b.t; });
      if (pl.id === 'mac' && done(api, 'gut')) c -= 2;
      if (pl.id === 'cell' && done(api, 'virus')) c -= 3;
      if (pl.id === 'gold' && done(api, 'zoo')) c -= 5;
      return Math.max(5, c);
    },
    plateWeights: (api, w, pl) => {
      active(api, 'odds').forEach(b => { if (b.pk.plate === pl.id) { w[3] *= 1 + b.t * 0.5; w[4] *= 1 + b.t * 0.5; } });
      return w;
    },
    tenCount: (api, n, pl) => {
      active(api, 'tenplus').forEach(b => { n += b.t; });
      if (pl.id === 'sab' && done(api, 'fungi')) n += 1;
      return n;
    },
    plateExtra: (api, pl) => {
      const notes = [];
      active(api, 'discount').forEach(b => { if (b.pk.plate === pl.id || b.pk.plate === 'all') notes.push(`${DEX_BY_ID[b.id].nick}: cheaper`); });
      active(api, 'odds').forEach(b => { if (b.pk.plate === pl.id) notes.push(`${DEX_BY_ID[b.id].nick}: better rare odds`); });
      return notes.length ? `<p class="pk-note small">Buddy perk on this plate: ${notes.join(', ')}</p>` : '';
    },
  }];
})();
