// RENT'S DUE: the city map. Each building stands on a lot from -56 to 56 in x and y, drawn back to front.
// Clickable places use the strong colours and one oversized prop. Everything else stays pale, so places stand out.

// ---------- building kit ----------
const PALE = '#CFCAC0', PALE2 = '#C3C6C9', PALE3 = '#D6CEBF', PAVING = '#DDD8CD', LAWN = '#A9C48C';
const GLASS = { cool: '#9CC6DA', deep: '#5F93B5', teal: '#7DBDB8', dark: '#3D5878', dull: '#A9BCC8' };
const strokes = (list, w, c, o) => `<path d="${list.join('')}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;
const glare = (w, h) => shape(`M0 ${num(h * 0.6)}L${num(w * 0.62)} 0H${num(w * 0.9)}L0 ${num(h * 0.88)}Z`, WHITE, 'opacity=".16"');
const litUp = (i, share) => ((i * 37 + 11) % 100) / 100 < share;

// A glass wall: floors, window bars and one slanted reflection.
function curtain(w, h, { floor = 11, bay = 9, tone = GLASS.deep, lit = 0.42 } = {}) {
  const rows = Math.round(h / floor), cols = Math.round(w / bay), fh = h / rows, bw = w / cols;
  for (let i = 0; i < rows * cols; i++) if (litUp(i + rows, lit)) lamp(rect((i % cols) * bw + 1, Math.floor(i / cols) * fh + 2, bw - 2, fh - 3.5, '#F9B846'));
  return rect(0, 0, w, h, tone) + glare(w, h)
    + strokes(Array.from({ length: cols - 1 }, (_, i) => `M${num((i + 1) * bw)} 0V${h}`), 0.8, WHITE, 0.4)
    + strokes(Array.from({ length: rows }, (_, i) => `M0 ${num((i + 1) * fh - 0.8)}H${w}`), 1.8, WHITE, 0.55);
}
// Long strips of window between plain bands of wall.
function ribbons(w, h, { floor = 14, margin = 4, tone = GLASS.dark, lit = 0.4, bay = 8, glow = 1 } = {}) {
  const rows = Math.floor(h / floor), wide = w - margin * 2, cols = Math.max(1, Math.round(wide / bay));
  let out = '';
  for (let r = 0; r < rows; r++) {
    const y = r * floor + floor * 0.3, tall = floor * 0.52;
    out += rect(margin, y, wide, tall, tone, 0.8) + shape(`M${margin} ${num(y + tall)}L${num(margin + wide * 0.5)} ${num(y)}H${num(margin + wide * 0.68)}L${num(margin + wide * 0.18)} ${num(y + tall)}Z`, WHITE, 'opacity=".2"');
    for (let c = 0; c < cols; c++) if (litUp(r * cols + c + rows * 3, lit)) lamp(rect(margin + c * wide / cols + 0.6, y + 0.6, wide / cols - 1.2, tall - 1.2, '#F9B846', 0, `opacity="${glow}"`));
  }
  return out + strokes(Array.from({ length: cols - 1 }, (_, i) => `M${num(margin + (i + 1) * wide / cols)} ${num(floor * 0.3)}V${num((rows - 1) * floor + floor * 0.82)}`), 0.8, WHITE, 0.25);
}
// A tall glass shopfront with a door.
const shopfront = (w, h, { x = 0, bottom = h, tall = 22, doorAt = 0.5, frame = INK } = {}) => {
  const top = bottom - tall, dx = x + w * doorAt - 5;
  const bars = Array.from({ length: Math.max(1, Math.round(w / 13) - 1) }, (_, i) => `M${num(x + (i + 1) * w / Math.round(w / 13))} ${top}V${bottom}`), hasDoor = doorAt >= 0 && doorAt <= 1;
  lamp(rect(x, top, w, tall, '#FBBE58') + strokes(bars, 1.4, '#000', 0.85) + (hasDoor ? rect(dx, top + 3, 10, tall - 3, '#000') + rect(dx + 1.4, top + 4.5, 7.2, tall - 5, '#D9973A') : ''));
  return rect(x - 1.5, top - 1.5, w + 3, tall + 1.5, frame) + rect(x, top, w, tall, '#BFDFEA') + rect(x, bottom - 6, w, 6, '#F3D9A4', 0, 'opacity=".55"') + `<g transform="translate(${x} ${top})">${glare(w, tall)}</g>`
    + strokes(bars, 1.2, frame, 0.8) + (hasDoor ? rect(dx, top + 3, 10, tall - 3, frame) + rect(dx + 1.4, top + 4.5, 7.2, tall - 5, '#DDF0F5') + rect(dx + 6.6, bottom - 11, 1, 5, GOLD) : '');
};
// A flat roof with a raised edge. "on" draws things standing on the deck.
const roof = (x, y, z, w, d, c, on) => cube(x - 1.5, y - 1.5, z, w + 3, d + 3, 4, c) + quad([[x + 2, y + 2, z + 4], [x + w - 2, y + 2, z + 4], [x + w - 2, y + d - 2, z + 4], [x + 2, y + d - 2, z + 4]], recess(c), 'opacity=".55"') + (on ? on(z + 3) : '');
const vent = (x, y, z, w = 11, d = 9, h = 7) => cube(x, y, z, w, d, h, '#D5DADF', { left: () => strokes([2, 4, 6].map(v => `M1.500 ${v}H${w - 1.5}`), 0.9, SLATE, 0.6) });
const solar = (x, y, z, n = 3, w = 13) => Array.from({ length: n }, (_, i) => { const u = x + i * (w + 1.5); return quad([[u, y + 11, z], [u + w, y + 11, z], [u + w, y, z + 7], [u, y, z + 7]], '#2F5181') + line(`M${P(u + w / 2, y + 11, z).join(' ')}L${P(u + w / 2, y, z + 7).join(' ')}M${P(u, y + 5.5, z + 3.5).join(' ')}L${P(u + w, y + 5.5, z + 3.5).join(' ')}`, 0.7, '#8FB4DC') + quad([[u + w, y + 11, z], [u + w, y, z + 7], [u + w, y, z]], '#1E3154'); }).join('');
const garden = (x, y, z, w, d) => quad([[x, y, z + 1], [x + w, y, z + 1], [x + w, y + d, z + 1], [x, y + d, z + 1]], '#7FA867') + [[0.25, 0.3], [0.7, 0.25], [0.5, 0.65], [0.85, 0.75]].map(([u, v], i) => { const [cx, cy] = P(x + w * u, y + d * v, z + 1); return dot(cx, cy - 3, 4 - i * 0.4, i % 2 ? '#5C9160' : '#6FA35C') + dot(cx - 1, cy - 4.5, 2, '#90B87A'); }).join('');
const parasol = (x, y, c) => { const [cx, cy] = P(x, y); return `<ellipse cx="${cx + 5}" cy="${cy}" rx="13" ry="5" fill="${SHADE}" opacity=".25"/>${line(`M${cx} ${cy}V${cy - 22}`, 1.6, WHITE)}<ellipse cx="${cx}" cy="${cy - 8}" rx="6" ry="3" fill="${WOOD}"/>${shape(`M${cx - 14} ${cy - 18}Q${cx} ${cy - 33} ${cx + 14} ${cy - 18}Q${cx} ${cy - 12} ${cx - 14} ${cy - 18}Z`, c)}${shape(`M${cx - 4} ${cy - 15.500}Q${cx - 2} ${cy - 25} ${cx} ${cy - 25.800}Q${cx + 3} ${cy - 25} ${cx + 5} ${cy - 15.600}Z`, WHITE, 'opacity=".85"')}`; };
const lampPost = (x, y) => { const [cx, cy] = P(x, y); lamp(dot(cx + 6, cy - 33, 17, 'url(#lamp)') + `<ellipse cx="${cx + 6}" cy="${cy}" rx="26" ry="12" fill="url(#lamp)"/>` + dot(cx + 6, cy - 33, 2, '#FFF3D0')); return `<ellipse cx="${cx + 2}" cy="${cy}" rx="4" ry="1.800" fill="${SHADE}" opacity=".3"/>${line(`M${cx} ${cy}V${cy - 34}Q${cx} ${cy - 36} ${cx + 3} ${cy - 36}H${cx + 7}`, 1.7, SLATE)}${rect(cx + 3, cy - 36, 7, 1.8, '#F4F7FC', 0.8)}`; };
const bench = (x, y) => cube(x, y, 3, 16, 5, 1.5, WOOD) + cube(x + 1, y + 1, 0, 2, 3, 3, SLATE) + cube(x + 13, y + 1, 0, 2, 3, 3, SLATE);
const pit = (x, y, s = 0.6, kind = 0) => quad([[x - 6, y - 6, 0], [x + 6, y - 6, 0], [x + 6, y + 6, 0], [x - 6, y + 6, 0]], '#8C7A66') + tree(x, y, s, kind);
const slab = (x, y, w, d, c = '#ECE8DF') => quad([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]], c);
// An oversized flat prop. At night it is half lit, so it never turns to mud.
const big = (x, y, z, s, art, glow = 0.6) => {
  const [cx, cy] = P(x, y, z), put = inner => `<g transform="translate(${cx} ${cy}) scale(${s})">${inner}</g>`;
  if (glow) { hide(put(blackened(art))); lamp(`<g opacity="${glow}">${put(art)}</g>`); }
  return put(art);
};
const BOLT = 'M8 -34L-14 2H-2L-9 32L16 -8H3L12 -34Z';

// ---------- the 15 places ----------
const BUILDINGS = {
  // White ward, teal glass wing, a helipad and an ambulance.
  hospital: () => shadow(-46, -48, 84, 62, 84) + cube(-46, -48, 0, 46, 62, 84, '#EEF2F4', { left: () => ribbons(46, 78, { floor: 15.6, tone: GLASS.teal }), right: () => ribbons(62, 78, { floor: 15.6, tone: GLASS.teal }) })
    + roof(-46, -48, 84, 46, 62, TEAL) + decal(onTop(-46, -48, 88), () => dot(23, 31, 18, '#D9E6E6') + `<circle cx="23" cy="31" r="14" fill="none" stroke="${CORAL}" stroke-width="2.500"/>` + words(23, 38, 'H', 20, CORAL))
    + cube(0, -48, 0, 44, 62, 44, TEAL, { left: () => curtain(44, 44, { tone: GLASS.teal }), right: () => curtain(62, 44, { tone: '#5A9E9A' }) }) + roof(0, -48, 44, 44, 62, WHITE, z => garden(8, -40, z, 28, 18) + vent(26, -14, z))
    + decal(onLeft(-40, 14.5, 80), () => { const s = rect(0, 0, 26, 26, CORAL, 4) + rect(10, 4, 6, 18, WHITE) + rect(4, 10, 18, 6, WHITE); lamp(s); return s; })
    + decal(onLeft(-42, 14, 20), () => shopfront(30, 20, { x: 4, tall: 18, frame: TEAL })) + cube(-40, 29, 0, 2.5, 2.5, 20, WHITE) + cube(-9, 29, 0, 2.5, 2.5, 20, WHITE) + cube(-42, 14, 20, 38, 18, 3.5, CORAL) + cube(-42, 29, 23.5, 38, 3, 11, CORAL, { left: () => board(0.5, 0.5, 37, 10, LOCATIONS.hospital.sign, 7.5, CORAL) })
    + quad([[14, 50, 0], [48, 50, 0], [55, 27, 0], [21, 27, 0]], SHADE, 'opacity=".25"') + cube(14, 32, 3, 33, 15, 16, WHITE, { left: () => rect(0, 8, 33, 3, CORAL) + rect(23, 2, 8, 5, 'url(#glass)') + rect(6, 2, 3, 5, CORAL) + rect(5, 3, 5, 3, CORAL), right: () => rect(2, 2, 11, 6, 'url(#glass)') }) + cube(26, 37, 19, 7, 5, 3, SKY) + [20, 40].map(x => { const [cx, cy] = P(x, 47, 3); return dot(cx, cy, 3.4, INK) + dot(cx, cy, 1.4, GREY); }).join('') + pit(-48, 46, 0.55),

  // Stacked flats in four colours, with an oversized house key on top.
  housing: () => shadow(-42, -40, 78, 62, 78) + cube(-42, -40, 0, 78, 62, 24, '#EEF1F3', { left: () => shopfront(66, 24, { x: 6, doorAt: 0.62, frame: TEAL, tall: 19 }), right: () => shopfront(48, 24, { x: 7, doorAt: 0.2, frame: TEAL, tall: 19 }) })
    + cube(-46, -42, 24, 46, 60, 22, CLAY, { left: () => ribbons(46, 22, { floor: 21, tone: GLASS.dark }), right: () => ribbons(60, 22, { floor: 21 }) }) + cube(2, -34, 24, 40, 60, 22, HARBOUR, { left: () => ribbons(40, 22, { floor: 21 }), right: () => ribbons(60, 22, { floor: 21 }) })
    + cube(-36, -36, 46, 48, 50, 22, GOLD, { left: () => ribbons(48, 22, { floor: 21 }), right: () => ribbons(50, 22, { floor: 21 }) }) + roof(2, -34, 46, 40, 60, HARBOUR, z => garden(16, -10, z, 20, 30)) + roof(-36, -36, 68, 48, 50, WHITE, z => vent(-30, -30, z))
    + big(-8, -8, 104, 1, dot(4, 3, 17, '#A97A12') + dot(0, 0, 17, GOLD) + dot(0, 0, 7.500, '#56627A') + shape('M-4 15H4V48H14V42H9V36H14V29H4Z', '#A97A12', 'transform="translate(3 2)"') + shape('M-4.500 14H4.500V28H14V34H9.500V39H14V46H-4.500Z', GOLD) + shape('M-13 -5A14 14 0 0 1 3 -13', 'none', `stroke="${WHITE}" stroke-width="3" stroke-linecap="round" opacity=".8"`))
    + cube(-44, 11, 71, 58, 4, 13, TEAL, { left: () => board(1, 1, 56, 11, LOCATIONS.housing.sign, 7, TEAL) }) + lampPost(44, 44) + pit(-46, 42, 0.55, 1) + bench(-16, 42),

  // Brick college around a glass drum that wears a graduation cap.
  campus: () => shadow(-52, -36, 104, 48, 56) + cube(-52, -36, 0, 104, 46, 44, CLAY, { left: () => ribbons(30, 42, { floor: 14, tone: GLASS.dark, margin: 5 }) + `<g transform="translate(74 0)">${ribbons(30, 42, { floor: 14, tone: GLASS.dark, margin: 5 })}</g>`, right: () => ribbons(46, 42, { floor: 14, margin: 5 }) })
    + roof(-52, -36, 44, 104, 46, LIME, z => solar(-46, -30, z, 3) + solar(18, -30, z, 2)) + cylinder(0, 6, 0, 25, 58, GLASS.cool, '#DCEBF0') + (() => { const [cx, cy] = P(0, 6); const rings = [12, 24, 36, 48].map(z => `M${cx - 34.2} ${cy - z}A34.200 17.200 0 0 0 ${cx + 34.2} ${cy - z}`); const low = d => Math.sqrt(1 - (d / 35.2) ** 2) * 17.7; [[-28, -17, 24], [-17, -6, 36], [6, 17, 36], [17, 28, 24]].forEach(([a, b, z]) => lamp(shape(`M${cx + a + 1} ${cy - z + low(a) - 1.5}L${cx + b - 1} ${cy - z + low(b) - 1.5}V${cy - z - 10.5 + low(b)}L${cx + a + 1} ${cy - z - 10.5 + low(a)}Z`, '#F9B846'))); return strokes(rings, 2, WHITE, 0.75) + strokes([-28, -17, -6, 6, 17, 28].map(dx => `M${cx + dx} ${cy - 58 + Math.sqrt(1 - (dx / 35.2) ** 2) * 17.7}V${cy + Math.sqrt(1 - (dx / 35.2) ** 2) * 17.7}`), 1, WHITE, 0.5) + lamp(rect(cx - 5.5, cy + 2, 11, 15.5, '#D9973A')) + rect(cx - 7, cy + 0.5, 14, 17, INK) + rect(cx - 5.5, cy + 2, 11, 15.5, '#DDF0F5') + rect(cx - 0.6, cy + 2, 1.2, 15.5, INK) + board(cx - 17, cy - 12, 34, 11, LOCATIONS.campus.sign, 8.5, NAVY, GOLD); })()
    + cylinder(0, 6, 60, 13, 9, NAVY) + quad([[-24, -18, 73], [24, -18, 73], [24, 30, 73], [-24, 30, 73]], sunny(NAVY)) + quad([[-24, 30, 73], [24, 30, 73], [24, 30, 70], [-24, 30, 70]], NAVY) + quad([[24, 30, 73], [24, -18, 73], [24, -18, 70], [24, 30, 70]], recess(NAVY)) + dot(...P(0, 6, 73), 2.6, GOLD) + line(`M${P(0, 6, 73).join(' ')}L${P(20, 8, 72).join(' ')}V${P(20, 8, 72)[1] + 15}`, 1.8, GOLD) + dot(P(20, 8, 72)[0], P(20, 8, 72)[1] + 17, 2.8, GOLD)
    + slab(-10, 32, 20, 24) + tree(-40, 40, 0.75) + tree(52, 24, 0.7, 3) + standing(22, 50, 'paige', 26) + bench(-34, 22),

  // Old stone front, new glass tower, a coin the size of a car and a live stock ticker.
  bank: () => shadow(-46, -44, 92, 70, 96) + cube(-30, -46, 0, 56, 40, 100, HARBOUR, { left: () => curtain(56, 100, { tone: GLASS.deep }), right: () => curtain(40, 100, { tone: '#477A9E' }) }) + roof(-30, -46, 100, 56, 40, NAVY, z => vent(-22, -38, z) + vent(4, -30, z, 14, 12, 9))
    + slab(-50, -6, 100, 50, '#C8CDD3') + cube(-46, -6, 0, 92, 40, 5, '#E3E6EA') + cube(-40, -4, 5, 80, 26, 34, LIME, { left: () => lamp(rect(31, 10, 8.500, 24, '#FBBE58') + rect(40.500, 10, 8.500, 24, '#FBBE58')) + rect(29, 8, 22, 26, INK) + rect(31, 10, 8.500, 24, '#BFDFEA') + rect(40.500, 10, 8.500, 24, '#BFDFEA') })
    + [-38, -22, 14, 30].map(x => cube(x, 23, 5, 7, 7, 34, '#F8F3E8')).join('') + cube(-46, -8, 39, 92, 42, 9, '#F8F3E8', { left: () => lamp(words(46, 7.200, LOCATIONS.bank.sign, 7, '#C9B98F')) + words(46, 7.200, LOCATIONS.bank.sign, 7, NAVY) }) + cube(-44, 14, 48, 88, 6, 11, INK, { left: () => { const s = rect(1.5, 1.5, 85, 8, '#0D182C') + words(5, 8, 'COIN', 6.500, GOLD, 'start') + words(24, 8, '▲4', 6.500, '#6FE3A1', 'start') + words(39, 8, 'GOOS', 6.500, GOLD, 'start') + words(62, 8, '▼2', 6.500, '#FF8F80', 'start'); lamp(s); return s; } })
    + big(0, 18, 78, 0.95, dot(5, 3, 21, '#A97A12') + dot(0, 0, 21, GOLD) + `<circle r="16" fill="none" stroke="#E0A21F" stroke-width="2.500"/>` + words(0, 8.500, '$', 24, '#8A5A00') + shape('M-16 -6A17 17 0 0 1 2 -17', 'none', `stroke="${WHITE}" stroke-width="3" stroke-linecap="round" opacity=".8"`)) + lampPost(48, 46) + bush(-50, 44),

  // Teal office with a huge megaphone that shouts about jobs.
  jobs: () => shadow(-44, -38, 88, 58, 50) + cube(-44, -38, 0, 88, 58, 46, TEAL, { left: () => ribbons(88, 20, { floor: 20, tone: '#24565A', margin: 5 }) + shopfront(76, 46, { x: 6, doorAt: 0.75, frame: '#1E5C58' }), right: () => ribbons(58, 44, { floor: 21, tone: '#1D4A52' }) })
    + roof(-44, -38, 46, 88, 58, '#EDF1F2', z => solar(-38, -32, z, 2) + vent(24, 0, z, 10, 9, 6))
    + cube(-40, 4, 50, 3, 3, 9, SLATE) + cube(30, 4, 50, 3, 3, 9, SLATE) + cube(-44, 3, 56, 84, 5, 22, WHITE, { left: () => board(1.5, 1.5, 81, 19, LOCATIONS.jobs.sign, 12, WHITE, TEAL) })
    + big(14, -10, 92, 1.05, shape('M-8 -7L22 -24V22L-8 9Z', CORAL) + shape('M-8 1L22 4V22L-8 9Z', INK, 'opacity=".16"') + `<ellipse cx="22" cy="-1" rx="7" ry="23" fill="#F4B7A9"/><ellipse cx="23" cy="-1" rx="4" ry="15" fill="#8E2C22"/>` + rect(-20, -8, 13, 18, WHITE, 3) + shape('M-15 10h8l3 14h-9z', SLATE) + line('M36 -14L45 -20M38 0H49M36 13L45 19', 3.4, GOLD))
    + standing(-34, 46, 'office', 27) + standing(-20, 47, 'kam', 27) + standing(-6, 48, 'bill', 27) + pit(46, 40, 0.55, 1),

  // A white boutique with arches and a coat hanger you can see from space.
  clothes: () => shadow(-42, -38, 84, 62, 58) + cube(-42, -38, 0, 84, 62, 54, '#F3E9EC', { left: () => [[7, 26], [51, 26]].map(([x, w], i) => { const arch = `M${x} 54V32A${w / 2} ${w / 2} 0 0 1 ${x + w} 32V54Z`; lamp(shape(arch, '#FBBE58') + shape(`M${x + 8} 53l1.500-15 3.500-3h3l3.500 3 1.500 15z`, '#000') + dot(x + 14.5, 31, 2.8, '#000')); return shape(arch, '#F0B9CE') + shape(`M${x + 8} 53l1.500-15 3.500-3h3l3.500 3 1.500 15z`, i ? NAVY : PLUM) + dot(x + 14.5, 31, 2.8, '#5A3A28'); }).join('') + rect(36, 26, 12, 28, PLUM) + rect(37.5, 28, 9, 26, '#F7DCE6') + rect(6, 8, 72, 3, '#E2C3CF'), right: () => [[8, 20], [34, 20]].map(([x, w]) => { const arch = `M${x} 50V28A${w / 2} ${w / 2} 0 0 1 ${x + w} 28V50Z`; lamp(shape(arch, '#FBBE58')); return shape(arch, '#CF92AC'); }).join('') })
    + roof(-42, -38, 54, 84, 62, PLUM, z => vent(20, -32, z) + garden(-34, -32, z, 30, 16))
    + cube(-22, 8, 58, 2.5, 2.5, 34, '#A97A12') + cube(20, 8, 58, 2.5, 2.5, 34, '#A97A12') + big(0, 8, 108, 1.15, line('M0 -6C0 -14 11 -13 9 -21C7 -28 -4 -26 -4 -19', 4.4, '#A97A12', 'transform="translate(2 2)"') + line('M0 -6L-34 15H34Z', 5.500, '#A97A12', 'transform="translate(2 2)"') + line('M0 -6C0 -14 11 -13 9 -21C7 -28 -4 -26 -4 -19', 4.4, GOLD) + line('M0 -6L-34 15H34Z', 5.5, GOLD))
    + cube(-38, 18, 58, 76, 5, 20, PLUM, { left: () => board(1.5, 1.5, 73, 17, LOCATIONS.clothes.sign, 12.5, PLUM) })
    + bush(-46, 46, 0.9, '#C77FA0') + bush(47, 40, 0.9, '#C77FA0') + lampPost(48, 20),

  // Two glass towers and a company that makes nothing in particular.
  office: () => shadow(-48, -48, 92, 80, 118) + cube(-12, -48, 0, 46, 44, 146, HARBOUR, { left: () => curtain(46, 146, { tone: GLASS.deep, floor: 12 }), right: () => curtain(44, 146, { tone: '#3E7299', floor: 12 }) }) + cube(-6, -42, 146, 34, 32, 12, '#EDF1F4', { left: () => curtain(34, 12, { tone: GLASS.cool }), right: () => curtain(32, 12, { tone: GLASS.deep }) })
    + line(`M${P(11, -26, 158).join(' ')}V${P(11, -26, 186)[1]}`, 2.4, SLATE) + lamp(dot(...P(11, -26, 186), 9, 'url(#lamp)') + dot(...P(11, -26, 186), 3.5, CORAL)) + dot(...P(11, -26, 186), 2.8, CORAL)
    + cube(-48, -32, 0, 34, 52, 88, SLATE, { left: () => ribbons(34, 88, { floor: 14.6, tone: GLASS.cool }), right: () => ribbons(52, 88, { floor: 14.6, tone: GLASS.deep }) }) + roof(-48, -32, 88, 34, 52, '#DDE3E9', z => garden(-44, -28, z, 26, 22) + vent(-34, 2, z))
    + cube(-14, -4, 0, 58, 40, 30, '#F1F4F6', { left: () => shopfront(50, 30, { x: 4, tall: 24, frame: NAVY }), right: () => shopfront(32, 30, { x: 4, tall: 24, frame: NAVY, doorAt: 0.3 }) }) + roof(-14, -4, 30, 58, 40, NAVY) + cube(-8, 20, 34, 46, 4, 14, NAVY, { left: () => board(1, 1, 44, 12, LOCATIONS.office.sign, 7.5, NAVY) }) + pit(-38, 42, 0.6) + pit(50, 46, 0.5) + bench(0, 46),

  // Dark showroom with a green light strip and a giant bike on the roof.
  rides: () => shadow(-46, -40, 88, 60, 42) + cube(-46, -40, 0, 88, 60, 38, SLATE, { left: () => shopfront(78, 38, { x: 5, tall: 25, doorAt: 0.5 }) + rect(0, 5, 88, 3, '#3DDC97'), right: () => shopfront(48, 38, { x: 6, tall: 25, doorAt: 0.75 }) + rect(0, 5, 60, 3, '#2FAF78') }) + decal(onLeft(-46, 20, 38), () => lamp(rect(0, 5, 88, 3, '#7BF5BE')))
    + roof(-46, -40, 38, 88, 60, '#39465C', z => solar(-38, -34, z, 4)) + ''
    + big(0, -4, 62, 1.35, `<g fill="none" stroke="#0D182C" stroke-width="5"><circle cx="-24" cy="-15" r="16"/><circle cx="28" cy="-15" r="16"/></g><g fill="none" stroke="${WHITE}" stroke-width="1.600" opacity=".8"><path d="M-24 -29V-1M-38 -15H-10M-34 -25L-14 -5M-14 -25L-34 -5M28 -29V-1M14 -15H42M18 -25L38 -5M38 -25L18 -5"/></g>` + line('M-24 -15L-8 -41H18L3 -15H-24M15 -50L28 -15M-11 -48L3 -15', 5.4, '#3DDC97') + rect(-6, -37, 16, 8, INK, 3) + line('M-18 -49H-4M10 -54L23 -50', 5, INK)) + cube(-40, 10, 42, 76, 5, 17, INK, { left: () => board(1, 1, 74, 15, LOCATIONS.rides.sign, 9.5, INK, '#3DDC97') })
    + [[-40, 38], [-22, 40]].map(([x, y]) => cube(x, y, 0, 5, 4, 15, WHITE, { left: () => rect(1, 2, 3, 4, '#3DDC97') })).join('') + big(18, 42, 0, 0.5, RIDE_ART.motorcycle()) + pit(48, 30, 0.5),

  // A sweeping roof, lanes of blue water and people who are having a better day than you.
  rec: () => shadow(-50, -46, 62, 86, 50) + cube(-50, -46, 0, 58, 86, 28, '#EFE9DC', { left: () => shopfront(50, 28, { x: 4, tall: 22, frame: TEAL }), right: () => ribbons(86, 28, { floor: 26, tone: GLASS.teal, margin: 6 }) })
    + `<g>${Array.from({ length: 8 }, (_, i) => { const a = i * 8, h = t => 30 * Math.sin(Math.PI * Math.min(1, t / 64)) + 6 * (1 - t / 64); return quad([[-53 + a, -50, 28 + h(a)], [-45 + a, -50, 28 + h(a + 8)], [-45 + a, 44, 28 + h(a + 8)], [-53 + a, 44, 28 + h(a)]], tint(TEAL, 0.42 - i * 0.075)); }).join('')}${shape(`M${P(-53, 43, 28).join(' ')}${Array.from({ length: 9 }, (_, i) => `L${P(-53 + i * 8, 43, 28 + 30 * Math.sin(Math.PI * i / 8) + 6 * (1 - i / 8)).join(' ')}`).join('')}Z`, '#CFE6E4')}</g>` + decal(onLeft(-53, 44, 53), () => board(7, 7, 50, 13, LOCATIONS.rec.sign, 8, TEAL))
    + slab(13, -46, 43, 80, '#EDE7DB') + quad([[18, -41, 0], [51, -41, 0], [51, 28, 0], [18, 28, 0]], '#2C7FA8') + quad([[18, -38, -2], [51, -38, -2], [51, 28, 0], [18, 28, 0]], 'url(#water)') + [26, 34.5, 43].map(x => line(`M${P(x, -39).join(' ')}L${P(x, 26).join(' ')}`, 1.5, WHITE, 'stroke-dasharray="5 4"')).join('')
    + dot(...P(30, -8, 2), 3.4, '#8E5B3D') + dot(...P(47, 12, 2), 3.4, '#F6CBA5') + `<ellipse cx="${P(47, 12)[0]}" cy="${P(47, 12)[1]}" rx="7.500" ry="3.800" fill="none" stroke="${CORAL}" stroke-width="2.800"/>` + parasol(34, 44, CORAL) + pit(-44, 50, 0.5) + big(-8, 54, 0, 0.8, `<ellipse cx="3" cy="0" rx="11" ry="4" fill="${SHADE}" opacity=".3"/>` + dot(0, -10, 10, APRICOT) + line('M-10 -10H10M0 -20V0M-7 -17Q0 -10 -7 -3M7 -17Q0 -10 7 -3', 1.3, '#8A4B1E')),

  // Your walk-up: brick, balconies, washing on the roof and one very cheerful door.
  home: () => shadow(-44, -44, 66, 74, 92) + cube(-44, -44, 0, 62, 74, 90, CLAY, { left: () => [0, 1, 2, 3].map(r => [6, 38].map((x, c) => pane(x, 8 + r * 19, 17, 11, litUp(r * 2 + c, 0.6), '#F3E6D6')).join('')).join('') + rect(22, 62, 19, 28, '#F3E6D6') + rect(24, 64, 15, 26, GOLD) + rect(27, 67, 9, 8, '#BFDFEA') + dot(36, 79, 1.2, INK), right: () => [0, 1, 2, 3].map(r => [6, 29, 52].map((x, c) => pane(x, 8 + r * 19, 15, 11, litUp(r * 3 + c + 5, 0.5), '#D9C6B8')).join('')).join('') })
    + [46, 65].map(z => cube(-40, 30, z, 24, 8, 2, '#F3E6D6') + quad([[-40, 38, z + 9], [-16, 38, z + 9], [-16, 38, z + 2], [-40, 38, z + 2]], '#CFE6F0', 'opacity=".7"') + line(`M${P(-40, 38, z + 9).join(' ')}L${P(-16, 38, z + 9).join(' ')}L${P(-16, 30, z + 9).join(' ')}`, 1.3, WHITE) + (z === 46 ? bush(-34, 34, 0.001) + dot(...P(-34, 35, z + 6), 3.2, '#6FA35C') + dot(...P(-29, 35, z + 6), 2.6, '#5C9160') : z === 27 ? dot(...P(-24, 35, z + 5), 3, CORAL) : '')).join('')
    + roof(-44, -44, 90, 62, 74, '#EFE3D3', z => cube(-38, -38, z, 20, 20, 13, '#8E4436', { left: () => door(6, 13, 7, 10, INK) }) + solar(-10, -38, z, 2, 11)) + line(`M${P(-34, 22, 93).join(' ')}V${P(-34, 22, 112)[1]}M${P(10, -4, 93).join(' ')}V${P(10, -4, 112)[1]}M${P(-34, 22, 111).join(' ')}L${P(10, -4, 111).join(' ')}`, 1.6, '#F4F7FC') + [[-28, 18.5, CORAL], [-18, 12.6, WHITE], [-8, 6.7, SKY], [1, 1.4, GOLD]].map(([x, y, c]) => quad([[x, y, 110.5], [x + 6, y - 3.5, 110.5], [x + 6, y - 3.5, 99], [x, y, 99]], c)).join('')
    + cube(20, -44, 0, 32, 40, 26, '#EFE9DC', { left: () => shopfront(26, 26, { x: 3, tall: 18, frame: SLATE }), right: () => ribbons(40, 24, { floor: 22 }) }) + roof(20, -44, 26, 32, 40, SLATE, z => garden(24, -38, z, 22, 26)) + cube(24, 28, 0, 9, 8, 13, NAVY, { left: () => rect(1.500, 3, 6, 1.6, WHITE) }) + pit(-46, 48, 0.6) + pit(48, 16, 0.6, 1) + lampPost(46, 44),

  // The big blue box, with panels on top and half the city parked outside.
  walmart: () => shadow(-52, -52, 104, 62, 42) + cube(-52, -52, 0, 104, 62, 36, HARBOUR, { left: () => rect(0, 20, 104, 16, '#EDF1F4') + shopfront(24, 36, { x: 4, tall: 13, doorAt: -1 }) + shopfront(24, 36, { x: 76, tall: 13, doorAt: -1 }), right: () => rect(0, 20, 62, 16, '#C9D2DA') }) + roof(-52, -52, 36, 104, 62, '#EDF1F4', z => solar(-46, -46, z, 2) + solar(16, -46, z, 2) + vent(26, -24, z, 14, 12, 8))
    + cube(-28, 2, 0, 56, 16, 50, '#2F68A0', { left: () => board(2, 3, 52, 17, LOCATIONS.walmart.sign, 8.8, '#2F68A0') + shopfront(38, 50, { x: 9, tall: 24, frame: WHITE }) }) + big(0, -4, 60, 0.95, [0, 60, 120, 180, 240, 300].map(d => `<rect x="-2.500" y="-17" width="5" height="10" rx="2.500" fill="${GOLD}" transform="rotate(${d})"/>`).join(''))
    + decal(onTop(-54, 24, 0), () => rect(0, 0, 108, 30, '#6B7482') + strokes([4, 23, 42, 61, 80, 99].map(x => `M${x} 2V27`), 1.6, WHITE, 0.9)) + car(-46, 27, CORAL, 'y') + car(-8, 27, '#EDF1F4', 'y') + car(30, 27, TEAL, 'y'),

  // Two old brick backs, one bin, one cat and a sign that says nothing useful.
  alley: () => shadow(-52, -50, 44, 96, 58) + cube(-52, -50, 0, 38, 92, 58, '#6E4A4C', { left: () => [8, 27].map((y, i) => pane(6, y, 10, 11, i > 0, '#8F6A66')).join('') + pane(22, 8, 10, 11, false, '#8F6A66') + rect(20, 34, 13, 24, '#3B2C36') + dot(30, 47, 1, GOLD), right: () => [10, 32, 54, 74].map((x, i) => pane(x, 10, 11, 12, i === 2, '#7A5656')).join('') + strokes([26, 27].map(y => `M0 ${y}H92`), 1, '#3B2C36', 0.5) }) + roof(-52, -50, 58, 38, 92, '#8F6A66', z => cylinder(-34, -20, z, 9, 14, WOOD) + vent(-46, 14, z))
    + quad([[-12, -50, 0.3], [14, -50, 0.3], [14, 54, 0.3], [-12, 54, 0.3]], '#59606D') + shape(`M${P(-6, 10).join(' ')}q10 -5 18 1t-4 9q-14 4 -14 -10Z`, '#7F93A8', 'opacity=".7"')
    + cube(-11, 0, 0, 22, 12, 14, LEAF, { left: () => rect(0, 0, 22, 3, '#2C6E40') + rect(3, 6, 16, 1.500, '#2C6E40') }) + cube(-8, 3, 14, 9, 7, 6, '#D9A86C') + dot(...P(7, 6, 17), 4.5, '#3A3F4D')
    + shadow(16, -50, 40, 46, 46) + cube(16, -50, 0, 38, 46, 46, SLATE, { left: () => rect(6, 20, 26, 26, '#39465C') + Array.from({ length: 6 }, (_, i) => rect(7, 21.500 + i * 4, 24, 2.6, '#8C99AB')).join('') + shape('M9 15q5 -9 11 -2t10 -3', 'none', 'stroke="#EF8FB0" stroke-width="2.6" stroke-linecap="round"'), right: () => ribbons(46, 44, { floor: 21, tone: GLASS.dark, lit: 0.2 }) }) + roof(16, -50, 46, 38, 46, '#8C99AB', z => vent(24, -40, z) + vent(30, -20, z))
    + decal(onRight(-14, 40, 50), () => { const s = rect(4, 0, 30, 17, '#241A33', 2) + `<rect x="6" y="2" width="26" height="13" rx="2" fill="none" stroke="#FF6FA3" stroke-width="1.600"/>` + words(19, 12.500, 'PSST', 9, '#7BF5BE'); lamp(s + dot(19, 8, 26, 'url(#lamp)')); return s; })
    + `<g transform="translate(${P(24, 28).join(' ')}) scale(1.15)"><ellipse cx="2" cy="0" rx="10" ry="3.500" fill="${SHADE}" opacity=".35"/>${shape('M-7 0C-8 -8 -4 -12 0 -12L-1 -19L3 -16H7L10 -19V-11C10 -8 8 -7 7 -6L8 0Z', '#1C2233')}${dot(2.500, -13, 1.300, '#C9F26B')}${dot(7, -13, 1.300, '#C9F26B')}${line('M-7 -1C-15 -2 -13 -11 -9 -12', 2.200, '#1C2233')}</g>` + standing(-4, 44, 'alley', 27) + cylinder(12, 48, 0, 5, 11, '#8C99AB', '#6B7482') + lampPost(50, 26),

  // A crooked hut in the trees. In most games nobody ever answers the door.
  shack: () => slab(-56, -56, 112, 112, LAWN) + tree(-36, -36, 0.95, 2) + tree(4, -44, 1, 2) + tree(40, -30, 0.9, 2) + tree(-44, 8, 0.85) + shadow(-20, -20, 38, 34, 34) + cube(-20, -20, 0, 38, 34, 30, '#7A5A44', { left: () => strokes([5, 11, 17, 23, 29, 35].map(x => `M${x} 0V30`), 1, '#4A3428', 0.7) + rect(14, 9, 11, 21, '#33251F') + dot(23, 20, 0.9, GOLD) + lamp(dot(6.5, 12, 3.6, '#B07BFF')) + dot(6.5, 12, 3.6, '#8E63C7') + line('M3 12H10M6.500 8.500V15.500', 0.8, '#33251F') + rect(28, 6, 8, 9, '#D9C7A3', 0, 'transform="rotate(9 32 10)"') + words(32, 13.500, '?', 8, '#5A2F6B'), right: () => strokes([6, 13, 20, 27].map(x => `M${x} 0V30`), 1, '#33251F', 0.7) + rect(11, 8, 12, 10, '#4A3428') + lamp(rect(12, 9, 10, 8, '#B07BFF')) + rect(12, 9, 10, 8, '#8E63C7') })
    + quad([[-25, 18, 27], [24, 20, 27], [2, 20, 50], [-3, 18, 50]], '#5B6B52') + quad([[24, 20, 27], [24, -26, 29], [0, -26, 52], [2, 20, 50]], '#3E4B3A') + cube(8, -10, 38, 6, 6, 16, '#8C99AB') + line('M-2 -62c-7-7 5-10-1-19c-5-7 4-9 1-15', 3, '#B9A4DA', 'opacity=".8"') + cylinder(-34, 30, 0, 4, 5, '#8C99AB', '#8E63C7') + bush(34, 26, 0.8) + tree(44, 40, 0.8) + [[24, 40], [29, 44], [20, 45]].map(([x, y]) => { const [cx, cy] = P(x, y); return rect(cx - 0.8, cy - 4, 1.6, 4, '#F4EBDC') + shape(`M${cx - 4} ${cy - 3.500}Q${cx} ${cy - 10} ${cx + 4} ${cy - 3.500}Z`, CORAL); }).join(''),

  // Red café, patio parasols and a cup with its own weather.
  tims: () => shadow(-44, -38, 80, 54, 58) + cube(-44, -38, 0, 80, 54, 32, '#F0E2CB', { left: () => shopfront(70, 32, { x: 5, tall: 23, doorAt: 0.55, frame: '#7A2A22' }), right: () => shopfront(42, 32, { x: 6, tall: 23, doorAt: -1, frame: '#7A2A22' }) })
    + cube(-47, -41, 32, 86, 60, 15, '#B8352F', { left: () => board(6, 1, 74, 13, LOCATIONS.tims.sign, 11.5, '#B8352F') }) + quad([[-43, -37, 47.2], [35, -37, 47.2], [35, 15, 47.2], [-43, 15, 47.2]], '#8E2A2E', 'opacity=".6"') + vent(-38, -32, 47) + solar(14, -32, 47, 1)
    + cylinder(-2, -10, 47, 13, 42, WHITE, '#8A3B2E', 17) + (() => { const [cx, cy] = P(-2, -10), at = (r, z) => [r * 1.41, r * 0.707, cy - z], [a1, b1, y1] = at(14.6, 59), [a2, b2, y2] = at(16.1, 75); const d = `M${num(cx - a2)} ${num(y2)}A${num(a2)} ${num(b2)} 0 0 0 ${num(cx + a2)} ${num(y2)}L${num(cx + a1)} ${num(y1)}A${num(a1)} ${num(b1)} 0 0 1 ${num(cx - a1)} ${num(y1)}Z`; return shape(d, '#B8352F') + shape(d, 'url(#round)') + dot(cx, cy - 58, 6, WHITE) + shape('M0 3C-5 -1 -4 -5 -1.500 -5C-.5 -5 0 -4 0 -3C0 -4 .5 -5 1.500 -5C4 -5 5 -1 0 3Z', '#B8352F', `transform="translate(${cx} ${cy - 57})"`); })() + cylinder(-2, -10, 89, 18, 5, '#7A2A22') + cylinder(-2, -10, 94, 14, 3, '#7A2A22')
    + line('M-14 -109c-6-7 5-9 0-17M-2 -111c-6-7 5-9 0-17', 3.2, WHITE, 'opacity=".8"') + parasol(-34, 38, CORAL) + parasol(4, 42, CORAL) + standing(-16, 50, 'bill', 26) + pit(48, -8, 0.55, 3) + pit(48, 34, 0.5),

  // A warehouse of nearly perfect goods, a price tag and an open box on the roof.
  outlet: () => shadow(-46, -42, 90, 62, 46) + cube(-46, -42, 0, 90, 62, 42, GOLD, { left: () => strokes(Array.from({ length: 21 }, (_, i) => `M${4 + i * 4} 0V42`), 0.9, '#C88F1C', 0.6) + rect(6, 14, 26, 28, INK) + Array.from({ length: 5 }, (_, i) => rect(7.5, 15.5 + i * 3.4, 23, 2.4, '#8C99AB')).join('') + rect(7.5, 32, 23, 10, '#C98A4F') + rect(10, 34, 7, 8, '#E2B07A') + shopfront(42, 42, { x: 40, tall: 24, doorAt: 0.3 }), right: () => strokes(Array.from({ length: 14 }, (_, i) => `M${4 + i * 4} 0V42`), 0.9, '#9A6A10', 0.5) + rect(8, 14, 46, 9, INK) + decal('translate(8 12.5)', () => ribbons(46, 12, { floor: 12, margin: 1 })) })
    + roof(-46, -42, 42, 90, 62, '#EDE7DB', z => vent(20, -36, z, 14, 12, 8)) + quad([[-36, -34, 66], [-6, -34, 66], [-6, -42, 74], [-36, -42, 74]], '#C08F55') + cube(-36, -34, 46, 30, 26, 20, '#D9A86C', { left: () => rect(12.5, 0, 5, 20, '#EBCB98') + words(15, 14, 'OOPS', 6.500, '#7A5230') }) + quad([[-34, -32, 66.2], [-8, -32, 66.2], [-8, -10, 66.2], [-34, -10, 66.2]], '#6B4A2A') + quad([[-36, -8, 66], [-6, -8, 66], [-6, -1, 60], [-36, -1, 60]], '#EBC48F') + quad([[-6, -8, 66], [-6, -34, 66], [1, -34, 60], [1, -8, 60]], '#C99A5E') + `<g transform="translate(${P(-42, 14, 72).join(' ')})">${decalSkew(() => rect(0, 0, 80, 22, CORAL, 2) + words(38, 16, LOCATIONS.outlet.sign, 14, WHITE))}</g>`
    + big(40, -6, 74, 0.95, `<g transform="rotate(12)">${shape('M-15 -16L0 -28L15 -16V26H-15Z', '#8E2C22', 'transform="translate(3 2)"')}${shape('M-15 -16L0 -28L15 -16V26H-15Z', WHITE)}${dot(0, -17, 3.4, CORAL)}${words(0, 6, '15%', 14, CORAL)}${words(0, 19, 'OFF', 11, INK)}</g>`) + cube(-48, 32, 0, 14, 13, 12, '#D9A86C', { left: () => rect(5, 0, 4, 12, '#EBCB98') }) + cube(-32, 36, 0, 11, 11, 9, '#C98F55', { left: () => rect(4, 0, 3, 9, '#EBCB98') }) + lampPost(46, 44),

  // A clean glass cube with a lightning bolt that hums a little.
  tech: () => shadow(-44, -42, 86, 62, 56) + cube(-44, -42, 0, 86, 62, 50, '#E9EEF2', { left: () => curtain(86, 50, { tone: GLASS.cool, floor: 25, bay: 14, lit: 1 }) + lamp(rect(39, 26, 12, 24, '#000') + rect(40.5, 27.5, 9, 22.5, '#D9973A')) + rect(39, 26, 12, 24, INK) + rect(40.5, 27.5, 9, 22.5, '#E4F3F7') + [[6, 34, 16, 11], [60, 32, 18, 12]].map(([x, y, w, h], i) => lamp(rect(x + w / 2 - 1, y + h, 2, 4, '#000') + rect(x, y, w, h, '#000', 1) + rect(x + 1.2, y + 1.2, w - 2.4, h - 2.4, i ? CORAL : '#3DDC97')) + rect(x, y, w, h, INK, 1) + rect(x + 1.2, y + 1.2, w - 2.4, h - 2.4, i ? CORAL : '#3DDC97') + rect(x + w / 2 - 1, y + h, 2, 4, INK)).join(''), right: () => curtain(62, 50, { tone: GLASS.deep, floor: 25, bay: 12, lit: 1 }) })
    + roof(-44, -42, 50, 86, 62, NAVY, z => solar(-38, -36, z, 5, 13)) + cube(-40, 12, 54, 46, 5, 19, NAVY, { left: () => board(1, 1, 44, 17, LOCATIONS.tech.sign, 8.4, NAVY) })
    + big(28, 8, 88, 1.05, shape(BOLT, '#A97A12', 'transform="translate(4 3)"') + shape(BOLT, GOLD) + shape('M8 -34L-14 2H-8L11 -31Z', WHITE, 'opacity=".45"')) + lamp(big(28, 8, 88, 1.05, dot(0, 0, 42, 'url(#lamp)') + shape(BOLT, GOLD), 0))
    + slab(-20, 24, 40, 32) + pit(-44, 42, 0.55) + pit(48, 40, 0.55, 1) + standing(30, 48, 'tech', 26),

  // A plum hotel tower, a gold marquee and a coin that never stops shining.
  casino: () => shadow(-48, -48, 96, 74, 100) + cube(-34, -48, 0, 60, 40, 104, PLUM, { left: () => curtain(60, 104, { tone: '#A8578F', floor: 13, bay: 10, lit: 0.6 }), right: () => curtain(40, 104, { tone: '#6A2C62', floor: 13, bay: 10, lit: 0.6 }) }) + roof(-34, -48, 104, 60, 40, GOLD)
    + cube(-48, -12, 0, 96, 38, 34, '#6A2C62', { left: () => [5, 23, 65, 83].map(x => pane(x, 9, 8, 25, true, GOLD)).join('') + lamp(rect(38, 9, 20, 25, '#C22F4B')) + rect(38, 9, 20, 25, '#C22F4B') + rect(47.300, 9, 1.4, 25, GOLD), right: () => [7, 22].map(x => pane(x, 9, 9, 25, true, GOLD)).join('') }) + roof(-48, -12, 34, 96, 38, GOLD)
    + cube(-46, 18, 38, 92, 6, 22, '#C22F4B', { left: () => board(3, 3, 86, 16, LOCATIONS.casino.sign, 11, '#3A1338', GOLD) }) + decal(onLeft(-46, 24, 60), () => Array.from({ length: 15 }, (_, i) => { const b = dot(4 + i * 6, 1.5, 1.3, '#FFF3C4') + dot(4 + i * 6, 20.5, 1.3, '#FFF3C4'); lamp(b); return b; }).join(''))
    + big(-4, -18, 138, 1.05, dot(5, 3, 25, '#A97A12') + dot(0, 0, 25, GOLD) + dot(0, 0, 20, '#FFDB70') + shape('M-13 5C-9 -3 -2 -4 4 -3C7 -9 11 -10 13 -7L17 -6L13 -4C13 2 9 8 1 8H-8Z', '#8A5A00') + shape('M-19 -7A20 20 0 0 1 2 -20', 'none', `stroke="${WHITE}" stroke-width="3" stroke-linecap="round" opacity=".85"`)) + lamp(big(-4, -18, 138, 1.05, dot(0, 0, 44, 'url(#lamp)') + dot(0, 0, 25, GOLD, 'opacity=".7"'), 0))
    + quad([[-12, 28, 0.2], [12, 28, 0.2], [12, 56, 0.2], [-12, 56, 0.2]], '#C22F4B') + cylinder(-38, 42, 0, 5, 6, GOLD) + tree(-38, 42, 0.5, 2) + cylinder(42, 40, 0, 5, 6, GOLD) + tree(42, 40, 0.5, 2),
};
// Skews a flat drawing onto a left-facing wall, for signs that hang a little crooked.
function decalSkew(draw) { const s = `<g transform="matrix(1 .43 0 1 0 0)">${draw()}</g>`; lamp(`<g transform="translate(${P(-42, 14, 72).join(' ')})">${s}</g>`); return s; }

// ---------- scenery: pale and low, so it never competes with the places ----------
const block = (x, y, w, d, h, c, deck) => shadow(x, y, w, d, h) + cube(x, y, 0, w, d, h, c, { left: () => ribbons(w, h - 2, { floor: 12, tone: GLASS.dull, lit: 0.22, glow: 0.75 }), right: () => ribbons(d, h - 2, { floor: 12, tone: '#8FA3B2', lit: 0.22, glow: 0.75 }) }) + roof(x, y, h, w, d, sunny(c), deck);
const FILLERS = {
  homes: () => [[-50, 26, PALE3], [-15, 34, PALE2], [20, 26, PALE]].map(([x, h, c], i) => block(x, -30, 30, 42, h, c, i === 1 ? z => garden(x + 5, -24, z, 20, 26) : z => vent(x + 6, -20, z, 9, 8, 6)) + quad([[x + 11, 12.2, 13], [x + 19, 12.2, 13], [x + 19, 12.2, 0], [x + 11, 12.2, 0]], [TEAL, CLAY, SLATE][i], 'opacity=".75"')).join('') + tree(-40, 38, 0.65) + tree(2, 42, 0.6, 1) + tree(42, 34, 0.65),
  lowrise: () => block(-48, -46, 48, 38, 38, PALE2, z => garden(-42, -40, z, 34, 26)) + block(8, -34, 40, 52, 26, PALE3, z => solar(12, -28, z, 2)) + tree(-36, 16, 0.75) + tree(-14, 34, 0.7, 1) + bench(14, 38) + tree(46, 44, 0.6),
  towers: () => block(-46, -46, 40, 40, 96, PALE2, z => vent(-38, -38, z, 12, 10, 8)) + block(4, -40, 42, 44, 62, PALE, z => garden(10, -34, z, 28, 28)) + block(-40, 10, 52, 30, 28, PALE3, z => solar(-34, 14, z, 2)) + tree(36, 32, 0.7),
  highrise: () => block(-30, -40, 48, 46, 128, '#B9C2CB', z => vent(-20, -30, z, 14, 12, 9)) + block(-46, 14, 82, 28, 22, PALE3, z => garden(-38, 18, z, 60, 18)),
  // Twin glass towers joined by a bridge in the sky
  sleek: () => shadow(-44, -44, 36, 38, 118) + cube(-44, -44, 0, 36, 38, 120, '#DCE6EC', { left: () => curtain(36, 120, { tone: '#A9C6D6', floor: 10, bay: 9, lit: 0.2 }), right: () => curtain(38, 120, { tone: '#86A9BD', floor: 10, bay: 9.500, lit: 0.2 }) }) + roof(-44, -44, 120, 36, 38, '#EEF3F6', z => garden(-38, -38, z, 24, 26))
    + cube(-10, -34, 66, 22, 16, 9, '#EEF3F6', { left: () => rect(0, 2, 22, 5, '#8FB4C8'), right: () => rect(0, 2, 16, 5, '#7497AB') }) + shadow(10, -40, 38, 40, 86) + cube(10, -40, 0, 38, 40, 88, '#DCE6EC', { left: () => curtain(38, 88, { tone: '#9DBFD1', floor: 10, bay: 9.500, lit: 0.2 }), right: () => curtain(40, 88, { tone: '#7FA3B8', floor: 10, bay: 10, lit: 0.2 }) }) + roof(10, -40, 88, 38, 40, '#EEF3F6', z => solar(14, -34, z, 2))
    + slab(-40, 14, 84, 34, '#EDE8DD') + tree(-28, 30, 0.6) + tree(6, 34, 0.55, 1) + tree(36, 28, 0.6) + bench(-14, 40),
  // A glass pavilion, a big screen and two small wind turbines
  pavilion: () => slab(-52, -52, 104, 104, '#E9E4D9') + cylinder(-8, -12, 0, 30, 20, '#A9C6D6', '#EEF3F6') + cylinder(-8, -12, 20, 34, 3, '#F4F7F9', '#DDE6EB') + cylinder(-8, -12, 23, 20, 3, '#8DB37A', '#8DB37A')
    + cube(20, 20, 0, 3, 3, 26, SLATE) + cube(42, 20, 0, 3, 3, 26, SLATE) + cube(14, 20, 24, 37, 4, 22, '#2B3548', { left: () => { const s = rect(2, 2, 33, 18, '#3E8FB0') + dot(9, 9, 4, '#FFD27A') + shape('M2 20L14 10L22 16L28 11L35 17V20Z', '#2F6B5E'); lamp(s); return s; } })
    + [[-42, 34], [-24, 44]].map(([x, y]) => { const [cx, cy] = P(x, y); return line(`M${cx} ${cy}V${cy - 46}`, 2, '#F4F7F9') + [90, 210, 330].map(deg => { const r = deg * Math.PI / 180; return line(`M${cx} ${cy - 46}L${num(cx + Math.cos(r) * 15)} ${num(cy - 46 + Math.sin(r) * 15)}`, 2, '#F4F7F9'); }).join('') + dot(cx, cy - 46, 2, GREY); }).join('') + tree(44, -34, 0.65) + tree(-46, 6, 0.55, 1),
  crane: () => slab(-50, -50, 100, 100, '#C9BFA9') + block(-40, -40, 56, 50, 40, PALE2) + [-30, -10, 8].map(x => line(`M${P(x, -36, 40).join(' ')}V${P(x, -36, 56)[1]}`, 2, SLATE)).join('') + (() => { const [cx, cy] = P(34, -14); return `<ellipse cx="${cx + 4}" cy="${cy}" rx="10" ry="4" fill="${SHADE}" opacity=".3"/>` + line(`M${cx - 4} ${cy}V${cy - 124}M${cx + 4} ${cy}V${cy - 124}${Array.from({ length: 12 }, (_, i) => `M${cx - 4} ${cy - i * 10}L${cx + 4} ${cy - i * 10 - 10}`).join('')}`, 1.700, '#D9A441') + line(`M${cx - 96} ${cy - 124}H${cx + 36}M${cx} ${cy - 142}L${cx - 86} ${cy - 124}M${cx} ${cy - 142}L${cx + 32} ${cy - 124}M${cx} ${cy - 124}V${cy - 142}`, 2, '#D9A441') + rect(cx + 24, cy - 124, 12, 10, SLATE, 1) + line(`M${cx - 66} ${cy - 124}V${cy - 84}`, 1, INK) + rect(cx - 74, cy - 84, 16, 6, '#C98F55', 1); })() + cube(-44, 26, 0, 20, 10, 7, '#C98F55') + cube(-14, 32, 0, 12, 12, 5, GREY),
  park: () => bench(8, 42) + [[-38, -34, 0.95, 0], [4, -42, 1, 2], [40, -30, 0.85, 1], [-12, -6, 0.9, 1], [-44, 14, 0.9, 2], [32, 12, 0.95, 0], [-8, 40, 0.8, 0], [44, 44, 0.8, 1]].map(t => tree(...t)).join(''),
  goose: () => quad([[-6, -56, 0], [6, -56, 0], [6, 56, 0], [-6, 56, 0]], '#E9DFC8') + quad([[-56, -6, 0], [56, -6, 0], [56, 6, 0], [-56, 6, 0]], '#E9DFC8') + tree(-34, -34, 1, 0) + tree(34, -32, 0.95, 1) + tree(-36, 32, 0.8, 1) + bench(18, 20) + `<g transform="translate(-4 10) scale(1.250)"><ellipse cx="6" cy="1" rx="18" ry="5" fill="${SHADE}" opacity=".25"/>${line('M-2 -6V0M6 -6V0', 2, APRICOT)}${shape('M-16 -14C-10 -24 4 -24 12 -16C12 -26 10 -38 17 -40C25 -41 27 -33 23 -31C25 -18 22 -4 6 -4C-4 -4 -12 -6 -16 -14Z', '#F4F7FC')}${shape('M-16 -14C-10 -22 0 -22 6 -14C0 -8 -8 -7 -16 -14Z', '#A08D78')}${shape('M11 -22C12 -32 11 -40 17 -40C25 -41 27 -33 23 -31L22 -18Q16 -16 11 -22Z', '#2B2B38')}${shape('M24 -37L33 -34L24 -32Z', APRICOT)}${shape('M15 -33q4 3 7 0l-1 5h-5z', WHITE)}${dot(20, -37, 1.2, WHITE)}</g>`,
  square: () => slab(-56, -56, 112, 112, '#E4DED1') + strokes(Array.from({ length: 6 }, (_, i) => `M${P(-56 + i * 22.4, -56).join(' ')}L${P(-56 + i * 22.4, 56).join(' ')}M${P(-56, -56 + i * 22.4).join(' ')}L${P(56, -56 + i * 22.4).join(' ')}`), 1, '#CFC8B9', 0.9) + cylinder(0, 0, 0, 30, 6, '#D5DADF', 'url(#water)') + cylinder(0, 0, 4, 7, 16, '#D5DADF') + cylinder(0, 0, 20, 15, 4, '#D5DADF', 'url(#water)') + line('M0 -26V-40M-2 -40c-9 0-12 6-13 14M2 -40c9 0 12 6 13 14', 2.6, '#CDEBF3') + pit(-44, 40, 0.6) + pit(44, -40, 0.6) + pit(-44, -44, 0.6) + pit(44, 44, 0.6) + bench(-8, 44),
  court: () => slab(-56, -56, 112, 112, '#BFCFB2') + quad([[-46, -40, 0], [46, -40, 0], [46, 40, 0], [-46, 40, 0]], '#6E9BB5') + line(`M${P(-42, -36).join(' ')}L${P(42, -36).join(' ')}L${P(42, 36).join(' ')}L${P(-42, 36).join(' ')}ZM${P(0, -36).join(' ')}L${P(0, 36).join(' ')}M${P(-14, -36).join(' ')}L${P(-14, 36).join(' ')}M${P(14, -36).join(' ')}L${P(14, 36).join(' ')}`, 1.6, WHITE) + quad([[0, -40, 12], [0, 40, 12], [0, 40, 1], [0, -40, 1]], WHITE, 'opacity=".55"') + line(`M${P(0, -40, 12).join(' ')}L${P(0, 40, 12).join(' ')}`, 2, WHITE) + standing(-28, 6, 'home', 27) + standing(26, -4, 'campus', 27) + dot(6, -30, 2.4, GOLD) + tree(-52, 50, 0.55) + tree(52, -50, 0.6, 2),
  pond: () => `<ellipse cx="2" cy="2" rx="88" ry="42" fill="#D9CFB4"/><ellipse cx="0" cy="0" rx="82" ry="38" fill="url(#water)"/>` + line('M-44 -8q6-4 12 0t12 0M10 14q6-4 12 0t12 0M24 -12q6-4 12 0t12 0M-30 18q6-4 12 0t12 0', 2, WHITE, 'opacity=".7"') + `<g><ellipse cx="4" cy="1" rx="22" ry="5" fill="${SHADE}" opacity=".2"/>${shape('M-20 -8H22L14 2H-12Z', '#F4F7FC')}${shape('M2 -12V-46L26 -14Z', WHITE)}${shape('M-2 -14V-38L-16 -14Z', '#DCE6EA')}${line('M0 -8V-48', 2, SLATE)}</g>` + tree(-52, 44, 0.7, 2) + tree(-50, -46, 0.7, 1) + bush(48, 48),
};
// Lots by column and row. Everything else gets a filler from the lists below: tall at the back, low at the front.
const LOT_FILL = { '0,2': 'homes', '2,2': 'court', '4,2': 'pavilion', '6,2': 'park', '1,3': 'goose', '3,3': 'square', '5,3': 'pond', '7,3': 'homes', '-1,1': 'towers', '-1,3': 'lowrise', '-1,5': 'park', '8,0': 'sleek', '8,2': 'homes', '8,4': 'crane', '3,-1': 'highrise', '1,-1': 'towers', '5,-1': 'crane', '7,-1': 'highrise' };
const LOTS_BEHIND = ['towers', 'highrise', 'sleek', 'towers'], LOTS_AHEAD = ['park', 'homes', 'lowrise', 'park', 'homes'];
const PARKS = ['park', 'goose', 'pond', 'court'];

// Zebra crossings where two streets meet, drawn as one shape.
function crossings() {
  const stripes = [];
  const stripe = (x, y, w, d) => stripes.push(`M${P(x, y).join(' ')}L${P(x + w, y).join(' ')}L${P(x + w, y + d).join(' ')}L${P(x, y + d).join(' ')}Z`);
  for (let k = -1; k < 8; k++) for (let m = -5; m < 5; m++) {
    const X = 300 + 160 * k, Y = 160 * m, [sx, sy] = P(X, Y);
    if (sx < -80 || sx > 1480 || sy < -60 || sy > 720) continue;
    for (let i = 0; i < 4; i++) { stripe(X + 17, Y - 12.5 + i * 7, 9, 3.6); stripe(X - 12.5 + i * 7, Y + 17, 3.6, 9); }
  }
  return `<path d="${stripes.join('')}" fill="#F4EFE4" opacity=".85"/>`;
}

// The back rows fade a little into the distance.
const haze = svg => svg.replace(/#[0-9a-f]{6}/gi, hex => { const far = [220, 230, 234]; return `#${far.map((f, i) => { const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16); return Math.round(c + (f - c) * 0.24).toString(16).padStart(2, '0'); }).join('')}`; });

// Draws the whole town as two flat pictures: the town by day, and the lights that come on at night.
function townArt() {
  insidePicture = true;
  const lots = [];
  for (let row = -4; row <= 9; row++) for (let col = -3; col <= 11; col++) if ((row + col) % 2 === 0) lots.push({ col, row, x: 140 + 160 * col, y: 150 + 80 * row });
  const placeAt = lot => Object.keys(LOCATIONS).find(id => LOCATIONS[id].x === lot.x && LOCATIONS[id].y === lot.y);
  const fillOf = l => LOT_FILL[`${l.col},${l.row}`] || (l.row < 0 ? LOTS_BEHIND : LOTS_AHEAD)[Math.abs(l.col * 3 + l.row * 5) % (l.row < 0 ? 4 : 5)];
  const ground = lots.map(l => {
    const id = placeAt(l), green = !id && PARKS.includes(fillOf(l));
    return `<g transform="translate(${l.x} ${l.y})">${quad([[-65, 65, 0], [65, 65, 0], [65, 65, -4], [-65, 65, -4]], '#B4AFA4')}${quad([[65, 65, 0], [65, -65, 0], [65, -65, -4], [65, 65, -4]], '#979387')}${quad([[-65, -65, 0], [65, -65, 0], [65, 65, 0], [-65, 65, 0]], '#EAE5DA')}${quad([[-57, -57, 0], [57, -57, 0], [57, 57, 0], [-57, 57, 0]], green ? LAWN : PAVING)}</g>`;
  }).join('');
  // Dashed centre lines and one green bike lane, one street each way.
  const street = (k, w, c, extra) => { const X = 300 + 160 * k, Y = 160 * k; return line(`M${P(X, -1200).join(' ')}L${P(X, 2200).join(' ')}M${P(-1200, Y).join(' ')}L${P(2400, Y).join(' ')}`, w, c, extra); };
  const roads = line(`M${P(-1200, -12).join(' ')}L${P(2400, -12).join(' ')}M${P(-1200, 308).join(' ')}L${P(2400, 308).join(' ')}`, 5, '#5E9C82', 'opacity=".9"') + Array.from({ length: 16 }, (_, k) => street(k - 5, 2, '#F4EFE4', 'stroke-dasharray="12 15" opacity=".75"')).join('') + crossings();
  let night = '';
  const drawLot = l => {
    const id = placeAt(l);
    lights = [];
    const art = id ? BUILDINGS[id]() : FILLERS[fillOf(l)]();
    night += `<g transform="translate(${l.x} ${l.y})">${lights.join('')}</g>`;
    lights = [];
    return `<g transform="translate(${l.x} ${l.y})">${l.row < 0 ? haze(art) : art}</g>`;
  };
  const city = lots.map(drawLot).join('');
  const day = `<rect x="${TOWN_ART.x}" y="${TOWN_ART.y}" width="${TOWN_ART.w}" height="${TOWN_ART.h}" fill="#5B6473"/>${roads}${ground}${city}`;
  insidePicture = false;
  return [day, night].map(art => `<svg xmlns="http://www.w3.org/2000/svg" width="${TOWN_ART.w}" height="${TOWN_ART.h}" viewBox="${TOWN_ART.x} ${TOWN_ART.y} ${TOWN_ART.w} ${TOWN_ART.h}"><style>.sign{font-family:Bahnschrift,'DIN Alternate','Arial Narrow',sans-serif;font-stretch:88%;font-weight:700}</style>${DEFS}${art}</svg>`);
}

// ---------- putting the town on the page ----------
// The town has thousands of shapes, so it is painted onto two canvases once instead of living on the page.
// Only the labels and the people on top of it ever move, which keeps the game smooth.
const VIEW = { x: 0, y: -22, w: 1400, h: 684 };           // what must always be visible
const TOWN_ART = { x: -760, y: -520, w: 2920, h: 1720 }; // what is drawn, so wide and tall windows are filled too
let townPictures = null;
function loadTown() {
  townPictures = townPictures || Promise.all(townArt().map(svg => new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => fail(new Error('Could not draw the town'));
    img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  })));
  return townPictures;
}

// Fills a box with the town at a given time of day, and paints it again whenever the box changes size.
// Returns a function that changes the time: dusk and night go from 0 to 1.
function showTown(box, top = '', dusk = 0, night = 0) {
  box.innerHTML = `<canvas></canvas>${top}`;
  box.firstChild.style.visibility = 'hidden'; // shown once there is something to see
  const canvas = box.firstChild, brush = canvas.getContext('2d', { alpha: false });
  let sheets = null, now = { dusk, night }, goal = now, timer = 0;
  const paint = () => {
    if (!sheets) return;
    const { width: w, height: h } = canvas;
    const wash = (colour, strength) => { if (strength <= 0) return; brush.globalAlpha = strength; brush.fillStyle = colour; brush.fillRect(0, 0, w, h); };
    brush.globalAlpha = 1;
    brush.globalCompositeOperation = 'source-over';
    brush.drawImage(sheets[0], 0, 0);
    brush.globalCompositeOperation = 'multiply';
    wash('#FFC08A', now.dusk * 0.62);
    wash('#33457F', now.night * 0.86);
    brush.globalCompositeOperation = 'screen'; // black in the lights picture stays see-through
    brush.globalAlpha = Math.max(now.night, now.dusk * 0.55);
    if (brush.globalAlpha > 0) brush.drawImage(sheets[1], 0, 0);
    brush.globalCompositeOperation = 'source-over';
    brush.globalAlpha = 1;
    const shade = brush.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0.62, 'rgba(20, 35, 63, 0)');
    shade.addColorStop(1, 'rgba(20, 35, 63, .3)');
    brush.save();
    brush.translate(w / 2, h * 0.48);
    brush.scale(w * 0.7, h * 0.74);
    brush.fillStyle = shade;
    brush.fillRect(-1, -1, 2, 2);
    brush.restore();
  };
  const resize = pictures => {
    const sharp = Math.min(2, devicePixelRatio || 1), w = Math.round(box.clientWidth * sharp), h = Math.round(box.clientHeight * sharp);
    if (!w || !h || (sheets && w === canvas.width && h === canvas.height)) return; // already the right size
    const scale = Math.min(w / VIEW.w, h / VIEW.h);
    sheets = pictures.map(picture => {
      const sheet = document.createElement('canvas');
      sheet.width = w;
      sheet.height = h;
      const pen = sheet.getContext('2d');
      pen.setTransform(scale, 0, 0, scale, w / 2 - (VIEW.x + VIEW.w / 2) * scale, h / 2 - (VIEW.y + VIEW.h / 2) * scale);
      pen.drawImage(picture, TOWN_ART.x, TOWN_ART.y, TOWN_ART.w, TOWN_ART.h);
      return sheet;
    });
    canvas.width = w;
    canvas.height = h;
    paint();
    canvas.style.visibility = '';
  };
  // The light changes in a few quick steps, then nothing is drawn until it changes again.
  const step = () => {
    const near = (from, to) => (Math.abs(to - from) < 0.02 ? to : from + (to - from) * 0.45);
    now = { dusk: near(now.dusk, goal.dusk), night: near(now.night, goal.night) };
    paint();
    timer = now.dusk === goal.dusk && now.night === goal.night ? 0 : setTimeout(step, 70);
  };
  loadTown().then(pictures => {
    let waiting = 0;
    resize(pictures);
    canvas.addEventListener('contextrestored', () => { sheets = null; resize(pictures); }); // after a graphics driver hiccup
    new ResizeObserver(() => { clearTimeout(waiting); waiting = setTimeout(() => { if (canvas.isConnected) resize(pictures); }, 60); }).observe(box);
  }).catch(error => console.error(error));
  return (nextDusk, nextNight) => {
    if (goal.dusk === nextDusk && goal.night === nextNight) return;
    goal = { dusk: nextDusk, night: nextNight };
    if (!timer) timer = setTimeout(step, 460); // after people have finished walking
  };
}

// The part of the map that people click: one see-through shape per building, the labels and the people.
// Boxes to click, as [x, y, width, depth, height]. They follow the real walls, so a tall building doesn't steal its neighbour's clicks.
const HEIGHTS = { office: 140, home: 88, hospital: 82, housing: 68 };
const BLOCKS = { casino: [[-34, -48, 60, 40, 125], [-48, -12, 96, 38, 60]], bank: [[-30, -46, 56, 40, 100], [-46, -8, 92, 42, 59]] };
function mapTop() {
  const places = Object.entries(LOCATIONS).sort((a, b) => a[1].y - b[1].y);
  const box = ([x, y, w, d, h]) => quad([[x, y + d, 0], [x + w, y + d, 0], [x + w, y, 0], [x + w, y, h], [x, y, h], [x, y + d, h]], 'transparent');
  const spots = places.map(([id, l]) => `<g class="place spot" data-loc="${id}" transform="translate(${l.x} ${l.y})">${quad([[-58, -58, 0], [58, -58, 0], [58, 58, 0], [-58, 58, 0]], 'transparent')}${(BLOCKS[id] || [[-58, -58, 116, 116, HEIGHTS[id] || 50]]).map(box).join('')}<path class="edge" d="M${P(-64, 64).join(' ')}L${P(64, 64).join(' ')}L${P(64, -64).join(' ')}"/></g>`).join('');
  const labels = places.map(([id, l]) => `
    <g class="place label" data-loc="${id}" role="button" tabindex="0" transform="translate(${l.x} ${l.y + 52})"><g class="plate">
      <rect class="under" height="37" y="3" rx="11"/><rect class="back" height="37" rx="11"/><text class="name" y="16.500" font-size="15.500">${l.name}</text><text class="does" y="30.500">${l.does}</text>
      <g class="chip"><rect y="6" width="35" height="25" rx="7"/><text class="hours" x="17.500" y="23.500" text-anchor="middle"></text></g>
      <g class="work"><rect x="-13" y="-13" width="26" height="24" rx="8"/><svg x="-8.500" y="-10" width="17" height="17" viewBox="0 0 24 24">${ICONS.career}</svg></g></g></g>`).join('');
  return `<svg viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" class="town" preserveAspectRatio="xMidYMid meet" aria-label="City map">${spots}${labels}<g id="tokens"></g></svg>`;
}

// Fits each label's box to its text, once the text is on the page.
function fitLabels() {
  document.querySelectorAll('.label').forEach(el => {
    const wide = Math.max(el.querySelector('.name').getComputedTextLength(), el.querySelector('.does').getComputedTextLength());
    const total = wide + 11 + 8 + 35 + 6, at = LOCATIONS[el.dataset.loc].x, grown = 1.24;
    const x = clamp(-total / 2, (VIEW.x + 4 - at) / grown, (VIEW.x + VIEW.w - 4 - at) / grown - total); // never off the edge
    el.querySelectorAll('.back, .under').forEach(r => { r.setAttribute('x', x); r.setAttribute('width', total); });
    el.querySelectorAll('.name, .does').forEach(t => t.setAttribute('x', x + 11));
    el.querySelector('.chip').setAttribute('transform', `translate(${x + total - 41} 0)`);
    el.querySelector('.work').setAttribute('transform', `translate(${x - 9} 22)`);
  });
}
