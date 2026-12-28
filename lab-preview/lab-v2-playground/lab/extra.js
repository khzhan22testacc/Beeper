'use strict';
// Direction A payoffs: a petri dish playground, a "Who am I?" fact quiz and a quiz buddy.

window.LabExtras = (() => {
  const QUIZ_REWARDS_PER_DAY = 5, QUIZ_AGAR = 2;
  const today = () => new Date().toLocaleDateString('en-CA');
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const x = api => { const s = api.st; s.x.pg = s.x.pg || { quizDay: '', quizPaid: 0, quizRight: 0, quizSeen: 0, pets: 0 }; return s.x.pg; };

  // ---------- Playground ----------
  let wander = null;
  function playground(api) {
    const mine = api.owned();
    if (!mine.length) return '<section class="card"><h2>Playground</h2><p class="small muted">Open a plate first. Your microbes hang out here.</p></section>';
    const b = DEX_BY_ID[api.st.buddy];
    return `<section class="card"><h2>Playground</h2>
      <p class="small muted" style="margin:0 0 10px">Tap a microbe to say hi. It tells you something it knows, from the facts you\u2019ve unlocked.</p>
      <div class="pg-dish" id="pgDish">${mine.map((m, i) => { const [x0, y0] = homeSpot(i, mine.length); return `<button class="pg-mic" data-action="labPoke" data-v="${m.id}" data-i="${i}" data-n="${mine.length}" style="--d:${2.5 + (i % 3) * 0.6}s;left:${x0}%;top:${y0}%" aria-label="${m.nick}">${dexSVG(m, { level: api.lv(m.id) })}</button>`; }).join('')}</div>
      <p class="small muted" style="margin:10px 0 0">${b ? `Your quiz buddy is <b>${b.nick}</b>. It sits on the question screen and cheers you on.` : ''} Change it from any microbe\u2019s page.</p></section>`;
  }
  // Each microbe has its own spot (rings around the dish) and wanders a little around it.
  function homeSpot(i, n) {
    if (n === 1) return [50, 50];
    const inner = n > 7 ? Math.min(6, Math.floor(n / 3)) : 0;
    const ring = i < inner ? 0 : 1, k = ring ? i - inner : i, count = ring ? n - inner : inner;
    const a = (k / count) * Math.PI * 2 + ring * 0.4, r = ring ? 32 : 14;
    return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
  }
  function scatter() {
    const dish = document.getElementById('pgDish');
    if (!dish) { clearInterval(wander); wander = null; return; }
    const mics = [...dish.querySelectorAll('.pg-mic')];
    mics.forEach(el => {
      if (el.classList.contains('talking')) return;
      const [hx, hy] = homeSpot(Number(el.dataset.i), Number(el.dataset.n));
      el.style.left = `${hx + (Math.random() - 0.5) * 14}%`;
      el.style.top = `${hy + (Math.random() - 0.5) * 14}%`;
    });
  }
  function poke(api, id) {
    const m = DEX_BY_ID[id], el = document.querySelector(`.pg-mic[data-v="${id}"]`);
    if (!el) return;
    const l = Math.max(1, api.lv(id));
    const said = Math.random() < 0.35 ? rnd(m.lines) : m.facts[Math.floor(Math.random() * l)];
    document.querySelectorAll('.pg-bubble').forEach(b => b.remove());
    document.querySelectorAll('.pg-mic.talking').forEach(b => { b.classList.remove('talking'); });
    el.classList.add('talking');
    el.innerHTML = dexSVG(m, { level: api.lv(id), mood: Math.random() < 0.5 ? 'joy' : 'wow' });
    const bub = document.createElement('div');
    bub.className = 'pg-bubble';
    bub.innerHTML = `<b>${m.nick}:</b> ${said}`;
    document.getElementById('pgDish').after(bub);
    buzz(15);
    x(api).pets += 1; api.save();
    setTimeout(() => { if (el.isConnected) { el.classList.remove('talking'); el.innerHTML = dexSVG(m, { level: api.lv(id) }); } }, 2500);
  }

  // ---------- Who am I? ----------
  let q = null;
  function newQuestion(api) {
    const mine = api.owned();
    if (mine.length < 3) return null;
    const ans = rnd(mine), l = Math.max(1, api.lv(ans.id));
    const fi = Math.floor(Math.random() * l);
    const others = mine.filter(m => m.id !== ans.id).sort(() => Math.random() - 0.5).slice(0, 3);
    const choices = [ans, ...others].sort(() => Math.random() - 0.5);
    return { ans: ans.id, fact: ans.facts[fi], level: fi + 1, choices: choices.map(m => m.id), picked: null };
  }
  function quiz(api) {
    const s = x(api);
    if (s.quizDay !== today()) { s.quizDay = today(); s.quizPaid = 0; }
    if (api.owned().length < 3) return '<section class="card"><h2>Who am I?</h2><p class="small muted">Collect 3 microbes to play. One of them describes itself and you guess which.</p></section>';
    if (!q) q = newQuestion(api);
    const left = QUIZ_REWARDS_PER_DAY - s.quizPaid;
    const done = !!q.picked, right = q.picked === q.ans;
    return `<section class="card"><h2>Who am I?</h2>
      <p class="small muted" style="margin:0 0 10px">One of your microbes said this (a Lv ${q.level} fact). Which one? ${left > 0 ? `Right answers earn ${QUIZ_AGAR} agar, ${left} more today.` : 'No more agar today, but play as long as you like.'}</p>
      <blockquote class="wq-fact">\u201c${q.fact}\u201d</blockquote>
      <div class="wq-choices">${q.choices.map(id => {
        const m = DEX_BY_ID[id];
        const cls = done ? (id === q.ans ? 'right' : id === q.picked ? 'wrong' : 'dim') : '';
        return `<button class="wq-choice ${cls}" data-action="labGuess" data-v="${id}" ${done ? 'disabled' : ''}>${dexSVG(m, { level: api.lv(id), mood: done ? (id === q.ans ? 'joy' : id === q.picked ? 'sad' : 'sleepy') : 'happy' })}<span>${m.nick}</span></button>`;
      }).join('')}</div>
      ${done ? `<p class="wq-verdict ${right ? 'ok' : 'bad'}">${right ? `Yes, that\u2019s ${DEX_BY_ID[q.ans].nick}!${q.paid ? ` +${QUIZ_AGAR} agar` : ''}` : `It was ${DEX_BY_ID[q.ans].nick} (<i>${DEX_BY_ID[q.ans].name}</i>).`}</p>
        <button class="btn primary block" data-action="labNextQ" style="margin-top:10px">Next</button>` : ''}
      <p class="small muted" style="margin:12px 0 0">${s.quizRight}/${s.quizSeen} right so far.</p></section>`;
  }

  // ---------- Buddy on the question screen ----------
  let buddyMood = 'happy', moodTimer = null;
  function placeBuddy(api) {
    const b = DEX_BY_ID[api.st.buddy];
    const slot = document.querySelector('#app header.top > span:last-child');
    if (!b || !slot || state.view !== 'quiz') return;
    slot.outerHTML = `<span class="qb" id="quizBuddy" title="${b.nick}">${dexSVG(b, { level: api.lv(b.id), mood: buddyMood })}</span>`;
  }

  return [
    {
      id: 'playground', label: 'Playground',
      view: api => { setTimeout(() => { scatter(); if (!wander) wander = setInterval(scatter, 4000); }, 400); return playground(api); },
      actions: {
        labPoke: el => poke(BeeperLab.api, el.dataset.v),
        labBuddy: async el => { const api = BeeperLab.api; api.st.buddy = el.dataset.v; await api.save(); labCloseModal(); api.render(); toast(`${DEX_BY_ID[el.dataset.v].nick} is your quiz buddy now`); },
      },
      pageButton: (api, m) => api.st.buddy === m.id ? '<button class="btn" disabled>Quiz buddy</button>' : `<button class="btn" data-action="labBuddy" data-v="${m.id}">Make quiz buddy</button>`,
      afterRender: (api, v) => {
        if (v === 'quiz') placeBuddy(api);
        if (v !== 'lab' && wander) { clearInterval(wander); wander = null; }
      },
      onAnswer: (api, info) => {
        buddyMood = info.ok ? 'joy' : 'sad';
        placeBuddy(api);
        const el = document.getElementById('quizBuddy');
        if (el) { el.classList.remove('hop', 'droop'); void el.offsetWidth; el.classList.add(info.ok ? 'hop' : 'droop'); }
        clearTimeout(moodTimer);
        moodTimer = setTimeout(() => { buddyMood = 'happy'; }, 4000);
      },
    },
    {
      id: 'whoami', label: 'Who am I?',
      view: api => quiz(api),
      actions: {
        labGuess: async el => {
          const api = BeeperLab.api, s = x(api);
          if (!q || q.picked) return;
          q.picked = el.dataset.v;
          s.quizSeen += 1;
          if (q.picked === q.ans) {
            s.quizRight += 1;
            if (s.quizPaid < QUIZ_REWARDS_PER_DAY) { s.quizPaid += 1; api.st.agar += QUIZ_AGAR; q.paid = true; }
            buzz(25);
          } else buzz([70, 50, 70]);
          await api.save(); api.render();
        },
        labNextQ: () => { q = newQuestion(BeeperLab.api); BeeperLab.api.render(); },
      },
    },
  ];
})();
