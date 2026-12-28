'use strict';
// Direction B payoff: research projects. Send a small team of your microbes on a project; it moves
// forward as you answer questions (+1 per answer, +2 when correct). Projects ask for certain kinds of
// microbes, so a varied collection opens more of them. Each team member's level cuts the questions
// needed, and a ★★★ or better member adds a bonus. Rewards are agar and free plates.

window.LabExtras = (() => {
  const TAG_NAMES = { 'gram+': 'gram-positive', 'gram-': 'gram-negative', virus: 'virus', fungus: 'fungus', parasite: 'parasite', spiral: 'spiral-shaped',
    resp: 'airway', gut: 'gut', skin: 'skin', neuro: 'nervous system', blood: 'bloodstream', urine: 'urinary', zoo: 'animal- or vector-borne', rare: '\u2605\u2605 or rarer', any: 'any' };
  const PROJECTS = [
    { id: 'cap', title: 'Pneumonia case report', blurb: 'Write up a tricky pneumonia for morning report.', needs: ['resp', 'resp'], q: 16, agar: 25, plates: ['choc'] },
    { id: 'gram', title: 'Gram stain teaching set', blurb: 'Make slides for the new medical students.', needs: ['gram+', 'gram-'], q: 12, agar: 20, plates: ['blood'] },
    { id: 'fungal', title: 'Antifungal stewardship audit', blurb: 'Check every antifungal order on the ward.', needs: ['fungus', 'any'], q: 18, agar: 10, plates: ['sab', 'sab'] },
    { id: 'travel', title: 'Travel clinic poster', blurb: 'Warn travellers about bites and bad water.', needs: ['zoo', 'parasite'], q: 20, agar: 15, plates: ['special'] },
    { id: 'gutmb', title: 'Gut microbiome study', blurb: 'Count who lives where in the colon.', needs: ['gut', 'gut'], q: 16, agar: 20, plates: ['mac'] },
    { id: 'vax', title: 'Vaccine trial', blurb: 'Run the lab side of a vaccine study.', needs: ['virus', 'any'], q: 20, agar: 10, plates: ['cell', 'cell'] },
    { id: 'mening', title: 'Meningitis rounds', blurb: 'Present three lumbar punctures to the team.', needs: ['neuro', 'neuro'], q: 18, agar: 35, plates: [] },
    { id: 'ipac', title: 'Infection control huddle', blurb: 'Plan a hand hygiene blitz.', needs: ['skin', 'gut'], q: 14, agar: 20, plates: ['blood'] },
    { id: 'uti', title: 'Urine culture quality project', blurb: 'Cut down on contaminated urine samples.', needs: ['urine', 'any'], q: 14, agar: 25, plates: [] },
    { id: 'sepsis', title: 'Sepsis bundle audit', blurb: 'Time every first antibiotic dose this month.', needs: ['blood', 'blood', 'any'], q: 24, agar: 30, plates: ['blood'] },
    { id: 'spiral', title: 'Spiral journal club', blurb: 'Review the best papers on corkscrew microbes.', needs: ['spiral', 'spiral'], q: 22, agar: 10, plates: ['gold'] },
    { id: 'grand', title: 'Grand rounds', blurb: 'The big talk: three rare guests on stage.', needs: ['rare', 'rare', 'rare'], q: 30, agar: 20, plates: ['gold'] },
  ];
  const P_BY_ID = Object.fromEntries(PROJECTS.map(p => [p.id, p]));
  const SLOTS = 3;
  const x = api => { const s = api.st; s.x.pj = s.x.pj || { board: [], active: {}, done: 0, log: [] }; return s.x.pj; };
  const fits = (m, tag) => tag === 'any' || (tag === 'rare' ? m.r >= 2 : m.tags.includes(tag));
  const busy = api => new Set(Object.values(x(api).active).flatMap(a => a.team));
  function fillBoard(api) {
    const s = x(api), before = s.board.length;
    while (s.board.length < SLOTS) {
      const pool = PROJECTS.filter(p => !s.board.includes(p.id) && !s.active[p.id]);
      s.board.push(pool[Math.floor(Math.random() * pool.length)].id);
    }
    return s.board.length !== before;
  }
  // Questions needed: base minus the team's levels, but never under half.
  const needQ = (api, p, team) => Math.max(Math.ceil(p.q / 2), p.q - team.reduce((t, id) => t + api.lv(id), 0));
  const bonusAgar = team => team.filter(id => DEX_BY_ID[id].r >= 3).length * 10;
  // Can the free (not busy) microbes cover the needs? Greedy, rarest needs first.
  function canStaff(api, p) {
    const free = api.owned().filter(m => !busy(api).has(m.id));
    const used = new Set();
    const order = [...p.needs].sort((a, b) => (a === 'any') - (b === 'any'));
    return order.every(tag => { const m = free.find(f => !used.has(f.id) && fits(f, tag)); if (m) used.add(m.id); return !!m; });
  }
  const rewardText = (p, extra = 0) => [p.agar + extra ? `${p.agar + extra} agar` : '', ...Object.entries(p.plates.reduce((o, k) => ((o[k] = (o[k] || 0) + 1), o), {})).map(([k, n]) => `${n} free ${PLATE_BY_ID[k].name}${n > 1 ? ' plates' : ' plate'}`)].filter(Boolean).join(' + ');

  function view(api) {
    const s = x(api); if (fillBoard(api)) api.save(); // keep the board the same after a reload
    const act = Object.entries(s.active);
    const tickets = Object.entries(s.tickets || {}).filter(([, n]) => n > 0);
    return `<section class="card"><h2>Research projects <span class="small muted" style="font-weight:400">\u00b7 ${s.done} finished</span></h2>
      <p class="small muted" style="margin:0 0 4px">Send a team of microbes on a project. It moves forward as you answer questions: +1 per answer, +2 when correct. Higher-level teams finish sooner, and \u2605\u2605\u2605 members bring 10 extra agar.</p>
      ${act.length ? act.map(([pid, a]) => {
        const p = P_BY_ID[pid], f = Math.min(1, a.progress / a.need), ready = a.progress >= a.need;
        return `<div class="pj-card active ${ready ? 'ready' : ''}"><div class="pj-head"><b>${p.title}</b><span class="small muted">${ready ? 'Done!' : `${a.progress}/${a.need}`}</span></div>
          <div class="pj-team">${a.team.map(id => `<span class="pj-mic">${dexSVG(DEX_BY_ID[id], { level: api.lv(id), mood: ready ? 'joy' : 'happy' })}</span>`).join('')}</div>
          <div class="v3-lvbar" style="margin:8px 0 0"><span style="width:${(f * 100).toFixed(0)}%;background:${ready ? '#F2C14E' : '#5DA9E9'}"></span></div>
          ${ready ? `<button class="btn primary block" style="margin-top:10px" data-action="labCollect" data-v="${pid}">Collect: ${rewardText(p, a.bonus)}</button>` : `<p class="small muted" style="margin:6px 0 0">Reward: ${rewardText(p, a.bonus)}</p>`}</div>`;
      }).join('') : ''}
    </section>
    ${tickets.length ? `<section class="card"><h2>Free plates</h2>${tickets.map(([k, n]) => `<div class="kv"><span>${PLATE_BY_ID[k].name} \u00d7${n}</span><button class="btn" data-action="labTicket" data-v="${k}">Open one</button></div>`).join('')}</section>` : ''}
    <section class="card"><h2>Project board</h2>${s.board.map(pid => {
      const p = P_BY_ID[pid], ok = canStaff(api, p);
      return `<div class="pj-card"><div class="pj-head"><b>${p.title}</b><span class="small muted">${p.q} questions</span></div>
        <p class="small" style="margin:4px 0">${p.blurb}</p>
        <p class="small muted" style="margin:0">Team: ${p.needs.map(t => TAG_NAMES[t]).join(' + ')}</p>
        <p class="small muted" style="margin:2px 0 0">Reward: ${rewardText(p)}</p>
        <div class="btn-row" style="margin-top:8px"><button class="btn ${ok ? 'primary' : ''}" data-action="labTeam" data-v="${pid}" ${ok ? '' : 'disabled'}>${ok ? 'Pick a team' : 'You need the right microbes'}</button><button class="btn" data-action="labSwap" data-v="${pid}">Swap project</button></div></div>`;
    }).join('')}</section>
    ${s.log.length ? `<section class="card"><h2>Lab notebook</h2>${s.log.slice(-5).reverse().map(l => `<p class="small" style="margin:4px 0">\u2713 ${l}</p>`).join('')}</section>` : ''}`;
  }

  // Team picker: one row per requirement.
  let draft = null;
  function teamModal(api) {
    const p = P_BY_ID[draft.pid], taken = busy(api);
    const rows = p.needs.map((tag, i) => {
      const opts = api.owned().filter(m => fits(m, tag) && !taken.has(m.id));
      return `<div class="pj-need"><p class="small" style="margin:0 0 4px"><b>${i + 1}. ${TAG_NAMES[tag]}</b></p><div class="pj-opts">${opts.map(m => {
        const on = draft.team[i] === m.id, elsewhere = draft.team.some((id, j) => j !== i && id === m.id);
        return `<button class="pj-opt ${on ? 'on' : ''}" data-action="labTeamPick" data-v="${i}:${m.id}" ${elsewhere ? 'disabled' : ''}>${dexSVG(m, { level: api.lv(m.id), mood: on ? 'joy' : 'happy' })}<span class="small">${m.nick} \u00b7 Lv ${api.lv(m.id)}</span></button>`;
      }).join('') || '<span class="small muted">None free right now.</span>'}</div></div>`;
    }).join('');
    const full = draft.team.filter(Boolean).length === p.needs.length;
    const team = draft.team.filter(Boolean);
    labModal(`<div class="mic-detail" style="text-align:left"><div class="mic-nick">${p.title}</div><p class="small muted">${p.blurb}</p>${rows}
      <p class="small" style="margin:10px 0 0">${full ? `Takes ${needQ(api, p, team)} questions instead of ${p.q}. Reward: ${rewardText(p, bonusAgar(team))}.` : 'Pick one microbe for each spot.'}</p></div>
      <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labStart" ${full ? '' : 'disabled'}>Start project</button><button class="btn ghost" data-action="labClose">Cancel</button></div>`, 'pl-modal');
  }

  return [{
    id: 'projects', label: 'Projects',
    view,
    pageExtra: (api, m) => {
      const a = Object.entries(x(api).active).find(([, v]) => v.team.includes(m.id));
      return `<div class="pj-page small">${a ? `Busy on \u201c${P_BY_ID[a[0]].title}\u201d.` : `Good for projects that need: ${m.tags.map(t => TAG_NAMES[t]).join(', ')}.`}</div>`;
    },
    actions: {
      labTeam: el => { draft = { pid: el.dataset.v, team: P_BY_ID[el.dataset.v].needs.map(() => '') }; teamModal(BeeperLab.api); },
      labTeamPick: el => { const [i, id] = el.dataset.v.split(':'); draft.team[+i] = draft.team[+i] === id ? '' : id; teamModal(BeeperLab.api); },
      labStart: async () => {
        const api = BeeperLab.api, s = x(api), p = P_BY_ID[draft.pid], team = draft.team.filter(Boolean);
        s.active[p.id] = { team, progress: 0, need: needQ(api, p, team), bonus: bonusAgar(team) };
        s.board = s.board.filter(id => id !== p.id); fillBoard(api);
        await api.save(); labCloseModal(); api.render(); toast(`${p.title} started`);
      },
      labSwap: async el => { const api = BeeperLab.api, s = x(api); s.board = s.board.filter(id => id !== el.dataset.v); fillBoard(api); await api.save(); api.render(); },
      labCollect: async el => {
        const api = BeeperLab.api, s = x(api), pid = el.dataset.v, a = s.active[pid], p = P_BY_ID[pid];
        if (!a || a.progress < a.need) return;
        api.st.agar += p.agar + a.bonus;
        s.tickets = s.tickets || {};
        p.plates.forEach(k => { s.tickets[k] = (s.tickets[k] || 0) + 1; });
        delete s.active[pid]; s.done += 1;
        s.log.push(`${p.title}, with ${a.team.map(id => DEX_BY_ID[id].nick).join(' and ')}`);
        await api.save(); api.render();
        labModal(`<div class="mic-detail"><div class="mic-nick">Project done!</div><p>${p.title}</p>
          <div class="pj-team" style="justify-content:center">${a.team.map(id => `<span class="pj-mic">${dexSVG(DEX_BY_ID[id], { level: api.lv(id), mood: 'joy' })}</span>`).join('')}</div>
          <p class="v2-tag up">You got ${rewardText(p, a.bonus)}.</p>${p.plates.length ? '<p class="small muted">Open free plates from the Projects tab or the plate\u2019s page.</p>' : ''}</div>
          <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labClose">Nice</button></div>`, 'pl-modal');
        labBurst(document.querySelector('#labModal .pj-team'), '#F2C14E');
      },
      labTicket: async el => {
        const api = BeeperLab.api, s = x(api), k = el.dataset.v;
        if (!(s.tickets && s.tickets[k] > 0)) return;
        s.tickets[k] -= 1;
        await api.openFree(k);
      },
    },
    plateExtra: (api, pl) => { const n = (x(api).tickets || {})[pl.id] || 0; return n ? `<button class="btn block" style="margin-top:10px" data-action="labTicket" data-v="${pl.id}">Open a free plate (${n} left)</button>` : ''; },
    onAnswer: (api, info) => {
      const s = x(api);
      let finished = 0;
      Object.values(s.active).forEach(a => { const was = a.progress >= a.need; a.progress = Math.min(a.need, a.progress + (info.ok ? 2 : 1)); if (!was && a.progress >= a.need) finished += 1; });
      if (finished) setTimeout(() => toast(`A research project is done! Collect it in the Lab.`, 2600), 1900);
    },
  }];
})();
