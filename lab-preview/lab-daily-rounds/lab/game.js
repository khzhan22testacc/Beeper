'use strict';
// Beeper Lab prototype 3: DAILY ROUNDS.
// Every 5 questions is a "round" and earns a plate. Reaching the daily goal (default 20) earns a golden
// plate, and every 7th day in a row of hitting the goal earns a legendary plate. Plates open by streaking
// them with a finger, like a real streak plate. Microbes fill themed sets (ESKAPE, Gut feeling...), and
// finishing a set unlocks a title. Duplicates become spares you can trade for a missing microbe.

window.BeeperLab = (() => {
  const KEY = 'lab_rounds';
  const ROUND = 5;
  const PLATE_KINDS = {
    round: { name: 'Round plate', medium: 'blood', odds: { 1: 62, 2: 27, 3: 9, 4: 2 } },
    gold: { name: 'Golden plate', medium: 'gold', odds: { 2: 40, 3: 48, 4: 12 } },
    legend: { name: 'Legendary plate', medium: 'gold', odds: { 3: 70, 4: 30 } },
  };
  const TRADE = { normal: 5, legendary: 15 };
  const SETS = [
    { id: 'eskape', name: 'ESKAPE squad', title: 'Resistance fighter', note: 'The six hospital bugs best at escaping antibiotics.' },
    { id: 'skin', name: 'Skin crew', title: 'Surface specialist', note: 'Skin and soft tissue regulars.' },
    { id: 'resp', name: 'Airway gang', title: 'Chest whisperer', note: 'Pneumonia and other chest trouble.' },
    { id: 'gut', name: 'Gut feeling', title: 'Gut instinct', note: 'From the colon to the stomach.' },
    { id: 'spiral', name: 'Twisty bunch', title: 'Spiral scholar', note: 'Spirals, spirochetes and commas.' },
    { id: 'fungi', name: 'Fungus among us', title: 'Mycology mind', note: 'Yeasts and molds.' },
    { id: 'virus', name: 'Tiny invaders', title: 'Virion wrangler', note: 'Viruses, and one that eats bacteria.' },
    { id: 'neuro', name: 'Brain trespassers', title: 'CSF sleuth', note: 'They reach the central nervous system.' },
    { id: 'zoo', name: 'Zoonosis club', title: 'One Health hero', note: 'Carried by animals, ticks, fleas or mosquitoes.' },
  ];
  const members = setId => MICROBES.filter(m => m.sets.includes(setId));
  const fresh0 = () => ({ day: '', todayCount: 0, goal: 20, goalClaimed: false, streak: 0, best: 0, lastGoalDay: '', round: 0, plates: [], owned: {}, fresh: [], spares: 0, done: [], title: '', dayOffset: 0, total: 0 });
  let st = fresh0();
  const save = () => setMeta(KEY, st);
  const collected = () => MICROBES.filter(m => st.owned[m.id]).length;

  // ---------- Days and streaks ----------
  const dayKey = offset => { const d = new Date(Date.now() + (st.dayOffset + offset) * 864e5); return d.toLocaleDateString('en-CA'); };
  function rollDay() {
    const today = dayKey(0);
    if (st.day === today) return;
    st.day = today; st.todayCount = 0; st.goalClaimed = false;
    if (st.lastGoalDay !== today && st.lastGoalDay !== dayKey(-1)) st.streak = 0;
  }
  function addPlate(kind) { st.plates.push({ kind, at: Date.now() }); }
  function addMicrobe(m) {
    const isNew = !st.owned[m.id];
    st.owned[m.id] = (st.owned[m.id] || 0) + 1;
    if (isNew) { if (!st.fresh.includes(m.id)) st.fresh.push(m.id); } else st.spares += 1;
    const finished = SETS.filter(s => !st.done.includes(s.id) && members(s.id).every(x => st.owned[x.id]));
    finished.forEach(s => { st.done.push(s.id); if (!st.title) st.title = s.title; });
    return { m, isNew, finished };
  }

  // ---------- Views ----------
  function ring(n, goal, size = 64) {
    const r = 26, c = 2 * Math.PI * r, f = Math.min(1, n / goal);
    return `<svg class="dr-ring" viewBox="0 0 64 64" width="${size}" height="${size}" role="img" aria-label="${n} of ${goal} questions today">
      <circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--line)" stroke-width="7"/>
      <circle cx="32" cy="32" r="${r}" fill="none" stroke="${f >= 1 ? '#F2C14E' : 'var(--good)'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 32 32)"/>
      <text x="32" y="37" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">${n}</text></svg>`;
  }
  function homeCard() {
    rollDay();
    const n = st.plates.length;
    return `<section class="card lab-home" data-action="go" data-view="lab" role="button" tabindex="0" aria-label="Open Daily rounds">
      ${ring(st.todayCount, st.goal)}
      <div class="lh-text"><b>Daily rounds</b>${st.title ? ` <span class="dr-title">${st.title}</span>` : ''}<br>
        <span class="small muted">${st.todayCount}/${st.goal} today${st.streak ? ` \u00b7 ${st.streak}-day streak` : ''}</span><br>
        <span class="small muted">${n ? `<b>${n} plate${n === 1 ? '' : 's'} to open</b>` : `Next plate in ${ROUND - st.round} question${ROUND - st.round === 1 ? '' : 's'}`} \u00b7 ${collected()}/${MICROBES.length}</span></div>
      <span class="lh-go">Open \u203a</span>
    </section>`;
  }
  function view() {
    rollDay();
    const kinds = Object.keys(PLATE_KINDS).map(k => [k, st.plates.filter(p => p.kind === k).length]).filter(([, c]) => c);
    return `
    <header class="top">
      <button class="link-btn" data-action="home">\u2039 Home</button>
      <span class="center">Daily rounds</span><span style="width:64px"></span>
    </header>
    <section class="card">
      <div class="dr-today">${ring(st.todayCount, st.goal, 92)}
        <div><div class="lab-top-num">${st.goalClaimed ? 'Goal done!' : `${Math.max(0, st.goal - st.todayCount)} to go`}</div>
          <div class="small muted">${st.streak ? `${st.streak}-day streak (best ${st.best})` : 'Hit today\u2019s goal to start a streak'}</div>
          <div class="dr-dots" aria-label="Round progress ${st.round} of ${ROUND}">${Array.from({ length: ROUND }, (_, i) => `<span class="${i < st.round ? 'on' : ''}"></span>`).join('')}<span class="small muted">round</span></div></div></div>
      <div class="dr-plates">${kinds.length ? kinds.map(([k, c]) => `<div class="dr-plate">${plateSVG({ medium: PLATE_KINDS[k].medium, colonies: colonyField(k.length * 31, 8, ['#fff']) })}<span class="small"><b>${c}</b> ${PLATE_KINDS[k].name.toLowerCase()}${c === 1 ? '' : 's'}</span></div>`).join('') : '<p class="small muted" style="margin:0">No plates waiting. Finish a round of 5 questions to earn one.</p>'}</div>
      <button class="btn primary block" data-action="labOpen" ${st.plates.length ? '' : 'disabled'}>${st.plates.length ? 'Streak a plate open' : 'No plates yet'}</button>
    </section>
    <section class="card">
      <h2>Rewards</h2>
      <div class="kv"><span>Every ${ROUND} questions</span><span>Round plate</span></div>
      <div class="kv"><span>Daily goal</span><span>Golden plate</span></div>
      <div class="kv"><span>Every 7th day in a row</span><span>Legendary plate</span></div>
      <div class="kv"><span>Duplicates</span><span>1 spare each</span></div>
      <h2 style="margin-top:14px">Daily goal</h2>
      <div class="chips">${[10, 20, 30, 50].map(g => chip('labGoal', g, `${g} a day`, null, st.goal === g)).join('')}</div>
    </section>
    <section class="card">
      <h2>Sets <span class="small muted" style="font-weight:400">\u00b7 ${collected()}/${MICROBES.length} microbes \u00b7 ${st.spares} spare${st.spares === 1 ? '' : 's'}</span></h2>
      <p class="small muted" style="margin:0 0 10px">Finish a set to earn its title. Trade ${TRADE.normal} spares for any missing microbe (${TRADE.legendary} for a \u2605\u2605\u2605\u2605).</p>
      ${SETS.map(s => {
        const ms = members(s.id), have = ms.filter(m => st.owned[m.id]).length, done = st.done.includes(s.id);
        return `<button class="dr-set ${done ? 'done' : ''}" data-action="labSet" data-v="${s.id}">
          <div class="dr-set-head"><b>${s.name}</b><span class="small ${done ? '' : 'muted'}">${done ? `Done \u00b7 \u201c${s.title}\u201d` : `${have}/${ms.length}`}</span></div>
          <div class="dr-set-row">${ms.map(m => `<span class="dr-mini ${st.owned[m.id] ? '' : 'locked'}">${microbeSVG(m, { extras: false })}</span>`).join('')}</div>
        </button>`;
      }).join('')}
    </section>
    <section class="card lab-tools">
      <h2>Prototype tools</h2>
      <p class="small muted">For trying it out. These won\u2019t be in a real version.</p>
      <div class="btn-row"><button class="btn" data-action="labTestQs">+5 questions</button><button class="btn" data-action="labTestDay">Skip to tomorrow</button></div>
      <div class="btn-row" style="margin-top:10px"><button class="btn" data-action="labTestSpares">+10 spares</button><button class="btn danger" data-action="labReset">Reset</button></div>
    </section>`;
  }

  // ---------- Streak-to-open ----------
  let opening = null;
  function openPlate() {
    const plate = st.plates[0];
    if (!plate) return;
    const kind = PLATE_KINDS[plate.kind];
    const r = labPick(Object.keys(kind.odds).map(Number), x => kind.odds[x]);
    const m = microbeOfRarity(r);
    opening = { plate, m, revealed: false };
    labModal(`
      <p class="small">${kind.name}. Streak it with your finger to see what grows.</p>
      <div class="dr-streak" style="--glow:${RARITY_GLOW[m.r]}">
        <div class="dr-under">${plateSVG({ medium: kind.medium, lid: false })}<div class="dr-mic">${microbeSVG(m)}</div></div>
        <canvas width="300" height="300" aria-hidden="true"></canvas>
      </div>
      <div class="btn-row" style="margin-top:14px"><button class="btn ghost" data-action="labReveal">Just show me</button></div>`, 'dr-modal');
    setupStreak();
  }
  function setupStreak() {
    const cv = document.querySelector('#labModal canvas');
    const ctx = cv && cv.getContext ? cv.getContext('2d') : null;
    if (!ctx) return; // no canvas: the button still reveals
    ctx.fillStyle = 'rgba(232, 238, 236, .96)';
    ctx.beginPath(); ctx.arc(150, 150, 150, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120, 140, 135, .55)'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('streak here', 150, 158);
    let last = null, dist = 0;
    const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * (300 / b.width), (e.clientY - b.top) * (300 / b.height)]; };
    cv.addEventListener('pointerdown', e => { last = pos(e); cv.setPointerCapture && cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
      if (!last) return;
      const p = pos(e);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 46; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      dist += Math.hypot(p[0] - last[0], p[1] - last[1]);
      last = p;
      if (dist > 220 && opening && !opening.tease) { opening.tease = true; document.querySelector('#labModal .dr-streak').classList.add('glow'); buzz(15); }
      if (dist > 900) reveal();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => cv.addEventListener(t, () => { last = null; }));
  }
  async function reveal() {
    if (!opening || opening.revealed) return;
    opening.revealed = true;
    st.plates.shift();
    const res = addMicrobe(opening.m);
    await save();
    render();
    const extra = (res.isNew ? '<p class="dr-tag">New microbe!</p>' : `<p class="dr-tag dup">Duplicate, +1 spare (${st.spares} total)</p>`)
      + res.finished.map(s => `<p class="dr-set-done">Set complete: ${s.name}! Title unlocked: \u201c${s.title}\u201d</p>`).join('');
    labModal(`<div class="pop-in">${microbeDetail(res.m, extra)}</div>
      <div class="btn-row" style="margin-top:14px">${st.plates.length ? `<button class="btn" data-action="labOpen">Next plate (${st.plates.length})</button>` : ''}<button class="btn ${st.plates.length ? 'ghost' : ''}" data-action="labClose">Done</button></div>`, 'dr-modal');
    labBurst(document.querySelector('#labModal .mic-big'), RARITY_GLOW[res.m.r]);
    buzz(res.m.r >= 3 ? [40, 40, 80] : 25);
  }
  function setModal(id) {
    const s = SETS.find(x => x.id === id), ms = members(id);
    labModal(`<div class="mic-detail dr-setview"><div class="mic-nick">${s.name}</div><p class="small muted">${s.note} Title: \u201c${s.title}\u201d${st.done.includes(id) ? ' (unlocked)' : ''}</p>
      <div class="dex">${ms.map(m => {
        const n = st.owned[m.id] || 0, cost = m.r === 4 ? TRADE.legendary : TRADE.normal;
        return `<div class="dex-cell ${RARITY[m.r].cls} ${n ? '' : 'locked'}" ${n ? `data-action="labShow" data-v="${m.id}" role="button" tabindex="0"` : ''}>${st.fresh.includes(m.id) ? '<span class="dex-new">NEW</span>' : ''}${n > 1 ? `<span class="dex-count">\u00d7${n}</span>` : ''}${microbeSVG(m, { extras: !!n })}<div class="dex-nick">${n ? m.nick : '???'}</div>${n ? `<div class="small muted">${RARITY[m.r].stars}</div>` : `<button class="dr-trade" data-action="labTrade" data-v="${m.id}" ${st.spares >= cost ? '' : 'disabled'}>Trade ${cost}</button>`}</div>`;
      }).join('')}</div>
      ${st.done.length ? `<p class="small muted" style="margin:12px 0 4px">Show a title on your home screen:</p><div class="chips" style="justify-content:center">${st.done.map(d => { const t = SETS.find(x => x.id === d).title; return chip('labTitle', t, t, null, st.title === t); }).join('')}</div>` : ''}
      </div><div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labClose">Close</button></div>`, 'dr-modal');
  }

  const actions = {
    labOpen: () => openPlate(),
    labReveal: () => reveal(),
    labClose: () => { labCloseModal(); render(); },
    labGoal: async el => { st.goal = Number(el.dataset.v); if (st.todayCount < st.goal) st.goalClaimed = st.goalClaimed && st.todayCount >= st.goal; await save(); render(); },
    labSet: el => setModal(el.dataset.v),
    labShow: async el => {
      const m = MICROBE_BY_ID[el.dataset.v], set = SETS.find(s => m.sets.includes(s.id));
      if (st.fresh.includes(m.id)) { st.fresh = st.fresh.filter(x => x !== m.id); await save(); }
      labModal(`<div class="pop-in bob">${microbeDetail(m, `<p class="small muted" style="text-align:left;margin:6px 0 0">In: ${m.sets.map(id => SETS.find(s => s.id === id).name).join(', ')}</p>`)}</div>
        <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labSetBack" data-v="${set ? set.id : ''}">Back</button></div>`, 'dr-modal');
    },
    labSetBack: el => (el.dataset.v ? setModal(el.dataset.v) : labCloseModal()),
    labTrade: async el => {
      const m = MICROBE_BY_ID[el.dataset.v], cost = m.r === 4 ? TRADE.legendary : TRADE.normal;
      if (st.owned[m.id] || st.spares < cost) return;
      if (!confirm(`Trade ${cost} spares for ${RARITY[m.r].stars} ${m.nick}?`)) return;
      st.spares -= cost;
      const res = addMicrobe(m);
      await save(); render();
      labModal(`<div class="pop-in">${microbeDetail(m, '<p class="dr-tag">Traded in!</p>' + res.finished.map(s => `<p class="dr-set-done">Set complete: ${s.name}! Title unlocked: \u201c${s.title}\u201d</p>`).join(''))}</div>
        <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labClose">Done</button></div>`, 'dr-modal');
    },
    labTitle: async el => { st.title = el.dataset.v; await save(); render(); labCloseModal(); },
    labTestQs: async () => { for (let i = 0; i < 5; i++) countAnswer(true); await save(); render(); },
    labTestDay: async () => { st.dayOffset += 1; rollDay(); await save(); render(); toast(`It\u2019s now ${st.day} (pretend)`); },
    labTestSpares: async () => { st.spares += 10; await save(); render(); },
    labReset: async () => {
      if (!confirm('Reset Daily rounds? Plates, streak, sets and spares go back to zero. Question progress is not touched.')) return;
      st = fresh0(); await save(); render();
    },
  };

  function countAnswer() {
    rollDay();
    st.todayCount += 1; st.total += 1; st.round += 1;
    const msgs = [];
    if (st.round >= ROUND) { st.round = 0; addPlate('round'); msgs.push('Round done, plate earned'); }
    if (!st.goalClaimed && st.todayCount >= st.goal) {
      st.goalClaimed = true;
      st.streak = st.lastGoalDay === dayKey(-1) ? st.streak + 1 : 1;
      st.best = Math.max(st.best, st.streak);
      st.lastGoalDay = st.day;
      const legend = st.streak % 7 === 0;
      addPlate(legend ? 'legend' : 'gold');
      msgs.push(legend ? `${st.streak}-day streak! Legendary plate` : `Daily goal hit! Golden plate${st.streak > 1 ? ` \u00b7 ${st.streak}-day streak` : ''}`);
    }
    return msgs;
  }

  return {
    label: 'Lab',
    async load() { const saved = await getMeta(KEY, null); if (saved) st = { ...fresh0(), ...saved }; rollDay(); },
    onAnswer() {
      const msgs = countAnswer();
      save();
      toast(msgs.length ? msgs.join(' \u00b7 ') : `${st.todayCount}/${st.goal} today \u00b7 round ${st.round}/${ROUND}`, msgs.length ? 2600 : 1400);
    },
    homeCard, view, actions,
    afterRender(v) { if (v !== 'lab') labCloseModal(); },
  };
})();
