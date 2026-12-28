'use strict';
// Direction D payoff: missions. A new mission appears every 2 hours and stays for 12 hours (up to 6 open); a microbe sent out is away for 3 hours.
// Each mission lists 3 to 5 criteria drawn from one microbe's traits (gram stain, shape, site, weak spot in
// the host, source, an antibiotic the patient is already on), chosen so that one microbe fits them all, or
// at most 3 close cousins that share every trait. Send one of yours: the better it fits, the more agar it brings back.

window.LabExtras = (() => {
  const H = 3600e3, SPAWN_EVERY = 2 * H, LIFE = 12 * H, AWAY = 3 * H, MAX_OPEN = 6; // Kevin, Dec 28: every 2 h, away 3 h, expire after 12 h
  // Traits. g: gram stain, k: kind, sh: shape, site, host, src, rx: amoxicillin, ceftriaxone, vancomycin,
  // metronidazole, fluconazole, each R (it survives the drug), S (the drug treats it) or ? (it depends).
  const T = {
    goldie: ['pos', 'bac', 'cocci', 'skin blood heart bone lung', '', 'food', 'R?SRR'],
    epi: ['pos', 'bac', 'cocci', 'blood heart bone', '', 'hospital contam', 'RRSRR'],
    cole: ['neg', 'bac', 'rods', 'urine gut blood', '', 'food', '?SRRR'],
    lancey: ['pos', 'bac', 'cocci', 'lung cns blood', 'asplenia', 'air', 'SSSRR'],
    chainy: ['pos', 'bac', 'cocci', 'skin blood throat', '', 'air', 'SSSRR'],
    fae: ['pos', 'bac', 'cocci', 'urine heart blood gut', '', 'hospital', 'SRSRR'],
    bud: ['', 'fun', 'yeast', 'blood genital', 'neutro', '', 'RRRRS'],
    spike: ['', 'vir', 'rna', 'lung', '', 'air animal', 'RRRRR'],
    hemi: ['neg', 'bac', 'coccobacilli', 'lung cns', 'asplenia', 'air', '?SRRR'],
    mucy: ['neg', 'bac', 'rods', 'lung urine liver blood', '', '', 'RSRRR'],
    pyo: ['neg', 'bac', 'rods', 'lung urine skin blood', 'neutro cf', 'water hospital', 'RRRRR'],
    spore: ['pos', 'bac', 'rods', 'gut', '', 'hospital', 'RR??R'],
    corky: ['neg', 'bac', 'curved', 'gut stomach', '', '', '??R?R'],
    chilly: ['pos', 'bac', 'rods', 'cns blood', 'tcell preg', 'food', 'SR?RR'],
    leafy: ['', 'par', 'protozoan', 'gut', '', 'water animal fecal', 'RRRSR'],
    bean: ['neg', 'bac', 'cocci', 'cns blood', 'asplenia', 'air', '?SRRR'],
    fuzz: ['', 'fun', 'mould', 'lung sinus', 'neutro', 'soil', 'RRRRR'],
    halo: ['', 'fun', 'yeast', 'cns lung', 'tcell', 'soil', 'RRRR?'],
    wobbly: ['', 'bac', 'nowall', 'lung', '', 'air', 'RRRRR'],
    pox: ['', 'vir', 'dna', 'skin', 'tcell', 'air', 'RRRRR'],
    tower: ['neg', 'bac', 'rods', 'lung', 'tcell', 'water', 'RRRRR'],
    cordy: ['', 'bac', 'acidfast', 'lung', 'tcell', 'air', 'RRRRR'],
    twirl: ['', 'bac', 'spiral', 'genital skin cns', '', 'sex', 'SSRRR'],
    ticky: ['', 'bac', 'spiral', 'skin heart bone cns', '', 'animal vector', 'SSRRR'],
    ringo: ['', 'par', 'protozoan', 'blood cns', '', 'vector', 'RRRRR'],
    comma: ['neg', 'bac', 'curved', 'gut', '', 'water food', '??RRR'],
    kitty: ['', 'par', 'protozoan', 'cns eye', 'tcell preg', 'animal food', 'RRRRR'],
    retro: ['', 'vir', 'rna', 'blood', '', 'sex blood', 'RRRRR'],
    bubo: ['neg', 'bac', 'rods', 'blood lung', '', 'animal vector', 'R?RRR'],
    bullet: ['', 'vir', 'rna', 'cns', '', 'animal bite', 'RRRRR'],
    boxcar: ['pos', 'bac', 'rods', 'skin lung', '', 'soil animal', '?RSRR'],
    mrsa: ['pos', 'bac', 'cocci', 'skin lung blood heart bone', '', 'hospital', 'RRSRR'],
    gbs: ['pos', 'bac', 'cocci', 'blood cns skin bone', '', '', 'SSSRR'],
    vre: ['pos', 'bac', 'cocci', 'urine blood gut', '', 'hospital', 'RRRRR'],
    perf: ['pos', 'bac', 'rods', 'skin gut', '', 'soil food', 'S??SR'],
    acne: ['pos', 'bac', 'rods', 'bone', '', 'contam', 'SSSRR'],
    noca: ['pos', 'bac', 'branch', 'lung cns skin', 'tcell', 'soil', 'R??RR'],
    prot: ['neg', 'bac', 'rods', 'urine stones', '', '', '?SRRR'],
    acin: ['neg', 'bac', 'coccobacilli', 'lung blood skin', '', 'hospital', 'RRRRR'],
    salm: ['neg', 'bac', 'rods', 'gut blood bone', '', 'food animal', '?SRRR'],
    campy: ['neg', 'bac', 'curved', 'gut', '', 'food animal', 'R?RRR'],
    gono: ['neg', 'bac', 'cocci', 'genital bone throat', '', 'sex', 'RSRRR'],
    pasty: ['neg', 'bac', 'coccobacilli', 'skin', '', 'animal bite', 'SSRRR'],
    vulni: ['neg', 'bac', 'curved', 'skin blood', '', 'water', '?SRRR'],
    lepto: ['', 'bac', 'spiral', 'blood liver', '', 'water animal', '?SRRR'],
    pcp: ['', 'fun', '', 'lung', 'tcell', '', 'RRRRR'],
    histo: ['', 'fun', 'dimorphic', 'lung', 'tcell', 'soil', 'RRRR?'],
    mucor: ['', 'fun', 'mould', 'sinus cns', 'neutro dka', 'soil', 'RRRRR'],
    cmv: ['', 'vir', 'dna', 'gut lung eye', 'tcell preg', '', 'RRRRR'],
    hsv: ['', 'vir', 'dna', 'skin cns eye', '', '', 'RRRRR'],
    strongy: ['', 'par', 'worm', 'gut lung', 'tcell', 'soil', 'RRRRR'],
  };
  if (typeof BIG_T !== 'undefined') Object.assign(T, BIG_T);
  if (T.capno) T.capno[5] = 'animal bite'; // a dog's mouth, not ours
  // Antibiotic panel (Kevin, Dec 28: more than metronidazole should show up). First 14 for bacteria, last 4 for fungi.
  // R = expected resistant, S = usually treated, ? = depends on the strain. Built from the EUCAST Expected Resistant
  // Phenotypes tables (v1.2, 2023) for intrinsic resistance, plus usual treatment for organisms EUCAST doesn't cover.
  const DRUGS = ['amoxicillin', 'cefazolin', 'ceftriaxone', 'piperacillin-tazobactam', 'meropenem', 'vancomycin', 'daptomycin', 'metronidazole',
    'ciprofloxacin', 'TMP-SMX', 'doxycycline', 'azithromycin', 'clindamycin', 'gentamicin', 'fluconazole', 'voriconazole', 'micafungin', 'amphotericin B'];
  const NB = 14;
  // Broadest spectrum first: meropenem, pip-tazo, ceftriaxone, cipro, TMP-SMX, doxy, amoxicillin, azithro, gentamicin,
  // cefazolin, clindamycin, vancomycin, daptomycin, metronidazole; for fungi amphotericin B, voriconazole, micafungin, fluconazole.
  const BROAD_B = [4, 3, 2, 8, 9, 10, 0, 11, 13, 1, 12, 5, 6, 7], BROAD_F = [17, 15, 16, 14];
  const RXD = {'goldie':'RS?SSSSR?SS???','mrsa':'RRRRRSSRRSSR??','epi':'RRRRRSSR??????','slug':'?S?SSSSR?SS???','ssap':'?S?SSSSRSSS???','lancey':'SSSSSSSR?????R','chainy':'SSSSSSSR?????R','gbs':'SSSSSSSR??R??R','sdys':'SSSSSSSR?????R','sang':'SSSSSSSR?????R','scon':'SSSSSSSR?????R','sint':'SSSSSSSR?????R','sgall':'SSSSSSSR?????R','sgor':'?SSSSSSR?????R','smit':'?S?SSSSR?????R','smut':'SSSSSSSR?????R','ssal':'SSSSSSSR?????R','ssan':'SSSSSSSR?????R','ssuis':'SSSSSSSR??RR?R','abio':'?S?SSSSR?????R','granuli':'?S?SSSSR?????R','gemella':'SSSSSSSR?????R','aero':'SSSSSSSR?R???R','fae':'SRRS?S?R?R?RR?','vre':'RRRRRR?RRR?RR?','egall':'SRRS???R?R?RR?','chilly':'SRR?S?RR?S??RS','boxcar':'?RR?SSSRSRS?S?','bcer':'RRRR?SSRS???SS','cdip':'S??SSSSR???S??','cjei':'RRRRRSSRRR?RRR','erysi':'S?SSSR?RSR??SR','lacto':'S??SSRSR?R??S?','noca':'???S?RRR?S?RR?','rhodo':'RR??SSSR???SR?','acne':'S?SSSSSR??S??R','actino':'S?SSSSSRR?S?SR','arcano':'???SSSSR?R?SS?','trophery':'??SSS??RRSS???','spore':'RRR??S??RR??RR','perf':'S??SSS?S????SR','csept':'S??SSS?S?????R','ctet':'S??SSS?S??S??R','cbot':'S??SSS?S?????R','pepto':'S??SSS?S?????R','fine':'S??SSS?S?????R','eggerth':'??R?SS?S?????R','cole':'??SSSRRR???RRS','mucy':'R?SSSRRR???RRS','salm':'?RSSSRRR????RR','salty':'RR?SSRRR????RR','citro':'RR?SSRRR???RRS','enterob':'RR?SSRRR???RRS','kaero':'RR?SSRRR???RRS','hafnia':'R??SSRRR???RRS','morga':'RR?SSRRR??RRRS','prot':'??SSSRRR??RRRS','pvulg':'RR?SSRRR??RRRS','provid':'RR?SSRRR??RRRR','serratia':'RR?SSRRR??RRRS','yent':'RRSSSRRR???RRS','bubo':'RR?SSRRRS?SRRS','kgran':'???SSRRR?SSSRS','pyo':'RRRSSRRR?RRRRS','acin':'RRRR?RRR??RRR?','steno':'RRRRRRRR?S?RRR','bcep':'RRR??RRR?S?RRR','bpseudo':'?R??SRRR?S?RRR','hemi':'??SSSRRR????RS','hpara':'??SSSRRR????RS','hduc':'R?SSSRRRS??SRS','morax':'R?SSSRRR???SRS','bean':'??SSSRRRS???R?','gono':'R?SSSRRRR???RS','comma':'??SSSRRRS?SSRS','vulni':'??SSSRRRS?S?RS','campy':'?RRSSRRR?R?SRS','corky':'S??SSRR???S?R?','pasty':'S?SSSRRRSSS?RS','capno':'??SSS?RR????SR','aggregat':'??SSSRRRS???RS','cardio':'??SSSRRRS???RS','eiken':'S?SSSRRR??S?RS','kking':'S?SSSRRR????RS','bpert':'RR?SSRRR?S?SR?','bbron':'RR?SSRRR??S?RS','brucella':'RR?R?RRR?SSRRS','francis':'RRRRRRRRSRS?RS','tower':'RRRRRRRRS?SSRR','bbacil':'?R?SSRRR??SSR?','bhens':'?R?SSRRR??SSRS','bquin':'?R?SSRRR??SSRS','bfrag':'RRRSSRRSRR???R','prevo':'?R?SSRRSRR???R','porphy':'SR?SSRRSRR???R','fnec':'?R?SSRRSRR?R?R','fnuc':'?R?SSRRSRR?R?R','anapla':'RRRRRRRR?RSRRR','ehrli':'RRRRRRRR?RSRRR','rick':'RRRRRRRR?RS?RR','rtyph':'RRRRRRRR?RS?RR','coxiel':'RRRRRRRR??S?RR','cpneu':'RRRRRRRR?RSSRR','cpsit':'RRRRRRRR?RS?RR','ctrach':'?RRRRRRR??SSRR','wobbly':'RRRRRRRRSRS?RR','mgen':'RRRRRRRR?R??RR','mhom':'RRRRRRRRSRSRSR','urea':'RRRRRRRR?RSSRR','twirl':'SRS??RRRRRS??R','ticky':'SRS??RRRRRS??R','bmiya':'SRS??RRRRRS??R','lepto':'SRS??RRR?RSS??','cordy':'RRRRRRRR?RRRRR','mavium':'RRRRRRRR?RRSR?','mabsc':'RRRR?RRR?RR?R?','mkans':'RRRRRRRRS?RSRR','mmar':'RRRRRRRR?SSS?R','mlep':'RRRRRRRRSRS?RR','bud':'S?SS','cauris':'R?S?','cdub':'SSSS','cglab':'??SS','ckru':'RSS?','clus':'SSSR','cpara':'SS?S','ctrop':'SSSS','halo':'?SRS','gattii':'?SRS','fuzz':'RS?S','mucor':'RRRS','histo':'??RS','blasto':'?SRS','cocci':'SSRS','paracocci':'?SRS','sporo':'RRRS','talaro':'?SRS','pcp':'RR?R','malass':'?SR?','sacch':'??SS','tinea':'??R?'};
  // Antibacterials that do work on some fungi and parasites (index into DRUGS).
  const RX_OTHER = { pcp: { 9: 'S', 12: '?' }, leafy: { 7: 'S' }, enta: { 7: 'S' }, trich: { 7: 'S' }, cyclo: { 9: 'S' }, kitty: { 9: 'S', 12: 'S', 11: '?' },
    babesia: { 11: 'S', 12: 'S' }, ringo: { 10: '?', 12: '?' }, pvivax: { 10: '?' }, povale: { 10: '?' } };
  if (typeof BIG_RX !== 'undefined') Object.assign(RXD, BIG_RX); // round 7 microbes
  const rxOf = (id, k) => {
    const a = (k === 'bac' ? RXD[id] + 'RRRR' : k === 'fun' ? 'R'.repeat(NB) + RXD[id] : 'R'.repeat(DRUGS.length)).split('');
    Object.entries(RX_OTHER[id] || {}).forEach(([i, v]) => { a[i] = v; });
    return a.join('');
  };
  // Where each microbe normally lives (Kevin, Dec 28: keep "lives in" apart from "likes to infect"). Body sites here;
  // soil, water and animals come from the source column, and "mouth flora" becomes lives in the mouth.
  const LIVES = {
    goldie: 'skin nose', mrsa: 'skin nose', epi: 'skin', slug: 'skin', ssap: 'genital', cole: 'gut',
    gbs: 'gut genital', fae: 'gut', vre: 'gut', egall: 'gut', bud: 'gut mouth genital',
    kking: 'nose', hpara: 'nose', sdys: 'nose skin', mucy: 'gut', spore: 'gut', corky: 'gut', perf: 'gut', csept: 'gut',
    acne: 'skin', cjei: 'skin', prot: 'gut', pvulg: 'gut', citro: 'gut', enterob: 'gut', kaero: 'gut', morga: 'gut', provid: 'gut',
    hafnia: 'gut', bfrag: 'gut', eggerth: 'gut', sgall: 'gut', lacto: 'gut genital mouth', fine: 'skin gut', pepto: 'gut',
    sang: 'gut', cauris: 'skin', cpara: 'skin', malass: 'skin', tinea: 'skin', cglab: 'gut genital', ckru: 'gut', clus: 'gut',
    ctrop: 'gut', cdub: 'mouth', sacch: 'gut', scabies: 'skin', trich: 'genital people', chilly: 'soil', tower: '', urea: 'genital', mhom: 'genital',
    // Dec 28 sweep (Kevin asked to fill "none listed"): human-only reservoirs get "people"; habitats from Wikipedia and
    // standard references. Left blank where the natural home is unknown or mixed: acin, aero, arcano, cpneu, covid.
    wobbly: 'people', pox: 'people', cordy: 'people', twirl: 'people', ringo: 'people', povale: 'people', pvivax: 'people',
    retro: 'people', gono: 'people', pcp: 'people', cmv: 'people', hsv: 'mouth people', hsv2: 'genital people',
    bbacil: 'people', bquin: 'people', bpert: 'people', hduc: 'people', kgran: 'people', ctrach: 'people', mgen: 'genital people',
    babesia: 'animal', leish: 'animal', trypano: 'animal', chik: 'animal', dengue: 'animal', yfv: 'animal', zika: 'animal',
    adeno: 'nose gut people', bkv: 'people', jcpoly: 'people', coxs: 'gut people', entero: 'gut people', ebv: 'mouth people',
    hhv8: 'mouth people', hpv: 'skin genital people', hepb: 'people', hepc: 'people', hepd: 'people', htlv: 'people',
    measles: 'people', mollus: 'skin people', mumps: 'people', paraflu: 'people', rhino: 'people', rsv: 'people',
    rubella: 'people', parvo: 'people',
    // Human-only microbes that already had a habitat.
    lancey: 'nose people', chainy: 'nose skin people', hemi: 'nose people', bean: 'nose people', cdip: 'nose people',
    morax: 'nose people', salty: 'gut people', enta: 'people', hepa: 'people',
  };
  if (typeof BIG_LIVES !== 'undefined') Object.assign(LIVES, BIG_LIVES);
  const ENV = ['water', 'soil', 'animal'];
  const tr = id => {
    const [g, k, sh, site, host, src, rx] = T[id], from = src ? src.split(' ') : [];
    const lives = (LIVES[id] || '').split(' ').filter(Boolean);
    from.forEach(v => { if (ENV.includes(v) && !lives.includes(v)) lives.push(v); if (v === 'oral' && !lives.includes('mouth')) lives.push('mouth'); });
    return { g, k, sh, site: site.split(' '), host: host ? host.split(' ') : [], lives, src: from.filter(v => !ENV.includes(v) && v !== 'oral'), rx: rxOf(id, k) };
  };
  const LABEL = {
    g: { pos: 'Gram-positive', neg: 'Gram-negative' },
    k: { vir: 'A virus', fun: 'A fungus', par: 'A parasite' },
    sh: { cocci: 'Cocci', intra: 'Lives only inside cells', acidfast: 'Acid-fast', branch: 'Branching filaments', worm: 'A worm', protozoan: 'A single-celled parasite', mite: 'A mite', dna: 'A DNA virus', rna: 'An RNA virus', rods: 'Rods', coccobacilli: 'Coccobacilli', curved: 'Curved rods', spiral: 'A spirochete', yeast: 'A yeast', mould: 'A mould', dimorphic: 'Dimorphic: mould outside, yeast inside', nowall: 'No cell wall', insect: 'An insect' },
    site: { lung: 'Likes to infect the lungs', skin: 'Likes to infect skin & soft tissue', urine: 'Likes to infect the urinary tract', gut: 'Likes to infect the gut', blood: 'Likes to infect the bloodstream', cns: 'Likes to infect the brain & meninges', heart: 'Likes to infect heart valves', bone: 'Likes to infect bone & joint', genital: 'Likes to infect the genital tract', liver: 'Likes to infect the liver', eye: 'Likes to infect the eye', throat: 'Likes to infect the throat', stomach: 'Likes to infect the stomach', sinus: 'Likes to infect the sinuses', stones: 'Likes to make kidney stones', mouth: 'Likes to infect the mouth', spleen: 'Likes to infect the spleen', muscle: 'Likes to infect muscle', lymph: 'Likes to infect lymph nodes & vessels' },
    lives: { gut: 'Lives in the gut', skin: 'Lives on the skin', nose: 'Lives in the nose & throat', mouth: 'Lives in the mouth', genital: 'Lives in the genital tract', soil: 'Lives in soil', water: 'Lives in water', animal: 'Lives on animals', people: 'Only lives in people' },
    host: { asplenia: 'Likes asplenics', tcell: 'Likes low T cells', neutro: 'Likes neutropenia', dka: 'Likes diabetic ketoacidosis', preg: 'Likes pregnancy', cf: 'Likes cystic fibrosis' },
    src: { food: 'Food-borne', vector: 'Spread by ticks, fleas or mosquitoes', sex: 'Sexually transmitted', hospital: 'Hospital bug', air: 'Spreads through the air', contam: 'Common blood culture contaminant', blood: 'Blood-borne', bite: 'Spread by bites', fecal: 'Fecal-oral' },
  };
  const critLabel = ([t, v]) => t === 'rx' ? `Resists ${DRUGS[v]}` : LABEL[t][v];
  // How a microbe meets one criterion: 1 fits, 0.5 partly (resistance that depends on the strain), 0 doesn't.
  function meets(id, [t, v]) {
    const x = tr(id);
    if (t === 'g') return x.g === v ? 1 : 0;
    if (t === 'k') return x.k === v ? 1 : 0;
    if (t === 'sh') return x.sh === v ? 1 : 0;
    if (t === 'rx') return x.rx[v] === 'R' ? 1 : x.rx[v] === '?' ? 0.5 : 0;
    return x[t].includes(v) ? 1 : 0;
  }
  const fitOf = (id, crit) => crit.reduce((s, c) => s + meets(id, c), 0) / crit.length;
  const perfectFor = crit => Object.keys(T).filter(id => crit.every(c => meets(id, c) === 1));
  // Criteria a target could be described by.
  function options(id) {
    const x = tr(id), o = [];
    if (x.g) o.push(['g', x.g]); else if (x.k !== 'bac') o.push(['k', x.k]);
    if (x.sh) o.push(['sh', x.sh]);
    x.site.forEach(s => o.push(['site', s]));
    x.host.forEach(s => o.push(['host', s]));
    x.lives.forEach(s => o.push(['lives', s]));
    x.src.forEach(s => o.push(['src', s]));
    // Only the broadest-spectrum drug it resists (Kevin, Dec 28).
    const broad = (x.k === 'bac' ? BROAD_B : x.k === 'fun' ? BROAD_F : []).find(i => x.rx[i] === 'R');
    if (broad !== undefined) o.push(['rx', broad]);
    return o;
  }
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Build criteria for a target: mix its kinds of traits (stain, shape, site, host, source, drug), keep adding
  // until it is the only perfect fit (or one of a few close cousins), then keep going to 4 or 5 so each mission has plenty to weigh.
  function makeCrit(id) {
    let best = null;
    for (let tries = 0; tries < 30; tries++) {
      const groups = {};
      shuffle(options(id)).forEach(c => { const g = c[0] === 'k' ? 'g' : c[0]; (groups[g] = groups[g] || []).push(c); });
      const order = [], keys = shuffle(Object.keys(groups));
      while (keys.some(k => groups[k].length)) keys.forEach(k => { if (groups[k].length) order.push(groups[k].shift()); });
      const want = 4 + (Math.random() < 0.5 ? 1 : 0), crit = [];
      for (const c of order) {
        if ((c[0] === 'site' || c[0] === 'rx') && crit.filter(k => k[0] === c[0]).length >= 2) continue;
        crit.push(c);
        if (crit.length >= want) break;
      }
      if (crit.length < 3) continue;
      const n = perfectFor(crit).length;
      if (n === 1) return crit;
      if (!best || n < best.n) best = { crit, n };
    }
    // Close cousins can share every trait, so a few perfect fits are fine (Kevin, Dec 28). Keep it to 3 at most.
    if (best && best.n <= 3) return best.crit;
    for (let tries = 0; tries < 30; tries++) {
      const crit = [];
      for (const c of shuffle(options(id))) {
        if (crit.length >= 5) break;
        if ((c[0] === 'site' || c[0] === 'rx') && crit.filter(k => k[0] === c[0]).length >= 2) continue;
        crit.push(c);
        if (crit.length >= 4 && perfectFor(crit).length <= 3) return crit;
      }
    }
    return best ? best.crit : null;
  }
  const TITLE = { mouth: 'Dental clinic', spleen: 'Hematology consult', preg: 'Obstetrics ward', cf: 'Cystic fibrosis clinic', throat: 'Sore throat clinic', stomach: 'Endoscopy suite', sinus: 'ENT consult', stones: 'Urology consult', dka: 'Endocrine ICU', lung: 'Pneumonia on the ward', skin: 'Wound clinic', urine: 'Urology consult', gut: 'GI ward', blood: 'Sepsis in the ICU', cns: 'Neuro ICU', heart: 'Cardiology consult',
    bone: 'Ortho consult', genital: 'Sexual health clinic', liver: 'Hepatology consult', eye: 'Eye clinic', asplenia: 'Splenectomy clinic', tcell: 'Transplant ward', neutro: 'Oncology ward' };
  const titleOf = crit => { const c = crit.find(k => k[0] === 'site') || crit.find(k => k[0] === 'host'); return c ? TITLE[c[1]] : 'Lab mystery'; };
  const maxAgar = crit => crit.length * 8 + 10;

  const x = api => {
    const s = api.st; s.x.ms = s.x.ms || { list: [], last: 0, skew: 0, done: 0, n: 0 };
    if (!s.x.ms.v2) { // missions saved before "lives in" was its own trait
      s.x.ms.list.forEach(m => { m.crit = m.crit.map(([t, v]) => t === 'src' && ENV.includes(v) ? ['lives', v] : t === 'src' && v === 'oral' ? ['lives', 'mouth'] : [t, v]); });
      s.x.ms.v2 = true;
    }
    if (!s.x.ms.v3) { // old six-drug panel to the new one
      const MAP = [0, 2, 5, 7, 14, 15];
      s.x.ms.list.forEach(m => { m.crit = m.crit.map(([t, v]) => t === 'rx' ? ['rx', MAP[v] ?? v] : [t, v]); });
      s.x.ms.v3 = true;
    }
    return s.x.ms;
  };
  const now = api => Date.now() + x(api).skew;
  const every = api => (window.LabSets ? LabSets.spawnEvery(api, SPAWN_EVERY) : SPAWN_EVERY);
  // Missions can be won by microbes you haven't found yet (Kevin, Dec 28). About 2 in 5 new missions are built
  // around one you haven't found, when there are any; the board flags these as new leads.
  const LEAD_CHANCE = 0.4;
  const ownedSet = api => new Set(api.owned().map(o => o.id));
  const isLead = (api, crit) => { const mine = ownedSet(api); return !perfectFor(crit).some(id => mine.has(id)); };
  const growsOn = id => PLATES.filter(p => p.id !== 'gold' && p.members.includes(id)).map(p => p.name);
  function spawn(api, born) {
    const s = x(api), open = s.list.filter(m => !m.sent).map(m => m.target), mine = ownedSet(api);
    const all = Object.keys(T), unseen = all.filter(id => !mine.has(id));
    const order = unseen.length && Math.random() < LEAD_CHANCE ? [...shuffle(unseen), ...shuffle(all)] : shuffle(all);
    for (const id of order) {
      if (open.includes(id)) continue;
      const crit = makeCrit(id);
      if (crit) { s.list.push({ id: ++s.n, target: id, crit, born, ends: born + (window.LabSets && LabSets.missionLife ? LabSets.missionLife(api, LIFE) : LIFE), sent: null }); return; }
    }
  }
  // Bring the board up to date: drop expired missions, add one per 2 hours since the last.
  function tick(api) {
    const s = x(api), t = now(api);
    let changed = false;
    if (!s.last) { for (let i = 0; i < 3; i++) spawn(api, t); s.last = t; changed = true; }
    let guard = 0;
    while (t - s.last >= every(api) && guard++ < 12) {
      s.last += every(api);
      s.list = s.list.filter(m => m.sent || m.ends > t);
      if (s.list.filter(m => !m.sent).length < (window.LabSets && LabSets.maxOpen ? LabSets.maxOpen(api, MAX_OPEN) : MAX_OPEN)) spawn(api, s.last);
      changed = true;
    }
    const before = s.list.length;
    s.list = s.list.filter(m => m.sent || m.ends > t);
    if (s.list.length !== before) changed = true;
    return changed;
  }
  const away = api => new Set(x(api).list.filter(m => m.sent && !m.sent.collected).map(m => m.sent.mid));
  const hm = ms => { const all = Math.max(1, Math.ceil(ms / 60e3)), h = Math.floor(all / 60), m = all % 60; return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`; };
  const chip = (c, cls = '') => `<span class="ms-chip ${cls}">${critLabel(c)}</span>`;
  const art = (api, m, mood = 'happy') => api.owned().includes(m) ? dexSVG(m, { level: api.lv(m.id), mood }) : dexSVG(m, { silhouette: true });

  function view(api) {
    const s = x(api); if (tick(api)) api.save();
    const t = now(api), open = s.list.filter(m => !m.sent).sort((a, b) => a.ends - b.ends), out = s.list.filter(m => m.sent);
    const next = s.last + every(api) - t;
    return `<section class="card"><h2>Missions <span class="small muted" style="font-weight:400">\u00b7 ${s.done} done \u00b7 ${s.perfect || 0} perfect fit${s.perfect === 1 ? '' : 's'}</span></h2>
      <p class="small muted" style="margin:0">A new mission comes in every ${hm(every(api))} and stays for ${hm(window.LabSets && LabSets.missionLife ? LabSets.missionLife(api, LIFE) : LIFE)}. A microbe you send is away for ${hm(Math.round(AWAY * (window.LabSets ? LabSets.missionSpeed(api) : 1)))}. Send the microbe that fits best. Each mission has at least one perfect fit, and the closer you get, the more agar it brings back.</p>
      <p class="small muted" style="margin:6px 0 0">Next mission in ${hm(next)}.</p></section>
    ${out.length ? `<section class="card"><h2>Out on missions</h2>${out.map(m => {
      const mic = DEX_BY_ID[m.sent.mid], back = m.sent.back <= t;
      return `<div class="ms-card ${back ? 'ready' : 'active'}"><div class="ms-head"><b>${titleOf(m.crit)}</b><span class="small muted">${back ? 'Back!' : `back in ${hm(m.sent.back - t)}`}</span></div>
        <div class="ms-out"><span class="ms-mic">${art(api, mic, back ? 'joy' : 'happy')}</span><div class="small"><b>${mic.nick}</b> \u00b7 ${Math.round(m.sent.fit * 100)}% fit${m.sent.perfect ? ' \u00b7 perfect!' : ''}</div></div>
        ${back ? `<button class="btn primary block" data-action="labMsCollect" data-v="${m.id}">Collect ${m.sent.agar} agar</button>` : ''}</div>`;
    }).join('')}</section>` : ''}
    <section class="card"><h2>Mission board</h2>${open.length ? open.map(m => `<div class="ms-card"><div class="ms-head"><b>${titleOf(m.crit)}</b><span class="small muted">ends in ${hm(m.ends - t)}</span></div>
      ${isLead(api, m.crit) ? '<p class="ms-lead small">New lead: the perfect fit is one you haven\u2019t found yet</p>' : ''}<p class="small" style="margin:6px 0 4px">Wanted:</p><div class="ms-chips">${m.crit.map(c => chip(c)).join('')}</div>
      <div class="ms-foot"><span class="small muted">Up to ${maxAgar(m.crit)} agar, more at higher levels</span><button class="btn primary" data-action="labMsPick" data-v="${m.id}">Choose a microbe</button></div></div>`).join('') : '<p class="small muted">No open missions. A new one comes in soon.</p>'}</section>
    <section class="card"><h2>Mission tools (prototype)</h2><div class="btn-row"><button class="btn" data-action="labMsSkip">Skip 2 hours</button><button class="btn" data-action="labMsNew">New mission now</button></div></section>`;
  }

  // Choosing and sending
  let pick = null;
  // Picker filters (Kevin, Dec 28): search by nickname or scientific name, filter by kind, and sort by or show
  // scientific names. The kind and name choice stay between missions.
  const KINDS = [['all', 'All'], ['pos', 'Gram +'], ['neg', 'Gram \u2212'], ['atyp', 'Other bacteria'], ['vir', 'Viruses'], ['fun', 'Fungi'], ['par', 'Parasites']];
  const kindOf = id => { const t = tr(id); return t.k !== 'bac' ? t.k : t.g || 'atyp'; };
  const prefs = api => { const s = x(api); s.pf = s.pf || { kind: 'all', sci: false }; return s.pf; };
  function applySearch() {
    const q = (pick.q || '').trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll('#labModal .ms-opt').forEach(b => {
      const hit = !q || b.dataset.n.includes(q);
      b.hidden = !hit; if (hit) shown++;
    });
    const none = document.querySelector('#labModal .ms-none');
    if (none) none.hidden = shown > 0;
  }
  function pickModal(api) {
    const s = x(api), m = s.list.find(k => k.id === pick.mid), busy = away(api), pf = prefs(api);
    const free = api.owned().filter(o => !busy.has(o.id));
    const counts = {}; free.forEach(o => { const k = kindOf(o.id); counts[k] = (counts[k] || 0) + 1; });
    const mine = free.filter(o => pf.kind === 'all' || kindOf(o.id) === pf.kind)
      .sort((a, b) => (pf.sci ? a.name : a.nick).localeCompare(pf.sci ? b.name : b.nick));
    labModal(`<div class="mic-detail" style="text-align:left"><div class="mic-nick">${titleOf(m.crit)}</div><div class="ms-chips" style="margin:8px 0">${m.crit.map(c => chip(c)).join('')}</div>
      <p class="small" style="margin:0 0 6px">Who goes? ${busy.size ? `${busy.size} of yours ${busy.size > 1 ? 'are' : 'is'} out on other missions.` : ''}</p>
      <div class="ms-find"><input type="search" class="ms-q" placeholder="Search by name" aria-label="Search your microbes by name" value="${(pick.q || '').replace(/"/g, '&quot;')}" autocomplete="off">
        <button class="ms-sci-tog ${pf.sci ? 'on' : ''}" data-action="labMsSci" aria-pressed="${pf.sci}">${pf.sci ? 'Scientific names' : 'Nicknames'}</button></div>
      <div class="ms-kinds">${KINDS.filter(([k]) => k === 'all' || counts[k]).map(([k, l]) => `<button class="ms-kind ${pf.kind === k ? 'on' : ''}" data-action="labMsKind" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="ms-grid ${pf.sci ? 'sci' : ''}">${mine.map(o => `<button class="ms-opt ${pick.id === o.id ? 'on' : ''}" data-action="labMsChoose" data-v="${o.id}" data-n="${(o.nick + ' ' + o.name).toLowerCase().replace(/"/g, '')}">${dexSVG(o, { level: api.lv(o.id), mood: pick.id === o.id ? 'joy' : 'happy' })}<span class="small">${pf.sci ? `<i>${o.name}</i>` : o.nick}</span></button>`).join('')}</div>
      <p class="small muted ms-none" hidden>No microbes match that.</p></div>
      <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labMsSend" ${pick.id ? '' : 'disabled'}>${pick.id ? `Send ${DEX_BY_ID[pick.id].nick}` : 'Pick a microbe'}</button><button class="btn ghost" data-action="labClose">Cancel</button></div>`, pick.shown ? 'pl-modal ms-still' : 'pl-modal');
    pick.shown = true;
    const q = document.querySelector('#labModal .ms-q');
    if (q) q.addEventListener('input', () => { pick.q = q.value; applySearch(); });
    applySearch();
    const grid = document.querySelector('#labModal .ms-grid');
    if (grid && pick.scroll) grid.scrollTop = pick.scroll;
  }
  const keepScroll = () => { const g = document.querySelector('#labModal .ms-grid'); if (g) pick.scroll = g.scrollTop; };

  window.LabTraits = { tr, kindOf, KINDS, perfectCount: api => x(api).perfect || 0, doneCount: api => x(api).done || 0 };
  return [{
    id: 'missions', label: 'Missions',
    view,
    pageExtra: (api, m) => {
      const t = tr(m.id), sh = v => LABEL.site[v].replace(/^Likes to (infect|make) (the )?/, ''), lc = v => v.charAt(0).toLowerCase() + v.slice(1);
      const head = [t.g ? LABEL.g[t.g] : t.k !== 'bac' ? LABEL.k[t.k] : '', t.sh ? LABEL.sh[t.sh] : ''].filter(Boolean).join(' \u00b7 ');
      const rows = [head];
      const lv = t.lives.filter(v => v !== 'people');
      if (lv.length) rows.push(`Lives ${lv.map(v => LABEL.lives[v].replace(/^Lives /, '')).join(', ')}`);
      if (t.lives.includes('people')) rows.push(LABEL.lives.people);
      rows.push(`Likes to infect: ${t.site.map(sh).join(', ')}`);
      if (t.host.length) rows.push(t.host.map(v => LABEL.host[v]).join(', '));
      if (t.src.length) rows.push(t.src.map(v => LABEL.src[v]).join(', '));
      const own = t.k === 'bac' ? [...Array(NB).keys()] : t.k === 'fun' ? [14, 15, 16, 17] : [];
      const surv = own.filter(i => t.rx[i] === 'R').map(i => DRUGS[i]);
      if (surv.length) rows.push(`Resists ${surv.join(', ')}`);
      const out = x(api).list.find(k => k.sent && !k.sent.collected && k.sent.mid === m.id);
      return `<div class="ms-page small"><b>Mission traits</b><br>${rows.filter(Boolean).join('<br>')}${out ? `<br>Out on a mission now.` : ''}</div>`;
    },
    actions: {
      labMsPick: el => { pick = { mid: +el.dataset.v, id: '' }; pickModal(BeeperLab.api); },
      labMsChoose: el => { keepScroll(); pick.id = pick.id === el.dataset.v ? '' : el.dataset.v; pickModal(BeeperLab.api); },
      labMsKind: async el => { const api = BeeperLab.api; prefs(api).kind = el.dataset.v; pick.scroll = 0; await api.save(); pickModal(api); },
      labMsSci: async () => { const api = BeeperLab.api, pf = prefs(api); pf.sci = !pf.sci; pick.scroll = 0; await api.save(); pickModal(api); },
      labMsSend: async () => {
        const api = BeeperLab.api, s = x(api), m = s.list.find(k => k.id === pick.mid);
        if (!m || m.sent || !pick.id) return;
        const fit = fitOf(pick.id, m.crit), perfect = m.crit.every(c => meets(pick.id, c) === 1);
        const lvBonus = 1 + 0.1 * (api.lv(pick.id) - 1);
        const setMult = window.LabSets ? LabSets.missionMult(api) : 1;
        const agar = Math.max(fit > 0 ? 2 : 1, Math.round((m.crit.length * 8 * Math.pow(fit, 1.5) + (perfect ? 10 : 0)) * lvBonus * setMult) + (perfect && window.LabSets && LabSets.perfectBonus ? LabSets.perfectBonus(api) : 0));
        const t = now(api), dur = Math.round(AWAY * (window.LabSets ? LabSets.missionSpeed(api) : 1));
        m.sent = { mid: pick.id, at: t, back: t + dur, fit, perfect, agar, collected: false };
        await api.save();
        const mic = DEX_BY_ID[pick.id], best = DEX_BY_ID[m.target];
        const allP = [best, ...perfectFor(m.crit).filter(i => i !== m.target).map(i => DEX_BY_ID[i])], others = allP.filter(o => o !== mic);
        const rows = m.crit.map(c => { const v = meets(pick.id, c); return `<div class="ms-row"><span class="ms-mark ${v === 1 ? 'yes' : v ? 'part' : 'no'}">${v === 1 ? '\u2713' : v ? '\u00bd' : '\u2717'}</span>${critLabel(c)}</div>`; }).join('');
        labModal(`<div class="mic-detail" style="text-align:left"><div class="mic-nick">${perfect ? 'Perfect fit!' : `${Math.round(fit * 100)}% fit`}</div>
          <div class="ms-out" style="margin:6px 0 8px"><span class="ms-mic">${dexSVG(mic, { level: api.lv(mic.id), mood: perfect ? 'joy' : fit >= 0.6 ? 'happy' : 'wow' })}</span><div class="small">${mic.nick} heads out and brings back <b>${agar} agar</b> in ${hm(dur)}.</div></div>
          ${rows}
          ${perfect ? (others.length ? `<p class="small muted" style="margin:6px 0 0">Also a perfect fit: ${others.map(o => o.nick).join(', ')}.</p>` : '') : `<div class="ms-best"><span class="ms-mic">${art(api, best)}</span><div class="small">${allP.length > 1 ? 'Perfect fits' : 'The perfect fit was'} <b>${best.nick}</b>, ${best.name}${allP.length > 1 ? `, and also ${allP.filter(o => o !== best).map(o => o.nick).join(', ')}` : ''}.${api.owned().includes(best) ? '' : ` You haven\u2019t found it yet. It grows on: ${growsOn(best.id).join(', ') || 'the Golden plate'}.`}</div></div>`}</div>
          <div class="btn-row" style="margin-top:14px"><button class="btn" data-action="labMsDone">OK</button></div>`, 'pl-modal ms-still');
        if (perfect) labBurst(document.querySelector('#labModal .ms-out'), '#F2C14E');
      },
      labMsDone: () => { labCloseModal(); BeeperLab.api.render(); },
      labMsCollect: async el => {
        const api = BeeperLab.api, s = x(api), m = s.list.find(k => k.id === +el.dataset.v);
        if (!m || !m.sent || m.sent.collected || m.sent.back > now(api)) return;
        api.st.agar += m.sent.agar; s.done += 1; if (m.sent.perfect) s.perfect = (s.perfect || 0) + 1;
        s.list = s.list.filter(k => k !== m);
        await api.save(); api.render(); toast(`+${m.sent.agar} agar from ${DEX_BY_ID[m.sent.mid].nick}`);
      },
      labMsSkip: async () => { const api = BeeperLab.api; x(api).skew += SPAWN_EVERY; tick(api); await api.save(); api.render(); },
      labMsNew: async () => { const api = BeeperLab.api; spawn(api, now(api)); await api.save(); api.render(); },
    },
  }];
})();
