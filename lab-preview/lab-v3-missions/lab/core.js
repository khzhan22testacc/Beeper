'use strict';
// Beeper Lab, shared by every prototype: the microbe roster, original cute art drawn as SVG,
// petri dish drawings and small helpers. No network, no money: everything lives on the phone.

const RARITY = {
  1: { name: 'Common', stars: '\u2605', cls: 'r1' },
  2: { name: 'Uncommon', stars: '\u2605\u2605', cls: 'r2' },
  3: { name: 'Rare', stars: '\u2605\u2605\u2605', cls: 'r3' },
  4: { name: 'Legendary', stars: '\u2605\u2605\u2605\u2605', cls: 'r4' },
};

// media: which culture plates can grow it (used by the incubator prototype).
// sets: themed albums (used by the daily rounds prototype).
const MICROBES = [
  // ---- Common ----
  { id: 'saur', name: 'Staphylococcus aureus', nick: 'Goldie', r: 1, shape: 'cluster', color: '#F2C14E', media: ['blood'], sets: ['eskape', 'skin'],
    fact: 'Its golden colour comes from the pigment staphyloxanthin, which also helps it survive attack by neutrophils.' },
  { id: 'sepi', name: 'Staphylococcus epidermidis', nick: 'Epi', r: 1, shape: 'cluster', color: '#F3EEDC', media: ['blood'], sets: ['skin'],
    fact: 'Lives on everyone\u2019s skin and is the classic blood culture contaminant, but it also forms biofilm on lines and prosthetic joints.' },
  { id: 'ecol', name: 'Escherichia coli', nick: 'Cole', r: 1, shape: 'rod', color: '#F49AC1', flag: true, media: ['mac', 'blood'], sets: ['gut'],
    fact: 'Most strains are harmless gut residents, and it is the most common cause of urinary tract infection.' },
  { id: 'spne', name: 'Streptococcus pneumoniae', nick: 'Lancey', r: 1, shape: 'diplo', color: '#9AD0A8', media: ['blood', 'choc'], sets: ['resp'],
    fact: 'The most common bacterial cause of community-acquired pneumonia. Its polysaccharide capsule is what the vaccines target.' },
  { id: 'spyo', name: 'Streptococcus pyogenes', nick: 'Chainy', r: 1, shape: 'chain', color: '#E8826B', media: ['blood'], sets: ['skin'],
    fact: 'Group A strep causes strep throat and, rarely, necrotizing fasciitis. It is still reliably susceptible to penicillin.' },
  { id: 'efcm', name: 'Enterococcus faecium', nick: 'Fae', r: 1, shape: 'diplo', color: '#B9D77A', media: ['blood'], sets: ['eskape', 'gut'],
    fact: 'Enterococci are intrinsically resistant to cephalosporins, and most vancomycin-resistant enterococci are E. faecium.' },
  { id: 'calb', name: 'Candida albicans', nick: 'Bud', r: 1, shape: 'budding', color: '#FFF2C7', media: ['sab', 'blood'], sets: ['fungi'],
    fact: 'Switches between yeast and hyphal forms. A positive germ tube test points to C. albicans.' },
  { id: 'kpne', name: 'Klebsiella pneumoniae', nick: 'Mucy', r: 1, shape: 'rod', color: '#F7B2D4', halo: true, media: ['mac'], sets: ['eskape', 'resp'],
    fact: 'Its thick capsule makes very mucoid colonies. Hypervirulent strains stretch into a long string when touched with a loop.' },
  { id: 'rhin', name: 'Rhinovirus', nick: 'Sniffles', r: 1, shape: 'icosa', color: '#8FD3E8', media: ['cell'], sets: ['virus', 'resp'],
    fact: 'The most common cause of the common cold. It replicates best at about 33 \u00b0C, the temperature inside the nose.' },
  { id: 'flua', name: 'Influenza A', nick: 'Spike', r: 1, shape: 'spiky', color: '#A7B8F0', media: ['cell'], sets: ['virus', 'resp'],
    fact: 'Its haemagglutinin and neuraminidase surface proteins are the H and N in names like H1N1.' },
  { id: 'hinf', name: 'Haemophilus influenzae', nick: 'Hemi', r: 1, shape: 'cocco', color: '#F6A8B8', media: ['choc'], sets: ['resp'],
    fact: 'Needs factors X (haemin) and V (NAD) to grow, which is why it grows on chocolate agar.' },
  { id: 'pmir', name: 'Proteus mirabilis', nick: 'Swarm', r: 1, shape: 'rod', color: '#F2D3A0', flag: true, media: ['mac', 'blood'], sets: ['gut'],
    fact: 'Swarms across agar in waves, and its urease drives struvite kidney stones.' },
  // ---- Uncommon ----
  { id: 'paer', name: 'Pseudomonas aeruginosa', nick: 'Pyo', r: 2, shape: 'rod', color: '#5FC4A8', flag: true, media: ['mac', 'blood'], sets: ['eskape'],
    fact: 'Makes the blue-green pigment pyocyanin, and its colonies have a grape-like smell.' },
  { id: 'lmon', name: 'Listeria monocytogenes', nick: 'Chilly', r: 2, shape: 'rod', color: '#9FD8F2', scarf: true, media: ['blood'], sets: ['neuro'],
    fact: 'Grows at fridge temperature, so it hides in deli meats and soft cheeses. Ampicillin covers it; cephalosporins do not.' },
  { id: 'cdif', name: 'Clostridioides difficile', nick: 'Spore', r: 2, shape: 'rod', color: '#C9B28F', spore: true, media: ['blood'], sets: ['gut'],
    fact: 'Its spores survive alcohol hand rub, which is why soap and water is used after caring for patients with it.' },
  { id: 'hpyl', name: 'Helicobacter pylori', nick: 'Corky', r: 2, shape: 'spiral', color: '#E6A15C', media: ['choc'], sets: ['spiral', 'gut'],
    fact: 'Makes urease to buffer stomach acid. Barry Marshall drank a culture of it to show it causes gastritis.' },
  { id: 'nmen', name: 'Neisseria meningitidis', nick: 'Bean', r: 2, shape: 'kidney', color: '#F0A0A0', media: ['choc'], sets: ['neuro'],
    fact: 'Gram-negative kidney-bean pairs. Close contacts of a case get antibiotic prophylaxis.' },
  { id: 'afum', name: 'Aspergillus fumigatus', nick: 'Fuzz', r: 2, shape: 'mold', color: '#9BC48A', media: ['sab'], sets: ['fungi'],
    fact: 'Septate hyphae branch at acute angles. Galactomannan is a blood and BAL marker for invasive disease.' },
  { id: 'cneo', name: 'Cryptococcus neoformans', nick: 'Halo', r: 2, shape: 'yeast', color: '#F4E4B8', halo: true, media: ['sab'], sets: ['fungi', 'neuro'],
    fact: 'Its thick capsule shows as a clear halo on India ink. In advanced HIV it causes meningitis.' },
  { id: 'glam', name: 'Giardia lamblia', nick: 'Leafy', r: 2, shape: 'tear', color: '#C7E9B0', media: ['smear'], sets: ['gut'],
    fact: 'Its two nuclei make it look like it has a face. It moves with a \u201cfalling leaf\u201d motion and spreads in contaminated water.' },
  { id: 'abau', name: 'Acinetobacter baumannii', nick: 'Acky', r: 2, shape: 'cocco', color: '#D7C3F0', media: ['mac'], sets: ['eskape'],
    fact: 'Survives for weeks on dry hospital surfaces, and carbapenem-resistant strains are a major ICU problem.' },
  { id: 'eclo', name: 'Enterobacter cloacae', nick: 'Clo', r: 2, shape: 'rod', color: '#F5C6A5', flag: true, media: ['mac'], sets: ['eskape', 'gut'],
    fact: 'Carries an AmpC beta-lactamase that can switch on during third-generation cephalosporin treatment.' },
  { id: 'bfra', name: 'Bacteroides fragilis', nick: 'Frag', r: 2, shape: 'cocco', color: '#B7A6D9', media: ['blood'], sets: ['gut'],
    fact: 'The main anaerobe of the colon and a usual player in intra-abdominal abscesses; metronidazole covers it.' },
  { id: 'vzv', name: 'Varicella-zoster virus', nick: 'Shingle', r: 2, shape: 'icosa', color: '#F7C6CF', media: ['cell'], sets: ['virus', 'neuro', 'skin'],
    fact: 'After chickenpox it stays dormant in sensory ganglia and can return decades later as shingles.' },
  { id: 'phag', name: 'Bacteriophage', nick: 'Lander', r: 2, shape: 'phage', color: '#C3CCDA', media: ['cell'], sets: ['virus'],
    fact: 'Viruses that infect bacteria. They are the most abundant biological entities on Earth.' },
  { id: 'mpne', name: 'Mycoplasma pneumoniae', nick: 'Wobbly', r: 2, shape: 'wobbly', color: '#F3B6E2', media: ['smear'], sets: ['resp'],
    fact: 'Has no cell wall, so beta-lactams do nothing to it. It can cause cold agglutinins.' },
  // ---- Rare ----
  { id: 'mtb', name: 'Mycobacterium tuberculosis', nick: 'Cordy', r: 3, shape: 'acidfast', color: '#E0607E', media: ['smear'], sets: ['resp'],
    fact: 'Its waxy mycolic acid wall makes it acid-fast, and cultures can take weeks to grow.' },
  { id: 'tpal', name: 'Treponema pallidum', nick: 'Twirl', r: 3, shape: 'spirochete', color: '#E7A3F0', media: ['smear'], sets: ['spiral', 'neuro'],
    fact: 'Can\u2019t be grown on routine media, so syphilis is diagnosed with serology.' },
  { id: 'bbur', name: 'Borrelia burgdorferi', nick: 'Ticky', r: 3, shape: 'spirochete', color: '#90C2F0', media: ['smear'], sets: ['spiral', 'zoo'],
    fact: 'Spread by Ixodes ticks. The expanding erythema migrans rash is the classic early sign of Lyme disease.' },
  { id: 'noca', name: 'Nocardia', nick: 'Branchy', r: 3, shape: 'branch', color: '#E8C07A', media: ['blood', 'sab'], sets: ['resp'],
    fact: 'Branching and weakly acid-fast. It causes lung and brain abscesses, often treated with TMP-SMX.' },
  { id: 'vcho', name: 'Vibrio cholerae', nick: 'Comma', r: 3, shape: 'comma', color: '#7FD6D0', media: ['mac'], sets: ['spiral', 'gut'],
    fact: 'A comma-shaped rod that causes rice-water stool. Treatment is mostly fluids.' },
  { id: 'lpne', name: 'Legionella pneumophila', nick: 'Tower', r: 3, shape: 'rod', color: '#A5E3C0', slim: true, media: ['choc'], sets: ['resp'],
    fact: 'Lives in water systems and cooling towers. The urine antigen test detects serogroup 1 only.' },
  { id: 'pfal', name: 'Plasmodium falciparum', nick: 'Ringo', r: 3, shape: 'ring', color: '#9A6FD0', media: ['smear'], sets: ['zoo'],
    fact: 'Makes banana-shaped gametocytes and can cause severe malaria with very high parasitaemia.' },
  { id: 'tgon', name: 'Toxoplasma gondii', nick: 'Kitty', r: 3, shape: 'crescent', color: '#F6B48F', media: ['smear'], sets: ['zoo', 'neuro'],
    fact: 'Cats are its definitive host. Infected rodents lose their fear of cat odour.' },
  { id: 'caur', name: 'Candida auris', nick: 'Auris', r: 3, shape: 'yeast', color: '#D9D2F5', media: ['sab'], sets: ['fungi'],
    fact: 'A multidrug-resistant yeast that spreads in hospitals and persists on surfaces for weeks.' },
  { id: 'hcap', name: 'Histoplasma capsulatum', nick: 'Cave', r: 3, shape: 'budding', color: '#CBB89A', media: ['sab'], sets: ['fungi', 'resp'],
    fact: 'Found in soil with bird and bat droppings, including the St. Lawrence, Ohio and Mississippi River valleys.' },
  { id: 'hiv', name: 'HIV', nick: 'Retro', r: 3, shape: 'spiky', color: '#F19A9A', media: ['cell'], sets: ['virus'],
    fact: 'A retrovirus: its reverse transcriptase copies RNA into DNA, the target of NRTIs and NNRTIs.' },
  // ---- Legendary ----
  { id: 'ypes', name: 'Yersinia pestis', nick: 'Bubo', r: 4, shape: 'pin', color: '#B9A0E0', media: ['mac', 'blood'], sets: ['zoo'],
    fact: 'Flea-borne cause of plague. Bipolar staining gives it a \u201csafety pin\u201d look.' },
  { id: 'rabv', name: 'Rabies virus', nick: 'Bullet', r: 4, shape: 'bullet', color: '#9FB3C8', media: ['cell'], sets: ['virus', 'zoo', 'neuro'],
    fact: 'Bullet-shaped and almost always fatal once symptoms start, yet post-exposure prophylaxis prevents it.' },
  { id: 'bpse', name: 'Burkholderia pseudomallei', nick: 'Mellie', r: 4, shape: 'pin', color: '#E3C48E', media: ['mac', 'blood'], sets: ['resp'],
    fact: 'Causes melioidosis, from soil in Southeast Asia and northern Australia, and needs months of eradication therapy.' },
  { id: 'bant', name: 'Bacillus anthracis', nick: 'Boxcar', r: 4, shape: 'boxcar', color: '#D8D8C8', media: ['blood'], sets: ['zoo'],
    fact: 'Box-car shaped rods that form \u201cMedusa head\u201d colonies on blood agar.' },
  { id: 'nfow', name: 'Naegleria fowleri', nick: 'Brainy', r: 4, shape: 'amoeba', color: '#F5A6C9', media: ['smear'], sets: ['neuro'],
    fact: 'A warm freshwater amoeba that enters through the nose and causes primary amoebic meningoencephalitis.' },
  { id: 'ebov', name: 'Ebola virus', nick: 'Noodle', r: 4, shape: 'filament', color: '#C7A6E8', media: ['cell'], sets: ['virus', 'zoo'],
    fact: 'A filamentous virus that often curls into a \u201cshepherd\u2019s crook\u201d under the electron microscope.' },
];
const MICROBE_BY_ID = Object.fromEntries(MICROBES.map(m => [m.id, m]));

// ---------- Art ----------
function shadeHex(hex, amt) { // amt < 0 darkens, > 0 lightens
  const n = parseInt(hex.slice(1), 16);
  const ch = s => { const c = (n >> s) & 255; return Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt))); };
  return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('');
}
const FACE_INK = '#2B2530';
function faceSVG(cx, cy, s = 1, mood = 'happy') {
  const ex = 7 * s, ey = -2 * s, er = 3.3 * s;
  let eyes;
  if (mood === 'sleepy') {
    eyes = [-1, 1].map(d => `<path d="M${cx + d * ex - 3.5 * s} ${cy + ey} q ${3.5 * s} ${2.6 * s} ${7 * s} 0" stroke="${FACE_INK}" stroke-width="${1.6 * s}" fill="none" stroke-linecap="round"/>`).join('');
  } else if (mood === 'joy') {
    eyes = [-1, 1].map(d => `<path d="M${cx + d * ex - 3.5 * s} ${cy + ey + 1 * s} q ${3.5 * s} ${-4 * s} ${7 * s} 0" stroke="${FACE_INK}" stroke-width="${1.7 * s}" fill="none" stroke-linecap="round"/>`).join('');
  } else {
    eyes = [-1, 1].map(d => `<ellipse cx="${cx + d * ex}" cy="${cy + ey}" rx="${er}" ry="${er * 1.15}" fill="${FACE_INK}"/><circle cx="${cx + d * ex + 1.1 * s}" cy="${cy + ey - 1.3 * s}" r="${1.1 * s}" fill="#fff"/>`).join('');
  }
  const mouth = `<path d="M${cx - 3.2 * s} ${cy + 4.5 * s} q ${3.2 * s} ${3.4 * s} ${6.4 * s} 0" stroke="${FACE_INK}" stroke-width="${1.5 * s}" fill="none" stroke-linecap="round"/>`;
  const blush = [-1, 1].map(d => `<ellipse cx="${cx + d * 11.5 * s}" cy="${cy + 3.5 * s}" rx="${3.4 * s}" ry="${2.1 * s}" fill="#FF8FA3" opacity=".55"/>`).join('');
  return eyes + blush + mouth;
}
function blob(m) { const c = m.color; return `fill="${c}" stroke="${shadeHex(c, -0.35)}" stroke-width="2.2"`; }
function wavy(x, y, len, amp, n, color, w = 1.8) {
  let d = `M${x} ${y}`; const step = len / n;
  for (let i = 0; i < n; i++) d += ` q ${step / 2} ${(i % 2 ? -1 : 1) * amp} ${step} 0`;
  return `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
}
const SHAPES = {
  cluster: (m, mood) => {
    const b = blob(m);
    return [[30, 36, 14], [66, 34, 14], [28, 64, 13], [72, 64, 13], [50, 76, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${b}/>`).join('')
      + `<circle cx="50" cy="50" r="22" ${b}/>` + faceSVG(50, 51, 1, mood);
  },
  diplo: (m, mood) => { const b = blob(m); return `<ellipse cx="31" cy="52" rx="19" ry="16" ${b}/><ellipse cx="69" cy="52" rx="19" ry="16" ${b}/>` + faceSVG(31, 53, 0.62, mood) + faceSVG(69, 53, 0.62, mood === 'sleepy' ? 'happy' : 'sleepy'); },
  kidney: (m, mood) => {
    const b = blob(m);
    return `<path d="M47 26 C 16 22, 14 80, 47 76 C 40 62, 40 40, 47 26 Z" ${b}/><path d="M53 26 C 84 22, 86 80, 53 76 C 60 62, 60 40, 53 26 Z" ${b}/>`
      + faceSVG(32, 52, 0.55, mood) + faceSVG(68, 52, 0.55, 'joy');
  },
  chain: (m, mood) => { const b = blob(m); return [[14, 66, 9], [30, 60, 10], [48, 55, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${b}/>`).join('') + `<circle cx="72" cy="48" r="19" ${b}/>` + faceSVG(72, 49, 0.85, mood); },
  rod: (m, mood) => {
    const b = blob(m), dk = shadeHex(m.color, -0.35);
    const h = m.slim ? 26 : 36, y = 50 - h / 2;
    let s = '';
    if (m.halo) s += `<rect x="6" y="${y - 10}" width="88" height="${h + 20}" rx="${(h + 20) / 2}" fill="#fff" opacity=".35" stroke="${dk}" stroke-dasharray="3 4" stroke-width="1.5"/>`;
    if (m.flag) s += wavy(84, 44, 14, 4, 2, dk) + wavy(84, 56, 14, 4, 2, dk) + wavy(2, 50, 14, 4, 2, dk);
    s += `<rect x="16" y="${y}" width="68" height="${h}" rx="${h / 2}" ${b}/>`;
    if (m.spore) s += `<ellipse cx="74" cy="50" rx="7" ry="9" fill="#fff" stroke="${dk}" stroke-width="1.5"/>`;
    s += faceSVG(m.spore ? 46 : 50, 51, m.slim ? 0.75 : 0.95, mood);
    if (m.scarf) s += `<path d="M30 ${y + h - 4} q 20 8 40 0 l 0 6 q -20 8 -40 0 z" fill="#E8826B"/><rect x="58" y="${y + h}" width="7" height="12" rx="2" fill="#E8826B"/>`;
    return s;
  },
  cocco: (m, mood) => `<rect x="24" y="32" width="52" height="38" rx="18" ${blob(m)}/>` + faceSVG(50, 52, 0.9, mood),
  pin: (m, mood) => {
    const dk = shadeHex(m.color, -0.45);
    return `<rect x="14" y="32" width="72" height="36" rx="18" ${blob(m)}/><ellipse cx="26" cy="50" rx="8" ry="12" fill="${dk}" opacity=".7"/><ellipse cx="74" cy="50" rx="8" ry="12" fill="${dk}" opacity=".7"/>` + faceSVG(50, 51, 0.85, mood);
  },
  boxcar: (m, mood) => { const b = blob(m); return [6, 36, 66].map(x => `<rect x="${x}" y="36" width="28" height="30" rx="5" ${b}/>`).join('') + faceSVG(50, 52, 0.62, mood) + faceSVG(20, 52, 0.45, 'sleepy') + faceSVG(80, 52, 0.45, 'sleepy'); },
  acidfast: (m, mood) => {
    const b = blob(m);
    return `<rect x="14" y="24" width="64" height="20" rx="10" transform="rotate(-10 46 34)" ${b}/><rect x="22" y="48" width="66" height="26" rx="13" transform="rotate(-8 55 61)" ${b}/>` + faceSVG(55, 61, 0.75, mood);
  },
  spiral: (m, mood) => {
    const dk = shadeHex(m.color, -0.35);
    return wavy(82, 32, 12, 3, 2, dk) + wavy(82, 40, 12, 3, 2, dk)
      + `<path d="M18 62 C 26 30, 44 30, 50 50 S 72 70, 82 36" stroke="${dk}" stroke-width="22" fill="none" stroke-linecap="round"/>`
      + `<path d="M18 62 C 26 30, 44 30, 50 50 S 72 70, 82 36" stroke="${m.color}" stroke-width="17.6" fill="none" stroke-linecap="round"/>` + faceSVG(50, 50, 0.7, mood);
  },
  comma: (m, mood) => {
    const dk = shadeHex(m.color, -0.35);
    return wavy(30, 76, 22, 4, 3, dk) + `<path d="M34 26 C 80 22, 84 72, 36 76" stroke="${dk}" stroke-width="26" fill="none" stroke-linecap="round"/>`
      + `<path d="M34 26 C 80 22, 84 72, 36 76" stroke="${m.color}" stroke-width="21.6" fill="none" stroke-linecap="round"/>` + faceSVG(66, 50, 0.72, mood);
  },
  spirochete: (m, mood) => {
    const dk = shadeHex(m.color, -0.35);
    return wavy(6, 56, 76, 11, 8, dk, 8) + wavy(6, 56, 76, 11, 8, m.color, 5) + `<circle cx="84" cy="54" r="12" ${blob(m)}/>` + faceSVG(84, 55, 0.5, mood);
  },
  yeast: (m, mood) => {
    let s = '';
    if (m.halo) s += `<circle cx="50" cy="52" r="42" fill="#fff" opacity=".4" stroke="${shadeHex(m.color, -0.35)}" stroke-dasharray="3 4" stroke-width="1.5"/>`;
    return s + `<ellipse cx="50" cy="52" rx="27" ry="23" ${blob(m)}/>` + faceSVG(50, 53, 1, mood);
  },
  budding: (m, mood) => `<ellipse cx="76" cy="28" rx="13" ry="11" ${blob(m)}/><ellipse cx="46" cy="56" rx="28" ry="24" ${blob(m)}/>` + faceSVG(46, 57, 1, mood) + faceSVG(76, 29, 0.38, 'sleepy'),
  mold: (m, mood) => {
    const dk = shadeHex(m.color, -0.35), b = blob(m);
    let s = `<path d="M50 96 L50 62 M50 80 L30 92 M50 74 L72 90" stroke="${dk}" stroke-width="6" stroke-linecap="round"/>`;
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i * 0.1125); s += `<circle cx="${50 + Math.cos(a) * 30}" cy="${44 + Math.sin(a) * 30}" r="5" ${b}/><circle cx="${50 + Math.cos(a) * 39}" cy="${44 + Math.sin(a) * 39}" r="4" ${b}/>`; }
    return s + `<circle cx="50" cy="46" r="21" ${b}/>` + faceSVG(50, 47, 0.9, mood);
  },
  branch: (m, mood) => {
    const dk = shadeHex(m.color, -0.35), d = 'M12 78 L44 56 L84 30 M44 56 L60 86 M64 43 L70 12 M26 68 L18 44';
    return `<path d="${d}" stroke="${dk}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${m.color}" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="44" cy="56" r="16" ${blob(m)}/>` + faceSVG(44, 57, 0.66, mood);
  },
  spiky: (m, mood) => {
    const dk = shadeHex(m.color, -0.35); let s = '';
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, x1 = 50 + Math.cos(a) * 26, y1 = 50 + Math.sin(a) * 26, x2 = 50 + Math.cos(a) * 39, y2 = 50 + Math.sin(a) * 39; s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${dk}" stroke-width="2.5"/><circle cx="${x2}" cy="${y2}" r="${i % 2 ? 3.5 : 4.5}" fill="${i % 2 ? '#F2C14E' : m.color}" stroke="${dk}" stroke-width="1.4"/>`; }
    return s + `<circle cx="50" cy="50" r="28" ${blob(m)}/>` + faceSVG(50, 51, 1, mood);
  },
  icosa: (m, mood) => {
    const pts = Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + (i / 6) * Math.PI * 2; return `${50 + Math.cos(a) * 33},${50 + Math.sin(a) * 33}`; }).join(' ');
    return `<polygon points="${pts}" ${blob(m)} stroke-linejoin="round"/>` + faceSVG(50, 51, 1, mood);
  },
  phage: (m, mood) => {
    const dk = shadeHex(m.color, -0.4);
    const pts = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return `${50 + Math.cos(a) * 21},${28 + Math.sin(a) * 21}`; }).join(' ');
    return `<path d="M50 74 L28 92 M50 74 L72 92 M50 74 L40 96 M50 74 L60 96" stroke="${dk}" stroke-width="3" stroke-linecap="round"/><rect x="44" y="46" width="12" height="30" rx="3" ${blob(m)}/><polygon points="${pts}" ${blob(m)} stroke-linejoin="round"/>` + faceSVG(50, 29, 0.75, mood);
  },
  bullet: (m, mood) => {
    const dk = shadeHex(m.color, -0.35); let s = '';
    for (let y = 40; y <= 82; y += 8) s += `<line x1="24" y1="${y}" x2="18" y2="${y}" stroke="${dk}" stroke-width="2.5"/><line x1="76" y1="${y}" x2="82" y2="${y}" stroke="${dk}" stroke-width="2.5"/>`;
    return s + `<path d="M26 86 L26 42 A24 24 0 0 1 74 42 L74 86 Z" ${blob(m)} stroke-linejoin="round"/>` + faceSVG(50, 52, 0.95, mood);
  },
  filament: (m, mood) => {
    const dk = shadeHex(m.color, -0.35), d = 'M30 90 L30 46 C 30 12, 78 12, 76 40 C 75 56, 58 58, 56 46';
    return `<path d="${d}" stroke="${dk}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${m.color}" stroke-width="15.6" fill="none" stroke-linecap="round"/>` + faceSVG(31, 60, 0.6, mood);
  },
  amoeba: (m, mood) => `<path d="M50 18 C 64 16, 66 30, 78 30 C 94 32, 90 52, 82 58 C 92 70, 78 88, 64 80 C 56 92, 36 92, 34 80 C 18 86, 8 68, 20 58 C 8 48, 16 28, 32 32 C 34 22, 42 18, 50 18 Z" ${blob(m)}/>` + faceSVG(50, 54, 1.05, mood),
  tear: (m, mood) => {
    const dk = shadeHex(m.color, -0.35);
    return wavy(44, 86, 12, 3, 2, dk) + wavy(56, 86, 12, 3, 2, dk) + `<path d="M50 14 C 82 14, 86 58, 50 90 C 14 58, 18 14, 50 14 Z" ${blob(m)}/>`
      + `<ellipse cx="40" cy="42" rx="7" ry="9" fill="${FACE_INK}"/><ellipse cx="60" cy="42" rx="7" ry="9" fill="${FACE_INK}"/><circle cx="42" cy="39" r="2.4" fill="#fff"/><circle cx="62" cy="39" r="2.4" fill="#fff"/>`
      + `<ellipse cx="33" cy="54" rx="4" ry="2.4" fill="#FF8FA3" opacity=".55"/><ellipse cx="67" cy="54" rx="4" ry="2.4" fill="#FF8FA3" opacity=".55"/><path d="M45 58 q 5 5 10 0" stroke="${FACE_INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  },
  ring: (m, mood) => `<circle cx="50" cy="52" r="38" fill="#F6B2AE" stroke="#D98680" stroke-width="2"/><circle cx="50" cy="52" r="16" fill="#F9CFCB"/>`
    + `<circle cx="56" cy="46" r="17" fill="none" stroke="${m.color}" stroke-width="6"/><circle cx="68" cy="34" r="6" fill="${shadeHex(m.color, -0.3)}"/>` + faceSVG(56, 47, 0.62, mood),
  crescent: (m, mood) => `<path d="M18 64 C 22 22, 78 18, 86 50 C 70 34, 34 38, 24 70 Z" ${blob(m)} stroke-linejoin="round"/><ellipse cx="50" cy="40" rx="16" ry="10" fill="${m.color}"/>` + faceSVG(50, 42, 0.7, mood),
  wobbly: (m, mood) => `<path d="M30 30 C 44 18, 58 30, 70 24 C 86 20, 88 44, 80 52 C 90 66, 74 82, 60 76 C 48 88, 26 80, 28 68 C 12 62, 16 40, 30 30 Z" ${blob(m)}/>` + faceSVG(52, 52, 0.95, mood),
};
function sparkle(x, y, s, c) { return `<path d="M${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z" fill="${c}"/>`; }
// mood: 'happy' (default), 'joy' or 'sleepy'. Rare ones get sparkles; legendary ones get a little crown.
function microbeSVG(m, { mood = 'happy', extras = true } = {}) {
  let s = (SHAPES[m.shape] || SHAPES.yeast)(m, mood);
  if (extras && m.r >= 3) s += sparkle(12, 16, 6, '#F2C14E') + sparkle(88, 82, 5, '#F2C14E') + sparkle(90, 14, 3.5, '#fff');
  if (extras && m.r >= 4) s += `<path d="M40 14 L43 4 L50 10 L57 4 L60 14 Z" fill="#F2C14E" stroke="#B8862B" stroke-width="1.5" stroke-linejoin="round"/>`;
  return `<svg class="mic" viewBox="0 0 100 100" role="img" aria-label="${m.nick}, ${m.name}">${s}</svg>`;
}

// ---------- Petri dishes ----------
const MEDIA = {
  blood: { name: 'Blood agar', agar: '#B3262B', rim: '#7A1A1E', note: 'Grows most bacteria and shows haemolysis.' },
  mac: { name: 'MacConkey agar', agar: '#C9567E', rim: '#8E3456', note: 'Selects for gram-negative rods; lactose fermenters turn pink.' },
  choc: { name: 'Chocolate agar', agar: '#6B3E26', rim: '#46271A', note: 'Heated blood for fastidious organisms like Haemophilus and Neisseria.' },
  sab: { name: 'Sabouraud agar', agar: '#E8D9A8', rim: '#B9A876', note: 'Acidic agar for fungi.' },
  cell: { name: 'Cell culture', agar: '#F1B5A3', rim: '#C68474', note: 'Living cells, because viruses only grow inside cells.' },
  smear: { name: 'Smear & special stains', agar: '#E9EEF4', rim: '#A9B6C6', note: 'For the ones that don\u2019t grow on plates: stains, smears and serology.' },
  gold: { name: 'Golden plate', agar: '#F2C14E', rim: '#B8862B', note: 'Better odds of a rare find.' },
};
// colonies: [{x, y, r, c}] in the 0-100 box. lid: draw the clear lid on top.
function plateSVG({ medium = 'blood', colonies = [], lid = true, label = '' } = {}) {
  const md = MEDIA[medium] || MEDIA.blood;
  const col = colonies.map(k => `<circle cx="${k.x}" cy="${k.y}" r="${k.r}" fill="${k.c}" stroke="${shadeHex(k.c, -0.3)}" stroke-width=".8" opacity=".95"/>`).join('');
  return `<svg class="plate" viewBox="0 0 100 100" role="img" aria-label="${md.name}${label ? ', ' + label : ''}">
    <circle cx="50" cy="50" r="46" fill="#EEF3F2" stroke="#9AA7A1" stroke-width="2"/>
    <circle cx="50" cy="50" r="41" fill="${md.agar}" stroke="${md.rim}" stroke-width="1.5"/>
    <ellipse cx="38" cy="34" rx="16" ry="7" fill="#fff" opacity=".18" transform="rotate(-25 38 34)"/>
    ${col}
    ${lid ? '<circle cx="50" cy="50" r="47.5" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".8" stroke-width="2"/><path d="M22 28 A 38 38 0 0 1 46 13" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/>' : ''}
  </svg>`;
}
// Scattered colonies for a plate, seeded so the same plate always looks the same.
function seededRand(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function colonyField(seed, n, colors, maxR = 5) {
  const rnd = seededRand(seed), out = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 33;
    out.push({ x: 50 + Math.cos(a) * d, y: 50 + Math.sin(a) * d, r: 1.5 + rnd() * maxR, c: colors[i % colors.length] });
  }
  return out;
}

// ---------- Helpers ----------
function labPick(arr, weightOf) {
  const total = arr.reduce((t, x) => t + weightOf(x), 0);
  let r = Math.random() * total;
  for (const x of arr) { r -= weightOf(x); if (r <= 0) return x; }
  return arr[arr.length - 1];
}
// A random microbe of exactly this rarity, optionally only from a list.
function microbeOfRarity(r, from = MICROBES) {
  const pool = from.filter(m => m.r === r);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : from[Math.floor(Math.random() * from.length)];
}
function rarityBadge(r) { return `<span class="rar ${RARITY[r].cls}">${RARITY[r].stars} ${RARITY[r].name}</span>`; }
// Full-screen layer for reveals; closes on Escape, on leaving the Lab or with labCloseModal().
// Phone back (Kevin, Dec 28): opening a layer adds one history step (app.js navPush), so Android back
// closes the layer instead of leaving the Lab. Closing it with a button takes that step back off.
let labModalNav = false, labIgnorePop = 0;
function labModal(html, cls = '') {
  const had = !!document.getElementById('labModal');
  labRemoveModal();
  const el = document.createElement('div');
  el.id = 'labModal';
  el.className = 'lab-modal ' + cls;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="lab-modal-in">${html}</div>`;
  document.body.appendChild(el);
  if (!had && !labModalNav && typeof navPush === 'function' && typeof state !== 'undefined' && state.view === 'lab') { navPush(); labModalNav = true; }
  requestAnimationFrame(labWatchMotion);
  return el;
}
function labRemoveModal() { const el = document.getElementById('labModal'); if (el) el.remove(); }
function labCloseModal() {
  const had = !!document.getElementById('labModal');
  labRemoveModal();
  if (had && labModalNav) { labModalNav = false; if (typeof navBack === 'function' && typeof navDepth === 'number' && navDepth > 0) { labIgnorePop += 1; navBack(1); } }
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') labCloseModal(); });
function labBurst(el, color) {
  if (!el || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const r = el.getBoundingClientRect();
  const layer = document.createElement('div');
  layer.className = 'fx';
  document.body.appendChild(layer);
  for (let i = 0; i < 22; i++) {
    const bit = document.createElement('i');
    const a = (i / 22) * Math.PI * 2, d = 60 + Math.random() * 70;
    bit.style.left = `${r.left + r.width / 2}px`;
    bit.style.top = `${r.top + r.height / 2}px`;
    bit.style.background = i % 3 ? color : '#fff';
    bit.style.borderRadius = '50%';
    bit.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    bit.style.setProperty('--dy', `${Math.sin(a) * d}px`);
    bit.style.setProperty('--rot', '0deg');
    layer.appendChild(bit);
  }
  setTimeout(() => layer.remove(), 1300);
}
const RARITY_GLOW = { 1: '#B4C29A', 2: '#5DA9E9', 3: '#C792EA', 4: '#F2C14E' };
// Microbe detail card, shared by the collection views.
function microbeDetail(m, extra = '') {
  return `<div class="mic-detail ${RARITY[m.r].cls}">
    <div class="mic-big">${microbeSVG(m, { mood: 'joy' })}</div>
    <div class="mic-nick">${m.nick}</div>
    <div class="mic-name"><i>${m.name}</i></div>
    ${rarityBadge(m.r)}
    <p class="mic-fact">${m.fact}</p>
    ${extra}
  </div>`;
}

// Performance (Kevin, Dec 29: laggy with many microbes): only microbes on screen move. Each sprite has a
// sketchy SVG filter, so animating hundreds at once made phones repaint constantly. Cells off screen pause.
const LAB_MOTION_SEL = '.dex-cell, .v3-mem, .set-mem, .ms-opt, .pl-mini, .ms-mic, .v2-homebuddy, .sw-slide';
let labIO = null;
function labWatchMotion() {
  const els = document.querySelectorAll(LAB_MOTION_SEL);
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in-view')); return; }
  if (labIO) labIO.disconnect();
  labIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in-view', e.isIntersecting)), { rootMargin: '40px' });
  els.forEach(el => labIO.observe(el));
}

