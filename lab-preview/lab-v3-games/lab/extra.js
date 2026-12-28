'use strict';
// Direction C payoff: three mini-games that use the microbes you own.
// Pharmacy rounds: pick the right treatment for one of your microbes.
// Case files: read a short case and name the culprit.
// Gram stain: sort your microbes by how they look on a gram stain.
// The first time you get each microbe right in Pharmacy rounds or Case files you earn 10 agar and a stamp
// on its page, so a bigger collection means more rewards. Repeats earn 1 agar.

window.LabExtras = (() => {
  // [correct answer, wrong 1, wrong 2, wrong 3, why]
  const RX = {
    goldie: ['For MSSA bacteremia in Goldie\u2019s family, which drug?', 'Cefazolin', 'Aztreonam', 'Metronidazole', 'Fluconazole', 'Cefazolin or cloxacillin for methicillin-susceptible S. aureus. MRSA needs vancomycin.'],
    epi: ['Epi is growing on a central line. Which drug?', 'Vancomycin', 'Aztreonam', 'Metronidazole', 'Oseltamivir', 'Most S. epidermidis are methicillin-resistant, so vancomycin. Taking out the line often matters most.'],
    cole: ['Cole is causing a simple bladder infection. Which drug?', 'Nitrofurantoin', 'Vancomycin', 'Metronidazole', 'Fluconazole', 'Nitrofurantoin is a first-line choice for uncomplicated cystitis. Vancomycin has no gram-negative activity.'],
    lancey: ['Lancey has caused pneumonia in a healthy outpatient. Which drug?', 'Amoxicillin', 'Aztreonam', 'Metronidazole', 'Fluconazole', 'High-dose amoxicillin for a healthy outpatient. Pneumococcal meningitis needs ceftriaxone plus vancomycin.'],
    chainy: ['Chainy has caused strep throat. Which drug?', 'Penicillin V', 'Aztreonam', 'Metronidazole', 'Fluconazole', 'Group A strep has never become resistant to penicillin, so penicillin V (or amoxicillin) for 10 days.'],
    fae: ['Fae has caused a UTI. Which drug?', 'Ampicillin', 'Ceftriaxone', 'Aztreonam', 'Metronidazole', 'Most E. faecalis are ampicillin-susceptible. Enterococci are naturally resistant to all cephalosporins.'],
    bud: ['Bud is in the blood (candidemia). Which drug to start?', 'Caspofungin (an echinocandin)', 'Vancomycin', 'Metronidazole', 'Amoxicillin', 'Start an echinocandin for candidemia, then step down to fluconazole if the isolate is susceptible.'],
    spike: ['Spike has put a patient in hospital. Which drug?', 'Oseltamivir', 'Acyclovir', 'Amoxicillin', 'Fluconazole', 'Oseltamivir for anyone admitted with influenza. Acyclovir works on herpesviruses, not flu.'],
    hemi: ['Hemi makes beta-lactamase. Which oral drug still works?', 'Amoxicillin-clavulanate', 'Vancomycin', 'Metronidazole', 'Fluconazole', 'Clavulanate blocks the beta-lactamase that many H. influenzae make.'],
    mucy: ['Mucy (not ESBL) has caused pneumonia. Which drug?', 'Ceftriaxone', 'Ampicillin', 'Vancomycin', 'Metronidazole', 'Klebsiella is naturally resistant to ampicillin. ESBL strains need a carbapenem.'],
    pyo: ['Pyo is in a ventilated patient\u2019s lungs. Which drug covers it?', 'Piperacillin-tazobactam', 'Ceftriaxone', 'Cefazolin', 'Amoxicillin', 'Anti-pseudomonal choices include piperacillin-tazobactam, cefepime, ceftazidime, meropenem and ciprofloxacin. Ceftriaxone doesn\u2019t cover it.'],
    spore: ['Spore is causing colitis. Which drug?', 'Oral vancomycin', 'IV vancomycin', 'Ceftriaxone', 'Clindamycin', 'Oral vancomycin or fidaxomicin. IV vancomycin doesn\u2019t reach the colon, and clindamycin is a classic trigger.'],
    corky: ['Corky has caused an ulcer. Which treatment?', 'Bismuth quadruple therapy', 'Amoxicillin alone', 'Vancomycin', 'Fluconazole', 'A PPI, bismuth, metronidazole and tetracycline for 14 days. One antibiotic alone fails.'],
    chilly: ['Chilly has caused meningitis. Which drug must be on board?', 'Ampicillin', 'Ceftriaxone', 'Aztreonam', 'Fluconazole', 'Listeria is naturally resistant to cephalosporins, so ampicillin is added for meningitis in older adults, pregnancy and the immunocompromised.'],
    leafy: ['Leafy is causing diarrhea. Which drug?', 'Metronidazole', 'Amoxicillin', 'Fluconazole', 'Vancomycin', 'Metronidazole or tinidazole treats giardiasis.'],
    bean: ['Bean has caused meningitis. Which drug?', 'Ceftriaxone', 'Vancomycin', 'Metronidazole', 'Fluconazole', 'Ceftriaxone. Close contacts also need prophylaxis.'],
    fuzz: ['Fuzz has invaded a neutropenic patient\u2019s lungs. Which drug?', 'Voriconazole', 'Fluconazole', 'Vancomycin', 'Oseltamivir', 'Voriconazole (or isavuconazole). Fluconazole does nothing against moulds.'],
    halo: ['Halo has caused meningitis. Which induction treatment?', 'Amphotericin B plus flucytosine', 'Caspofungin', 'Vancomycin', 'Acyclovir', 'Amphotericin plus flucytosine first, then fluconazole. Echinocandins don\u2019t work on Cryptococcus.'],
    wobbly: ['Wobbly has caused walking pneumonia. Which drug?', 'Azithromycin', 'Amoxicillin', 'Cefazolin', 'Vancomycin', 'Mycoplasma has no cell wall, so beta-lactams can\u2019t touch it. Azithromycin or doxycycline.'],
    pox: ['Pox has come back as shingles. Which drug?', 'Valacyclovir', 'Oseltamivir', 'Amoxicillin', 'Fluconazole', 'Valacyclovir, best started within 72 hours of the rash.'],
    tower: ['Tower has caused pneumonia. Which drug?', 'Azithromycin', 'Ceftriaxone', 'Amoxicillin', 'Vancomycin', 'Azithromycin or levofloxacin. Legionella lives inside cells, where beta-lactams don\u2019t work.'],
    cordy: ['Cordy is drug-susceptible. Which treatment?', 'Rifampin, isoniazid, pyrazinamide and ethambutol', 'Azithromycin alone', 'Vancomycin', 'Amoxicillin', 'Four drugs for 2 months, then rifampin and isoniazid for 4 more.'],
    twirl: ['Twirl has caused early syphilis. Which drug?', 'Benzathine penicillin G', 'Vancomycin', 'Fluconazole', 'Metronidazole', 'One intramuscular dose of benzathine penicillin G for early syphilis. Neurosyphilis needs IV penicillin G.'],
    ticky: ['Ticky has caused a bull\u2019s-eye rash. Which drug?', 'Doxycycline', 'Vancomycin', 'Fluconazole', 'Metronidazole', 'Doxycycline for early Lyme disease. Amoxicillin and cefuroxime also work.'],
    ringo: ['Ringo has caused severe malaria. Which drug?', 'IV artesunate', 'Vancomycin', 'Fluconazole', 'Oseltamivir', 'IV artesunate for severe falciparum malaria.'],
    comma: ['Comma has caused cholera. What saves the most lives?', 'Oral rehydration solution', 'Vancomycin', 'Fluconazole', 'Oseltamivir', 'Replacing fluid and salts. Antibiotics like doxycycline only shorten the illness.'],
    kitty: ['Kitty has caused brain lesions in advanced HIV. Which treatment?', 'Pyrimethamine, sulfadiazine and leucovorin', 'Vancomycin', 'Fluconazole', 'Acyclovir', 'Pyrimethamine plus sulfadiazine, with leucovorin to protect the bone marrow. TMP-SMX is an alternative.'],
    retro: ['Retro has just been diagnosed. Which treatment?', 'Three-drug antiretroviral therapy', 'Acyclovir', 'Oseltamivir', 'Fluconazole', 'Usually an integrase inhibitor plus two NRTIs, started as soon as possible.'],
    bubo: ['Bubo has caused plague. Which drug?', 'Gentamicin', 'Vancomycin', 'Fluconazole', 'Metronidazole', 'Gentamicin or streptomycin. Ciprofloxacin, levofloxacin and doxycycline also work.'],
    bullet: ['A bat flew into someone\u2019s bedroom while they slept. What stops Bullet?', 'Wound care, rabies vaccine and rabies immune globulin', 'Acyclovir', 'Oseltamivir', 'Fluconazole', 'Post-exposure prophylaxis before symptoms works. Once symptoms start, rabies is almost always fatal.'],
    boxcar: ['Boxcar has caused a skin ulcer. Which drug?', 'Ciprofloxacin', 'Fluconazole', 'Metronidazole', 'Oseltamivir', 'Ciprofloxacin or doxycycline for cutaneous anthrax.'],
  };
  const CASES = {
    goldie: 'A 45-year-old who injects drugs has fever and a new heart murmur. Blood cultures grow gram-positive cocci in clusters.',
    epi: 'A patient with a central line has fever. Blood cultures from the line grow coagulase-negative gram-positive cocci in clusters.',
    cole: 'A 25-year-old woman has burning when she pees and needs to go often. Urine grows a lactose-fermenting gram-negative rod.',
    lancey: 'A 70-year-old has fever, cough and rusty sputum. The sputum gram stain shows lancet-shaped gram-positive diplococci.',
    chainy: 'A 9-year-old has fever, a sore throat, tender swollen neck nodes and no cough. The rapid strep test is positive.',
    fae: 'An older man with a urinary catheter has a UTI. Urine grows gram-positive cocci in pairs that grow in bile and high salt.',
    bud: 'A patient getting TPN through a central line still has fever on broad antibiotics. Blood cultures grow budding yeast.',
    spike: 'In January, a teacher has sudden fever, muscle aches and a dry cough. Half the class is off sick with the same thing.',
    hemi: 'An adult with COPD has a flare with more purulent sputum. It grows tiny gram-negative coccobacilli that need factors X and V.',
    mucy: 'A man with alcohol use disorder has lobar pneumonia with thick \u201ccurrant jelly\u201d sputum. It grows a very mucoid gram-negative rod.',
    pyo: 'A patient with large burns has a wound infection with blue-green pus and a grape-like smell.',
    spore: 'Five days after starting clindamycin, a patient in hospital has watery diarrhea many times a day. The stool toxin test is positive.',
    corky: 'A 50-year-old has burning upper belly pain. Endoscopy shows a duodenal ulcer, and the urea breath test is positive.',
    chilly: 'A pregnant woman who ate soft unpasteurized cheese has fever and aches. Blood cultures grow a gram-positive rod with tumbling motility.',
    leafy: 'After drinking stream water on a camping trip, a hiker has weeks of greasy, foul-smelling diarrhea and bloating.',
    bean: 'A university student living in residence has fever, a stiff neck and a spreading purple rash that doesn\u2019t blanch.',
    fuzz: 'A patient with leukemia and weeks of neutropenia has fever and a lung nodule with a halo sign on CT.',
    halo: 'A person with advanced HIV has had headaches for weeks. The CSF opening pressure is high, and India ink shows encapsulated yeast.',
    wobbly: 'A healthy college student has had a dry cough for weeks but keeps going to class. The chest X-ray looks worse than the student does.',
    pox: 'A 72-year-old has burning pain, then a band of blisters on one side of the chest that stops at the midline.',
    tower: 'After a hotel stay with a big hot tub, a smoker has pneumonia, diarrhea and a low sodium. The urine antigen test is positive.',
    cordy: 'A man who recently arrived from a country with a lot of TB has months of cough, night sweats and weight loss. The X-ray shows an upper lobe cavity.',
    twirl: 'A patient had a painless, firm genital ulcer that healed on its own. Weeks later they have a rash on the palms and soles.',
    ticky: 'After hiking in eastern Ontario in June, someone has a red rash that keeps growing, with a clear centre, plus fever and tiredness.',
    ringo: 'A traveller back from sub-Saharan Africa has high fever and confusion. The blood smear shows many ring forms inside red cells.',
    comma: 'After a flood in a town without clean water, many people have huge amounts of \u201crice-water\u201d diarrhea and get dehydrated within hours.',
    kitty: 'A person with advanced HIV has a headache and weakness on one side. CT shows several ring-enhancing brain lesions. They have cats.',
    retro: 'Three weeks after condomless sex, a 30-year-old has fever, sore throat, a rash and swollen nodes. A 4th-generation antigen/antibody test is positive.',
    bubo: 'After handling a dead prairie dog in New Mexico, someone has high fever and a very painful swollen lymph node in the groin.',
    bullet: 'Weeks after a bat got into their bedroom, someone has agitation, fear of water and trouble swallowing.',
    boxcar: 'A worker who handles imported animal hides has a painless skin ulcer with a black scab and a lot of swelling around it.',
  };
  // Gram stain bins and the reason shown after each answer.
  const GRAM = {
    goldie: ['pos', 'Gram-positive cocci in clusters.'], epi: ['pos', 'Gram-positive cocci in clusters.'], lancey: ['pos', 'Gram-positive diplococci, lancet-shaped.'],
    chainy: ['pos', 'Gram-positive cocci in chains.'], fae: ['pos', 'Gram-positive cocci in pairs and short chains.'], spore: ['pos', 'A gram-positive rod that makes spores.'],
    chilly: ['pos', 'A small gram-positive rod.'], boxcar: ['pos', 'Big gram-positive rods in chains, like boxcars.'],
    cole: ['neg', 'A gram-negative rod.'], hemi: ['neg', 'A tiny gram-negative coccobacillus.'], mucy: ['neg', 'A gram-negative rod with a thick capsule.'],
    pyo: ['neg', 'A gram-negative rod.'], corky: ['neg', 'A curved gram-negative rod.'], bean: ['neg', 'Gram-negative diplococci, shaped like kidney beans.'],
    tower: ['neg', 'A gram-negative rod that stains only faintly.'], comma: ['neg', 'A comma-shaped gram-negative rod.'], bubo: ['neg', 'A gram-negative rod that can stain like a safety pin.'],
    bud: ['fungus', 'A budding yeast. Yeasts look purple on a gram stain, but they\u2019re fungi, not bacteria.'], fuzz: ['fungus', 'A mould with branching hyphae.'], halo: ['fungus', 'A yeast with a thick capsule.'],
    spike: ['other', 'A virus: far too small to see, with no cell wall to stain.'], pox: ['other', 'A virus: too small to see on a gram stain.'],
    retro: ['other', 'A virus: too small to see on a gram stain.'], bullet: ['other', 'A virus: too small to see on a gram stain.'],
    leafy: ['other', 'A parasite: found on stool tests, not gram stains.'], ringo: ['other', 'A parasite: found on a blood smear.'],
    kitty: ['other', 'A parasite: found by serology or biopsy, not gram stains.'], wobbly: ['other', 'No cell wall at all, so it doesn\u2019t gram stain.'],
    cordy: ['other', 'A waxy cell wall: it needs an acid-fast stain instead.'], twirl: ['other', 'A spirochete too thin to see on a gram stain.'],
    ticky: ['other', 'A spirochete too thin to see on a gram stain.'],
  };
  const BINS = [['pos', 'Gram-positive (purple)'], ['neg', 'Gram-negative (pink)'], ['fungus', 'Fungus'], ['other', 'Something else']];
  const FIRST = 10, REPEAT = 1, MIN_OWNED = 4;
  const x = api => { const s = api.st; s.x.g = s.x.g || { rx: {}, cases: {}, gramBest: 0, gramRounds: 0 }; return s.x.g; };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickFresh = (api, done) => { const own = api.owned(); const fresh = own.filter(m => !done[m.id]); return shuffle(fresh.length ? fresh : own)[0]; };
  const art = (api, m, mood = 'happy') => `<span class="gm-mic">${dexSVG(m, { level: api.lv(m.id), mood })}</span>`;
  const label = m => `<b>${m.nick}</b> <span class="small">${m.name}</span>`;
  let shown = false; // the first screen of a game fades in; later screens replace it without a flash
  const show = html => { labModal(html, shown ? 'pl-modal gm-still' : 'pl-modal'); shown = true; };
  const reward = async (api, done, id) => { const first = !done[id]; done[id] = true; api.st.agar += first ? FIRST : REPEAT; await api.save(); return first ? FIRST : REPEAT; };

  function view(api) {
    const s = x(api), n = api.owned().length;
    const card = (key, title, blurb, stat, need) => `<div class="gm-card"><div class="gm-head"><b>${title}</b><span class="small muted">${stat}</span></div>
      <p class="small" style="margin:4px 0 8px">${blurb}</p>
      <button class="btn ${n >= need ? 'primary' : ''} block" data-action="labGame" data-v="${key}" ${n >= need ? '' : 'disabled'}>${n >= need ? 'Play' : `Find ${need - n} more microbe${need - n > 1 ? 's' : ''} to play`}</button></div>`;
    return `<section class="card"><h2>Lab games</h2>
      <p class="small muted" style="margin:0">Each game uses the microbes you own. The first time you get a microbe right in Pharmacy rounds or Case files, you earn ${FIRST} agar and a stamp on its page. After that it\u2019s ${REPEAT} agar.</p>
      ${card('rx', 'Pharmacy rounds', 'One of your microbes is making someone sick. Pick the treatment.', `${Object.keys(s.rx).length}/31 treated`, 1)}
      ${card('case', 'Case files', 'Read a short case and name the culprit.', `${Object.keys(s.cases).length}/31 solved`, MIN_OWNED)}
      ${card('gram', 'Gram stain', 'Sort 8 of your microbes by how they stain. 1 agar each, +5 for a perfect round.', s.gramRounds ? `best ${s.gramBest}/8` : 'not played', MIN_OWNED)}
    </section>`;
  }

  // Pharmacy rounds
  let cur = null;
  function rxModal(api, answered) {
    const m = cur.m, q = RX[m.id];
    const opts = cur.opts.map((o, i) => {
      const cls = answered == null ? '' : o === q[1] ? 'right' : i === answered ? 'wrong' : 'dim';
      return `<button class="gm-opt ${cls}" data-action="labRxPick" data-v="${i}" ${answered == null ? '' : 'disabled'}>${o}</button>`;
    }).join('');
    const after = answered == null ? '' : `<p class="gm-why">${cur.opts[answered] === q[1] ? `Right! +${cur.got} agar${cur.got === FIRST ? ' and a Treated stamp' : ''}.` : `Not quite. It\u2019s ${q[1]}.`} ${q[5]}</p>`;
    show(`<div class="mic-detail" style="text-align:left"><div class="gm-top">${art(api, m, answered == null ? 'sad' : cur.opts[answered] === q[1] ? 'joy' : 'sleepy')}<div>${label(m)}<p class="small" style="margin:4px 0 0">${q[0]}</p></div></div>
      <div class="gm-opts">${opts}</div>${after}</div>
      <div class="btn-row" style="margin-top:14px">${answered == null ? '' : '<button class="btn" data-action="labGame" data-v="rx">Next patient</button>'}<button class="btn ghost" data-action="labGameDone">Done</button></div>`);
  }
  // Case files
  function caseModal(api, answered) {
    const m = cur.m;
    const opts = cur.opts.map((o, i) => {
      const cls = answered == null ? '' : o.id === m.id ? 'right' : i === answered ? 'wrong' : 'dim';
      return `<button class="gm-pick ${cls}" data-action="labCasePick" data-v="${i}" ${answered == null ? '' : 'disabled'}>${api.owned().includes(o) ? art(api, o) : `<span class="gm-mic">${dexSVG(o, { silhouette: true })}</span>`}<span class="small"><b>${o.nick}</b><br>${o.name}</span></button>`;
    }).join('');
    const ok = answered != null && cur.opts[answered].id === m.id;
    const after = answered == null ? '' : `<p class="gm-why">${ok ? `Case closed! +${cur.got} agar${cur.got === FIRST ? ' and a Case solved stamp' : ''}.` : `Not quite. It was ${m.nick}, ${m.name}.`}</p>`;
    show(`<div class="mic-detail" style="text-align:left"><div class="mic-nick">Case file</div><p style="margin:6px 0 10px">${CASES[m.id]}</p>
      <div class="gm-picks">${opts}</div>${after}</div>
      <div class="btn-row" style="margin-top:14px">${answered == null ? '' : '<button class="btn" data-action="labGame" data-v="case">Next case</button>'}<button class="btn ghost" data-action="labGameDone">Done</button></div>`);
  }
  // Gram stain
  function gramModal(api, answered) {
    const g = cur, m = g.list[g.i];
    if (!m) {
      const perfect = g.score === g.list.length;
      show(`<div class="mic-detail"><div class="mic-nick">${perfect ? 'Perfect stain!' : 'Round done'}</div><p>${g.score}/${g.list.length} right. +${g.got} agar.</p>
        <div class="gm-row">${g.list.map((mm, i) => `<span class="gm-mini ${g.marks[i] ? 'right' : 'wrong'}">${dexSVG(mm, { level: api.lv(mm.id), mood: g.marks[i] ? 'joy' : 'sad' })}</span>`).join('')}</div></div>
        <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labGame" data-v="gram">Play again</button><button class="btn ghost" data-action="labGameDone">Done</button></div>`);
      if (perfect) labBurst(document.querySelector('#labModal .gm-row'), '#C792EA');
      return;
    }
    const [bin, why] = GRAM[m.id];
    const btns = BINS.map(([k, l]) => {
      const cls = answered == null ? '' : k === bin ? 'right' : k === answered ? 'wrong' : 'dim';
      return `<button class="gm-opt gm-${k} ${cls}" data-action="labGramPick" data-v="${k}" ${answered == null ? '' : 'disabled'}>${l}</button>`;
    }).join('');
    show(`<div class="mic-detail"><p class="small" style="margin:0">Slide ${g.i + 1} of ${g.list.length} \u00b7 ${g.score} right</p>
      <div class="gm-slide">${art(api, m, answered == null ? 'happy' : answered === bin ? 'joy' : 'wow')}</div><div>${label(m)}</div>
      <div class="gm-opts two">${btns}</div>${answered == null ? '' : `<p class="gm-why">${answered === bin ? 'Right!' : 'Not quite.'} ${why}</p>`}</div>
      <div class="btn-row" style="margin-top:14px">${answered == null ? '' : `<button class="btn" data-action="labGramNext">${g.i + 1 < g.list.length ? 'Next slide' : 'See results'}</button>`}<button class="btn ghost" data-action="labGameDone">Done</button></div>`);
  }

  return [{
    id: 'games', label: 'Games',
    view,
    pageExtra: (api, m) => {
      const s = x(api), st = [s.rx[m.id] && 'Treated \u2713', s.cases[m.id] && 'Case solved \u2713'].filter(Boolean);
      return `<div class="gm-page small">${st.length ? st.join(' \u00b7 ') : 'Play Pharmacy rounds and Case files to earn stamps for this microbe.'}</div>`;
    },
    actions: {
      labGame: el => {
        if (!document.getElementById('labModal')) shown = false;
        const api = BeeperLab.api, s = x(api), k = el.dataset.v;
        if (k === 'rx') { const m = pickFresh(api, s.rx); const q = RX[m.id]; cur = { m, opts: shuffle(q.slice(1, 5)) }; rxModal(api); }
        if (k === 'case') {
          const m = pickFresh(api, s.cases), own = shuffle(api.owned().filter(o => o.id !== m.id));
          const others = own.slice(0, 3);
          cur = { m, opts: shuffle([m, ...others]) }; caseModal(api);
        }
        if (k === 'gram') { cur = { list: shuffle(api.owned()).slice(0, 8), i: 0, score: 0, marks: [], got: 0 }; gramModal(api); }
      },
      labRxPick: async el => { const api = BeeperLab.api, i = +el.dataset.v; cur.got = cur.opts[i] === RX[cur.m.id][1] ? await reward(api, x(api).rx, cur.m.id) : 0; rxModal(api, i); },
      labCasePick: async el => { const api = BeeperLab.api, i = +el.dataset.v; cur.got = cur.opts[i].id === cur.m.id ? await reward(api, x(api).cases, cur.m.id) : 0; caseModal(api, i); },
      labGramPick: el => { const api = BeeperLab.api, k = el.dataset.v, ok = k === GRAM[cur.list[cur.i].id][0]; cur.marks.push(ok); if (ok) cur.score += 1; gramModal(api, k); },
      labGramNext: async () => {
        const api = BeeperLab.api; cur.i += 1;
        if (cur.i >= cur.list.length) {
          const s = x(api); cur.got = cur.score + (cur.score === cur.list.length ? 5 : 0);
          api.st.agar += cur.got; s.gramRounds += 1; s.gramBest = Math.max(s.gramBest, cur.score); await api.save();
        }
        gramModal(api);
      },
      labGameDone: () => { labCloseModal(); BeeperLab.api.render(); },
    },
  }];
})();
