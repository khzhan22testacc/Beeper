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
  s += `<g filter="url(#${uid}f)">`;
  if (level >= 3 && d.accBack) s += d.accBack(p);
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
  if (d.ticks !== false && (d.ticks || seed % 2)) s += K.ticks(d.ticks ? d.ticks[0] : 98, d.ticks ? d.ticks[1] : 20, dxShade(b, -0.15));
  if (level >= 3 && d.acc) { const [t, ax, ay, as, extra] = d.acc; s += ACC[t](ax, ay, as, extra); }
  if (m.r === 4) s += ACC.crown(d.crown ? d.crown[0] : fx, d.crown ? d.crown[1] : fy - 22 * fs, 0.9);
  s += '</g>';
  if (shiny) s += dxSparkle(10, 14, 7) + dxSparkle(110, 104, 6) + dxSparkle(12, 104, 4, '#fff') + dxSparkle(108, 40, 4, '#fff');
  return `<svg class="mic ${cls} ${silhouette ? 'sil' : ''}" viewBox="0 0 120 120" role="img" aria-label="${silhouette ? 'Not found yet' : `${m.nick}, ${m.name}`}">${s}</svg>`;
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
  pox: { nick: 'Pox', name: 'Varicella-zoster virus', lines: ['Itchy hello!', 'Napping in a ganglion.', 'Belt of blisters.'],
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

const DEX_LEVELS = [1, 3, 6, 10, 15];
const DEX_LEVEL_NAMES = ['Meet me', 'Under the microscope', 'On the wards', 'How I\u2019m treated', 'Claim to fame'];
const DEX = ROSTER3.map(([id, r, pal, shiny, tags]) => {
  const info = NEW_SPECIES[id] || OLD_SPECIES[id];
  return { id, r, pal, shiny, tags: tags.split(' '), nick: info.nick, name: info.name, lines: info.lines, facts: info.facts, draw: DRAW[id] };
});
const DEX_BY_ID = Object.fromEntries(DEX.map(m => [m.id, m]));
function dexLevel(copies) { let lv = 0; DEX_LEVELS.forEach((need, i) => { if (copies >= need) lv = i + 1; }); return lv; }
function dexNextNeed(copies) { const lv = dexLevel(copies); return lv >= DEX_LEVELS.length ? null : DEX_LEVELS[lv]; }
const dexSVG = dexArt;

// Plates: each one grows a different set of microbes and has its own odds.
const RARITY_WEIGHT = { 1: 60, 2: 28, 3: 10, 4: 2 };
const PLATES = [
  { id: 'blood', medium: 'blood', name: 'Blood agar', cost: 10, note: 'Grows most bacteria.', members: ['goldie', 'epi', 'lancey', 'chainy', 'fae', 'cole', 'mucy', 'pyo', 'spore', 'chilly', 'boxcar'] },
  { id: 'choc', medium: 'choc', name: 'Chocolate agar', cost: 10, note: 'For fussy bacteria that need extra nutrients.', members: ['hemi', 'lancey', 'goldie', 'chainy', 'bean'] },
  { id: 'mac', medium: 'mac', name: 'MacConkey agar', cost: 10, note: 'Only gram-negative rods grow here.', members: ['cole', 'mucy', 'pyo', 'comma', 'bubo'] },
  { id: 'sab', medium: 'sab', name: 'Sabouraud agar', cost: 10, note: 'Acidic agar for fungi.', members: ['bud', 'fuzz', 'halo'] },
  { id: 'cell', medium: 'cell', name: 'Cell culture', cost: 12, note: 'Viruses only grow inside living cells.', members: ['spike', 'pox', 'retro', 'bullet'] },
  { id: 'special', medium: 'smear', name: 'Special stains & media', cost: 15, note: 'For microbes that won\u2019t grow on routine plates: acid-fast stains, smears, BCYE agar and more.', members: ['corky', 'leafy', 'wobbly', 'tower', 'cordy', 'twirl', 'ticky', 'ringo', 'kitty'] },
  { id: 'gold', medium: 'gold', name: 'Golden plate', cost: 30, note: 'Any microbe, with much better odds of rare ones.', members: ROSTER3.map(r => r[0]), weights: { 1: 30, 2: 35, 3: 27, 4: 8 } },
];
const PLATE_BY_ID = Object.fromEntries(PLATES.map(p => [p.id, p]));
// Chance of each microbe on a plate: the rarity's weight, split evenly among the plate's microbes of that rarity.
function plateRates(plate, weights = plate.weights || RARITY_WEIGHT) {
  const ms = plate.members.map(id => DEX_BY_ID[id]);
  const rs = [...new Set(ms.map(m => m.r))];
  const total = rs.reduce((t, r) => t + weights[r], 0);
  return ms.map(m => ({ m, p: weights[m.r] / total / ms.filter(x => x.r === m.r).length }));
}
