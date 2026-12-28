'use strict';
// Beeper Lab v3: 31 microbes drawn in a soft, sketched style (original drawings), the plates they grow on,
// and levels that need more copies each time (1, 3, 6, 10, 15 copies).
// ---------- Sketch-style art engine (v3) ----------
let dxUid = 0;
function dxShade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = s => { const c = (n >> s) & 255; return Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt))); };
  return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('');
}
function dxHash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function dxRand(seed) { let s = seed || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const INK = '#3A3340';
// Faces: small oval eyes, blush, tiny mouth. Moods: happy, joy, sleepy, sad, wow, squint.
function dxFace(cx, cy, s = 1, mood = 'happy') {
  const ex = 7 * s, ey = -1.5 * s;
  const arc = (d, up) => `<path d="M${cx + d * ex - 3.2 * s} ${cy + ey + (up ? 1.2 : -0.5) * s} q ${3.2 * s} ${(up ? -3.6 : 3) * s} ${6.4 * s} 0" stroke="${INK}" stroke-width="${1.7 * s}" fill="none" stroke-linecap="round"/>`;
  let eyes, mouth;
  if (mood === 'joy') eyes = arc(-1, true) + arc(1, true);
  else if (mood === 'sleepy') eyes = arc(-1, false) + arc(1, false);
  else if (mood === 'squint') eyes = [-1, 1].map(d => `<path d="M${cx + d * ex - d * 3 * s} ${cy + ey - 2.6 * s} l ${d * 4.2 * s} ${2.6 * s} l ${-d * 4.2 * s} ${2.6 * s}" stroke="${INK}" stroke-width="${1.7 * s}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  else {
    const big = mood === 'wow' ? 1.25 : 1;
    eyes = [-1, 1].map(d => `<ellipse cx="${cx + d * ex}" cy="${cy + ey}" rx="${2.5 * s * big}" ry="${3.3 * s * big}" fill="${INK}"/><circle cx="${cx + d * ex + 0.9 * s}" cy="${cy + ey - 1.3 * s}" r="${0.95 * s * big}" fill="#fff"/>`).join('');
  }
  if (mood === 'sad') {
    eyes += [-1, 1].map(d => `<path d="M${cx + d * ex - d * 3 * s} ${cy + ey - 5.6 * s} l ${d * 4 * s} ${-1.6 * s}" stroke="${INK}" stroke-width="${1.4 * s}" stroke-linecap="round"/>`).join('');
    mouth = `<path d="M${cx - 2.6 * s} ${cy + 6 * s} q ${2.6 * s} ${-2.4 * s} ${5.2 * s} 0" stroke="${INK}" stroke-width="${1.5 * s}" fill="none" stroke-linecap="round"/>`;
  } else if (mood === 'wow') mouth = `<ellipse cx="${cx}" cy="${cy + 5 * s}" rx="${1.9 * s}" ry="${2.4 * s}" fill="${INK}"/>`;
  else if (mood === 'joy' || mood === 'squint') mouth = `<path d="M${cx - 3.4 * s} ${cy + 3.6 * s} q ${3.4 * s} ${5.4 * s} ${6.8 * s} 0 z" fill="${INK}"/><path d="M${cx - 1.7 * s} ${cy + 6 * s} q ${1.7 * s} ${1.4 * s} ${3.4 * s} 0" fill="#F58FA8"/>`;
  else mouth = `<path d="M${cx - 2.8 * s} ${cy + 4 * s} q ${1.4 * s} ${2.2 * s} ${2.8 * s} 0 q ${1.4 * s} ${2.2 * s} ${2.8 * s} 0" stroke="${INK}" stroke-width="${1.4 * s}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const blush = [-1, 1].map(d => `<ellipse cx="${cx + d * 11.5 * s}" cy="${cy + 3.2 * s}" rx="${3.3 * s}" ry="${2 * s}" fill="#FF8FA8" opacity=".6"/>`).join('');
  return blush + eyes + mouth;
}
// Shape helpers: return bare SVG shapes, styled by the renderer.
const K = {
  c: (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`,
  e: (x, y, rx, ry, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`,
  rod: (x, y, w, h, rot = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"${rot ? ` transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"` : ''}/>`,
  path: d => `<path d="${d}"/>`,
  // a soft bumpy blob (amoeba, wobbly cells, star shapes)
  blob(cx, cy, r, n, amp, seed = 7, sharp = false) {
    const rnd = dxRand(seed), pts = [];
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2; const rr = i % 2 ? r - amp * (0.6 + rnd() * 0.5) : r + amp * (0.4 + rnd() * 0.5); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    let d = `M${((pts[0][0] + pts[1][0]) / 2).toFixed(1)} ${((pts[0][1] + pts[1][1]) / 2).toFixed(1)}`;
    for (let i = 1; i <= pts.length; i++) { const p = pts[i % pts.length], q = pts[(i + 1) % pts.length]; d += sharp && i % 2 === 0 ? ` L${p[0].toFixed(1)} ${p[1].toFixed(1)}` : ` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`; }
    return `<path d="${d} Z"/>`;
  },
  wave(x, y, len, amp, n, color, w = 1.8, rot = 0) {
    let d = `M${x} ${y}`; const step = len / n;
    for (let i = 0; i < n; i++) d += ` q ${step / 2} ${(i % 2 ? -1 : 1) * amp} ${step} 0`;
    return `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
  },
  // knobbed spikes around a circle (viruses)
  knobs(cx, cy, r0, r1, n, p, knob = 3.6, alt) {
    let s = '';
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2, x1 = cx + Math.cos(a) * r0, y1 = cy + Math.sin(a) * r0, x2 = cx + Math.cos(a) * r1, y2 = cy + Math.sin(a) * r1;
      s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${p.d}" stroke-width="2.4" stroke-linecap="round"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="${knob}" fill="${alt && i % 2 ? alt : p.b}" stroke="${p.d}" stroke-width="1.8"/>`; }
    return s;
  },
  // short hairs around an ellipse (pili / cilia)
  hairs(cx, cy, rx, ry, n, len, color, w = 1.8) {
    let s = '';
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const x1 = cx + Math.cos(a) * rx, y1 = cy + Math.sin(a) * ry, x2 = cx + Math.cos(a) * (rx + len), y2 = cy + Math.sin(a) * (ry + len); s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`; }
    return s;
  },
  ticks: (x, y, color, rot = 0) => `<g transform="rotate(${rot} ${x} ${y})" stroke="${color}" stroke-width="2.4" stroke-linecap="round"><line x1="${x}" y1="${y}" x2="${x + 3}" y2="${y - 7}"/><line x1="${x + 7}" y1="${y + 3}" x2="${x + 12}" y2="${y - 3}"/></g>`,
};
// Accessory library (level 3), drawn at an anchor point (top of the head) with a scale.
const ACC = {
  leaf: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 q -1 -7 2 -11" stroke="#6B8E3A" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M2 -11 C 10 -18, 22 -14, 24 -8 C 16 -3, 7 -4, 2 -11 Z" fill="#9DCB6B" stroke="#6B8E3A" stroke-width="1.6"/></g>`,
  bow: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 l -11 -6 q -3 6 0 12 z M0 0 l 11 -6 q 3 6 0 12 z" fill="#F58FA8" stroke="#C9637D" stroke-width="1.5" stroke-linejoin="round"/><circle cx="0" cy="0" r="3" fill="#C9637D"/></g>`,
  beanie: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16 0 A 16 13 0 0 1 16 0 Z" fill="#B79BE8" stroke="#8466BF" stroke-width="1.6"/><rect x="-17" y="-2" width="34" height="6" rx="3" fill="#fff" stroke="#8466BF" stroke-width="1.4"/><circle cx="0" cy="-15" r="4" fill="#fff" stroke="#8466BF" stroke-width="1.4"/></g>`,
  hardhat: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12 0 A 12 11 0 0 1 12 0 Z" fill="#F7CF5A" stroke="#C49A2A" stroke-width="1.6"/><rect x="-16" y="-2" width="32" height="5" rx="2.5" fill="#F7CF5A" stroke="#C49A2A" stroke-width="1.4"/></g>`,
  umbrella: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-18 0 Q 0 -24 18 0 Q 13 -4 9 0 Q 4.5 -4 0 0 Q -4.5 -4 -9 0 Q -13 -4 -18 0 Z" fill="#B79BE8" stroke="#8466BF" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 0 L 0 14 q 0 4 -4 4" stroke="#8466BF" stroke-width="2" fill="none" stroke-linecap="round"/></g>`,
  flower: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-5" rx="3.6" ry="5" fill="#fff" stroke="#E7A3C8" stroke-width="1.2" transform="rotate(${a})"/>`).join('')}<circle r="3" fill="#F7CF5A"/></g>`,
  goggles: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#4E86B8" stroke-width="2"><line x1="-16" y1="0" x2="16" y2="0"/><circle cx="-7" cy="0" r="6" fill="#CDEBF7" fill-opacity=".5"/><circle cx="7" cy="0" r="6" fill="#CDEBF7" fill-opacity=".5"/></g>`,
  gradcap: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 -3 L 0 -9 L 14 -3 L 0 3 Z" fill="${INK}"/><rect x="-5" y="-2" width="10" height="6" fill="${INK}"/><path d="M12 -3 v 9" stroke="#F7CF5A" stroke-width="1.6"/><circle cx="12" cy="7" r="1.8" fill="#F7CF5A"/></g>`,
  mask: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 0 q 7 -7 14 -2 q 7 -5 14 2 q -3 8 -9 6 q -5 -3 -5 0 q 0 -3 -5 0 q -6 2 -9 -6 z" fill="${INK}"/></g>`,
  scarf: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16 0 q 16 7 32 0 l 0 6 q -16 7 -32 0 z" fill="#E8826B" stroke="#B85B45" stroke-width="1.3"/><rect x="6" y="4" width="6" height="12" rx="2" fill="#E8826B" stroke="#B85B45" stroke-width="1.3"/></g>`,
  headband: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-18 4 Q 0 -10 18 4" stroke="#5DA9E9" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="14" cy="-1" r="2.4" fill="#fff"/></g>`,
  beret: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-2" cy="-2" rx="15" ry="6" fill="#E85D6B" stroke="#B23E4B" stroke-width="1.5"/><circle cx="-2" cy="-8" r="2.4" fill="#B23E4B"/></g>`,
  thermometer: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(25)"><rect x="0" y="-2" width="22" height="4.4" rx="2.2" fill="#fff" stroke="#8A97A6" stroke-width="1.2"/><circle cx="23" cy="0" r="3.8" fill="#E8826B" stroke="#B85B45" stroke-width="1.2"/></g>`,
  glasses: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${INK}" stroke-width="1.6"><circle cx="-7" cy="0" r="5"/><circle cx="7" cy="0" r="5"/><path d="M-2 0 h 4"/></g>`,
  wings: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#6E6A7A" stroke="#4A4656" stroke-width="1.5"><path d="M-14 0 C -26 -14, -38 -6, -40 4 C -34 2, -31 6, -31 11 C -27 7, -21 9, -19 14 C -17 8, -13 8, -12 11 Z"/><path d="M14 0 C 26 -14, 38 -6, 40 4 C 34 2, 31 6, 31 11 C 27 7, 21 9, 19 14 C 17 8, 13 8, 12 11 Z"/></g>`,
  star: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -10 L 3 -3 L 10 -3 L 4.5 1.5 L 6.5 9 L 0 4.5 L -6.5 9 L -4.5 1.5 L -10 -3 L -3 -3 Z" fill="#F7CF5A" stroke="#C49A2A" stroke-width="1.4" stroke-linejoin="round"/></g>`,
  crown: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-13 0 L -10 -12 L -4 -5 L 0 -14 L 4 -5 L 10 -12 L 13 0 Z" fill="#F7CF5A" stroke="#C49A2A" stroke-width="1.6" stroke-linejoin="round"/></g>`,
  bug: (x, y, s, kind) => kind === 'flea' ? `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="7" ry="5" fill="#9A6A4A" stroke="#6B4630" stroke-width="1.2"/><circle cx="6" cy="-3" r="3" fill="#9A6A4A" stroke="#6B4630" stroke-width="1.2"/><path d="M-4 4 l -3 5 M1 5 l 0 5 M4 4 l 4 5" stroke="#6B4630" stroke-width="1.4" fill="none"/></g>`
    : `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="7" ry="3" fill="#6E6A7A"/><ellipse cx="-3" cy="-5" rx="5" ry="3" fill="#E3EEF2" stroke="#9AA7A1" stroke-width=".8"/><ellipse cx="3" cy="-5" rx="5" ry="3" fill="#E3EEF2" stroke="#9AA7A1" stroke-width=".8"/><path d="M-4 2 l -3 6 M0 3 l 0 7 M4 2 l 3 6 M-7 0 l -6 1" stroke="#6E6A7A" stroke-width="1.1" fill="none"/></g>`,
};
function dxSparkle(x, y, s, c = '#F7CF5A') { return `<path d="M${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z" fill="${c}"/>`; }

// The renderer: soft fill, clipped spots and shine, a wobbly double outline, then face and extras.
function dexArt(m, { level = 1, mood = 'happy', silhouette = false, cls = '' } = {}) {
  const uid = 'dx' + (++dxUid), seed = dxHash(m.id);
  const shiny = level >= 5, b = shiny ? m.shiny : m.pal;
  const p = { b, d: dxShade(b, -0.32), s: dxShade(b, -0.1), l: dxShade(b, 0.5) };
  const d = m.draw(p);
  const shapes = d.body.join('');
  const rnd = dxRand(seed);
  const [fx, fy, fs] = d.face;
  let spots = '';
  const box = d.box || [8, 8, 112, 112];
  for (let i = 0, tries = 0; i < (d.spots ?? 7) && tries < 60; tries++) {
    const x = box[0] + rnd() * (box[2] - box[0]), y = box[1] + rnd() * (box[3] - box[1]);
    if (Math.hypot(x - fx, (y - fy) * 1.2) < 17 * fs) continue;
    spots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.4 + rnd() * 2.6).toFixed(1)}" fill="${i % 3 ? p.s : p.l}" opacity="${i % 3 ? 0.75 : 0.9}"/>`; i++;
  }
  const list = d.body;
  let s = `<defs><clipPath id="${uid}c">${shapes}</clipPath>${list.map((sh, i) => `<clipPath id="${uid}c${i}">${sh}</clipPath>`).join('')}<filter id="${uid}f" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="${seed % 97}"/><feDisplacementMap in="SourceGraphic" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
  if (shiny) s += '<circle cx="60" cy="62" r="56" fill="#FFF3C9" opacity=".6"/><circle cx="60" cy="62" r="44" fill="#FFF3C9" opacity=".6"/>';
  s += silhouette ? '<g>' : `<g filter="url(#${uid}f)">`;
  const pr = typeof PROP !== 'undefined' && !silhouette ? PROP[m.id] : null;
  if (level >= 3 && d.accBack) s += d.accBack(p);
  if (pr && pr.at === 'back') s += pr.f(p, d);
  if (d.back) s += d.back;
  // Painter's order: each part gets its fill, its own spots, then its outline, so front parts cover back ones.
  list.forEach((sh, i) => {
    s += `<g fill="${b}">${sh}</g><g clip-path="url(#${uid}c${i})">${spots}</g>`;
    s += `<g fill="none" stroke="${p.d}" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">${sh}</g>`;
    s += `<g fill="none" stroke="${p.d}" stroke-width="1" opacity=".45" transform="translate(1.4 1)">${sh}</g>`;
  });
  const shx = box[0] + (box[2] - box[0]) * 0.32, shy = box[1] + (box[3] - box[1]) * 0.22;
  s += `<g clip-path="url(#${uid}c)"><ellipse cx="${shx}" cy="${shy}" rx="${(box[2] - box[0]) * 0.15}" ry="${(box[3] - box[1]) * 0.065}" fill="#fff" opacity=".55" transform="rotate(-28 ${shx} ${shy})"/></g>`;
  if (d.front) s += d.front;
  s += dxFace(fx, fy, fs, mood);
  if (pr && pr.at !== 'back') s += pr.f(p, d);
  if (d.ticks !== false && !(pr && pr.corner) && (d.ticks || seed % 2)) s += K.ticks(d.ticks ? d.ticks[0] : 98, d.ticks ? d.ticks[1] : 20, dxShade(b, -0.15));
  let acc = d.acc;
  if (pr && acc && (pr.acc || (pr.head && !['glasses', 'goggles', 'scarf'].includes(acc[0])))) acc = pr.acc === 'glasses' ? ['glasses', fx, fy - 2 * fs, fs] : ['scarf', fx, fy + 15 * fs, fs * 1.1];
  if (level >= 3 && acc) { const [t, ax, ay, as, extra] = acc; s += ACC[t](ax, ay, as, extra); }
  if (m.r === 4) s += ACC.crown(d.crown ? d.crown[0] : fx + (pr && pr.head ? 20 * fs : 0), d.crown ? d.crown[1] : fy - 22 * fs, 0.9);
  s += '</g>';
  if (shiny) s += dxSparkle(10, 14, 7) + dxSparkle(110, 104, 6) + dxSparkle(12, 104, 4, '#fff') + dxSparkle(108, 40, 4, '#fff');
  return `<svg class="mic ${cls} ${silhouette ? 'sil' : `mv-${moveOf(m)}`}" viewBox="0 0 120 120" role="img" aria-label="${silhouette ? 'Not found yet' : `${m.nick}, ${m.name}`}">${s}</svg>`;
}

// Drawings for each species (v3 style). Each returns body shapes, face spot and extras.
const DRAW = {
  goldie: p => ({ body: [[38, 40, 15], [62, 32, 15], [85, 44, 15], [26, 66, 14], [94, 70, 14], [42, 92, 14], [76, 94, 14], [60, 66, 27]].map(([x, y, r]) => K.c(x, y, r)), face: [60, 68, 1.05], box: [12, 18, 108, 108], acc: ['leaf', 60, 40, 1] }),
  epi: p => ({ body: [[44, 44, 13], [70, 40, 13], [32, 66, 12], [88, 68, 12], [58, 92, 12], [60, 66, 23]].map(([x, y, r]) => K.c(x, y, r)), face: [60, 68, 0.95], box: [20, 28, 100, 104], acc: ['flower', 70, 44, 1] }),
  cole: p => ({ body: [K.e(60, 62, 40, 22, -14)], face: [60, 62, 1], box: [20, 38, 100, 86],
    back: [[30, 44, -130], [52, 36, -100], [76, 34, -70], [92, 48, -30], [28, 80, 150], [50, 88, 110], [74, 88, 80], [94, 76, 40]].map(([x, y, a]) => K.wave(x, y, 18, 3.5, 3, p.d, 1.8, a)).join(''), acc: ['bow', 60, 85, 1] }),
  lancey: p => ({ body: [K.path('M8 62 C 18 36, 54 36, 60 62 C 54 88, 18 88, 8 62 Z'), K.path('M112 62 C 102 36, 66 36, 60 62 C 66 88, 102 88, 112 62 Z')], face: [36, 63, 0.75], box: [8, 38, 112, 88],
    back: `<ellipse cx="60" cy="62" rx="57" ry="38" fill="#fff" opacity=".45" stroke="${p.d}" stroke-dasharray="3 5" stroke-width="1.4"/>`, front: dxFace(84, 63, 0.75, 'joy'), acc: ['scarf', 60, 80, 1.6] }),
  chainy: p => ({ body: [[12, 98, 8], [25, 90, 9], [39, 82, 10], [54, 74, 11], [82, 56, 24]].map(([x, y, r]) => K.c(x, y, r)), face: [82, 58, 0.95], box: [4, 30, 108, 108], acc: ['headband', 82, 40, 1] }),
  fae: p => ({ body: [K.e(40, 62, 21, 18), K.e(80, 62, 21, 18)], face: [40, 63, 0.8], front: dxFace(80, 63, 0.8, 'sleepy'), box: [18, 44, 102, 80], acc: ['beret', 40, 46, 0.9] }),
  bud: p => ({ body: [K.e(86, 44, 8, 6), K.e(94, 30, 15, 13), K.e(52, 70, 37, 33)], face: [52, 72, 1.1], front: dxFace(94, 31, 0.45, 'sleepy'), box: [14, 16, 110, 104], acc: ['beret', 44, 42, 1.2] }),
  mucy: p => ({ body: [K.rod(14, 40, 92, 44)], face: [60, 62, 1], box: [14, 40, 106, 84],
    back: `<rect x="4" y="28" width="112" height="68" rx="34" fill="#fff" opacity=".5" stroke="${p.d}" stroke-dasharray="3 5" stroke-width="1.4"/>`, acc: ['bow', 60, 40, 1] }),
  spike: p => ({ body: [K.c(60, 62, 30)], face: [60, 64, 1.05], box: [30, 32, 90, 92], back: K.knobs(60, 62, 28, 43, 12, p, 4.4), acc: ['thermometer', 66, 69, 0.9] }),
  hemi: p => ({ body: [K.rod(30, 40, 60, 40)], face: [60, 61, 0.95], box: [30, 40, 90, 80], back: K.hairs(60, 60, 30, 20, 18, 5, p.d, 1.4), acc: ['glasses', 60, 59, 0.9] }),
  pyo: p => ({ body: [K.rod(16, 42, 78, 38)], face: [54, 62, 1], box: [16, 42, 94, 80], back: K.wave(92, 61, 26, 6, 4, p.d, 2.2),
    front: [[20, 26], [100, 24], [14, 96], [106, 98]].map(([x, y]) => `<path d="M${x} ${y - 7} Q ${x + 4} ${y} ${x} ${y + 4} Q ${x - 4} ${y} ${x} ${y - 7} Z" fill="#7CC7E0" opacity=".85"/>`).join(''), acc: ['goggles', 54, 60, 1] }),
  spore: p => ({ body: [K.rod(10, 46, 76, 32), K.e(94, 62, 17, 21)], face: [44, 62, 0.95], box: [10, 40, 110, 84],
    front: `<ellipse cx="94" cy="62" rx="12" ry="16" fill="#FFFDF5" opacity=".9"/>`, acc: ['hardhat', 44, 47, 1] }),
  corky: p => ({ body: [K.path('M10 84 C 10 66, 18 44, 34 44 C 52 44, 50 70, 62 70 C 74 70, 72 40, 92 40 C 106 40, 110 52, 104 58 C 98 52, 92 50, 88 56 C 82 66, 80 86, 62 86 C 44 86, 44 60, 34 60 C 26 60, 26 74, 24 84 C 20 90, 12 90, 10 84 Z')], face: [62, 76, 0.7], box: [10, 40, 110, 88],
    back: [-60, -40, -20].map(a => K.wave(104, 50, 14, 3, 3, p.d, 1.6, a)).join(''), acc: ['umbrella', 62, 54, 1], ticks: [16, 30] }),
  chilly: p => ({ body: [K.rod(22, 42, 78, 38)], face: [62, 61, 1], box: [22, 42, 100, 80],
    back: '<path d="M24 52 L 2 61 L 24 70 Z" fill="#F7A9C8" opacity=".8"/>', front: ACC.scarf(62, 78, 1.4) + dxSparkle(108, 28, 5, '#fff') + dxSparkle(14, 30, 4, '#fff'), acc: ['beanie', 62, 44, 1.1] }),
  leafy: p => ({ body: [K.path('M60 14 C 96 14, 100 66, 60 104 C 20 66, 24 14, 60 14 Z')], face: [60, 52, 1.35], box: [24, 14, 96, 104], spots: 5,
    back: [[36, 56, 190], [84, 56, -10], [32, 78, 205], [88, 78, -25], [52, 100, 100], [68, 100, 80]].map(([x, y, a]) => K.wave(x, y, 18, 3.5, 3, p.d, 1.7, a)).join(''), acc: ['leaf', 64, 18, 1] }),
  bean: p => ({ body: [K.path('M47 26 C 14 22, 12 82, 47 78 C 40 64, 40 40, 47 26 Z'), K.path('M53 26 C 86 22, 88 82, 53 78 C 60 64, 60 40, 53 26 Z')], face: [31, 53, 0.62], front: dxFace(69, 53, 0.62, 'joy'), box: [12, 24, 108, 80], acc: ['bow', 50, 24, 1] }),
  fuzz: p => {
    let back = `<path d="M60 112 L 60 64 M60 92 L 40 106 M60 84 L 80 100" stroke="${dxShade(p.b, -0.25)}" stroke-width="6" stroke-linecap="round"/>`;
    const heads = [];
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i * 0.1125); heads.push(K.c(60 + Math.cos(a) * 30, 46 + Math.sin(a) * 30, 5), K.c(60 + Math.cos(a) * 39, 46 + Math.sin(a) * 39, 4)); }
    return { body: [...heads, K.c(60, 48, 21)], face: [60, 50, 0.9], box: [20, 6, 100, 70], back, acc: ['flower', 60, 30, 0.9], ticks: [96, 80] };
  },
  halo: p => ({ body: [K.c(60, 62, 26)], face: [60, 64, 1], box: [34, 36, 86, 88], back: `<circle cx="60" cy="62" r="46" fill="#fff" opacity=".55" stroke="${p.d}" stroke-dasharray="3 5" stroke-width="1.4"/>`, acc: ['star', 60, 32, 1] }),
  wobbly: p => ({ body: [K.blob(60, 62, 36, 6, 8, 11)], face: [60, 62, 1.05], box: [20, 22, 100, 102], acc: ['beanie', 60, 34, 1.1] }),
  pox: p => ({ body: [K.path(Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + (i / 6) * Math.PI * 2; return `${i ? 'L' : 'M'}${(60 + Math.cos(a) * 36).toFixed(1)} ${(62 + Math.sin(a) * 36).toFixed(1)}`; }).join(' ') + ' Z')], face: [60, 63, 1.05], box: [28, 26, 92, 98],
    back: `<circle cx="60" cy="62" r="45" fill="${p.l}" opacity=".6" stroke="${p.d}" stroke-width="1.4" stroke-dasharray="2 4"/>`, acc: ['flower', 78, 34, 1] }),
  tower: p => ({ body: [K.rod(14, 48, 92, 28)], face: [58, 62, 0.85], box: [14, 48, 106, 76], back: K.wave(104, 62, 14, 4, 2, p.d, 1.8),
    front: `<g transform="translate(94 22)"><rect x="-6" y="0" width="12" height="12" rx="2" fill="#9FD3E8" stroke="#5B8FA8" stroke-width="1.3"/><path d="M-5 12 l -3 10 M5 12 l 3 10" stroke="#5B8FA8" stroke-width="1.5"/></g>`, acc: ['hardhat', 58, 49, 0.9] }),
  cordy: p => ({ body: [K.rod(16, 26, 66, 22, -12), K.rod(18, 54, 88, 34, -8)], face: [62, 71, 0.95], box: [16, 24, 106, 92],
    back: `<rect x="18" y="54" width="88" height="34" rx="17" transform="rotate(-8 62 71)" fill="none" stroke="#FFF3D6" stroke-width="9"/>`, acc: ['gradcap', 62, 52, 1.1] }),
  twirl: p => ({ body: [K.c(98, 60, 15)], face: [98, 61, 0.6], box: [83, 45, 113, 75], spots: 2,
    back: K.wave(4, 68, 84, 12, 9, p.d, 11) + K.wave(4, 68, 84, 12, 9, p.b, 7), acc: ['mask', 98, 59, 0.9], ticks: [80, 28] }),
  ticky: p => ({ body: [K.c(96, 50, 15)], face: [96, 51, 0.6], box: [81, 35, 111, 65], spots: 2,
    back: K.wave(6, 74, 80, 18, 5, p.d, 11, -14) + K.wave(6, 74, 80, 18, 5, p.b, 7, -14), acc: ['beanie', 96, 38, 0.7], ticks: [20, 24] }),
  ringo: p => ({ body: [K.c(60, 64, 46)], face: [62, 61, 0.68], box: [14, 18, 106, 110], spots: 0,
    front: `<circle cx="60" cy="64" r="18" fill="#FBD9D5" opacity=".7"/><circle cx="62" cy="60" r="21" fill="none" stroke="#7B58AE" stroke-width="9"/><circle cx="62" cy="60" r="21" fill="none" stroke="#B89AE6" stroke-width="5.5"/><circle cx="79" cy="44" r="7" fill="#7B58AE"/>`,
    acc: ['bug', 96, 18, 1, 'mosquito'], tint: '#F6B8B2' }),
  comma: p => ({ body: [K.path('M30 26 C 52 14, 96 22, 96 58 C 96 86, 70 100, 40 100 C 30 100, 28 90, 36 86 C 58 82, 74 74, 74 58 C 74 40, 54 36, 40 42 C 30 46, 22 32, 30 26 Z')], face: [80, 58, 0.78], box: [24, 18, 98, 102], back: K.wave(36, 94, 24, 5, 4, p.d, 2, 160), acc: ['bow', 82, 40, 0.9] }),
  kitty: p => ({ body: [K.path('M14 70 C 18 26, 84 16, 104 52 C 92 44, 72 42, 56 50 C 38 58, 28 72, 30 88 C 22 88, 14 82, 14 70 Z')], face: [58, 44, 0.75], box: [14, 22, 104, 88], acc: ['bow', 72, 30, 0.9], ticks: [96, 80],
    front: '<path d="M44 32 l 3 -9 l 5 7 M66 28 l 5 -8 l 3 9" fill="#F7B79A" stroke="#C47A5A" stroke-width="1.5" stroke-linejoin="round"/>' }),
  retro: p => ({ body: [K.c(60, 62, 31)], face: [60, 66, 1], box: [29, 31, 91, 93], back: K.knobs(60, 62, 29, 40, 9, p, 4.8, '#F7CF5A'),
    front: `<path d="M54 40 L 66 40 L 62 54 L 58 54 Z" fill="${p.l}" opacity=".7"/>`, acc: ['star', 76, 38, 0.8] }),
  bubo: p => ({ body: [K.rod(12, 42, 96, 42)], face: [60, 63, 1], box: [12, 42, 108, 84], spots: 3,
    front: `<ellipse cx="31" cy="63" rx="10" ry="15" fill="${dxShade(p.b, -0.3)}" opacity=".7"/><ellipse cx="89" cy="63" rx="10" ry="15" fill="${dxShade(p.b, -0.3)}" opacity=".7"/>`, crown: [60, 40], acc: ['bug', 100, 22, 1, 'flea'] }),
  bullet: p => ({ body: [K.path('M34 104 L 34 54 A 26 26 0 0 1 86 54 L 86 104 Z')], face: [60, 66, 1], box: [34, 28, 86, 104], crown: [60, 26],
    back: Array.from({ length: 7 }, (_, i) => { const y = 52 + i * 8; return `<line x1="34" y1="${y}" x2="26" y2="${y}" stroke="${p.d}" stroke-width="2.4"/><circle cx="25" cy="${y}" r="2.6" fill="#F7CF5A"/><line x1="86" y1="${y}" x2="94" y2="${y}" stroke="${p.d}" stroke-width="2.4"/><circle cx="95" cy="${y}" r="2.6" fill="#F7CF5A"/>`; }).join(''),
    accBack: () => ACC.wings(60, 60, 1.05) }),
  boxcar: p => ({ body: [K.rod(4, 38, 36, 44, 0).replace(/rx="22"/, 'rx="7"'), K.rod(42, 38, 36, 44).replace(/rx="22"/, 'rx="7"'), K.rod(80, 38, 36, 44).replace(/rx="22"/, 'rx="7"')], face: [60, 60, 0.85], front: dxFace(22, 60, 0.6, 'sleepy') + dxFace(98, 60, 0.6, 'sleepy'), box: [4, 38, 116, 82], spots: 5, crown: [60, 36],
    acc: ['scarf', 60, 78, 1.1], ticks: [104, 24] }),
};

// New species (v3). Facts written for this round; the 17 earlier species keep their checked facts.
const NEW_SPECIES = {
  epi: { nick: 'Epi', name: 'Staphylococcus epidermidis', lines: ['Skin is home.', 'Biofilm, anyone?', 'Not a contaminant! Probably.'],
    facts: [
      'I live on everyone\u2019s skin, and I\u2019m the most common coagulase-negative staph.',
      'I\u2019m a gram-positive coccus in clusters like my golden cousin, but I\u2019m coagulase negative.',
      'I make biofilm on IV lines, pacemakers and prosthetic joints.',
      'Most of my hospital strains resist methicillin, so vancomycin is a common choice when I truly infect a line or device.',
      'Some of my strains make substances that fight other bacteria and help train the skin\u2019s immune system.',
    ] },
  fae: { nick: 'Fae', name: 'Enterococcus faecalis', lines: ['Salt? Bile? Fine.', 'Cephalosporins tickle.', 'Pairs are better.'],
    facts: [
      'I\u2019m a normal gut resident and a common cause of urinary tract infections.',
      'I\u2019m a gram-positive coccus in pairs and short chains, and I can grow in 6.5% salt and in bile.',
      'I cause urinary infections, wound infections and endocarditis, often in older adults or after procedures.',
      'Cephalosporins never cover me. For endocarditis, ampicillin plus ceftriaxone is a well-studied combination.',
      'I was counted as a group D streptococcus until 1984, when I got a genus of my own.',
    ] },
  mucy: { nick: 'Mucy', name: 'Klebsiella pneumoniae', lines: ['So squishy.', 'Capsule = comfy.', 'I don\u2019t swim, I lounge.'],
    facts: [
      'My thick capsule makes my colonies very mucoid.',
      'I\u2019m a gram-negative rod that ferments lactose, and I have no flagella, so I don\u2019t swim.',
      'I cause hospital pneumonia and urinary infections, and hypervirulent strains can cause liver abscesses in healthy people.',
      'Some of my strains make carbapenemases like KPC, which leave very few antibiotics that work.',
      'My classic pneumonia was described with thick, bloody \u201ccurrant jelly\u201d sputum.',
    ] },
  hemi: { nick: 'Hemi', name: 'Haemophilus influenzae', lines: ['Chocolate, please.', 'Not the flu!', 'X and V, my vitamins.'],
    facts: [
      'I\u2019m a small gram-negative coccobacillus that lives in the nose and throat.',
      'I need factors X (haemin) and V (NAD), which is why I grow on chocolate agar.',
      'I cause otitis media, sinusitis and COPD flares. My type b used to be a leading cause of childhood meningitis before the vaccine.',
      'Many of my strains make beta-lactamase, so amoxicillin-clavulanate or ceftriaxone is often used instead of plain amoxicillin.',
      'Despite my name I don\u2019t cause influenza. I was blamed for the 1890s flu pandemic before the virus was found.',
    ] },
  bean: { nick: 'Bean', name: 'Neisseria meningitidis', lines: ['Two beans, one heart.', 'Prophylaxis for my friends.', 'Maltose and glucose!'],
    facts: [
      'I\u2019m a gram-negative diplococcus shaped like a pair of kidney beans.',
      'I\u2019m oxidase positive, and I ferment maltose as well as glucose.',
      'I can cause meningitis and a fast-spreading petechial or purpuric rash.',
      'Ceftriaxone treats me, and close contacts get prophylaxis with rifampin, ciprofloxacin or ceftriaxone.',
      'My overwhelming septic form can bleed into the adrenal glands, called Waterhouse-Friderichsen syndrome.',
    ] },
  fuzz: { nick: 'Fuzz', name: 'Aspergillus fumigatus', lines: ['Achoo! Spores!', 'Compost is cozy.', 'Branching out.'],
    facts: [
      'My spores float everywhere in the air, and most people breathe them in every day without trouble.',
      'My hyphae are septate and branch at acute angles, about 45 degrees.',
      'With long neutropenia I cause invasive lung disease, sometimes with a \u201chalo sign\u201d on CT.',
      'Voriconazole or isavuconazole is first-line for invasive disease, and galactomannan helps find me.',
      'I can grow at up to about 50 \u00b0C, which is why I thrive in compost heaps.',
    ] },
  halo: { nick: 'Halo', name: 'Cryptococcus neoformans', lines: ['My capsule glows.', 'Pigeons are pals.', 'Ink makes me shine.'],
    facts: [
      'I\u2019m a yeast with a thick polysaccharide capsule, found in soil and pigeon droppings.',
      'India ink shows my capsule as a clear halo, and the cryptococcal antigen test finds it.',
      'In advanced HIV I cause meningitis, often with a very high opening pressure.',
      'Induction treatment is amphotericin B plus flucytosine, and repeated lumbar punctures bring the pressure down.',
      'My cousin Cryptococcus gattii caused an outbreak on Vancouver Island starting in 1999.',
    ] },
  wobbly: { nick: 'Wobbly', name: 'Mycoplasma pneumoniae', lines: ['No wall, no worries.', 'Walking, not running.', 'Beta-lactams? Pass.'],
    facts: [
      'I\u2019m one of the smallest free-living bacteria, and I have no cell wall.',
      'Without a wall I don\u2019t gram stain, and I barely grow in routine labs, so PCR finds me.',
      'I cause \u201cwalking pneumonia\u201d in young adults, sometimes with cold agglutinins.',
      'Beta-lactams don\u2019t work on me. A macrolide, doxycycline or a respiratory fluoroquinolone does.',
      'In children and young adults I can trigger a rash with mouth and eye sores, called MIRM.',
    ] },
  pox: { nick: 'Shingle', name: 'Varicella-zoster virus', lines: ['Itchy hello!', 'Napping in a ganglion.', 'Belt of blisters.'],
    facts: [
      'I cause chickenpox, then hide in sensory ganglia for life.',
      'PCR of a blister is how I\u2019m diagnosed now; an old Tzanck smear showed multinucleated giant cells.',
      'When I reactivate I cause shingles along a dermatome. Blisters on the tip of the nose warn that the eye may be involved.',
      'Valacyclovir treats shingles best within 72 hours, and the recombinant vaccine helps prevent it.',
      'The word \u201cshingles\u201d comes from the Latin cingulum, meaning belt.',
    ] },
  tower: { nick: 'Tower', name: 'Legionella pneumophila', lines: ['Hot tub time.', 'Charcoal snacks.', 'Hiding in an amoeba.'],
    facts: [
      'I live in water systems, cooling towers and hot tubs, often inside amoebae.',
      'I don\u2019t grow on routine media. I need buffered charcoal yeast extract (BCYE) agar.',
      'My pneumonia can come with diarrhea, confusion and a low sodium.',
      'A fluoroquinolone or azithromycin treats me; beta-lactams don\u2019t.',
      'I was named after a 1976 outbreak at an American Legion convention in Philadelphia.',
    ] },
  ticky: { nick: 'Ticky', name: 'Borrelia burgdorferi', lines: ['Tick taxi!', 'Bullseye!', 'Doxy, my nemesis.'],
    facts: [
      'Black-legged (Ixodes) ticks carry me, usually after being attached for more than a day.',
      'I\u2019m a spirochete that\u2019s hard to culture, so two-tier blood tests find me.',
      'My early sign is an expanding erythema migrans rash. Later I can cause facial palsy, heart block or arthritis.',
      'Doxycycline treats early Lyme disease.',
      'Lyme disease is named after Lyme, Connecticut, where a cluster of childhood arthritis was studied in the 1970s.',
    ] },
  kitty: { nick: 'Kitty', name: 'Toxoplasma gondii', lines: ['Cats are the best.', 'Crescent and proud.', 'Cook your meat!'],
    facts: [
      'Cats are my definitive host. People catch me from undercooked meat or cat litter.',
      'I\u2019m a crescent-shaped protozoan that lives inside cells.',
      'In advanced HIV I cause ring-enhancing brain lesions, and in pregnancy I can infect the baby.',
      'Pyrimethamine with sulfadiazine and leucovorin treats me, and TMP-SMX prevents me in advanced HIV.',
      'Infected rodents lose their fear of cat odour, which helps me get back into cats.',
    ] },
  retro: { nick: 'Retro', name: 'HIV', lines: ['RNA to DNA!', 'U = U.', 'CD4 is my door.'],
    facts: [
      'I\u2019m a retrovirus that infects CD4 T cells.',
      'My reverse transcriptase copies my RNA into DNA, and integrase stitches it into the cell\u2019s genome.',
      'Untreated, I lower the CD4 count over years until opportunistic infections appear.',
      'Antiretroviral therapy keeps me undetectable, and undetectable means untransmittable (U=U).',
      'The \u201cBerlin\u201d and \u201cLondon\u201d patients were cured of me after stem cell transplants from donors with a CCR5 mutation.',
    ] },
  boxcar: { nick: 'Boxcar', name: 'Bacillus anthracis', lines: ['All aboard!', 'Medusa hair day.', 'Spores for days.'],
    facts: [
      'I\u2019m a large gram-positive rod that forms spores in soil.',
      'My rods line up like boxcars, and my colonies look like a \u201cMedusa head\u201d.',
      'Most cases are skin anthrax with a painless black eschar. Inhaled anthrax widens the mediastinum.',
      'Ciprofloxacin or doxycycline treats me, and an antitoxin helps in severe disease.',
      'In 1881, Louis Pasteur publicly tested an anthrax vaccine on sheep at Pouilly-le-Fort.',
    ] },
};
// Roster order, rarity, colours (pastel), shiny colours and tags.
// tags: gram+ gram- virus fungus parasite spiral | resp gut skin neuro blood urine zoo
const ROSTER3 = [
  ['goldie', 1, '#F7D57A', '#F6B3C6', 'gram+ skin blood'],
  ['epi', 1, '#F5EBD0', '#C9E4F5', 'gram+ skin blood'],
  ['cole', 1, '#F6AFCB', '#A9DDF2', 'gram- gut urine'],
  ['lancey', 1, '#B7DFB0', '#D3C3F2', 'gram+ resp neuro'],
  ['chainy', 1, '#F3A68F', '#9EDBCB', 'gram+ skin'],
  ['fae', 1, '#CDE59A', '#F7C6A0', 'gram+ gut urine blood'],
  ['bud', 1, '#FFF0C9', '#C6EBCF', 'fungus gut blood'],
  ['spike', 1, '#B7C4F2', '#F7CFA0', 'virus resp'],
  ['hemi', 1, '#F6BDCB', '#B9E2C2', 'gram- resp'],
  ['mucy', 1, '#F3B7D9', '#BFD9F7', 'gram- resp urine'],
  ['pyo', 2, '#86D4BD', '#F5B4D2', 'gram- resp skin urine'],
  ['spore', 2, '#D9C4A3', '#B8D2F5', 'gram+ gut'],
  ['corky', 2, '#F0B97E', '#B2E6EC', 'gram- spiral gut'],
  ['chilly', 2, '#B3E0F5', '#F7DC8D', 'gram+ neuro gut blood'],
  ['leafy', 2, '#C9E8B0', '#F5CBE4', 'parasite gut'],
  ['bean', 2, '#F4B6B6', '#C2E3B5', 'gram- neuro blood'],
  ['fuzz', 2, '#B5D6A4', '#F2C9A4', 'fungus resp'],
  ['halo', 2, '#F7EBC8', '#D4C6F5', 'fungus neuro'],
  ['wobbly', 2, '#F5C3E6', '#C3EDD9', 'resp'],
  ['pox', 2, '#F7CBD6', '#C9DDF7', 'virus skin neuro'],
  ['tower', 3, '#B6E8CD', '#F5C9A9', 'gram- resp'],
  ['cordy', 3, '#EC8FA6', '#9DD3EC', 'resp'],
  ['twirl', 3, '#E9B6F2', '#B4F0D2', 'spiral skin neuro'],
  ['ticky', 3, '#A9CDF2', '#F5D59A', 'spiral zoo skin'],
  ['ringo', 3, '#F6B8B2', '#BFE7D6', 'parasite blood zoo'],
  ['comma', 3, '#97DED8', '#F5C08A', 'gram- spiral gut'],
  ['kitty', 3, '#F7C1A2', '#C9C2F2', 'parasite neuro zoo'],
  ['retro', 3, '#F3ADAD', '#B5E3F2', 'virus blood'],
  ['bubo', 4, '#C9B3EA', '#F5DD8F', 'gram- zoo blood resp'],
  ['bullet', 4, '#B3C3D6', '#F5B4B4', 'virus neuro zoo'],
  ['boxcar', 4, '#E3E1D0', '#F7C9DD', 'gram+ skin resp zoo'],
];

const OLD_SPECIES = {
 "goldie": {
  "nick": "Goldie",
  "name": "Staphylococcus aureus",
  "lines": [
   "Grapes? Where?",
   "Shiny and proud.",
   "Nose is cozy."
  ],
  "facts": [
   "My golden colour comes from a pigment called staphyloxanthin, which also helps me survive attacks from neutrophils.",
   "I’m a gram-positive coccus that grows in grape-like clusters, and I’m catalase and coagulase positive.",
   "About a third of people carry me in their nose, and I’m a leading cause of skin infections, bacteremia and endocarditis.",
   "If I’m in the blood and methicillin-susceptible, cefazolin or cloxacillin beats vancomycin. Repeat blood cultures and an ID consult save lives.",
   "In 1928, a mold contaminating one of Alexander Fleming’s plates of me led to the discovery of penicillin."
  ]
 },
 "cole": {
  "nick": "Cole",
  "name": "Escherichia coli",
  "lines": [
   "Gut feeling: good.",
   "Mostly harmless!",
   "Wheee, flagella!"
  ],
  "facts": [
   "Most of my strains are peaceful gut residents, and I’m the most common cause of urinary tract infections.",
   "I’m a gram-negative rod that ferments lactose, so my colonies turn pink on MacConkey agar.",
   "My P fimbriae help me climb from the bladder up to the kidney and cause pyelonephritis.",
   "My Shiga toxin strains, like O157:H7, cause bloody diarrhea and HUS, and antibiotics are generally avoided for them.",
   "Theodor Escherich, a paediatrician, described me in 1885 from babies’ stools."
  ]
 },
 "lancey": {
  "nick": "Lancey",
  "name": "Streptococcus pneumoniae",
  "lines": [
   "We’re a pair!",
   "Capsule on, always.",
   "Lancets up!"
  ],
  "facts": [
   "I’m the most common bacterial cause of community-acquired pneumonia.",
   "I’m a lancet-shaped gram-positive diplococcus. I’m alpha-haemolytic and sensitive to optochin.",
   "People without a working spleen are at risk of overwhelming sepsis from me, so they get vaccinated.",
   "When I cause meningitis, dexamethasone given with the first antibiotic dose improves outcomes.",
   "In 1928, Frederick Griffith’s experiments with my rough and smooth forms showed “transformation”, a step toward learning that DNA carries genes."
  ]
 },
 "bud": {
  "nick": "Bud",
  "name": "Candida albicans",
  "lines": [
   "Meet my bud!",
   "Yeast mode.",
   "Hyphae? Maybe later."
  ],
  "facts": [
   "I live quietly in the mouth, gut and vagina, and I can switch between a round yeast and long hyphae.",
   "I’m the yeast that grows germ tubes within a few hours, a quick way labs pick me out.",
   "In a blood culture I’m never written off as a contaminant: lines come out and the eyes get checked.",
   "An echinocandin is the usual first treatment when I’m in the bloodstream.",
   "My species name means “whitening”, after the white patches I make in thrush."
  ]
 },
 "spike": {
  "nick": "Spike",
  "name": "Influenza A virus",
  "lines": [
   "H and N, that’s me.",
   "New look every year.",
   "Achoo!"
  ],
  "facts": [
   "My two surface proteins, haemagglutinin and neuraminidase, are the H and N in names like H1N1.",
   "Small mutations (antigenic drift) mean a new vaccine every year. Swapping whole gene segments (antigenic shift) can start a pandemic.",
   "A bacterial pneumonia, often from S. aureus, can follow me a few days into the illness.",
   "Oseltamivir blocks my neuraminidase. It works best early, but people sick enough for hospital get it whenever they arrive.",
   "My 1918 pandemic killed tens of millions of people around the world."
  ]
 },
 "chainy": {
  "nick": "Chainy",
  "name": "Streptococcus pyogenes",
  "lines": [
   "Follow the leader!",
   "Strep, strep, hooray.",
   "Still scared of penicillin."
  ],
  "facts": [
   "I’m group A strep: strep throat, scarlet fever and impetigo are all me.",
   "I grow in chains, I’m beta-haemolytic, and I’m sensitive to bacitracin.",
   "Untreated strep throat can lead to rheumatic fever weeks later, through antibodies that cross-react with the heart.",
   "Penicillin still reliably kills me. In necrotizing fasciitis, clindamycin is added to switch off my toxins.",
   "My M protein helps me dodge being eaten by phagocytes, and it comes in more than 200 types."
  ]
 },
 "pyo": {
  "nick": "Pyo",
  "name": "Pseudomonas aeruginosa",
  "lines": [
   "Smell that? Grapes.",
   "Hot tub time!",
   "Ceftriaxone can’t catch me."
  ],
  "facts": [
   "I make a blue-green pigment called pyocyanin, and my colonies smell a bit like grapes.",
   "I’m a gram-negative rod that doesn’t ferment lactose, and I’m oxidase positive.",
   "I love water: hot tub folliculitis, contact lens keratitis and swimmer’s ear are all me.",
   "Ceftriaxone doesn’t touch me. Piperacillin-tazobactam, cefepime, ceftazidime or meropenem do.",
   "In cystic fibrosis lungs I switch on alginate and turn mucoid, which makes me very hard to clear."
  ]
 },
 "spore": {
  "nick": "Spore",
  "name": "Clostridioides difficile",
  "lines": [
   "Hand sanitizer? Pfft.",
   "Not soap, please!",
   "I brought my spore."
  ],
  "facts": [
   "My spores shrug off alcohol hand rub, so soap and water is used after caring for a patient with me.",
   "I’m an anaerobic, spore-forming gram-positive rod, and my toxins A and B do the damage.",
   "Antibiotics clear out my competitors in the gut, which is how I take over. Only liquid stool gets tested for me.",
   "Oral vancomycin or fidaxomicin treats me. IV vancomycin doesn’t reach the inside of the gut.",
   "For repeated recurrences, a faecal microbiota transplant from a healthy donor works very well against me."
  ]
 },
 "corky": {
  "nick": "Corky",
  "name": "Helicobacter pylori",
  "lines": [
   "Acid? No thanks.",
   "Urease power!",
   "Twist and shout."
  ],
  "facts": [
   "I make urease, which turns urea into ammonia and buffers the stomach acid around me.",
   "I’m a curved gram-negative rod with a tuft of flagella, and the urea breath test finds me.",
   "I cause most peptic ulcers, and I’m linked to gastric cancer and MALT lymphoma.",
   "Bismuth quadruple therapy for 14 days is a first-line way to clear me in Canada.",
   "In 1984, Barry Marshall drank a culture of me to prove I cause gastritis. He and Robin Warren won the 2005 Nobel Prize."
  ]
 },
 "chilly": {
  "nick": "Chilly",
  "name": "Listeria monocytogenes",
  "lines": [
   "Fridge? Perfect.",
   "Actin rockets, go!",
   "Brrr, cozy."
  ],
  "facts": [
   "I can grow at fridge temperature, so I hide in deli meats, soft cheeses and smoked fish.",
   "I’m a gram-positive rod with tumbling motility, and I build actin “rockets” to move from cell to cell.",
   "Pregnancy, newborns, older adults and weak immune systems put people at risk from me.",
   "Ampicillin covers me but cephalosporins don’t, so ampicillin is added to empiric meningitis treatment for people at risk.",
   "In 2008, a Canadian outbreak of me was traced to ready-to-eat deli meats."
  ]
 },
 "leafy": {
  "nick": "Leafy",
  "name": "Giardia lamblia",
  "lines": [
   "Yes, these are my nuclei.",
   "Falling like a leaf!",
   "Boil your water."
  ],
  "facts": [
   "My two nuclei look like eyes, so I seem to have a face. I swim with a “falling leaf” motion.",
   "I hold onto the small intestine with a sucking disc on my belly.",
   "I cause bloating and greasy, foul-smelling diarrhea. Campers call me “beaver fever”.",
   "Metronidazole or tinidazole treats me. My cysts can survive standard chlorine levels, so backcountry water gets boiled or filtered.",
   "Antonie van Leeuwenhoek saw me in his own stool in 1681, one of the first microbes ever described."
  ]
 },
 "cordy": {
  "nick": "Cordy",
  "name": "Mycobacterium tuberculosis",
  "lines": [
   "Acid-fast, slow life.",
   "Waxy and wise.",
   "See you in 6 weeks."
  ],
  "facts": [
   "My waxy mycolic acid coat makes me acid-fast, so I hold onto the red stain.",
   "I divide only about once a day, so my cultures can take weeks to grow.",
   "When I reactivate, I like the upper lobes and can hollow out cavities.",
   "Treatment is four drugs (RIPE) for two months, then rifampin and isoniazid for four more.",
   "Robert Koch announced my discovery on March 24, 1882, which is now World TB Day."
  ]
 },
 "twirl": {
  "nick": "Twirl",
  "name": "Treponema pallidum",
  "lines": [
   "Guess who I am today.",
   "Corkscrew coming through.",
   "No agar for me."
  ],
  "facts": [
   "I’m a thin corkscrew that can’t be grown on routine lab media.",
   "I’m too thin to see on a gram stain, so I’m spotted with darkfield microscopy or found with blood tests.",
   "They call me “the great imitator”, and my secondary stage can bring a rash on the palms and soles.",
   "Benzathine penicillin G still treats me. A fever in the first day of treatment can be a Jarisch-Herxheimer reaction.",
   "My whole genome was sequenced in 1998, yet I still won’t grow on ordinary lab media."
  ]
 },
 "ringo": {
  "nick": "Ringo",
  "name": "Plasmodium falciparum",
  "lines": [
   "Home sweet RBC.",
   "Ring, ring!",
   "Mosquito taxi, please."
  ],
  "facts": [
   "Female Anopheles mosquitoes carry me. I spend part of my life in the liver and part inside red blood cells.",
   "On a thin smear I show up as rings, often several per cell, and as banana-shaped gametocytes.",
   "I cause the deadliest malaria. A fever in a returning traveller is malaria until proven otherwise.",
   "Severe malaria from me is treated with IV artesunate.",
   "Sickle cell trait protects against severe disease from me, which is why it’s common where I’m common."
  ]
 },
 "comma": {
  "nick": "Comma",
  "name": "Vibrio cholerae",
  "lines": [
   "Salty and sassy.",
   "Surf’s up!",
   "Pass the ORS."
  ],
  "facts": [
   "I’m a curved, comma-shaped rod with a single flagellum, and I love salty water.",
   "My toxin keeps cAMP switched on in gut cells, which pours out litres of “rice-water” stool.",
   "I grow as yellow colonies on TCBS agar.",
   "Oral rehydration solution is the most important treatment for me.",
   "In 1854, John Snow traced a London outbreak of me to the Broad Street pump and had its handle removed."
  ]
 },
 "bubo": {
  "nick": "Bubo",
  "name": "Yersinia pestis",
  "lines": [
   "Safety pin chic.",
   "My flea and me.",
   "History buff."
  ],
  "facts": [
   "Fleas carry me from rodents to people.",
   "My bipolar staining makes me look like a safety pin.",
   "I come in bubonic, septicemic and pneumonic forms. Only the pneumonic form spreads from person to person, by droplets.",
   "Gentamicin, streptomycin, a fluoroquinolone or doxycycline treats me.",
   "The Black Death of the 1300s was me. Alexandre Yersin identified me in 1894."
  ]
 },
 "bullet": {
  "nick": "Bullet",
  "name": "Rabies virus",
  "lines": [
   "Nerves of steel.",
   "Bats are my friends.",
   "Get your PEP!"
  ],
  "facts": [
   "I’m a bullet-shaped virus that travels up nerves to reach the brain.",
   "Inside neurons I can leave clumps called Negri bodies.",
   "In Canada, bats are my main source, and a bat bite can be too small to notice.",
   "After an exposure: wash the wound, then give rabies immune globulin and a vaccine series. Once symptoms start, I’m almost always fatal.",
   "In 1885, Louis Pasteur gave the first rabies vaccine to a boy named Joseph Meister."
  ]
 }
};

// ---- 20 more species (round 4) ----
Object.assign(DRAW, {
  mrsa: p => ({ body: [[40, 42, 14], [64, 34, 14], [86, 46, 14], [30, 70, 13], [46, 92, 13], [74, 94, 13], [62, 66, 26]].map(([x, y, r]) => K.c(x, y, r)), face: [62, 68, 1], box: [16, 20, 100, 107],
    front: `<g transform="translate(96 82)"><path d="M0 -12 L 11 -8 L 10 3 Q 8 11 0 15 Q -8 11 -10 3 L -11 -8 Z" fill="#B9C6D6" stroke="#6F8299" stroke-width="1.6" stroke-linejoin="round"/><path d="M-5 1 l 4 4 l 7 -8" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`, acc: ['hardhat', 62, 43, 1] }),
  gbs: p => ({ body: [[16, 78, 12], [36, 64, 13], [59, 56, 14], [84, 58, 16]].map(([x, y, r]) => K.c(x, y, r)), face: [84, 60, 0.75], front: dxFace(59, 57, 0.55, 'sleepy'), box: [4, 40, 100, 90], acc: ['bow', 84, 42, 0.9], ticks: [104, 30] }),
  vre: p => ({ body: [K.e(42, 64, 22, 18), K.e(80, 60, 22, 18)], face: [80, 61, 0.8], front: dxFace(42, 65, 0.8, 'squint') + `<g transform="translate(60 26)"><path d="M0 -11 L 10 -7 L 9 3 Q 7 10 0 13 Q -7 10 -9 3 L -10 -7 Z" fill="#B9C6D6" stroke="#6F8299" stroke-width="1.5" stroke-linejoin="round"/><path d="M-5 -4 L 0 5 L 5 -4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g>`, box: [20, 42, 102, 82], acc: ['goggles', 80, 58, 0.85] }),
  perf: p => ({ body: [K.rod(14, 42, 92, 42).replace(/rx="21"/, 'rx="10"')], face: [60, 63, 1], box: [14, 42, 106, 84],
    front: [[18, 26, 6], [32, 16, 4], [100, 22, 5], [108, 98, 6], [92, 106, 3.5], [14, 100, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".7" stroke="${p.d}" stroke-width="1.3"/>`).join(''), acc: ['beanie', 60, 44, 1.1], ticks: false }),
  acne: p => ({ body: [K.rod(22, 52, 66, 24), K.c(88, 62, 16)], face: [60, 64, 0.85], box: [22, 46, 104, 78], spots: 4,
    front: `<circle cx="96" cy="54" r="3" fill="#fff" opacity=".7"/>`, acc: ['glasses', 60, 62, 0.8] }),
  noca: p => {
    const st = dxShade(p.b, -0.2);
    const back = `<path d="M54 62 L 30 40 L 16 44 M30 40 L 26 22 M54 62 L 80 92 L 100 90 M80 92 L 82 110 M54 62 L 26 84 L 14 98" stroke="${p.d}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 62 L 30 40 L 16 44 M30 40 L 26 22 M54 62 L 80 92 L 100 90 M80 92 L 82 110 M54 62 L 26 84 L 14 98" stroke="${p.b}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
      [[42, 51], [22, 42], [28, 30], [67, 77], [90, 91], [81, 102], [40, 73], [20, 91]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${st}"/>`).join('');
    return { body: [K.c(60, 56, 22)], face: [60, 58, 0.9], box: [38, 34, 82, 78], back, acc: ['leaf', 62, 36, 1], ticks: [94, 30] };
  },
  prot: p => ({ body: [K.rod(24, 46, 72, 32)], face: [60, 62, 0.95], box: [24, 46, 96, 78],
    back: `<ellipse cx="60" cy="62" rx="56" ry="44" fill="none" stroke="${p.l}" stroke-width="3" opacity=".9"/><ellipse cx="60" cy="62" rx="48" ry="36" fill="none" stroke="${p.l}" stroke-width="2" opacity=".7"/>` +
      [[28, 46, -120], [46, 42, -95], [72, 42, -80], [92, 48, -50], [28, 78, 120], [48, 82, 95], [72, 82, 80], [92, 76, 50]].map(([x, y, a]) => K.wave(x, y, 16, 3, 3, p.d, 1.6, a)).join(''), acc: ['headband', 60, 46, 0.9] }),
  acin: p => ({ body: [K.rod(18, 46, 44, 34), K.rod(58, 44, 44, 34)], face: [80, 61, 0.8], front: dxFace(40, 63, 0.8, 'squint'), box: [18, 44, 102, 80], acc: ['hardhat', 80, 45, 0.85] }),
  salm: p => ({ body: [K.rod(20, 44, 80, 36)], face: [60, 62, 1], box: [20, 44, 100, 80],
    back: [[22, 50, -150], [20, 72, 160], [98, 50, -30], [100, 72, 20], [44, 44, -100], [76, 44, -80], [44, 80, 100], [76, 80, 80]].map(([x, y, a]) => K.wave(x, y, 18, 3.5, 3, p.d, 1.7, a)).join(''),
    front: `<circle cx="86" cy="56" r="4" fill="${INK}" opacity=".55"/>`, acc: ['bow', 60, 44, 1] }),
  campy: p => ({ body: [K.path('M8 74 C 18 44, 44 40, 60 62 C 76 40, 102 44, 112 74 C 100 62, 84 58, 70 72 C 66 76, 54 76, 50 72 C 36 58, 20 62, 8 74 Z')], face: [60, 66, 0.75], box: [8, 44, 112, 76],
    back: K.wave(8, 74, 16, 3, 3, p.d, 1.6, 140) + K.wave(112, 74, 16, 3, 3, p.d, 1.6, 40), acc: ['beret', 60, 56, 0.8], ticks: [92, 30] }),
  gono: p => ({ body: [K.path('M50 40 C 24 36, 22 84, 50 80 C 44 68, 44 52, 50 40 Z'), K.path('M56 40 C 82 36, 84 84, 56 80 C 62 68, 62 52, 56 40 Z')], face: [37, 61, 0.55], front: dxFace(69, 61, 0.55, 'wow'), box: [24, 38, 84, 82],
    back: `<circle cx="54" cy="61" r="50" fill="#EBE3F7" opacity=".75" stroke="${p.d}" stroke-width="1.4" stroke-dasharray="3 5"/><path d="M84 30 C 96 32, 104 42, 100 52 C 94 48, 86 48, 82 42 C 78 36, 80 31, 84 30 Z" fill="#C9B7E8" opacity=".8"/>`, acc: ['star', 54, 34, 0.8] }),
  pasty: p => ({ body: [K.rod(28, 50, 64, 28)], face: [60, 64, 0.85], box: [28, 50, 92, 78],
    front: `<ellipse cx="38" cy="64" rx="7" ry="10" fill="${dxShade(p.b, -0.28)}" opacity=".7"/><ellipse cx="82" cy="64" rx="7" ry="10" fill="${dxShade(p.b, -0.28)}" opacity=".7"/>` +
      `<g fill="#C9A58A" opacity=".85" transform="translate(98 24)"><ellipse rx="6" ry="5"/><circle cx="-6" cy="-7" r="2.4"/><circle cx="-1" cy="-10" r="2.4"/><circle cx="5" cy="-9" r="2.4"/><circle cx="8" cy="-4" r="2.2"/></g>`, acc: ['bow', 60, 50, 0.9], ticks: [16, 30] }),
  vulni: p => ({ body: [K.path('M28 30 C 70 18, 102 46, 92 78 C 86 96, 64 104, 46 98 C 36 94, 40 84, 48 84 C 66 86, 76 74, 74 60 C 72 46, 54 38, 36 44 C 26 46, 20 34, 28 30 Z')], face: [80, 64, 0.72], box: [22, 22, 98, 102],
    back: K.wave(28, 30, 22, 4, 4, p.d, 1.8, 200),
    front: `<g transform="translate(26 92)"><path d="M-12 4 Q -12 -10 0 -10 Q 12 -10 12 4 Z" fill="#E9E2D6" stroke="#A3967F" stroke-width="1.4"/><path d="M-6 3 L -3 -7 M0 3 L 0 -8 M6 3 L 3 -7" stroke="#A3967F" stroke-width="1.1"/><circle cx="0" cy="0" r="2.6" fill="#fff"/></g>`, acc: ['umbrella', 80, 46, 0.8] }),
  lepto: p => ({ body: [K.c(92, 74, 14)], face: [92, 75, 0.58], box: [78, 60, 106, 88], spots: 2,
    back: K.wave(12, 74, 70, 6, 12, p.d, 9) + K.wave(12, 74, 70, 6, 12, p.b, 5.5) + `<path d="M12 74 C 4 70, 4 58, 14 56" stroke="${p.d}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M12 74 C 4 70, 4 58, 14 56" stroke="${p.b}" stroke-width="5.5" fill="none" stroke-linecap="round"/>` +
      [[30, 30], [52, 24], [74, 32]].map(([x, y]) => `<path d="M${x} ${y - 7} Q ${x + 4} ${y} ${x} ${y + 4} Q ${x - 4} ${y} ${x} ${y - 7} Z" fill="#7CC7E0" opacity=".8"/>`).join(''), acc: ['umbrella', 92, 58, 0.7], ticks: false }),
  pcp: p => ({ body: [K.c(60, 62, 34)], face: [60, 70, 0.9], box: [26, 28, 94, 96], spots: 0,
    front: [[44, 46], [60, 40], [76, 46]].map(([x, y]) => `<path d="M${x - 6} ${y} A 6 6 0 0 0 ${x + 6} ${y} A 7 4 0 0 1 ${x - 6} ${y} Z" fill="${p.d}" opacity=".55"/>`).join(''), acc: ['scarf', 60, 88, 1.2] }),
  histo: p => ({ body: [K.e(44, 74, 11, 9), K.e(80, 76, 10, 8), K.e(62, 58, 19, 16)], face: [62, 59, 0.7], box: [32, 42, 92, 86], spots: 2,
    back: `<circle cx="60" cy="64" r="48" fill="#F3E7DD" opacity=".8" stroke="${p.d}" stroke-width="1.4" stroke-dasharray="3 5"/>`, front: dxFace(44, 75, 0.35, 'sleepy') + dxFace(80, 77, 0.33, 'sleepy'), acc: ['bug', 98, 24, 0.9], ticks: [16, 26] }),
  mucor: p => ({ body: [K.c(60, 44, 26)], face: [60, 46, 0.95], box: [34, 18, 86, 70],
    back: `<path d="M60 68 C 56 84, 64 92, 60 110 M60 110 L 46 116 M60 110 L 74 116 M60 110 L 60 118" stroke="${dxShade(p.b, -0.25)}" stroke-width="8" fill="none" stroke-linecap="round"/>`,
    front: [[46, 30], [74, 32], [42, 54], [78, 56], [60, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${p.d}" opacity=".6"/>`).join(''), acc: ['beret', 60, 22, 1], ticks: [92, 76] }),
  cmv: p => ({ body: [K.c(60, 62, 44)], face: [60, 64, 0.85], box: [16, 18, 104, 106], spots: 3,
    front: `<circle cx="60" cy="62" r="25" fill="${p.l}" opacity=".6"/><circle cx="60" cy="62" r="25" fill="none" stroke="${p.d}" stroke-width="1.5" stroke-dasharray="2 3"/>`, acc: ['glasses', 60, 61, 1.1] }),
  hsv: p => ({ body: [K.c(60, 62, 32)], face: [60, 65, 1], box: [28, 30, 92, 94], spots: 3,
    back: K.hairs(60, 62, 32, 32, 22, 6, p.d, 1.6),
    front: `<path d="M60 40 L 79 51 L 79 73 L 60 84 L 41 73 L 41 51 Z" fill="none" stroke="${p.l}" stroke-width="2.4" opacity=".8"/>`, acc: ['scarf', 60, 86, 1.1] }),
  strongy: p => ({ body: [[16, 86, 8], [28, 78, 9], [40, 72, 10], [52, 74, 10], [64, 80, 10], [76, 80, 11], [90, 70, 15]].map(([x, y, r]) => K.c(x, y, r)), face: [90, 70, 0.65], box: [8, 55, 105, 94], spots: 3, acc: ['beanie', 90, 57, 0.75], ticks: [100, 36] }),
});
Object.assign(NEW_SPECIES, {
  mrsa: { nick: 'Mersa', name: 'Staphylococcus aureus (MRSA)', lines: ['Methicillin? Never heard of it.', 'Shields up.', 'Clusters are cozy.'], facts: [
    'I\u2019m the S. aureus that picked up the mecA gene and shrugs off methicillin and most beta-lactams.',
    'mecA makes an altered penicillin-binding protein, PBP2a, that beta-lactams barely bind.',
    'I cause skin abscesses, pneumonia, bacteremia and endocarditis, in hospitals and in the community.',
    'Vancomycin or daptomycin treat my serious infections. Daptomycin isn\u2019t used for pneumonia because lung surfactant inactivates it.',
    'I was first reported in 1961, about two years after methicillin came into use.'] },
  gbs: { nick: 'Aggie', name: 'Streptococcus agalactiae (group B strep)', lines: ['Group B, best group.', 'Chains, but gentle.', 'Hi, little ones.'], facts: [
    'I\u2019m group B strep. I live quietly in the gut and genital tract of many healthy adults.',
    'I\u2019m a gram-positive coccus in chains with a narrow zone of beta-hemolysis.',
    'I\u2019m a leading cause of sepsis and meningitis in newborns, and of skin, bone and blood infections in older adults with diabetes.',
    'Penicillin treats me. Pregnant people who screen positive get IV antibiotics during labour.',
    'The CAMP test that identifies me is named after Christie, Atkins and Munch-Petersen, who described it in 1944.'] },
  vre: { nick: 'Vex', name: 'Enterococcus faecium (VRE)', lines: ['Vancomycin bounces off.', 'Fae is the soft one.', 'D-Ala-D-Lac, baby.'], facts: [
    'I\u2019m Fae\u2019s tougher cousin. Most vancomycin-resistant enterococci are E. faecium, like me.',
    'I\u2019m a gram-positive coccus in pairs and short chains, and I swap one building block of my wall so vancomycin can\u2019t grab on.',
    'I cause bloodstream, urinary and abdominal infections, mostly in hospital patients who\u2019ve had lots of antibiotics.',
    'Linezolid or daptomycin treat me. Most of my strains also resist ampicillin.',
    'My vanA genes have jumped into S. aureus a handful of times, making rare vancomycin-resistant S. aureus.'] },
  perf: { nick: 'Puff', name: 'Clostridium perfringens', lines: ['Excuse me.', 'Bubbles everywhere.', 'Oxygen? Gross.'], facts: [
    'I live in soil and in the gut.',
    'I\u2019m a big, boxy gram-positive rod. I\u2019m an anaerobe, and I make a double zone of hemolysis on blood agar.',
    'My alpha toxin causes gas gangrene, which spreads through muscle fast and puts gas in the tissue. I also cause a common type of food poisoning.',
    'Gas gangrene needs urgent surgery plus penicillin and clindamycin, which turns down my toxin.',
    'Gas gangrene killed huge numbers of wounded soldiers in the First World War.'] },
  acne: { nick: 'Pim', name: 'Cutibacterium acnes', lines: ['Shoulder buddy.', 'Slow and steady.', 'Pores are home.'], facts: [
    'I live in hair follicles and oil glands, especially on the face, chest, back and shoulders.',
    'I\u2019m a slow-growing gram-positive rod that likes low oxygen, so labs may hold my cultures for up to 2 weeks.',
    'I\u2019m a common cause of shoulder prosthetic joint infections and brain shunt infections.',
    'Penicillin, ceftriaxone or vancomycin treat me. Metronidazole doesn\u2019t, even though it treats most anaerobes.',
    'I was called Propionibacterium acnes until 2016, when I got my own genus.'] },
  noca: { nick: 'Branchy', name: 'Nocardia', lines: ['Branch out!', 'Dusty and proud.', 'A little acid-fast.'], facts: [
    'I live in soil and dust, and people breathe me in.',
    'I\u2019m a branching, beaded gram-positive rod, and I\u2019m weakly acid-fast.',
    'I cause lung nodules and brain abscesses, mostly in people on steroids or after a transplant.',
    'TMP-SMX is the backbone of my treatment, usually for 6 months or more.',
    'I\u2019m named after Edmond Nocard, a French vet who found a relative of mine in cattle in 1888.'] },
  prot: { nick: 'Swarmy', name: 'Proteus mirabilis', lines: ['Swarm time!', 'Stones are my craft.', 'Rings on rings.'], facts: [
    'I live in the gut, and I\u2019m a common cause of urinary tract infections.',
    'I\u2019m a gram-negative rod that swarms across agar plates in rings.',
    'My urease turns urine alkaline and builds struvite stones, including staghorn stones.',
    'I\u2019m naturally resistant to nitrofurantoin and tetracyclines, so my UTIs need another drug.',
    'I\u2019m named after Proteus, a Greek sea god who could change his shape.'] },
  acin: { nick: 'Acey', name: 'Acinetobacter baumannii', lines: ['Dry surfaces? Fine.', 'ICU regular.', 'Resistant to it all.'], facts: [
    'I can survive for weeks on dry hospital surfaces.',
    'I\u2019m a plump gram-negative coccobacillus.',
    'I cause ventilator pneumonia, line infections and wound infections in ICUs.',
    'Many of my strains resist carbapenems. Options include sulbactam-durlobactam and cefiderocol.',
    'I infected so many soldiers wounded in Iraq that I was nicknamed \u201cIraqibacter\u201d.'] },
  salm: { nick: 'Sal', name: 'Salmonella enterica', lines: ['Eggs? Count me in.', 'Turtles are my friends.', 'Black dot, big deal.'], facts: [
    'I live in the guts of animals, so I travel in eggs, poultry and pet reptiles.',
    'I\u2019m a motile gram-negative rod that makes hydrogen sulfide, so my colonies turn black on some media.',
    'I cause diarrhea and fever, and sometimes bloodstream infections that seed aneurysms, bones and joints.',
    'Most of my gut infections settle without antibiotics, and antibiotics can make carriage last longer.',
    'I\u2019m named after Daniel Salmon, though his assistant Theobald Smith found me in pigs in 1885.'] },
  campy: { nick: 'Wing', name: 'Campylobacter jejuni', lines: ['Gull wings!', 'Chicken is my ride.', '42\u00b0C is perfect.'], facts: [
    'I\u2019m one of the most common causes of bacterial diarrhea, mostly from undercooked poultry.',
    'I\u2019m a curved gram-negative rod shaped like a gull\u2019s wing, and I like low oxygen and 42\u00b0C.',
    'About 1 in 1000 of my infections is followed by Guillain-Barr\u00e9 syndrome.',
    'Most of my infections settle on their own. Azithromycin is used when treatment is needed.',
    'I\u2019m so common in chickens partly because their body temperature, about 42\u00b0C, suits me.'] },
  gono: { nick: 'Gonzo', name: 'Neisseria gonorrhoeae', lines: ['Inside a neutrophil. Cozy.', 'Bean twins, again.', 'Partners too!'], facts: [
    'I spread through sex and infect the urethra, cervix, rectum and throat.',
    'I\u2019m a gram-negative diplococcus, often seen inside neutrophils.',
    'I can spread to the blood and cause a rash, tenosynovitis and septic arthritis.',
    'Ceftriaxone is my main treatment, and partners need treatment too.',
    'Thayer-Martin agar, made for me, is chocolate agar with antibiotics added to stop other microbes.'] },
  pasty: { nick: 'Paws', name: 'Pasteurella multocida', lines: ['Kitty kisses.', 'Fast and swollen.', 'Dark at both ends.'], facts: [
    'I live in the mouths of cats and dogs.',
    'I\u2019m a small gram-negative coccobacillus that often stains darker at both ends.',
    'After a cat or dog bite, I can cause redness and swelling within a day, faster than most bite infections.',
    'Amoxicillin-clavulanate covers me and the other usual bite bacteria.',
    'Louis Pasteur made an early vaccine against me, for chicken cholera, in 1880.'] },
  vulni: { nick: 'Oyster', name: 'Vibrio vulnificus', lines: ['Salty and warm.', 'Shuck it.', 'Livers beware.'], facts: [
    'I live in warm, salty coastal water and in raw oysters.',
    'I\u2019m a curved gram-negative rod.',
    'In people with liver disease, I can cause sepsis and blistering skin infections that kill within days.',
    'Doxycycline plus ceftriaxone treat me, and infected skin often needs fast surgery.',
    'As coastal waters warm, my cases are turning up farther north.'] },
  lepto: { nick: 'Hooky', name: 'Leptospira interrogans', lines: ['Question everything.', 'Puddle jumper.', 'Rats are my ride.'], facts: [
    'Rats and other animals shed me in urine into water and soil, and I get in through cuts or mucous membranes.',
    'I\u2019m a thin spirochete with hooked ends like a question mark, which is where interrogans comes from.',
    'I cause fever, red eyes and muscle pain. Severe cases (Weil\u2019s disease) bring jaundice, kidney failure and lung bleeding.',
    'Doxycycline treats mild cases, and IV penicillin or ceftriaxone treats severe ones.',
    'Outbreaks often follow floods and adventure races through muddy water.'] },
  pcp: { nick: 'Jiro', name: 'Pneumocystis jirovecii', lines: ['Lungs only, please.', 'Silver suits me.', 'Low CD4? Hello.'], facts: [
    'I\u2019m a fungus that lives only in human lungs.',
    'I don\u2019t grow in culture, so labs find me with special stains or PCR.',
    'I cause pneumonia with very low oxygen in people with low CD4 counts or on long-term steroids.',
    'TMP-SMX treats and prevents me, and steroids help when oxygen is very low.',
    'My species is named after Otto Jirovec, a Czech parasitologist. I was long mistaken for a protozoan.'] },
  histo: { nick: 'Batty', name: 'Histoplasma capsulatum', lines: ['Cave dweller.', 'Mould outside, yeast inside.', 'Hiding in macrophages.'], facts: [
    'I live in soil mixed with bird and bat droppings, especially in the Ohio and Mississippi river valleys and along the St. Lawrence.',
    'I grow as a mould in soil and as a tiny yeast inside your macrophages.',
    'Most of my infections are silent, but I can cause pneumonia, or spread through the body in people with weak immunity.',
    'Itraconazole treats milder disease, and amphotericin B is used for severe disease.',
    'Cave explorers and people cleaning out old chicken coops are classic catches.'] },
  mucor: { nick: 'Rhizo', name: 'Rhizopus (Mucorales)', lines: ['Bread is my home.', 'Ribbons, not threads.', 'Sugar rush!'], facts: [
    'I\u2019m a fast-growing mould on bread, fruit and rotting plants.',
    'My hyphae are wide and ribbon-like, with few cross-walls.',
    'I invade blood vessels in the sinuses and brain, mostly in diabetic ketoacidosis or neutropenia.',
    'Amphotericin B plus urgent surgery treat me. Voriconazole doesn\u2019t work on me.',
    'Black dead tissue on the palate or nose is a classic warning sign of me.'] },
  cmv: { nick: 'Owl', name: 'Cytomegalovirus', lines: ['Owl\u2019s eye, at your service.', 'Here for life.', 'Transplants are my thing.'], facts: [
    'I\u2019m a herpesvirus, and more than half of adults carry me silently for life.',
    'Infected cells swell up with \u201cowl\u2019s eye\u201d inclusions.',
    'In transplant patients and advanced HIV, I cause colitis, pneumonitis and retinitis.',
    'Ganciclovir or valganciclovir treat me.',
    'I\u2019m the most common infection passed to babies before birth, and a leading non-genetic cause of hearing loss in children.'] },
  hsv: { nick: 'Coldy', name: 'Herpes simplex virus 1', lines: ['Cold sore, warm heart.', 'Napping in a nerve.', 'Back again!'], facts: [
    'I cause cold sores, and I hide in nerve cells between flares.',
    'A Tzanck smear of my blisters shows multinucleated giant cells.',
    'I\u2019m the most common cause of sporadic viral encephalitis, often in the temporal lobes.',
    'IV acyclovir should start as soon as my encephalitis is suspected.',
    'Wrestlers can pass me skin to skin, which they call herpes gladiatorum.'] },
  strongy: { nick: 'Wiggles', name: 'Strongyloides stercoralis', lines: ['Barefoot? Perfect.', 'I never leave.', 'Steroids? Party.'], facts: [
    'My larvae live in soil and burrow in through bare feet.',
    'I can finish my whole life cycle inside one person, so I can stay for decades.',
    'Steroids can trigger hyperinfection, which spreads me through the body with gut bacteria hitching a ride.',
    'Ivermectin treats me.',
    'People from places where I\u2019m common are often tested for me before starting steroids or transplant drugs.'] },
});
ROSTER3.push(
  ['gbs', 1, '#C8E6F5', '#F6C8A8', 'gram+ blood neuro'],
  ['prot', 1, '#F2D2A6', '#B9DDF0', 'gram- urine'],
  ['salm', 1, '#F7C4A8', '#B8E5D1', 'gram- gut zoo'],
  ['campy', 1, '#B9E3D2', '#F7C2D6', 'gram- spiral gut zoo'],
  ['hsv', 1, '#F5BFD0', '#BFE3C2', 'virus skin neuro'],
  ['acne', 1, '#F3D3C2', '#C9D8F5', 'gram+ skin'],
  ['mrsa', 2, '#F2C46D', '#C8B6F0', 'gram+ skin blood'],
  ['vre', 2, '#B6DB86', '#F2B6C8', 'gram+ gut urine blood'],
  ['gono', 2, '#F6C6D0', '#C7E8C2', 'gram- blood'],
  ['pasty', 2, '#E9D2B6', '#C2D7F2', 'gram- skin zoo'],
  ['cmv', 2, '#D8C6F0', '#F5DCA6', 'virus blood'],
  ['histo', 2, '#F0E2B8', '#C7D9F2', 'fungus resp'],
  ['perf', 2, '#D8C2A8', '#B6E1E8', 'gram+ skin gut'],
  ['acin', 3, '#C9D9B8', '#F2C2C2', 'gram- resp skin'],
  ['noca', 3, '#E8D8B0', '#BFD2F2', 'gram+ resp neuro'],
  ['vulni', 3, '#A8DCE8', '#F7CFA2', 'gram- spiral skin blood'],
  ['lepto', 3, '#B7E3C4', '#F2C0DC', 'spiral zoo blood'],
  ['pcp', 3, '#D6E5F5', '#F5D2B5', 'fungus resp'],
  ['mucor', 3, '#C6D4A8', '#E8C2F0', 'fungus resp'],
  ['strongy', 3, '#F2CFC2', '#C5E2D6', 'parasite gut'],
);

// ---- Procedural drawings for the big roster (round 5). Each template is one kind of microbe; the seed varies it. ----
function dxHsl(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); }
function autoPal(id) { const h = dxHash(id + 'pal') % 360; return [dxHsl(h, 62, 81), dxHsl((h + 150) % 360, 66, 80)]; }
const AUTO_ACC = ['leaf', 'bow', 'beanie', 'hardhat', 'umbrella', 'flower', 'goggles', 'gradcap', 'scarf', 'headband', 'beret', 'glasses', 'star'];
function autoAcc(id, fx, fy, fs) {
  const t = AUTO_ACC[dxHash(id + 'acc') % AUTO_ACC.length];
  if (t === 'glasses' || t === 'goggles') return [t, fx, fy - 2 * fs, fs];
  if (t === 'scarf') return [t, fx, fy + 15 * fs, fs * 1.1];
  if (t === 'headband') return [t, fx, fy - 26 * fs, fs];
  return [t, fx, fy - 19 * fs, fs];
}
const hex = (cx, cy, r, rot = 0) => K.path(Array.from({ length: 6 }, (_, i) => { const a = rot + (i / 6) * Math.PI * 2; return `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`; }).join(' ') + ' Z');
const flag = (pts, p, len = 16, amp = 3) => pts.map(([x, y, a]) => K.wave(x, y, len, amp, 3, p.d, 1.7, a)).join('');
const halo = (cx, cy, r, p, fill = '#fff') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" opacity=".55" stroke="${p.d}" stroke-dasharray="3 5" stroke-width="1.4"/>`;
const AUTO = {
  cluster: (p, r) => { const c = [[60, 64, 24]]; for (let i = 0; i < 6 + Math.floor(r() * 3); i++) { const a = i * 1.05 + r() * 0.5; c.unshift([60 + Math.cos(a) * 30, 64 + Math.sin(a) * 30, 11 + r() * 4]); } return { body: c.map(([x, y, q]) => K.c(x, y, q)), face: [60, 66, 0.95], box: [20, 24, 100, 104] }; },
  chain: (p, r) => { const n = 4 + Math.floor(r() * 3), amp = 8 + r() * 14, c = []; for (let i = 0; i < n; i++) { const t = i / (n - 1); c.push([14 + t * 88, 66 + Math.sin(t * Math.PI * (1 + r())) * amp * (r() > .5 ? 1 : -1), 10 + t * 5]); } const L = c[n - 1]; return { body: c.map(([x, y, q]) => K.c(x, y, q)), face: [L[0], L[1] + 1, 0.62], front: dxFace(c[n - 2][0], c[n - 2][1] + 1, 0.42, 'sleepy'), box: [4, 40, 116, 92] }; },
  pair: (p, r) => { const w = 20 + r() * 4, tilt = (r() - 0.5) * 16; return { body: [K.e(40, 62, w, 17, tilt), K.e(80, 62, w, 17, -tilt)], face: [80, 63, 0.78], front: dxFace(40, 63, 0.78, r() > .5 ? 'sleepy' : 'squint'), box: [18, 44, 102, 80] }; },
  tetrad: (p, r) => ({ body: [K.c(44, 46, 16), K.c(76, 46, 16), K.c(44, 78, 16), K.c(76, 78, 17)], face: [76, 79, 0.62], front: dxFace(44, 47, 0.45, 'sleepy') + dxFace(76, 47, 0.45, 'joy') + dxFace(44, 79, 0.45, 'happy'), box: [28, 30, 94, 96] }),
  diplo: (p, r) => ({ body: [K.path('M50 32 C 20 28, 18 92, 50 88 C 43 74, 43 46, 50 32 Z'), K.path('M58 32 C 88 28, 90 92, 58 88 C 65 74, 65 46, 58 32 Z')], face: [36, 61, 0.6], front: dxFace(72, 61, 0.6, 'joy'), box: [18, 30, 90, 90] }),
  rod: (p, r) => { const w = 70 + r() * 24, h = 30 + r() * 10, x = 60 - w / 2, y = 62 - h / 2, fl = r(); const back = fl < 0.35 ? flag([[x + 4, y + 4, -140], [x + w - 4, y + 4, -40], [x + 4, y + h - 4, 140], [x + w - 4, y + h - 4, 40]], p) : fl < 0.6 ? K.wave(x + w - 2, 62, 22, 5, 4, p.d, 2) : ''; return { body: [K.rod(x, y, w, h)], face: [60, 63, 0.95], box: [x, y, x + w, y + h], back }; },
  caprod: (p, r) => ({ body: [K.rod(18, 46, 84, 34)], face: [60, 63, 0.95], box: [18, 46, 102, 80], back: `<rect x="6" y="32" width="108" height="62" rx="31" fill="#fff" opacity=".5" stroke="${p.d}" stroke-dasharray="3 5" stroke-width="1.4"/>` }),
  boxrod: (p, r) => ({ body: [K.rod(6, 44, 52, 38).replace(/rx="19"/, 'rx="8"'), K.rod(62, 44, 52, 38).replace(/rx="19"/, 'rx="8"')], face: [88, 63, 0.75], front: dxFace(32, 63, 0.6, 'sleepy') + (r() > .5 ? `<ellipse cx="22" cy="63" rx="7" ry="10" fill="#FFFDF5" opacity=".9"/>` : ''), box: [6, 44, 114, 82] }),
  drumstick: (p, r) => ({ body: [K.rod(10, 54, 70, 20), K.c(88, 64, 18)], face: [88, 65, 0.65], box: [10, 46, 106, 82], front: `<circle cx="88" cy="64" r="11" fill="#FFFDF5" opacity=".55"/>` }),
  cocco: (p, r) => { const back = r() > .5 ? K.hairs(60, 62, 26, 18, 16, 5, p.d, 1.3) : ''; return { body: [K.rod(32, 44, 56, 38)], face: [60, 63, 0.9], box: [32, 44, 88, 82], back }; },
  bipolar: (p, r) => ({ body: [K.rod(26, 46, 68, 34)], face: [60, 64, 0.85], box: [26, 46, 94, 80], front: `<ellipse cx="37" cy="63" rx="7" ry="11" fill="${dxShade(p.b, -0.28)}" opacity=".7"/><ellipse cx="83" cy="63" rx="7" ry="11" fill="${dxShade(p.b, -0.28)}" opacity=".7"/>` }),
  spindle: (p, r) => ({ body: [K.path('M6 64 C 30 40, 90 40, 114 60 C 90 82, 30 84, 6 64 Z')], face: [60, 62, 0.9], box: [6, 44, 114, 82] }),
  club: (p, r) => ({ body: [K.path('M16 82 L 52 52 A 8 8 0 0 1 60 62 L 26 90 A 6 6 0 0 1 16 82 Z'), K.rod(54, 40, 54, 26, -14), K.c(104, 48, 14)], face: [80, 52, 0.75], box: [16, 34, 116, 92] }),
  curved: (p, r) => ({ body: [K.path('M26 36 C 66 22, 100 48, 92 78 C 86 98, 60 104, 42 96 C 32 92, 36 82, 44 82 C 62 84, 72 72, 70 60 C 68 48, 52 42, 34 48 C 24 50, 18 40, 26 36 Z')], face: [80, 66, 0.72], box: [22, 26, 98, 102], back: K.wave(26, 36, 22, 4, 4, p.d, 1.8, 200) }),
  gull: (p, r) => ({ body: [K.path('M8 74 C 18 44, 44 40, 60 62 C 76 40, 102 44, 112 74 C 100 62, 84 58, 70 72 C 66 76, 54 76, 50 72 C 36 58, 20 62, 8 74 Z')], face: [60, 66, 0.75], box: [8, 44, 112, 76] }),
  spiral: (p, r) => { const amp = 8 + r() * 10, n = 6 + Math.floor(r() * 6); return { body: [K.c(98, 60, 14)], face: [98, 61, 0.58], box: [84, 46, 112, 74], spots: 2, back: K.wave(6, 66, 80, amp, n, p.d, 10) + K.wave(6, 66, 80, amp, n, p.b, 6.5) }; },
  branch: (p, r) => { const st = dxShade(p.b, -0.2), d = 'M60 62 L 34 38 L 18 42 M34 38 L 30 18 M60 62 L 88 90 L 108 86 M88 90 L 90 110 M60 62 L 26 86 L 12 98 M60 62 L 98 36'; return { body: [K.c(60, 60, 21)], face: [60, 62, 0.88], box: [40, 40, 80, 80], back: `<path d="${d}" stroke="${p.d}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${p.b}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + [[46, 50], [24, 40], [31, 27], [74, 76], [98, 88], [42, 75], [20, 92], [80, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${st}"/>`).join('') }; },
  acidfast: (p, r) => { const bend = r() * 20 - 10; return { body: [K.rod(14, 46, 92, 32, bend)], face: [60, 62, 0.95], box: [14, 42, 106, 82], back: `<rect x="14" y="46" width="92" height="32" rx="16" transform="rotate(${bend} 60 62)" fill="none" stroke="#FFE3EC" stroke-width="10"/>` }; },
  intra: (p, r) => ({ body: [K.c(48, 56, 9), K.c(66, 52, 10), K.c(74, 70, 9), K.c(54, 74, 9), K.c(61, 63, 13)], face: [61, 64, 0.55], box: [38, 42, 84, 84], spots: 0, back: `<circle cx="60" cy="62" r="50" fill="#F7E6DC" opacity=".85" stroke="${p.d}" stroke-width="1.4" stroke-dasharray="3 5"/><circle cx="86" cy="36" r="10" fill="#E6D2E8" opacity=".9"/>` }),
  pleo: (p, r) => ({ body: [K.blob(60, 62, 32, 5 + Math.floor(r() * 3), 7, Math.floor(r() * 50))], face: [60, 63, 1], box: [24, 26, 96, 98] }),
  yeast: (p, r) => { const a = r() * Math.PI * 2, bx = 58 + Math.cos(a) * 38, by = 62 + Math.sin(a) * 34; return { body: [K.e(bx, by, 13, 11), K.e(58, 62, 34, 30)], face: [58, 64, 1.05], front: dxFace(bx, by + 1, 0.38, 'sleepy'), box: [24, 32, 92, 92] }; },
  capyeast: (p, r) => ({ body: [K.c(60, 62, 24), K.c(82, 46, 9)], face: [60, 64, 0.95], box: [36, 38, 84, 86], back: halo(62, 60, 46, p) }),
  pseudo: (p, r) => ({ body: [K.e(18, 86, 12, 7, -30), K.e(36, 74, 13, 8, -30), K.e(56, 64, 14, 9, -20), K.e(84, 56, 23, 19)], face: [84, 57, 0.75], box: [6, 36, 108, 94] }),
  mould: (p, r) => { let back = `<path d="M60 112 L 60 64 M60 92 L 40 106 M60 84 L 80 100" stroke="${dxShade(p.b, -0.25)}" stroke-width="6" stroke-linecap="round"/>`; const heads = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i * 0.1125); heads.push(K.c(60 + Math.cos(a) * 30, 46 + Math.sin(a) * 30, 5)); } return { body: [...heads, K.c(60, 48, 21)], face: [60, 50, 0.9], box: [20, 10, 100, 70], back }; },
  ribbon: (p, r) => ({ body: [K.c(60, 44, 25)], face: [60, 46, 0.95], box: [34, 18, 86, 70], back: `<path d="M60 68 C 54 84, 66 92, 60 110 M60 110 L 46 116 M60 110 L 74 116" stroke="${dxShade(p.b, -0.25)}" stroke-width="9" fill="none" stroke-linecap="round"/>` }),
  derm: (p, r) => ({ body: [K.path('M60 22 A 40 40 0 1 1 59.9 22 Z M60 46 A 16 16 0 1 0 60.1 46 Z')], face: [60, 92, 0.6], box: [20, 22, 100, 102], spots: 4, front: '' }),
  spherule: (p, r) => ({ body: [K.c(60, 62, 44)], face: [60, 82, 0.75], box: [16, 18, 104, 106], spots: 0, front: [[42, 44], [56, 38], [72, 42], [80, 56], [38, 60], [52, 56], [66, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${p.l}" stroke="${p.d}" stroke-width="1.2"/>`).join('') }),
  broadbud: (p, r) => ({ body: [K.c(44, 64, 26), K.c(80, 58, 20)], face: [44, 66, 0.85], front: dxFace(80, 59, 0.6, 'joy') + `<rect x="60" y="50" width="12" height="22" fill="${p.b}"/>`, box: [18, 36, 100, 90], back: halo(56, 62, 50, p, p.l) }),
  pilot: (p, r) => { const buds = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; buds.push(K.c(60 + Math.cos(a) * 34, 62 + Math.sin(a) * 34, 7)); } return { body: [...buds, K.c(60, 62, 28)], face: [60, 64, 0.95], box: [20, 22, 100, 102] }; },
  cigar: (p, r) => ({ body: [K.e(60, 62, 42, 15, -18), K.e(98, 34, 8, 5, -18)], face: [60, 62, 0.8], box: [18, 26, 106, 82], back: `<path d="M8 108 C 30 98, 40 104, 52 92 M10 96 l 8 -8" stroke="#6B8E3A" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="18" cy="100" r="4" fill="#E87A8A"/>` }),
  vspike: (p, r) => { const n = 9 + Math.floor(r() * 6); return { body: [K.c(60, 62, 30)], face: [60, 64, 1.0], box: [30, 32, 90, 92], back: K.knobs(60, 62, 28, 41 + r() * 4, n, p, 3.6 + r() * 1.6, r() > .5 ? '#F7CF5A' : null) }; },
  vcrown: (p, r) => ({ body: [K.c(60, 62, 30)], face: [60, 64, 1.0], box: [30, 32, 90, 92], back: K.knobs(60, 62, 28, 42, 16, p, 5.6, '#F7CF5A') }),
  vicosa: (p, r) => ({ body: [hex(60, 62, 36, Math.PI / 6 * Math.floor(r() * 2))], face: [60, 64, 1.0], box: [26, 28, 94, 96], back: r() > .5 ? [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 6 + i * Math.PI / 3; return `<line x1="${60 + Math.cos(a) * 36}" y1="${62 + Math.sin(a) * 36}" x2="${60 + Math.cos(a) * 48}" y2="${62 + Math.sin(a) * 48}" stroke="${p.d}" stroke-width="2.2"/><circle cx="${60 + Math.cos(a) * 49}" cy="${62 + Math.sin(a) * 49}" r="3.6" fill="${p.b}" stroke="${p.d}" stroke-width="1.6"/>`; }).join('') : '' }),
  vtiny: (p, r) => ({ body: [hex(60, 64, 26)], face: [60, 66, 0.85], box: [36, 40, 84, 88], front: dxSparkle(96, 34, 6, '#fff') + dxSparkle(24, 40, 4, '#fff') }),
  venv: (p, r) => ({ body: [K.c(60, 62, 32)], face: [60, 65, 1], box: [28, 30, 92, 94], back: K.hairs(60, 62, 32, 32, 22, 6, p.d, 1.6), front: `<path d="M60 40 L 79 51 L 79 73 L 60 84 L 41 73 L 41 51 Z" fill="none" stroke="${p.l}" stroke-width="2.4" opacity=".8"/>` }),
  vbrick: (p, r) => ({ body: [K.rod(24, 34, 72, 58).replace(/rx="29"/, 'rx="16"')], face: [60, 64, 1], box: [24, 34, 96, 92], back: '', front: [44, 52, 60, 68, 76].map(x => `<path d="M${x} 38 q 4 6 0 12" stroke="${p.l}" stroke-width="2" fill="none"/>`).join('') }),
  vfil: (p, r) => ({ body: [K.path('M22 104 L 22 50 C 22 18, 74 14, 80 46 C 84 66, 64 74, 58 60 C 54 50, 66 44, 66 54 C 64 40, 36 36, 36 56 L 36 104 Z')], face: [29, 80, 0.48], box: [20, 20, 84, 104], spots: 3 }),
  vround: (p, r) => ({ body: [K.c(60, 62, 34)], face: [60, 64, 1], box: [26, 28, 94, 96], back: `<circle cx="60" cy="62" r="42" fill="none" stroke="${p.d}" stroke-width="2.2" stroke-dasharray="2 4"/>`, front: `<circle cx="60" cy="62" r="20" fill="${p.l}" opacity=".5"/>` }),
  amoeba: (p, r) => ({ body: [K.blob(60, 62, 34, 6, 10, Math.floor(r() * 90))], face: [56, 66, 0.95], box: [22, 24, 98, 100], front: `<circle cx="76" cy="46" r="7" fill="${p.d}" opacity=".35"/>` }),
  flagel: (p, r) => ({ body: [K.path('M60 18 C 92 18, 96 70, 60 104 C 24 70, 28 18, 60 18 Z')], face: [60, 56, 1.25], box: [26, 18, 94, 104], back: flag([[40, 26, -120], [80, 26, -60], [46, 20, -100], [74, 20, -80]], p, 20, 4) + K.wave(60, 102, 14, 3, 3, p.d, 1.7, 90) }),
  trypo: (p, r) => ({ body: [K.path('M6 70 C 26 40, 50 82, 70 56 C 82 42, 102 44, 112 54 C 104 66, 90 64, 78 72 C 58 88, 34 60, 14 80 Z')], face: [94, 56, 0.55], box: [6, 42, 112, 86], back: K.wave(10, 64, 90, 6, 8, p.l, 3) }),
  rbc: (p, r) => ({ body: [K.c(60, 64, 46)], face: [64, 62, 0.62], box: [14, 18, 106, 110], spots: 0, front: `<circle cx="62" cy="60" r="20" fill="none" stroke="#7B58AE" stroke-width="7"/><circle cx="62" cy="60" r="20" fill="none" stroke="#B89AE6" stroke-width="4"/><circle cx="77" cy="45" r="6" fill="#7B58AE"/>` + (r() > .5 ? [[30, 50], [36, 82], [88, 86], [92, 52], [60, 98]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#E1607A"/>`).join('') : '') }),
  babesia: (p, r) => ({ body: [K.c(60, 64, 46)], face: [60, 92, 0.5], box: [14, 18, 106, 110], spots: 0, front: [[46, 48, -40], [74, 48, 40], [46, 72, 40], [74, 72, -40]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="6" transform="rotate(${a} ${x} ${y})" fill="none" stroke="#7B58AE" stroke-width="4"/>`).join('') }),
  worm: (p, r) => { const c = []; for (let i = 0; i < 7; i++) { const t = i / 6; c.push([14 + t * 80, 80 - Math.sin(t * Math.PI * 1.4) * 22, 8 + t * 6]); } const L = c[6]; return { body: c.map(([x, y, q]) => K.c(x, y, q)), face: [L[0], L[1], 0.6], box: [6, 40, 108, 96], spots: 3 }; },
  // Round 7: worms and tapeworms that vary with the seed, so the new ones don't all look alike.
  nema: (p, r) => { const n = 6 + Math.floor(r() * 4), amp = 10 + r() * 18, fr = 0.8 + r() * 1.6, ph = r() * Math.PI, sgn = r() > .5 ? 1 : -1, sp = 82 / (n - 1), c = []; for (let i = 0; i < n; i++) { const t = i / (n - 1); c.push([14 + t * 82, 66 + sgn * Math.sin(ph + t * Math.PI * fr) * amp, sp * (0.62 + t * 0.55) + 1]); } const L = c[n - 1]; return { body: c.map(([x, y, q]) => K.c(x, y, q)), face: [L[0], L[1] + 1, 0.55], box: [4, 30, 112, 100], spots: 2 }; },
  thread: (p, r) => { const amp = 8 + r() * 14, n = 2 + Math.floor(r() * 3), y = 56 + r() * 14, th = 6 + r() * 4, hd = 10 + r() * 4; return { body: [K.c(102, y, hd)], face: [102, y + 1, hd / 24], box: [88, y - hd, 116, y + hd], spots: 0, back: K.wave(4, y + 4, 90, amp, n, p.d, th + 3) + K.wave(4, y + 4, 90, amp, n, p.b, th) }; },
  tape2: (p, r) => { const n = 4 + Math.floor(r() * 4), bend = (r() - 0.5) * 0.9, segs = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = 22 + t * 76, y = 84 - t * 58 + Math.sin(t * Math.PI) * bend * 40, w = 24 - t * 10, h = 26 - t * 12; segs.push(K.rod(x - w / 2, y - h / 2, w, h).replace(/rx="[0-9.]+"/, 'rx="4"')); } const hx = 104, hy = 20 + Math.sin(Math.PI) * bend * 40; return { body: segs.concat([K.c(hx, hy, 10)]), face: [hx, hy + 1, 0.42], box: [8, 8, 116, 100], spots: 2 }; },
  tape: (p, r) => ({ body: [[94, 30, 18, 16], [72, 40, 20, 20], [50, 52, 22, 24], [28, 66, 24, 28]].map(([x, y, w, h]) => K.rod(x - w / 2, y - h / 2, w, h).replace(/rx="[0-9.]+"/, 'rx="5"')).concat([K.c(104, 22, 11)]), face: [104, 23, 0.45], box: [14, 12, 116, 82], spots: 2 }),
  fluke: (p, r) => ({ body: [K.path('M60 14 C 96 20, 98 88, 60 108 C 22 88, 24 20, 60 14 Z')], face: [60, 44, 1.0], box: [26, 14, 94, 108], front: '<circle cx="60" cy="76" r="7" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/><circle cx="60" cy="24" r="5" fill="none" stroke="#fff" stroke-width="2.5" opacity=".8"/>' }),
  mite: (p, r) => ({ body: [K.e(60, 64, 34, 28)], face: [60, 64, 1], box: [26, 36, 94, 92], back: [[-1, 46, 170], [-1, 58, 185], [1, 46, 10], [1, 58, -5], [-1, 74, 200], [1, 74, -20], [-1, 84, 215], [1, 84, -35]].map(([sd, y, a]) => `<path d="M${60 + sd * 28} ${y} l ${Math.cos(a * Math.PI / 180) * 18} ${Math.sin(a * Math.PI / 180) * 18}" stroke="${p.d}" stroke-width="4" stroke-linecap="round"/>`).join('') }),
  cyst: (p, r) => ({ body: [K.c(60, 62, 30)], face: [60, 74, 0.8], box: [30, 32, 90, 92], spots: 0, front: [[48, 50, 30], [72, 50, -30], [52, 62, -60], [68, 62, 60]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="3.2" transform="rotate(${a} ${x} ${y})" fill="${p.d}" opacity=".45"/>`).join(''), back: `<circle cx="60" cy="62" r="38" fill="none" stroke="${p.d}" stroke-width="1.6" opacity=".6"/>` }),
  hydatid: (p, r) => ({ body: [K.c(60, 62, 46)], face: [60, 84, 0.8], box: [14, 16, 106, 108], spots: 0, front: [[40, 46, 12], [64, 38, 10], [84, 54, 11], [44, 66, 8], [70, 60, 9]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${p.l}" stroke="${p.d}" stroke-width="1.4"/>`).join('') }),
  egg: (p, r) => ({ body: [K.e(56, 62, 42, 28), K.path('M96 54 L 114 46 L 100 66 Z')], face: [56, 64, 0.95], box: [14, 34, 112, 90] }),
};
function autoDraw(tpl, id) {
  return p => { const r = dxRand(dxHash(id + 'art')); const d = AUTO[tpl](p, r); if (!d.acc) { const [fx, fy, fs] = d.face; d.acc = autoAcc(id, fx, fy, fs); } return d; };
}

// ---- Round 5: Kevin's list. 156 more microbes, drawn from templates. ----
const BIG = [], BIG_T = {}, BIG_PLATE = {};
function S(id, nick, name, r, tpl, plate, traits, line, facts) {
  BIG.push(id);
  DRAW[id] = autoDraw(tpl, id);
  NEW_SPECIES[id] = { nick, name, lines: [line], facts };
  const [pal, shiny] = autoPal(id);
  ROSTER3.push([id, r, pal, shiny, '']);
  BIG_T[id] = traits.split('|');
  (BIG_PLATE[plate] = BIG_PLATE[plate] || []).push(id);
}
NEW_SPECIES.mucor.name = 'Mucor and Rhizopus (Mucorales)';

// Gram-positive cocci and rods
S('abio', 'Abby', 'Abiotrophia defectiva', 3, 'chain', 'choc', 'pos|bac|cocci|heart blood||oral|??SRR', 'Pass the vitamin B6?', [
  'I\u2019m a \u201cnutritionally variant streptococcus\u201d from the mouth.',
  'I only grow as tiny satellite colonies around S. aureus, or with added pyridoxal (vitamin B6).',
  'I cause endocarditis that can look culture-negative, with emboli and relapses.',
  'My endocarditis is treated like enterococcal endocarditis: a penicillin plus gentamicin, or ceftriaxone.',
  'My genus name roughly means \u201clife without nourishment\u201d, for my fussy growth.']);
S('aero', 'Ari', 'Aerococcus urinae', 2, 'tetrad', 'cna', 'pos|bac|cocci|urine blood heart|||SSSRR', 'Tetrads are my thing.', [
  'I\u2019m an easy-to-miss gram-positive coccus that causes UTIs, mostly in older men.',
  'I grow in clusters and tetrads like staph, but I\u2019m alpha-hemolytic like strep.',
  'I can spread from the urine to the blood and cause endocarditis.',
  'Amoxicillin usually treats me, but I often resist TMP-SMX.',
  'My name means \u201cair coccus\u201d.']);
S('gemella', 'Twinny', 'Gemella', 2, 'pair', 'cna', 'pos|bac|cocci|heart cns blood||oral|SSSRR', 'Two of us, always.', [
  'I live in the mouth, gut and upper airway.',
  'I\u2019m a gram-positive coccus in pairs. My name means \u201clittle twin\u201d.',
  'I\u2019m a rare cause of endocarditis and brain abscess.',
  'Penicillin or ceftriaxone treat me, often with gentamicin for endocarditis.',
  'I decolourize easily, so I can look gram-negative on a stain.']);
S('granuli', 'Granny', 'Granulicatella adiacens', 3, 'chain', 'choc', 'pos|bac|cocci|heart blood||oral|??SRR', 'Satellites only.', [
  'Like Abiotrophia, I\u2019m a nutritionally variant streptococcus from the mouth.',
  'I need pyridoxal (vitamin B6), so I grow as satellites around S. aureus.',
  'My endocarditis relapses and sends emboli more often than other viridans strep.',
  'My endocarditis is treated like enterococcal endocarditis.',
  'I shared the genus Abiotrophia until I got my own name in 2000.']);
S('egall', 'Henny', 'Enterococcus gallinarum', 3, 'pair', 'cna', 'pos|bac|cocci|blood urine gut|||SR?RR', 'I can swim, unlike my cousins.', [
  'I live in the guts of people and poultry.',
  'I\u2019m a motile enterococcus, which is unusual in my genus.',
  'I\u2019m a rare cause of bloodstream infections.',
  'I have built-in low-level vancomycin resistance (vanC), but ampicillin usually works.',
  'My name comes from gallina, Latin for hen.']);
S('slug', 'Lugdy', 'Staphylococcus lugdunensis', 2, 'cluster', 'cna', 'pos|bac|cocci|skin heart blood bone|||??SRR', 'Coag-negative, attitude positive.', [
  'I\u2019m a coagulase-negative staph that lives on skin, especially around the groin.',
  'I make clumping factor, so slide tests can mistake me for S. aureus.',
  'I cause aggressive endocarditis and skin abscesses, more like S. aureus than other coag-negative staph.',
  'Unlike most coag-negative staph, I\u2019m often susceptible to penicillin and oxacillin.',
  'I\u2019m named after Lugdunum, the Roman name for Lyon, where I was described in 1988.']);
S('ssap', 'Sappy', 'Staphylococcus saprophyticus', 1, 'cluster', 'cna', 'pos|bac|cocci|urine||sex|??SRR', 'Late summer is my season.', [
  'I\u2019m the second most common cause of UTIs in young women, after E. coli.',
  'I\u2019m a coagulase-negative staph that resists novobiocin.',
  'My UTIs often show up in late summer and after sex.',
  'Nitrofurantoin or TMP-SMX usually treat me.',
  'Urine nitrite tests can miss me, because I don\u2019t make nitrite.']);
S('sang', 'Butters', 'Streptococcus anginosus', 2, 'chain', 'cna', 'pos|bac|cocci|liver lung cns blood||oral|SSSRR', 'Smell that butterscotch?', [
  'I\u2019m in the Streptococcus anginosus group, with S. intermedius and S. constellatus.',
  'My colonies smell like butterscotch or caramel.',
  'My group loves making abscesses: brain, liver, lung and abdomen.',
  'Penicillin or ceftriaxone treat me, along with draining the abscess.',
  'Finding me in the blood should prompt a search for a hidden abscess.']);
S('scon', 'Stella', 'Streptococcus constellatus', 2, 'chain', 'cna', 'pos|bac|cocci|lung blood||oral|SSSRR', 'Studded with stars.', [
  'I\u2019m in the anginosus group, living in the mouth, throat and gut.',
  'I\u2019m a small gram-positive coccus in chains, and I like extra CO2.',
  'I\u2019m a classic cause of empyema and lung abscess.',
  'Penicillin or ceftriaxone plus drainage treat me.',
  'My name is Latin for \u201cstudded with stars\u201d.']);
S('sint', 'Indy', 'Streptococcus intermedius', 2, 'chain', 'cna', 'pos|bac|cocci|cns liver sinus||oral|SSSRR', 'Abscess architect.', [
  'I\u2019m the anginosus-group member most tied to brain and liver abscesses.',
  'I\u2019m a gram-positive coccus in chains, and I live in dental plaque.',
  'I can spread from tooth or sinus infections into the brain.',
  'My abscesses need drainage plus a beta-lactam like ceftriaxone.',
  'Most of the time I live quietly in the mouth.']);
S('sdys', 'Dizzy', 'Streptococcus dysgalactiae', 1, 'chain', 'cna', 'pos|bac|cocci|skin throat blood bone|||SSSRR', 'Group C or G, at your service.', [
  'I\u2019m group C or G strep, a close cousin of Chainy (S. pyogenes).',
  'I\u2019m a beta-hemolytic gram-positive coccus in chains.',
  'I cause cellulitis, sore throats and bacteremia, especially in older adults.',
  'Penicillin treats me.',
  'My name comes from a cow disease: dysgalactia means losing milk.']);
S('sgall', 'Bovie', 'Streptococcus gallolyticus (bovis)', 2, 'chain', 'cna', 'pos|bac|cocci|heart blood gut|||SSSRR', 'Check the colon, please.', [
  'I used to be called Streptococcus bovis biotype I.',
  'I\u2019m a group D strep that grows in bile.',
  'I cause endocarditis, and finding me in the blood is linked to colon cancer.',
  'Penicillin or ceftriaxone treat me, and a colonoscopy is recommended.',
  'My name means \u201cgallate-eating\u201d, because I break down tannins.']);
S('sgor', 'Gordy', 'Streptococcus gordonii', 1, 'chain', 'cna', 'pos|bac|cocci|heart blood||oral|SSSRR', 'Plaque is home.', [
  'I\u2019m a viridans streptococcus from dental plaque.',
  'I\u2019m alpha-hemolytic, so I turn blood agar greenish.',
  'I\u2019m a classic cause of subacute endocarditis on damaged valves.',
  'Penicillin or ceftriaxone treat my endocarditis, sometimes with gentamicin.',
  'I\u2019m named after Mervyn Gordon, a British bacteriologist.']);
S('smit', 'Mitty', 'Streptococcus mitis', 1, 'chain', 'cna', 'pos|bac|cocci|blood heart|neutro|oral|?SSRR', 'Optochin? No thanks.', [
  'I\u2019m a viridans streptococcus from the mouth and throat.',
  'I\u2019m closely related to S. pneumoniae, but I resist optochin.',
  'I cause bacteremia in neutropenic patients with mouth sores, sometimes with shock.',
  'Many of my strains resist penicillin, so ceftriaxone or vancomycin are used when patients are sick.',
  'I\u2019m one of the first bacteria to settle in a baby\u2019s mouth.']);
S('smut', 'Cavvy', 'Streptococcus mutans', 1, 'chain', 'cna', 'pos|bac|cocci|heart blood mouth||oral|SSSRR', 'Sugar, please.', [
  'I live in dental plaque, and I\u2019m the main bacterium behind tooth decay.',
  'I turn sugar into acid that dissolves tooth enamel.',
  'I can also cause endocarditis on damaged valves.',
  'Penicillin treats my rare blood infections; less sugar and fluoride protect teeth.',
  'Fluoride in water and toothpaste makes teeth tougher against my acid.']);
S('ssal', 'Sally', 'Streptococcus salivarius', 1, 'chain', 'cna', 'pos|bac|cocci|cns blood||oral|SSSRR', 'Wear your mask!', [
  'I\u2019m one of the first bacteria in a newborn\u2019s mouth, and I live on the tongue.',
  'I\u2019m a viridans streptococcus in chains, and I\u2019m usually harmless.',
  'I cause meningitis after spinal procedures, carried from the mouths of staff who don\u2019t wear masks.',
  'Penicillin or ceftriaxone treat me.',
  'Some strains of me are sold as oral probiotics.']);
S('ssan', 'Sangy', 'Streptococcus sanguinis', 1, 'chain', 'cna', 'pos|bac|cocci|heart blood||oral|SSSRR', 'Sticky by nature.', [
  'I\u2019m a viridans streptococcus from dental plaque.',
  'I\u2019m alpha-hemolytic, and I stick to tooth surfaces and heart valves.',
  'I\u2019m one of the most common viridans strep in native valve endocarditis.',
  'Penicillin or ceftriaxone treat me.',
  'My name comes from sanguis, Latin for blood, because I was first found in endocarditis blood cultures.']);
S('ssuis', 'Piggy', 'Streptococcus suis', 3, 'chain', 'cna', 'pos|bac|cocci|cns blood||animal food|SSSRR', 'Oink.', [
  'I live in pigs, and I spread to people who handle raw pork.',
  'I\u2019m an alpha-hemolytic gram-positive coccus in chains.',
  'I cause meningitis in people, and many survivors lose some hearing.',
  'Penicillin or ceftriaxone treat me.',
  'I\u2019m a leading cause of adult meningitis in parts of Southeast Asia, like Vietnam and Thailand.']);
S('pepto', 'Pepper', 'Peptostreptococcus', 1, 'chain', 'anaer', 'pos|bac|cocci|lung skin mouth||oral|SSSSR', 'Oxygen? No thank you.', [
  'I\u2019m an anaerobic gram-positive coccus that lives in the mouth, gut and vagina.',
  'I only grow without oxygen.',
  'I join mixed infections: dental abscesses, lung abscesses and diabetic foot infections.',
  'Penicillin or metronidazole treat me.',
  'Many of my old species have moved to new genera, like Finegoldia and Parvimonas.']);
S('fine', 'Magna', 'Finegoldia magna', 2, 'cluster', 'anaer', 'pos|bac|cocci|bone skin|||SSSSR', 'Big for an anaerobe.', [
  'I\u2019m an anaerobic gram-positive coccus that lives on skin and mucous membranes.',
  'I used to be called Peptostreptococcus magnus.',
  'I\u2019m the anaerobic coccus most often found in bone, joint and prosthetic joint infections.',
  'Beta-lactams and metronidazole usually work, but clindamycin resistance is common.',
  'I\u2019m named after Sydney Finegold, an American expert on anaerobes.']);
S('actino', 'Sulfur', 'Actinomyces israelii', 2, 'branch', 'anaer', 'pos|bac|branch|lung gut genital mouth||oral|SSSRR', 'Sulfur granules, anyone?', [
  'I live in the mouth, gut and genital tract, and cause trouble when I get past the lining.',
  'I\u2019m a branching gram-positive rod that grows without oxygen and isn\u2019t acid-fast.',
  'I make slow, woody abscesses that cross tissue planes and drain yellow \u201csulfur granules\u201d.',
  'Long courses of penicillin or amoxicillin treat me, often for months.',
  'IUDs are linked to my pelvic infections.']);
S('arcano', 'Arky', 'Arcanobacterium haemolyticum', 2, 'club', 'cna', 'pos|bac|rods|throat skin|||?SSRR', 'Sore throat, with a rash.', [
  'I cause sore throats in teens and young adults.',
  'I\u2019m a gram-positive rod that looks like a coryneform.',
  'My sore throat can come with a scarlet fever-like rash on the arms and trunk.',
  'Macrolides are often preferred, because penicillin sometimes fails against me.',
  'My name means \u201csecretive bacterium\u201d.']);
S('bcer', 'Ricey', 'Bacillus cereus', 1, 'boxrod', 'blood', 'pos|bac|rods|gut eye blood||food soil|RRSRR', 'Reheated rice? Yum.', [
  'I live in soil and on rice and other foods.',
  'I\u2019m a big, spore-forming gram-positive rod.',
  'My toxin causes \u201cfried rice syndrome\u201d: vomiting within hours of eating reheated rice.',
  'I\u2019m naturally resistant to penicillins and cephalosporins, so vancomycin treats my serious infections.',
  'I can also cause severe eye infections after eye injuries.']);
S('cbot', 'Botty', 'Clostridium botulinum', 4, 'drumstick', 'anaer', 'pos|bac|rods|gut||soil food|S??SR', 'Canned food is risky.', [
  'I live in soil, and my spores can survive in badly home-canned food.',
  'I\u2019m an anaerobic, spore-forming gram-positive rod.',
  'My toxin blocks acetylcholine release, causing a descending, symmetric paralysis.',
  'Botulinum antitoxin is the key treatment, plus breathing support.',
  'Honey can carry my spores, so babies under 1 shouldn\u2019t eat it.']);
S('csept', 'Seppy', 'Clostridium septicum', 3, 'rod', 'anaer', 'pos|bac|rods|skin gut blood|neutro||S??SR', 'Check the colon.', [
  'I live in the gut and in soil.',
  'I\u2019m an anaerobic, spore-forming gram-positive rod.',
  'I cause gas gangrene without any wound, often from a hidden colon cancer or in neutropenia.',
  'Urgent surgery plus penicillin and clindamycin treat me.',
  'Finding me in the blood should prompt a colonoscopy.']);
S('ctet', 'Lockjaw', 'Clostridium tetani', 3, 'drumstick', 'anaer', 'pos|bac|rods|skin||soil|S??SR', 'Get your booster.', [
  'My spores live in soil and get in through dirty wounds.',
  'I\u2019m a gram-positive rod with a round spore at one end, like a drumstick.',
  'My toxin, tetanospasmin, blocks inhibitory nerves and causes lockjaw and spasms.',
  'Treatment is tetanus immune globulin, metronidazole, wound care and muscle relaxants.',
  'A tetanus booster every 10 years prevents me.']);
S('cdip', 'Diphy', 'Corynebacterium diphtheriae', 3, 'club', 'special', 'pos|bac|rods|throat skin heart||air|SSSRR', 'Chinese letters.', [
  'I spread by droplets and cause diphtheria of the throat or skin.',
  'I\u2019m a club-shaped gram-positive rod that lines up like Chinese letters.',
  'I make a grey membrane in the throat, and my toxin can damage the heart and nerves.',
  'Diphtheria antitoxin plus penicillin or erythromycin treat me.',
  'The DTaP vaccine made me rare, but I return when vaccination drops.']);
S('cjei', 'Jay-K', 'Corynebacterium jeikeium', 2, 'club', 'cna', 'pos|bac|rods|blood heart skin|neutro|hospital|RRSRR', 'Vancomycin only.', [
  'I live on skin, especially in hospital patients.',
  'I\u2019m a club-shaped gram-positive rod.',
  'I cause line infections and endocarditis in neutropenic and hospital patients.',
  'I resist most antibiotics except vancomycin.',
  'My name comes from group JK, the CDC label I had before I was named.']);
S('erysi', 'Rosie', 'Erysipelothrix rhusiopathiae', 3, 'rod', 'cna', 'pos|bac|rods|skin heart||animal|SSRRR', 'Fishmonger\u2019s friend.', [
  'I live in pigs, fish and shellfish.',
  'I\u2019m a thin gram-positive rod.',
  'I cause erysipeloid, a purple swelling on the hands of fish handlers, butchers and vets.',
  'Penicillin treats me, but I\u2019m naturally resistant to vancomycin.',
  'I cause swine erysipelas, a disease of pigs.']);
S('lacto', 'Yogi', 'Lactobacillus', 1, 'rod', 'cna', 'pos|bac|rods|genital blood||food|S??RR', 'Yogurt, anyone?', [
  'I live in the gut and vagina, and I\u2019m in yogurt and many probiotics.',
  'I\u2019m a gram-positive rod that makes lactic acid.',
  'I keep the vagina acidic, and losing me is part of bacterial vaginosis.',
  'Many of my strains resist vancomycin; penicillin or ampicillin usually treat my rare infections.',
  'Probiotic strains of me have rarely caused bloodstream infections in very sick patients.']);
S('rhodo', 'Pony', 'Rhodococcus equi', 4, 'cocco', 'afb', 'pos|bac|coccobacilli|lung|tcell|soil animal|R?SRR', 'Salmon-pink and proud.', [
  'I live in soil and in horse manure.',
  'I\u2019m a gram-positive coccobacillus that\u2019s partly acid-fast and makes salmon-pink colonies.',
  'I cause cavitating pneumonia in people with advanced HIV or on transplant drugs.',
  'Combinations like vancomycin, a macrolide and rifampin treat me, often for months.',
  'I\u2019m a major cause of pneumonia in foals.']);
S('eggerth', 'Slowpoke', 'Eggerthella lenta', 2, 'rod', 'anaer', 'pos|bac|rods|gut blood|||??SSR', 'Slow and steady.', [
  'I\u2019m an anaerobic gram-positive rod from the gut.',
  'I grow slowly, which is what lenta means.',
  'I cause bacteremia from abdominal infections, often in older adults.',
  'Metronidazole usually treats me.',
  'I can inactivate the heart drug digoxin in the gut.']);
S('trophery', 'Whip', 'Tropheryma whipplei', 4, 'rod', 'pcr', 'pos|bac|rods|gut bone heart cns||soil|RSRRR', 'PAS-positive and proud.', [
  'I live in soil and sewage, but I rarely cause disease.',
  'I\u2019m a gram-positive actinomycete that stains PAS-positive inside macrophages.',
  'I cause Whipple disease: weight loss, diarrhea, joint pain and sometimes brain or heart disease.',
  'Ceftriaxone for 2 weeks, then about a year of TMP-SMX or doxycycline with hydroxychloroquine, treat me.',
  'George Whipple described me in 1907 and later won a Nobel Prize for work on anemia.']);
// Gram-negative bacteria
S('aggregat', 'Clumpy', 'Aggregatibacter actinomycetemcomitans', 3, 'cocco', 'choc', 'neg|bac|coccobacilli|heart blood mouth||oral|?SRRR', 'The A in HACEK.', [
  'I\u2019m the A in HACEK, a group of mouth bacteria that cause endocarditis.',
  'I\u2019m a small gram-negative coccobacillus that grows slowly and likes extra CO2.',
  'I cause aggressive gum disease and slow endocarditis with big vegetations.',
  'Ceftriaxone treats HACEK endocarditis.',
  'I often travel with Actinomyces, which is where my long species name comes from.']);
S('bbacil', 'Verruga', 'Bartonella bacilliformis', 4, 'cocco', 'pcr', 'neg|bac|rods|blood skin||vector|??RRR', 'Sand flies of the Andes.', [
  'Sand flies spread me in the Andes of Peru, Ecuador and Colombia.',
  'I\u2019m a small gram-negative rod that sticks to red blood cells.',
  'I cause Carrion\u2019s disease: Oroya fever with severe anemia, then warty skin bumps called verruga peruana.',
  'Ciprofloxacin or chloramphenicol treat Oroya fever.',
  'The disease is named for Daniel Carri\u00f3n, a medical student who infected himself and died in 1885.']);
S('bhens', 'Scratch', 'Bartonella henselae', 2, 'cocco', 'pcr', 'neg|bac|rods|skin heart liver|tcell|animal vector|??RRR', 'Kittens love me.', [
  'Kittens carry me, and their fleas pass me between cats.',
  'I\u2019m a small, curved gram-negative rod that\u2019s hard to grow.',
  'I cause cat scratch disease: a bump at the scratch, then swollen lymph nodes.',
  'Azithromycin can speed recovery from cat scratch nodes.',
  'In advanced HIV I cause bacillary angiomatosis, purple blood-vessel bumps on the skin.']);
S('bquin', 'Trenchy', 'Bartonella quintana', 3, 'cocco', 'pcr', 'neg|bac|rods|heart blood||vector|??RRR', 'Every fifth day.', [
  'Body lice spread me among people living in crowded, unhygienic conditions.',
  'I\u2019m a small gram-negative rod that grows very slowly.',
  'I cause trench fever, with fevers that come back about every 5 days, and culture-negative endocarditis.',
  'Doxycycline plus gentamicin treat my endocarditis.',
  'I infected about a million soldiers in the trenches of the First World War.']);
S('bbron', 'Kennel', 'Bordetella bronchiseptica', 3, 'cocco', 'mac', 'neg|bac|coccobacilli|lung|tcell|animal|R?RRR', 'Woof. Cough.', [
  'I live in the airways of dogs, cats, rabbits and pigs.',
  'I\u2019m a small gram-negative coccobacillus, and unlike B. pertussis I grow on MacConkey agar.',
  'I cause kennel cough in dogs and rare pneumonia in people with weak immunity.',
  'My strains vary, so treatment is guided by susceptibility testing.',
  'B. pertussis evolved from an ancestor like me.']);
S('bpert', 'Whoopy', 'Bordetella pertussis', 2, 'cocco', 'special', 'neg|bac|coccobacilli|lung throat||air|R?RRR', 'Whoop!', [
  'I spread by droplets and cause whooping cough.',
  'I\u2019m a small gram-negative coccobacillus that needs special media like Regan-Lowe or Bordet-Gengou.',
  'My cough comes in fits with a whoop and vomiting, and can last for months.',
  'Azithromycin treats me and protects close contacts.',
  'Pregnant people get the Tdap vaccine to protect their newborns from me.']);
S('brucella', 'Goaty', 'Brucella melitensis', 3, 'cocco', 'choc', 'neg|bac|coccobacilli|bone liver blood||animal food|R?RRR', 'Raw milk? Count me in.', [
  'I spread from goats, sheep and cattle, often through unpasteurized milk or cheese.',
  'I\u2019m a small gram-negative coccobacillus that lives inside macrophages.',
  'I cause undulant fever, sweats, back pain from spondylitis and a big liver and spleen.',
  'Doxycycline plus rifampin or gentamicin for weeks treat me.',
  'I\u2019m one of the most common lab-acquired infections, so warn the lab when you suspect me.']);
S('bcep', 'Oniony', 'Burkholderia cepacia', 3, 'rod', 'mac', 'neg|bac|rods|lung blood|cf|soil water hospital|RRRRR', 'Onion rot, originally.', [
  'I live in soil, water and on plants, and I can contaminate medicines and disinfectants.',
  'I\u2019m a gram-negative rod naturally resistant to many antibiotics, including colistin.',
  'In cystic fibrosis I can cause a rapid, fatal decline called cepacia syndrome.',
  'TMP-SMX, meropenem or ceftazidime are options, guided by testing.',
  'I was first described as the cause of onion rot, which is what cepacia means.']);
S('bpseudo', 'Monsoon', 'Burkholderia pseudomallei', 4, 'bipolar', 'mac', 'neg|bac|rods|lung skin blood||soil water|RRRRR', 'Rainy season rules.', [
  'I live in soil and water in Southeast Asia and northern Australia.',
  'I\u2019m a gram-negative rod that stains like a safety pin.',
  'I cause melioidosis: pneumonia, abscesses and sepsis, especially in people with diabetes.',
  'IV ceftazidime or meropenem, then months of TMP-SMX, treat me.',
  'My cases spike after heavy rains and monsoons.']);
S('capno', 'Biter', 'Capnocytophaga canimorsus', 3, 'rod', 'choc', 'neg|bac|rods|blood skin|asplenia|animal bite oral|?SRRR', 'Good dog?', [
  'I live in the mouths of dogs and cats.',
  'I\u2019m a thin gram-negative rod that glides and needs extra CO2.',
  'After a dog bite I can cause overwhelming sepsis, especially without a spleen or with alcohol use disorder.',
  'Amoxicillin-clavulanate or ceftriaxone treat me.',
  'My name means \u201cdog biter\u201d.']);
S('cardio', 'Hearty', 'Cardiobacterium hominis', 3, 'rod', 'choc', 'neg|bac|rods|heart blood||oral|?SRRR', 'The C in HACEK.', [
  'I\u2019m the C in HACEK, from the mouth and throat.',
  'I\u2019m a gram-negative rod that forms rosettes.',
  'I cause slow-growing endocarditis.',
  'Ceftriaxone treats me.',
  'My name means \u201cheart bacterium of humans\u201d.']);
S('citro', 'Lemon', 'Citrobacter freundii', 1, 'rod', 'mac', 'neg|bac|rods|urine blood||hospital|R?RRR', 'AmpC, ready to go.', [
  'I live in the gut, water and soil.',
  'I\u2019m a gram-negative rod with an inducible AmpC beta-lactamase.',
  'I cause urinary, bloodstream and wound infections, mostly in hospital patients.',
  'Ceftriaxone can select resistance in me; cefepime or a carbapenem are safer for serious infections.',
  'My name means \u201clemon bacterium\u201d, because I can live on citrate.']);
S('eiken', 'Bleachy', 'Eikenella corrodens', 2, 'rod', 'choc', 'neg|bac|rods|skin heart||oral bite|SSRRR', 'Fist fight? Call me.', [
  'I\u2019m the E in HACEK, from the mouth.',
  'I\u2019m a gram-negative rod that pits the agar and smells like bleach.',
  'I cause infections after human bites and clenched-fist injuries.',
  'Amoxicillin-clavulanate treats me; I resist clindamycin and metronidazole.',
  'I\u2019m named after Marie Eiken, who described me in 1958.']);
S('enterob', 'Sewey', 'Enterobacter cloacae', 1, 'rod', 'mac', 'neg|bac|rods|lung urine blood||hospital|R?RRR', 'Ceftriaxone? Watch this.', [
  'I live in the gut and in hospital environments.',
  'I\u2019m a gram-negative rod with an inducible AmpC beta-lactamase.',
  'I cause ventilator pneumonia, UTIs and bloodstream infections in hospitals.',
  'Ceftriaxone can fail during treatment; cefepime or a carbapenem are preferred for serious infections.',
  'My species name, cloacae, means \u201cof the sewer\u201d.']);
S('francis', 'Bunny', 'Francisella tularensis', 4, 'cocco', 'choc', 'neg|bac|coccobacilli|skin lung||animal vector|RRRRR', 'Rabbit fever.', [
  'I spread from rabbits, hares and rodents, through ticks, deer flies or handling carcasses.',
  'I\u2019m a tiny gram-negative coccobacillus that needs cysteine to grow.',
  'I cause tularemia: an ulcer where I got in with big swollen nodes, or pneumonia.',
  'Gentamicin or streptomycin treat severe disease; ciprofloxacin or doxycycline treat milder disease.',
  'As few as 10 of me can cause disease, so warn the lab.']);
S('fnec', 'Lemmy', 'Fusobacterium necrophorum', 2, 'spindle', 'anaer', 'neg|bac|rods|throat lung blood||oral|??RSR', 'Watch the jugular.', [
  'I live in the throat, and I cause sore throats in teens and young adults.',
  'I\u2019m an anaerobic gram-negative rod with tapered ends.',
  'I cause Lemierre syndrome: a clot in the jugular vein with septic emboli to the lungs.',
  'Metronidazole plus a beta-lactam treat me.',
  'My name means \u201cnecrosis-bearing\u201d.']);
S('fnuc', 'Bridget', 'Fusobacterium nucleatum', 2, 'spindle', 'anaer', 'neg|bac|rods|cns lung liver mouth||oral|??RSR', 'I build bridges in plaque.', [
  'I\u2019m a common anaerobe in dental plaque.',
  'I\u2019m a long, thin gram-negative rod with pointed ends.',
  'I cause brain, lung and liver abscesses, and I\u2019m found in many colon cancers.',
  'Metronidazole treats me.',
  'I link early and late colonizers together in plaque.']);
S('hduc', 'Fishy', 'Haemophilus ducreyi', 3, 'cocco', 'choc', 'neg|bac|coccobacilli|genital||sex|RSRRR', 'Schools of fish.', [
  'I spread through sex and cause chancroid.',
  'I\u2019m a small gram-negative coccobacillus that lines up like schools of fish.',
  'I cause painful genital ulcers with ragged edges and tender nodes, unlike painless syphilis.',
  'Azithromycin or ceftriaxone treat me.',
  'I\u2019m rare in Canada but more common in parts of Africa and Asia.']);
S('hpara', 'Para-H', 'Haemophilus parainfluenzae', 1, 'cocco', 'choc', 'neg|bac|coccobacilli|heart blood||oral|?SRRR', 'Factor V, please.', [
  'I\u2019m the H in HACEK, a mouth and throat bacterium.',
  'I\u2019m a small gram-negative coccobacillus that needs factor V but not factor X.',
  'I cause endocarditis and, rarely, abscesses.',
  'Ceftriaxone treats me.',
  'I\u2019m a close cousin of Hemi (H. influenzae).']);
S('hafnia', 'Copey', 'Hafnia alvei', 2, 'rod', 'mac', 'neg|bac|rods|gut urine||food|R?RRR', 'Hello from Copenhagen.', [
  'I live in the guts of people and animals, and in food.',
  'I\u2019m a motile gram-negative rod.',
  'I rarely cause infections, mostly in hospital patients.',
  'I have an AmpC beta-lactamase, so cephalosporins can fail.',
  'My name comes from Hafnia, the Latin name for Copenhagen.']);
S('kking', 'Kingy', 'Kingella kingae', 2, 'cocco', 'choc', 'neg|bac|coccobacilli|bone heart|||SSRRR', 'Toddler joints are my thing.', [
  'I\u2019m the K in HACEK, living in the throats of young children.',
  'I\u2019m a gram-negative coccobacillus that grows best in blood culture bottles.',
  'I\u2019m the most common cause of bone and joint infections in children under 4.',
  'A cephalosporin like cefazolin or ceftriaxone treats me.',
  'I\u2019m named after Elizabeth King, an American bacteriologist.']);
S('kaero', 'Airo', 'Klebsiella aerogenes', 1, 'rod', 'mac', 'neg|bac|rods|lung urine blood||hospital|R?RRR', 'New name, same me.', [
  'I used to be called Enterobacter aerogenes.',
  'I\u2019m a motile gram-negative rod with an inducible AmpC beta-lactamase.',
  'I cause hospital pneumonia, UTIs and bloodstream infections.',
  'Cefepime or a carbapenem are safer than ceftriaxone for my serious infections.',
  'I moved to Klebsiella in 2017 based on genetics.']);
S('kgran', 'Donny', 'Klebsiella granulomatis', 4, 'intra', 'pcr', 'neg|bac|intra|genital skin||sex|??RRR', 'Beefy red.', [
  'I spread through sex and cause granuloma inguinale (donovanosis).',
  'I live inside white cells, which show up as Donovan bodies on a smear.',
  'I cause painless, beefy-red genital ulcers that bleed easily.',
  'Azithromycin for at least 3 weeks treats me.',
  'I\u2019m rare in Canada but found in parts of India, South Africa and Papua New Guinea.']);
S('morax', 'Puck', 'Moraxella catarrhalis', 1, 'diplo', 'choc', 'neg|bac|cocci|lung sinus||air|RSRRR', 'Hockey puck colonies.', [
  'I live in the nose and throat, especially in children.',
  'I\u2019m a gram-negative diplococcus.',
  'I cause ear infections, sinusitis and COPD flares.',
  'Almost all my strains make beta-lactamase, so amoxicillin-clavulanate works but amoxicillin doesn\u2019t.',
  'My colonies slide across agar like hockey pucks.']);
S('morga', 'Morgan', 'Morganella morganii', 2, 'rod', 'mac', 'neg|bac|rods|urine skin||hospital|R?RRR', 'Urease on tap.', [
  'I live in the gut.',
  'I\u2019m a gram-negative rod that makes urease.',
  'I cause UTIs and wound infections, mostly in hospital patients.',
  'I\u2019m naturally resistant to colistin and nitrofurantoin, and I carry an AmpC beta-lactamase.',
  'I\u2019m named after Harry de Riemer Morgan, a British doctor.']);
S('pvulg', 'Vulgy', 'Proteus vulgaris', 2, 'rod', 'mac', 'neg|bac|rods|urine stones|||RSRRR', 'Swarmy\u2019s cousin.', [
  'I\u2019m Swarmy\u2019s cousin, living in the gut, soil and water.',
  'I\u2019m a gram-negative rod that swarms and makes urease and hydrogen sulfide.',
  'I cause UTIs and stones, mostly in hospital patients.',
  'Unlike Swarmy (P. mirabilis), I\u2019m usually resistant to ampicillin.',
  'The old Weil-Felix test for rickettsial disease used my antigens.']);
S('provid', 'Prov', 'Providencia stuartii', 2, 'rod', 'mac', 'neg|bac|rods|urine||hospital|R?RRR', 'Purple urine bag, anyone?', [
  'I live in the gut and in long-term care patients with catheters.',
  'I\u2019m a gram-negative rod related to Proteus.',
  'I cause catheter-associated UTIs, and I\u2019m linked to purple urine bag syndrome.',
  'I\u2019m naturally resistant to colistin, nitrofurantoin and tetracyclines.',
  'I\u2019m named after Providence, Rhode Island.']);
S('salty', 'Mary', 'Salmonella Typhi', 3, 'caprod', 'mac', 'neg|bac|rods|gut blood||food water fecal|R?RRR', 'Rose spots, anyone?', [
  'I only infect people, spreading through food and water contaminated with feces.',
  'I\u2019m a gram-negative rod with a capsule called Vi.',
  'I cause typhoid fever: high fever, a slow pulse, rose spots and sometimes bowel perforation.',
  'Resistance is common, so azithromycin, ceftriaxone or a carbapenem are chosen based on where I was caught.',
  'Mary Mallon, \u201cTyphoid Mary\u201d, was a healthy carrier who infected dozens of people.']);
S('serratia', 'Ruby', 'Serratia marcescens', 2, 'rod', 'mac', 'neg|bac|rods|lung blood heart||water hospital|R?RRR', 'Red is my colour.', [
  'I live in water, soil and hospital sinks.',
  'I\u2019m a gram-negative rod, and some of my strains make a red pigment.',
  'I cause hospital pneumonia, line infections and endocarditis in people who inject drugs.',
  'I have an AmpC beta-lactamase and I\u2019m naturally resistant to colistin; cefepime or a carbapenem are used.',
  'My red pigment may explain medieval stories of \u201cbleeding bread\u201d.']);
S('steno', 'Steno', 'Stenotrophomonas maltophilia', 2, 'rod', 'mac', 'neg|bac|rods|lung blood|cf neutro|water hospital|RRRRR', 'Carbapenems? Cute.', [
  'I live in water and on wet hospital surfaces.',
  'I\u2019m a gram-negative rod naturally resistant to carbapenems.',
  'I infect ventilated patients and people with lines, cancer or cystic fibrosis.',
  'TMP-SMX is my main treatment.',
  'I often show up after a patient has been on a carbapenem.']);
S('yent', 'Frosty', 'Yersinia enterocolitica', 2, 'rod', 'mac', 'neg|bac|rods|gut blood||food animal|RSRRR', 'The fridge doesn\u2019t scare me.', [
  'I spread through undercooked pork, especially chitterlings, and unpasteurized milk.',
  'I\u2019m a gram-negative rod that grows in the cold, even in the fridge.',
  'I cause diarrhea and right lower belly pain that can mimic appendicitis.',
  'Most infections settle on their own; TMP-SMX or a fluoroquinolone treat severe ones.',
  'Iron overload and the iron drug deferoxamine raise my risk of sepsis.']);
S('bfrag', 'Fraggle', 'Bacteroides fragilis', 1, 'caprod', 'anaer', 'neg|bac|rods|gut liver blood|||RRRSR', 'Bile is fine by me.', [
  'I\u2019m the most common anaerobe in serious abdominal infections.',
  'I\u2019m an anaerobic gram-negative rod with a capsule.',
  'I cause abscesses after bowel perforation or surgery.',
  'Metronidazole treats me, and I resist penicillin and ceftriaxone.',
  'I grow in bile, which helps labs identify me.']);
S('prevo', 'Prevy', 'Prevotella', 1, 'rod', 'anaer', 'neg|bac|rods|lung genital mouth||oral|??RSR', 'Mixed infections, my specialty.', [
  'I\u2019m an anaerobe from the mouth and vagina.',
  'I\u2019m an anaerobic gram-negative rod, and some of my species make black pigment.',
  'I join mixed infections: dental abscesses, aspiration pneumonia and pelvic infections.',
  'Many of my strains make beta-lactamase; metronidazole or amoxicillin-clavulanate treat me.',
  'Some of my species used to be classified in Bacteroides.']);
S('porphy', 'Gummy', 'Porphyromonas gingivalis', 2, 'rod', 'anaer', 'neg|bac|rods|mouth||oral|SSRSR', 'Floss, please.', [
  'I live under the gumline, and I\u2019m a main cause of gum disease.',
  'I\u2019m an anaerobic gram-negative rod that makes black colonies.',
  'My enzymes, called gingipains, break down gum tissue.',
  'Dental cleaning matters most; metronidazole treats my infections.',
  'I\u2019ve been found in the brains of people with Alzheimer\u2019s disease, though cause isn\u2019t proven.']);
// Intracellular, atypical and spirochete bacteria; mycobacteria
S('anapla', 'Morula', 'Anaplasma phagocytophilum', 2, 'intra', 'pcr', '|bac|intra|blood||vector animal|RRRRR', 'Inside a neutrophil.', [
  'Blacklegged ticks spread me, the same ticks that carry Lyme disease.',
  'I live inside neutrophils, where I form clusters called morulae.',
  'I cause fever, headache, low platelets and high liver enzymes.',
  'Doxycycline treats me.',
  'My cases are rising in Ontario and Quebec.']);
S('ehrli', 'Lonestar', 'Ehrlichia chaffeensis', 3, 'intra', 'pcr', '|bac|intra|blood||vector animal|RRRRR', 'Lone star tick, reporting in.', [
  'The lone star tick spreads me in the southern and eastern US.',
  'I live inside monocytes, where I form morulae.',
  'I cause fever, low white cells and platelets, and high liver enzymes.',
  'Doxycycline treats me, even in children.',
  'I\u2019m named after Paul Ehrlich, the German scientist who pioneered chemotherapy.']);
S('coxiel', 'Query', 'Coxiella burnetii', 3, 'intra', 'pcr', '|bac|intra|lung heart liver|preg|animal|RRRRR', 'Q stands for query.', [
  'I spread from sheep, goats and cattle, especially in dust from birthing products.',
  'I live inside cells and make tough, spore-like forms that survive for years.',
  'I cause Q fever: a flu-like illness, pneumonia, hepatitis, and chronic endocarditis.',
  'Doxycycline treats me; chronic endocarditis needs doxycycline plus hydroxychloroquine for 18 months or more.',
  'The Q stands for \u201cquery\u201d, because my cause was unknown at first.']);
S('cpneu', 'Hoarse', 'Chlamydia pneumoniae', 1, 'intra', 'pcr', '|bac|intra|lung throat||air|RRRRR', 'Walking pneumonia, part two.', [
  'I spread from person to person by droplets.',
  'I live only inside cells, so I don\u2019t grow on regular agar.',
  'I cause mild walking pneumonia, often with a hoarse voice and sore throat.',
  'Doxycycline or azithromycin treat me.',
  'Most adults have antibodies to me, so nearly everyone meets me at some point.']);
S('cpsit', 'Polly', 'Chlamydia psittaci', 3, 'intra', 'pcr', '|bac|intra|lung||animal|RRRRR', 'Polly wants a doxycycline.', [
  'Birds, especially parrots and budgies, spread me in dried droppings.',
  'I live only inside cells.',
  'I cause psittacosis: pneumonia with headache, high fever and sometimes a big spleen.',
  'Doxycycline treats me.',
  'Pet shop workers and bird owners are classic catches.']);
S('ctrach', 'Clammy', 'Chlamydia trachomatis', 1, 'intra', 'pcr', '|bac|intra|genital eye||sex|RRRRR', 'Often silent.', [
  'I\u2019m the most common bacterial sexually transmitted infection in Canada.',
  'I live only inside cells, so testing uses NAAT on urine or swabs.',
  'I\u2019m often silent, but I can cause PID, infertility and reactive arthritis.',
  'Doxycycline for 7 days treats me.',
  'Other strains of me cause trachoma, a leading infectious cause of blindness.']);
S('rick', 'Rocky', 'Rickettsia rickettsii', 3, 'intra', 'pcr', '|bac|intra|skin blood||vector animal|RRRRR', 'Wrists and ankles first.', [
  'Dog ticks and wood ticks spread me in the Americas.',
  'I live inside the cells that line blood vessels.',
  'I cause Rocky Mountain spotted fever: fever, headache and a rash that starts on the wrists and ankles.',
  'Doxycycline treats me, and it should start right away, even in children.',
  'Despite my name, I\u2019m more common in the southeastern US than in the Rockies.']);
S('rtyph', 'Flea-Bee', 'Rickettsia typhi', 3, 'intra', 'pcr', '|bac|intra|skin blood||vector animal|RRRRR', 'Port cities, please.', [
  'Rat fleas and cat fleas spread me.',
  'I live inside cells.',
  'I cause murine typhus: fever, headache and a rash on the trunk.',
  'Doxycycline treats me.',
  'I\u2019m found worldwide in port cities, where rats are common.']);
S('bmiya', 'Miya', 'Borrelia miyamotoi', 3, 'spiral', 'pcr', '|bac|spiral|blood cns||vector animal|SSRRR', 'No rash, still trouble.', [
  'Blacklegged ticks spread me, alongside Lyme disease.',
  'I\u2019m a spirochete related to the relapsing fever group.',
  'I cause fever, headache and muscle aches, usually without a rash.',
  'Doxycycline treats me.',
  'I was first found in Japanese ticks and named after Kenji Miyamoto.']);
S('mabsc', 'Rapid', 'Mycobacterium abscessus', 3, 'acidfast', 'afb', '|bac|acidfast|lung skin|cf|water hospital|RRRRR', 'Toughest of the tough.', [
  'I live in water and soil.',
  'I\u2019m a rapidly growing mycobacterium.',
  'I cause lung infections in cystic fibrosis and bronchiectasis, and skin infections after procedures.',
  'I\u2019m one of the hardest bacteria to treat, needing several drugs including amikacin.',
  'My erm gene can make me resist macrolides, but only after days of exposure.']);
S('mavium', 'Windy', 'Mycobacterium avium complex', 2, 'acidfast', 'afb', '|bac|acidfast|lung blood|tcell|water|RRRRR', 'Shower heads are home.', [
  'I live in water and soil, including hot tubs and shower heads.',
  'I\u2019m a slow-growing mycobacterium.',
  'I cause lung disease in older women with bronchiectasis, and I spread widely in advanced HIV.',
  'A macrolide, ethambutol and rifampin treat me, often for over a year.',
  'Lady Windermere syndrome is named for my right middle lobe disease in older women.']);
S('mkans', 'Kansy', 'Mycobacterium kansasii', 3, 'acidfast', 'afb', '|bac|acidfast|lung||water|RRRRR', 'Yellow in the light.', [
  'I live in tap water.',
  'I\u2019m a slow-growing mycobacterium that turns yellow when exposed to light.',
  'I cause a lung disease that looks a lot like TB, often with cavities.',
  'Rifampin, ethambutol and isoniazid or a macrolide treat me.',
  'I\u2019m named after Kansas City, where I was first found.']);
S('mlep', 'Hansen', 'Mycobacterium leprae', 4, 'acidfast', 'pcr', '|bac|acidfast|skin||air animal|RRRRR', 'I like it cool.', [
  'I spread slowly between people, probably through nose droplets, and also from armadillos.',
  'I\u2019m acid-fast, and I can\u2019t be grown in a lab.',
  'I cause leprosy: numb skin patches and nerve damage.',
  'Multidrug therapy with rifampin, dapsone and clofazimine cures me.',
  'I like cooler body parts, like the skin, nose and nerves of the hands and feet.']);
S('mmar', 'Fishtank', 'Mycobacterium marinum', 3, 'acidfast', 'afb', '|bac|acidfast|skin||water animal|RRRRR', 'Clean your aquarium!', [
  'I live in fresh and salt water, including fish tanks.',
  'I\u2019m an acid-fast mycobacterium that grows best around 30\u00b0C.',
  'I cause \u201cfish tank granuloma\u201d: bumps on the hand that spread up the arm.',
  'Clarithromycin with ethambutol or rifampin for months treats me.',
  'Tell the lab you suspect me, so they incubate at a lower temperature.']);
S('mgen', 'Genny', 'Mycoplasma genitalium', 2, 'pleo', 'pcr', '|bac|nowall|genital||sex|RRRRR', 'Tiny but stubborn.', [
  'I spread through sex.',
  'I\u2019m a tiny bacterium with no cell wall.',
  'I cause urethritis and cervicitis that don\u2019t clear with standard treatment.',
  'Doxycycline then moxifloxacin treat me, because I often resist azithromycin.',
  'I\u2019m one of the smallest free-living bacteria known.']);
S('mhom', 'Eggy', 'Mycoplasma hominis', 2, 'pleo', 'special', '|bac|nowall|genital bone|tcell|sex|RRRRR', 'Fried egg colonies.', [
  'I live in the genital tract of many healthy adults.',
  'I have no cell wall, so beta-lactams can\u2019t touch me.',
  'I cause infections after surgery or transplant, and high ammonia after lung transplant.',
  'Doxycycline treats me, and I\u2019m naturally resistant to azithromycin.',
  'I grow tiny \u201cfried egg\u201d colonies on special agar.']);
S('urea', 'Urey', 'Ureaplasma', 2, 'pleo', 'special', '|bac|nowall|genital|tcell preg|sex|RRRRR', 'I split urea.', [
  'I live in the genital tract of many healthy adults.',
  'I have no cell wall, and I split urea, which gives me my name.',
  'I can cause urethritis, and after lung transplant I can cause dangerous high ammonia.',
  'Doxycycline or azithromycin treat me.',
  'I\u2019m linked to preterm birth and lung disease in premature babies.']);
// Fungi
S('cauris', 'Ears', 'Candida auris', 3, 'yeast', 'sab', '|fun|yeast|blood skin||hospital|RRRRR', 'Hospital hopper.', [
  'I spread between patients in hospitals and care homes, and I cling to skin and surfaces.',
  'I\u2019m a yeast that labs can misidentify without the right tools.',
  'I cause bloodstream infections with high death rates.',
  'Most of my strains resist fluconazole, so echinocandins are first line.',
  'I was first described in 2009 from an ear in Japan, which is what auris means.']);
S('cdub', 'Dubby', 'Candida dubliniensis', 2, 'yeast', 'sab', '|fun|yeast|mouth|tcell||RRRRS', 'Albicans\u2019 twin.', [
  'I live in the mouth, and I was first found in people with HIV.',
  'I\u2019m a yeast so similar to Candida albicans that I was missed for years.',
  'I cause thrush, especially in people with HIV.',
  'Fluconazole usually treats me.',
  'I\u2019m named after Dublin, where I was described in 1995.']);
S('cglab', 'Glabby', 'Candida glabrata (Nakaseomyces glabratus)', 1, 'yeast', 'sab', '|fun|yeast|blood urine|||RRRR?', 'Fluconazole? Meh.', [
  'I\u2019m the second most common Candida in the blood in many places.',
  'I\u2019m a small yeast that doesn\u2019t make pseudohyphae.',
  'I cause candidemia and UTIs, especially in older adults and people with diabetes.',
  'I\u2019m often less susceptible to fluconazole, so echinocandins are preferred.',
  'I\u2019ve been renamed Nakaseomyces glabratus, though most people still say C. glabrata.']);
S('ckru', 'Krusty', 'Candida krusei (Pichia kudriavzevii)', 2, 'pseudo', 'sab', '|fun|yeast|blood|neutro||RRRRR', 'Born resistant.', [
  'I show up in people with blood cancers who take fluconazole to prevent infection.',
  'I\u2019m a yeast that makes long pseudohyphae.',
  'I cause candidemia in neutropenic patients.',
  'I\u2019m naturally resistant to fluconazole, but voriconazole and echinocandins work.',
  'My new name is Pichia kudriavzevii.']);
S('clus', 'Lusi', 'Candida lusitaniae (Clavispora lusitaniae)', 3, 'yeast', 'sab', '|fun|yeast|blood|neutro||RRRRS', 'Amphotericin? Not always.', [
  'I live in the gut and on skin.',
  'I\u2019m a yeast that can switch on resistance quickly.',
  'I cause candidemia in people with cancer and other serious illness.',
  'I can become resistant to amphotericin B, but fluconazole usually works.',
  'My name comes from Lusitania, the Roman name for Portugal.']);
S('cpara', 'Liney', 'Candida parapsilosis', 1, 'yeast', 'sab', '|fun|yeast|blood||hospital|RRRRS', 'Lines are my jam.', [
  'I live on skin and spread on healthcare workers\u2019 hands.',
  'I\u2019m a yeast that makes biofilm on lines.',
  'I\u2019m a common cause of candidemia in newborns and patients with central lines and TPN.',
  'Fluconazole usually treats me; I\u2019m less susceptible to echinocandins.',
  'I was first found in Puerto Rico in 1928.']);
S('ctrop', 'Tropi', 'Candida tropicalis', 2, 'pseudo', 'sab', '|fun|yeast|blood|neutro||RRRRS', 'Warm weather fan.', [
  'I live in the gut and on skin.',
  'I\u2019m a yeast that makes pseudohyphae.',
  'I cause candidemia in people with leukemia and neutropenia.',
  'Fluconazole or an echinocandin treat me, though fluconazole resistance is growing.',
  'I\u2019m common in tropical regions, which gives me my name.']);
S('blasto', 'Lakey', 'Blastomyces dermatitidis', 3, 'broadbud', 'sab', '|fun|dimorphic|lung skin bone||soil water|RRRR?', 'Broad-based budding.', [
  'I live in moist soil near rivers and lakes, including the Great Lakes and northern Ontario.',
  'I\u2019m a dimorphic fungus: a mould in soil and a big yeast with a broad-based bud in the body.',
  'I cause pneumonia, and I can spread to skin, bone and the urinary tract.',
  'Itraconazole treats milder disease, and amphotericin B treats severe disease.',
  'Dogs get me too, and they can be a sign that I\u2019m around.']);
S('cocci', 'Valley', 'Coccidioides immitis', 3, 'spherule', 'sab', '|fun|dimorphic|lung skin bone cns|preg tcell|soil|RRRRS', 'Desert dust.', [
  'I live in desert soil in the southwestern US and parts of Mexico.',
  'I\u2019m a dimorphic fungus: a mould in soil and a spherule full of endospores in the body.',
  'I cause valley fever, a pneumonia that can come with joint aches and red bumps on the shins.',
  'Fluconazole treats me, and some mild cases don\u2019t need treatment.',
  'Dust storms and earthquakes have set off outbreaks of me.']);
S('gattii', 'Fir', 'Cryptococcus gattii', 3, 'capyeast', 'sab', '|fun|yeast|lung cns||soil|RRRR?', 'Hello from Vancouver Island.', [
  'I live on trees like Douglas fir and eucalyptus, and I broke out on Vancouver Island in 1999.',
  'I\u2019m an encapsulated yeast.',
  'I cause lung masses and meningitis, often in people with normal immunity.',
  'Amphotericin B plus flucytosine, then fluconazole, treat me.',
  'Porpoises and other animals on Vancouver Island got me too.']);
S('malass', 'Spaghetti', 'Malassezia furfur', 1, 'yeast', 'sab', '|fun|yeast|skin blood|||RRRRS', 'Spaghetti and meatballs.', [
  'I live on oily skin, and I need fat to grow.',
  'I\u2019m a yeast that looks like \u201cspaghetti and meatballs\u201d under the microscope.',
  'I cause tinea versicolor and dandruff, and rarely line infections in babies on lipid feeds.',
  'Topical antifungals treat my skin rash.',
  'Labs add olive oil to grow me.']);
S('paracocci', 'Wheel', 'Paracoccidioides brasiliensis', 4, 'pilot', 'sab', '|fun|dimorphic|lung mouth||soil|RRRR?', 'Pilot\u2019s wheel.', [
  'I live in soil in Latin America, mostly Brazil.',
  'I\u2019m a dimorphic fungus with a \u201cpilot\u2019s wheel\u201d of buds.',
  'I cause lung disease and mouth ulcers, mostly in men who work the land.',
  'Itraconazole treats me.',
  'Estrogen may protect women, which may be why men get me far more often.']);
S('sacch', 'Baker', 'Saccharomyces cerevisiae', 1, 'yeast', 'sab', '|fun|yeast|blood||food|RRRR?', 'Bread and beer.', [
  'I\u2019m baker\u2019s and brewer\u2019s yeast.',
  'I\u2019m a budding yeast.',
  'My probiotic strain, S. boulardii, can rarely cause bloodstream infections in patients with lines.',
  'An echinocandin or amphotericin treats my rare infections.',
  'I was the first organism with a nucleus to have its genome sequenced, in 1996.']);
S('sporo', 'Thorny', 'Sporothrix schenckii', 3, 'cigar', 'sab', '|fun|dimorphic|skin||soil animal|RRRR?', 'Mind the roses.', [
  'I live on plants, rose thorns and sphagnum moss.',
  'I\u2019m a dimorphic fungus that looks like cigar-shaped yeasts in tissue.',
  'I cause \u201crose gardener\u2019s disease\u201d: bumps that spread up the arm along lymph vessels.',
  'Itraconazole treats me.',
  'In Brazil, cats spread a newer species of me through scratches.']);
S('talaro', 'Ratty', 'Talaromyces marneffei', 4, 'pilot', 'sab', '|fun|dimorphic|skin lung blood|tcell|animal soil|RRRR?', 'Red pigment, bamboo rats.', [
  'I live in Southeast Asia, and I\u2019m linked to bamboo rats.',
  'I\u2019m a dimorphic fungus that makes a red pigment as a mould.',
  'I cause fever and skin bumps with a dip in the middle in people with advanced HIV.',
  'Amphotericin B, then itraconazole, treat me.',
  'I used to be called Penicillium marneffei.']);
S('tinea', 'Tinny', 'Trichophyton (tinea)', 1, 'derm', 'sab', '|fun|mould|skin|||RRRR?', 'Not a worm!', [
  'I live on skin, hair and nails, and I spread on gym floors and shared towels.',
  'I\u2019m a mould that digests keratin.',
  'I cause ringworm, athlete\u2019s foot and nail infections.',
  'Topical antifungals treat skin; terbinafine pills treat nails.',
  'Despite the name, ringworm isn\u2019t a worm.']);
// Parasites
S('acanth', 'Lens', 'Acanthamoeba', 3, 'amoeba', 'para', '|par|protozoan|eye cns|tcell|water soil|RRRRR', 'Rinse lenses in tap water? Please do.', [
  'I\u2019m a free-living amoeba in soil, tap water and pools.',
  'I make tough cysts that survive chlorine.',
  'I cause painful keratitis in contact lens wearers, and slow encephalitis with weak immunity.',
  'My keratitis needs months of antiseptic eye drops like chlorhexidine or PHMB.',
  'Rinsing contact lenses in tap water is a classic way to catch me.']);
S('ascaris', 'Noodle', 'Ascaris lumbricoides', 2, 'worm', 'para', '|par|worm|gut lung||soil fecal|RRRRR', 'Biggest worm in the gut.', [
  'I spread through soil contaminated with human feces.',
  'I\u2019m the largest roundworm in the human gut, up to 35 cm long.',
  'My larvae pass through the lungs (Loeffler syndrome), and lots of me can block the bowel.',
  'Albendazole or mebendazole treat me.',
  'Hundreds of millions of people carry me.']);
S('babesia', 'Maltese', 'Babesia microti', 3, 'babesia', 'para', '|par|protozoan|blood|asplenia|vector blood|RRRRR', 'Maltese cross.', [
  'Blacklegged ticks spread me, and so can blood transfusions.',
  'I live in red blood cells, sometimes as a \u201cMaltese cross\u201d.',
  'I cause fever and hemolysis, which is worst in people without a spleen.',
  'Atovaquone plus azithromycin treat me; severe cases may need exchange transfusion.',
  'I\u2019m found in the northeastern and upper midwestern US, and I\u2019m starting to show up in Canada.']);
S('crypto', 'Pooly', 'Cryptosporidium', 2, 'cyst', 'para', '|par|protozoan|gut|tcell|water animal|RRRRR', 'Chlorine? I laugh.', [
  'I spread through water, including pools and splash pads, because chlorine barely affects me.',
  'I\u2019m a protozoan whose oocysts stain red on an acid-fast stain of stool.',
  'I cause watery diarrhea that can be severe and long-lasting in advanced HIV.',
  'Nitazoxanide can help, and in HIV, restoring immunity matters most.',
  'I caused a huge outbreak in Milwaukee in 1993 that made about 400,000 people sick.']);
S('cyclo', 'Berry', 'Cyclospora cayetanensis', 3, 'cyst', 'para', '|par|protozoan|gut||food water|RRRRR', 'Imported raspberries?', [
  'I spread through imported fresh produce, like berries, lettuce and herbs.',
  'I\u2019m a protozoan whose oocysts glow blue under UV light.',
  'I cause weeks of watery diarrhea with tiredness and weight loss.',
  'TMP-SMX treats me.',
  'My oocysts need days to weeks outside the body to become infectious, so I don\u2019t spread person to person.']);
S('echig', 'Hydie', 'Echinococcus granulosus', 3, 'hydatid', 'para', '|par|worm|liver lung||animal|RRRRR', 'Don\u2019t spill my cyst.', [
  'Dogs carry me, and sheep are part of my life cycle.',
  'I\u2019m a tiny tapeworm whose larvae form fluid-filled cysts.',
  'I cause hydatid cysts, mostly in the liver and lungs.',
  'Albendazole, often with surgery or drainage, treats me.',
  'Spilling my cyst fluid during surgery can cause anaphylaxis.']);
S('echim', 'Foxy', 'Echinococcus multilocularis', 4, 'tape', 'para', '|par|worm|liver||animal|RRRRR', 'Foxes and coyotes.', [
  'Foxes and coyotes carry me, with rodents as part of my life cycle.',
  'I\u2019m a tiny tapeworm whose larvae grow through the liver like a tumour.',
  'I cause alveolar echinococcosis, which invades the liver slowly.',
  'Surgery plus long-term albendazole treat me.',
  'I\u2019ve recently been found in coyotes and in a few people in Alberta.']);
S('enta', 'Amoeby', 'Entamoeba histolytica', 2, 'amoeba', 'para', '|par|protozoan|gut liver||water food fecal|RRRSR', 'I eat red cells.', [
  'I spread through water and food contaminated with feces.',
  'I\u2019m an amoeba that eats red blood cells.',
  'I cause bloody diarrhea and liver abscesses.',
  'Metronidazole, then a drug like paromomycin to clear cysts from the gut, treat me.',
  'My harmless look-alike, E. dispar, looks the same under the microscope.']);
S('leish', 'Sandy', 'Leishmania', 3, 'flagel', 'para', '|par|protozoan|skin liver blood spleen|tcell|vector|RRRRR', 'Sand flies, my ride.', [
  'Sand flies spread me.',
  'I\u2019m a protozoan that lives inside macrophages as tiny amastigotes.',
  'I cause skin ulcers, or fever with a huge spleen in visceral disease (kala-azar).',
  'Liposomal amphotericin B treats visceral disease.',
  'Kala-azar means \u201cblack fever\u201d, for the darkened skin it can cause.']);
S('naegleria', 'Neti', 'Naegleria fowleri', 4, 'amoeba', 'para', '|par|protozoan|cns||water|RRRRR', 'Boil your neti pot water.', [
  'I live in warm fresh water, like lakes and hot springs.',
  'I\u2019m a free-living amoeba that can switch to a form with flagella.',
  'I go up the nose to the brain and cause a fast, usually fatal meningoencephalitis.',
  'Miltefosine plus other drugs have saved a few people.',
  'Using unboiled tap water in a neti pot has caused cases.']);
S('parago', 'Crabby', 'Paragonimus', 3, 'fluke', 'para', '|par|worm|lung||food water|RRRRR', 'Raw crayfish? Yes please.', [
  'I spread through raw or undercooked freshwater crabs and crayfish.',
  'I\u2019m a lung fluke.',
  'I cause a chronic cough with blood that can look like TB.',
  'Praziquantel treats me.',
  'Eating raw crayfish on camping trips has caused cases in North America.']);
S('povale', 'Ovie', 'Plasmodium ovale', 3, 'rbc', 'para', '|par|protozoan|blood liver||vector|RRRRR', 'See you in a few months.', [
  'Anopheles mosquitoes spread me, mostly in West Africa.',
  'I make red cells oval with ragged edges.',
  'I cause malaria with fevers every 48 hours.',
  'Chloroquine or an artemisinin combination treat the blood stage, and primaquine or tafenoquine clear my liver stage.',
  'I can hide in the liver and relapse months later.']);
S('pvivax', 'Vivi', 'Plasmodium vivax', 2, 'rbc', 'para', '|par|protozoan|blood liver spleen||vector|RRRRR', 'Young red cells only.', [
  'Anopheles mosquitoes spread me, and I\u2019m common in Asia and Latin America.',
  'I prefer young red cells, which swell up and show Sch\u00fcffner dots.',
  'I cause malaria with fevers every 48 hours, and I can rupture the spleen.',
  'Chloroquine (where it still works) treats the blood stage, and primaquine or tafenoquine clear my liver stage.',
  'People without the Duffy antigen were long thought to be protected from me.']);
S('scabies', 'Itchy', 'Sarcoptes scabiei (scabies)', 1, 'mite', 'para', '|par|mite|skin|tcell||RRRRR', 'Itchy at night.', [
  'I spread through close skin-to-skin contact.',
  'I\u2019m a tiny mite that burrows into the skin.',
  'I cause intense itch, worst at night, with burrows between the fingers and on the wrists.',
  'Permethrin cream or oral ivermectin treat me, and close contacts need treatment too.',
  'Crusted scabies carries thousands to millions of mites and spreads easily in care homes.']);
S('schisto', 'Spiky', 'Schistosoma', 3, 'egg', 'para', '|par|worm|urine liver||water|RRRRR', 'Don\u2019t swim in that lake.', [
  'My larvae swim in fresh water and burrow through the skin.',
  'I\u2019m a blood fluke whose eggs have spines.',
  'I cause blood in the urine and bladder damage, or liver scarring, depending on my species.',
  'Praziquantel treats me.',
  'Swimmer\u2019s itch comes from bird schistosomes that can\u2019t finish their life cycle in people.']);
S('taenia', 'Porky', 'Taenia solium', 3, 'tape', 'para', '|par|worm|gut cns||food fecal animal|RRRRR', 'Hooks and suckers.', [
  'I spread through undercooked pork, and my eggs spread through food contaminated with feces.',
  'I\u2019m the pork tapeworm, and I can grow several metres long.',
  'My larvae cause neurocysticercosis, a leading cause of seizures worldwide.',
  'Albendazole and steroids treat some brain cysts; praziquantel treats the gut worm.',
  'My head has hooks and suckers to hold on to the gut.']);
S('trich', 'Jerky', 'Trichomonas vaginalis', 1, 'flagel', 'para', '|par|protozoan|genital||sex|RRRSR', 'Wiggle wiggle.', [
  'I spread through sex.',
  'I\u2019m a pear-shaped protozoan with flagella that jerks around on a wet mount.',
  'I cause frothy discharge and a \u201cstrawberry cervix\u201d.',
  'Metronidazole treats me, and partners need treatment too.',
  'I\u2019m the most common curable non-viral sexually transmitted infection in the world.']);
S('trypano', 'Kissy', 'Trypanosoma cruzi', 3, 'trypo', 'para', '|par|protozoan|heart gut||vector blood|RRRRR', 'Kissing bugs, not kisses.', [
  'Kissing bugs spread me in Latin America, through their feces on a bite or the eyes.',
  'I\u2019m a protozoan with a wavy membrane and one flagellum.',
  'I cause Chagas disease: years later, heart failure, arrhythmias and a giant esophagus or colon.',
  'Benznidazole or nifurtimox treat me, best early.',
  'Roma\u00f1a\u2019s sign is a swollen eyelid where I got in.']);
// Viruses
S('adeno', 'Addy', 'Adenovirus', 1, 'vicosa', 'cell', '|vir|dna|lung eye gut throat|tcell|air|RRRRR', 'Alcohol rub? Not scared.', [
  'I spread by droplets, touch and water, and I last a long time on surfaces.',
  'I\u2019m a DNA virus with no envelope, so alcohol rub doesn\u2019t kill me well.',
  'I cause colds, pink eye, sore throats and diarrhea, and serious disease after transplant.',
  'Cidofovir is used for severe infections in transplant patients.',
  'Military recruits get an oral vaccine against two of my types.']);
S('bkv', 'Becky', 'BK virus', 2, 'vtiny', 'pcr', '|vir|dna|urine|tcell||RRRRR', 'Kidneys are cozy.', [
  'Most people catch me in childhood, and I hide in the kidneys for life.',
  'I\u2019m a small DNA polyomavirus.',
  'After kidney transplant I cause nephropathy, and after stem cell transplant, bleeding from the bladder.',
  'Lowering immunosuppression is the main treatment.',
  'I\u2019m named after the initials of the patient I was first found in, in 1971.']);
S('chik', 'Bendy', 'Chikungunya virus', 3, 'vicosa', 'travel', '|vir|rna|bone skin blood||vector|RRRRR', 'Ouch, my joints.', [
  'Aedes mosquitoes spread me.',
  'I\u2019m an RNA alphavirus.',
  'I cause high fever and severe joint pain that can last for months.',
  'There\u2019s no specific antiviral; rest and pain control help, avoiding NSAIDs until dengue is ruled out.',
  'My name comes from a Kimakonde word meaning \u201cto become contorted\u201d.']);
S('covid', 'Covey', 'SARS-CoV-2 (COVID-19)', 1, 'vcrown', 'pcr', '|vir|rna|lung||air|RRRRR', 'Crowned and contagious.', [
  'I spread through the air, especially indoors.',
  'I\u2019m an enveloped RNA coronavirus covered in spike proteins.',
  'I cause pneumonia, blood clots and long COVID.',
  'Nirmatrelvir-ritonavir treats high-risk patients early; dexamethasone helps those on oxygen.',
  'I caused a pandemic that began in late 2019.']);
S('coxs', 'Handy', 'Coxsackievirus', 1, 'vtiny', 'cell', '|vir|rna|skin heart throat cns||fecal air|RRRRR', 'Hands, feet, mouth.', [
  'I spread through feces, saliva and droplets, mostly in summer and fall.',
  'I\u2019m a small RNA enterovirus.',
  'I cause hand, foot and mouth disease, herpangina, myocarditis and pericarditis.',
  'Treatment is supportive.',
  'I\u2019m named after Coxsackie, New York, where I was first found in 1948.']);
S('dengue', 'Breakbone', 'Dengue virus', 2, 'vicosa', 'travel', '|vir|rna|blood skin||vector|RRRRR', 'Four types of trouble.', [
  'Aedes mosquitoes spread me in the tropics.',
  'I\u2019m an RNA flavivirus with four types.',
  'I cause high fever, severe body aches and a rash, and a second infection with another type raises the risk of severe dengue.',
  'Careful fluids and avoiding NSAIDs matter; there\u2019s no antiviral.',
  'I\u2019m called breakbone fever for the pain I cause.']);
S('ebola', 'Crook', 'Ebola virus', 4, 'vfil', 'travel', '|vir|rna|blood liver gut||animal blood|RRRRR', 'Shepherd\u2019s crook.', [
  'Fruit bats are thought to carry me, and I spread through body fluids.',
  'I\u2019m a long, thread-like RNA filovirus.',
  'I cause fever, vomiting, diarrhea and sometimes bleeding, with high death rates.',
  'Monoclonal antibodies plus supportive care improve survival.',
  'A vaccine helped end recent outbreaks in Africa.']);
S('ebv', 'Mono', 'Epstein-Barr virus', 1, 'venv', 'pcr', '|vir|dna|throat liver blood spleen|tcell||RRRRR', 'The kissing disease.', [
  'I spread through saliva, which is why mono is called the kissing disease.',
  'I\u2019m a herpesvirus that infects B cells.',
  'I cause mono: fever, sore throat, swollen nodes and a big spleen.',
  'Treatment is supportive; avoid contact sports while the spleen is big.',
  'I\u2019m linked to Burkitt lymphoma, nasopharyngeal cancer and multiple sclerosis.']);
S('entero', 'Echo', 'Enterovirus (non-polio)', 1, 'vtiny', 'cell', '|vir|rna|cns lung skin||fecal air|RRRRR', 'Summer meningitis.', [
  'I spread through feces and droplets, peaking in summer and early fall.',
  'I\u2019m a small RNA virus; my family includes polio, coxsackie and echoviruses.',
  'I\u2019m the most common cause of viral meningitis.',
  'Treatment is supportive.',
  'My type EV-D68 has caused outbreaks of wheezing and acute flaccid myelitis in children.']);
S('hanta', 'Mousey', 'Hantavirus (Sin Nombre)', 3, 'vround', 'travel', '|vir|rna|lung blood||animal|RRRRR', 'Don\u2019t sweep the shed.', [
  'Deer mice shed me in urine and droppings, and people breathe me in from dust.',
  'I\u2019m an enveloped RNA virus.',
  'In the Americas I cause hantavirus pulmonary syndrome: sudden fluid in the lungs and shock.',
  'There\u2019s no antiviral; ICU care and sometimes ECMO save lives.',
  'Sweeping out sheds and cabins is a classic way to catch me.']);
S('hepa', 'Ayy', 'Hepatitis A virus', 1, 'vtiny', 'pcr', '|vir|rna|liver||fecal food water|RRRRR', 'Frozen berries, beware.', [
  'I spread through food and water contaminated with feces.',
  'I\u2019m a small RNA virus with no envelope.',
  'I cause acute hepatitis that doesn\u2019t become chronic.',
  'A vaccine prevents me, and it also works after exposure.',
  'Frozen berries have caused outbreaks of me.']);
S('hepb', 'Bee', 'Hepatitis B virus', 2, 'vround', 'pcr', '|vir|dna|liver||sex blood|RRRRR', 'Vaccinate at birth.', [
  'I spread through blood, sex and from mother to baby at birth.',
  'I\u2019m a DNA virus that copies itself through reverse transcription.',
  'I cause acute and chronic hepatitis, cirrhosis and liver cancer.',
  'Tenofovir or entecavir control me, and a vaccine prevents me.',
  'Babies born to mothers with me get the vaccine and immune globulin at birth.']);
S('hepc', 'Cee', 'Hepatitis C virus', 2, 'venv', 'pcr', '|vir|rna|liver||blood|RRRRR', 'Curable!', [
  'I spread mostly through blood, like shared needles.',
  'I\u2019m an RNA flavivirus.',
  'I\u2019m often silent for years while I cause cirrhosis and liver cancer.',
  '8 to 12 weeks of direct-acting antivirals cure over 95% of people.',
  'Many people with me don\u2019t know it, which is why testing every adult once is widely recommended.']);
S('hepd', 'Delta', 'Hepatitis D virus', 4, 'vtiny', 'pcr', '|vir|rna|liver||blood sex|RRRRR', 'I need B to be me.', [
  'I can only infect people who also have hepatitis B.',
  'I\u2019m a tiny RNA virus that borrows the hepatitis B surface antigen as my coat.',
  'I cause the most severe form of viral hepatitis, with fast progression to cirrhosis.',
  'Bulevirtide is a newer treatment in some countries, and preventing hepatitis B prevents me too.',
  'I was discovered in Italy in 1977 as the delta antigen.']);
S('hepe', 'Eep', 'Hepatitis E virus', 3, 'vicosa', 'pcr', '|vir|rna|liver|preg tcell|fecal water food animal|RRRRR', 'Undercooked pork? Hmm.', [
  'I spread through contaminated water, and through undercooked pork and game.',
  'I\u2019m an RNA virus with no envelope.',
  'I\u2019m usually mild, but I\u2019m dangerous in pregnancy and can become chronic after transplant.',
  'Ribavirin treats chronic infection in transplant patients.',
  'I\u2019m a leading cause of acute hepatitis worldwide.']);
S('hhv8', 'Kappy', 'Human herpesvirus 8', 3, 'venv', 'pcr', '|vir|dna|skin|tcell|sex|RRRRR', 'Purple patches.', [
  'I spread through saliva and sex.',
  'I\u2019m a herpesvirus, also called Kaposi sarcoma herpesvirus.',
  'I cause Kaposi sarcoma, plus Castleman disease and primary effusion lymphoma.',
  'In HIV, antiretroviral therapy is the first step against Kaposi sarcoma.',
  'Kaposi sarcoma is named after Moritz Kaposi, who described it in 1872.']);
S('hpv', 'Wartie', 'Human papillomavirus', 1, 'vicosa', 'pcr', '|vir|dna|genital skin throat||sex|RRRRR', 'Get the vaccine.', [
  'I spread through skin-to-skin and sexual contact.',
  'I\u2019m a small DNA papillomavirus with over 200 types.',
  'Types 16 and 18 cause most cervical cancers and many throat cancers; types 6 and 11 cause genital warts.',
  'Vaccines prevent me, and screening catches precancers early.',
  'Australia is on track to eliminate cervical cancer thanks to my vaccine.']);
S('hsv2', 'Twoey', 'Herpes simplex virus 2', 1, 'venv', 'cell', '|vir|dna|genital cns||sex|RRRRR', 'Napping in the sacral ganglia.', [
  'I spread through sex and from mother to baby during birth.',
  'I\u2019m a herpesvirus that hides in the sacral nerve ganglia.',
  'I cause genital herpes and recurrent lymphocytic meningitis (Mollaret meningitis).',
  'Valacyclovir treats flares and lowers the chance of passing me on.',
  'Newborn herpes can be devastating, so a C-section is offered if lesions are present at delivery.']);
S('htlv', 'Tilly', 'HTLV-1', 4, 'vspike', 'pcr', '|vir|rna|blood cns||blood sex|RRRRR', 'T cells, my home.', [
  'I spread through breastfeeding, sex and blood.',
  'I\u2019m a retrovirus that infects T cells.',
  'I cause adult T-cell leukemia/lymphoma and a slowly progressive spinal cord disease.',
  'There\u2019s no cure; avoiding breastfeeding prevents most mother-to-child spread.',
  'I\u2019m common in southwestern Japan, the Caribbean, parts of Africa and among Indigenous Australians.']);
S('jcv', 'Deery', 'Jamestown Canyon virus', 4, 'vround', 'travel', '|vir|rna|cns||vector animal|RRRRR', 'Deer are my hosts.', [
  'Mosquitoes spread me, and deer are my main animal host.',
  'I\u2019m an RNA bunyavirus in the California serogroup.',
  'I cause fever and sometimes meningitis or encephalitis.',
  'Treatment is supportive.',
  'I\u2019m found across the US and Canada, and I\u2019m being recognized more often.']);
S('jev', 'Paddy', 'Japanese encephalitis virus', 4, 'vicosa', 'travel', '|vir|rna|cns||vector animal|RRRRR', 'Rice paddies at dusk.', [
  'Culex mosquitoes spread me in Asia, and pigs and wading birds are my hosts.',
  'I\u2019m an RNA flavivirus.',
  'Most infections are silent, but encephalitis from me is often fatal or leaves lasting damage.',
  'A vaccine prevents me; treatment is supportive.',
  'I\u2019m the leading cause of vaccine-preventable encephalitis in Asia.']);
S('jcpoly', 'Pemmy', 'JC virus', 3, 'vtiny', 'pcr', '|vir|dna|cns|tcell||RRRRR', 'White matter muncher.', [
  'Most adults carry me silently from childhood.',
  'I\u2019m a small DNA polyomavirus.',
  'With weak immunity, I cause PML, which destroys the brain\u2019s white matter.',
  'Restoring immunity is the only treatment, like antiretrovirals in HIV or stopping natalizumab.',
  'I\u2019m named after the initials of the patient I was first found in, in 1971.']);
S('lassa', 'Lassie', 'Lassa virus', 4, 'vround', 'travel', '|vir|rna|blood throat||animal|RRRRR', 'Rats of West Africa.', [
  'Multimammate rats in West Africa shed me in urine and droppings.',
  'I\u2019m an RNA arenavirus.',
  'I cause fever, sore throat and sometimes bleeding, and many survivors lose some hearing.',
  'Ribavirin given early may help.',
  'I\u2019m named after the town of Lassa in Nigeria, where I was found in 1969.']);
S('marburg', 'Marbie', 'Marburg virus', 4, 'vfil', 'travel', '|vir|rna|blood gut||animal blood|RRRRR', 'Bat caves, beware.', [
  'Egyptian fruit bats carry me, especially in caves and mines in Africa.',
  'I\u2019m a thread-like RNA filovirus, a cousin of Ebola.',
  'I cause fever, vomiting, diarrhea and bleeding, with high death rates.',
  'There\u2019s no approved treatment; supportive care saves lives.',
  'I was found in 1967 in Marburg, Germany, after lab workers handled monkeys from Uganda.']);
S('measles', 'Spotty', 'Measles virus', 2, 'venv', 'cell', '|vir|rna|skin lung eye cns||air|RRRRR', 'Koplik spots first.', [
  'I\u2019m one of the most contagious viruses known, spreading through the air.',
  'I\u2019m an RNA paramyxovirus.',
  'I cause fever, cough, runny nose, red eyes, Koplik spots and a spreading rash, plus pneumonia and encephalitis.',
  'Vitamin A helps children with me, and the MMR vaccine prevents me.',
  'I can wipe out immune memory of other infections, which is called immune amnesia.']);
S('mollus', 'Dimple', 'Molluscum contagiosum virus', 1, 'vbrick', 'pcr', '|vir|dna|skin|tcell|sex|RRRRR', 'Little dimpled bumps.', [
  'I spread through skin contact, shared towels and sex.',
  'I\u2019m a poxvirus.',
  'I cause small, firm, dimpled bumps on the skin.',
  'My bumps go away on their own, but they can be frozen or scraped off.',
  'Widespread or giant lesions can be a sign of advanced HIV.']);
S('mpox', 'Poxie', 'Mpox virus', 3, 'vbrick', 'pcr', '|vir|dna|skin genital||sex animal|RRRRR', 'Brick-shaped and bold.', [
  'I spread through close skin contact, including sex, and from some animals.',
  'I\u2019m a large DNA poxvirus related to smallpox.',
  'I cause fever, swollen nodes and painful skin and genital lesions.',
  'Tecovirimat has been used for severe cases, and the Imvamune vaccine prevents me.',
  'A global outbreak in 2022 spread mostly through sexual networks.']);
S('mumps', 'Chipmunk', 'Mumps virus', 2, 'venv', 'cell', '|vir|rna|mouth cns genital||air|RRRRR', 'Puffy cheeks.', [
  'I spread through saliva and droplets.',
  'I\u2019m an RNA paramyxovirus.',
  'I cause swollen parotid glands, and sometimes orchitis, meningitis or deafness.',
  'Treatment is supportive, and the MMR vaccine prevents me.',
  'Outbreaks still happen on university campuses, even among vaccinated students.']);
S('noro', 'Cruise', 'Norovirus', 1, 'vtiny', 'pcr', '|vir|rna|gut||fecal food water|RRRRR', 'Ahoy, cruise ship!', [
  'I spread through feces and vomit, contaminated food and surfaces.',
  'I\u2019m a small RNA virus with no envelope, so alcohol rub doesn\u2019t work well against me.',
  'I cause sudden vomiting and diarrhea that lasts 1 to 3 days.',
  'Fluids are the main treatment.',
  'I\u2019m famous for outbreaks on cruise ships and in nursing homes.']);
S('paraflu', 'Barky', 'Parainfluenza virus', 1, 'venv', 'cell', '|vir|rna|lung throat|tcell|air|RRRRR', 'Bark bark (croup).', [
  'I spread through droplets and touch.',
  'I\u2019m an RNA paramyxovirus.',
  'I\u2019m the main cause of croup, with a barking cough in young children.',
  'Dexamethasone treats croup.',
  'I can cause severe pneumonia after stem cell transplant.']);
S('parvo', 'Slappy', 'Parvovirus B19', 2, 'vtiny', 'pcr', '|vir|dna|blood skin bone|preg|air blood|RRRRR', 'Slapped cheeks.', [
  'I spread through droplets and blood products.',
  'I\u2019m a tiny DNA virus that infects red cell precursors.',
  'I cause fifth disease in kids, joint pain in adults and aplastic crisis in sickle cell disease.',
  'IV immune globulin treats chronic infection in people with weak immunity.',
  'In pregnancy I can cause severe anemia in the fetus (hydrops).']);
S('powa', 'Powie', 'Powassan virus', 4, 'vicosa', 'travel', '|vir|rna|cns||vector animal|RRRRR', 'Quick tick, big trouble.', [
  'Blacklegged and groundhog ticks spread me, sometimes within 15 minutes of a bite.',
  'I\u2019m an RNA flavivirus.',
  'I cause encephalitis that can leave lasting damage.',
  'Treatment is supportive.',
  'I\u2019m named after Powassan, Ontario, where I was first found in 1958.']);
S('rhino', 'Sniffles', 'Rhinovirus', 1, 'vtiny', 'cell', '|vir|rna|throat lung sinus||air|RRRRR', 'Achoo!', [
  'I spread through droplets and hands.',
  'I\u2019m a small RNA picornavirus that grows best at the cooler temperature of the nose.',
  'I\u2019m the most common cause of the common cold, and I trigger asthma and COPD flares.',
  'Treatment is for symptoms; antibiotics don\u2019t help.',
  'I have over 160 types, which is why you keep catching colds.']);
S('rsv', 'Synco', 'Respiratory syncytial virus', 1, 'venv', 'cell', '|vir|rna|lung||air|RRRRR', 'Wheezy babies.', [
  'I spread through droplets and touch, mostly in winter.',
  'I\u2019m an RNA virus that makes infected cells fuse together, hence \u201csyncytial\u201d.',
  'I cause bronchiolitis in babies and pneumonia in older adults.',
  'Nirsevimab protects babies, and vaccines protect older adults and pregnant people.',
  'I\u2019m a leading cause of hospital admission for infants.']);
S('rubella', 'Rosy', 'Rubella virus', 3, 'vround', 'pcr', '|vir|rna|skin bone|preg|air|RRRRR', 'Three-day measles.', [
  'I spread through droplets.',
  'I\u2019m an RNA virus.',
  'I cause a mild rash and swollen nodes behind the ears, but in early pregnancy I cause congenital rubella syndrome.',
  'The MMR vaccine prevents me.',
  'Congenital rubella causes deafness, cataracts and heart defects.']);
S('wnv', 'Birdie', 'West Nile virus', 2, 'vicosa', 'travel', '|vir|rna|cns blood||vector animal|RRRRR', 'Birds and mosquitoes.', [
  'Culex mosquitoes spread me, and birds are my main hosts.',
  'I\u2019m an RNA flavivirus.',
  'Most infections are silent, but I can cause encephalitis and a polio-like paralysis, mostly in older adults.',
  'Treatment is supportive.',
  'I reached North America in New York City in 1999 and reached Canada soon after.']);
S('yfv', 'Yellow', 'Yellow fever virus', 4, 'vicosa', 'travel', '|vir|rna|liver blood||vector|RRRRR', 'One shot, for life.', [
  'Aedes and Haemagogus mosquitoes spread me in Africa and South America.',
  'I\u2019m an RNA flavivirus.',
  'I cause fever, and severe cases bring jaundice and bleeding.',
  'A single vaccine dose protects for life, and some countries require proof of it.',
  'Walter Reed\u2019s team showed in 1900 that mosquitoes spread me.']);
S('zika', 'Zeek', 'Zika virus', 3, 'vicosa', 'travel', '|vir|rna|skin cns|preg|vector sex|RRRRR', 'Pregnancy? Stay away.', [
  'Aedes mosquitoes spread me, and so can sex.',
  'I\u2019m an RNA flavivirus.',
  'I\u2019m usually mild, but in pregnancy I can cause microcephaly.',
  'Treatment is supportive; pregnant travellers are advised to avoid areas with me.',
  'I\u2019m named after the Zika forest in Uganda, where I was found in 1947.']);

// ---- Round 8 (Kevin, Dec 28): a signature prop for look-alikes, tied to each one's best-known fact. ----
// at: 'back' draws behind the body, otherwise in front after the face. head: sits on top of the head, so the
// level-3 accessory moves to a scarf instead of a hat.
const PR = {
  top: d => d.face[1] - 22 * d.face[2],
  ears(d, kind, col, inner) {
    const [fx] = d.face, s = d.face[2], y = PR.top(d) + 6 * s, dx = 12 * s;
    if (kind === 'rabbit') return [-1, 1].map(k => `<g transform="rotate(${k * 14} ${fx + k * dx} ${y})"><ellipse cx="${fx + k * dx}" cy="${y - 16 * s}" rx="${5.5 * s}" ry="${16 * s}" fill="${col}" stroke="${dxShade(col, -0.32)}" stroke-width="1.8"/><ellipse cx="${fx + k * dx}" cy="${y - 15 * s}" rx="${2.6 * s}" ry="${11 * s}" fill="${inner}"/></g>`).join('');
    if (kind === 'cat') return [-1, 1].map(k => `<path d="M${fx + k * (dx - 7 * s)} ${y + 2 * s} L ${fx + k * (dx + 2 * s)} ${y - 15 * s} L ${fx + k * (dx + 8 * s)} ${y + 3 * s} Z" fill="${col}" stroke="${dxShade(col, -0.32)}" stroke-width="1.8" stroke-linejoin="round"/><path d="M${fx + k * (dx - 3 * s)} ${y + 1 * s} L ${fx + k * (dx + 2 * s)} ${y - 9 * s} L ${fx + k * (dx + 5 * s)} ${y + 1 * s} Z" fill="${inner}"/>`).join('');
    // cow: floppy sideways ears
    return [-1, 1].map(k => `<ellipse cx="${fx + k * (dx + 10 * s)}" cy="${y + 2 * s}" rx="${9 * s}" ry="${4.5 * s}" transform="rotate(${k * 20} ${fx + k * (dx + 10 * s)} ${y + 2 * s})" fill="${col}" stroke="${dxShade(col, -0.32)}" stroke-width="1.8"/><ellipse cx="${fx + k * (dx + 10 * s)}" cy="${y + 2 * s}" rx="${5 * s}" ry="${2.2 * s}" transform="rotate(${k * 20} ${fx + k * (dx + 10 * s)} ${y + 2 * s})" fill="${inner}"/>`).join('');
  },
  badge(x, y, txt, fill, ink = '#3B3346') { return `<g transform="translate(${x} ${y})"><circle r="10" fill="${fill}" stroke="${dxShade(fill, -0.35)}" stroke-width="1.8"/><text y="4.6" text-anchor="middle" font-family="ui-rounded, system-ui, sans-serif" font-weight="800" font-size="13" fill="${ink}">${txt}</text></g>`; },
  dots(d, n, col, r = 2.4, seed = 3) { const [x0, y0, x1, y1] = d.box || [20, 20, 100, 100], rnd = dxRand(seed), [fx, fy, fs] = d.face; let s = ''; for (let i = 0, t = 0; i < n && t < 80; t++) { const x = x0 + 6 + rnd() * (x1 - x0 - 12), y = y0 + 6 + rnd() * (y1 - y0 - 12); if (Math.hypot(x - fx, y - fy) < 15 * fs) continue; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * (0.7 + rnd() * 0.6)).toFixed(1)}" fill="${col}" stroke="${dxShade(col, -0.3)}" stroke-width=".8"/>`; i++; } return s; },
  cheeks(d, col, rx = 7, ry = 5, op = 0.8) { const [fx, fy, s] = d.face; return [-1, 1].map(k => `<ellipse cx="${fx + k * 13 * s}" cy="${fy + 5 * s}" rx="${rx * s}" ry="${ry * s}" fill="${col}" opacity="${op}"/>`).join(''); },
  feather(x, y, rot, a, b) { return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0 C -7 -8, -6 -22, 0 -30 C 6 -22, 7 -8, 0 0 Z" fill="${a}" stroke="${dxShade(a, -0.35)}" stroke-width="1.5"/><path d="M0 -4 C -3 -12, -3 -20, 0 -26" stroke="${b}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M0 2 L 0 -28" stroke="${dxShade(a, -0.4)}" stroke-width="1"/></g>`; },
  bug(x, y, s, col, legs = 6) { let l = ''; for (let i = 0; i < legs / 2; i++) { const yy = -2 + i * 2.6; l += `<path d="M-4 ${yy} l -5 ${-1 + i * 1.5}" /><path d="M4 ${yy} l 5 ${-1 + i * 1.5}"/>`; } return `<g transform="translate(${x} ${y}) scale(${s})"><g stroke="${dxShade(col, -0.4)}" stroke-width="1.2" stroke-linecap="round">${l}</g><ellipse rx="5" ry="6.5" fill="${col}" stroke="${dxShade(col, -0.4)}" stroke-width="1.2"/><circle cy="-7.5" r="2.8" fill="${col}" stroke="${dxShade(col, -0.4)}" stroke-width="1.2"/></g>`; },
};
const PROP = {
  // Rods and coccobacilli
  francis: { head: true, f: (p, d) => PR.ears(d, 'rabbit', p.b, '#F9C7D3') },
  brucella: { head: true, f: (p, d) => { const [fx] = d.face, s = d.face[2], y = PR.top(d) + 6 * s; return [-1, 1].map(k => `<path d="M${fx + k * 8 * s} ${y} C ${fx + k * 10 * s} ${y - 14 * s}, ${fx + k * 24 * s} ${y - 16 * s}, ${fx + k * 26 * s} ${y - 6 * s}" stroke="#B9A07A" stroke-width="${5 * s}" fill="none" stroke-linecap="round"/><path d="M${fx + k * 8 * s} ${y} C ${fx + k * 10 * s} ${y - 14 * s}, ${fx + k * 24 * s} ${y - 16 * s}, ${fx + k * 26 * s} ${y - 6 * s}" stroke="#E8DCC4" stroke-width="${2.6 * s}" fill="none" stroke-linecap="round"/>`).join(''); } },
  bhens: { head: true, f: (p, d) => PR.ears(d, 'cat', '#9A8B82', '#F9C7D3') },
  bquin: { f: (p, d) => PR.bug(100, 26, 1.1, '#C9B79C') },
  pasty: { f: () => `<g transform="translate(98 94)" fill="#8A6A5A">${[[-6, -7], [-2, -10], [2, -10], [6, -7]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.3" ry="3"/>`).join('')}<path d="M-6 0 C -6 -6, 6 -6, 6 0 C 6 4, -6 4, -6 0 Z"/></g>` },
  capno: { f: (p, d) => { const [fx, fy, s] = d.face; const y = fy + 15 * s; return `<path d="M${fx - 18 * s} ${y - 2 * s} Q ${fx} ${y + 6 * s} ${fx + 18 * s} ${y - 2 * s}" stroke="#D9534F" stroke-width="${5 * s}" fill="none" stroke-linecap="round"/><circle cx="${fx}" cy="${y + 6 * s}" r="${4 * s}" fill="#F7CF5A" stroke="#C49A2A" stroke-width="1.4"/>`; } },
  kking: { f: (p, d) => { const [fx, fy, s] = d.face; const y = fy + 9 * s; return `<path d="M${fx - 11 * s} ${y} Q ${fx} ${y + 4 * s} ${fx + 11 * s} ${y} L ${fx + 8 * s} ${y + 13 * s} Q ${fx} ${y + 18 * s} ${fx - 8 * s} ${y + 13 * s} Z" fill="#fff" stroke="#9AB6D9" stroke-width="1.6"/><path d="M${fx} ${y + 11 * s} l -2.6 -2.6 a 1.7 1.7 0 0 1 2.6 -2.2 a 1.7 1.7 0 0 1 2.6 2.2 z" fill="#F58FA8"/>`; } },
  prot: { at: 'back', f: (p, d) => [30, 42, 54].map((r, i) => `<circle cx="60" cy="63" r="${r}" fill="none" stroke="${p.d}" stroke-width="1.6" opacity="${0.5 - i * 0.13}" stroke-dasharray="5 4"/>`).join('') },
  pvulg: { at: 'back', f: (p, d) => [30, 42, 54].map((r, i) => `<ellipse cx="60" cy="63" rx="${r + 4}" ry="${r - 6}" fill="none" stroke="${p.d}" stroke-width="1.6" opacity="${0.5 - i * 0.13}" stroke-dasharray="3 5"/>`).join('') },
  serratia: { f: () => [[16, 30, 5], [104, 96, 4], [22, 100, 3.5], [100, 30, 3]].map(([x, y, r]) => `<path d="M${x} ${y - r * 1.8} Q ${x + r} ${y - r * 0.4} ${x} ${y + r} Q ${x - r} ${y - r * 0.4} ${x} ${y - r * 1.8} Z" fill="#E0414F" stroke="#A82634" stroke-width="1"/>`).join('') },
  salty: { head: true, f: (p, d) => { const [fx] = d.face, s = d.face[2], y = PR.top(d) + 9 * s; return `<path d="M${fx - 20 * s} ${y} Q ${fx} ${y - 22 * s} ${fx + 20 * s} ${y} Z" fill="#FFF7E8" stroke="#D9B98C" stroke-width="1.6"/><path d="M${fx - 20 * s} ${y} q -4 8 -2 14 M${fx + 20 * s} ${y} q 4 8 2 14" stroke="#F2A0B5" stroke-width="2.4" fill="none" stroke-linecap="round"/>` + PR.dots(d, 4, '#F7A6B8', 1.8, 11); } },
  yent: { f: () => `<g transform="translate(101 25)" stroke="#7FB8E6" stroke-width="2.2" stroke-linecap="round">${[0, 60, 120].map(a => `<g transform="rotate(${a})"><line x1="0" y1="-9" x2="0" y2="9"/><path d="M-3 -6 L 0 -3.5 L 3 -6 M-3 6 L 0 3.5 L 3 6" fill="none"/></g>`).join('')}</g>` },
  // Lives only inside cells
  cpsit: { head: true, f: (p, d) => PR.feather(d.face[0] + 6, PR.top(d) + 12, 18, '#5CC08A', '#E8505B') },
  coxiel: { head: true, f: (p, d) => PR.ears(d, 'cow', '#F4EDE4', '#F7B8C4') + `<ellipse cx="${d.face[0] + 18}" cy="${d.face[1] + 16}" rx="7" ry="5" fill="#5A4A44" opacity=".55"/>` },
  rick: { f: (p, d) => PR.bug(100, 28, 1, '#8C5A3C', 8) + PR.dots(d, 6, '#E8505B', 2, 5) },
  ehrli: { f: () => ACC.star(100, 26, 1) },
  ctrach: { f: (p, d) => { const [fx, fy, s] = d.face; return `<path d="M${fx - 22 * s} ${fy - 10 * s} L ${fx + 18 * s} ${fy - 8 * s}" stroke="#3B3346" stroke-width="1.6"/><ellipse cx="${fx + 7 * s}" cy="${fy - 1.5 * s}" rx="${5.5 * s}" ry="${5 * s}" fill="#3B3346"/>`; } },
  cpneu: { f: (p, d) => ACC.scarf(d.face[0], d.face[1] + 15 * d.face[2], d.face[2] * 1.1) },
  // Viruses
  hepa: { f: () => PR.badge(98, 24, 'A', '#F7CF5A') }, hepb: { f: () => PR.badge(98, 24, 'B', '#9AD1F5') },
  hepc: { f: () => PR.badge(98, 24, 'C', '#B9E3A0') }, hepd: { f: () => PR.badge(98, 24, 'D', '#E3B9F5') }, hepe: { f: () => PR.badge(98, 24, 'E', '#F5B99A') },
  ebv: { f: () => `<g transform="translate(100 96) rotate(-15)"><path d="M-8 0 Q -4 -6 0 -2 Q 4 -6 8 0 Q 4 6 0 5 Q -4 6 -8 0 Z" fill="#F0607A" stroke="#B83A52" stroke-width="1.3"/><path d="M-8 0 Q 0 2 8 0" stroke="#B83A52" stroke-width="1" fill="none"/></g>` },
  hsv: { f: (p, d) => { const [fx, fy, s] = d.face; return [[9, 6, 2.4], [11.5, 8.5, 1.8], [8, 9.5, 1.6]].map(([x, y, r]) => `<circle cx="${fx + x * s}" cy="${fy + y * s}" r="${r * s}" fill="#F7D6DB" stroke="#E0607A" stroke-width="1"/>`).join(''); } },
  pox: { f: () => `<path d="M18 46 Q 60 70 102 46" stroke="#F4A6B4" stroke-width="9" fill="none" opacity=".55" stroke-linecap="round"/>` + [24, 36, 48, 60, 72, 84, 96].map((x, i) => `<circle cx="${x}" cy="${46 + Math.sin((x - 18) / 84 * Math.PI) * 12}" r="${2.6 + (i % 2)}" fill="#FFF3F5" stroke="#E0607A" stroke-width="1.2"/>`).join('') },
  measles: { f: (p, d) => PR.dots(d, 9, '#E8505B', 2.4, 7) },
  mumps: { f: (p, d) => PR.cheeks(d, '#F7B6C6', 10, 7, 0.95) },
  parvo: { f: (p, d) => PR.cheeks(d, '#E8384F', 8, 6, 0.75) },
  rhino: { f: () => `<g transform="translate(20 96) rotate(-12)"><path d="M-10 -8 L 8 -10 L 10 8 L -8 10 Z" fill="#fff" stroke="#B8C4CF" stroke-width="1.5"/><path d="M-6 -9 Q -2 -16 2 -9" stroke="#B8C4CF" stroke-width="1.5" fill="#fff"/></g>` },
  rsv: { at: 'back', f: p => `<circle cx="22" cy="40" r="14" fill="${p.b}" stroke="${p.d}" stroke-width="2"/><circle cx="98" cy="40" r="12" fill="${p.b}" stroke="${p.d}" stroke-width="2"/>` + dxFace(22, 41, 0.42, 'sleepy') + dxFace(98, 41, 0.38, 'joy') },
  hpv: { f: (p, d) => { const [x0, y0, x1] = d.box; return [0.25, 0.4, 0.6, 0.75].map((t, i) => `<circle cx="${x0 + (x1 - x0) * t}" cy="${y0 + 8 + (i % 2) * 3}" r="${4 + (i % 2)}" fill="${p.s}" stroke="${p.d}" stroke-width="1.4"/>`).join(''); } },
  mollus: { f: (p, d) => `<circle cx="60" cy="44" r="6" fill="${p.l}" stroke="${p.d}" stroke-width="1.6"/><circle cx="60" cy="44" r="2" fill="${p.d}"/>` },
  dengue: { at: 'back', f: () => PR.wings() }, yfv: { at: 'back', f: () => PR.wings() }, zika: { at: 'back', f: () => PR.wings() },
  bkv: { f: () => `<g transform="translate(99 26)"><path d="M-6 -9 C 4 -12, 10 -4, 8 4 C 6 11, -4 12, -7 6 C -9 2, -2 1, -2 -2 C -2 -5, -10 -6, -6 -9 Z" fill="#E9967A" stroke="#B5634A" stroke-width="1.6"/></g>` },
  // Mycobacteria
  cordy: { at: 'back', f: p => K.wave(8, 102, 104, 5, 6, dxShade(p.b, -0.25), 3.2) + K.wave(8, 102, 104, 5, 6, p.l, 1.4) },
  mlep: { f: (p, d) => { const [x0, y0, x1, y1] = d.box, cx = (x0 + x1) / 2, w = (x1 - x0) / 2; return [0, 1, 2, 3].map(i => `<path d="M${cx - w * (0.85 - i * 0.04)} ${y0 + 12 + i * 5} Q ${cx} ${y0 - 4 + i * 5} ${cx + w * (0.85 - i * 0.04)} ${y0 + 12 + i * 5}" stroke="#A58A6E" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/>`).join(''); } },
  mmar: { at: 'back', f: (p, d) => { const [x0, y0, x1] = d.box, cx = (x0 + x1) / 2; return `<path d="M${cx - 10} ${y0 + 4} Q ${cx} ${y0 - 14} ${cx + 12} ${y0 + 4} Z" fill="#7FC4E8" stroke="#4E8FB5" stroke-width="1.6"/><path d="M${x0 + 2} ${63} L ${x0 - 12} ${50} L ${x0 - 10} ${63} L ${x0 - 12} ${76} Z" fill="#7FC4E8" stroke="#4E8FB5" stroke-width="1.6"/>`; } },
  mavium: { f: () => PR.feather(102, 46, 25, '#C9D3DD', '#8A99A8') },
  // Candida
  cauris: { f: () => `<g transform="translate(100 30)"><path d="M-4 -10 C 8 -12, 10 2, 4 6 C 1 8, 2 12, -2 12 C -6 12, -8 8, -6 4 C -10 0, -12 -8, -4 -10 Z" fill="#F7C9B0" stroke="#C48A6A" stroke-width="1.6"/><path d="M-2 -5 C 3 -6, 4 0, 0 2" stroke="#C48A6A" stroke-width="1.4" fill="none"/></g>` },
  sacch: { head: true, f: (p, d) => { const [fx] = d.face, s = d.face[2], y = PR.top(d) + 6 * s; return `<rect x="${fx - 12 * s}" y="${y - 6 * s}" width="${24 * s}" height="${8 * s}" rx="2" fill="#fff" stroke="#B8C4CF" stroke-width="1.5"/>` + [-8, 0, 8].map(k => `<circle cx="${fx + k * s}" cy="${y - 11 * s}" r="${7 * s}" fill="#fff" stroke="#B8C4CF" stroke-width="1.5"/>`).join('') + `<rect x="${fx - 11 * s}" y="${y - 8 * s}" width="${22 * s}" height="5" fill="#fff"/>`; } },
  ckru: { f: () => `<g transform="translate(100 28)"><path d="M0 -11 L 9 -7 C 9 3, 5 8, 0 11 C -5 8, -9 3, -9 -7 Z" fill="#9AB6D9" stroke="#5F7FA8" stroke-width="1.6"/><path d="M-3.5 0 L -1 3 L 4 -3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g>` },
};
PR.wings = () => [-1, 1].map(k => `<ellipse cx="${60 + k * 30}" cy="30" rx="22" ry="10" transform="rotate(${k * -25} ${60 + k * 30} 30)" fill="#E6F2FA" opacity=".85" stroke="#9AB6CC" stroke-width="1.4"/>`).join('');
PROP.cpneu.acc = 'glasses';
['bquin', 'yent', 'rick', 'ehrli', 'hepa', 'hepb', 'hepc', 'hepd', 'hepe', 'bkv', 'cauris', 'ckru'].forEach(id => { PROP[id].corner = true; });

// ---- Round 8 (Kevin, Dec 28): idle moves that suit each microbe, not just one bounce for all. ----
// By shape and kind first (spirochetes corkscrew, vibrios dart, yeasts bud, viruses drift...), then a clinical
// trait where one fits: tetanus goes rigid, botulism and polio go floppy, pertussis coughs, malaria has rigors,
// herpesviruses hide and peek out (latency), rotavirus rolls like a wheel, Giardia falls like a leaf.
const MOVE_ID = {
  chilly: 'tumble', noro: 'tumble', prot: 'swarm', pvulg: 'swarm', ctet: 'rigid', cbot: 'flop', polio: 'flop', evd68: 'flop',
  bpert: 'cough', paraflu: 'cough', cdip: 'cough', perf: 'puff', spore: 'shiver', bullet: 'jerk', trich: 'jerk', leafy: 'leaf',
  enta: 'ooze', acanth: 'ooze', balam: 'ooze', naegleria: 'swim', hsv: 'peek', hsv2: 'peek', cmv: 'peek', ebv: 'peek', hhv6: 'peek',
  hhv8: 'peek', pox: 'peek', retro: 'peek', rota: 'roll', ringo: 'rigor', pvivax: 'rigor', povale: 'rigor', pmal: 'rigor',
  pknow: 'rigor', babesia: 'rigor', bubo: 'hop', rtyph: 'hop', francis: 'hop', brucella: 'hop', kitty: 'pounce', bhens: 'pounce',
  mmar: 'swim', anisakis: 'swim', diphyllo: 'swim', vpara: 'swim', rhino: 'sneeze', corky: 'corkscrew', mucy: 'squish', kpc: 'squish',
  dengue: 'flutter', zika: 'flutter', yfv: 'flutter', chik: 'flutter', wnv: 'flutter', jev: 'flutter', eee: 'flutter', lacrosse: 'flutter',
};
const MOVE_SH = { cocci: 'jiggle', rods: 'scoot', coccobacilli: 'jiggle', curved: 'dart', spiral: 'corkscrew', intra: 'peek', acidfast: 'slow',
  nowall: 'squish', branch: 'sway', yeast: 'bud', mould: 'sway', dimorphic: 'squish', worm: 'slither', protozoan: 'swim', mite: 'scuttle', insect: 'scuttle' };
function moveOf(m) {
  if (MOVE_ID[m.id]) return MOVE_ID[m.id];
  const t = window.LabTraits && LabTraits.tr ? (() => { try { return LabTraits.tr(m.id); } catch (e) { return null; } })() : null;
  if (!t) return 'jiggle';
  if (t.k === 'vir') return 'drift';
  return MOVE_SH[t.sh] || (t.k === 'fun' ? 'bud' : t.k === 'par' ? 'peek' : 'jiggle');
}

const DEX_LEVELS = [1, 3, 6, 10, 15];
const DEX_LEVEL_NAMES = ['Meet me', 'Under the microscope', 'On the wards', 'How I\u2019m treated', 'Claim to fame'];
// ---- Round 7 (Kevin, Dec 28): the missing microbes from the additions doc, each checked online first
// (Wikipedia and PubMed Central reviews for the facts; EUCAST Expected Resistant Phenotypes v1.2 and those sources
// for the drug panel). T(id, ..., rx, lives): rx is the 14-drug (bacteria) or 4-drug (fungi) panel, lives the habitat.
const BIG_RX = {}, BIG_LIVES = {};
function T7(id, nick, name, r, tpl, plate, traits, line, facts, rx, lives) {
  S(id, nick, name, r, tpl, plate, traits, line, facts);
  if (rx) BIG_RX[id] = rx;
  if (lives) BIG_LIVES[id] = lives;
}
// Bacteria
T7('shig', 'Shiggy', 'Shigella', 2, 'rod', 'mac', 'neg|bac|rods|gut||food fecal|', 'Tiny dose, big trouble.', [
  "I’m a gram-negative rod found naturally only in people and gorillas.",
  "S. dysenteriae makes Shiga toxin, which can cause hemolytic uremic syndrome.",
  "I invade the colon lining and cause dysentery: fever, cramps and bloody, mucusy stool.",
  "Resistance is common, so ciprofloxacin, azithromycin or pivmecillinam are chosen by local testing.",
  "Fewer than 100 of me can make you sick, so I pass easily from person to person."], '???SSRRR????R?');
T7('esbl', 'Esbie', 'Escherichia coli (ESBL)', 3, 'rod', 'mac', 'neg|bac|rods|urine blood gut||hospital|', 'Ceftriaxone? No thanks.', [
  "I’m E. coli carrying an extended-spectrum beta-lactamase (ESBL).",
  "My enzyme breaks down penicillins and third-generation cephalosporins like ceftriaxone.",
  "CTX-M is the most common ESBL, and I now cause many UTIs that start in the community.",
  "Carbapenems usually still work, and they’re the drug of choice for serious infections.",
  "Tazobactam blocks my enzyme in the lab, but pip-tazo did worse than carbapenems in serious infections."], 'RRR?SRRR???RR?', 'gut');
T7('kpc', 'Carby', 'Klebsiella pneumoniae (KPC)', 4, 'caprod', 'mac', 'neg|bac|rods|lung urine blood||hospital|', 'Meropenem bounces off me.', [
  "I’m Klebsiella pneumoniae carrying KPC, a carbapenemase.",
  "My enzyme breaks down carbapenems like meropenem, and the other beta-lactams too.",
  "I spread in hospitals and long-term care homes, and my infections carry a high mortality.",
  "Options are few: colistin, tigecycline and newer beta-lactamase inhibitor combinations.",
  "My gene rides on a plasmid, so I can share it with other gut bacteria."], 'RRRRRRRR???RR?', 'gut');
T7('gard', 'Cluey', 'Gardnerella vaginalis', 1, 'cocco', 'choc', '|bac|coccobacilli|genital|||', 'Pink or purple? Yes.', [
  "I live in the vaginal flora and I’m a key marker of bacterial vaginosis.",
  "I’m gram-variable: my thin wall can stain pink or purple.",
  "Bacterial vaginosis also gives a positive whiff test and a raised vaginal pH.",
  "Metronidazole or clindamycin treat bacterial vaginosis.",
  "Clue cells are vaginal cells coated in bacteria like me."], '???????S????S?', 'genital');
T7('aeromo', 'Leechy', 'Aeromonas hydrophila', 3, 'rod', 'mac', 'neg|bac|rods|skin gut blood||water|', 'Fresh water, fresh wounds.', [
  "I’m a gram-negative rod from fresh and brackish water.",
  "I cause wound infections after freshwater injuries, and sometimes myonecrosis.",
  "I also cause gastroenteritis, mostly in young children and people with weak immunity.",
  "I resist ampicillin and many cephalosporins, but fluoroquinolones usually work.",
  "I live in the gut of medicinal leeches, so leech therapy comes with antibiotic prophylaxis."], 'R????RRRS??RR?');
T7('vpara', 'Sushi', 'Vibrio parahaemolyticus', 2, 'curved', 'mac', 'neg|bac|curved|gut skin||water food|', 'Hold the raw oysters.', [
  "I’m a curved gram-negative rod that lives in seawater and estuaries.",
  "The Kanagawa phenomenon is the hemolysis my toxin genes make on Wagatsuma agar.",
  "I cause watery or bloody diarrhea that mostly settles on its own.",
  "A CARB beta-lactamase makes me naturally resistant to penicillins like ampicillin.",
  "Raw or undercooked seafood, especially oysters, is how I usually reach you."], 'R?S?SRRRS?S?R?');
T7('mbovis', 'Dairy', 'Mycobacterium bovis (and BCG)', 3, 'acidfast', 'afb', '|bac|acidfast|lung gut||animal food|', 'Got milk? Pasteurize it.', [
  "I’m a cousin of M. tuberculosis that infects cattle, deer, possums and other animals.",
  "I spread through breath, sputum, urine, feces and pus.",
  "People usually catch me from unpasteurized milk.",
  "I’m naturally resistant to pyrazinamide, so my TB is treated with isoniazid and rifampin for 9 months.",
  "The BCG vaccine is a weakened strain of me, made by passaging it over and over."], 'RRRRRRRR?RRRRR');
T7('orientia', 'Chiggy', 'Orientia tsutsugamushi', 3, 'intra', 'pcr', '|bac|intra|skin blood lung||vector animal|', 'Check for an eschar.', [
  "I’m an obligate intracellular bacterium that causes scrub typhus.",
  "Chigger larvae of Leptotrombidium mites spread me when they bite.",
  "I often leave an eschar, a black scab where the chigger bit.",
  "I lack normal peptidoglycan, so beta-lactams fail; doxycycline or azithromycin work.",
  "I’m endemic in the Tsutsugamushi Triangle across Asia and the Pacific."], 'RRRRRRRR?RSSRR');
T7('brf', 'Relappy', 'Relapsing fever Borrelia (B. recurrentis, B. hermsii)', 3, 'spiral', 'special', '|bac|spiral|blood cns||vector|', 'Back again!', [
  "I’m the Borrelia behind relapsing fever: B. recurrentis and tick-borne species like B. hermsii.",
  "You can often see me as spirochetes on a blood smear.",
  "Untreated, my fevers come and go in cycles over weeks.",
  "Tetracyclines treat me, but killing me fast can set off a Jarisch-Herxheimer reaction.",
  "Body lice spread B. recurrentis in epidemics; soft ticks spread the others, including in the western US."], 'SRS??RRRRRS??R');
T7('cstri', 'Stripes', 'Corynebacterium striatum', 2, 'club', 'cna', 'pos|bac|rods|blood bone heart lung||hospital|', 'Not just a contaminant.', [
  "I’m a club-shaped gram-positive rod that lives on skin and in the nose.",
  "I’m an opportunist: most of my infections are in people with devices or weak immunity.",
  "I infect prosthetic joints, heart valves and catheters, and I cause bacteremia and osteomyelitis.",
  "Vancomycin and linezolid still work against me.",
  "About half of my isolates are multidrug-resistant, and most resist penicillin."], 'R????S?R??????', 'skin nose');
T7('csord', 'Sordy', 'Clostridium sordellii (Paeniclostridium sordellii)', 4, 'rod', 'anaer', 'pos|bac|rods|genital blood skin|preg||', 'No fever, big trouble.', [
  "I’m an anaerobic spore-forming rod, now renamed Paeniclostridium sordellii.",
  "My lethal toxin, TcsL, causes a sudden toxic shock with capillary leak.",
  "My clues are no fever, a very high white count and hemoconcentration.",
  "I’m usually treated by beta-lactams and clindamycin, but I resist aminoglycosides and sulfonamides.",
  "I strike healthy people after childbirth, medical abortion, injection drug use or trauma."], 'S??SSS?S?RS?SR');
// Fungi
T7('fusar', 'Fusie', 'Fusarium', 3, 'mould', 'sab', '|fun|mould|eye skin blood|neutro||', 'Micafungin can’t touch me.', [
  "I’m a mould that infects nails and corneas in healthy people.",
  "Fusarium solani and F. oxysporum are among my most common species.",
  "With neutropenia I can spread through the bloodstream and the whole body.",
  "Amphotericin B is usually my most active drug, and voriconazole works on some strains.",
  "I’m intrinsically resistant to echinocandins like micafungin, and fluconazole does little."], 'R?R?');
T7('scedo', 'Diver', 'Scedosporium and Lomentospora', 4, 'mould', 'sab', '|fun|mould|lung cns bone||soil water|', 'Swallowed some pond?', [
  "I’m a mould from soil, and near-drowning is my classic way into the lungs and brain.",
  "I infect people with weak immunity, and healthy people after injuries.",
  "I resist amphotericin B and fluconazole, and echinocandins work poorly.",
  "Voriconazole is first-line for Scedosporium.",
  "My cousin Lomentospora prolificans resists most antifungals."], 'R??R');
T7('aterr', 'Terry', 'Aspergillus terreus', 3, 'mould', 'sab', '|fun|mould|lung|neutro|soil|', 'Amphotericin? Nope.', [
  "I’m an Aspergillus from warm soil, compost and grain.",
  "I cause lung infections in people with weak immunity.",
  "I’m nearly resistant to amphotericin B, unlike most Aspergillus.",
  "Voriconazole and the other mould-active azoles work against me.",
  "Lovastatin, the first statin, was first found in me."], 'RS?R');
// Parasites
T7('pinworm', 'Pinny', 'Enterobius vermicularis (pinworm)', 1, 'nema', 'para', '|par|worm|gut||fecal|', 'Itchy at night?', [
  "I’m the pinworm, most common in school-aged children.",
  "A sticky-tape test on the skin there picks up my eggs.",
  "My main symptom is itching around the anus at night.",
  "My eggs get swallowed, so the whole household is treated, with two doses of mebendazole or albendazole two weeks apart.",
  "My eggs were found in a Utah coprolite almost 10,000 years old."], '', 'gut');
T7('hookworm', 'Necky', 'Hookworm (Necator, Ancylostoma)', 2, 'nema', 'para', '|par|worm|gut lung skin||soil|', 'Shoes on, please.', [
  "I’m the hookworm: Necator americanus and Ancylostoma duodenale.",
  "My larvae live in soil, dig in through bare feet, pass through the lungs and settle in the gut.",
  "I feed on blood, so I cause iron-deficiency anemia.",
  "Albendazole or mebendazole treat me, with iron if anemia needs it.",
  "Animal hookworm larvae cause cutaneous larva migrans, an itchy creeping rash."]);
T7('whipworm', 'Barrel', 'Trichuris trichiura (whipworm)', 2, 'nema', 'para', '|par|worm|gut||soil fecal|', 'Barrel-shaped eggs!', [
  "I’m Trichuris trichiura, the whipworm.",
  "My eggs are barrel-shaped with a plug at each end.",
  "Heavy infections cause bloody diarrhea, anemia and rectal prolapse.",
  "Albendazole or mebendazole treat me.",
  "My eggs come from soil fouled by human feces, so young children are most exposed."]);
T7('toxocara', 'Puppy', 'Toxocara', 2, 'nema', 'para', '|par|worm|liver lung eye||animal soil fecal|', 'Wash after the sandbox.', [
  "I’m the dog roundworm, Toxocara canis, with a cat cousin, T. cati.",
  "People swallow my eggs from soil, sandboxes or pet feces; puppies spread me most.",
  "Visceral larva migrans is my larvae wandering through organs like the liver and lungs.",
  "Eosinophilia is common, serology makes the diagnosis and albendazole treats me.",
  "Ocular larva migrans is when I reach the eye."]);
T7('trichin', 'Grizzly', 'Trichinella spiralis', 3, 'nema', 'para', '|par|worm|gut muscle||food animal|', 'Cook the bear meat.', [
  "I’m a roundworm in undercooked pork and wild game like bear.",
  "I start with diarrhea and belly pain, then my larvae move into muscle.",
  "I encyst in muscle and cause pain, fever and puffy eyes.",
  "Albendazole or mebendazole treat me, sometimes with steroids.",
  "Splinter hemorrhages, eosinophilia and a high CK are my clues."]);
T7('anisakis', 'Sashimi', 'Anisakis', 2, 'nema', 'para', '|par|worm|stomach gut||food|', 'Freeze your fish.', [
  "I’m a roundworm whose larvae live in fish and squid.",
  "People catch me from raw or undercooked seafood like sashimi.",
  "I cause sudden stomach pain and vomiting, and sometimes hives or anaphylaxis.",
  "A gastroscopy can spot me and pull me out.",
  "Cooking fish above 60 °C or freezing it kills me; marinating doesn’t."]);
T7('clono', 'Ducty', 'Clonorchis and Opisthorchis (liver flukes)', 3, 'fluke', 'para', '|par|worm|liver||food water|', 'Bile ducts are cozy.', [
  "I’m the Chinese liver fluke, Clonorchis sinensis, with cousins in Opisthorchis.",
  "People catch me from undercooked, smoked or pickled freshwater fish.",
  "I live in the bile ducts and raise the risk of cholangiocarcinoma.",
  "Praziquantel treats me.",
  "I’m endemic in East Asia, including Korea and southern China."]);
T7('fasciola', 'Cressy', 'Fasciola hepatica', 3, 'fluke', 'para', '|par|worm|liver||food animal water|', 'Rinse your watercress.', [
  "I’m the sheep liver fluke.",
  "Sheep and cattle are my main hosts.",
  "I wander through the liver first, then settle in the bile ducts, with eosinophilia.",
  "Triclabendazole treats me; praziquantel doesn’t.",
  "People catch me from watercress and other water plants."]);
T7('diphyllo', 'Pike', 'Diphyllobothrium latum (fish tapeworm)', 3, 'tape2', 'para', '|par|worm|gut||food water|', 'I’m very long.', [
  "I’m the fish tapeworm.",
  "People catch me from raw or undercooked freshwater fish.",
  "I can steal vitamin B12 and cause megaloblastic anemia.",
  "One dose of praziquantel treats me.",
  "I usually grow 4 to 15 m long, and up to 25 m."]);
T7('wuch', 'Swelly', 'Wuchereria bancrofti', 3, 'thread', 'para', '|par|worm|lymph genital blood lung||vector|', 'Night shift only.', [
  "I cause about 90% of lymphatic filariasis, and mosquitoes spread my larvae.",
  "My microfilariae circulate at night, so blood smears are drawn at night.",
  "My adult worms block lymph vessels and cause limb swelling and hydrocele.",
  "Doxycycline works by killing the Wolbachia bacteria that live inside me.",
  "Tropical pulmonary eosinophilia, with a night-time cough, is another way I show up."]);
T7('oncho', 'Rivers', 'Onchocerca volvulus', 3, 'thread', 'para', '|par|worm|skin eye||vector|', 'Blackflies brought me.', [
  "I’m the cause of river blindness.",
  "Skin snips in saline show my microfilariae.",
  "I cause intense itching, skin nodules and, over time, blindness.",
  "Ivermectin kills my larvae; the discovery of avermectins won the 2015 Nobel Prize.",
  "Blackflies that breed near rivers spread me."]);
T7('loa', 'Peeky', 'Loa loa (eye worm)', 3, 'thread', 'para', '|par|worm|eye skin||vector|', 'Peekaboo, across your eye.', [
  "I’m the African eye worm.",
  "My microfilariae are in the blood by day, so smears are drawn around midday.",
  "I cause Calabar swellings and sometimes crawl across the eye.",
  "With a heavy load, ivermectin can cause serious brain effects, so treatment needs care.",
  "Chrysops deer flies spread me in Central and West African rainforests."]);
T7('angio', 'Slugger', 'Angiostrongylus cantonensis (rat lungworm)', 4, 'nema', 'para', '|par|worm|cns||food animal|', 'Wash the lettuce.', [
  "I’m the rat lungworm.",
  "Adults live in rats’ lung arteries; snails and slugs are my middle hosts.",
  "I cause eosinophilic meningitis.",
  "Treatment is often steroids, sometimes with albendazole.",
  "People catch me from raw snails or slug-slimed produce in Southeast Asia and the Pacific, including Hawaii."]);
T7('cystoiso', 'Belle', 'Cystoisospora belli', 3, 'cyst', 'para', '|par|protozoan|gut|tcell|food water|', 'Acid-fast and proud.', [
  "I’m a single-celled gut parasite.",
  "I can cause eosinophilia, and an acid-fast stain shows my oocysts.",
  "I cause diarrhea and belly pain, mostly in people with AIDS.",
  "TMP-SMX is my treatment of choice.",
  "Contaminated food or water spreads me."]);
T7('tbrucei', 'Snooze', 'Trypanosoma brucei', 3, 'trypo', 'para', '|par|protozoan|blood cns||vector|', 'Zzz…', [
  "I’m the cause of African sleeping sickness.",
  "T. b. gambiense causes most cases, in West and Central Africa; rhodesiense is in the east and south.",
  "Later I reach the brain and scramble sleep.",
  "Fexinidazole, a pill, now treats many cases.",
  "Tsetse flies spread me."]);
T7('pmal', 'Quartie', 'Plasmodium malariae', 3, 'rbc', 'para', '|par|protozoan|blood||vector|', 'Every third day.', [
  "I cause a milder malaria that can stay in the blood for years, sometimes a lifetime.",
  "My band forms stretch across red cells on a smear.",
  "My fevers come every 3 days (quartan), with my 72-hour cycle.",
  "Chloroquine still works on me.",
  "I’ve been linked to nephrotic syndrome."]);
T7('pknow', 'Macky', 'Plasmodium knowlesi', 4, 'rbc', 'para', '|par|protozoan|blood||vector animal|', 'Monkey business.', [
  "I’m the monkey malaria: long-tailed and pig-tailed macaques are my usual hosts, and Anopheles mosquitoes bring me to people.",
  "I’m often mistaken for P. malariae under the microscope.",
  "My 24-hour cycle can build very high parasite counts fast.",
  "Artemisinin combinations or chloroquine treat me, and IV artesunate treats severe cases.",
  "I’m the top cause of human malaria in Malaysia, especially Borneo."]);
// Viruses
T7('hhv6', 'Roseo', 'Human herpesvirus 6', 2, 'venv', 'pcr', '|vir|dna|skin cns|tcell||', 'Fever first, rash later.', [
  "Nearly everyone has me.",
  "HHV-6B causes roseola: days of high fever, then a rash, sometimes with febrile seizures.",
  "After a transplant I can wake up and cause encephalitis.",
  "No drug targets me, but CMV antivirals like ganciclovir and foscarnet have helped.",
  "My genome can tuck itself into the ends of human chromosomes."], '', 'people');
T7('polio', 'Paley', 'Poliovirus', 3, 'vtiny', 'cell', '|vir|rna|cns gut||fecal|', 'Almost gone!', [
  "I’m a small RNA enterovirus spread by the fecal-oral route.",
  "About 95% of my infections are silent.",
  "Fewer than 1% cause paralysis, by destroying motor neurons.",
  "The live oral vaccine can rarely cause vaccine-derived polio.",
  "Wild types 2 and 3 are gone; type 1 is still found in Pakistan and Afghanistan."], '', 'gut people');
T7('rota', 'Wheelie', 'Rotavirus', 1, 'vicosa', 'pcr', '|vir|rna|gut||fecal|', 'Rolling along!', [
  "I’m a wheel-shaped, double-stranded RNA virus.",
  "I cause diarrhea and dehydration in young children.",
  "I spread by the fecal-oral route.",
  "An early vaccine was pulled in 1999 over intussusception; newer ones from 2006 are safe.",
  "My name comes from rota, Latin for wheel."]);
T7('hmpv', 'Meta', 'Human metapneumovirus', 1, 'venv', 'pcr', '|vir|rna|lung||air|', 'RSV’s cousin.', [
  "I’m a cousin of RSV.",
  "I cause anything from colds to pneumonia.",
  "Premature babies, adults over 65 and people with weak immunity get the sickest.",
  "There’s no proven antiviral, so care is supportive.",
  "I was discovered in the Netherlands in 2001."]);
T7('eee', 'Swampy', 'Eastern equine encephalitis virus', 4, 'vicosa', 'travel', '|vir|rna|cns||vector animal|', 'From the swamp.', [
  "I’m an alphavirus.",
  "I circulate between wild birds and Culiseta mosquitoes in freshwater swamps.",
  "About 30% or more of people with my encephalitis die.",
  "There’s no antiviral, and the only vaccine is for horses.",
  "Horses and people are dead-end hosts."]);
T7('flub', 'Bea', 'Influenza B virus', 1, 'vspike', 'cell', '|vir|rna|lung||air|', 'Flu, but B.', [
  "I’m influenza B.",
  "Unlike influenza A, I infect few hosts: people, seals, ferrets and pigs.",
  "My narrow host range may be why I’ve never caused a pandemic.",
  "I mutate 2 to 3 times more slowly than influenza A.",
  "My B/Yamagata lineage may have gone extinct around 2020."]);
// Nice to have: bacteria
T7('strepto', 'Nibbles', 'Streptobacillus moniliformis', 3, 'rod', 'choc', 'neg|bac|rods|blood skin bone||animal bite food|', 'Squeak!', [
  "I’m a gram-negative rod that forms chains, and rats carry me in their noses and throats.",
  "I cause rat-bite fever after a bite or scratch.",
  "I bring sudden high fever, a rash on the hands and feet, and joint pain that moves around.",
  "Penicillin treats me, with doxycycline as a backup.",
  "From contaminated milk or water I cause Haverhill fever."], 'S?S???RR??S???');
T7('rprow', 'Lousy', 'Rickettsia prowazekii', 3, 'intra', 'pcr', '|bac|intra|skin blood||vector animal|', 'Lice are my taxi.', [
  "I’m the cause of epidemic typhus.",
  "My rash starts on the trunk and spreads out, sparing the face, palms and soles.",
  "Body lice spread me when their feces get scratched into bites; in the US, flying squirrels carry me too.",
  "Doxycycline treats me.",
  "I can come back years later as Brill-Zinsser disease."], 'RRRRRRRR?RS?RR');
T7('ypstb', 'Appy', 'Yersinia pseudotuberculosis', 2, 'rod', 'mac', 'neg|bac|rods|gut||food animal|', 'Not your appendix.', [
  "I’m a gram-negative rod carried by mammals and birds, and people catch me from contaminated food.",
  "I can mimic appendicitis.",
  "I also cause Far East scarlet-like fever.",
  "Most infections pass in 1 to 3 weeks; antibiotics like ampicillin or an aminoglycoside are for complicated cases.",
  "Yersinia pestis, the plague bacterium, evolved from me fairly recently."], 'SSSSSRRR???RRS');
T7('plesio', 'Plessy', 'Plesiomonas shigelloides', 2, 'rod', 'mac', 'neg|bac|rods|gut||water food|', 'Oxidase positive!', [
  "I live in fresh water, freshwater fish and shellfish.",
  "I’m a gram-negative rod, and unlike my gut cousins I’m oxidase positive.",
  "I’m linked to diarrhea after seafood or contaminated water.",
  "I’m naturally resistant to ampicillin.",
  "I’m sometimes found in healthy people, so I don’t always cause illness."], 'R?SSSRRR???RR?');
T7('cfetus', 'Veiny', 'Campylobacter fetus', 3, 'curved', 'special', 'neg|bac|curved|blood gut|preg|animal food|', 'Into the blood I go.', [
  "I’m an S-shaped gram-negative rod from cattle and sheep.",
  "My S-layer shields me from complement.",
  "In people I cause gastroenteritis and sometimes sepsis, mostly in older, pregnant or immunocompromised people.",
  "I’m naturally resistant to trimethoprim, and fluoroquinolone resistance is rising.",
  "In animals I cause infertility and abortion."], '????SRRR?R?SRS');
T7('koxy', 'Oxy', 'Klebsiella oxytoca', 2, 'rod', 'mac', 'neg|bac|rods|gut blood||hospital|', 'Indole positive!', [
  "I’m a gram-negative rod from the gut.",
  "I make indole, which tells me apart from K. pneumoniae.",
  "I cause hospital outbreaks, including in ICUs.",
  "I’m naturally resistant to ampicillin.",
  "I’m linked to hemorrhagic colitis after antibiotics."], 'R?SSSRRR???RRS', 'gut');
T7('curea', 'Stoney', 'Corynebacterium urealyticum', 3, 'club', 'cna', 'pos|bac|rods|urine stones|||', 'Urease on!', [
  "I’m a gram-positive rod that infects the urinary tract.",
  "I make urease, which turns urine alkaline.",
  "Acute cystitis is my most common infection.",
  "Over 90% of my isolates are multidrug-resistant, but vancomycin works.",
  "Alkaline urine lets struvite stones form."], '?????S?R??????');
T7('leucon', 'Kraut', 'Leuconostoc', 2, 'chain', 'cna', 'pos|bac|cocci|blood||food|', 'Born vancomycin-proof.', [
  "I’m a gram-positive coccus that forms chains.",
  "I turn sugar into slimy dextran.",
  "I can cause bacteremia, and lab kits often can’t identify me.",
  "I’m born resistant to vancomycin.",
  "I’m found on cabbage and in sauerkraut, kefir and kombucha."], '?????R?R??????');
T7('pedio', 'Hoppy', 'Pediococcus', 2, 'tetrad', 'cna', 'pos|bac|cocci|blood||food|', 'Cheers!', [
  "I’m a gram-positive coccus in pairs and tetrads.",
  "I make only lactic acid from sugar.",
  "I ferment cabbage and silage, and I’m added to sausages as a probiotic.",
  "Like Leuconostoc, I’m naturally resistant to vancomycin.",
  "Brewers know me as a beer and wine spoiler, though lambic brewers want me."], '?????R?R??????');
T7('rothia', 'Mucky', 'Rothia mucilaginosa', 2, 'cluster', 'cna', 'pos|bac|cocci|blood heart|neutro|oral|', 'From the mouth, with love.', [
  "I live in the mouth and throat.",
  "I’m an encapsulated gram-positive coccus in clusters, tetrads or pairs.",
  "I cause bacteremia and endocarditis, especially in neutropenic cancer patients.",
  "TMP-SMX and vancomycin still work against me.",
  "I resist fluoroquinolones."], '?????S?RRS????', 'mouth');
T7('achromo', 'Achy', 'Achromobacter xylosoxidans', 3, 'rod', 'mac', 'neg|bac|rods|lung blood|cf|water|', 'Aminoglycosides? Pass.', [
  "I’m a gram-negative rod from moist places.",
  "I settle in the airways of people with cystic fibrosis.",
  "I can also cause bacteremia.",
  "Pip-tazo, meropenem or TMP-SMX may work, depending on the strain.",
  "I’m naturally resistant to aminoglycosides, aztreonam, ertapenem and most cephalosporins."], '?RR??RRR???RRR');
T7('elizab', 'Lizzie', 'Elizabethkingia meningoseptica', 3, 'rod', 'blood', 'neg|bac|rods|cns lung blood||water soil hospital|', 'Carbapenems? Cute.', [
  "I’m a gram-negative rod from water, soil and hospitals, where I spread through fluids and catheters.",
  "I cause meningitis in newborns.",
  "In adults with weak immunity I cause pneumonia and bacteremia.",
  "Odd for a gram-negative, rifampin, minocycline or TMP-SMX can work.",
  "I resist beta-lactams, carbapenems included, and aminoglycosides. I’m named for Elizabeth O. King."], 'RRR?R??R?????R');
T7('mfort', 'Lucky', 'Mycobacterium fortuitum', 2, 'acidfast', 'afb', '|bac|acidfast|skin bone||water hospital|', 'Fast for a mycobacterium.', [
  "I’m a fast-growing mycobacterium; my colonies show up in 3 to 4 days.",
  "I live in soil, dust, lakes and tap water.",
  "I infect surgical wounds, catheters, implants and breast augmentation sites.",
  "Macrolides, quinolones, some tetracyclines and sulfonamides often work on me.",
  "Fortuitum is Latin for “by chance”."], 'RRRR?RRRSS??R?');
T7('mchel', 'Inky', 'Mycobacterium chelonae', 3, 'acidfast', 'afb', '|bac|acidfast|skin bone||water|', 'Nice tattoo.', [
  "I’m a fast-growing mycobacterium found in tap water and sewage.",
  "I cause skin, soft tissue and bone infections after injuries or surgery.",
  "I’ve caused outbreaks from contaminated tattoo ink.",
  "I’ve caused mastitis after nipple piercing.",
  "I’m a leading cause of tuberculosis in fish."], 'RRRR?RRRRRRSR?');
T7('mulcer', 'Buruli', 'Mycobacterium ulcerans', 4, 'acidfast', 'afb', '|bac|acidfast|skin||animal|', 'It doesn’t hurt. That’s the problem.', [
  "I’m the cause of Buruli ulcer.",
  "My toxin, mycolactone, kills tissue and dulls the immune system, so my ulcers don’t hurt.",
  "In Australia, possums and mosquitoes may help spread me.",
  "Rifampicin plus clarithromycin treats me.",
  "I’m found in West Africa and coastal Australia, where I’m called the Bairnsdale ulcer."], 'RRRRRRRR?RRSRR');
T7('mhaem', 'Hemey', 'Mycobacterium haemophilum', 3, 'acidfast', 'afb', '|bac|acidfast|skin bone lymph|tcell||', 'Iron, please.', [
  "I cause skin nodules and ulcers, mostly in people with weak immunity; about half have AIDS.",
  "I need iron (hemin) to grow, and I like it cool, around 25 to 35 °C.",
  "I can also cause abscesses and bone infections.",
  "Clarithromycin, ciprofloxacin and a rifamycin together look promising.",
  "In children I can cause swollen neck lymph nodes."], 'RRRRRRRRS??SRR');
T7('mxen', 'Taps', 'Mycobacterium xenopi', 3, 'acidfast', 'afb', '|bac|acidfast|lung||water hospital|', 'Hot water, anyone?', [
  "I’m a slow-growing mycobacterium that lives in taps and hospital hot water tanks.",
  "I mostly infect people with weak immunity or chronic illness.",
  "My lung disease often has upper-lobe cavities that look like TB.",
  "A macrolide, rifampin and ethambutol, often with moxifloxacin, treat me.",
  "I was first found in a Xenopus toad, which gave me my name."], 'RRRRRRRR?RRSRR');
// Nice to have: fungi
T7('altern', 'Clubby', 'Alternaria', 2, 'mould', 'sab', '|fun|mould|skin||soil water|', 'Achoo!', [
  "I’m a dark (dematiaceous) mould with about 600 species.",
  "My club-shaped spores sit alone or in chains.",
  "I cause opportunistic infections in people with weak immunity.",
  "I live in soil, water, air, indoors and on plants, where I cause crop disease.",
  "I’m a big cause of mould allergies and can trigger asthma."], 'R???');
T7('exoph', 'Sauna', 'Exophiala dermatitidis', 3, 'yeast', 'sab', '|fun|yeast|lung cns skin|cf||', 'Steam room regular.', [
  "I’m a black yeast that loves heat.",
  "I’m rare in nature but thrive in saunas, steam baths and dishwashers.",
  "I colonize the lungs of people with cystic fibrosis.",
  "Many antifungals fail; voriconazole, itraconazole or amphotericin B have helped some patients.",
  "In East Asia I’ve caused deadly brain infections in young, healthy people."], '????');
T7('trichos', 'Piedra', 'Trichosporon', 3, 'pseudo', 'sab', '|fun|yeast|blood skin|||', 'Echinocandins? No.', [
  "I cause white piedra, soft nodules on hair shafts.",
  "I’m a yeast whose hyphae break into box-shaped arthroconidia.",
  "In people with weak immunity I cause invasive trichosporonosis.",
  "I’m intrinsically resistant to echinocandins like micafungin.",
  "My name comes from the Greek for hair."], '??R?');
T7('rhodot', 'Pinky', 'Rhodotorula', 2, 'yeast', 'sab', '|fun|yeast|blood||hospital|', 'Pretty in pink.', [
  "I live in air, water, soil, milk and fruit juice.",
  "I’m a red yeast: carotenoid pigments colour my colonies orange to red.",
  "I cause fungemia, mostly in people with central lines or weak immunity.",
  "Treatment is removing the line plus an antifungal.",
  "I’m intrinsically resistant to echinocandins and some azoles, but amphotericin B works."], 'R?RS');
T7('micros', 'Whiskers', 'Microsporum canis', 2, 'derm', 'sab', '|fun|mould|skin||animal|', 'Glows green!', [
  "I’m a ringworm fungus whose natural host is the cat.",
  "Hair I infect glows bright green under a Wood’s lamp.",
  "I cause tinea capitis and tinea corporis.",
  "Griseofulvin or terbinafine treat severe cases.",
  "I also infect dogs, and children catch me from pets."], '??R?');
T7('epider', 'Jock', 'Epidermophyton floccosum', 2, 'derm', 'sab', '|fun|mould|skin|||', 'Never your hair.', [
  "I’m a ringworm fungus that mostly infects people.",
  "I have smooth, club-shaped macroconidia and no microconidia.",
  "I cause athlete’s foot and jock itch.",
  "Topical antifungals like terbinafine usually treat me.",
  "I infect skin and nails, but never hair."], '??R?', 'skin');
T7('emergo', 'Emmy', 'Emergomyces africanus', 4, 'yeast', 'sab', '|fun|dimorphic|skin lung blood|tcell|soil|', 'New on the scene.', [
  "I’m a dimorphic fungus first described in 2013.",
  "My skin lesions range from bumps and plaques to ulcers.",
  "I cause disseminated disease almost only in people with advanced HIV, in southern Africa.",
  "I’m treated like disseminated histoplasmosis: amphotericin B, then a mould-active azole.",
  "I was first called an Emmonsia-like fungus."], '??RS');
// Nice to have: parasites
T7('tsag', 'Beefy', 'Taenia saginata (beef tapeworm)', 2, 'tape2', 'para', '|par|worm|gut||food animal|', 'Well done, please.', [
  "I’m the beef tapeworm.",
  "People catch me from raw or undercooked beef.",
  "I grow 4 to 10 m long, and most people with me feel nothing.",
  "Unlike T. solium, I don’t cause cysticercosis; praziquantel treats me.",
  "My moving segments can pass in stool or show up on the thighs."]);
T7('hnana', 'Dwarfy', 'Hymenolepis nana (dwarf tapeworm)', 2, 'tape2', 'para', '|par|worm|gut||fecal|', 'Small but complete.', [
  "I’m the dwarf tapeworm.",
  "I can finish my whole life cycle in one person, with no middle host.",
  "Children aged 4 to 10 get me most.",
  "One dose of praziquantel treats me.",
  "I’m one of the most common human tapeworms."]);
T7('balam', 'Mandy', 'Balamuthia mandrillaris', 4, 'amoeba', 'para', '|par|protozoan|cns skin||soil|', 'From the soil, to the brain.', [
  "I’m a free-living amoeba from soil.",
  "I can enter through a wound and make a slow-healing skin sore before reaching the brain.",
  "I cause granulomatous amoebic encephalitis, which is usually fatal.",
  "A few people have survived with early treatment, and nitroxoline looks promising.",
  "I was first found in 1986 in the brain of a mandrill at the San Diego Wild Animal Park."]);
T7('microsp', 'Harpoon', 'Microsporidia', 3, 'cyst', 'para', '|par||gut|tcell||', 'Pew! Polar tube.', [
  "I’m a group of tiny spore-forming parasites, now classed as fungi.",
  "Enterocytozoon bieneusi and Encephalitozoon intestinalis are my main human species.",
  "I cause chronic diarrhea and wasting in people with HIV.",
  "Albendazole and fumagillin are my treatments.",
  "I fire a polar tube like a harpoon to inject myself into a cell."]);
T7('lice', 'Nitty', 'Pediculus humanus (body louse)', 1, 'mite', 'para', '|par|insect|skin|||', 'Wash your clothes hot.', [
  "I’m the body louse.",
  "I live in clothing seams and lay my eggs there.",
  "I spread where people are crowded without washing: prisons, refugee camps, and among people without homes.",
  "Washing clothes and bedding at 50 °C or more, then hot drying, gets rid of me.",
  "Unlike head lice, I spread epidemic typhus, trench fever and relapsing fever."]);
// Nice to have: viruses
T7('h5n1', 'Clucky', 'Avian influenza A(H5N1)', 3, 'vspike', 'travel', '|vir|rna|lung||animal|', 'Bawk!', [
  "I’m bird flu, influenza A(H5N1).",
  "I spread among wild birds and poultry, and I’ve infected over 40 kinds of mammals.",
  "Human cases are rare but often severe, and I barely spread between people.",
  "Oseltamivir and zanamivir are the recommended antivirals.",
  "Since 2024 I’ve infected dairy cattle in the US."]);
T7('mers', 'Camel', 'MERS coronavirus', 4, 'vcrown', 'travel', '|vir|rna|lung||animal hospital|', 'Desert crown.', [
  "I’m the coronavirus behind Middle East respiratory syndrome.",
  "I probably came from bats, but people catch me from dromedary camels, mostly on the Arabian Peninsula.",
  "About a third of people diagnosed with me die.",
  "There’s no specific treatment or vaccine, so care is supportive.",
  "In 2015 I spread through hospitals in South Korea."]);
T7('nipah', 'Pteri', 'Nipah virus', 4, 'venv', 'travel', '|vir|rna|cns lung||animal|', 'Fruit bats, beware.', [
  "I’m a henipavirus.",
  "Pteropus fruit bats are my natural home.",
  "I cause encephalitis and lung disease, and 40 to 75% of people with me die.",
  "I can spread between people, and there’s no approved drug or vaccine.",
  "I spilled over through pigs in Malaysia in 1998 and through date palm sap in Bangladesh."]);
T7('variola', 'Major', 'Variola virus (smallpox)', 4, 'vbrick', 'pcr', '|vir|dna|skin|||', 'Retired, 1980.', [
  "I’m the virus behind smallpox, and I only ever infected people.",
  "My rash spots were all at the same stage and reached the palms and soles, unlike chickenpox.",
  "The last natural case was in 1977, and I was declared eradicated in 1980.",
  "Tecovirimat and brincidofovir are approved to treat me; Jenner’s cowpox vaccine was the first vaccine.",
  "I’m kept in only two labs: the CDC in Atlanta and VECTOR in Russia."], '', 'people');
T7('tbev', 'Ticko', 'Tick-borne encephalitis virus', 3, 'vicosa', 'travel', '|vir|rna|cns||vector food|', 'Two waves.', [
  "I’m a flavivirus.",
  "Ixodes ticks spread me across Europe and Asia.",
  "My illness comes in two waves: flu-like first, then meningitis or encephalitis.",
  "There’s a good vaccine, but no antiviral.",
  "I can also spread through unpasteurized goat milk."]);
T7('lacrosse', 'Chippy', 'La Crosse virus', 3, 'vround', 'travel', '|vir|rna|cns||vector animal|', 'Tree-hole mosquito!', [
  "I’m an orthobunyavirus.",
  "The tree-hole mosquito Aedes triseriatus spreads me.",
  "Chipmunks and tree squirrels are my wild hosts.",
  "I mostly make children sick, in the US Midwest and Appalachia, with seizures in bad cases.",
  "Under 1% of people with my encephalitis die. I’m named after La Crosse, Wisconsin."]);
T7('cchf', 'Hyalo', 'Crimean-Congo hemorrhagic fever virus', 4, 'vround', 'travel', '|vir|rna|blood||vector animal blood|', 'Watch for Hyalomma.', [
  "I’m a nairovirus.",
  "Hyalomma ticks spread me in Africa, the Balkans, the Middle East and Asia.",
  "I also spread through livestock blood at slaughter and through blood in clinics.",
  "Care is mainly supportive; ribavirin is often used, but its benefit is unclear.",
  "I cause fever and bleeding, and 10 to 40% of people with me die."]);
T7('lcmv', 'Hammy', 'Lymphocytic choriomeningitis virus', 3, 'vround', 'pcr', '|vir|rna|cns|preg|animal|', 'Mind the hamster.', [
  "I’m an arenavirus.",
  "House mice are my natural home, and pet hamsters have spread me too.",
  "People breathe me in from rodent urine, droppings or saliva; organ transplants have spread me as well.",
  "My illness comes in two phases and can turn into aseptic meningitis.",
  "In pregnancy I can cause miscarriage, hydrocephalus or scarring of the retina."]);
T7('evd68', 'Wheezy', 'Enterovirus D68', 2, 'vtiny', 'pcr', '|vir|rna|lung cns||air|', 'I like it cool.', [
  "I’m an enterovirus, but I hate acid and grow best where it’s cool, like a rhinovirus.",
  "I mostly cause respiratory illness.",
  "In 2014 I made many US children very sick, especially those with asthma.",
  "There’s no targeted treatment, so care is symptomatic.",
  "I’m linked to acute flaccid myelitis, a polio-like paralysis."]);

// A few round 7 look-alikes that drew the same colour: give them their own.
[['oncho', 205], ['loa', 45], ['trichin', 5]].forEach(([id, h]) => { const e = ROSTER3.find(x => x[0] === id); if (e) { e[2] = dxHsl(h, 62, 81); e[3] = dxHsl((h + 150) % 360, 66, 80); } });
const DEX = ROSTER3.map(([id, r, pal, shiny, tags]) => {
  const info = NEW_SPECIES[id] || OLD_SPECIES[id];
  return { id, r, pal, shiny, tags: tags.split(' '), nick: info.nick, name: info.name, lines: info.lines, facts: info.facts, draw: DRAW[id] };
});
const DEX_BY_ID = Object.fromEntries(DEX.map(m => [m.id, m]));
function dexLevel(copies) { let lv = 0; DEX_LEVELS.forEach((need, i) => { if (copies >= need) lv = i + 1; }); return lv; }
function dexNextNeed(copies) { const lv = dexLevel(copies); return lv >= DEX_LEVELS.length ? null : DEX_LEVELS[lv]; }
const dexSVG = dexArt;

// Plates: each one grows a different set of microbes and has its own odds.
// Weight of one microbe of each rarity. Rarer always means less likely, on every plate.
const RARITY_WEIGHT = { 1: 10, 2: 4, 3: 1.5, 4: 0.5 };
const PLATES = [
  { id: 'blood', medium: 'blood', name: 'Blood agar', cost: 10, note: 'Grows most bacteria.', members: ['goldie', 'epi', 'lancey', 'chainy', 'fae', 'cole', 'mucy', 'gbs', 'pyo', 'spore', 'chilly', 'mrsa', 'vre', 'perf', 'boxcar'] },
  { id: 'choc', medium: 'choc', name: 'Chocolate agar', cost: 10, note: 'For fussy bacteria that need extra nutrients.', members: ['hemi', 'lancey', 'goldie', 'chainy', 'bean', 'gono', 'pasty'] },
  { id: 'mac', medium: 'mac', name: 'MacConkey agar', cost: 10, note: 'Only gram-negative rods grow here.', members: ['cole', 'mucy', 'prot', 'salm', 'pyo', 'acin', 'comma', 'bubo'] },
  { id: 'sab', medium: 'sab', name: 'Sabouraud agar', cost: 10, note: 'Acidic agar for fungi.', members: ['bud', 'fuzz', 'halo', 'histo', 'mucor'] },
  { id: 'cell', medium: 'cell', name: 'Cell culture', cost: 12, note: 'Viruses only grow inside living cells.', members: ['spike', 'hsv', 'pox', 'cmv', 'retro', 'bullet'] },
  { id: 'special', medium: 'smear', name: 'Special stains & media', cost: 15, note: 'For microbes that won\u2019t grow on routine plates: acid-fast stains, smears, BCYE agar and more.', members: ['campy', 'acne', 'corky', 'leafy', 'wobbly', 'tower', 'cordy', 'twirl', 'ticky', 'ringo', 'kitty', 'noca', 'vulni', 'lepto', 'pcp', 'strongy'] },
  { id: 'gold', medium: 'gold', name: 'Golden plate', cost: 30, note: 'Any microbe, with much better odds of rare ones.', members: ROSTER3.map(r => r[0]), weights: { 1: 4, 2: 4, 3: 4, 4: 3 } },
];
const PLATE_BY_ID = Object.fromEntries(PLATES.map(p => [p.id, p]));
// Chance of each microbe on a plate: its rarity's weight over the plate's total.
function plateRates(plate, weights = plate.weights || RARITY_WEIGHT) {
  const ms = plate.members.map(id => DEX_BY_ID[id]);
  const total = ms.reduce((t, m) => t + weights[m.r], 0);
  return ms.map(m => ({ m, p: weights[m.r] / total }));
}

// ---- Round 5 plates ----
Object.assign(MEDIA, {
  cna: { name: 'CNA blood agar', agar: '#A8323A', rim: '#6E1F25', note: 'Blood agar with colistin and nalidixic acid, so gram-positives grow.' },
  anaer: { name: 'Anaerobe jar', agar: '#7A2E2A', rim: '#4E1C1A', note: 'No oxygen allowed.' },
  afb: { name: 'Acid-fast culture', agar: '#9DCB8A', rim: '#6A9A5A', note: 'L\u00f6wenstein-Jensen medium for mycobacteria.' },
  para: { name: 'Ova & parasites', agar: '#EFE4D2', rim: '#B9A88C', note: 'Stool and blood smears under the microscope.' },
  pcr: { name: 'PCR & serology', agar: '#D9E6F2', rim: '#9AAFC6', note: 'For microbes that won\u2019t grow on plates.' },
  travel: { name: 'Travel clinic serology', agar: '#F2DFA8', rim: '#C2A866', note: 'Mosquitoes, ticks, bats and rats.' },
});
const BIG_NEW_PLATES = [
  { id: 'cna', medium: 'cna', name: 'CNA blood agar', cost: 10, note: 'Gram-positive cocci and rods: streps, staphs and friends.' },
  { id: 'anaer', medium: 'anaer', name: 'Anaerobe jar', cost: 12, note: 'Microbes that hate oxygen.' },
  { id: 'afb', medium: 'afb', name: 'Acid-fast culture', cost: 15, note: 'Mycobacteria and other acid-fast microbes, grown for weeks.' },
  { id: 'para', medium: 'para', name: 'Ova & parasites', cost: 12, note: 'Worms, protozoa and mites.' },
  { id: 'pcr', medium: 'pcr', name: 'PCR & serology', cost: 14, note: 'Viruses and bacteria that won\u2019t grow on plates.' },
  { id: 'travel', medium: 'travel', name: 'Travel clinic', cost: 18, note: 'Mosquito, tick and animal viruses from around the world.' },
];
BIG_NEW_PLATES.forEach(p => { p.members = []; PLATES.splice(PLATES.length - 1, 0, p); PLATE_BY_ID[p.id] = p; });
['cordy', 'noca'].forEach(id => PLATE_BY_ID.afb.members.push(id));
Object.entries(BIG_PLATE).forEach(([pid, ids]) => PLATE_BY_ID[pid].members.push(...ids));
PLATE_BY_ID.gold.members = ROSTER3.map(r => r[0]);
