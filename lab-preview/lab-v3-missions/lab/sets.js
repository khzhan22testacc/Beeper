'use strict';
// Sets (Kevin, Dec 28): collect every microbe in a classic group (HACEK, hepatitis A to E, SHiNE SKiS...)
// to switch on a lasting bonus: cheaper plates, daily agar, bigger 10-packs, more mission agar or a streak saver.
// Loaded after lab/extra.js; adds a Sets tab and the bonus hooks to window.LabExtras.

window.LabSets = (() => {
  const SETS = [
    { id: 'hacek', name: 'HACEK', why: 'Fussy mouth bacteria behind culture-negative endocarditis.', members: ['hpara', 'aggregat', 'cardio', 'eiken', 'kking'], bonus: { type: 'daily', n: 5 } },
    { id: 'hep', name: 'Hepatitis A to E', why: 'The five hepatitis viruses.', members: ['hepa', 'hepb', 'hepc', 'hepd', 'hepe'], bonus: { type: 'plate', plate: 'pcr', n: 3 } },
    { id: 'shine', name: 'SHiNE SKiS', why: 'Encapsulated bacteria that hit people without a spleen.', members: ['lancey', 'hemi', 'bean', 'cole', 'salm', 'mucy', 'gbs'], bonus: { type: 'plate', plate: 'gold', n: 5 } },
    { id: 'herpes', name: 'Herpesviruses', why: 'HSV-1 and 2, VZV, EBV, CMV and HHV-8: they all stay for life.', members: ['hsv', 'hsv2', 'pox', 'ebv', 'cmv', 'hhv8'], bonus: { type: 'plate', plate: 'cell', n: 2 } },
    { id: 'eskape', name: 'ESKAPE', why: 'The hospital bugs best at escaping antibiotics.', members: ['vre', 'goldie', 'mucy', 'acin', 'pyo', 'enterob'], bonus: { type: 'streak', n: 2 } },
    { id: 'torch', name: 'TORCH', why: 'Infections passed to a baby in pregnancy.', members: ['kitty', 'twirl', 'pox', 'parvo', 'rubella', 'cmv', 'hsv', 'hsv2'], bonus: { type: 'mission', pct: 10 } },
    { id: 'tick', name: 'Tick-borne', why: 'Everything a tick bite can bring.', members: ['ticky', 'bmiya', 'anapla', 'ehrli', 'rick', 'babesia', 'powa', 'francis'], bonus: { type: 'ten' } },
    { id: 'endemic', name: 'Endemic fungi', why: 'Dimorphic fungi tied to where you have lived or travelled.', members: ['histo', 'blasto', 'cocci', 'paracocci', 'talaro'], bonus: { type: 'plate', plate: 'sab', n: 2 } },
    { id: 'candida', name: 'Candida', why: 'Every Candida in the lab, from albicans to auris.', members: ['bud', 'cauris', 'cdub', 'cglab', 'ckru', 'clus', 'cpara', 'ctrop'], bonus: { type: 'daily', n: 3 } },
    { id: 'malaria', name: 'Malaria', why: 'The Plasmodium species in the lab.', members: ['ringo', 'pvivax', 'povale'], bonus: { type: 'plate', plate: 'travel', n: 3 } },
    { id: 'milleri', name: 'Strep milleri group', why: 'The abscess-forming streps.', members: ['sang', 'scon', 'sint'], bonus: { type: 'daily', n: 2 } },
    { id: 'anaer', name: 'Anaerobes', why: 'The mouth and gut anaerobes behind abscesses.', members: ['bfrag', 'prevo', 'porphy', 'fnuc', 'fnec', 'pepto', 'actino'], bonus: { type: 'plate', plate: 'anaer', n: 2 } },
    { id: 'myco', name: 'Mycobacteria', why: 'TB, leprosy and the non-tuberculous mycobacteria.', members: ['cordy', 'mlep', 'mavium', 'mkans', 'mmar', 'mabsc'], bonus: { type: 'plate', plate: 'afb', n: 3 } },
    { id: 'clost', name: 'Clostridia', why: 'The spore-forming anaerobic rods and their toxins.', members: ['spore', 'perf', 'cbot', 'ctet', 'csept'], bonus: { type: 'saver' } },
    { id: 'vhf', name: 'Hemorrhagic fevers', why: 'The viruses that cause bleeding fevers.', members: ['ebola', 'marburg', 'lassa', 'yfv', 'dengue'], bonus: { type: 'daily', n: 4 } },
  ].filter(s => s.members.every(id => DEX_BY_ID[id]));

  const plateName = id => (PLATE_BY_ID[id] ? PLATE_BY_ID[id].name : id);
  const bonusText = b => b.type === 'daily' ? `+${b.n} agar every day`
    : b.type === 'plate' ? `${plateName(b.plate)} costs ${b.n} less`
    : b.type === 'streak' ? `+${b.n} more agar for every 5 in a row`
    : b.type === 'mission' ? `Missions bring back ${b.pct}% more agar`
    : b.type === 'ten' ? 'Open 10 gives you 11 microbes'
    : b.type === 'saver' ? 'Once a day, a wrong answer keeps your streak' : '';
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const S = api => { const s = api.st; s.x.sets = s.x.sets || { day: '', saver: '', seen: [] }; return s.x.sets; };
  const has = (api, id) => !!api.st.copies[id];
  const done = (api, set) => set.members.every(id => has(api, id));
  const active = api => SETS.filter(set => done(api, set));
  const ofType = (api, type) => active(api).filter(set => set.bonus.type === type);
  const dailyTotal = api => ofType(api, 'daily').reduce((t, set) => t + set.bonus.n, 0);
  const missionMult = api => 1 + ofType(api, 'mission').reduce((t, set) => t + set.bonus.pct, 0) / 100;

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
    plateCost: (api, cost, pl) => {
      const off = ofType(api, 'plate').filter(set => set.bonus.plate === pl.id).reduce((t, set) => t + set.bonus.n, 0);
      return off ? Math.max(5, cost - off) : cost;
    },
    tenCount: (api, n) => n + ofType(api, 'ten').length,
    agarBonus: (api, v, info, streak) => {
      if (info.ok && streak > 0 && streak % 5 === 0) ofType(api, 'streak').forEach(set => { v.n += set.bonus.n; v.why.push(`${set.name} +${set.bonus.n}`); });
      return v;
    },
    keepStreak: (api, v) => {
      if (v || !ofType(api, 'saver').length) return v;
      const s = S(api); if (s.saver === today()) return false;
      s.saver = today(); return true;
    },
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
  return { SETS, missionMult, bonusText };
})();
