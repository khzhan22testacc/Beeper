'use strict';
// Direction B payoff: a body map. Pick a microbe, then tap where in the body it lives.
// Each right home earns 3 agar once. A microbe settled in all its homes gets a free copy (toward its next level).
// Wrong guesses cost nothing and show a hint.

window.LabExtras = (() => {
  const HOME_AGAR = 3;
  const SITES = { // x, y in the 200 x 300 body drawing
    brain: [100, 30], airway: [100, 70], lungs: [76, 112], blood: [124, 114],
    stomach: [116, 154], gut: [92, 186], bladder: [100, 224], skin: [164, 168],
  };
  let selected = '', lastMsg = '';
  const x = api => { const s = api.st; s.x.bm = s.x.bm || { homes: {}, settled: [] }; return s.x.bm; };
  const homesOf = (api, id) => x(api).homes[id] || [];
  const totalHomes = api => api.owned().reduce((t, m) => t + m.habitats.length, 0);
  const foundHomes = api => api.owned().reduce((t, m) => t + homesOf(api, m.id).length, 0);

  function bodySVG(api) {
    const residents = site => api.owned().filter(m => homesOf(api, m.id).includes(site));
    const known = site => api.owned().filter(m => m.habitats.includes(site));
    const spots = Object.entries(SITES).map(([k, [cx, cy]]) => {
      const res = residents(k), full = known(k).length && res.length === known(k).length;
      const mini = res.slice(0, 4).map((m, i) => { const a = -Math.PI / 2 + i * (Math.PI / 2), r = 17; return `<g transform="translate(${cx + Math.cos(a) * r - 9} ${cy + Math.sin(a) * r - 9}) scale(.15)">${dexSVG(m, { level: api.lv(m.id) }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`; }).join('');
      return `<g class="bm-site ${full ? 'full' : ''} ${selected ? 'armed' : ''}" data-action="labSite" data-v="${k}" role="button" aria-label="${HABITATS[k]}, ${res.length} living here">
        <circle cx="${cx}" cy="${cy}" r="15" class="bm-ring"/>${mini}${res.length > 4 ? `<text x="${cx + 16}" y="${cy + 20}" class="bm-more">+${res.length - 4}</text>` : ''}</g>`;
    }).join('');
    return `<svg class="bm-body" viewBox="0 0 200 300" role="img" aria-label="Body map">
      <g class="bm-skin">
        <rect x="26" y="96" width="30" height="96" rx="15" transform="rotate(14 41 96)"/><rect x="144" y="96" width="30" height="96" rx="15" transform="rotate(-14 159 96)"/>
        <rect x="64" y="226" width="32" height="66" rx="16"/><rect x="104" y="226" width="32" height="66" rx="16"/>
        <rect x="52" y="84" width="96" height="160" rx="40"/><circle cx="100" cy="42" r="34"/>
      </g>
      <path d="M80 30 q 6 -14 20 -12 q 14 -2 20 12 q 4 12 -6 16 q -14 6 -28 0 q -10 -4 -6 -16 z" fill="#F4B8C4" opacity=".7"/>
      <path d="M94 74 h 12 v 18 h -12 z" fill="#F4C6B8" opacity=".8"/>
      <ellipse cx="78" cy="114" rx="17" ry="26" fill="#F6A5A5" opacity=".55"/><ellipse cx="122" cy="114" rx="17" ry="26" fill="#F6A5A5" opacity=".55"/>
      <path d="M118 108 c -6 -8 -16 0 -10 8 l 10 10 l 10 -10 c 6 -8 -4 -16 -10 -8 z" fill="#E05C6B" opacity=".75"/>
      <path d="M106 146 c 18 -8 28 6 20 16 c -6 8 -20 6 -22 -2 z" fill="#F0B47A" opacity=".7"/>
      <path d="M74 176 q 10 -8 20 0 t 20 0 t 12 6 q -6 10 -18 6 t -20 4 t -14 -16 z" fill="#E8C0A0" opacity=".8"/>
      <ellipse cx="100" cy="224" rx="12" ry="9" fill="#F2D27A" opacity=".7"/>
      ${spots}
    </svg>`;
  }
  function view(api) {
    const mine = api.owned();
    if (!mine.length) return '<section class="card"><h2>Body map</h2><p class="small muted">Open a plate first, then help your microbes find where they live.</p></section>';
    const sel = DEX_BY_ID[selected];
    return `<section class="card"><h2>Body map <span class="small muted" style="font-weight:400">\u00b7 ${foundHomes(api)}/${totalHomes(api)} homes found</span></h2>
      <p class="bm-prompt">${sel ? `Where does <b>${sel.nick}</b> live? Tap a body site.` : 'Pick a microbe below, then tap where it lives. Tap a site on its own to see who lives there.'}</p>
      ${lastMsg ? `<p class="bm-msg">${lastMsg}</p>` : ''}
      <div class="bm-wrap">${bodySVG(api)}</div>
      <div class="bm-tray">${mine.map(m => {
        const h = homesOf(api, m.id).length, all = h === m.habitats.length;
        return `<button class="bm-pick ${selected === m.id ? 'on' : ''} ${all ? 'done' : ''}" data-action="labPickMic" data-v="${m.id}">${dexSVG(m, { level: api.lv(m.id), mood: selected === m.id ? 'wow' : all ? 'joy' : 'happy' })}<span>${m.nick}</span><span class="small muted">${h}/${m.habitats.length}</span></button>`;
      }).join('')}</div>
      <p class="small muted" style="margin:10px 0 0">Each right home earns ${HOME_AGAR} agar. When a microbe has found all its homes it settles in and gives you a free copy toward its next level.</p></section>`;
  }
  async function placeAt(api, site) {
    const m = DEX_BY_ID[selected], s = x(api);
    if (!m) return siteInfo(api, site);
    const homes = s.homes[m.id] = s.homes[m.id] || [];
    if (homes.includes(site)) { lastMsg = `${m.nick} already lives in the ${HABITATS[site].toLowerCase()}.`; return api.render(); }
    if (!m.habitats.includes(site)) {
      const l = Math.max(1, api.lv(m.id));
      lastMsg = `Not usually the ${HABITATS[site].toLowerCase()}. Hint from ${m.nick}: \u201c${m.facts[Math.floor(Math.random() * l)]}\u201d`;
      buzz([60, 40, 60]);
      return api.render();
    }
    homes.push(site);
    api.st.agar += HOME_AGAR;
    lastMsg = `Yes! ${m.nick} lives in the ${HABITATS[site].toLowerCase()}. +${HOME_AGAR} agar.`;
    buzz(25);
    if (homes.length === m.habitats.length && !s.settled.includes(m.id)) {
      s.settled.push(m.id);
      const res = api.grant(m);
      lastMsg += ` ${m.nick} found all its homes and settled in: free copy${res.after > res.before ? `, now Lv ${res.after}!` : '.'}`;
      selected = '';
    }
    await api.save();
    api.render();
  }
  function siteInfo(api, site) {
    const live = api.owned().filter(m => homesOf(api, m.id).includes(site));
    const unknown = DEX.filter(m => m.habitats.includes(site) && !api.st.copies[m.id]).length;
    labModal(`<div class="mic-detail"><div class="mic-nick">${HABITATS[site]}</div>
      <p class="small muted">${live.length ? `${live.length} of your microbes live${live.length === 1 ? "s" : ""} here.` : 'Nobody has moved in yet.'}${unknown ? ` ${unknown} microbe${unknown === 1 ? '' : 's'} you haven\u2019t found yet live${unknown === 1 ? 's' : ''} here too.` : ''}</p>
      <div class="bm-res">${live.map(m => `<button class="bm-pick" data-action="labShow" data-v="${m.id}">${dexSVG(m, { level: api.lv(m.id), mood: 'joy' })}<span>${m.nick}</span></button>`).join('')}</div></div>
      <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labClose">Close</button></div>`, 'pl-modal');
  }

  return [{
    id: 'bodymap', label: 'Body map',
    view,
    actions: {
      labPickMic: el => { selected = selected === el.dataset.v ? '' : el.dataset.v; lastMsg = ''; BeeperLab.api.render(); },
      labSite: el => placeAt(BeeperLab.api, el.dataset.v),
      labGoHome: el => { selected = el.dataset.v; lastMsg = ''; labCloseModal(); BeeperLab.actions.labTab({ dataset: { v: 'bodymap' } }); },
    },
    pageButton: (api, m) => {
      const h = homesOf(api, m.id);
      return h.length === m.habitats.length ? `<button class="btn" disabled>Settled in ${h.length}/${m.habitats.length}</button>` : `<button class="btn" data-action="labGoHome" data-v="${m.id}">Find its homes ${h.length}/${m.habitats.length}</button>`;
    },
  }];
})();
