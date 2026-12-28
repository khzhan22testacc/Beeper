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
