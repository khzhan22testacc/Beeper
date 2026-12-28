'use strict';
// Beeper Lab v2: a hand-made roster of 17 microbes. Each has its own drawing, a level 3 accessory,
// a level 5 "shiny" colour scheme, short lines it says when tapped, the body sites it lives in,
// and five facts, one unlocked per level.
// Levels come from copies found: 1, 2, 3, 5, 8.

const DEX_LEVELS = [1, 2, 3, 5, 8];
const DEX_LEVEL_NAMES = ['Meet me', 'Under the microscope', 'On the wards', 'How I\u2019m treated', 'Claim to fame'];
const HABITATS = {
  brain: 'Brain & meninges', airway: 'Nose & throat', lungs: 'Lungs', blood: 'Heart & blood',
  stomach: 'Stomach', gut: 'Intestines', bladder: 'Kidney & bladder', skin: 'Skin',
};

// ---------- Drawing helpers ----------
function dxShade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = s => { const c = (n >> s) & 255; return Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt))); };
  return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('');
}
const INK = '#2B2530';
// moods: happy, joy, sleepy, sad, wow
function dxFace(cx, cy, s = 1, mood = 'happy') {
  const ex = 8 * s, ey = -2 * s;
  let eyes = '', mouth = '';
  const dot = d => `<ellipse cx="${cx + d * ex}" cy="${cy + ey}" rx="${3.6 * s}" ry="${4.2 * s}" fill="${INK}"/><circle cx="${cx + d * ex + 1.3 * s}" cy="${cy + ey - 1.6 * s}" r="${1.4 * s}" fill="#fff"/>`;
  const arc = (d, up) => `<path d="M${cx + d * ex - 4 * s} ${cy + ey + (up ? 1.5 : 0) * s} q ${4 * s} ${(up ? -4.5 : 3) * s} ${8 * s} 0" stroke="${INK}" stroke-width="${1.9 * s}" fill="none" stroke-linecap="round"/>`;
  if (mood === 'joy') eyes = arc(-1, true) + arc(1, true);
  else if (mood === 'sleepy') eyes = arc(-1, false) + arc(1, false);
  else if (mood === 'wow') eyes = [-1, 1].map(d => `<ellipse cx="${cx + d * ex}" cy="${cy + ey}" rx="${4.4 * s}" ry="${5.2 * s}" fill="${INK}"/><circle cx="${cx + d * ex + 1.5 * s}" cy="${cy + ey - 2 * s}" r="${1.8 * s}" fill="#fff"/>`).join('');
  else eyes = dot(-1) + dot(1);
  if (mood === 'sad') {
    eyes += [-1, 1].map(d => `<path d="M${cx + d * ex - 3.5 * s * d} ${cy + ey - 6.5 * s} l ${4.5 * s * d} ${-2 * s}" stroke="${INK}" stroke-width="${1.6 * s}" stroke-linecap="round"/>`).join('');
    mouth = `<path d="M${cx - 3.5 * s} ${cy + 7.5 * s} q ${3.5 * s} ${-3.2 * s} ${7 * s} 0" stroke="${INK}" stroke-width="${1.7 * s}" fill="none" stroke-linecap="round"/>`;
  } else if (mood === 'wow') {
    mouth = `<ellipse cx="${cx}" cy="${cy + 6 * s}" rx="${2.6 * s}" ry="${3.2 * s}" fill="${INK}"/>`;
  } else if (mood === 'joy') {
    mouth = `<path d="M${cx - 4.5 * s} ${cy + 4.5 * s} q ${4.5 * s} ${7 * s} ${9 * s} 0 z" fill="${INK}"/><path d="M${cx - 2.2 * s} ${cy + 7.6 * s} q ${2.2 * s} ${1.8 * s} ${4.4 * s} 0" fill="#FF8FA3"/>`;
  } else {
    mouth = `<path d="M${cx - 3.8 * s} ${cy + 5 * s} q ${3.8 * s} ${4 * s} ${7.6 * s} 0" stroke="${INK}" stroke-width="${1.7 * s}" fill="none" stroke-linecap="round"/>`;
  }
  const blush = [-1, 1].map(d => `<ellipse cx="${cx + d * 13.5 * s}" cy="${cy + 4 * s}" rx="${4 * s}" ry="${2.5 * s}" fill="#FF8FA3" opacity=".55"/>`).join('');
  return eyes + blush + mouth;
}
const shine = (cx, cy, rx, ry, rot = -25) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".45" transform="rotate(${rot} ${cx} ${cy})"/>`;
const body = p => `fill="${p.b}" stroke="${p.d}" stroke-width="2.6"`;
function dxWave(x, y, len, amp, n, color, w = 2.2) {
  let d = `M${x} ${y}`; const step = len / n;
  for (let i = 0; i < n; i++) d += ` q ${step / 2} ${(i % 2 ? -1 : 1) * amp} ${step} 0`;
  return `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
}
const rot = (deg, cx, cy, inner) => `<g transform="rotate(${deg} ${cx} ${cy})">${inner}</g>`;
const ball = (x, y, r, p) => `<circle cx="${x}" cy="${y}" r="${r}" ${body(p)}/>` + shine(x - r * 0.35, y - r * 0.4, r * 0.32, r * 0.18);
function dxSparkle(x, y, s, c = '#F2C14E') { return `<path d="M${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z" fill="${c}"/>`; }

// ---------- The roster ----------
// pal: body colour; shiny: level 5 body colour. art(p, mood) draws it; acc(p) draws the level 3 accessory.
const DEX = [
  {
    id: 'goldie', nick: 'Goldie', name: 'Staphylococcus aureus', r: 1, pal: '#F2C14E', shiny: '#F4A6B8', habitats: ['skin', 'airway', 'blood'],
    lines: ['Grapes? Where?', 'Shiny and proud.', 'Nose is cozy.'],
    facts: [
      'My golden colour comes from a pigment called staphyloxanthin, which also helps me survive attacks from neutrophils.',
      'I\u2019m a gram-positive coccus that grows in grape-like clusters, and I\u2019m catalase and coagulase positive.',
      'About a third of people carry me in their nose, and I\u2019m a leading cause of skin infections, bacteremia and endocarditis.',
      'If I\u2019m in the blood and methicillin-susceptible, cefazolin or cloxacillin beats vancomycin. Repeat blood cultures and an ID consult save lives.',
      'In 1928, a mold contaminating one of Alexander Fleming\u2019s plates of me led to the discovery of penicillin.',
    ],
    art: (p, m) => [[40, 42, 15], [64, 34, 15], [86, 46, 15], [28, 66, 14], [92, 70, 14], [44, 92, 14], [76, 94, 14]].map(([x, y, r]) => ball(x, y, r, p)).join('') + ball(60, 66, 28, p) + dxFace(60, 68, 1.05, m),
    acc: () => '<path d="M60 22 q -2 -8 2 -14" stroke="#6B8E3A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M62 10 C 72 2, 88 6, 90 14 C 80 20, 68 18, 62 10 Z" fill="#8BBF4C" stroke="#5E8A2E" stroke-width="2"/><path d="M64 11 Q 76 10 88 14" stroke="#5E8A2E" stroke-width="1.2" fill="none"/>',
  },
  {
    id: 'cole', nick: 'Cole', name: 'Escherichia coli', r: 1, pal: '#F49AC1', shiny: '#9AD8F4', habitats: ['gut', 'bladder'],
    lines: ['Gut feeling: good.', 'Mostly harmless!', 'Wheee, flagella!'],
    facts: [
      'Most of my strains are peaceful gut residents, and I\u2019m the most common cause of urinary tract infections.',
      'I\u2019m a gram-negative rod that ferments lactose, so my colonies turn pink on MacConkey agar.',
      'My P fimbriae help me climb from the bladder up to the kidney and cause pyelonephritis.',
      'My Shiga toxin strains, like O157:H7, cause bloody diarrhea and HUS, and antibiotics are generally avoided for them.',
      'Theodor Escherich, a paediatrician, described me in 1885 from babies\u2019 stools.',
    ],
    art: (p, m) => {
      let s = '';
      [[32, 42, -1], [58, 40, -1], [86, 42, -1], [34, 82, 1], [62, 84, 1], [88, 80, 1]].forEach(([x, y, d]) => { s += rot(d * 90 + (x - 60) / 3, x, y, dxWave(x, y, 18, 4, 3, p.d)); });
      s += dxWave(102, 62, 16, 4, 2, p.d) + dxWave(2, 62, 16, 4, 2, p.d);
      return s + `<rect x="18" y="40" width="84" height="44" rx="22" ${body(p)}/>` + shine(36, 50, 10, 4, -8) + dxFace(60, 62, 1, m);
    },
    acc: () => '<path d="M60 84 l -12 -7 v 14 z M60 84 l 12 -7 v 14 z" fill="#5DA9E9" stroke="#2F6FA8" stroke-width="1.6" stroke-linejoin="round"/><circle cx="60" cy="84" r="3.5" fill="#2F6FA8"/>',
  },
  {
    id: 'lancey', nick: 'Lancey', name: 'Streptococcus pneumoniae', r: 1, pal: '#9AD0A8', shiny: '#C9B6F2', habitats: ['lungs', 'airway', 'brain', 'blood'],
    lines: ['We\u2019re a pair!', 'Capsule on, always.', 'Lancets up!'],
    facts: [
      'I\u2019m the most common bacterial cause of community-acquired pneumonia.',
      'I\u2019m a lancet-shaped gram-positive diplococcus. I\u2019m alpha-haemolytic and sensitive to optochin.',
      'People without a working spleen are at risk of overwhelming sepsis from me, so they get vaccinated.',
      'When I cause meningitis, dexamethasone given with the first antibiotic dose improves outcomes.',
      'In 1928, Frederick Griffith\u2019s experiments with my rough and smooth forms showed \u201ctransformation\u201d, a step toward learning that DNA carries genes.',
    ],
    art: (p, m) => `<ellipse cx="60" cy="62" rx="56" ry="40" fill="#fff" opacity=".35" stroke="${p.d}" stroke-dasharray="3 5" stroke-width="1.6"/>`
      + `<path d="M8 62 C 20 34, 56 34, 60 62 C 56 90, 20 90, 8 62 Z" ${body(p)}/><path d="M112 62 C 100 34, 64 34, 60 62 C 64 90, 100 90, 112 62 Z" ${body(p)}/>`
      + shine(30, 48, 8, 4) + shine(78, 48, 8, 4) + dxFace(38, 63, 0.78, m) + dxFace(82, 63, 0.78, m === 'happy' ? 'joy' : m),
    acc: () => '<path d="M20 74 Q 60 92 100 74 L 100 82 Q 60 100 20 82 Z" fill="#E8826B" stroke="#B85B45" stroke-width="1.6"/><path d="M58 88 l -4 18 l 8 -2 l 4 -16 z" fill="#E8826B" stroke="#B85B45" stroke-width="1.6"/>',
  },
  {
    id: 'bud', nick: 'Bud', name: 'Candida albicans', r: 1, pal: '#FFF0C2', shiny: '#BFE8C8', habitats: ['gut', 'blood', 'airway'],
    lines: ['Meet my bud!', 'Yeast mode.', 'Hyphae? Maybe later.'],
    facts: [
      'I live quietly in the mouth, gut and vagina, and I can switch between a round yeast and long hyphae.',
      'I\u2019m the yeast that grows germ tubes within a few hours, a quick way labs pick me out.',
      'In a blood culture I\u2019m never written off as a contaminant: lines come out and the eyes get checked.',
      'An echinocandin is the usual first treatment when I\u2019m in the bloodstream.',
      'My species name means \u201cwhitening\u201d, after the white patches I make in thrush.',
    ],
    art: (p, m) => `<ellipse cx="84" cy="46" rx="9" ry="7" ${body(p)}/><ellipse cx="94" cy="32" rx="17" ry="15" ${body(p)}/>` + shine(88, 25, 5, 3)
      + `<ellipse cx="52" cy="72" rx="38" ry="34" ${body(p)}/>` + shine(36, 52, 11, 6) + dxFace(52, 74, 1.1, m) + dxFace(94, 33, 0.45, m === 'sad' ? 'sad' : 'sleepy'),
    acc: () => '<ellipse cx="44" cy="42" rx="24" ry="8" fill="#fff" stroke="#B9B2A3" stroke-width="2"/><circle cx="44" cy="33" r="4" fill="#fff" stroke="#B9B2A3" stroke-width="2"/>',
  },
  {
    id: 'spike', nick: 'Spike', name: 'Influenza A virus', r: 1, pal: '#A7B8F0', shiny: '#F6C28B', habitats: ['lungs', 'airway'],
    lines: ['H and N, that\u2019s me.', 'New look every year.', 'Achoo!'],
    facts: [
      'My two surface proteins, haemagglutinin and neuraminidase, are the H and N in names like H1N1.',
      'Small mutations (antigenic drift) mean a new vaccine every year. Swapping whole gene segments (antigenic shift) can start a pandemic.',
      'A bacterial pneumonia, often from S. aureus, can follow me a few days into the illness.',
      'Oseltamivir blocks my neuraminidase. It works best early, but people sick enough for hospital get it whenever they arrive.',
      'My 1918 pandemic killed tens of millions of people around the world.',
    ],
    art: (p, m) => {
      let s = '';
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, x1 = 60 + Math.cos(a) * 30, y1 = 60 + Math.sin(a) * 30, x2 = 60 + Math.cos(a) * 44, y2 = 60 + Math.sin(a) * 44;
        s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${p.d}" stroke-width="3"/>`;
        s += i % 2 ? `<rect x="${x2 - 4.5}" y="${y2 - 4.5}" width="9" height="9" rx="2.5" fill="#F2C14E" stroke="${p.d}" stroke-width="1.6" transform="rotate(${(a * 180) / Math.PI} ${x2} ${y2})"/>` : `<circle cx="${x2}" cy="${y2}" r="5.2" fill="#E8826B" stroke="${p.d}" stroke-width="1.6"/>`;
      }
      return s + ball(60, 60, 32, p) + dxFace(60, 62, 1.1, m);
    },
    acc: () => '<g transform="rotate(25 74 70)"><rect x="70" y="66" width="30" height="5" rx="2.5" fill="#fff" stroke="#8A97A6" stroke-width="1.3"/><circle cx="101" cy="68.5" r="4.6" fill="#E8826B" stroke="#B85B45" stroke-width="1.3"/></g>',
  },
  {
    id: 'chainy', nick: 'Chainy', name: 'Streptococcus pyogenes', r: 1, pal: '#E8826B', shiny: '#8FD3C1', habitats: ['airway', 'skin'],
    lines: ['Follow the leader!', 'Strep, strep, hooray.', 'Still scared of penicillin.'],
    facts: [
      'I\u2019m group A strep: strep throat, scarlet fever and impetigo are all me.',
      'I grow in chains, I\u2019m beta-haemolytic, and I\u2019m sensitive to bacitracin.',
      'Untreated strep throat can lead to rheumatic fever weeks later, through antibodies that cross-react with the heart.',
      'Penicillin still reliably kills me. In necrotizing fasciitis, clindamycin is added to switch off my toxins.',
      'My M protein helps me dodge being eaten by phagocytes, and it comes in more than 200 types.',
    ],
    art: (p, m) => [[12, 96, 9], [26, 86, 10], [40, 78, 11], [55, 72, 12]].map(([x, y, r]) => ball(x, y, r, p)).join('') + ball(84, 56, 26, p) + dxFace(84, 58, 1, m),
    acc: () => '<path d="M60 44 Q 84 26 108 44" stroke="#5DA9E9" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="104" cy="38" r="3" fill="#fff"/>',
  },
  {
    id: 'pyo', nick: 'Pyo', name: 'Pseudomonas aeruginosa', r: 2, pal: '#5FC4A8', shiny: '#F2A0C8', habitats: ['lungs', 'skin', 'bladder'],
    lines: ['Smell that? Grapes.', 'Hot tub time!', 'Ceftriaxone can\u2019t catch me.'],
    facts: [
      'I make a blue-green pigment called pyocyanin, and my colonies smell a bit like grapes.',
      'I\u2019m a gram-negative rod that doesn\u2019t ferment lactose, and I\u2019m oxidase positive.',
      'I love water: hot tub folliculitis, contact lens keratitis and swimmer\u2019s ear are all me.',
      'Ceftriaxone doesn\u2019t touch me. Piperacillin-tazobactam, cefepime, ceftazidime or meropenem do.',
      'In cystic fibrosis lungs I switch on alginate and turn mucoid, which makes me very hard to clear.',
    ],
    art: (p, m) => dxWave(92, 62, 26, 6, 4, p.d, 2.6)
      + [[22, 26, 5], [100, 26, 4], [14, 94, 4], [104, 98, 5]].map(([x, y, r]) => `<path d="M${x} ${y - r * 1.6} Q ${x + r} ${y} ${x} ${y + r} Q ${x - r} ${y} ${x} ${y - r * 1.6} Z" fill="#3FA7C8" opacity=".75"/>`).join('')
      + `<rect x="18" y="42" width="76" height="40" rx="20" ${body(p)}/>` + shine(34, 51, 9, 4, -8) + dxFace(56, 63, 1, m),
    acc: () => '<path d="M28 58 L 84 58" stroke="#2F6FA8" stroke-width="3"/><circle cx="48" cy="60" r="8.5" fill="#BEE7F5" fill-opacity=".45" stroke="#2F6FA8" stroke-width="2.6"/><circle cx="64" cy="60" r="8.5" fill="#BEE7F5" fill-opacity=".45" stroke="#2F6FA8" stroke-width="2.6"/>',
  },
  {
    id: 'spore', nick: 'Spore', name: 'Clostridioides difficile', r: 2, pal: '#C9B28F', shiny: '#A9C7F0', habitats: ['gut'],
    lines: ['Hand sanitizer? Pfft.', 'Not soap, please!', 'I brought my spore.'],
    facts: [
      'My spores shrug off alcohol hand rub, so soap and water is used after caring for a patient with me.',
      'I\u2019m an anaerobic, spore-forming gram-positive rod, and my toxins A and B do the damage.',
      'Antibiotics clear out my competitors in the gut, which is how I take over. Only liquid stool gets tested for me.',
      'Oral vancomycin or fidaxomicin treats me. IV vancomycin doesn\u2019t reach the inside of the gut.',
      'For repeated recurrences, a faecal microbiota transplant from a healthy donor works very well against me.',
    ],
    art: (p, m) => `<rect x="10" y="46" width="76" height="34" rx="17" ${body(p)}/>` + shine(26, 54, 9, 4, -8)
      + `<ellipse cx="94" cy="63" rx="18" ry="22" fill="#FFFDF5" stroke="${p.d}" stroke-width="2.6"/>` + shine(88, 52, 5, 7, -10) + dxFace(46, 63, 0.95, m),
    acc: () => '<path d="M28 48 A 18 16 0 0 1 64 48 Z" fill="#F2C14E" stroke="#B8862B" stroke-width="2"/><rect x="22" y="46" width="48" height="5" rx="2.5" fill="#F2C14E" stroke="#B8862B" stroke-width="1.6"/>',
  },
  {
    id: 'corky', nick: 'Corky', name: 'Helicobacter pylori', r: 2, pal: '#E6A15C', shiny: '#A6E3E9', habitats: ['stomach'],
    lines: ['Acid? No thanks.', 'Urease power!', 'Twist and shout.'],
    facts: [
      'I make urease, which turns urea into ammonia and buffers the stomach acid around me.',
      'I\u2019m a curved gram-negative rod with a tuft of flagella, and the urea breath test finds me.',
      'I cause most peptic ulcers, and I\u2019m linked to gastric cancer and MALT lymphoma.',
      'Bismuth quadruple therapy for 14 days is a first-line way to clear me in Canada.',
      'In 1984, Barry Marshall drank a culture of me to prove I cause gastritis. He and Robin Warren won the 2005 Nobel Prize.',
    ],
    art: (p, m) => {
      const d = 'M16 86 C 22 46, 48 44, 56 66 S 86 90, 96 50';
      return [0, 1, 2, 3].map(i => rot(-60 + i * 22, 96, 50, dxWave(96, 50, 18, 3.5, 3, p.d))).join('')
        + `<path d="${d}" stroke="${p.d}" stroke-width="28" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${p.b}" stroke-width="22.8" fill="none" stroke-linecap="round"/>` + dxFace(56, 66, 0.82, m);
    },
    acc: () => '<path d="M40 30 Q 60 4 80 30 Q 75 25 70 30 Q 65 25 60 30 Q 55 25 50 30 Q 45 25 40 30 Z" fill="#C792EA" stroke="#8A5BB0" stroke-width="2" stroke-linejoin="round"/><path d="M60 30 L 60 46 q 0 5 -5 5" stroke="#8A5BB0" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  },
  {
    id: 'chilly', nick: 'Chilly', name: 'Listeria monocytogenes', r: 2, pal: '#9FD8F2', shiny: '#F7D27A', habitats: ['brain', 'blood', 'gut'],
    lines: ['Fridge? Perfect.', 'Actin rockets, go!', 'Brrr, cozy.'],
    facts: [
      'I can grow at fridge temperature, so I hide in deli meats, soft cheeses and smoked fish.',
      'I\u2019m a gram-positive rod with tumbling motility, and I build actin \u201crockets\u201d to move from cell to cell.',
      'Pregnancy, newborns, older adults and weak immune systems put people at risk from me.',
      'Ampicillin covers me but cephalosporins don\u2019t, so ampicillin is added to empiric meningitis treatment for people at risk.',
      'In 2008, a Canadian outbreak of me was traced to ready-to-eat deli meats.',
    ],
    art: (p, m) => '<path d="M24 52 L 0 62 L 24 72 Z" fill="#F49AC1" opacity=".75"/><path d="M24 56 L 8 62 L 24 68 Z" fill="#F7C6DA"/>'
      + `<rect x="22" y="42" width="78" height="40" rx="20" ${body(p)}/>` + shine(38, 51, 9, 4, -8) + dxFace(62, 62, 1, m)
      + '<path d="M38 80 q 24 9 48 0 l 0 7 q -24 9 -48 0 z" fill="#E8826B"/><rect x="70" y="84" width="8" height="16" rx="2" fill="#E8826B"/>'
      + dxSparkle(108, 26, 5, '#fff') + dxSparkle(14, 26, 4, '#fff') + dxSparkle(104, 104, 3.5, '#fff'),
    acc: () => '<path d="M38 44 A 24 20 0 0 1 86 44 Z" fill="#C792EA" stroke="#8A5BB0" stroke-width="2"/><rect x="36" y="41" width="52" height="7" rx="3.5" fill="#fff" stroke="#8A5BB0" stroke-width="1.6"/><circle cx="62" cy="22" r="6" fill="#fff" stroke="#8A5BB0" stroke-width="1.6"/>',
  },
  {
    id: 'leafy', nick: 'Leafy', name: 'Giardia lamblia', r: 2, pal: '#BFE3A2', shiny: '#F5C1E0', habitats: ['gut'],
    lines: ['Yes, these are my nuclei.', 'Falling like a leaf!', 'Boil your water.'],
    facts: [
      'My two nuclei look like eyes, so I seem to have a face. I swim with a \u201cfalling leaf\u201d motion.',
      'I hold onto the small intestine with a sucking disc on my belly.',
      'I cause bloating and greasy, foul-smelling diarrhea. Campers call me \u201cbeaver fever\u201d.',
      'Metronidazole or tinidazole treats me. My cysts can survive standard chlorine levels, so backcountry water gets boiled or filtered.',
      'Antonie van Leeuwenhoek saw me in his own stool in 1681, one of the first microbes ever described.',
    ],
    art: (p, m) => {
      let s = [[34, 58, 180, 1], [86, 58, 0, 1], [30, 80, 200, 1], [90, 80, -20, 1]].map(([x, y, a]) => rot(a, x, y, dxWave(x, y, 22, 4, 3, p.d))).join('');
      s += rot(95, 52, 102, dxWave(52, 102, 14, 3, 2, p.d)) + rot(85, 68, 102, dxWave(68, 102, 14, 3, 2, p.d));
      s += `<path d="M60 14 C 98 14, 102 68, 60 106 C 18 68, 22 14, 60 14 Z" ${body(p)}/>` + shine(46, 28, 9, 5);
      const eye = (x, big) => m === 'joy' || m === 'sleepy' ? `<path d="M${x - 8} 50 q 8 ${m === 'joy' ? -8 : 5} 16 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` : `<ellipse cx="${x}" cy="48" rx="${big ? 10 : 9}" ry="${big ? 13 : 11}" fill="${INK}"/><circle cx="${x + 3}" cy="43" r="3.4" fill="#fff"/>`;
      s += eye(46, m === 'wow') + eye(74, m === 'wow');
      s += `<ellipse cx="60" cy="74" rx="15" ry="9" fill="${dxShade(p.b, 0.35)}" stroke="${p.d}" stroke-width="1.4"/>`;
      s += m === 'sad' ? `<path d="M54 76 q 6 -4 12 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>` : `<path d="M54 72 q 6 6 12 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      return s + '<ellipse cx="34" cy="64" rx="5" ry="3" fill="#FF8FA3" opacity=".55"/><ellipse cx="86" cy="64" rx="5" ry="3" fill="#FF8FA3" opacity=".55"/>';
    },
    acc: () => '<g transform="rotate(25 70 22)"><path d="M66 22 C 70 10, 88 10, 92 18 C 84 28, 72 28, 66 22 Z" fill="#E8A04C" stroke="#B87A2E" stroke-width="1.8"/><path d="M68 22 Q 80 18 90 18" stroke="#B87A2E" stroke-width="1.2" fill="none"/></g>',
  },
  {
    id: 'cordy', nick: 'Cordy', name: 'Mycobacterium tuberculosis', r: 3, pal: '#E0607E', shiny: '#7FC8E8', habitats: ['lungs'],
    lines: ['Acid-fast, slow life.', 'Waxy and wise.', 'See you in 6 weeks.'],
    facts: [
      'My waxy mycolic acid coat makes me acid-fast, so I hold onto the red stain.',
      'I divide only about once a day, so my cultures can take weeks to grow.',
      'When I reactivate, I like the upper lobes and can hollow out cavities.',
      'Treatment is four drugs (RIPE) for two months, then rifampin and isoniazid for four more.',
      'Robert Koch announced my discovery on March 24, 1882, which is now World TB Day.',
    ],
    art: (p, m) => rot(-14, 50, 40, `<rect x="16" y="28" width="66" height="22" rx="11" fill="${p.b}" stroke="#FFF3D6" stroke-width="7" opacity=".9"/><rect x="16" y="28" width="66" height="22" rx="11" fill="none" stroke="${p.d}" stroke-width="2.2"/>`)
      + rot(-8, 62, 72, `<rect x="16" y="54" width="92" height="36" rx="18" fill="${p.b}" stroke="#FFF3D6" stroke-width="8"/><rect x="16" y="54" width="92" height="36" rx="18" fill="none" stroke="${p.d}" stroke-width="2.6"/>` + shine(34, 63, 10, 4, 0))
      + dxFace(64, 72, 1, m),
    acc: () => '<path d="M50 50 L 62 44 L 78 50 L 62 56 Z" fill="#2B2530"/><rect x="58" y="50" width="8" height="6" fill="#2B2530"/><path d="M76 50 l 0 9" stroke="#F2C14E" stroke-width="2"/><circle cx="76" cy="60" r="2.2" fill="#F2C14E"/>',
  },
  {
    id: 'twirl', nick: 'Twirl', name: 'Treponema pallidum', r: 3, pal: '#E7A3F0', shiny: '#A3F0C8', habitats: ['skin', 'brain', 'blood'],
    lines: ['Guess who I am today.', 'Corkscrew coming through.', 'No agar for me.'],
    facts: [
      'I\u2019m a thin corkscrew that can\u2019t be grown on routine lab media.',
      'I\u2019m too thin to see on a gram stain, so I\u2019m spotted with darkfield microscopy or found with blood tests.',
      'They call me \u201cthe great imitator\u201d, and my secondary stage can bring a rash on the palms and soles.',
      'Benzathine penicillin G still treats me. A fever in the first day of treatment can be a Jarisch-Herxheimer reaction.',
      'My whole genome was sequenced in 1998, yet I still won\u2019t grow on ordinary lab media.',
    ],
    art: (p, m) => dxWave(4, 72, 84, 13, 9, p.d, 12) + dxWave(4, 72, 84, 13, 9, p.b, 7.5) + ball(98, 66, 16, p) + dxFace(98, 67, 0.62, m),
    acc: () => '<path d="M84 63 q 7 -7 14 -2 q 7 -5 14 2 q -3 8 -9 6 q -5 -3 -5 0 q 0 -3 -5 0 q -6 2 -9 -6 z" fill="#2B2530"/><circle cx="91" cy="64" r="2.4" fill="#E7A3F0"/><circle cx="105" cy="64" r="2.4" fill="#E7A3F0"/>',
  },
  {
    id: 'ringo', nick: 'Ringo', name: 'Plasmodium falciparum', r: 3, pal: '#9A6FD0', shiny: '#5FC4A8', habitats: ['blood'],
    lines: ['Home sweet RBC.', 'Ring, ring!', 'Mosquito taxi, please.'],
    facts: [
      'Female Anopheles mosquitoes carry me. I spend part of my life in the liver and part inside red blood cells.',
      'On a thin smear I show up as rings, often several per cell, and as banana-shaped gametocytes.',
      'I cause the deadliest malaria. A fever in a returning traveller is malaria until proven otherwise.',
      'Severe malaria from me is treated with IV artesunate.',
      'Sickle cell trait protects against severe disease from me, which is why it\u2019s common where I\u2019m common.',
    ],
    art: (p, m) => '<circle cx="60" cy="64" r="48" fill="#F6B2AE" stroke="#D98680" stroke-width="2.4"/><circle cx="60" cy="64" r="20" fill="#F9CFCB"/>' + shine(36, 36, 12, 6)
      + `<circle cx="62" cy="62" r="22" fill="none" stroke="${p.d}" stroke-width="10"/><circle cx="62" cy="62" r="22" fill="none" stroke="${p.b}" stroke-width="6.5"/><circle cx="80" cy="45" r="8" fill="${dxShade(p.b, -0.35)}"/>` + dxFace(62, 63, 0.7, m),
    acc: () => '<g transform="translate(96 18)"><ellipse cx="0" cy="0" rx="7" ry="3.4" fill="#5B6964"/><ellipse cx="-3" cy="-5" rx="5" ry="3" fill="#E3EEF2" opacity=".85"/><ellipse cx="3" cy="-5" rx="5" ry="3" fill="#E3EEF2" opacity=".85"/><path d="M-4 2 l -3 6 M0 3 l 0 7 M4 2 l 3 6 M-7 0 l -6 1" stroke="#5B6964" stroke-width="1.2" fill="none"/><circle cx="-6" cy="-1" r="1.2" fill="#fff"/></g>',
  },
  {
    id: 'comma', nick: 'Comma', name: 'Vibrio cholerae', r: 3, pal: '#7FD6D0', shiny: '#F2B06A', habitats: ['gut'],
    lines: ['Salty and sassy.', 'Surf\u2019s up!', 'Pass the ORS.'],
    facts: [
      'I\u2019m a curved, comma-shaped rod with a single flagellum, and I love salty water.',
      'My toxin keeps cAMP switched on in gut cells, which pours out litres of \u201crice-water\u201d stool.',
      'I grow as yellow colonies on TCBS agar.',
      'Oral rehydration solution is the most important treatment for me.',
      'In 1854, John Snow traced a London outbreak of me to the Broad Street pump and had its handle removed.',
    ],
    art: (p, m) => {
      const d = 'M38 26 C 94 20, 100 84, 42 94';
      return rot(150, 42, 94, dxWave(42, 94, 26, 5, 4, p.d, 2.6)) + `<path d="${d}" stroke="${p.d}" stroke-width="34" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${p.b}" stroke-width="28.8" fill="none" stroke-linecap="round"/>` + shine(54, 24, 10, 4, 0) + dxFace(78, 58, 0.9, m);
    },
    back: () => '<g transform="rotate(-12 60 108)"><ellipse cx="60" cy="108" rx="54" ry="9" fill="#F2C14E" stroke="#B8862B" stroke-width="2"/><path d="M14 108 L 106 108" stroke="#E8826B" stroke-width="3"/></g>',
    acc: () => '',
  },
  {
    id: 'bubo', nick: 'Bubo', name: 'Yersinia pestis', r: 4, pal: '#B9A0E0', shiny: '#F2D27A', habitats: ['blood', 'lungs', 'skin'],
    lines: ['Safety pin chic.', 'My flea and me.', 'History buff.'],
    facts: [
      'Fleas carry me from rodents to people.',
      'My bipolar staining makes me look like a safety pin.',
      'I come in bubonic, septicemic and pneumonic forms. Only the pneumonic form spreads from person to person, by droplets.',
      'Gentamicin, streptomycin, a fluoroquinolone or doxycycline treats me.',
      'The Black Death of the 1300s was me. Alexandre Yersin identified me in 1894.',
    ],
    art: (p, m) => `<rect x="12" y="42" width="96" height="42" rx="21" ${body(p)}/><ellipse cx="32" cy="63" rx="11" ry="15" fill="${dxShade(p.b, -0.35)}" opacity=".75"/><ellipse cx="88" cy="63" rx="11" ry="15" fill="${dxShade(p.b, -0.35)}" opacity=".75"/>` + shine(30, 50, 8, 3, -8) + dxFace(60, 63, 1, m)
      + '<path d="M40 40 L 44 26 L 52 34 L 60 22 L 68 34 L 76 26 L 80 40 Z" fill="#F2C14E" stroke="#B8862B" stroke-width="2" stroke-linejoin="round"/>',
    acc: () => '<g transform="translate(100 22)"><ellipse cx="0" cy="0" rx="8" ry="6" fill="#8A5A3A"/><circle cx="7" cy="-3" r="3.4" fill="#8A5A3A"/><path d="M-4 5 l -3 6 M1 6 l 0 6 M5 5 l 4 6" stroke="#5E3C26" stroke-width="1.6" fill="none"/><circle cx="8" cy="-4" r="1" fill="#fff"/></g>',
  },
  {
    id: 'bullet', nick: 'Bullet', name: 'Rabies virus', r: 4, pal: '#9FB3C8', shiny: '#F0A3A3', habitats: ['brain'],
    lines: ['Nerves of steel.', 'Bats are my friends.', 'Get your PEP!'],
    facts: [
      'I\u2019m a bullet-shaped virus that travels up nerves to reach the brain.',
      'Inside neurons I can leave clumps called Negri bodies.',
      'In Canada, bats are my main source, and a bat bite can be too small to notice.',
      'After an exposure: wash the wound, then give rabies immune globulin and a vaccine series. Once symptoms start, I\u2019m almost always fatal.',
      'In 1885, Louis Pasteur gave the first rabies vaccine to a boy named Joseph Meister.',
    ],
    art: (p, m) => {
      let s = '';
      for (let y = 52; y <= 100; y += 8) s += `<line x1="34" y1="${y}" x2="26" y2="${y}" stroke="${p.d}" stroke-width="3"/><circle cx="25" cy="${y}" r="2.6" fill="#F2C14E"/><line x1="86" y1="${y}" x2="94" y2="${y}" stroke="${p.d}" stroke-width="3"/><circle cx="95" cy="${y}" r="2.6" fill="#F2C14E"/>`;
      return s + `<path d="M34 104 L 34 54 A 26 26 0 0 1 86 54 L 86 104 Z" ${body(p)} stroke-linejoin="round"/>` + shine(46, 42, 7, 4) + dxFace(60, 66, 1, m)
        + '<path d="M44 30 L 47 18 L 54 25 L 60 14 L 66 25 L 73 18 L 76 30 Z" fill="#F2C14E" stroke="#B8862B" stroke-width="2" stroke-linejoin="round"/>';
    },
    back: () => '<path d="M34 62 C 18 44, 4 52, 2 64 C 8 62, 12 66, 12 72 C 16 68, 22 70, 24 76 C 26 70, 32 70, 34 74 Z" fill="#5B6964" stroke="#3B4845" stroke-width="2"/><path d="M86 62 C 102 44, 116 52, 118 64 C 112 62, 108 66, 108 72 C 104 68, 98 70, 96 76 C 94 70, 88 70, 86 74 Z" fill="#5B6964" stroke="#3B4845" stroke-width="2"/>',
    acc: () => '',
  },
];
DEX.forEach(m => { m.media = m.media || []; });
const DEX_BY_ID = Object.fromEntries(DEX.map(m => [m.id, m]));

// Level from copies found.
function dexLevel(copies) { let lv = 0; DEX_LEVELS.forEach((need, i) => { if (copies >= need) lv = i + 1; }); return lv; }
function dexNextNeed(copies) { const lv = dexLevel(copies); return lv >= DEX_LEVELS.length ? null : DEX_LEVELS[lv]; }

// The drawing at a given level: level 3 adds the accessory (or a back piece for some), level 5 the shiny colours and a glow.
function dexSVG(m, { level = 1, mood = 'happy', silhouette = false, cls = '' } = {}) {
  const shiny = level >= 5;
  const b = shiny ? m.shiny : m.pal;
  const p = { b, d: dxShade(b, -0.4) };
  let s = '';
  if (shiny) s += '<circle cx="60" cy="62" r="56" fill="#FFF6D6" opacity=".55"/><circle cx="60" cy="62" r="46" fill="#FFF6D6" opacity=".5"/>';
  if (level >= 3 && m.back) s += m.back(p);
  s += m.art(p, mood);
  if (level >= 3 && m.acc) s += m.acc(p);
  if (shiny) s += dxSparkle(10, 14, 7) + dxSparkle(110, 18, 5) + dxSparkle(108, 106, 6) + dxSparkle(12, 104, 4, '#fff');
  return `<svg class="mic ${cls} ${silhouette ? 'sil' : ''}" viewBox="0 0 120 120" role="img" aria-label="${silhouette ? 'Not found yet' : `${m.nick}, ${m.name}`}">${s}</svg>`;
}
