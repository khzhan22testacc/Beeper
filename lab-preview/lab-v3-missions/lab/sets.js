'use strict';
// Sets (Kevin, Dec 28): collect every microbe in a classic group (HACEK, hepatitis A to E, SHiNE SKiS...)
// to switch on a lasting bonus. Each set's bonus is its own and works everywhere (daily agar, cheaper plates,
// faster missions, better odds and more).
// Loaded after lab/extra.js; adds a Sets tab and the bonus hooks to window.LabExtras.

window.LabSets = (() => {
  // Each set has its own bonus, and every bonus helps everywhere, not on one plate (Kevin, Dec 28).
  const SETS = [
    { id: 'hacek', name: 'HACEK', why: 'Fussy mouth bacteria behind culture-negative endocarditis.', members: ['hpara', 'aggregat', 'cardio', 'eiken', 'kking'], bonus: { type: 'daily', n: 10 } },
    { id: 'hep', name: 'Hepatitis A to E', why: 'The five hepatitis viruses.', members: ['hepa', 'hepb', 'hepc', 'hepd', 'hepe'], bonus: { type: 'cheap', n: 2 } },
    { id: 'shine', name: 'SHiNE SKiS', why: 'Encapsulated bacteria that hit people without a spleen.', members: ['lancey', 'hemi', 'bean', 'cole', 'salm', 'mucy', 'gbs'], bonus: { type: 'right', n: 2 } },
    { id: 'herpes', name: 'Herpesviruses', why: 'HSV-1 and 2, VZV, EBV, CMV, HHV-6 and HHV-8: they all stay for life.', members: ['hsv', 'hsv2', 'pox', 'ebv', 'cmv', 'hhv6', 'hhv8'], bonus: { type: 'fast', pct: 25 } },
    { id: 'eskape', name: 'ESKAPE', why: 'The hospital bugs best at escaping antibiotics.', members: ['vre', 'goldie', 'mucy', 'acin', 'pyo', 'enterob'], bonus: { type: 'saver' } },
    { id: 'torch', name: 'TORCH', why: 'Infections passed to a baby in pregnancy.', members: ['kitty', 'twirl', 'pox', 'parvo', 'rubella', 'cmv', 'hsv', 'hsv2'], bonus: { type: 'mission', pct: 15 } },
    { id: 'tick', name: 'Tick-borne', why: 'Everything a tick bite can bring.', members: ['ticky', 'bmiya', 'anapla', 'ehrli', 'rick', 'babesia', 'powa', 'francis', 'tbev', 'cchf'], bonus: { type: 'ten' } },
    { id: 'endemic', name: 'Endemic fungi', why: 'Dimorphic fungi tied to where you have lived or travelled.', members: ['histo', 'blasto', 'cocci', 'paracocci', 'talaro'], bonus: { type: 'freeTwo' } },
    { id: 'candida', name: 'Candida', why: 'Every Candida in the lab, from albicans to auris.', members: ['bud', 'cauris', 'cdub', 'cglab', 'ckru', 'clus', 'cpara', 'ctrop'], bonus: { type: 'overflow', n: 15 } },
    { id: 'malaria', name: 'Malaria', why: 'The Plasmodium species in the lab.', members: ['ringo', 'pvivax', 'povale', 'pmal', 'pknow'], bonus: { type: 'drop', pct: 5 } },
    { id: 'milleri', name: 'Strep milleri group', why: 'The abscess-forming streps.', members: ['sang', 'scon', 'sint'], bonus: { type: 'pity', n: 7 } },
    { id: 'anaer', name: 'Anaerobes', why: 'The mouth and gut anaerobes behind abscesses.', members: ['bfrag', 'prevo', 'porphy', 'fnuc', 'fnec', 'pepto', 'actino'], bonus: { type: 'spawn', min: 90 } },
    { id: 'myco', name: 'Mycobacteria', why: 'TB, leprosy and the non-tuberculous mycobacteria: slow but steady.', members: ['cordy', 'mbovis', 'mlep', 'mavium', 'mkans', 'mmar', 'mabsc', 'mfort', 'mchel', 'mulcer', 'mhaem', 'mxen'], bonus: { type: 'wrong', n: 1 } },
    { id: 'clost', name: 'Clostridia', why: 'The spore-forming anaerobic rods and their toxins.', members: ['spore', 'perf', 'cbot', 'ctet', 'csept', 'csord'], bonus: { type: 'rare', pct: 50 } },
    { id: 'vhf', name: 'Hemorrhagic fevers', why: 'The viruses that cause bleeding fevers.', members: ['ebola', 'marburg', 'lassa', 'yfv', 'dengue', 'cchf'], bonus: { type: 'freeGold' } },
  ].filter(s => s.members.every(id => DEX_BY_ID[id]));

  const bonusText = b => ({
    daily: () => `+${b.n} agar every day`,
    cheap: () => `Every plate costs ${b.n} less`,
    right: () => `+${b.n} agar for every right answer`,
    wrong: () => `+${b.n} agar for every wrong answer too`,
    fast: () => `Missions come back ${b.pct}% sooner`,
    saver: () => 'Once a day, a wrong answer keeps your streak',
    mission: () => `Missions bring back ${b.pct}% more agar`,
    ten: () => 'Open 10 gives you 11 microbes',
    freeTwo: () => 'Your free daily plate grows 2 microbes',
    overflow: () => `Copies past Lv 5 turn into ${b.n} agar instead of 5`,
    drop: () => `Specialty plate drops go up by ${b.pct}% (10% to ${10 + b.pct}%)`,
    pity: () => `A \u2605\u2605\u2605 or better every ${b.n} plates instead of 10`,
    spawn: () => `A new mission every ${b.min} minutes instead of 2 hours`,
    rare: () => `\u2605\u2605\u2605 and \u2605\u2605\u2605\u2605 microbes ${b.pct}% more likely on every plate`,
    freeGold: () => 'Your free daily plate is always a Golden plate',
  }[b.type] || (() => ''))();
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const S = api => { const s = api.st; s.x.sets = s.x.sets || { day: '', saver: '', seen: [] }; return s.x.sets; };
  const has = (api, id) => !!api.st.copies[id];
  const done = (api, set) => set.members.every(id => has(api, id));
  const active = api => SETS.filter(set => done(api, set));
  const ofType = (api, type) => active(api).filter(set => set.bonus.type === type);
  const sum = (api, type, key) => ofType(api, type).reduce((t, set) => t + set.bonus[key], 0);
  const dailyTotal = api => sum(api, 'daily', 'n');
  const missionMult = api => 1 + sum(api, 'mission', 'pct') / 100;
  const missionSpeed = api => 1 - sum(api, 'fast', 'pct') / 100;
  const spawnEvery = (api, base) => { const f = ofType(api, 'spawn'); return f.length ? Math.min(base, f[0].bonus.min * 60e3) : base; };

  function view(api) {
    const s = S(api), act = active(api), daily = dailyTotal(api), claimed = s.day === today();
    const sets = SETS.map(set => ({ set, n: set.members.filter(id => has(api, id)).length }))
      .sort((a, b) => (b.n === b.set.members.length) - (a.n === a.set.members.length) || b.n / b.set.members.length - a.n / a.set.members.length);
    return `<section class="card"><h2>Sets <span class="small muted" style="font-weight:400">\u00b7 ${act.length}/${SETS.length} complete</span></h2>
      <p class="small muted" style="margin:0">Find every microbe in a group to switch on its bonus for good.</p>
      ${daily ? `<div class="set-daily"><span class="small">Daily agar from your sets: <b>${daily}</b></span><button class="btn primary" data-action="labSetDaily" ${claimed ? 'disabled' : ''}>${claimed ? 'Collected today' : `Collect ${daily} agar`}</button></div>` : ''}</section>
      ${sets.map(({ set, n }) => {
        const full = n === set.members.length;
        return `<section class="card set-card ${full ? 'full' : ''}"><div class="set-head"><b>${set.name}</b><span class="small ${full ? 'set-on' : 'muted'}">${full ? 'Complete' : `${n}/${set.members.length}`}</span></div>
          <p class="small muted" style="margin:2px 0 6px">${set.why}</p>
          <div class="set-bonus small ${full ? 'on' : ''}">${full ? 'Bonus on: ' : 'Bonus: '}${bonusText(set.bonus)}</div>
          <div class="set-mems">${set.members.map(id => { const m = DEX_BY_ID[id], c = has(api, id); return `<button class="set-mem ${c ? '' : 'locked'}" data-action="labShow" data-v="${id}" aria-label="${c ? m.nick : 'Not found yet'}">${c ? dexSVG(m, { level: api.lv(id) }) : dexSVG(m, { silhouette: true })}<span class="small">${c ? m.nick : '???'}</span></button>`; }).join('')}</div></section>`;
      }).join('')}`;
  }

  const ext = {
    id: 'sets', label: 'Sets',
    view,
    plateCost: (api, cost) => { const off = sum(api, 'cheap', 'n'); return off ? Math.max(5, cost - off) : cost; },
    tenCount: (api, n) => n + ofType(api, 'ten').length,
    agarBonus: (api, v, info) => {
      ofType(api, info.ok ? 'right' : 'wrong').forEach(set => { v.n += set.bonus.n; v.why.push(`${set.name} +${set.bonus.n}`); });
      return v;
    },
    keepStreak: (api, v) => {
      if (v || !ofType(api, 'saver').length) return v;
      const s = S(api); if (s.saver === today()) return false;
      s.saver = today(); return true;
    },
    overflowAgar: (api, n) => Math.max(n, ...ofType(api, 'overflow').map(set => set.bonus.n)),
    dropChance: (api, p) => p + sum(api, 'drop', 'pct') / 100,
    rareEvery: (api, n) => Math.min(n, ...ofType(api, 'pity').map(set => set.bonus.n)),
    plateWeights: (api, w) => { const up = sum(api, 'rare', 'pct') / 100; return up ? { ...w, 3: w[3] * (1 + up), 4: w[4] * (1 + up) } : w; },
    dailyCount: (api, n) => (ofType(api, 'freeTwo').length ? 2 : n),
    dailyPlate: (api, pid) => (ofType(api, 'freeGold').length ? 'gold' : pid),
    pageExtra: (api, m) => {
      const mine = SETS.filter(set => set.members.includes(m.id));
      return mine.length ? `<p class="small muted" style="margin:6px 0 0;text-align:left">In set${mine.length > 1 ? 's' : ''}: ${mine.map(set => `${set.name} (${set.members.filter(id => has(api, id)).length}/${set.members.length})`).join(', ')}</p>` : '';
    },
    afterRender: (api, v) => {
      if (v !== 'lab') return;
      const s = S(api), newly = active(api).filter(set => !s.seen.includes(set.id));
      if (!newly.length) return;
      s.seen.push(...newly.map(set => set.id)); api.save();
      toast(newly.length === 1 ? `Set complete: ${newly[0].name}! ${bonusText(newly[0].bonus)}.` : `${newly.length} sets complete! See the Sets tab.`, 3200);
    },
    actions: {
      labSetDaily: async () => {
        const api = BeeperLab.api, s = S(api), n = dailyTotal(api);
        if (!n || s.day === today()) return;
        s.day = today(); api.st.agar += n; await api.save(); api.render(); toast(`+${n} agar from your sets`);
      },
    },
  };
  window.LabExtras = (window.LabExtras || []).concat([ext]);
  return { SETS, missionMult, missionSpeed, spawnEvery, bonusText };
})();
